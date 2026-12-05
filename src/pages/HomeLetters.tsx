import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowUpLeft,
  Cake,
  Crown,
  EyeOff,
  Feather,
  Gem,
  Heart,
  LayoutGrid,
  Mail,
  MoonStar,
  PenLine,
  Users,
} from 'lucide-react';
import { LetterCategory } from '../types/letter';
import { LETTER_PRESETS } from '../lib/letterPresets';
import { AppNavbar } from '../components/AppNavbar';

const Envelope3DCanvas = lazy(() => import('../components/Envelope3DCanvas'));

export const CategoryIcon: React.FC<{ category: LetterCategory }> = ({ category }) => {
  switch (category) {
    case 'secret':
      return <EyeOff className="w-4 h-4" strokeWidth={1.7} />;
    case 'apology':
      return <Feather className="w-4 h-4" strokeWidth={1.7} />;
    case 'love':
      return <Heart className="w-4 h-4" strokeWidth={1.7} />;
    case 'friendship':
      return <Users className="w-4 h-4" strokeWidth={1.7} />;
    case 'family':
      return <Crown className="w-4 h-4" strokeWidth={1.7} />;
    case 'eid':
      return <MoonStar className="w-4 h-4" strokeWidth={1.7} />;
    case 'wedding':
      return <Gem className="w-4 h-4" strokeWidth={1.7} />;
    case 'birthday':
      return <Cake className="w-4 h-4" strokeWidth={1.7} />;
    case 'siblings':
    default:
      return <Mail className="w-4 h-4" strokeWidth={1.7} />;
  }
};

