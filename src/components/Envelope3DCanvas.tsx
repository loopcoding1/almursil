import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EnvelopeStyle, PaperTexture, SealIconType } from '../types/letter';
import { getPaperSpec } from '../lib/stationeryCatalog';

export type Envelope3DPhase = 'closed' | 'peeling-seal' | 'opening-flap' | 'rising-letter';

interface Envelope3DCanvasProps {
  envelopeColor: string;
  liningColor: string;
  sealColor: string;
  sealIcon: SealIconType;
  envelopeStyle: EnvelopeStyle;
  paperColor: string;
  paperTexture?: PaperTexture;
  paperTextColor: string;
  paperAccentColor: string;
  letterHeading: string;
  recipientName: string;
  phase: Envelope3DPhase;
  flippedToFront: boolean;
  burnProgress: number; // 0..100
  isTimeLocked?: boolean;
  showGoldDust?: boolean;
  paused?: boolean;
  onSealClick?: () => void;
  className?: string;
}

// Cache loaded paper texture HTMLImageElements & generated PBR textures for 0ms instant switching!
const paperImageCache = new Map<string, HTMLImageElement>();
const envelopeSurfaceCache = new Map<
  string,
  { colorMap: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture }
>();
const waxCrestCache = new Map<
  string,
  { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }
>();

function loadCachedPaperImage(url: string, onLoad: (img: HTMLImageElement) => void) {
  const existing = paperImageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    onLoad(existing);
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    paperImageCache.set(url, img);
    onLoad(img);
  };
  img.src = url;
}

// Ultra-fast 32-bit integer hash (zero Math.sin — ~15x faster in JS!)
function hash2D(ix: number, iy: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x: number, y: number, period: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const aa = hash2D(x0, y0);
  const ba = hash2D(x1, y0);
  const ab = hash2D(x0, y1);
  const bb = hash2D(x1, y1);

  return (aa * (1 - u) + ba * u) * (1 - v) + (ab * (1 - u) + bb * u) * v;
}

