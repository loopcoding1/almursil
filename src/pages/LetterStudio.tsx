import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlignCenter,
  AlignJustify,
  AlignRight,
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Flame,
  ImagePlus,
  Italic,
  Lock,
  Mail,
  MailOpen,
  Mic,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  EnvelopeStyle,
  FontWeightValue,
  LetterFont,
  PaperTexture,
  PrivateLetter,
  SceneParticles,
  SealIconType,
  SenderVisibilityMode,
} from '../types/letter';
import { LETTER_PRESETS } from '../lib/letterPresets';
import {
  ENVELOPE_DESIGNS,
  getEnvelopeSpec,
  getPaperSpec,
  PAPER_DESIGNS,
} from '../lib/stationeryCatalog';
import {
  letterAudio,
  MUSIC_MOOD_SUGGESTIONS,
  MusicApiTrack,
  readFileToDataUrl,
  searchMusicApi,
  uploadFileAsDataUrl,
} from '../lib/letterAudio';
import { Interactive3DLetter } from '../components/Interactive3DLetter';
import { ShareLetterModal } from '../components/ShareLetterModal';

const ENVELOPE_SWATCHES = [
  '#4E1629', // Deep Burgundy Velvet
  '#2A162B', // Royal Aubergine
  '#7C2D12', // Warm Terracotta
  '#134E3A', // Royal Emerald
  '#1E293B', // Midnight Navy
  '#5B4B8A', // Muted Plum Violet
  '#6E4E37', // Vintage Mocha
  '#18181B', // Obsidian Velvet
  '#D6C5B3', // Warm Sand Linen
  '#F6F1E7', // Classic Cotton Ivory
];

const SEAL_SWATCHES = [
  '#9E243B', // Classic Crimson Wax
  '#7F1D1D', // Deep Bordeaux Wax
  '#B45309', // Antique Gold Wax
  '#115E59', // Emerald Wax
  '#312E81', // Royal Indigo Wax
  '#27272A', // Black Obsidian Wax
];

const LINING_SWATCHES = [
  '#E5C185', // Champagne Gold Foil
  '#FDE6D2', // Warm Peach Silk
  '#E2E8F0', // Silver Pearl
  '#D1FAE5', // Soft Sage Silk
  '#9E243B', // Crimson Satin
  '#1E293B', // Navy Satin
];

const PAPER_SWATCHES = [
  '#FFFDF8', // Cotton Ivory
  '#FFFFFF', // Pure White Linen
  '#F6ECDC', // Vintage Parchment
  '#FDF2F4', // Blush Rose Cotton
  '#F1F6F2', // Sage Botanical Paper
  '#EFF6FA', // Sky Correspondence Paper
  '#F3F0FF', // Soft Lavender Paper
  '#F2F1EE', // Stone Grey Paper
  '#141926', // Midnight Luxury Card
  '#211018', // Dark Burgundy Card
];

const INK_SWATCHES = [
  '#2B1628', // Plum Black Ink
  '#141517', // Carbon Fountain Ink
  '#1E3A8A', // Royal Blue Ink
  '#4A1525', // Bordeaux Wine Ink
  '#3E2415', // Warm Sepia Ink
  '#13382C', // Forest Green Ink
  '#3B0764', // Deep Violet Ink
  '#475569', // Slate Grey Ink
  '#F8FAFC', // Ivory Ink (for dark paper)
  '#F5D08A', // Gold Metallic Ink (for dark paper)
];

const SCENE_PRESETS = [
  { label: 'أستوديو دافئ', top: '#EED5BE', bottom: '#D9B89C' },
  { label: 'مساء مخملي', top: '#1B0D1E', bottom: '#0C060E' },
  { label: 'مدفأة الليل', top: '#24120B', bottom: '#110704' },
  { label: 'زمرد ملكي', top: '#0A291F', bottom: '#051610' },
  { label: 'سماء هادئة', top: '#1E293B', bottom: '#0F172A' },
];

const ARABIC_FONT_OPTIONS: Array<{ id: LetterFont; label: string; cls: string }> = [
  { id: 'amiri', label: 'الأميري الأدبي', cls: 'font-letter-amiri text-base' },
  { id: 'ruqaa', label: 'عارف رقعة الديواني', cls: 'font-letter-ruqaa text-base' },
  { id: 'scheherazade', label: 'شهرزاد التراثي', cls: 'font-letter-scheherazade text-base' },
  { id: 'naskh', label: 'نوتو نسخ الواضح', cls: 'font-letter-naskh text-sm' },
  { id: 'kufi', label: 'ريم كوفي الهندسي', cls: 'font-letter-kufi text-sm' },
  { id: 'cairo', label: 'خط القاهرة', cls: 'font-letter-cairo text-xs' },
  { id: 'readex', label: 'ريدكس العصري', cls: 'font-letter-readex text-xs' },
  { id: 'tajawal', label: 'تجوال الناعم', cls: 'font-letter-tajawal text-xs' },
];

const WEIGHT_OPTIONS: Array<{ value: FontWeightValue; label: string }> = [
  { value: 300, label: 'رفيع' },
  { value: 400, label: 'عادي' },
  { value: 500, label: 'متوسط' },
  { value: 600, label: 'شبه عريض' },
  { value: 700, label: 'عريض' },
  { value: 800, label: 'سميك' },
];

const SoftSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
      checked ? 'bg-[#141517]' : 'bg-black/15'
    }`}
  >
    <span
      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
        checked ? '-translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

// Unguessable public slug: `mirsal-` + 10 chars from crypto randomness
// (~52 bits of entropy — guessing a link is infeasible, unlike the old
// 4-digit slug with only 9,000 possibilities).
function generateSlug(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint32Array(10);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `mirsal-${out}`;
}

// Category lookup that understands variants: two presets can share a
// category (e.g. the two apology templates); ?variant=N picks the Nth one.
function presetForCategory(cat: string | null, variant: string | null) {
  const matches = LETTER_PRESETS.filter((p) => p.category === cat);
  if (matches.length === 0) return LETTER_PRESETS[0];
  const idx = Math.max(0, Math.min(Number(variant || 0) || 0, matches.length - 1));
  return matches[idx];
}

// Ask the server whether a slug is already taken; regenerate on collision.
// Returns the original letter unchanged when the server cannot be reached
// (the save will then report its own error instead of failing silently).
async function ensureUniqueSlug(target: PrivateLetter): Promise<PrivateLetter> {
  let candidate = target;
  for (let i = 0; i < 5; i++) {
    try {
      const res = await fetch(`/api/public/letters/${encodeURIComponent(candidate.slug)}`);
      if (res.status === 404) return candidate;
    } catch {
      return candidate;
    }
    candidate = { ...candidate, slug: generateSlug() };
  }
  return candidate;
}

export const LetterStudio: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();

  const [letter, setLetter] = useState<PrivateLetter | null>(() => {
    if (!id || id === 'new') {
      const catParam = searchParams.get('category');
      const toParam = searchParams.get('to');
      const paperParam = searchParams.get('paper') as PaperTexture | null;
      const envParam = searchParams.get('envelope') as EnvelopeStyle | null;
      const preset =
        presetForCategory(catParam, searchParams.get('variant'));
      const built = preset.buildLetter();
      built.id = `letter-${Date.now()}`;
      built.slug = generateSlug();
      built.status = 'sealed';
      built.replies = [];
      built.views = 0;
      built.telemetry = { readSeconds: 0, audioPlays: 0, identityRevealed: false };
      if (toParam) {
        built.recipientName = toParam;
        built.envelope.frontCalligraphy = `إلى ${toParam}`;
      }
      if (paperParam && PAPER_DESIGNS.some((p) => p.id === paperParam)) {
        const ps = getPaperSpec(paperParam);
        built.paper.texture = ps.id;
        built.paper.backgroundColor = ps.recommendedBg;
        built.paper.textColor = ps.recommendedText;
        built.paper.accentColor = ps.recommendedAccent;
      }
      if (envParam && ENVELOPE_DESIGNS.some((e) => e.id === envParam)) {
        const es = getEnvelopeSpec(envParam);
        built.envelope.style = es.id;
        built.envelope.color = es.recommendedColor;
        built.envelope.liningColor = es.recommendedLining;
        built.envelope.sealColor = es.recommendedSeal;
      }
      return built;
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<
    'envelope' | 'paper' | 'content' | 'secret' | 'audio'
  >(() => (searchParams.get('paper') ? 'paper' : 'envelope'));
  const [contentSubTab, setContentSubTab] = useState<'write' | 'typography'>('write');
  const [previewForce, setPreviewForce] = useState<'auto' | 'closed' | 'open'>(() =>
    searchParams.get('paper') ? 'open' : 'closed'
  );
  const [mobilePane, setMobilePane] = useState<'controls' | 'preview'>('controls');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saving');
  const [showShare, setShowShare] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [previewingUrl, setPreviewingUrl] = useState<string | null>(null);
  const [musicQuery, setMusicQuery] = useState('');
  const [apiTracks, setApiTracks] = useState<MusicApiTrack[]>([]);
  const [loadingMusic, setLoadingMusic] = useState(false);

  // Load suitable API music tracks when opening the Audio tab or changing category
  useEffect(() => {
    if (activeTab !== 'audio' || !letter) return;
    let cancelled = false;
    setLoadingMusic(true);
    searchMusicApi({ mood: letter.category }).then((tracks) => {
      if (!cancelled) {
        setApiTracks(tracks);
        setLoadingMusic(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, letter?.category]);

  const runMusicSearch = async (queryText: string) => {
    setLoadingMusic(true);
    const tracks = await searchMusicApi(
      queryText.trim() ? { q: queryText.trim() } : { mood: letter?.category || 'secret' }
    );
    setApiTracks(tracks);
    setLoadingMusic(false);
  };

  useEffect(() => {
    return () => {
      letterAudio.stopMelody();
    };
  }, []);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    const load = async () => {
      if (id && id !== 'new') {
        try {
          const res = await fetch('/api/letters');
          if (res.ok) {
            const data = await res.json();
            const found = (data.letters || []).find(
              (x: PrivateLetter) => x.id === id || x.slug === id
            );
            if (found) {
              setLetter(found);
              return;
            }
          }
        } catch {}
      }

      if (letter && (!id || id === 'new')) {
        const unique = await ensureUniqueSlug(letter);
        if (unique.slug !== letter.slug) setLetter(unique);
        persistLetter(unique);
        return;
      }

      const catParam = searchParams.get('category');
      const toParam = searchParams.get('to');
      const preset =
        presetForCategory(catParam, searchParams.get('variant'));
      const built = preset.buildLetter();
      if (id === 'new') {
        built.id = `letter-${Date.now()}`;
        built.slug = generateSlug();
        built.status = 'sealed';
        built.replies = [];
        built.views = 0;
        built.telemetry = { readSeconds: 0, audioPlays: 0, identityRevealed: false };
      }
      if (toParam) {
        built.recipientName = toParam;
        built.envelope.frontCalligraphy = `إلى ${toParam}`;
      }
      const uniqueBuilt = await ensureUniqueSlug(built);
      setLetter(uniqueBuilt);
      persistLetter(uniqueBuilt);
    };
    load();
  }, [id]);

  const saveTimerRef = useRef<number | null>(null);
  const latestLetterRef = useRef<PrivateLetter | null>(letter);
  latestLetterRef.current = letter;

  // Idle-preload the 6 WebP paper textures once Studio settles (browser idle,
  // not a fixed timer) so clicking any paper model is 0ms!
  useEffect(() => {
    const preloadPapers = () => {
      const seen = new Set<string>();
      for (const p of PAPER_DESIGNS) {
        if (p.textureUrl && !seen.has(p.textureUrl)) {
          seen.add(p.textureUrl);
          const img = new Image();
          img.src = p.textureUrl;
        }
      }
    };
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timer: number | undefined;
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(preloadPapers, { timeout: 3000 });
    } else {
      timer = window.setTimeout(preloadPapers, 1500);
    }
    return () => {
      if (idleId !== undefined) win.cancelIdleCallback?.(idleId);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  const flushPersistNow = async (target: PrivateLetter) => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setSaveState('saving');
    try {
      const res = await fetch('/api/letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letter: target }),
      });
      setSaveState(res.ok ? 'saved' : 'error');
    } catch {
      setSaveState('error');
    }
  };

  const persistLetter = (next: PrivateLetter) => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    setSaveState('saving');
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      flushPersistNow(next);
    }, 650);
  };

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null && latestLetterRef.current) {
        window.clearTimeout(saveTimerRef.current);
        fetch('/api/letters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ letter: latestLetterRef.current }),
          keepalive: true,
        }).catch(() => {});
      }
    };
  }, []);

  const updateLetter = (updater: (prev: PrivateLetter) => PrivateLetter) => {
    setLetter((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      persistLetter(next);
      return next;
    });
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        setUploading(true);
        reader.onloadend = async () => {
          try {
            const url = await uploadFileAsDataUrl('voice-message.webm', String(reader.result));
            updateLetter((p) => ({
              ...p,
              audio: {
                ...p.audio,
                enabled: true,
                voiceUrl: url,
                voiceLabel:
                  p.privacy.senderMode === 'visible'
                    ? `رسالة بصوت ${p.senderName}`
                    : 'رسالة صوتية سرية',
              },
            }));
          } catch {
            updateLetter((p) => ({
              ...p,
              audio: { ...p.audio, enabled: true, voiceUrl: URL.createObjectURL(blob) },
            }));
          } finally {
            setUploading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
      setRecSec(0);
      recTimerRef.current = window.setInterval(() => setRecSec((s) => s + 1), 1000);
    } catch {
      alert('تعذر الوصول للميكروفون، يمكنك رفع ملف صوتي بدلاً من ذلك.');
    }
  };

  const stopVoiceRecording = () => {
    if (recTimerRef.current) clearInterval(recTimerRef.current);
    mediaRecRef.current?.stop();
    setRecording(false);
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await readFileToDataUrl(file);
      const url = await uploadFileAsDataUrl(file.name, dataUrl);
      updateLetter((p) => ({
        ...p,
        audio: {
          ...p.audio,
          enabled: true,
          voiceUrl: url,
          voiceLabel: file.name.replace(/\.[^/.]+$/, ''),
        },
      }));
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await readFileToDataUrl(file);
      const url = await uploadFileAsDataUrl(file.name, dataUrl);
      updateLetter((p) => ({
        ...p,
        content: { ...p.content, photoUrl: url },
      }));
    } finally {
      setUploading(false);
    }
  };

  const setTonightMidnight = () => {
    const now = new Date();
    const tonight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    const localIso = new Date(tonight.getTime() - tonight.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    updateLetter((p) => ({
      ...p,
      mechanics: { ...p.mechanics, unlockAt: localIso },
    }));
  };

  if (!letter) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F5F2]">
        <p className="text-sm text-[#78716C]">جاري التحميل...</p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="h-dvh overflow-hidden bg-[#F2F1ED] text-[#141517] flex flex-col">
      {/* Calm Compact Top Bar with Quick Navigation Links */}
      <header className="px-4 sm:px-6 pt-2.5 pb-1.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            aria-label="الرئيسية"
            className="w-9 h-9 rounded-full bg-white border border-black/[0.06] flex items-center justify-center hover:bg-black/4 transition-colors"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
          <div>
            <h1 className="font-bold text-sm leading-tight">أستوديو التصميم</h1>
            <p className="text-[11px] text-[#78716C]">
              {saveState === 'saving'
                ? 'جاري الحفظ...'
                : saveState === 'error'
                  ? 'تعذّر الحفظ — أعد المحاولة'
                  : 'تم الحفظ'}
              {saveState === 'error' && letter && (
                <button
                  type="button"
                  onClick={() => flushPersistNow(letter)}
                  className="mr-2 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-bold hover:bg-red-100 cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              )}
            </p>
          </div>

          <nav className="hidden xl:flex items-center gap-1 mr-3 bg-white/80 px-1.5 py-1 rounded-full border border-black/[0.05]">
            <Link
              to="/"
              className="px-3 py-1 rounded-full text-xs font-medium text-[#6E6A63] hover:text-[#141517] hover:bg-black/[0.04]"
            >
              الرئيسية
            </Link>
            <Link
              to="/templates"
              className="px-3 py-1 rounded-full text-xs font-medium text-[#6E6A63] hover:text-[#141517] hover:bg-black/[0.04]"
            >
              المعرض
            </Link>
            <Link
              to="/letters"
              className="px-3 py-1 rounded-full text-xs font-medium text-[#6E6A63] hover:text-[#141517] hover:bg-black/[0.04]"
            >
              رسائلي
            </Link>
            <Link
              to="/insights"
              className="px-3 py-1 rounded-full text-xs font-medium text-[#6E6A63] hover:text-[#141517] hover:bg-black/[0.04]"
            >
              التفاعل
            </Link>
          </nav>
        </div>

        {/* Mobile Segmented Switch */}
        <div className="flex lg:hidden bg-white p-1 rounded-full border border-black/[0.06]">
          <button
            type="button"
            onClick={() => setMobilePane('controls')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              mobilePane === 'controls' ? 'bg-[#141517] text-white' : 'text-[#6E6A63]'
            }`}
          >
            التخصيص
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('preview')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              mobilePane === 'preview' ? 'bg-[#141517] text-white' : 'text-[#6E6A63]'
            }`}
          >
            المعاينة الحية
          </button>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (letter) await flushPersistNow(letter);
            setShowShare(true);
          }}
          className="h-10 px-5 rounded-full bg-[#141517] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-black/85 transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" strokeWidth={1.8} />
          حفظ ومشاركة
        </button>
      </header>

      {/* Spacious Viewport-Locked 2-Card Workspace (Zero Page Scroll!) */}
      <div className="flex-1 min-h-0 p-2.5 sm:p-4 pt-1.5 flex flex-col lg:flex-row gap-3.5 overflow-hidden">
        {/* Controls Card (Scrolls internally only) */}
        <aside
          className={`lg:w-[430px] h-full min-h-0 bg-white rounded-[24px] border border-black/[0.05] shadow-[0_10px_35px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden shrink-0 ${
            mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Dedicated 5-Tab Bar: الظرف | الورقة | النص | السرية | الصوت */}
          <div className="p-3 border-b border-black/[0.05]">
            <div className="grid grid-cols-5 gap-1 bg-[#F4F3EF] p-1 rounded-2xl">
              {[
                { id: 'envelope', label: 'الظرف', icon: Mail, force: 'closed' as const },
                { id: 'paper', label: 'الورقة', icon: ScrollText, force: 'open' as const },
                { id: 'content', label: 'النص', icon: FileText, force: 'open' as const },
                { id: 'secret', label: 'السرية', icon: EyeOff, force: 'closed' as const },
                { id: 'audio', label: 'الصوت', icon: Volume2, force: 'auto' as const },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id as typeof activeTab);
                      if (t.force !== 'auto') setPreviewForce(t.force);
                    }}
                    className={`py-2 rounded-xl text-[11px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 transition-all cursor-pointer ${
                      active ? 'bg-white text-[#141517] shadow-2xs' : 'text-[#78716C]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 overflow-y-auto flex-1 min-h-0 space-y-5">
            {/* ==============================================================
                TAB 1: FULL 3D ENVELOPE, WAX SEAL & SCENE LIGHTING CUSTOMIZER
               ============================================================== */}
            {activeTab === 'envelope' && (
              <div className="space-y-5">
                {/* Envelope Fabric / Style Visual Gallery (10 3D Designs) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#57534E]">
                      نماذج وخامات الظرف ثلاثي الأبعاد ({ENVELOPE_DESIGNS.length} تصاميم)
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {ENVELOPE_DESIGNS.map((st) => {
                      const selected = letter.envelope.style === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            setPreviewForce('closed');
                            updateLetter((p) => ({
                              ...p,
                              envelope: {
                                ...p.envelope,
                                style: st.id as EnvelopeStyle,
                                color: st.recommendedColor,
                                liningColor: st.recommendedLining,
                                sealColor: st.recommendedSeal,
                              },
                            }));
                          }}
                          className={`p-2.5 rounded-2xl border text-right flex items-start gap-2.5 cursor-pointer transition-all ${
                            selected
                              ? 'border-[#141517] bg-[#F6F5F2] shadow-2xs'
                              : 'border-black/[0.07] bg-white hover:bg-[#F9F8F6]'
                          }`}
                        >
                          {/* Mini Envelope Swatch */}
                          <span
                            className="w-10 h-8 rounded-lg shrink-0 border border-black/15 relative overflow-hidden flex items-center justify-center shadow-2xs mt-0.5"
                            style={{ background: st.previewSwatchStyle }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/50 shadow-2xs"
                              style={{ backgroundColor: st.recommendedSeal }}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-bold text-[#141517] truncate">
                              {st.title}
                            </span>
                            <span className="block text-[10px] text-[#78716C] leading-snug line-clamp-2 mt-0.5">
                              {st.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Envelope Color */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#57534E]">لون الظرف الخارجي</span>
                    <label className="inline-flex items-center gap-2 text-xs text-[#78716C] cursor-pointer">
                      <span className="font-mono text-[11px]">{letter.envelope.color}</span>
                      <input
                        type="color"
                        value={letter.envelope.color}
                        onChange={(e) => {
                          setPreviewForce('closed');
                          updateLetter((p) => ({
                            ...p,
                            envelope: { ...p.envelope, color: e.target.value },
                          }));
                        }}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ENVELOPE_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setPreviewForce('closed');
                          updateLetter((p) => ({
                            ...p,
                            envelope: { ...p.envelope, color: hex },
                          }));
                        }}
                        className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                          letter.envelope.color.toLowerCase() === hex.toLowerCase()
                            ? 'scale-115 ring-2 ring-[#141517] ring-offset-2'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Inner Pocket Lining Color */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#57534E]">لون البطانة الداخلية للظرف</span>
                    <input
                      type="color"
                      value={letter.envelope.liningColor}
                      onChange={(e) =>
                        updateLetter((p) => ({
                          ...p,
                          envelope: { ...p.envelope, liningColor: e.target.value },
                        }))
                      }
                      className="w-7 h-7 rounded-lg cursor-pointer border-0"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {LINING_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          updateLetter((p) => ({
                            ...p,
                            envelope: { ...p.envelope, liningColor: hex },
                          }))
                        }
                        className={`w-6 h-6 rounded-full border cursor-pointer ${
                          letter.envelope.liningColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-115 ring-2 ring-[#141517] ring-offset-1'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Wax Seal Color & Icon */}
                <div className="rounded-2xl bg-[#F6F5F2] p-4 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#141517]">لون الختم الشمعي والشرائط</span>
                    <input
                      type="color"
                      value={letter.envelope.sealColor}
                      onChange={(e) => {
                        setPreviewForce('closed');
                        updateLetter((p) => ({
                          ...p,
                          envelope: { ...p.envelope, sealColor: e.target.value },
                        }));
                      }}
                      className="w-7 h-7 rounded-lg cursor-pointer border-0"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SEAL_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setPreviewForce('closed');
                          updateLetter((p) => ({
                            ...p,
                            envelope: { ...p.envelope, sealColor: hex },
                          }));
                        }}
                        className={`w-6 h-6 rounded-full border cursor-pointer ${
                          letter.envelope.sealColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-115 ring-2 ring-[#141517] ring-offset-1'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <div>
                    <span className="block text-xs text-[#78716C] mb-1.5">نقش الختم المحفور</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'rose', label: 'زخرفة وردة' },
                        { id: 'heart', label: 'قلب' },
                        { id: 'feather', label: 'ريشة' },
                        { id: 'crown', label: 'تاج' },
                        { id: 'star', label: 'نجمة' },
                        { id: 'dove', label: 'شعاع' },
                      ].map((ic) => (
                        <button
                          key={ic.id}
                          type="button"
                          onClick={() => {
                            setPreviewForce('closed');
                            updateLetter((p) => ({
                              ...p,
                              envelope: { ...p.envelope, sealIcon: ic.id as SealIconType },
                            }));
                          }}
                          className={`py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                            letter.envelope.sealIcon === ic.id
                              ? 'bg-[#141517] text-white'
                              : 'bg-white text-[#57534E]'
                          }`}
                        >
                          {ic.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Envelope Front Title */}
                <div>
                  <label className="block text-xs font-semibold text-[#57534E] mb-1.5">
                    العبارة الظاهرة أعلى مشهد الظرف
                  </label>
                  <input
                    type="text"
                    value={letter.envelope.frontCalligraphy}
                    onChange={(e) =>
                      updateLetter((p) => ({
                        ...p,
                        envelope: { ...p.envelope, frontCalligraphy: e.target.value },
                      }))
                    }
                    className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-xs outline-none"
                  />
                </div>

                {/* Scene Background & Particles */}
                <div className="pt-2 border-t border-black/[0.06] space-y-3">
                  <span className="block text-xs font-semibold text-[#57534E]">
                    إضاءة وخلفية المشهد
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SCENE_PRESETS.map((sp) => (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() =>
                          updateLetter((p) => ({
                            ...p,
                            scene: { ...p.scene, bgTop: sp.top, bgBottom: sp.bottom },
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-[#F4F3EF] hover:bg-black/8 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ background: `linear-gradient(135deg, ${sp.top}, ${sp.bottom})` }}
                        />
                        {sp.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#F6F5F2] p-2.5 flex items-center justify-between">
                      <span className="text-xs text-[#57534E]">أعلى الخلفية</span>
                      <input
                        type="color"
                        value={letter.scene.bgTop}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            scene: { ...p.scene, bgTop: e.target.value },
                          }))
                        }
                        className="w-6 h-6 rounded cursor-pointer border-0"
                      />
                    </div>
                    <div className="rounded-xl bg-[#F6F5F2] p-2.5 flex items-center justify-between">
                      <span className="text-xs text-[#57534E]">أسفل الخلفية</span>
                      <input
                        type="color"
                        value={letter.scene.bgBottom}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            scene: { ...p.scene, bgBottom: e.target.value },
                          }))
                        }
                        className="w-6 h-6 rounded cursor-pointer border-0"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'embers', label: 'شرر دافئ' },
                      { id: 'gold-dust', label: 'ذرات ذهب' },
                      { id: 'petals', label: 'بتلات ورد' },
                      { id: 'stars', label: 'نجوم' },
                      { id: 'none', label: 'بدون مؤثرات' },
                    ].map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() =>
                          updateLetter((p) => ({
                            ...p,
                            scene: { ...p.scene, particles: pt.id as SceneParticles },
                          }))
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                          letter.scene.particles === pt.id
                            ? 'bg-[#141517] text-white'
                            : 'bg-[#F4F3EF] text-[#57534E]'
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ==============================================================
                TAB 2: REALISTIC STATIONERY PAPER, COLORS & ARABIC TYPOGRAPHY
               ============================================================== */}
            {activeTab === 'paper' && (
              <div className="space-y-5">
                {/* Physical Paper Texture & Style Visual Gallery (14 Realistic Models) */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-xs font-semibold text-[#57534E]">
                      معرض نماذج الورق الحقيقي ({PAPER_DESIGNS.length} نموذجاً)
                    </label>
                    <span className="text-[11px] text-[#78716C]">اختر شكل وملمس الورقة</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {PAPER_DESIGNS.map((tx) => {
                      const selected = letter.paper.texture === tx.id;
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => {
                            setPreviewForce('open');
                            updateLetter((p) => ({
                              ...p,
                              paper: {
                                ...p.paper,
                                texture: tx.id as PaperTexture,
                                backgroundColor: tx.recommendedBg,
                                textColor: tx.recommendedText,
                                accentColor: tx.recommendedAccent,
                              },
                            }));
                          }}
                          className={`group p-2 rounded-2xl border text-right flex flex-col gap-2 cursor-pointer transition-all ${
                            selected
                              ? 'border-[#141517] bg-[#F6F5F2] ring-1 ring-[#141517]/15'
                              : 'border-black/[0.07] bg-white hover:border-black/20'
                          }`}
                        >
                          {/* Miniature Realistic Paper Sheet Preview */}
                          <div className="relative w-full h-20 rounded-xl bg-[#EAE7E0] p-2 flex items-center justify-center overflow-hidden">
                            <div
                              className="relative w-full h-full rounded-[2px] shadow-sm overflow-hidden flex flex-col items-center justify-center gap-1 px-3"
                              style={{
                                backgroundColor: tx.recommendedBg,
                                backgroundImage:
                                  tx.photoMode === 'dark-card'
                                    ? undefined
                                    : `url(${tx.thumbUrl})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                boxShadow:
                                  tx.edgeStyle === 'burnt'
                                    ? 'inset 0 0 10px rgba(24,10,3,0.85), 0 3px 8px rgba(0,0,0,0.2)'
                                    : '0 3px 8px rgba(0,0,0,0.14)',
                              }}
                            >
                              {tx.id === 'airmail-paravion' && (
                                <span
                                  className="pointer-events-none absolute inset-0 border-[3px]"
                                  style={{
                                    borderImage:
                                      'repeating-linear-gradient(-45deg, #be123c 0 4px, transparent 4px 7px, #1d4ed8 7px 11px, transparent 11px 14px) 4',
                                  }}
                                />
                              )}
                              {(tx.id === 'gold-bordered' ||
                                tx.id === 'midnight-velvet' ||
                                tx.id === 'ottoman-arabesque') && (
                                <span
                                  className="pointer-events-none absolute inset-1.5 border"
                                  style={{ borderColor: `${tx.recommendedAccent}75` }}
                                />
                              )}
                              {tx.id === 'lined-paper' && (
                                <span
                                  className="pointer-events-none absolute inset-x-2 inset-y-2 opacity-35"
                                  style={{
                                    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 7px, ${tx.recommendedText} 7px 8px)`,
                                  }}
                                />
                              )}
                              {tx.id === 'french-grid' && (
                                <span
                                  className="pointer-events-none absolute inset-1 opacity-25"
                                  style={{
                                    backgroundImage: `linear-gradient(to right, ${tx.recommendedAccent} 1px, transparent 1px), linear-gradient(to bottom, ${tx.recommendedAccent} 1px, transparent 1px)`,
                                    backgroundSize: '8px 8px',
                                  }}
                                />
                              )}
                              {/* Simulated Arabic Calligraphy Preview Lines */}
                              <span
                                className="w-10 h-1 rounded-full opacity-75 relative z-10"
                                style={{ backgroundColor: tx.recommendedAccent }}
                              />
                              <span
                                className="w-16 h-1 rounded-full opacity-45 relative z-10"
                                style={{ backgroundColor: tx.recommendedText }}
                              />
                              <span
                                className="w-12 h-1 rounded-full opacity-35 relative z-10"
                                style={{ backgroundColor: tx.recommendedText }}
                              />
                            </div>

                            {selected && (
                              <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-[#141517] text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3" strokeWidth={2.4} />
                              </span>
                            )}
                            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/55 backdrop-blur-xs text-[9px] font-medium text-white">
                              {tx.badge}
                            </span>
                          </div>

                          <div className="px-0.5">
                            <div className="text-xs font-bold text-[#141517] truncate">
                              {tx.title}
                            </div>
                            <div className="text-[10px] text-[#78716C] leading-snug line-clamp-1 mt-0.5">
                              {tx.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Paper Background Color */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#57534E]">لون ورقة الرسالة</span>
                    <label className="inline-flex items-center gap-2 text-xs text-[#78716C] cursor-pointer">
                      <span className="font-mono text-[11px]">{letter.paper.backgroundColor}</span>
                      <input
                        type="color"
                        value={letter.paper.backgroundColor}
                        onChange={(e) => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: { ...p.paper, backgroundColor: e.target.value },
                          }));
                        }}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PAPER_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: { ...p.paper, backgroundColor: hex },
                          }));
                        }}
                        className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                          letter.paper.backgroundColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-115 ring-2 ring-[#141517] ring-offset-2'
                            : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Ink / Font Color */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#57534E]">لون حبر الكتابة</span>
                    <label className="inline-flex items-center gap-2 text-xs text-[#78716C] cursor-pointer">
                      <span className="font-mono text-[11px]">{letter.paper.textColor}</span>
                      <input
                        type="color"
                        value={letter.paper.textColor}
                        onChange={(e) => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: { ...p.paper, textColor: e.target.value },
                          }));
                        }}
                        className="w-7 h-7 rounded-lg cursor-pointer border-0"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {INK_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: { ...p.paper, textColor: hex },
                          }));
                        }}
                        className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                          letter.paper.textColor.toLowerCase() === hex.toLowerCase()
                            ? 'scale-115 ring-2 ring-[#141517] ring-offset-2'
                            : 'border-black/20'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Accent / Filigree / Signature Color */}
                <div className="rounded-2xl bg-[#F6F5F2] p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold">لون الإطار والزخرفة والتوقيع</div>
                    <div className="text-[11px] text-[#78716C]">يلوّن التحية، التوقيع، وزخارف الورقة</div>
                  </div>
                  <input
                    type="color"
                    value={letter.paper.accentColor}
                    onChange={(e) => {
                      setPreviewForce('open');
                      updateLetter((p) => ({
                        ...p,
                        paper: { ...p.paper, accentColor: e.target.value },
                      }));
                    }}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0"
                  />
                </div>

                {/* Quick Jump to Full Text & Font Settings */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('content');
                    setContentSubTab('typography');
                    setPreviewForce('open');
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-[#F4F3EF] hover:bg-[#141517] hover:text-white text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Type className="w-4 h-4" strokeWidth={1.75} />
                    إعدادات الخط، الحجم، السُمك والتباعد
                  </span>
                  <span>فتح</span>
                </button>
              </div>
            )}

            {/* ==============================================================
                TAB 3: COMPLETE LETTER CONTENT + FULL TYPOGRAPHY INSPECTOR
               ============================================================== */}
            {activeTab === 'content' && (
              <div className="space-y-4">
                {/* Sub-Tab Switcher: Writing Content vs Full Typography Settings */}
                <div className="grid grid-cols-2 gap-1 bg-[#F4F3EF] p-1 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setContentSubTab('write');
                      setPreviewForce('open');
                    }}
                    className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      contentSubTab === 'write'
                        ? 'bg-white text-[#141517] shadow-2xs'
                        : 'text-[#78716C] hover:text-[#141517]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>كتابة النصوص</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContentSubTab('typography');
                      setPreviewForce('open');
                    }}
                    className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      contentSubTab === 'typography'
                        ? 'bg-white text-[#141517] shadow-2xs'
                        : 'text-[#78716C] hover:text-[#141517]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>إعدادات الخط والحجم</span>
                  </button>
                </div>

                {contentSubTab === 'write' ? (
                  <>
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {LETTER_PRESETS.map((pr) => (
                        <button
                          key={pr.label}
                          type="button"
                          onClick={() => {
                            const tpl = pr.buildLetter();
                            updateLetter((prev) => ({
                              ...tpl,
                              id: prev.id,
                              slug: prev.slug,
                              senderName: prev.senderName,
                              recipientName: prev.recipientName,
                            }));
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium shrink-0 cursor-pointer transition-colors ${
                            letter.category === pr.category
                              ? 'bg-[#141517] text-white'
                              : 'bg-[#F4F3EF] text-[#57534E] hover:bg-black/8'
                          }`}
                        >
                          قالب {pr.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#78716C] mb-1">اسم المرسل</label>
                        <input
                          type="text"
                          value={letter.senderName}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              senderName: e.target.value,
                              content: { ...p.content, signatureName: e.target.value },
                            }))
                          }
                          className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-xs font-semibold outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#78716C] mb-1">اسم المستلم</label>
                        <input
                          type="text"
                          value={letter.recipientName}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              recipientName: e.target.value,
                              envelope: {
                                ...p.envelope,
                                frontCalligraphy: `إلى ${e.target.value}`,
                              },
                            }))
                          }
                          className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-xs font-semibold outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#78716C] mb-1">
                        سطر الترويسة / التاريخ
                      </label>
                      <input
                        type="text"
                        value={letter.content.dateLabel}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            content: { ...p.content, dateLabel: e.target.value },
                          }))
                        }
                        className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2 text-xs outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#78716C] mb-1">عنوان الرسالة</label>
                      <input
                        type="text"
                        value={letter.content.heading}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            content: { ...p.content, heading: e.target.value },
                          }))
                        }
                        className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-sm font-semibold outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#78716C] mb-1">تحية الافتتاح</label>
                      <input
                        type="text"
                        value={letter.content.salutation}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            content: { ...p.content, salutation: e.target.value },
                          }))
                        }
                        className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2 text-xs outline-none"
                      />
                    </div>

                    {/* Inline Quick Formatting Toolbar right above Body Textarea */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-[#78716C]">نص الرسالة</label>
                        <button
                          type="button"
                          onClick={() => setContentSubTab('typography')}
                          className="text-[11px] font-semibold text-[#141517] underline underline-offset-2 cursor-pointer"
                        >
                          كل إعدادات الخط
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 bg-[#F4F3EF] px-2.5 py-1.5 rounded-xl border border-black/[0.04]">
                        {/* Quick Font Size Stepper */}
                        <div className="flex items-center gap-1 bg-white rounded-lg px-1.5 py-0.5 shadow-2xs">
                          <button
                            type="button"
                            title="تصغير الخط"
                            onClick={() => {
                              const cur =
                                letter.paper.bodyFontSizePx ??
                                (letter.paper.fontSize === 'sm'
                                  ? 17
                                  : letter.paper.fontSize === 'lg'
                                  ? 24
                                  : 20);
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, bodyFontSizePx: Math.max(14, cur - 1) },
                              }));
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/5 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-num text-[11px] font-bold px-1 min-w-[34px] text-center">
                            {letter.paper.bodyFontSizePx ??
                              (letter.paper.fontSize === 'sm'
                                ? 17
                                : letter.paper.fontSize === 'lg'
                                ? 24
                                : 20)}
                            px
                          </span>
                          <button
                            type="button"
                            title="تكبير الخط"
                            onClick={() => {
                              const cur =
                                letter.paper.bodyFontSizePx ??
                                (letter.paper.fontSize === 'sm'
                                  ? 17
                                  : letter.paper.fontSize === 'lg'
                                  ? 24
                                  : 20);
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, bodyFontSizePx: Math.min(34, cur + 1) },
                              }));
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Quick Bold & Italic Toggles */}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="خط عريض"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                paper: {
                                  ...p.paper,
                                  fontWeight: (p.paper.fontWeight ?? 400) >= 700 ? 400 : 700,
                                },
                              }))
                            }
                            className={`h-7 px-2.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                              (letter.paper.fontWeight ?? 400) >= 700
                                ? 'bg-[#141517] text-white'
                                : 'bg-white text-[#57534E]'
                            }`}
                          >
                            B
                          </button>
                          <button
                            type="button"
                            title="مائل"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, isItalic: !p.paper.isItalic },
                              }))
                            }
                            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                              letter.paper.isItalic
                                ? 'bg-[#141517] text-white'
                                : 'bg-white text-[#57534E]'
                            }`}
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Quick Alignment */}
                        <div className="flex items-center gap-0.5 bg-white rounded-lg p-0.5">
                          {[
                            { id: 'right', icon: AlignRight, title: 'يمين' },
                            { id: 'justify', icon: AlignJustify, title: 'متوازن' },
                            { id: 'center', icon: AlignCenter, title: 'وسط' },
                          ].map((al) => {
                            const Icon = al.icon;
                            return (
                              <button
                                key={al.id}
                                type="button"
                                title={al.title}
                                onClick={() =>
                                  updateLetter((p) => ({
                                    ...p,
                                    paper: {
                                      ...p.paper,
                                      textAlign: al.id as 'right' | 'justify' | 'center',
                                    },
                                  }))
                                }
                                className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                                  letter.paper.textAlign === al.id
                                    ? 'bg-[#141517] text-white'
                                    : 'text-[#78716C]'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </button>
                            );
                          })}
                        </div>

                        {/* Quick Ink Color Picker */}
                        <input
                          type="color"
                          title="لون الخط"
                          value={letter.paper.textColor}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, textColor: e.target.value },
                            }))
                          }
                          className="w-6 h-6 rounded-md cursor-pointer border-0 shrink-0"
                        />
                      </div>

                      <textarea
                        rows={6}
                        value={letter.content.body}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            content: { ...p.content, body: e.target.value },
                          }))
                        }
                        className="w-full rounded-2xl bg-[#F6F5F2] p-3.5 text-sm leading-relaxed outline-none resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs text-[#78716C] mb-1">عبارة التوقيع</label>
                        <input
                          type="text"
                          value={letter.content.signatureTitle}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              content: { ...p.content, signatureTitle: e.target.value },
                            }))
                          }
                          className="w-full rounded-2xl bg-[#F6F5F2] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#78716C] mb-1">ملاحظة هامشية</label>
                        <input
                          type="text"
                          value={letter.content.psNote || ''}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              content: { ...p.content, psNote: e.target.value },
                            }))
                          }
                          placeholder="اختياري..."
                          className="w-full rounded-2xl bg-[#F6F5F2] px-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F6F5F2] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <ImagePlus className="w-4 h-4" strokeWidth={1.7} />
                          <span>
                            {uploading ? 'جاري الرفع...' : 'إرفاق صورة مطبوعة على الورقة'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                        </label>
                        {letter.content.photoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                content: { ...p.content, photoUrl: undefined },
                              }))
                            }
                            className="text-xs text-rose-600 cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
                      </div>
                      {letter.content.photoUrl && (
                        <input
                          type="text"
                          value={letter.content.photoCaption || ''}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              content: { ...p.content, photoCaption: e.target.value },
                            }))
                          }
                          placeholder="تعليق أسفل الصورة..."
                          className="w-full rounded-xl bg-white px-3 py-2 text-xs outline-none"
                        />
                      )}
                    </div>
                  </>
                ) : (
                  /* ==========================================================
                     FULL ARABIC TYPOGRAPHY & TEXT STYLING INSPECTOR
                     ========================================================== */
                  <div className="space-y-5">
                    {/* 1. Body Font Family (8 Arabic Fonts) */}
                    <div>
                      <label className="block text-xs font-semibold text-[#57534E] mb-2">
                        نوع خط الرسالة الأساسي (8 خطوط عربية)
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {ARABIC_FONT_OPTIONS.map((fn) => (
                          <button
                            key={fn.id}
                            type="button"
                            onClick={() => {
                              setPreviewForce('open');
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, fontFamily: fn.id },
                              }));
                            }}
                            className={`py-2 px-3 rounded-xl border text-right cursor-pointer transition-colors ${
                              letter.paper.fontFamily === fn.id
                                ? 'border-[#141517] bg-[#F6F5F2] font-bold'
                                : 'border-black/[0.07] hover:bg-black/[0.02]'
                            } ${fn.cls}`}
                          >
                            {fn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. Body Font Size Slider (14px .. 34px) */}
                    <div className="rounded-2xl bg-[#F6F5F2] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#141517]">
                          حجم خط نص الرسالة
                        </span>
                        <span className="font-num text-xs font-bold bg-white px-2.5 py-0.5 rounded-full border border-black/[0.06]">
                          {letter.paper.bodyFontSizePx ??
                            (letter.paper.fontSize === 'sm'
                              ? 17
                              : letter.paper.fontSize === 'lg'
                              ? 24
                              : 20)}
                          px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={14}
                        max={34}
                        step={1}
                        value={
                          letter.paper.bodyFontSizePx ??
                          (letter.paper.fontSize === 'sm'
                            ? 17
                            : letter.paper.fontSize === 'lg'
                            ? 24
                            : 20)
                        }
                        onChange={(e) => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: { ...p.paper, bodyFontSizePx: Number(e.target.value) },
                          }));
                        }}
                        className="w-full accent-[#141517] cursor-pointer"
                      />
                    </div>

                    {/* 3. Body Font Weight / Thickness (300 .. 800) */}
                    <div>
                      <label className="block text-xs font-semibold text-[#57534E] mb-2">
                        سُمك خط الرسالة (درجة الغلظة)
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {WEIGHT_OPTIONS.map((wt) => {
                          const active = (letter.paper.fontWeight ?? 400) === wt.value;
                          return (
                            <button
                              key={wt.value}
                              type="button"
                              onClick={() => {
                                setPreviewForce('open');
                                updateLetter((p) => ({
                                  ...p,
                                  paper: { ...p.paper, fontWeight: wt.value },
                                }));
                              }}
                              style={{ fontWeight: wt.value }}
                              className={`py-2 px-2 rounded-xl text-xs cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#141517] text-white'
                                  : 'bg-[#F4F3EF] text-[#57534E] hover:bg-black/8'
                              }`}
                            >
                              {wt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4. Heading Font Family, Size & Weight */}
                    <div className="rounded-2xl border border-black/[0.07] p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#141517]">
                          تنسيق العنوان الرئيسي
                        </span>
                        <span className="font-num text-xs font-semibold text-[#78716C]">
                          {letter.paper.headingFontSizePx ?? 32}px
                        </span>
                      </div>

                      <select
                        value={letter.paper.headingFontFamily || 'ruqaa'}
                        onChange={(e) => {
                          setPreviewForce('open');
                          updateLetter((p) => ({
                            ...p,
                            paper: {
                              ...p.paper,
                              headingFontFamily: e.target.value as LetterFont,
                            },
                          }));
                        }}
                        className="w-full rounded-xl bg-[#F6F5F2] px-3 py-2 text-xs font-semibold outline-none cursor-pointer"
                      >
                        {ARABIC_FONT_OPTIONS.map((fn) => (
                          <option key={fn.id} value={fn.id}>
                            خط العنوان: {fn.label}
                          </option>
                        ))}
                      </select>

                      <div className="space-y-1">
                        <span className="text-[11px] text-[#78716C]">حجم العنوان</span>
                        <input
                          type="range"
                          min={20}
                          max={48}
                          step={1}
                          value={letter.paper.headingFontSizePx ?? 32}
                          onChange={(e) => {
                            setPreviewForce('open');
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, headingFontSizePx: Number(e.target.value) },
                            }));
                          }}
                          className="w-full accent-[#141517] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {[
                          { v: 400 as FontWeightValue, l: 'عادي' },
                          { v: 600 as FontWeightValue, l: 'متوسط' },
                          { v: 700 as FontWeightValue, l: 'عريض' },
                          { v: 800 as FontWeightValue, l: 'سميك' },
                        ].map((hw) => (
                          <button
                            key={hw.v}
                            type="button"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, headingWeight: hw.v },
                              }))
                            }
                            className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              (letter.paper.headingWeight ?? 700) === hw.v
                                ? 'bg-[#141517] text-white'
                                : 'bg-[#F4F3EF] text-[#57534E]'
                            }`}
                          >
                            {hw.l}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5. Line Spacing, Word Spacing & Paragraph Gap */}
                    <div className="rounded-2xl bg-[#F6F5F2] p-3.5 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-[#57534E]">
                            تباعد الأسطر
                          </span>
                          <span className="font-num text-[11px] font-bold">
                            {(letter.paper.lineHeightScale ?? 2.0).toFixed(1)}x
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1.5}
                          max={2.6}
                          step={0.1}
                          value={letter.paper.lineHeightScale ?? 2.0}
                          onChange={(e) => {
                            setPreviewForce('open');
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, lineHeightScale: Number(e.target.value) },
                            }));
                          }}
                          className="w-full accent-[#141517] cursor-pointer"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold text-[#57534E]">
                              تباعد الكلمات
                            </span>
                            <span className="font-num text-[11px]">
                              {letter.paper.wordSpacingPx ?? 0}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={10}
                            step={1}
                            value={letter.paper.wordSpacingPx ?? 0}
                            onChange={(e) => {
                              setPreviewForce('open');
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, wordSpacingPx: Number(e.target.value) },
                              }));
                            }}
                            className="w-full accent-[#141517] cursor-pointer"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-semibold text-[#57534E]">
                              تباعد الفقرات
                            </span>
                            <span className="font-num text-[11px]">
                              {letter.paper.paragraphGapPx ?? 20}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={8}
                            max={36}
                            step={2}
                            value={letter.paper.paragraphGapPx ?? 20}
                            onChange={(e) => {
                              setPreviewForce('open');
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, paragraphGapPx: Number(e.target.value) },
                              }));
                            }}
                            className="w-full accent-[#141517] cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 6. Alignment, Italic & Fountain-Pen Ink Effect */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-1 bg-[#F4F3EF] p-1 rounded-xl">
                        {[
                          { id: 'right', icon: AlignRight, title: 'محاذاة لليمين' },
                          { id: 'justify', icon: AlignJustify, title: 'ضبط متوازن' },
                          { id: 'center', icon: AlignCenter, title: 'توسيط السطور' },
                        ].map((al) => {
                          const Icon = al.icon;
                          return (
                            <button
                              key={al.id}
                              type="button"
                              onClick={() => {
                                setPreviewForce('open');
                                updateLetter((p) => ({
                                  ...p,
                                  paper: {
                                    ...p.paper,
                                    textAlign: al.id as 'right' | 'justify' | 'center',
                                  },
                                }));
                              }}
                              className={`py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                                letter.paper.textAlign === al.id
                                  ? 'bg-white shadow-2xs text-[#141517]'
                                  : 'text-[#78716C]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{al.title.split(' ')[0]}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, isItalic: !p.paper.isItalic },
                            }))
                          }
                          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border ${
                            letter.paper.isItalic
                              ? 'bg-[#141517] text-white border-[#141517]'
                              : 'bg-white text-[#57534E] border-black/[0.08]'
                          }`}
                        >
                          <Italic className="w-3.5 h-3.5" />
                          <span>خط مائل</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, inkBleedEffect: !p.paper.inkBleedEffect },
                            }))
                          }
                          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border ${
                            letter.paper.inkBleedEffect
                              ? 'bg-[#141517] text-white border-[#141517]'
                              : 'bg-white text-[#57534E] border-black/[0.08]'
                          }`}
                        >
                          <span>تأثير حبر سائل</span>
                        </button>
                      </div>
                    </div>

                    {/* 7. Ink Color Swatches + Reset Typography */}
                    <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#57534E]">لون حبر الكتابة</span>
                        <input
                          type="color"
                          value={letter.paper.textColor}
                          onChange={(e) =>
                            updateLetter((p) => ({
                              ...p,
                              paper: { ...p.paper, textColor: e.target.value },
                            }))
                          }
                          className="w-7 h-7 rounded-lg cursor-pointer border-0"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {INK_SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                paper: { ...p.paper, textColor: hex },
                              }))
                            }
                            className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                              letter.paper.textColor.toLowerCase() === hex.toLowerCase()
                                ? 'scale-115 ring-2 ring-[#141517] ring-offset-1'
                                : 'border-black/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateLetter((p) => ({
                            ...p,
                            paper: {
                              ...p.paper,
                              fontFamily: 'amiri',
                              headingFontFamily: 'ruqaa',
                              bodyFontSizePx: 20,
                              headingFontSizePx: 32,
                              fontWeight: 400,
                              headingWeight: 700,
                              lineHeightScale: 2.0,
                              wordSpacingPx: 0,
                              paragraphGapPx: 20,
                              isItalic: false,
                              inkBleedEffect: false,
                              textAlign: 'justify',
                            },
                          }))
                        }
                        className="w-full mt-2 py-2 rounded-xl bg-[#F4F3EF] hover:bg-black/8 text-xs font-medium text-[#57534E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        إعادة ضبط إعدادات الخط للافتراضي
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==============================================================
                TAB 4: SECRET SENDER, FIREPLACE BURN & TIME-LOCK
               ============================================================== */}
            {activeTab === 'secret' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-xs text-[#78716C]">هوية المرسل</label>
                  {[
                    { id: 'visible', title: 'ظاهر بالاسم', desc: 'يظهر اسمك بشكل طبيعي' },
                    { id: 'anonymous', title: 'مرسل خفيّ الاسم', desc: 'يبقى اسمك مخفياً تماماً' },
                    {
                      id: 'conditional',
                      title: 'معرفة المرسل بعد القراءة',
                      desc: 'لا يظهر اسمك إلا إذا طلب المستلم ذلك',
                    },
                  ].map((md) => (
                    <button
                      key={md.id}
                      type="button"
                      onClick={() =>
                        updateLetter((p) => ({
                          ...p,
                          privacy: {
                            ...p.privacy,
                            senderMode: md.id as SenderVisibilityMode,
                          },
                        }))
                      }
                      className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between cursor-pointer transition-colors ${
                        letter.privacy.senderMode === md.id
                          ? 'border-[#141517] bg-[#F6F5F2]'
                          : 'border-black/[0.07]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{md.title}</div>
                        <div className="text-[11px] text-[#78716C] mt-0.5">{md.desc}</div>
                      </div>
                      {letter.privacy.senderMode === md.id && (
                        <Check className="w-4 h-4 text-[#141517]" strokeWidth={2} />
                      )}
                    </button>
                  ))}

                  {letter.privacy.senderMode !== 'visible' && (
                    <input
                      type="text"
                      value={letter.privacy.senderClue}
                      onChange={(e) =>
                        updateLetter((p) => ({
                          ...p,
                          privacy: { ...p.privacy, senderClue: e.target.value },
                        }))
                      }
                      placeholder="تلميح اختياري عن هويتك..."
                      className="w-full rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-xs outline-none mt-2"
                    />
                  )}
                </div>

                <div className="rounded-2xl bg-[#F6F5F2] p-4 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5" strokeWidth={1.7} /> إتلاف الظرف قبل القراءة
                      </div>
                      <p className="text-[11px] text-[#78716C]">إتاحة رمي الظرف في المدفأة</p>
                    </div>
                    <SoftSwitch
                      checked={letter.mechanics.allowBurnBeforeRead}
                      onChange={(val) =>
                        updateLetter((p) => ({
                          ...p,
                          mechanics: { ...p.mechanics, allowBurnBeforeRead: val },
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold">إتلاف الظرف بعد القراءة</div>
                      <p className="text-[11px] text-[#78716C]">إتلاف الرسالة بعد فتحها</p>
                    </div>
                    <SoftSwitch
                      checked={letter.mechanics.allowBurnAfterRead}
                      onChange={(val) =>
                        updateLetter((p) => ({
                          ...p,
                          mechanics: { ...p.mechanics, allowBurnAfterRead: val },
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.06]">
                    <div>
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.7} /> تُقرأ مرة واحدة فقط
                      </div>
                      <p className="text-[11px] text-[#78716C]">يُغلق الرابط بعد أول إغلاق</p>
                    </div>
                    <SoftSwitch
                      checked={letter.mechanics.readOnce}
                      onChange={(val) =>
                        updateLetter((p) => ({
                          ...p,
                          mechanics: { ...p.mechanics, readOnce: val },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F5F2] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.7} /> موعد فتح الظرف
                    </span>
                    <button
                      type="button"
                      onClick={setTonightMidnight}
                      className="text-[11px] font-semibold underline cursor-pointer"
                    >
                      منتصف الليل 00:00
                    </button>
                  </div>
                  <input
                    type="datetime-local"
                    value={letter.mechanics.unlockAt || ''}
                    onChange={(e) =>
                      updateLetter((p) => ({
                        ...p,
                        mechanics: { ...p.mechanics, unlockAt: e.target.value || undefined },
                      }))
                    }
                    className="w-full rounded-xl bg-white px-3 py-2 text-xs outline-none"
                  />
                </div>

                <div className="rounded-2xl bg-[#F6F5F2] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" strokeWidth={1.7} /> قفل بكلمة سر
                    </span>
                    <SoftSwitch
                      checked={letter.lock.enabled}
                      onChange={(val) =>
                        updateLetter((p) => ({ ...p, lock: { ...p.lock, enabled: val } }))
                      }
                    />
                  </div>
                  {letter.lock.enabled && (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={letter.lock.passcode}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            lock: { ...p.lock, passcode: e.target.value },
                          }))
                        }
                        placeholder="الرمز السري"
                        className="rounded-xl bg-white px-3 py-2 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={letter.lock.hint}
                        onChange={(e) =>
                          updateLetter((p) => ({
                            ...p,
                            lock: { ...p.lock, hint: e.target.value },
                          }))
                        }
                        placeholder="تلميح"
                        className="rounded-xl bg-white px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==============================================================
                TAB 5: AUDIO & VOICE RECORDING
               ============================================================== */}
            {activeTab === 'audio' && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#F6F5F2] p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold">صوت مرفق مع الرسالة</div>
                    <p className="text-[11px] text-[#78716C]">يمكن للمستلم إغلاقه في أي لحظة</p>
                  </div>
                  <SoftSwitch
                    checked={letter.audio.enabled}
                    onChange={(val) =>
                      updateLetter((p) => ({ ...p, audio: { ...p.audio, enabled: val } }))
                    }
                  />
                </div>

                {letter.audio.enabled && (
                  <>
                    <div className="rounded-2xl border border-black/[0.07] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold">تسجيل صوتي أو ملف</span>
                        {letter.audio.voiceUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateLetter((p) => ({
                                ...p,
                                audio: { ...p.audio, voiceUrl: undefined },
                              }))
                            }
                            className="text-xs text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> حذف
                          </button>
                        )}
                      </div>

                      {letter.audio.voiceUrl && (
                        <audio src={letter.audio.voiceUrl} controls className="w-full h-9" />
                      )}

                      <div className="flex flex-wrap gap-2">
                        {!recording ? (
                          <button
                            type="button"
                            onClick={startVoiceRecording}
                            className="h-9 px-4 rounded-full bg-[#141517] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Mic className="w-3.5 h-3.5" strokeWidth={1.7} />
                            تسجيل صوتك
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={stopVoiceRecording}
                            className="h-9 px-4 rounded-full bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Square className="w-3 h-3 fill-current" />
                            إيقاف ({recSec}ث)
                          </button>
                        )}
                        <label className="h-9 px-4 rounded-full bg-[#F4F3EF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/8">
                          <Upload className="w-3.5 h-3.5" strokeWidth={1.7} />
                          رفع ملف
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={handleAudioUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* LIVE MUSIC API SEARCH & MOOD PICKS */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#141517] flex items-center gap-1.5">
                          <Music className="w-3.5 h-3.5" strokeWidth={1.75} />
                          مكتبة الموسيقى الحية (تشتغل فور فتح الصفحة)
                        </label>
                        {letter.audio.musicUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              letterAudio.stopMelody();
                              setPreviewingUrl(null);
                              updateLetter((p) => ({
                                ...p,
                                audio: {
                                  ...p.audio,
                                  melodyPreset: 'none',
                                  musicUrl: undefined,
                                  musicTitle: undefined,
                                  musicArtist: undefined,
                                  musicArtwork: undefined,
                                },
                              }));
                            }}
                            className="text-[11px] text-rose-600 font-semibold cursor-pointer"
                          >
                            إزالة الموسيقى
                          </button>
                        )}
                      </div>

                      {/* Search Bar */}
                      <div className="h-10 rounded-2xl bg-[#F6F5F2] px-3.5 flex items-center gap-2 border border-black/[0.05]">
                        <Search className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
                        <input
                          type="text"
                          value={musicQuery}
                          onChange={(e) => setMusicQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') runMusicSearch(musicQuery);
                          }}
                          placeholder="ابحث عن أي معزوفة أو فنان (بيانو، عود، فيروز...)"
                          className="bg-transparent text-xs flex-1 outline-none placeholder:text-[#9A948C]"
                        />
                        <button
                          type="button"
                          onClick={() => runMusicSearch(musicQuery)}
                          className="px-3 py-1 rounded-full bg-[#141517] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          بحث
                        </button>
                      </div>

                      {/* Quick Mood Chips */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {MUSIC_MOOD_SUGGESTIONS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setMusicQuery(m.label);
                              runMusicSearch(m.query);
                            }}
                            className="px-3 py-1 rounded-full bg-[#F4F3EF] hover:bg-[#141517] hover:text-white text-[11px] font-medium shrink-0 transition-colors cursor-pointer"
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>

                      {/* Currently Selected Track Banner */}
                      {letter.audio.musicTitle && (
                        <div className="rounded-2xl bg-[#141517] text-white p-3 flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {letter.audio.musicArtwork ? (
                              <img
                                src={letter.audio.musicArtwork}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="w-9 h-9 rounded-xl object-cover shrink-0"
                              />
                            ) : (
                              <span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                                <Music className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">
                                {letter.audio.musicTitle}
                              </div>
                              {letter.audio.musicArtist && (
                                <div className="text-[10px] text-white/70 truncate">
                                  {letter.audio.musicArtist}
                                </div>
                              )}
                            </div>
                          </div>
                          <Check className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={2.2} />
                        </div>
                      )}

                      {/* API Track Results List */}
                      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                        {loadingMusic ? (
                          <p className="text-center text-xs text-[#78716C] py-6">
                            جاري جلب المقاطع الموسيقية...
                          </p>
                        ) : (
                          apiTracks.map((tr) => {
                            const isSelected = letter.audio.musicUrl === tr.previewUrl;
                            const isPlaying = previewingUrl === tr.previewUrl;
                            return (
                              <div
                                key={tr.id}
                                onClick={() =>
                                  updateLetter((p) => ({
                                    ...p,
                                    audio: {
                                      ...p.audio,
                                      enabled: true,
                                      melodyPreset: 'romantic-song',
                                      musicUrl: tr.previewUrl,
                                      musicTitle: tr.title,
                                      musicArtist: tr.artist,
                                      musicArtwork: tr.artworkUrl,
                                      voiceLabel: `${tr.title} — ${tr.artist}`,
                                    },
                                  }))
                                }
                                className={`p-2.5 rounded-2xl border text-right flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'border-[#141517] bg-[#F6F5F2]'
                                    : 'border-black/[0.06] hover:bg-black/[0.02]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {tr.artworkUrl ? (
                                    <img
                                      src={tr.artworkUrl}
                                      alt=""
                                      className="w-9 h-9 rounded-xl object-cover shrink-0 border border-black/10"
                                    />
                                  ) : (
                                    <span className="w-9 h-9 rounded-xl bg-[#F4F3EF] flex items-center justify-center shrink-0">
                                      <Music className="w-4 h-4 text-[#57534E]" />
                                    </span>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold truncate">{tr.title}</div>
                                    <div className="text-[11px] text-[#78716C] truncate">
                                      {tr.artist}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isPlaying) {
                                        letterAudio.stopMelody();
                                        setPreviewingUrl(null);
                                      } else {
                                        letterAudio.startUrl(tr.previewUrl, 0.5);
                                        setPreviewingUrl(tr.previewUrl);
                                      }
                                    }}
                                    className="w-8 h-8 rounded-full bg-white border border-black/10 flex items-center justify-center hover:bg-[#141517] hover:text-white transition-colors cursor-pointer"
                                    title={isPlaying ? 'إيقاف المعاينة' : 'استماع للمقطع'}
                                  >
                                    {isPlaying ? (
                                      <Pause className="w-3.5 h-3.5" />
                                    ) : (
                                      <Play className="w-3.5 h-3.5 fill-current" />
                                    )}
                                  </button>
                                  {isSelected && (
                                    <Check className="w-4 h-4 text-[#141517]" strokeWidth={2} />
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Live 3D Stage & Realistic Paper Preview (Locked in Viewport!) */}
        <main
          className={`flex-1 h-full min-h-0 rounded-[24px] overflow-hidden relative shadow-[0_12px_40px_rgba(0,0,0,0.08)] flex flex-col ${
            mobilePane === 'controls' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="absolute top-3 right-3 z-30 flex items-center gap-1 bg-black/45 backdrop-blur-md p-1 rounded-full border border-white/15 text-white">
            <button
              type="button"
              onClick={() => setPreviewForce('closed')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                previewForce === 'closed' ? 'bg-white text-[#141517]' : 'text-white/80'
              }`}
            >
              <Mail className="w-3.5 h-3.5" strokeWidth={1.7} /> الظرف 3D
            </button>
            <button
              type="button"
              onClick={() => setPreviewForce('open')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                previewForce === 'open' ? 'bg-white text-[#141517]' : 'text-white/80'
              }`}
            >
              <MailOpen className="w-3.5 h-3.5" strokeWidth={1.7} /> ورقة الرسالة
            </button>
            <button
              type="button"
              onClick={() => setPreviewForce('auto')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                previewForce === 'auto' ? 'bg-white/25 text-white' : 'text-white/75'
              }`}
            >
              تجربة الفتح
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
            <Interactive3DLetter
              letter={letter}
              previewMode={true}
              forceState={previewForce}
            />
          </div>
        </main>
      </div>

      {showShare && (
        <ShareLetterModal
          letter={letter}
          saveState={saveState}
          onRetrySave={() => flushPersistNow(letter)}
          onClose={() => setShowShare(false)}
          onChangeSlug={(slug) => updateLetter((p) => ({ ...p, slug }))}
        />
      )}
    </div>
  );
};
