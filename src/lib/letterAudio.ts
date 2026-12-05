import { LetterCategory, MelodyPreset } from '../types/letter';

export interface MusicApiTrack {
  id: string;
  title: string;
  artist: string;
  previewUrl: string;
  artworkUrl?: string;
  durationSec?: number;
}

export const MUSIC_MOOD_SUGGESTIONS: Array<{
  id: string;
  label: string;
  query: string;
}> = [
  { id: 'piano', label: 'بيانو شاعري', query: 'Ludovico Einaudi piano' },
  { id: 'romantic', label: 'رومانسي دافئ', query: 'Yiruma River Flows in You' },
  { id: 'oud', label: 'عود شرقي', query: 'Le Trio Joubran' },
  { id: 'violin', label: 'كمان حالم', query: 'Secret Garden Nocturne' },
  { id: 'classic-ar', label: 'موسيقى عربية', query: 'Omar Khairat' },
  { id: 'guitar', label: 'غيتار هادئ', query: 'Gustavo Santaolalla guitar' },
];

export const MELODY_OPTIONS: Array<{
  id: MelodyPreset;
  label: string;
  desc: string;
  mp3Url?: string;
}> = [
  {
    id: 'none',
    label: 'بدون موسيقى خلفية',
    desc: 'قراءة هادئة في صمت أو صوتك المسجل فقط',
  },
  {
    id: 'romantic-song',
    label: 'وعود القلب — بيانو منفرد دافئ',
    desc: 'معزوفة بيانو حقيقية هادئة ومؤثرة للرسائل العاطفية والسرية',
    mp3Url: '/audio/promises-piano.mp3',
  },
  {
    id: 'dreamy-piano',
    label: 'نسيم هادئ — بيانو ناعم للقراءة',
    desc: 'عزف بيانو كلاسيكي مريح يرافق القراءة بهدوء',
    mp3Url: '/audio/fresh-air-piano.mp3',
  },
  {
    id: 'warm-oud',
    label: 'أمسية دافئة — غيتار كلاسيكي وتشيلو',
    desc: 'أوتار غيتار وتشيلو دافئة تناسب رسائل العائلة والأم والإخوة',
    mp3Url: '/audio/evening-guitar-cello.mp3',
  },
  {
    id: 'joyful-breeze',
    label: 'إشراقة — قيثارة وغيتار أكوستيك',
    desc: 'موسيقى آلات وترية مشرقة ولطيفة لرسائل الصداقة والتهنئة',
    mp3Url: '/audio/morning-harp-guitar.mp3',
  },
  {
    id: 'music-box',
    label: 'فالس الليل الشاعري — بيانو كلاسيكي',
    desc: 'معزوفة ليلية رقيقة لرسائل الاعتذار ومنتصف الليل',
    mp3Url: '/audio/nocturne-waltz-piano.mp3',
  },
];

export function getMelodyUrl(preset: MelodyPreset): string | undefined {
  return MELODY_OPTIONS.find((m) => m.id === preset)?.mp3Url;
}

const clientTrackCache = new Map<string, MusicApiTrack[]>();