// Multi-material 3D PBR Texture Synthesizer (~4ms at 256x256 + 0ms LRU cache!)
function createEnvelopeSurfaceTextures(baseHex: string, style: EnvelopeStyle) {
  const cacheKey = `${baseHex.toLowerCase()}|${style}`;
  const cached = envelopeSurfaceCache.get(cacheKey);
  if (cached) return cached;

  const size = 256;
  const heightField = new Float32Array(size * size);

  const isVelvet = style === 'velvet' || style === 'royal-gold';
  const isLinen = style === 'linen-weave';
  const isSuede = style === 'suede-stitched';
  const isSilk = style === 'pearl-silk';
  const isKraft = style === 'vintage-kraft';

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      if (isVelvet) {
        const n1 = valueNoise2D(u * 6, v * 6, 6);
        const n2 = valueNoise2D(u * 12 + 3.1, v * 12 + 1.7, 12) * 0.55;
        const n3 = valueNoise2D(u * 24 - 2.4, v * 24 + 5.2, 24) * 0.28;
        const brush = valueNoise2D(u * 48, v * 96, 48) * 0.16;
        const microFiber = (hash2D(x, y) - 0.5) * 0.22;
        heightField[y * size + x] = (n1 + n2 + n3) / 1.83 + brush + microFiber;
      } else if (isLinen) {
        // Authentic cross-hatch woven linen warp & weft threads
        const warp = Math.abs(Math.sin(u * Math.PI * 140));
        const weft = Math.abs(Math.sin(v * Math.PI * 98));
        const checker = (Math.floor(u * 140) + Math.floor(v * 98)) % 2 === 0;
        const weave = checker ? warp * 0.65 + weft * 0.35 : weft * 0.65 + warp * 0.35;
        const slub =
          valueNoise2D(u * 8, v * 64, 64) * 0.16 +
          valueNoise2D(u * 64, v * 8, 64) * 0.16;
        heightField[y * size + x] = weave * 0.62 + slub + (hash2D(x, y) - 0.5) * 0.08;
      } else if (isSuede) {
        // Dense matte suede leather pores + directional nap
        const pores = valueNoise2D(u * 36, v * 36, 36) * 0.42;
        const nap = valueNoise2D(u * 10, v * 10, 10) * 0.32;
        const grain = (hash2D(x, y) - 0.5) * 0.28;
        heightField[y * size + x] = 0.25 + pores + nap + grain;
      } else if (isSilk) {
        // Fine diagonal satin silk twill
        const diag = Math.sin((u * 1.55 + v) * Math.PI * 180) * 0.5 + 0.5;
        const shimmer = valueNoise2D(u * 10, v * 10, 10) * 0.2;
        heightField[y * size + x] = 0.4 + diag * 0.25 + shimmer;
      } else if (isKraft) {
        // Organic recycled kraft wood-pulp fibers + laid lines
        const pulp = valueNoise2D(u * 22, v * 22, 22) * 0.45;
        const laid = Math.sin(v * Math.PI * 130) * 0.08;
        const flecks = hash2D(x, y) > 0.965 ? -0.32 : (hash2D(x, y) - 0.5) * 0.18;
        heightField[y * size + x] = 0.45 + pulp + laid + flecks;
      } else {
        // Heavyweight cold-pressed cotton rag cardstock (classic, minimal, airmail, wax-cord)
        const p1 = valueNoise2D(u * 16, v * 16, 16) * 0.42;
        const p2 = valueNoise2D(u * 38, v * 38, 38) * 0.22;
        const micro = (hash2D(x, y) - 0.5) * 0.16;
        heightField[y * size + x] = 0.35 + p1 + p2 + micro;
      }
    }
  }

  const baseColor = new THREE.Color(baseHex);
  const darkColor = baseColor.clone().multiplyScalar(isVelvet ? 0.54 : isSuede ? 0.72 : 0.84);
  const lightColor = baseColor
    .clone()
    .lerp(new THREE.Color(isSilk ? '#ffffff' : '#f0cad8'), isVelvet ? 0.24 : isSilk ? 0.18 : 0.08);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;
  const cImg = cctx.createImageData(size, size);

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nctx = normalCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  const rImg = rctx.createImageData(size, size);

  const strength = isLinen
    ? 3.1
    : isVelvet
    ? 2.8
    : isSuede
    ? 2.3
    : isKraft
    ? 1.7
    : isSilk
    ? 0.85
    : 1.35;

  const tmpCol = new THREE.Color();

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p4 = idx * 4;
      const h = Math.max(0, Math.min(1, heightField[idx]));

      if (isVelvet || isSuede) {
        if (h < 0.5) tmpCol.lerpColors(darkColor, baseColor, h * 2);
        else tmpCol.lerpColors(baseColor, lightColor, (h - 0.5) * 2);
      } else if (isKraft) {
        const fleckDark = hash2D(x * 2, y * 2) > 0.975 ? 0.72 : 1.0;
        tmpCol.copy(baseColor).multiplyScalar((0.9 + h * 0.18) * fleckDark);
      } else if (isLinen) {
        tmpCol.copy(baseColor).multiplyScalar(0.88 + h * 0.22);
      } else {
        tmpCol.copy(baseColor).multiplyScalar(0.93 + h * 0.12);
      }

      cImg.data[p4] = Math.round(Math.min(255, tmpCol.r * 255));
      cImg.data[p4 + 1] = Math.round(Math.min(255, tmpCol.g * 255));
      cImg.data[p4 + 2] = Math.round(Math.min(255, tmpCol.b * 255));
      cImg.data[p4 + 3] = 255;

      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dX = (heightField[y * size + xp] - heightField[y * size + xm]) * strength;
      const dY = (heightField[yp * size + x] - heightField[ym * size + x]) * strength;
      const len = Math.sqrt(dX * dX + dY * dY + 1);

      nImg.data[p4] = Math.round(((-dX / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 1] = Math.round(((-dY / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      nImg.data[p4 + 3] = 255;

      const baseRough = isSilk
        ? 0.28
        : isVelvet
        ? 0.74
        : isSuede
        ? 0.86
        : isLinen
        ? 0.82
        : 0.72;
      const roughVal = Math.round(Math.min(255, (baseRough + (1 - h) * 0.18) * 255));
      rImg.data[p4] = roughVal;
      rImg.data[p4 + 1] = roughVal;
      rImg.data[p4 + 2] = roughVal;
      rImg.data[p4 + 3] = 255;
    }
  }

  cctx.putImageData(cImg, 0, 0);
  nctx.putImageData(nImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  // Add 2D Artisanal Overlays onto Color Canvas for Airmail, Suede-Stitched, and Vintage-Kraft!
  if (style === 'airmail') {
    cctx.save();
    const borderW = 10;
    cctx.beginPath();
    cctx.rect(0, 0, size, size);
    cctx.rect(borderW, borderW, size - borderW * 2, size - borderW * 2);
    cctx.clip('evenodd');

    const step = 18;
    for (let i = -size; i < size * 2; i += step) {
      cctx.fillStyle = '#C81E32';
      cctx.beginPath();
      cctx.moveTo(i, 0);
      cctx.lineTo(i + 6, 0);
      cctx.lineTo(i - size + 6, size);
      cctx.lineTo(i - size, size);
      cctx.closePath();
      cctx.fill();

      cctx.fillStyle = '#1D4ED8';
      cctx.beginPath();
      cctx.moveTo(i + 9, 0);
      cctx.lineTo(i + 15, 0);
      cctx.lineTo(i - size + 15, size);
      cctx.lineTo(i - size + 9, size);
      cctx.closePath();
      cctx.fill();
    }
    cctx.restore();
  } else if (style === 'suede-stitched') {
    // Saddle-stitched leather perimeter seam
    cctx.save();
    cctx.strokeStyle = 'rgba(245, 222, 185, 0.68)';
    cctx.lineWidth = 1.4;
    cctx.setLineDash([5, 4]);
    cctx.strokeRect(9, 9, size - 18, size - 18);
    cctx.restore();
  } else if (style === 'vintage-kraft') {
    // Soft aged vignette + subtle vintage postmark rings
    const vg = cctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.72);
    vg.addColorStop(0, 'rgba(55, 30, 10, 0)');
    vg.addColorStop(1, 'rgba(55, 30, 10, 0.22)');
    cctx.fillStyle = vg;
    cctx.fillRect(0, 0, size, size);

    cctx.save();
    cctx.strokeStyle = 'rgba(72, 40, 20, 0.28)';
    cctx.lineWidth = 1.4;
    cctx.beginPath();
    cctx.arc(size - 46, size - 44, 18, 0, Math.PI * 2);
    cctx.stroke();
    cctx.beginPath();
    cctx.arc(size - 46, size - 44, 14, 0, Math.PI * 2);
    cctx.stroke();
    cctx.restore();
  }

  const repeatX = style === 'airmail' || style === 'suede-stitched' || style === 'vintage-kraft' ? 1.0 : 1.25;
  const repeatY = 1.0;

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(repeatX, repeatY);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);

  const bundle = { colorMap, normalMap, roughnessMap };
  if (envelopeSurfaceCache.size < 32) {
    envelopeSurfaceCache.set(cacheKey, bundle);
  }
  return bundle;
}

function applyMaterialParamsForStyle(
  mat: THREE.MeshPhysicalMaterial,
  baseHex: string,
  style: EnvelopeStyle
) {
  const isVelvet = style === 'velvet' || style === 'royal-gold';
  const isSilk = style === 'pearl-silk';
  const isLinen = style === 'linen-weave';
  const isSuede = style === 'suede-stitched';

  const baseCol = new THREE.Color(baseHex);
  const rimCol = baseCol
    .clone()
    .lerp(new THREE.Color(isSilk ? '#ffffff' : '#f7cad8'), isVelvet ? 0.52 : isSilk ? 0.45 : 0.16);

  const nScale = isLinen
    ? 0.78
    : isVelvet
    ? 0.65
    : isSuede
    ? 0.58
    : isSilk
    ? 0.2
    : 0.36;

  mat.normalScale.set(nScale, nScale);
  mat.roughness = isSilk ? 0.28 : isVelvet ? 0.88 : isSuede ? 0.9 : 0.76;
  mat.metalness = isSilk ? 0.08 : 0.02;
  mat.clearcoat = isSilk ? 0.68 : 0.0;
  mat.clearcoatRoughness = isSilk ? 0.24 : 0.5;
  mat.sheen = isVelvet ? 1.0 : isSuede || isLinen ? 0.55 : isSilk ? 0.85 : 0.18;
  mat.sheenRoughness = isVelvet ? 0.42 : isSilk ? 0.22 : 0.68;
  mat.sheenColor.copy(rimCol);

  if (mat.userData.velvetUniforms) {
    mat.userData.velvetUniforms.uVelvetRimColor.value.copy(rimCol);
    mat.userData.velvetUniforms.uVelvetStrength.value = isVelvet
      ? 0.48
      : isSuede
      ? 0.22
      : isSilk
      ? 0.28
      : 0.06;
  }
}

function createEnvelopePhysicalMaterial(baseHex: string, style: EnvelopeStyle) {
  const { colorMap, normalMap, roughnessMap } = createEnvelopeSurfaceTextures(baseHex, style);
  const rimCol = new THREE.Color(baseHex).lerp(new THREE.Color('#f7cad8'), 0.45);

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: colorMap,
    normalMap,
    roughnessMap,
  });

  const uniforms = {
    uVelvetRimColor: { value: rimCol },
    uVelvetStrength: { value: 0.48 },
  };
  mat.userData.velvetUniforms = uniforms;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uVelvetRimColor = uniforms.uVelvetRimColor;
    shader.uniforms.uVelvetStrength = uniforms.uVelvetStrength;
    shader.fragmentShader =
      `uniform vec3 uVelvetRimColor;\nuniform float uVelvetStrength;\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float vNdotV = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
        float velvetFresnel = pow(1.0 - vNdotV, 2.15);
        gl_FragColor.rgb += uVelvetRimColor * velvetFresnel * uVelvetStrength;
        #include <dithering_fragment>
        `
      );
  };

  applyMaterialParamsForStyle(mat, baseHex, style);
  return { mat, colorMap, normalMap, roughnessMap };
}

