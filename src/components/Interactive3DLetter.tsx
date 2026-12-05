import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Clock,
  Eye,
  Flame,
  Lock,
  Mail,
  MessageSquareHeart,
  RotateCw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PrivateLetter } from '../types/letter';
import { getMelodyUrl, letterAudio, searchMusicApi } from '../lib/letterAudio';
import { getPaperSpec } from '../lib/stationeryCatalog';
import type { Envelope3DPhase } from './Envelope3DCanvas';
import { RealisticPaperSheet } from './RealisticPaperSheet';

const Envelope3DCanvas = lazy(() => import('./Envelope3DCanvas'));

interface Interactive3DLetterProps {
  letter: PrivateLetter;
  previewMode?: boolean;
  forceState?: 'auto' | 'closed' | 'open';
}

export const Interactive3DLetter: React.FC<Interactive3DLetterProps> = ({
  letter,
  previewMode = false,
  forceState = 'auto',
}) => {
  // Burned / Expired status
  const [localStatus, setLocalStatus] = useState(letter.status || 'sealed');
  useEffect(() => {
    setLocalStatus(letter.status || 'sealed');
  }, [letter.status, letter.id]);

  // Passcode Lock
  const [unlocked, setUnlocked] = useState(!letter.lock.enabled || previewMode);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState(false);

  useEffect(() => {
    setUnlocked(!letter.lock.enabled || previewMode);
  }, [letter.lock.enabled, letter.id, previewMode]);

  // Time-Lock Countdown
  const [timeRemainingMs, setTimeRemainingMs] = useState<number>(0);
  useEffect(() => {
    if (!letter.mechanics?.unlockAt || previewMode) {
      setTimeRemainingMs(0);
      return;
    }
    const updateCountdown = () => {
      const diff = new Date(letter.mechanics.unlockAt!).getTime() - Date.now();
      setTimeRemainingMs(diff > 0 ? diff : 0);
    };
    updateCountdown();
    const iv = window.setInterval(updateCountdown, 1000);
    return () => clearInterval(iv);
  }, [letter.mechanics?.unlockAt, previewMode]);

  const isTimeLocked = timeRemainingMs > 0 && !previewMode;

  // 3D Envelope choreography states
  const [stageState, setStageState] = useState<
    'closed' | 'peeling-seal' | 'opening-flap' | 'rising-letter' | 'open'
  >(forceState === 'open' ? 'open' : 'closed');
  const [flippedToFront, setFlippedToFront] = useState(false);
  const openTimersRef = useRef<number[]>([]);

  const clearOpenTimers = useCallback(() => {
    openTimersRef.current.forEach((id) => window.clearTimeout(id));
    openTimersRef.current = [];
  }, []);

  // Conditional Identity Reveal
  const [identityRevealed, setIdentityRevealed] = useState(
    letter.privacy?.senderMode === 'visible' || Boolean(letter.telemetry?.identityRevealed)
  );
  useEffect(() => {
    setIdentityRevealed(
      letter.privacy?.senderMode === 'visible' || Boolean(letter.telemetry?.identityRevealed)
    );
  }, [letter.privacy?.senderMode, letter.telemetry?.identityRevealed, letter.id]);

  useEffect(() => {
    clearOpenTimers();
    if (forceState === 'open') setStageState('open');
    else if (forceState === 'closed') setStageState('closed');
  }, [forceState, clearOpenTimers]);

  useEffect(() => {
    return () => clearOpenTimers();
  }, [clearOpenTimers]);

  // Eagerly preload & GPU-decode the paper WebP texture while envelope is still closed so opening is 0ms!
  useEffect(() => {
    const spec = getPaperSpec(letter.paper.texture);
    if (!spec.textureUrl) return;
    const img = new Image();
    img.src = spec.textureUrl;
    img.decode?.().catch(() => {});
  }, [letter.paper.texture]);

  // --- Audio State: API Music Auto-Start on Page Open + Top-Corner Mute Toggle ---
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [resolvedMusicUrl, setResolvedMusicUrl] = useState<string | undefined>(
    letter.audio.musicUrl
  );
  const telemetryAudioSentRef = useRef(false);

  const hasAnyAudio =
    letter.audio.enabled &&
    (Boolean(letter.audio.voiceUrl) ||
      Boolean(letter.audio.musicUrl) ||
      letter.audio.melodyPreset !== 'none');

  const sendTelemetry = useCallback(
    async (event: string, extra?: Record<string, unknown>) => {
      if (previewMode || !letter.slug) return;
      try {
        await fetch(`/api/public/telemetry/${encodeURIComponent(letter.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event, ...extra }),
        });
      } catch {}
    },
    [previewMode, letter.slug]
  );

  // Resolve suitable music from the Music API (or sender's chosen musicUrl)
  useEffect(() => {
    let cancelled = false;
    if (!letter.audio.enabled) {
      setResolvedMusicUrl(undefined);
      return;
    }
    if (letter.audio.musicUrl) {
      setResolvedMusicUrl(letter.audio.musicUrl);
      return;
    }
    if (letter.audio.melodyPreset === 'none') {
      setResolvedMusicUrl(undefined);
      return;
    }

    searchMusicApi({ mood: letter.category }).then((tracks) => {
      if (cancelled) return;
      if (tracks.length > 0 && tracks[0].previewUrl) {
        setResolvedMusicUrl(tracks[0].previewUrl);
      } else {
        setResolvedMusicUrl(getMelodyUrl(letter.audio.melodyPreset));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    letter.audio.enabled,
    letter.audio.musicUrl,
    letter.audio.melodyPreset,
    letter.category,
  ]);

  // Track active reading seconds every 5s while letter is open!
  useEffect(() => {
    if (stageState !== 'open' || previewMode) return;
    const iv = window.setInterval(() => {
      sendTelemetry('read-tick', { seconds: 5 });
    }, 5000);
    return () => clearInterval(iv);
  }, [stageState, previewMode, sendTelemetry]);

  const stopAllAudio = useCallback(() => {
    voiceAudioRef.current?.pause();
    letterAudio.stopMelody();
    letterAudio.stopFireAmbience();
  }, []);

  // Auto-play music only AFTER the envelope is opened (or on first user
  // gesture while open) — never on plain page load: browsers block cold
  // autoplay anyway, and it used to download a 3–12MB track per visitor.
  useEffect(() => {
    if (previewMode || !letter.audio.enabled || !resolvedMusicUrl || isMuted)
      return;
    if (stageState !== 'open') return;

    let unlockedOnGesture = false;
    const vol = letter.audio.volume ?? 0.45;
    letterAudio.setMuted(false);

    const reportPlayOnce = () => {
      if (!telemetryAudioSentRef.current) {
        telemetryAudioSentRef.current = true;
        sendTelemetry('audio-play');
      }
    };

    const onFirstUserGesture = () => {
      if (unlockedOnGesture || letterAudio.isMuted()) return;
      unlockedOnGesture = true;
      cleanupListeners();
      letterAudio.startUrl(resolvedMusicUrl, vol).then((ok) => {
        if (ok) reportPlayOnce();
      });
    };

    const cleanupListeners = () => {
      window.removeEventListener('pointerdown', onFirstUserGesture, true);
      window.removeEventListener('touchstart', onFirstUserGesture, true);
      window.removeEventListener('keydown', onFirstUserGesture, true);
    };

    letterAudio.startUrl(resolvedMusicUrl, vol).then((startedImmediately) => {
      if (startedImmediately) {
        unlockedOnGesture = true;
        reportPlayOnce();
      } else {
        window.addEventListener('pointerdown', onFirstUserGesture, { capture: true, passive: true });
        window.addEventListener('touchstart', onFirstUserGesture, { capture: true, passive: true });
        window.addEventListener('keydown', onFirstUserGesture, { capture: true, passive: true });
      }
    });

    return () => {
      cleanupListeners();
    };
  }, [previewMode, letter.audio.enabled, letter.audio.volume, resolvedMusicUrl, isMuted, sendTelemetry, stageState]);

  const startVoiceAndEnsureMusic = useCallback(() => {
    if (!hasAnyAudio || isMuted) return;
    const vol = letter.audio.volume ?? 0.45;

    if (letter.audio.voiceUrl && voiceAudioRef.current) {
      voiceAudioRef.current.muted = false;
      voiceAudioRef.current.volume = Math.min(1, vol + 0.25);
      voiceAudioRef.current.play().catch(() => {});
    }
    if (resolvedMusicUrl) {
      letterAudio.startUrl(
        resolvedMusicUrl,
        letter.audio.voiceUrl ? vol * 0.22 : vol
      );
    }
  }, [hasAnyAudio, isMuted, letter.audio.volume, letter.audio.voiceUrl, resolvedMusicUrl]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    letterAudio.setMuted(nextMuted);
    if (voiceAudioRef.current) {
      voiceAudioRef.current.muted = nextMuted;
    }
    if (!nextMuted && resolvedMusicUrl) {
      const vol = letter.audio.volume ?? 0.45;
      letterAudio.startUrl(resolvedMusicUrl, vol);
    }
  };

  useEffect(() => {
    return () => {
      letterAudio.setMuted(false);
      letterAudio.stopMelody();
      letterAudio.stopFireAmbience();
    };
  }, []);

  // --- Hold-to-Burn 3 Seconds Fireplace Engine ---
  const [burnProgress, setBurnProgress] = useState(0); // 0..100
  const [isBurningAnim, setIsBurningAnim] = useState(false);
  const burnIntervalRef = useRef<number | null>(null);

  const executeFinalBurn = useCallback(
    async (wasOpened: boolean) => {
      if (burnIntervalRef.current) clearInterval(burnIntervalRef.current);
      stopAllAudio();
      setIsBurningAnim(true);
      letterAudio.playPaperSfx('burn-whoosh');

      try {
        confetti({
          particleCount: 55,
          spread: 75,
          origin: { y: 0.78 },
          colors: ['#F97316', '#EF4444', '#FBBF24', '#57534E'],
        });
      } catch {}

      if (!previewMode && letter.slug) {
        try {
          await fetch(`/api/public/burn/${encodeURIComponent(letter.slug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wasOpened }),
          });
        } catch {}
      }

      setTimeout(() => {
        setIsBurningAnim(false);
        setBurnProgress(0);
        setLocalStatus(wasOpened ? 'burned-after-read' : 'burned-unread');
      }, 1200);
    },
    [previewMode, letter.slug, stopAllAudio]
  );

  const startHoldBurn = (wasOpened: boolean) => {
    if (isBurningAnim) return;
    letterAudio.startFireAmbience(0.32);
    const startTs = Date.now();
    const durationMs = 2800;
    if (burnIntervalRef.current) clearInterval(burnIntervalRef.current);
    burnIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTs;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setBurnProgress(pct);
      if (pct >= 100) {
        executeFinalBurn(wasOpened);
      }
    }, 50);
  };

  const cancelHoldBurn = () => {
    if (burnIntervalRef.current) {
      clearInterval(burnIntervalRef.current);
      burnIntervalRef.current = null;
    }
    if (!isBurningAnim) {
      setBurnProgress(0);
      letterAudio.stopFireAmbience();
    }
  };

  // --- Open & Close 3D Envelope ---
  const handleOpenEnvelope = () => {
    if (stageState !== 'closed' || isTimeLocked || isBurningAnim) return;
    if (flippedToFront) {
      setFlippedToFront(false);
      setTimeout(() => triggerOpenSequence(), 420);
      return;
    }
    triggerOpenSequence();
  };

  const triggerOpenSequence = () => {
    clearOpenTimers();
    letterAudio.playPaperSfx('seal');
    setStageState('peeling-seal');
    sendTelemetry('opened');

    try {
      confetti({
        particleCount: 22,
        spread: 46,
        origin: { y: 0.56 },
        colors: [letter.envelope.sealColor, '#E8C67A', '#FFF5E6'],
      });
    } catch {}

    const t1 = window.setTimeout(() => {
      letterAudio.playPaperSfx('open');
      setStageState('opening-flap');
    }, 360);

    const t2 = window.setTimeout(() => {
      setStageState('rising-letter');
    }, 820);

    const t3 = window.setTimeout(() => {
      setStageState('open');
      if (letter.audio.enabled && !isMuted) {
        startVoiceAndEnsureMusic();
      }
    }, 1520);

    openTimersRef.current = [t1, t2, t3];
  };

  const handleCloseEnvelope = () => {
    clearOpenTimers();
    letterAudio.playPaperSfx('close');
    voiceAudioRef.current?.pause();
    if (!isMuted && resolvedMusicUrl && !previewMode) {
      letterAudio.setVolume(letter.audio.volume ?? 0.45);
    }
    if (letter.mechanics?.readOnce && !previewMode) {
      stopAllAudio();
      sendTelemetry('expire-read-once');
      setLocalStatus('expired-read-once');
      return;
    }
    setStageState('closed');
  };

  // Quick Reply
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyEmoji, setReplyEmoji] = useState('❤️');
  const [replyText, setReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);

  const sendReply = async () => {
    if (!replyText.trim() && !replyEmoji) return;
    setReplySent(true);
    if (!previewMode && letter.slug) {
      try {
        await fetch(`/api/public/reply/${encodeURIComponent(letter.slug)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName: letter.recipientName,
            emoji: replyEmoji,
            text: replyText,
          }),
        });
      } catch {}
    }
  };

  // Lightweight GPU-composited particles (zero box-shadow blur lag!)
  const particles = useMemo(() => {
    if (letter.scene.particles === 'none') return [];
    return Array.from({ length: 7 }, (_, i) => ({
      id: i,
      left: `${(i * 14 + 6) % 94}%`,
      size: 7 + ((i * 3) % 6),
      dur: 9 + ((i * 3) % 7),
      delay: -((i * 2.3) % 10),
      sway: `${20 + ((i * 9) % 28)}px`,
    }));
  }, [letter.scene.particles]);

  const fontClass =
    letter.paper.fontFamily === 'ruqaa'
      ? 'font-letter-ruqaa'
      : letter.paper.fontFamily === 'readex'
      ? 'font-letter-readex'
      : letter.paper.fontFamily === 'tajawal'
      ? 'font-letter-tajawal'
      : 'font-letter-amiri';

  const fontSizeClass =
    letter.paper.fontSize === 'sm'
      ? 'text-base leading-[2.05]'
      : letter.paper.fontSize === 'lg'
      ? 'text-xl sm:text-2xl leading-[2.25]'
      : 'text-lg sm:text-[20px] leading-[2.2]';

  const alignClass =
    letter.paper.textAlign === 'right'
      ? 'text-right'
      : letter.paper.textAlign === 'center'
      ? 'text-center'
      : 'text-justify [text-align-last:center]';

  const displaySenderBadge =
    letter.privacy?.senderMode === 'visible'
      ? `رسالة خاصة من ${letter.senderName}`
      : letter.privacy?.senderMode === 'conditional' && identityRevealed
      ? `المرسل: ${letter.senderName}`
      : 'رسالة من مرسل سري';

  const formatCountdown = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}س : ${String(m).padStart(2, '0')}د : ${String(s).padStart(2, '0')}ث`;
  };

  // ==============================================================
  // BURNED TO ASHES OR READ-ONCE EXPIRED CINEMATIC SCREEN
  // ==============================================================
  if (
    !previewMode &&
    (localStatus === 'burned-unread' ||
      localStatus === 'burned-after-read' ||
      localStatus === 'expired-read-once')
  ) {
    const isBurned = localStatus !== 'expired-read-once';
    return (
      <div
        dir="rtl"
        className="relative w-full min-h-screen flex flex-col items-center justify-center p-6 text-center text-white overflow-hidden bg-[#0B0A0A]"
      >
        <img
          src="/brand/burned-ashes.webp"
          alt="رماد الرسالة"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/75" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-md space-y-5 rounded-[32px] bg-black/50 backdrop-blur-xl border border-white/12 p-8 shadow-2xl"
        >
          <div className="w-14 h-14 rounded-2xl mx-auto bg-orange-500/20 border border-orange-400/35 flex items-center justify-center">
            <Flame className="w-7 h-7 text-orange-400" />
          </div>
          <h1 className="font-letter-ruqaa text-3xl font-bold leading-relaxed">
            {isBurned ? 'تحوّلت الرسالة إلى رماد…' : 'انتهت القراءة الوحيدة للرسالة'}
          </h1>
          <p className="text-sm text-white/80 leading-relaxed">
            {localStatus === 'burned-unread'
              ? `كانت هنا رسالة مختومة موجّهة إلى ${letter.recipientName}، لكنها أُلقيت في المدفأة واحترقت للأبد دون أن يُفضّ ختمها.`
              : localStatus === 'burned-after-read'
              ? `قُرئت هذه الرسالة السرية ثم أُلقيت في المدفأة ليبقى ما فيها سراً تحوّل إلى رماد.`
              : 'كانت هذه الرسالة مبرمجة لتُقرأ مرة واحدة فقط، وقد أُغلق ظرفها للأبد.'}
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              to="/studio/new"
              className="w-full py-3 rounded-full bg-white text-[#141517] text-xs font-bold shadow-lg hover:scale-[1.02] transition-transform"
            >
              أرسل ظرفك المختوم الآن
            </Link>
            <Link
              to="/catharsis"
              className="w-full py-2.5 rounded-full bg-white/10 text-white/90 text-xs font-semibold border border-white/15"
            >
              زيارة غرفة المدفأة والتفريغ
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={`relative w-full flex-1 min-h-full shrink-0 flex flex-col items-center overflow-x-hidden px-4 ${
        stageState !== 'open'
          ? previewMode
            ? 'justify-center pt-11 pb-3'
            : 'justify-center py-3 sm:py-5 min-h-dvh'
          : previewMode
          ? 'justify-start pt-14 pb-8'
          : 'justify-start py-8 sm:py-10 min-h-dvh'
      } select-none transition-colors duration-700`}
      style={{
        background: `radial-gradient(900px 550px at 80% 0%, ${letter.paper.accentColor}26, transparent 62%), radial-gradient(750px 550px at 15% 100%, ${letter.envelope.sealColor}28, transparent 60%), linear-gradient(180deg, ${letter.scene.bgTop} 0%, ${letter.scene.bgBottom} 100%)`,
      }}
    >
      {/* Subtle Fireplace Ambient Glow Backdrop when Burn is enabled */}
      {(letter.mechanics?.allowBurnBeforeRead || letter.mechanics?.allowBurnAfterRead) && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-60 z-0 transition-opacity duration-300"
          style={{ opacity: burnProgress > 0 ? 0.92 : 0.36 }}
        >
          <img
            src="/brand/hearth-fireplace.webp"
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-bottom mask-image-gradient"
            style={{
              WebkitMaskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
              maskImage: 'linear-gradient(to top, black 25%, transparent 100%)',
            }}
          />
        </div>
      )}

      {letter.audio.voiceUrl && (
        <audio
          ref={voiceAudioRef}
          src={letter.audio.voiceUrl}
          preload="none"
          onEnded={() => {
            if (!isMuted && resolvedMusicUrl) {
              letterAudio.setVolume(letter.audio.volume ?? 0.45);
            }
          }}
        />
      )}

      {/* Ambient Floating Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
        {particles.map((p) => (
          <span
            key={p.id}
            className="absolute top-[-6%] animate-particle-fall"
            style={
              {
                insetInlineStart: p.left,
                animationDuration: `${p.dur}s`,
                animationDelay: `${p.delay}s`,
                '--sway': p.sway,
              } as React.CSSProperties
            }
          >
            {letter.scene.particles === 'petals' && (
              <span
                className="block"
                style={{
                  width: `${p.size}px`,
                  height: `${p.size * 1.35}px`,
                  borderRadius: '80% 4px 80% 4px',
                  background: `radial-gradient(circle at 30% 30%, #ffd6e0, ${letter.envelope.sealColor})`,
                }}
              />
            )}
            {(letter.scene.particles === 'gold-dust' || letter.scene.particles === 'embers') && (
              <span
                className="block rounded-full opacity-80"
                style={{
                  width: `${Math.max(4, p.size * 0.5)}px`,
                  height: `${Math.max(4, p.size * 0.5)}px`,
                  backgroundColor:
                    letter.scene.particles === 'embers' ? '#F97316' : '#FBBF24',
                }}
              />
            )}
            {letter.scene.particles === 'stars' && (
              <span className="text-amber-200" style={{ fontSize: `${p.size + 3}px` }}>
                ✦
              </span>
            )}
            {letter.scene.particles === 'hearts' && (
              <span style={{ fontSize: `${p.size + 2}px`, color: letter.envelope.sealColor }}>
                ♥
              </span>
            )}
          </span>
        ))}
      </div>

      {/* Top-Side Corner Mute / Unmute Button (Replaces the Long Top Bar!) */}
      {hasAnyAudio && (
        <button
          type="button"
          onClick={toggleMute}
          title={isMuted ? 'تشغيل الموسيقى' : 'كتم الصوت'}
          aria-label={isMuted ? 'تشغيل الموسيقى' : 'كتم الصوت'}
          className="absolute top-3.5 left-3.5 z-40 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white border border-white/18 flex items-center justify-center shadow-lg transition-all cursor-pointer"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-white/70" strokeWidth={1.8} />
          ) : (
            <Volume2 className="w-4 h-4 text-white" strokeWidth={1.8} />
          )}
        </button>
      )}

      <div
        className={`relative z-10 w-full max-w-2xl flex flex-col items-center ${
          stageState !== 'open' ? 'flex-1 justify-center' : 'justify-start'
        }`}
      >
        {/* OPTIONAL PASSCODE GATE */}
        {!unlocked ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm rounded-[30px] bg-white/10 backdrop-blur-xl border border-white/20 p-7 text-center text-white shadow-2xl space-y-4"
          >
            <div
              className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center shadow-lg"
              style={{ backgroundColor: letter.envelope.sealColor }}
            >
              <Lock className="w-6 h-6 text-amber-100" />
            </div>
            <h2 className="font-letter-ruqaa text-2xl font-bold">
              ظرف سري خاص بـ {letter.recipientName}
            </h2>
            <p className="text-xs text-white/80">أدخل الرمز السري لفضّ القفل</p>
            <input
              type="text"
              value={passInput}
              onChange={(e) => {
                setPassInput(e.target.value);
                setPassError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (passInput.trim() === letter.lock.passcode.trim()) {
                    letterAudio.playPaperSfx('seal');
                    setUnlocked(true);
                  } else setPassError(true);
                }
              }}
              placeholder="الرمز السري..."
              className="w-full py-3 px-4 rounded-2xl bg-black/25 border border-white/25 text-center text-white outline-none text-sm"
            />
            {letter.lock.hint && (
              <p className="text-[11px] text-amber-200">التلميح: {letter.lock.hint}</p>
            )}
            {passError && <p className="text-xs text-rose-300 font-bold">الرمز غير صحيح</p>}
            <button
              type="button"
              onClick={() => {
                if (passInput.trim() === letter.lock.passcode.trim()) {
                  letterAudio.playPaperSfx('seal');
                  setUnlocked(true);
                } else setPassError(true);
              }}
              className="w-full py-3 rounded-full bg-white text-[#141517] font-bold text-xs shadow-lg cursor-pointer"
            >
              فتح القفل
            </button>
          </motion.div>
        ) : (
          <>
            {/* =====================================================
                PERSISTENT 3D INTERACTIVE ENVELOPE + FIREPLACE
                (Kept mounted & paused while open for 0ms instant close!)
               ===================================================== */}
            <div
              className={
                stageState === 'open'
                  ? 'hidden'
                  : 'w-full flex flex-col items-center transition-opacity duration-150'
              }
              style={{
                opacity: isBurningAnim ? 0 : 1,
                transform: isBurningAnim
                  ? 'translateY(90px) scale(0.65)'
                  : burnProgress > 0
                  ? `translateY(${burnProgress * 0.45}px) scale(${1 - burnProgress * 0.0015}) rotate(${
                      burnProgress % 4 < 2 ? -1.5 : 1.5
                    }deg)`
                  : undefined,
              }}
            >
              {/* Header Greeting + Secret Mode Badge */}
              <div className="text-center mb-1.5 sm:mb-2.5 text-white space-y-1">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="inline-block text-[11px] px-3 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-200 font-semibold">
                    {displaySenderBadge}
                  </span>
                  {letter.mechanics?.readOnce && (
                    <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-white/90 font-medium">
                      تُقرأ مرة واحدة فقط
                    </span>
                  )}
                </div>

                <h1 className="font-letter-ruqaa text-2xl sm:text-3xl font-bold drop-shadow leading-snug">
                  {letter.envelope.frontCalligraphy || `إلى ${letter.recipientName}`}
                </h1>

                {letter.privacy?.senderMode !== 'visible' && letter.privacy?.senderClue && (
                  <p className="text-[11px] text-white/75 max-w-md mx-auto line-clamp-1">
                    تلميح: «{letter.privacy.senderClue}»
                  </p>
                )}

                {isTimeLocked && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/50 border border-amber-300/40 text-amber-200 text-xs font-bold font-num mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                    ينفتح الختم بعد: {formatCountdown(timeRemainingMs)}
                  </div>
                )}
              </div>

              {/* Real Photorealistic WebGL 3D Velvet Envelope & Wax Seal — Adaptive Height */}
              <div
                className={`w-full max-w-[540px] relative ${
                  previewMode
                    ? 'h-[clamp(200px,42dvh,340px)]'
                    : 'h-[clamp(220px,46dvh,370px)]'
                }`}
              >
                <Suspense fallback={<div className="w-full h-full" />}>
                  <Envelope3DCanvas
                    envelopeColor={letter.envelope.color}
                    liningColor={letter.envelope.liningColor}
                    sealColor={letter.envelope.sealColor}
                    sealIcon={letter.envelope.sealIcon}
                    envelopeStyle={letter.envelope.style}
                    paperColor={letter.paper.backgroundColor}
                    paperTexture={letter.paper.texture}
                    paperTextColor={letter.paper.textColor}
                    paperAccentColor={letter.paper.accentColor}
                    letterHeading={letter.content.heading}
                    recipientName={letter.recipientName}
                    phase={(stageState === 'open' ? 'closed' : stageState) as Envelope3DPhase}
                    paused={stageState === 'open'}
                    flippedToFront={flippedToFront}
                    burnProgress={burnProgress}
                    isTimeLocked={isTimeLocked}
                    showGoldDust={letter.scene.particles !== 'none'}
                    onSealClick={handleOpenEnvelope}
                  />
                </Suspense>
              </div>

              {/* DRAMATIC DECISION BAR: Open vs Flip vs Hold 3s to Burn in Fireplace */}
              <div
                className={`mt-2 sm:mt-3 flex flex-col items-center gap-2 w-full max-w-md transition-opacity duration-200 ${
                  stageState !== 'closed' ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    disabled={isTimeLocked}
                    onClick={handleOpenEnvelope}
                    className="px-5 py-2.5 rounded-full bg-white disabled:opacity-45 text-[#141517] text-xs font-bold shadow-xl hover:scale-[1.03] transition-transform inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" strokeWidth={1.7} />
                    {isTimeLocked ? 'مقفول حتى الموعد' : 'فضّ الختم وقراءة الرسالة'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setFlippedToFront((f) => !f)}
                    className="px-4 py-2.5 rounded-full bg-white/12 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" strokeWidth={1.7} />
                    تدوير الظرف
                  </button>
                </div>

                {/* HOLD-TO-BURN FIREPLACE ZONE (BEFORE READING!) */}
                {letter.mechanics?.allowBurnBeforeRead && (
                  <div className="w-full pt-0.5">
                    <button
                      type="button"
                      onMouseDown={() => startHoldBurn(false)}
                      onMouseUp={cancelHoldBurn}
                      onMouseLeave={cancelHoldBurn}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        startHoldBurn(false);
                      }}
                      onTouchEnd={cancelHoldBurn}
                      className="relative w-full overflow-hidden rounded-full bg-black/55 border border-orange-500/40 py-2.5 px-4 text-orange-200 text-xs font-semibold shadow-xl cursor-pointer select-none"
                    >
                      <span
                        className="absolute inset-y-0 right-0 bg-gradient-to-l from-orange-600 via-red-600 to-amber-500 transition-all duration-75"
                        style={{ width: `${burnProgress}%` }}
                      />
                      <span className="relative z-10 inline-flex items-center justify-center gap-2">
                        <Flame className="w-4 h-4 text-orange-400" strokeWidth={1.7} />
                        {burnProgress > 0
                          ? `جاري الإلقاء في المدفأة — أفلت للتراجع (${burnProgress}%)`
                          : 'رمي الظرف في المدفأة دون قراءته (اضغط مطولاً)'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* =====================================================
               UNFOLDED LETTER READING VIEW (Snappy 0.22s entrance, 0ms instant close!)
               ===================================================== */}
            {stageState === 'open' && (
              <motion.div
                key="unfolded-letter-stage"
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{
                  opacity: isBurningAnim ? 0 : 1,
                  y: isBurningAnim ? 90 : 0,
                  scale: isBurningAnim ? 0.7 : 1,
                }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="w-full space-y-5"
              >
                {/* REALISTIC PHYSICAL STATIONERY PAPER SHEET */}
                <RealisticPaperSheet
                  letter={letter}
                  identityRevealed={identityRevealed}
                  burnProgress={burnProgress}
                  onRevealIdentity={() => {
                    setIdentityRevealed(true);
                    sendTelemetry('reveal-identity');
                    letterAudio.playPaperSfx('seal');
                    try {
                      confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
                    } catch {}
                  }}
                />

                {/* BOTTOM ACTION BAR + BURN AFTER READING + VIRAL RECIPROCITY */}
                <div className="flex flex-col items-center gap-3 pt-2">
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCloseEnvelope}
                      className="px-5 py-3 rounded-full bg-white text-[#141517] text-xs font-bold shadow-xl inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Mail className="w-4 h-4" strokeWidth={1.7} />
                      {letter.mechanics?.readOnce ? 'إغلاق وإنهاء القراءة' : 'طيّ الرسالة وإغلاق الظرف'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowReplyModal((v) => !v)}
                      className="px-5 py-3 rounded-full bg-white/14 hover:bg-white/24 text-white border border-white/25 text-xs font-semibold backdrop-blur-md inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquareHeart className="w-4 h-4" strokeWidth={1.7} />
                      ترك ردّ
                    </button>

                    {letter.mechanics?.allowBurnAfterRead && (
                      <button
                        type="button"
                        onMouseDown={() => startHoldBurn(true)}
                        onMouseUp={cancelHoldBurn}
                        onMouseLeave={cancelHoldBurn}
                        onTouchStart={(e) => {
                          e.preventDefault();
                          startHoldBurn(true);
                        }}
                        onTouchEnd={cancelHoldBurn}
                        className="relative overflow-hidden px-5 py-3 rounded-full bg-black/55 border border-orange-500/45 text-orange-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span
                          className="absolute inset-y-0 right-0 bg-orange-600/85"
                          style={{ width: `${burnProgress}%` }}
                        />
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-400" strokeWidth={1.7} />
                          {burnProgress > 0
                            ? `جاري الحرق (${burnProgress}%)`
                            : 'إحراق الرسالة في المدفأة'}
                        </span>
                      </button>
                    )}
                  </div>

                  {!previewMode && (
                    <Link
                      to={`/studio/new?to=${encodeURIComponent(
                        letter.privacy?.senderMode === 'visible' ? letter.senderName : ''
                      )}`}
                      className="text-xs text-white/75 hover:text-white underline underline-offset-4 pt-1"
                    >
                      أرسل ردّك داخل ظرف مختوم خاص بك
                    </Link>
                  )}
                </div>

                {/* Quick Reply Box */}
                {showReplyModal && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto max-w-md rounded-3xl bg-white p-5 text-[#141517] shadow-2xl space-y-3 text-center"
                  >
                    {!replySent ? (
                      <>
                        <p className="font-bold text-sm">اترك ردّك على الرسالة</p>
                        <textarea
                          rows={2}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="اكتب ردّك هنا..."
                          className="w-full rounded-2xl bg-[#F6F5F2] p-3 text-xs outline-none resize-none"
                        />
                        <button
                          type="button"
                          onClick={sendReply}
                          className="w-full py-2.5 rounded-full bg-[#141517] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.7} /> إرسال الرد
                        </button>
                      </>
                    ) : (
                      <p className="text-xs font-bold text-emerald-700 py-2">
                        تم إرسال ردّك بنجاح.
                      </p>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