export const HomeLetters: React.FC = () => {
  const navigate = useNavigate();
  const [recipientInput, setRecipientInput] = useState('');
  // Mount the 3D envelope only once the browser is idle (max 2.5s): the
  // static WebP shows first, so Three.js (~567KB) is not paid on first load.
  const [show3D, setShow3D] = useState(false);
  useEffect(() => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let timer: number | undefined;
    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(() => setShow3D(true), { timeout: 2500 });
    } else {
      timer = window.setTimeout(() => setShow3D(true), 1200);
    }
    return () => {
      if (idleId !== undefined) win.cancelIdleCallback?.(idleId);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      dir="rtl"
      className="min-h-dvh text-[#141517] pb-24 md:pb-8 flex flex-col justify-between"
      style={{
        background:
          'radial-gradient(850px 580px at 92% -5%, rgba(187, 247, 208, 0.35), transparent 62%), radial-gradient(800px 580px at 8% 5%, rgba(254, 215, 170, 0.42), transparent 62%), #F6F5F2',
      }}
    >
      <AppNavbar variant="light" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-3 sm:py-5 flex-1 flex flex-col justify-center gap-5">
        {/* Clean 2-Column Hero Fitting Comfortably on One Screen */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Right Editorial Compose Card */}
          <div className="lg:col-span-6 rounded-[30px] bg-white/92 backdrop-blur-md border border-black/[0.04] shadow-[0_12px_40px_rgba(0,0,0,0.04)] p-6 sm:p-9 flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F3EF] text-[11px] font-semibold text-[#57534E]">
                رسائل خاصة ثلاثية الأبعاد
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold leading-[1.28] tracking-tight text-[#141517]">
                ما لا يُقال في المحادثات العادية، يُختم هنا
              </h1>
              <p className="text-sm text-[#6E6A63] leading-relaxed max-w-md">
                صمّم ظرفاً ثلاثي الأبعاد بصوتك وخطّك، اختر الظهور أو البقاء خفيّ الاسم، واترك للمستلم
                حرية فتح الظرف أو وضعه في المدفأة.
              </p>
            </div>

            <div className="space-y-4">
              {/* Quick Start Recipient Input */}
              <div className="bg-[#F4F3EF] rounded-full p-1.5 pr-5 flex items-center justify-between gap-2 border border-black/[0.05]">
                <input
                  type="text"
                  value={recipientInput}
                  onChange={(e) => setRecipientInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      navigate(
                        `/studio/new?category=secret&to=${encodeURIComponent(
                          recipientInput.trim() || 'ليلى'
                        )}`
                      );
                    }
                  }}
                  placeholder="اكتب اسم المستلم لتبدأ..."
                  className="bg-transparent text-sm flex-1 outline-none placeholder:text-[#9A948C]"
                />
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/studio/new?category=secret&to=${encodeURIComponent(
                        recipientInput.trim() || 'ليلى'
                      )}`
                    )
                  }
                  className="h-10 px-5 rounded-full bg-[#141517] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-black/85 transition-colors cursor-pointer shrink-0"
                >
                  <span>ابدأ</span>
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.9} />
                </button>
              </div>

              {/* Compact Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {LETTER_PRESETS.map((pr) => {
                  const variantIdx = LETTER_PRESETS.filter((p) => p.category === pr.category).indexOf(pr);
                  return (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() =>
                      navigate(
                        `/studio/new?category=${pr.category}${variantIdx > 0 ? `&variant=${variantIdx}` : ''}`
                      )
                    }
                    className="h-9 px-3.5 rounded-full bg-[#F6F5F2] hover:bg-[#141517] hover:text-white border border-black/[0.05] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                  >
                    <CategoryIcon category={pr.category} />
                    <span>{pr.label}</span>
                  </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Left Interactive 3D Velvet Envelope Card */}
          <div
            className="lg:col-span-6 rounded-[30px] overflow-hidden relative min-h-[340px] sm:min-h-[380px] shadow-[0_18px_50px_rgba(65,30,36,0.10)] border border-black/[0.05] flex flex-col justify-between p-6"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #FBF0E4 0%, #EED5BE 65%, #E3C3A8 100%)',
            }}
          >
            <div className="relative z-10 flex items-start justify-between pointer-events-none">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#2D141C] leading-snug">
                  ظرف مخملي ثلاثي الأبعاد
                </h2>
                <p className="text-xs text-[#6E4D45] mt-0.5">
                  اسحب الظرف بيدك لتدويره ومعاينة الإضاءة والختم الشمعي
                </p>
              </div>
              <Link
                to="/studio/new"
                title="تخصيص في الاستوديو"
                className="pointer-events-auto w-10 h-10 rounded-full bg-white/90 text-[#141517] flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
              >
                <PenLine className="w-4 h-4" strokeWidth={1.7} />
              </Link>
            </div>

            <div className="absolute inset-0 z-0">
              {show3D ? (
                <Suspense
                  fallback={
                    <img
                      src="/brand/hero-envelope-3d.webp"
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  }
                >
                  <Envelope3DCanvas
                    envelopeColor="#4E1629"
                    liningColor="#E5C185"
                    sealColor="#9E243B"
                    sealIcon="rose"
                    envelopeStyle="velvet"
                    paperColor="#FFFDF8"
                    paperTextColor="#3D1628"
                    paperAccentColor="#9E243B"
                    letterHeading="رسالة خاصة مختومة"
                    recipientName="ليلى"
                    phase="closed"
                    flippedToFront={false}
                    burnProgress={0}
                    showGoldDust={true}
                    onSealClick={() => navigate('/m/secret-confession')}
                  />
                </Suspense>
              ) : (
                <img
                  src="/brand/hero-envelope-3d.webp"
                  alt="ظرف مخملي ثلاثي الأبعاد بختم شمعي"
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="relative z-10 flex items-center gap-2.5 pointer-events-none">
              <Link
                to="/m/secret-confession"
                className="pointer-events-auto flex-1 h-11 rounded-full bg-[#141517] text-white text-xs sm:text-sm font-bold flex items-center justify-center shadow-lg hover:bg-black/85 transition-colors"
              >
                جرّب فتح الظرف وقراءة الرسالة
              </Link>
              <Link
                to="/m/secret-confession"
                aria-label="معاينة"
                className="pointer-events-auto w-11 h-11 rounded-full bg-white/90 text-[#141517] flex items-center justify-center shadow-sm hover:bg-white transition-colors"
              >
                <ArrowUpLeft className="w-4 h-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </section>

        {/* Clean 3-Card Navigation Shortcuts to Dedicated Pages */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Link
            to="/templates"
            className="group rounded-[24px] bg-white/90 border border-black/[0.04] p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-black/15 transition-all shadow-[0_6px_24px_rgba(0,0,0,0.025)]"
          >
            <div className="flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-[#F4F3EF] group-hover:bg-[#141517] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <LayoutGrid className="w-5 h-5" strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="text-sm font-bold">معرض الورق والأظرفة</h3>
                <p className="text-xs text-[#78716C] mt-0.5">14 نموذج ورق و10 أظرفة 3D</p>
              </div>
            </div>
            <ArrowUpLeft className="w-4 h-4 text-[#78716C] group-hover:text-[#141517] shrink-0" />
          </Link>

          <Link
            to="/letters"
            className="group rounded-[24px] bg-white/90 border border-black/[0.04] p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-black/15 transition-all shadow-[0_6px_24px_rgba(0,0,0,0.025)]"
          >
            <div className="flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-[#F4F3EF] group-hover:bg-[#141517] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <Mail className="w-5 h-5" strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="text-sm font-bold">صندوق رسائلي</h3>
                <p className="text-xs text-[#78716C] mt-0.5">إدارة الأظرفة والردود والمشاركة</p>
              </div>
            </div>
            <ArrowUpLeft className="w-4 h-4 text-[#78716C] group-hover:text-[#141517] shrink-0" />
          </Link>

          <Link
            to="/insights"
            className="group rounded-[24px] bg-white/90 border border-black/[0.04] p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-black/15 transition-all shadow-[0_6px_24px_rgba(0,0,0,0.025)]"
          >
            <div className="flex items-center gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-[#F4F3EF] group-hover:bg-[#141517] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <Activity className="w-5 h-5" strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="text-sm font-bold">إحصائيات التفاعل</h3>
                <p className="text-xs text-[#78716C] mt-0.5">وقت القراءة، الاستماع، ومعرفة المرسل</p>
              </div>
            </div>
            <ArrowUpLeft className="w-4 h-4 text-[#78716C] group-hover:text-[#141517] shrink-0" />
          </Link>
        </section>
      </main>
    </div>
  );
};