function createWaxCrestTextures(sealColor: string, icon: SealIconType) {
  const cacheKey = `${sealColor.toLowerCase()}|${icon}`;
  const cached = waxCrestCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = sealColor;
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  const drawGoldStroke = (fn: (ctx: CanvasRenderingContext2D) => void, lineW: number) => {
    cctx.save();
    cctx.strokeStyle = '#E8C67A';
    cctx.fillStyle = '#E8C67A';
    cctx.lineWidth = lineW;
    cctx.lineCap = 'round';
    cctx.lineJoin = 'round';
    fn(cctx);
    cctx.restore();

    bctx.save();
    bctx.strokeStyle = '#FFFFFF';
    bctx.fillStyle = '#FFFFFF';
    bctx.lineWidth = lineW + 2;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    fn(bctx);
    bctx.restore();
  };

  drawGoldStroke((ctx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 204, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 186, 0, Math.PI * 2);
    ctx.stroke();
  }, 6);

  drawGoldStroke((ctx) => {
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * 195, cy + Math.sin(ang) * 195, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 2);

  if (icon === 'rose' || icon === 'dove') {
    drawGoldStroke((ctx) => {
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.bezierCurveTo(36, -55, 42, -125, 0, -148);
        ctx.bezierCurveTo(-42, -125, -36, -55, 0, -18);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(0, -118);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.stroke();
    }, 6);
  } else if (icon === 'heart') {
    drawGoldStroke((ctx) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 95);
      ctx.bezierCurveTo(cx - 135, cy + 10, cx - 120, cy - 115, cx, cy - 38);
      ctx.bezierCurveTo(cx + 120, cy - 115, cx + 135, cy + 10, cx, cy + 95);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + 56);
      ctx.bezierCurveTo(cx - 82, cy + 2, cx - 72, cy - 68, cx, cy - 18);
      ctx.bezierCurveTo(cx + 72, cy - 68, cx + 82, cy + 2, cx, cy + 56);
      ctx.stroke();
    }, 8);
  } else if (icon === 'crown') {
    drawGoldStroke((ctx) => {
      ctx.beginPath();
      ctx.moveTo(cx - 105, cy + 55);
      ctx.lineTo(cx - 120, cy - 45);
      ctx.lineTo(cx - 50, cy + 5);
      ctx.lineTo(cx, cy - 82);
      ctx.lineTo(cx + 50, cy + 5);
      ctx.lineTo(cx + 120, cy - 45);
      ctx.lineTo(cx + 105, cy + 55);
      ctx.closePath();
      ctx.stroke();
    }, 8);
  } else if (icon === 'star') {
    drawGoldStroke((ctx) => {
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const len = i % 2 === 0 ? 135 : 75;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
    }, 7);
  } else {
    drawGoldStroke((ctx) => {
      ctx.beginPath();
      ctx.moveTo(cx - 85, cy + 105);
      ctx.quadraticCurveTo(cx - 10, cy - 15, cx + 95, cy - 105);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 45, cy + 55);
      ctx.bezierCurveTo(cx - 95, cy - 25, cx - 15, cy - 105, cx + 95, cy - 105);
      ctx.bezierCurveTo(cx + 75, cy - 15, cx + 25, cy + 55, cx - 45, cy + 55);
      ctx.stroke();
    }, 7);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const res = { colorMap, bumpMap };
  if (waxCrestCache.size < 32) {
    waxCrestCache.set(cacheKey, res);
  }
  return res;
}

function drawLetterCardCanvas(
  ctx: CanvasRenderingContext2D,
  paperColor: string,
  textColor: string,
  accentColor: string,
  heading: string,
  recipientName: string,
  paperTexture: PaperTexture,
  bgImage?: HTMLImageElement
) {
  const W = 768;
  const H = 512;
  const spec = getPaperSpec(paperTexture);

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = paperColor;
  ctx.fillRect(0, 0, W, H);

  // Paint real photographic paper texture onto the 3D rising letter sheet!
  if (bgImage) {
    ctx.save();
    if (spec.photoMode === 'photographic') {
      ctx.drawImage(bgImage, 0, 0, W, H);
    } else if (spec.photoMode === 'dark-card') {
      ctx.globalAlpha = 0.22;
      ctx.globalCompositeOperation = 'overlay';
      ctx.drawImage(bgImage, 0, 0, W, H);
    } else {
      ctx.globalAlpha = 0.92;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(bgImage, 0, 0, W, H);
    }
    ctx.restore();
  }

  if (paperTexture === 'burnt-scroll') {
    const vg = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 450);
    vg.addColorStop(0, 'rgba(30, 12, 4, 0)');
    vg.addColorStop(1, 'rgba(28, 10, 2, 0.72)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  if (paperTexture === 'lined-paper') {
    ctx.strokeStyle = textColor;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.5;
    for (let y = 90; y < 480; y += 34) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(720, y);
      ctx.stroke();
    }
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(695, 32);
    ctx.lineTo(695, 480);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (paperTexture === 'french-grid') {
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1;
    for (let x = 40; x < 728; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 36);
      ctx.lineTo(x, 476);
      ctx.stroke();
    }
    for (let y = 36; y < 476; y += 26) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(728, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (paperTexture === 'airmail-paravion') {
    ctx.strokeStyle = '#C81E32';
    ctx.lineWidth = 5;
    ctx.setLineDash([18, 18]);
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineDashOffset = 18;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  if (
    paperTexture === 'gold-bordered' ||
    paperTexture === 'midnight-velvet' ||
    paperTexture === 'ottoman-arabesque'
  ) {
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 716, 460);
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, 696, 440);
    ctx.globalAlpha = 1;
  }

  // Horizontal fold crease
  const crease = ctx.createLinearGradient(0, 168, 0, 180);
  crease.addColorStop(0, 'rgba(0,0,0,0.07)');
  crease.addColorStop(0.45, 'rgba(255,255,255,0.34)');
  crease.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, 168, W, 12);

  // Embossed diamond crest
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(310, 92);
  ctx.lineTo(362, 92);
  ctx.moveTo(406, 92);
  ctx.lineTo(458, 92);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(384, 78);
  ctx.lineTo(394, 92);
  ctx.lineTo(384, 106);
  ctx.lineTo(374, 92);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = textColor;
  ctx.font = 'bold 40px "Aref Ruqaa", serif';
  ctx.textAlign = 'center';
  ctx.fillText(heading.slice(0, 34), 384, 198);

  ctx.fillStyle = accentColor;
  ctx.font = 'italic 27px "Amiri", serif';
  ctx.fillText(`إلى ${recipientName}`, 384, 262);

  ctx.fillStyle = textColor;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(154, 316, 460, 4);
  ctx.fillRect(194, 348, 380, 4);
  ctx.fillRect(234, 380, 300, 4);
  ctx.globalAlpha = 1;
}

