import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Flame, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { letterAudio } from '../lib/letterAudio';
import { AppNavbar } from '../components/AppNavbar';

export const CatharsisRoom: React.FC = () => {
  const [text, setText] = useState('');
  const [toWhom, setToWhom] = useState('');
  const [burning, setBurning] = useState(false);
  const [burned, setBurned] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    return () => {
      letterAudio.stopFireAmbience();
    };
  }, []);

  const toggleFireSound = () => {
    if (soundOn) {
      letterAudio.stopFireAmbience();
      setSoundOn(false);
    } else {
      letterAudio.startFireAmbience(0.24);
      setSoundOn(true);
    }
  };

  const handleBurn = () => {
    if (!text.trim() || burning) return;
    setBurning(true);
    letterAudio.playPaperSfx('burn-whoosh');
    try {
      confetti({
        particleCount: 65,
        spread: 80,
        origin: { y: 0.72 },
        colors: ['#F97316', '#EF4444', '#FBBF24', '#78716C'],
      });
    } catch {}
    setTimeout(() => {
      setBurning(false);
      setBurned(true);
      setText('');
      setToWhom('');
    }, 1400);
  };

  return (
    <div
      dir="rtl"
      className="relative min-h-dvh bg-[#0D0908] text-white flex flex-col justify-between overflow-hidden pb-20 md:pb-4"
    >
      {/* Full-bleed Atmospheric Fireplace Backdrop */}
      <img
        src="/brand/hearth-fireplace.webp"
        alt="مدفأة حطب دافئة"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/55 to-black/85" />

      {/* Unified Dark Navigation Bar */}
      <AppNavbar variant="dark" />

      {/* Main Catharsis Writing & Burning Area */}
      <main className="relative z-10 max-w-xl w-full mx-auto px-5 py-4 flex-1 flex flex-col items-center justify-center text-center">
        {!burned ? (
          <motion.div
            animate={
              burning
                ? {
                    y: 95,
                    scale: 0.65,
                    opacity: 0,
                    filter: 'drop-shadow(0 0 40px #f97316)',
                  }
                : { y: 0, scale: 1, opacity: 1 }
            }
            transition={{ duration: 1.25, ease: 'easeIn' }}
            className="w-full space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-white/85 text-xs font-medium">
                  <Flame className="w-3.5 h-3.5 text-orange-400" strokeWidth={1.7} /> غرفة الهدوء — لا يُحفظ أي نص
                </span>
                <button
                  type="button"
                  onClick={toggleFireSound}
                  className="px-3.5 py-1 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {soundOn ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-orange-300" strokeWidth={1.7} /> إيقاف صوت النار
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 opacity-75" strokeWidth={1.7} /> تشغيل صوت المدفأة
                    </>
                  )}
                </button>
              </div>
              <h1 className="font-letter-ruqaa text-3xl sm:text-4xl font-bold">
                اكتب ما يثقل صدرك، ثم دعه يختفي بهدوء
              </h1>
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                كلمات لشخص رحل أو عتاب لم تقله — اكتب بحرية تامة ثم ضع الورقة في المدفأة لتختفي بهدوء.
              </p>
            </div>

            <div className="rounded-[26px] bg-[#FFFBF2] text-[#2C2018] p-5 shadow-2xl border border-amber-300/30 space-y-2.5 text-right">
              <input
                type="text"
                value={toWhom}
                onChange={(e) => setToWhom(e.target.value)}
                placeholder="إلى من (اختياري)..."
                className="w-full border-b border-black/12 pb-2 text-sm font-semibold bg-transparent outline-none"
              />
              <textarea
                rows={6}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="اكتب ما في قلبك هنا... لن يقرأه أحد سواك، وسيختفي بهدوء بمجرد وضعه في المدفأة."
                className="w-full bg-transparent outline-none font-letter-amiri text-lg leading-loose resize-none"
              />
            </div>

            <button
              type="button"
              disabled={!text.trim() || burning}
              onClick={handleBurn}
              className="px-8 py-3 rounded-full bg-white text-[#141517] disabled:opacity-40 text-sm font-bold shadow-xl hover:scale-[1.02] transition-transform inline-flex items-center gap-2 cursor-pointer"
            >
              <Flame className="w-4 h-4 text-orange-600" strokeWidth={1.8} />
              {burning ? 'جاري الاختفاء بهدوء...' : 'ضع الورقة في المدفأة لتختفي بهدوء'}
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-[32px] bg-black/55 backdrop-blur-xl border border-white/15 p-8 space-y-5 max-w-md"
          >
            <h2 className="font-letter-ruqaa text-3xl font-bold">
              اختفى كل شيء بهدوء
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              خذ نفساً عميقاً. لقد كتبت ما في صدرك ولم يُحفظ أي حرف في أي مكان.
            </p>
            <div className="flex flex-wrap gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => setBurned(false)}
                className="px-6 py-2.5 rounded-full bg-white text-[#141517] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> ورقة جديدة
              </button>
              <Link
                to="/studio/new"
                className="px-5 py-2.5 rounded-full bg-white/12 border border-white/20 text-white text-xs font-semibold"
              >
                تصميم رسالة مختومة
              </Link>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="relative z-10 pb-3 text-center text-[11px] text-white/50">
        مِرسال 3D — مساحة خاصة لا تحفظ كلماتك أبداً
      </footer>
    </div>
  );
};
