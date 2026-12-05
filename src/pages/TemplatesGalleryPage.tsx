import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, EyeOff, Flame, Mail, ScrollText, Sparkles } from 'lucide-react';
import { AppNavbar } from '../components/AppNavbar';
import { LETTER_PRESETS } from '../lib/letterPresets';
import { ENVELOPE_DESIGNS, PAPER_DESIGNS } from '../lib/stationeryCatalog';
import { CategoryIcon } from './HomeLetters';

export const TemplatesGalleryPage: React.FC = () => {
  const navigate = useNavigate();
  const [section, setSection] = useState<'papers' | 'envelopes' | 'presets'>('papers');

  return (
    <div
      dir="rtl"
      className="min-h-dvh text-[#141517] pb-28 md:pb-12"
      style={{
        background:
          'radial-gradient(800px 500px at 85% 0%, rgba(254, 215, 170, 0.32), transparent 60%), #F6F5F2',
      }}
    >
      <AppNavbar variant="light" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 pt-4 space-y-6">
        {/* Page Header + Segmented Section Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">المعرض والقوالب</h1>
            <p className="text-xs sm:text-sm text-[#78716C] mt-1">
              اختر ورقة الرسالة أو تصميم الظرف ثلاثي الأبعاد وابدأ الكتابة مباشرة
            </p>
          </div>

          <div className="inline-flex bg-white p-1.5 rounded-full border border-black/[0.06] shadow-2xs self-start">
            {[
              { id: 'papers', label: `أوراق الرسائل (${PAPER_DESIGNS.length})`, icon: ScrollText },
              { id: 'envelopes', label: `الأظرفة 3D (${ENVELOPE_DESIGNS.length})`, icon: Mail },
              { id: 'presets', label: `القوالب الجاهزة (${LETTER_PRESETS.length})`, icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id as typeof section)}
                  className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    active ? 'bg-[#141517] text-white shadow-2xs' : 'text-[#6E6A63] hover:text-[#141517]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION 1: 14 REALISTIC PAPER DESIGNS */}
        {section === 'papers' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {PAPER_DESIGNS.map((tx) => (
              <div
                key={tx.id}
                onClick={() => navigate(`/studio/new?paper=${tx.id}`)}
                className="group rounded-[26px] bg-white border border-black/[0.05] p-3.5 shadow-[0_8px_28px_rgba(0,0,0,0.03)] hover:shadow-[0_14px_38px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="relative w-full aspect-[3/3.6] rounded-[18px] bg-[#ECE9E2] p-3.5 flex items-center justify-center overflow-hidden">
                  <div
                    className="relative w-full h-full rounded-[3px] overflow-hidden flex flex-col items-center justify-center gap-2 px-4"
                    style={{
                      backgroundColor: tx.recommendedBg,
                      backgroundImage:
                        tx.photoMode === 'dark-card' ? undefined : `url(${tx.thumbUrl})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      boxShadow:
                        tx.edgeStyle === 'burnt'
                          ? 'inset 0 0 16px rgba(24,10,3,0.88), 0 10px 24px rgba(0,0,0,0.22)'
                          : '0 10px 24px rgba(0,0,0,0.16)',
                    }}
                  >
                    {tx.id === 'airmail-paravion' && (
                      <span
                        className="pointer-events-none absolute inset-0 border-[4px]"
                        style={{
                          borderImage:
                            'repeating-linear-gradient(-45deg, #be123c 0 5px, transparent 5px 9px, #1d4ed8 9px 14px, transparent 14px 18px) 5',
                        }}
                      />
                    )}
                    {(tx.id === 'gold-bordered' ||
                      tx.id === 'midnight-velvet' ||
                      tx.id === 'ottoman-arabesque') && (
                      <span
                        className="pointer-events-none absolute inset-2.5 border"
                        style={{ borderColor: `${tx.recommendedAccent}75` }}
                      />
                    )}
                    {tx.id === 'lined-paper' && (
                      <span
                        className="pointer-events-none absolute inset-3 opacity-35"
                        style={{
                          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 10px, ${tx.recommendedText} 10px 11px)`,
                        }}
                      />
                    )}
                    {tx.id === 'french-grid' && (
                      <span
                        className="pointer-events-none absolute inset-2 opacity-25"
                        style={{
                          backgroundImage: `linear-gradient(to right, ${tx.recommendedAccent} 1px, transparent 1px), linear-gradient(to bottom, ${tx.recommendedAccent} 1px, transparent 1px)`,
                          backgroundSize: '11px 11px',
                        }}
                      />
                    )}

                    <span
                      className="font-letter-ruqaa text-sm font-bold relative z-10 text-center"
                      style={{ color: tx.recommendedText }}
                    >
                      كلمات من القلب
                    </span>
                    <span
                      className="w-16 h-1 rounded-full opacity-45 relative z-10"
                      style={{ backgroundColor: tx.recommendedText }}
                    />
                    <span
                      className="w-12 h-1 rounded-full opacity-35 relative z-10"
                      style={{ backgroundColor: tx.recommendedAccent }}
                    />
                  </div>

                  <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-semibold text-white">
                    {tx.badge}
                  </span>
                </div>

                <div className="px-1 space-y-2">
                  <div>
                    <h3 className="font-bold text-sm text-[#141517]">{tx.title}</h3>
                    <p className="text-[11px] text-[#78716C] line-clamp-2 mt-0.5 leading-relaxed">
                      {tx.subtitle}
                    </p>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs font-semibold text-[#141517] group-hover:underline">
                    <span>الكتابة على هذه الورقة</span>
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SECTION 2: 10 3D ENVELOPE DESIGNS */}
        {section === 'envelopes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ENVELOPE_DESIGNS.map((env) => (
              <div
                key={env.id}
                onClick={() => navigate(`/studio/new?envelope=${env.id}`)}
                className="group rounded-[26px] bg-white border border-black/[0.05] p-4 shadow-[0_8px_28px_rgba(0,0,0,0.03)] hover:shadow-[0_14px_38px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="h-36 rounded-[18px] bg-[#F3F1EC] p-4 flex items-center justify-center">
                  {/* Tactile Miniature Envelope Illustration */}
                  <div
                    className="w-44 h-28 rounded-xl shadow-md relative overflow-hidden flex items-center justify-center border border-black/15 group-hover:scale-105 transition-transform"
                    style={{ background: env.previewSwatchStyle }}
                  >
                    {/* Subtle V-Flap Lines */}
                    <svg
                      viewBox="0 0 180 110"
                      className="absolute inset-0 w-full h-full opacity-35"
                      fill="none"
                      stroke={env.recommendedLining}
                      strokeWidth="1.5"
                    >
                      <path d="M2 2 L90 62 L178 2" />
                      <path d="M2 108 L72 52 M178 108 L108 52" strokeOpacity="0.45" />
                    </svg>
                    {/* Wax Seal */}
                    <span
                      className="relative z-10 w-8 h-8 rounded-full border-2 border-[#E8C67A]/80 shadow-md flex items-center justify-center"
                      style={{ backgroundColor: env.recommendedSeal }}
                    >
                      <span className="w-3 h-3 rounded-full border border-[#E8C67A]/70" />
                    </span>
                  </div>
                </div>

                <div className="px-1 space-y-2">
                  <div>
                    <h3 className="font-bold text-sm text-[#141517]">{env.title}</h3>
                    <p className="text-xs text-[#78716C] mt-0.5 leading-relaxed">{env.subtitle}</p>
                  </div>
                  <div className="pt-1 flex items-center justify-between text-xs font-semibold text-[#141517]">
                    <span>اختيار هذا الظرف</span>
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SECTION 3: 6 CURATED RELATIONSHIP PRESETS */}
        {section === 'presets' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LETTER_PRESETS.map((pr) => {
              const sample = pr.buildLetter();
              const variantIdx = LETTER_PRESETS.filter((p) => p.category === pr.category).indexOf(pr);
              return (
                <div
                  key={pr.label}
                  onClick={() =>
                    navigate(
                      `/studio/new?category=${pr.category}${variantIdx > 0 ? `&variant=${variantIdx}` : ''}`
                    )
                  }
                  className="group rounded-[26px] bg-white border border-black/[0.05] p-6 shadow-[0_8px_28px_rgba(0,0,0,0.03)] hover:shadow-[0_14px_38px_rgba(0,0,0,0.08)] transition-all cursor-pointer flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-xs"
                        style={{ backgroundColor: sample.envelope.color }}
                      >
                        <CategoryIcon category={pr.category} />
                      </span>
                      <div className="flex items-center gap-1.5">
                        {sample.privacy.senderMode !== 'visible' && (
                          <span className="px-2.5 py-1 rounded-full bg-[#F4F3EF] text-[10px] font-semibold text-[#57534E] inline-flex items-center gap-1">
                            <EyeOff className="w-3 h-3" /> مرسل سري
                          </span>
                        )}
                        {sample.mechanics.allowBurnBeforeRead && (
                          <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[10px] font-semibold text-orange-700 inline-flex items-center gap-1">
                            <Flame className="w-3 h-3" /> المدفأة متاحة
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-bold text-base">قالب {pr.label}</h3>
                      <p className="text-xs text-[#78716C] mt-1 leading-relaxed">
                        {pr.description}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F6F5F2] p-3.5 text-xs font-letter-amiri text-[#44403C] line-clamp-2 leading-relaxed">
                      «{sample.content.heading}»
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-[#141517] pt-2 border-t border-black/[0.05]">
                    <span>فتح القالب في الاستوديو</span>
                    <ArrowLeft className="w-4 h-4" strokeWidth={1.8} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