export async function searchMusicApi(params: {
  q?: string;
  mood?: LetterCategory | string;
}): Promise<MusicApiTrack[]> {
  const key = `${params.q || ''}|${params.mood || ''}`.toLowerCase();
  if (clientTrackCache.has(key)) {
    return clientTrackCache.get(key)!;
  }

  try {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.mood) qs.set('mood', params.mood);
    const res = await fetch(`/api/music/search?${qs.toString()}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.tracks) && data.tracks.length > 0) {
        clientTrackCache.set(key, data.tracks);
        return data.tracks;
      }
    }
  } catch {}

  return [];
}

class RealLetterAudioController {
  private bgmAudio: HTMLAudioElement | null = null;
  private currentUrl = '';
  private fadeInterval: number | null = null;
  private muted = false;

  private ctx: AudioContext | null = null;
  private fireNode: AudioBufferSourceNode | null = null;
  private fireGain: GainNode | null = null;

  private ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playPaperSfx(type: 'open' | 'close' | 'seal' | 'burn-whoosh') {
    if (this.muted) return;
    this.ensureCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const dur = type === 'burn-whoosh' ? 1.35 : 0.16;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (last + 0.06 * w) / 1.06;
      last = data[i];
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    if (type === 'burn-whoosh') {
      filter.frequency.setValueAtTime(200, now);
      filter.frequency.exponentialRampToValueAtTime(850, now + 0.4);
      filter.frequency.exponentialRampToValueAtTime(140, now + 1.3);
    } else if (type === 'seal') {
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    } else {
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.15);
    }

    const g = this.ctx.createGain();
    const peak = type === 'burn-whoosh' ? 0.48 : 0.12;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + (type === 'burn-whoosh' ? 0.22 : 0.03));
    g.gain.exponentialRampToValueAtTime(0.001, now + dur - 0.01);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur);
  }

  async startUrl(url: string, targetVolume = 0.42): Promise<boolean> {
    if (!url) {
      this.stopMelody();
      return false;
    }

    if (this.fadeInterval !== null) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }

    if (!this.bgmAudio) {
      this.bgmAudio = new Audio();
      this.bgmAudio.loop = true;
      // 'none': never download a 3–12MB track until the user actually opens
      // the envelope or taps — the old 'auto' fetched it for every visitor.
      this.bgmAudio.preload = 'none';
    }

    const resolvedTarget = url.startsWith('http')
      ? url
      : new URL(url, window.location.origin).href;

    if (this.currentUrl !== resolvedTarget) {
      this.bgmAudio.pause();
      this.bgmAudio.src = resolvedTarget;
      this.bgmAudio.currentTime = 0;
      this.currentUrl = resolvedTarget;
    }

    this.bgmAudio.muted = this.muted;
    const clamped = Math.max(0.02, Math.min(1, targetVolume));

    // If already playing this exact track, smoothly adjust volume without restarting!
    if (!this.bgmAudio.paused) {
      this.bgmAudio.volume = clamped;
      return true;
    }

    this.bgmAudio.volume = 0.03;
    try {
      await this.bgmAudio.play();
      let vol = 0.03;
      this.fadeInterval = window.setInterval(() => {
        if (!this.bgmAudio) return;
        vol = Math.min(clamped, vol + 0.04);
        this.bgmAudio.volume = vol;
        if (vol >= clamped && this.fadeInterval !== null) {
          clearInterval(this.fadeInterval);
          this.fadeInterval = null;
        }
      }, 60);
      return true;
    } catch {
      return false;
    }
  }

  startMelody(preset: MelodyPreset, targetVolume = 0.42) {
    const url = getMelodyUrl(preset);
    if (!url || preset === 'none') {
      this.stopMelody();
      return;
    }
    this.startUrl(url, targetVolume);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number) {
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.max(0, Math.min(1, vol));
    }
  }

  isPlayingUrl(url: string): boolean {
    if (!this.bgmAudio || this.bgmAudio.paused || !url) return false;
    const resolved = url.startsWith('http') ? url : new URL(url, window.location.origin).href;
    return this.currentUrl === resolved;
  }

  stopMelody() {
    if (this.fadeInterval !== null) {
      clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
    if (this.bgmAudio) {
      this.bgmAudio.pause();
    }
  }

  startFireAmbience(intensity = 0.18) {
    this.stopFireAmbience();
    this.ensureCtx();
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = (b0 + 0.02 * white) / 1.02;
      data[i] = b0 * 2.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 310;

    const g = this.ctx.createGain();
    g.gain.value = intensity;

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    noise.start();

    this.fireNode = noise;
    this.fireGain = g;
  }

  stopFireAmbience() {
    if (this.fireNode) {
      try {
        this.fireNode.stop();
      } catch {}
      this.fireNode.disconnect();
      this.fireNode = null;
    }
    if (this.fireGain) {
      this.fireGain.disconnect();
      this.fireGain = null;
    }
  }
}

export const letterAudio = new RealLetterAudioController();

export async function uploadFileAsDataUrl(filename: string, dataUrl: string): Promise<string> {
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, dataUrl }),
  });
  if (!res.ok) throw new Error('فشل رفع الملف');
  const json = await res.json();
  return json.url as string;
}

export function readFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