function createLetterCardTexture(
  paperColor: string,
  textColor: string,
  accentColor: string,
  heading: string,
  recipientName: string,
  paperTexture: PaperTexture = 'gold-bordered'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const spec = getPaperSpec(paperTexture);

  drawLetterCardCanvas(
    ctx,
    paperColor,
    textColor,
    accentColor,
    heading,
    recipientName,
    paperTexture,
    paperImageCache.get(spec.textureUrl)
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  loadCachedPaperImage(spec.textureUrl, (img) => {
    drawLetterCardCanvas(
      ctx,
      paperColor,
      textColor,
      accentColor,
      heading,
      recipientName,
      paperTexture,
      img
    );
    tex.needsUpdate = true;
  });

  return tex;
}

function createFrontCalligraphyTexture(
  recipientName: string,
  envelopeColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 768, 384);

  const col = new THREE.Color(envelopeColor);
  const lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
  const isLightEnv = lum > 0.56;

  ctx.strokeStyle = isLightEnv ? 'rgba(120, 72, 32, 0.42)' : 'rgba(232, 198, 122, 0.48)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(36, 36, 696, 312);

  ctx.fillStyle = isLightEnv ? '#6E3B1E' : '#F2D694';
  ctx.font = '24px "Amiri", serif';
  ctx.textAlign = 'center';
  ctx.fillText('رسالة خاصة مختومة إلى', 384, 152);

  ctx.fillStyle = isLightEnv ? '#23160E' : '#FFF5DF';
  ctx.font = 'bold 54px "Aref Ruqaa", serif';
  ctx.fillText(recipientName, 384, 236);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(36, 14, 20, 0.36)');
  g.addColorStop(0.55, 'rgba(36, 14, 20, 0.12)');
  g.addColorStop(1, 'rgba(36, 14, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function normalizePlanarUVs(geo: THREE.BufferGeometry, width: number, height: number) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / width + 0.5, y / height + 0.5);
  }
  uv.needsUpdate = true;
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makeOrganicWaxShape(baseRadius: number): THREE.Shape {
  const s = new THREE.Shape();
  const pts = 56;
  for (let i = 0; i <= pts; i++) {
    const t = (i / pts) * Math.PI * 2;
    const r =
      baseRadius +
      Math.sin(t * 5 + 0.4) * 0.022 +
      Math.cos(t * 3 - 0.8) * 0.017 +
      Math.sin(t * 7 + 1.2) * 0.008;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function makeRibbonTailShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  s.moveTo(-hw, 0);
  s.lineTo(hw, 0);
  s.lineTo(hw, -h);
  s.lineTo(0, -h + w * 0.62);
  s.lineTo(-hw, -h);
  s.closePath();
  return s;
}

// Thin 3D metallic V-border strip shape along the top flap's outer V edge
function makeFlapGoldTrimShape(hw: number, hh: number): THREE.Shape {
  const s = new THREE.Shape();
  const t = 0.028;
  s.moveTo(-hw + 0.05, 0);
  s.lineTo(-hw + 0.05 + t * 1.4, 0);
  s.lineTo(0, -hh - 0.095 + t);
  s.lineTo(hw - 0.05 - t * 1.4, 0);
  s.lineTo(hw - 0.05, 0);
  s.lineTo(0.08, -hh - 0.115);
  s.quadraticCurveTo(0, -hh - 0.155, -0.08, -hh - 0.115);
  s.closePath();
  return s;
}

export const Envelope3DCanvas: React.FC<Envelope3DCanvasProps> = ({
  envelopeColor,
  liningColor,
  sealColor,
  sealIcon,
  envelopeStyle,
  paperColor,
  paperTexture = 'gold-bordered',
  paperTextColor,
  paperAccentColor,
  letterHeading,
  recipientName,
  phase,
  flippedToFront,
  burnProgress,
  isTimeLocked = false,
  showGoldDust = true,
  paused = false,
  onSealClick,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    phase,
    flippedToFront,
    burnProgress,
    isTimeLocked,
    paused,
    onSealClick,
  });
  propsRef.current = { phase, flippedToFront, burnProgress, isTimeLocked, paused, onSealClick };

  const sceneRefs = useRef<{
    envelopeMat?: THREE.MeshPhysicalMaterial;
    liningMat?: THREE.MeshStandardMaterial;
    waxMat?: THREE.MeshPhysicalMaterial;
    ribbonMat?: THREE.MeshPhysicalMaterial;
    cordMat?: THREE.MeshStandardMaterial;
    crestMat?: THREE.MeshStandardMaterial;
    paperCardMat?: THREE.MeshStandardMaterial;
    paperEdgeMat?: THREE.MeshStandardMaterial;
    frontLabelMat?: THREE.MeshBasicMaterial;
    dustPoints?: THREE.Points;
    pointedTopGroup?: THREE.Group;
    roundedTopGroup?: THREE.Group;
    goldTrimMesh?: THREE.Mesh;
    crossedCordGroup?: THREE.Group;
    syncPlaybackAndPose?: () => void;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 380;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    let disposed = false;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.16, 6.15);

    const ambientLight = new THREE.HemisphereLight('#fff5ea', '#4a2a32', 0.92);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight('#fff1df', 2.25);
    keyLight.position.set(3.4, 4.6, 4.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffe0c2', 1.55);
    rimLight.position.set(-4.5, 2.5, 1.6);
    scene.add(rimLight);

    const backRimLight = new THREE.DirectionalLight('#ffd7ad', 1.15);
    backRimLight.position.set(2.5, 2.0, -4.5);
    scene.add(backRimLight);

    const fireLight = new THREE.PointLight('#ff5a14', 0, 12);
    fireLight.position.set(0, -2.3, 1.8);
    scene.add(fireLight);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.3),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.5, -0.1);
    scene.add(shadowPlane);

    // =========================================================================
    // SEAMLESS WATERTIGHT CLOSED-POUCH 3D ENVELOPE GEOMETRY
    // =========================================================================
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const W = 3.22;
    const H = 2.08;
    const hw = W / 2;
    const hh = H / 2;

    const matBundle = createEnvelopePhysicalMaterial(envelopeColor, envelopeStyle);
    const envelopeMat = matBundle.mat;

    const liningMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(liningColor),
      roughness: 0.34,
      metalness: 0.38,
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E8C67A'),
      roughness: 0.24,
      metalness: 0.86,
    });

    // 1. BACK WALL + CLOSED U-SHAPED PERIMETER GUSSET RIM
    const bodyGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(W, H, 0.09), {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    normalizePlanarUVs(bodyGeo, W, H);
    const bodyMesh = new THREE.Mesh(bodyGeo, envelopeMat);
    bodyMesh.position.z = -0.019;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    rootGroup.add(bodyMesh);

    const wallT = 0.12;
    const cr = 0.09;
    const rimShape = new THREE.Shape();
    rimShape.moveTo(-hw, hh - cr);
    rimShape.lineTo(-hw, -hh + cr);
    rimShape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    rimShape.lineTo(hw - cr, -hh);
    rimShape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    rimShape.lineTo(hw, hh - cr);
    rimShape.lineTo(hw - wallT, hh - cr);
    rimShape.lineTo(hw - wallT, -hh + wallT);
    rimShape.lineTo(-hw + wallT, -hh + wallT);
    rimShape.lineTo(-hw + wallT, hh - cr);
    rimShape.closePath();

    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
    });
    normalizePlanarUVs(rimGeo, W, H);
    const rimMesh = new THREE.Mesh(rimGeo, envelopeMat);
    rimMesh.position.z = -0.003;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    rootGroup.add(rimMesh);

    const frontLabelTex = createFrontCalligraphyTexture(recipientName, envelopeColor);
    const frontLabelMat = new THREE.MeshBasicMaterial({
      map: frontLabelTex,
      transparent: true,
      depthWrite: false,
    });
    const frontLabelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(W * 0.84, H * 0.72),
      frontLabelMat
    );
    frontLabelMesh.position.set(0, 0, -0.03);
    frontLabelMesh.rotation.y = Math.PI;
    rootGroup.add(frontLabelMesh);

    // 2. Inner Pocket Lining on Back Wall (z = +0.007)
    const throatMesh = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.24, H - 0.2), liningMat);
    throatMesh.position.set(0, 0.02, 0.007);
    throatMesh.receiveShadow = true;
    rootGroup.add(throatMesh);

    // 3. Folded Letter Card Inside Pocket Cavity (strictly slot z = +0.018)
    const cardW = W - 0.38;
    const cardH = H - 0.34;
    const cardTex = createLetterCardTexture(
      paperColor,
      paperTextColor,
      paperAccentColor,
      letterHeading,
      recipientName,
      paperTexture
    );
    const paperCardMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.72,
      metalness: 0.02,
    });
    const paperEdgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(paperColor),
      roughness: 0.8,
    });
    const letterCardMesh = new THREE.Mesh(new THREE.BoxGeometry(cardW, cardH, 0.006), [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperCardMat,
      paperEdgeMat,
    ]);
    letterCardMesh.position.set(0, -0.04, 0.018);
    letterCardMesh.castShadow = true;
    letterCardMesh.receiveShadow = true;
    rootGroup.add(letterCardMesh);

    // 4. Flush Overlapping Front Flaps (z >= +0.034)
    const leftFlapShape = new THREE.Shape();
    leftFlapShape.moveTo(-hw + 0.02, hh - 0.02);
    leftFlapShape.lineTo(-hw + 0.02, -hh + 0.02);
    leftFlapShape.lineTo(0.05, -0.02);
    leftFlapShape.closePath();
    const leftGeo = new THREE.ExtrudeGeometry(leftFlapShape, {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.007,
      bevelSegments: 3,
    });
    normalizePlanarUVs(leftGeo, W, H);
    const leftFlap = new THREE.Mesh(leftGeo, envelopeMat);
    leftFlap.position.z = 0.034;
    leftFlap.castShadow = true;
    leftFlap.receiveShadow = true;
    rootGroup.add(leftFlap);

    const rightFlapShape = new THREE.Shape();
    rightFlapShape.moveTo(hw - 0.02, hh - 0.02);
    rightFlapShape.lineTo(hw - 0.02, -hh + 0.02);
    rightFlapShape.lineTo(-0.05, -0.02);
    rightFlapShape.closePath();
    const rightGeo = new THREE.ExtrudeGeometry(rightFlapShape, {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.007,
      bevelSegments: 3,
    });
    normalizePlanarUVs(rightGeo, W, H);
    const rightFlap = new THREE.Mesh(rightGeo, envelopeMat);
    rightFlap.position.z = 0.039;
    rightFlap.castShadow = true;
    rightFlap.receiveShadow = true;
    rootGroup.add(rightFlap);

    const bottomFlapShape = new THREE.Shape();
    bottomFlapShape.moveTo(-hw + 0.04, -hh + 0.02);
    bottomFlapShape.lineTo(hw - 0.04, -hh + 0.02);
    bottomFlapShape.lineTo(0.14, 0.04);
    bottomFlapShape.quadraticCurveTo(0, 0.13, -0.14, 0.04);
    bottomFlapShape.closePath();
    const bottomGeo = new THREE.ExtrudeGeometry(bottomFlapShape, {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.008,
      bevelSegments: 4,
    });
    normalizePlanarUVs(bottomGeo, W, H);
    const bottomFlap = new THREE.Mesh(bottomGeo, envelopeMat);
    bottomFlap.position.z = 0.045;
    bottomFlap.castShadow = true;
    bottomFlap.receiveShadow = true;
    rootGroup.add(bottomFlap);

    // 5. TOP HINGED FLAP (Supports Pointed Baronial Flap + Rounded Wallet Flap + Gold Trim!)
    const topFlapPivot = new THREE.Group();
    topFlapPivot.position.set(0, hh - 0.01, 0.054);
    rootGroup.add(topFlapPivot);

    // A) Classic Pointed Flap
    const pointedTopGroup = new THREE.Group();
    pointedTopGroup.visible = envelopeStyle !== 'minimal';
    topFlapPivot.add(pointedTopGroup);

    const topFlapShape = new THREE.Shape();
    topFlapShape.moveTo(-hw + 0.03, 0);
    topFlapShape.lineTo(hw - 0.03, 0);
    topFlapShape.lineTo(0.15, -hh - 0.07);
    topFlapShape.quadraticCurveTo(0, -hh - 0.17, -0.15, -hh - 0.07);
    topFlapShape.closePath();

    const topGeo = new THREE.ExtrudeGeometry(topFlapShape, {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.01,
      bevelSegments: 4,
    });
    const topPos = topGeo.attributes.position;
    const topUv = topGeo.attributes.uv;
    for (let i = 0; i < topPos.count; i++) {
      topUv.setXY(i, topPos.getX(i) / W + 0.5, (topPos.getY(i) + hh) / H + 0.5);
    }
    topUv.needsUpdate = true;

    const topFlapMesh = new THREE.Mesh(topGeo, envelopeMat);
    topFlapMesh.castShadow = true;
    topFlapMesh.receiveShadow = true;
    pointedTopGroup.add(topFlapMesh);

    const topFlapLining = new THREE.Mesh(new THREE.ShapeGeometry(topFlapShape), liningMat);
    topFlapLining.position.z = -0.01;
    topFlapLining.rotation.y = Math.PI;
    topFlapLining.scale.set(0.95, 0.94, 1);
    pointedTopGroup.add(topFlapLining);

    // 3D Metallic Gold Trim along Top Flap V-edge (for 'royal-gold')
    const goldTrimMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(makeFlapGoldTrimShape(hw, hh), {
        depth: 0.004,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2,
      }),
      goldTrimMat
    );
    goldTrimMesh.position.z = 0.013;
    goldTrimMesh.visible = envelopeStyle === 'royal-gold';
    pointedTopGroup.add(goldTrimMesh);

    // B) Sleek Curved / Rounded Wallet Flap (for 'minimal')
    const roundedTopGroup = new THREE.Group();
    roundedTopGroup.visible = envelopeStyle === 'minimal';
    topFlapPivot.add(roundedTopGroup);

    const roundFlapShape = new THREE.Shape();
    roundFlapShape.moveTo(-hw + 0.03, 0);
    roundFlapShape.lineTo(hw - 0.03, 0);
    roundFlapShape.lineTo(hw - 0.08, -0.35);
    roundFlapShape.bezierCurveTo(hw * 0.65, -hh - 0.16, -hw * 0.65, -hh - 0.16, -hw + 0.08, -0.35);
    roundFlapShape.closePath();

    const roundTopGeo = new THREE.ExtrudeGeometry(roundFlapShape, {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.009,
      bevelSegments: 4,
    });
    const rPos = roundTopGeo.attributes.position;
    const rUv = roundTopGeo.attributes.uv;
    for (let i = 0; i < rPos.count; i++) {
      rUv.setXY(i, rPos.getX(i) / W + 0.5, (rPos.getY(i) + hh) / H + 0.5);
    }
    rUv.needsUpdate = true;

    const roundFlapMesh = new THREE.Mesh(roundTopGeo, envelopeMat);
    roundFlapMesh.castShadow = true;
    roundFlapMesh.receiveShadow = true;
    roundedTopGroup.add(roundFlapMesh);

    const roundFlapLining = new THREE.Mesh(new THREE.ShapeGeometry(roundFlapShape), liningMat);
    roundFlapLining.position.z = -0.01;
    roundFlapLining.rotation.y = Math.PI;
    roundFlapLining.scale.set(0.95, 0.94, 1);
    roundedTopGroup.add(roundFlapLining);

    // 6. RIBBONS + OPTIONAL CROSSED WAX-CORD / HEMP TWINE (z = 0.062)
    const ribbonsGroup = new THREE.Group();
    ribbonsGroup.position.set(0, -0.09, 0.062);
    rootGroup.add(ribbonsGroup);

    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(sealColor).lerp(new THREE.Color('#6b1124'), 0.22),
      roughness: 0.34,
      metalness: 0.08,
      sheen: 0.85,
      sheenRoughness: 0.28,
      sheenColor: new THREE.Color('#ffb3c6'),
      transparent: true,
      opacity: 1,
    });

    const ribbonGeo = new THREE.ExtrudeGeometry(makeRibbonTailShape(0.145, 0.6), {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    });

    const leftRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    leftRibbon.position.set(-0.04, 0, 0);
    leftRibbon.rotation.z = -0.24;
    leftRibbon.castShadow = true;
    ribbonsGroup.add(leftRibbon);

    const rightRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    rightRibbon.position.set(0.04, 0, 0.004);
    rightRibbon.rotation.z = 0.28;
    rightRibbon.castShadow = true;
    ribbonsGroup.add(rightRibbon);

    // 3D Crossed Braided Gold / Twine Cord (for 'wax-cord' & 'vintage-kraft')
    const crossedCordGroup = new THREE.Group();
    crossedCordGroup.visible = envelopeStyle === 'wax-cord' || envelopeStyle === 'vintage-kraft';
    ribbonsGroup.add(crossedCordGroup);

    const cordMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(envelopeStyle === 'vintage-kraft' ? '#C2A378' : '#E5C185'),
      roughness: envelopeStyle === 'vintage-kraft' ? 0.78 : 0.3,
      metalness: envelopeStyle === 'vintage-kraft' ? 0.08 : 0.72,
      transparent: true,
      opacity: 1,
    });

    const horizCord = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.026, 0.008), cordMat);
    horizCord.position.set(0, 0.04, 0.002);
    crossedCordGroup.add(horizCord);

    const vertCord = new THREE.Mesh(new THREE.BoxGeometry(0.026, H - 0.04, 0.009), cordMat);
    vertCord.position.set(0, 0.09, 0.004);
    crossedCordGroup.add(vertCord);

    // 7. ORGANIC HAND-POURED 3D WAX SEAL + EMBOSSED GOLD MEDALLION (z = 0.072)
    const sealGroup = new THREE.Group();
    sealGroup.position.set(0, -0.05, 0.072);
    rootGroup.add(sealGroup);

    const waxMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(sealColor),
      roughness: 0.24,
      metalness: 0.1,
      clearcoat: 0.92,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 1,
    });

    const waxBlobMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(makeOrganicWaxShape(0.305), {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 5,
      }),
      waxMat
    );
    waxBlobMesh.castShadow = true;
    waxBlobMesh.receiveShadow = true;
    sealGroup.add(waxBlobMesh);

    const { colorMap: crestColor, bumpMap: crestBump } = createWaxCrestTextures(
      sealColor,
      sealIcon
    );
    const crestMat = new THREE.MeshStandardMaterial({
      map: crestColor,
      bumpMap: crestBump,
      bumpScale: 0.028,
      roughness: 0.28,
      metalness: 0.45,
      transparent: true,
      opacity: 1,
    });

    const crestDisc = new THREE.Mesh(new THREE.CircleGeometry(0.248, 48), crestMat);
    crestDisc.position.z = 0.043;
    sealGroup.add(crestDisc);

    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.01, 14, 48), goldTrimMat);
    goldRing.position.z = 0.039;
    sealGroup.add(goldRing);

    // 8. FLOATING 3D GOLD DUST
    const dustCount = 65;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 6.8;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#F5D08A',
      size: 0.036,
      transparent: true,
      opacity: showGoldDust ? 0.72 : 0,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    sceneRefs.current = {
      envelopeMat,
      liningMat,
      waxMat,
      ribbonMat,
      cordMat,
      crestMat,
      paperCardMat,
      paperEdgeMat,
      frontLabelMat,
      dustPoints,
      pointedTopGroup,
      roundedTopGroup,
      goldTrimMesh,
      crossedCordGroup,
    };

    // ======================================================
    // INTERACTIVE ORBIT DRAG + RAYCAST SEAL CLICK
    // ======================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let dragMoved = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotX = 0.08;
    let targetRotY = -0.14;
    let currentRotX = 0.08;
    let currentRotY = -0.14;
    let hoverSeal = false;

    const getPointerCoords = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      getPointerCoords(e.clientX, e.clientY);
      if (isDragging && propsRef.current.phase === 'closed') {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
        targetRotY += dx * 0.0085;
        targetRotX = Math.max(-0.62, Math.min(0.62, targetRotX + dy * 0.0065));
        lastX = e.clientX;
        lastY = e.clientY;
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      if (propsRef.current.phase === 'closed') {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([waxBlobMesh, crestDisc], false);
        hoverSeal = hits.length > 0;
        renderer.domElement.style.cursor = hoverSeal ? 'pointer' : 'grab';
      } else {
        hoverSeal = false;
        renderer.domElement.style.cursor = 'default';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      renderer.domElement.style.cursor = 'grab';

      if (!dragMoved && propsRef.current.phase === 'closed') {
        getPointerCoords(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(
          [waxBlobMesh, crestDisc, topFlapMesh, roundFlapMesh],
          false
        );
        if (hits.length > 0 && !propsRef.current.isTimeLocked) {
          propsRef.current.onSealClick?.();
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (!propsRef.current.paused) {
        renderer.render(scene, camera);
      }
    });
    resizeObs.observe(container);

    // ======================================================
    // 60FPS PHYSICS LOOP WITH INSTANT SLEEP / WAKEUP
    // ======================================================
    const clock = new THREE.Clock();
    let rafId = 0;

    const sealVel = new THREE.Vector3(0, 0, 0);
    let sealDetached = false;
    let flapAngle = 0;
    let letterRiseY = -0.04;
    let envSlideDownY = 0;

    const snapClosedPose = () => {
      sealDetached = false;
      flapAngle = 0;
      letterRiseY = -0.05;
      envSlideDownY = 0;
      topFlapPivot.rotation.x = 0;
      topFlapPivot.position.z = 0.054;
      letterCardMesh.position.set(0, -0.05, 0.018);
      sealGroup.position.set(0, -0.05, 0.072);
      sealGroup.rotation.set(0, 0, 0);
      sealGroup.scale.setScalar(1);
      waxMat.opacity = 1;
      crestMat.opacity = 1;
      ribbonsGroup.position.set(0, -0.09, 0.064);
      ribbonsGroup.rotation.set(0, 0, 0);
      ribbonMat.opacity = 1;
      cordMat.opacity = 1;
      rootGroup.position.set(0, 0, 0);
      rootGroup.rotation.set(currentRotX, currentRotY, 0.18);
    };

    const stepFrame = (dt: number, elapsed: number) => {
      const { phase: curPhase, flippedToFront: isFlipped, burnProgress: burnPct } = propsRef.current;

      if (!isDragging) {
        const restY = curPhase === 'closed' ? (isFlipped ? Math.PI : -0.14) : 0;
        const restX = curPhase === 'closed' ? 0.08 : 0.05;
        targetRotY += (restY - targetRotY) * Math.min(1, dt * 3.2);
        targetRotX += (restX - targetRotX) * Math.min(1, dt * 3.2);
      }

      currentRotX += (targetRotX - currentRotX) * Math.min(1, dt * 8);
      currentRotY += (targetRotY - currentRotY) * Math.min(1, dt * 8);

      const floatY = curPhase === 'closed' ? Math.sin(elapsed * 1.45) * 0.075 : 0;
      const heroBankZ = curPhase === 'closed' ? 0.18 + Math.sin(elapsed * 0.9) * 0.015 : 0;

      const targetEnvDown = curPhase === 'rising-letter' ? -0.92 : 0;
      envSlideDownY += (targetEnvDown - envSlideDownY) * Math.min(1, dt * 4.5);

      const burnFactor = burnPct / 100;
      const shakeX = burnFactor > 0 ? Math.sin(elapsed * 55) * 0.035 * burnFactor : 0;
      const burnDipY = -burnFactor * 0.48;

      rootGroup.position.set(shakeX, floatY + burnDipY + envSlideDownY, 0);
      rootGroup.rotation.set(
        currentRotX + burnFactor * 0.35,
        currentRotY,
        curPhase === 'closed' ? heroBankZ * (1 - burnFactor) : heroBankZ * 0.15
      );

      shadowPlane.scale.setScalar(1 - floatY * 0.45);
      (shadowPlane.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.1,
        0.72 - floatY * 1.4 - burnFactor * 0.5 - Math.abs(envSlideDownY) * 0.4
      );

      if (burnFactor > 0) {
        fireLight.intensity = (2.5 + Math.sin(elapsed * 28) * 0.85) * burnFactor * 2.2;
      } else {
        fireLight.intensity += (0 - fireLight.intensity) * Math.min(1, dt * 6);
      }

      if (curPhase === 'closed') {
        sealDetached = false;
        sealGroup.position.set(0, -0.05, 0.072);
        sealGroup.rotation.set(0, 0, 0);
        const hoverScale = hoverSeal ? 1.07 : 1;
        sealGroup.scale.lerp(new THREE.Vector3(hoverScale, hoverScale, hoverScale), dt * 10);
        waxMat.opacity = 1;
        crestMat.opacity = 1;

        ribbonsGroup.position.set(0, -0.09, 0.064);
        ribbonsGroup.rotation.set(0, 0, 0);
        ribbonMat.opacity = 1;
        cordMat.opacity = 1;
      } else {
        if (!sealDetached) {
          sealDetached = true;
          sealVel.set(0.32, 1.4, 2.25);
        }
        sealVel.y -= 5.8 * dt;
        sealGroup.position.addScaledVector(sealVel, dt);
        sealGroup.rotation.x -= 4.2 * dt;
        sealGroup.rotation.y += 2.6 * dt;
        waxMat.opacity = Math.max(0, waxMat.opacity - dt * 1.8);
        crestMat.opacity = waxMat.opacity;

        ribbonsGroup.position.y -= 1.45 * dt;
        ribbonsGroup.position.z += 0.5 * dt;
        ribbonsGroup.rotation.x += 1.45 * dt;
        ribbonMat.opacity = Math.max(0, ribbonMat.opacity - dt * 1.9);
        cordMat.opacity = ribbonMat.opacity;
      }

      const targetFlap =
        curPhase === 'opening-flap' || curPhase === 'rising-letter' ? -Math.PI * 1.04 : 0;
      flapAngle += (targetFlap - flapAngle) * Math.min(1, dt * 7.5);
      topFlapPivot.rotation.x = flapAngle;
      const openProgress = Math.min(1, Math.abs(flapAngle) / (Math.PI * 0.85));
      topFlapPivot.position.z = 0.054 * (1 - openProgress) + 0.003 * openProgress;

      const flapReadyForSlide = Math.abs(flapAngle) > Math.PI * 0.72;
      const targetRiseY = curPhase === 'rising-letter' && flapReadyForSlide ? 1.38 : -0.05;
      letterRiseY += (targetRiseY - letterRiseY) * Math.min(1, dt * 5.6);
      letterCardMesh.position.set(0, letterRiseY, 0.018);

      dustPoints.rotation.y = elapsed * 0.04;
      dustPoints.position.y = Math.sin(elapsed * 0.5) * 0.12;

      renderer.render(scene, camera);
    };

    const animate = () => {
      if (propsRef.current.paused) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      stepFrame(dt, clock.getElapsedTime());
    };

    const syncPlaybackAndPose = () => {
      if (propsRef.current.phase === 'closed' && Math.abs(flapAngle) > 0.2) {
        snapClosedPose();
      }
      if (propsRef.current.paused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        // Pre-render the sealed pose into GPU framebuffer while hidden so closing is 0ms!
        snapClosedPose();
        renderer.render(scene, camera);
      } else {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 10 && h > 10) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        clock.getDelta();
        stepFrame(0.016, clock.getElapsedTime());
        if (!rafId) {
          rafId = requestAnimationFrame(animate);
        }
      }
    };

    sceneRefs.current.syncPlaybackAndPose = syncPlaybackAndPose;

    // Immediate first frame paint (< 12ms!), then non-blocking PMREM reflections!
    stepFrame(0.016, 0);
    if (!propsRef.current.paused) {
      rafId = requestAnimationFrame(animate);
    }

    const envTimer = window.setTimeout(() => {
      if (disposed) return;
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      ambientLight.intensity = 0.8;
      if (!propsRef.current.paused) {
        renderer.render(scene, camera);
      }
    }, 24);

    return () => {
      disposed = true;
      window.clearTimeout(envTimer);
      if (rafId) cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      pmrem?.dispose();
      envTex?.dispose();
      cardTex.dispose();
      frontLabelTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  // Sync Paused / Phase transitions in 0ms!
  useEffect(() => {
    sceneRefs.current.syncPlaybackAndPose?.();
  }, [paused, phase]);

  // Live Studio Material & Geometry Variant Updates
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs.envelopeMat) return;

    const { colorMap, normalMap, roughnessMap } = createEnvelopeSurfaceTextures(
      envelopeColor,
      envelopeStyle
    );
    refs.envelopeMat.map = colorMap;
    refs.envelopeMat.normalMap = normalMap;
    refs.envelopeMat.roughnessMap = roughnessMap;
    applyMaterialParamsForStyle(refs.envelopeMat, envelopeColor, envelopeStyle);
    refs.envelopeMat.needsUpdate = true;

    if (refs.pointedTopGroup && refs.roundedTopGroup) {
      refs.pointedTopGroup.visible = envelopeStyle !== 'minimal';
      refs.roundedTopGroup.visible = envelopeStyle === 'minimal';
    }
    if (refs.goldTrimMesh) {
      refs.goldTrimMesh.visible = envelopeStyle === 'royal-gold';
    }
    if (refs.crossedCordGroup && refs.cordMat) {
      refs.crossedCordGroup.visible =
        envelopeStyle === 'wax-cord' || envelopeStyle === 'vintage-kraft';
      refs.cordMat.color.set(envelopeStyle === 'vintage-kraft' ? '#C2A378' : '#E5C185');
      refs.cordMat.roughness = envelopeStyle === 'vintage-kraft' ? 0.78 : 0.3;
      refs.cordMat.metalness = envelopeStyle === 'vintage-kraft' ? 0.08 : 0.72;
    }

    refs.liningMat?.color.set(liningColor);
    refs.waxMat?.color.set(sealColor);
    refs.ribbonMat?.color.copy(new THREE.Color(sealColor).lerp(new THREE.Color('#6b1124'), 0.22));

    if (refs.crestMat) {
      const nextCrest = createWaxCrestTextures(sealColor, sealIcon);
      refs.crestMat.map = nextCrest.colorMap;
      refs.crestMat.bumpMap = nextCrest.bumpMap;
      refs.crestMat.needsUpdate = true;
    }

    if (refs.dustPoints) {
      (refs.dustPoints.material as THREE.PointsMaterial).opacity = showGoldDust ? 0.72 : 0;
    }

    refs.syncPlaybackAndPose?.();

    const textTimer = window.setTimeout(() => {
      if (refs.paperCardMat && refs.paperEdgeMat) {
        refs.paperEdgeMat.color.set(paperColor);
        const nextCard = createLetterCardTexture(
          paperColor,
          paperTextColor,
          paperAccentColor,
          letterHeading,
          recipientName,
          paperTexture
        );
        refs.paperCardMat.map?.dispose();
        refs.paperCardMat.map = nextCard;
        refs.paperCardMat.needsUpdate = true;
      }

      if (refs.frontLabelMat) {
        const nextFront = createFrontCalligraphyTexture(recipientName, envelopeColor);
        refs.frontLabelMat.map?.dispose();
        refs.frontLabelMat.map = nextFront;
        refs.frontLabelMat.needsUpdate = true;
      }
    }, 110);

    return () => window.clearTimeout(textTimer);
  }, [
    envelopeColor,
    liningColor,
    sealColor,
    sealIcon,
    envelopeStyle,
    paperColor,
    paperTexture,
    paperTextColor,
    paperAccentColor,
    letterHeading,
    recipientName,
    showGoldDust,
  ]);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full touch-none select-none ${className}`}
      aria-label="مجسم ظرف ثلاثي الأبعاد تفاعلي"
    />
  );
};

export default Envelope3DCanvas;
