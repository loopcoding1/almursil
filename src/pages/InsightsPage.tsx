import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpLeft,
  Eye,
  Flame,
  Headphones,
  MailOpen,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { useLettersStore } from '../lib/useLettersStore';
import { AppNavbar } from '../components/AppNavbar';

function formatDuration(sec: number) {
  if (!sec) return '0 ث';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} د ${s} ث` : `${s} ث`;
}

export const InsightsPage: React.FC = () => {
  const { letters } = useLettersStore();

  const totalViews = letters.reduce((a, b) => a + (b.views || 0), 0);
  const totalReadSec = letters.reduce((a, b) => a + (b.telemetry?.readSeconds || 0), 0);
  const totalAudioPlays = letters.reduce((a, b) => a + (b.telemetry?.audioPlays || 0), 0);
  const totalOpened = letters.filter((l) => l.status === 'opened').length;
  const totalBurned = letters.filter(
    (l) => l.status === 'burned-unread' || l.status === 'burned-after-read'
  ).length;
  const totalRevealed = letters.filter((l) => l.telemetry?.identityRevealed).length;
  const openedRatio = letters.length ? Math.round((totalOpened / letters.length) * 100) : 0;

  const allReplies = letters
    .flatMap((lt) =>
      (lt.replies || []).map((rep) => ({
        ...rep,
        recipientName: lt.recipientName,
        letterId: lt.id,
      }))
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const maxReadSec = Math.max(60, ...letters.map((l) => l.telemetry?.readSeconds || 0));

  return (
    <div
      dir="rtl"
      className="min-h-dvh text-[#141517] pb-28 md:pb-12"
      style={{
        background:
          'radial-gradient(850px 550px at 88% 0%, rgba(167, 243, 208, 0.34), transparent 60%), radial-gradient(750px 500px at 10% 10%, rgba(254, 215, 170, 0.32), transparent 60%), #F6F5F2',
      }}
    >
      <AppNavbar variant="light" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 pt-4 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">إحصائيات التفاعل</h1>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            مؤشرات قراءة الأظرفة، الاستماع للموسيقى والصوت، كشف الهوية، والردود المستلمة
          </p>
        </div>

        {/* Top Metrics Row (Inspired by Reference Image 1 Clean Soft Cards) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Primary Reading Time Card */}
          <div className="lg:col-span-5 rounded-[28px] bg-white border border-black/[0.05] shadow-[0_10px_32px_rgba(0,0,0,0.03)] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#78716C]">إجمالي وقت قراءة الرسائل</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold font-num">
                {openedRatio}% نسبة الفتح
              </span>
            </div>

            <div className="font-num text-4xl sm:text-5xl font-bold tracking-tight">
              {formatDuration(totalReadSec)}
            </div>

            <div className="h-10 rounded-2xl bg-gradient-to-l from-[#A7F3D0] via-[#FDE68A] to-[#FECACA] px-4 flex items-center justify-between text-xs font-semibold text-[#141517]">
              <span>إجمالي زيارات الروابط</span>
              <span className="font-num font-bold">{totalViews} زيارة</span>
            </div>
          </div>

          {/* 4 Secondary Metric Cards */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="rounded-[24px] bg-white border border-black/[0.05] p-5 flex flex-col justify-between gap-4">
              <span className="w-9 h-9 rounded-xl bg-[#F4F3EF] flex items-center justify-center text-[#141517]">
                <MailOpen className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="font-num text-2xl font-bold">{totalOpened}</div>
                <div className="text-xs text-[#78716C] mt-0.5">أظرفة فُتح ختمها</div>
              </div>
            </div>

            <div className="rounded-[24px] bg-white border border-black/[0.05] p-5 flex flex-col justify-between gap-4">
              <span className="w-9 h-9 rounded-xl bg-[#F4F3EF] flex items-center justify-center text-[#141517]">
                <Headphones className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="font-num text-2xl font-bold">{totalAudioPlays}</div>
                <div className="text-xs text-[#78716C] mt-0.5">مرات تشغيل الصوت</div>
              </div>
            </div>

            <div className="rounded-[24px] bg-white border border-black/[0.05] p-5 flex flex-col justify-between gap-4">
              <span className="w-9 h-9 rounded-xl bg-[#F4F3EF] flex items-center justify-center text-[#141517]">
                <UserCheck className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="font-num text-2xl font-bold">{totalRevealed}</div>
                <div className="text-xs text-[#78716C] mt-0.5">كشف هوية المرسل</div>
              </div>
            </div>

            <div className="rounded-[24px] bg-white border border-black/[0.05] p-5 flex flex-col justify-between gap-4">
              <span className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                <Flame className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="font-num text-2xl font-bold">{totalBurned}</div>
                <div className="text-xs text-[#78716C] mt-0.5">أُحرقت في المدفأة</div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom 2-Column Breakdown: Per-Letter Engagement + Replies Inbox */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Per-Letter Reading Breakdown */}
          <div className="lg:col-span-7 rounded-[28px] bg-white border border-black/[0.05] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">تفاعل كل رسالة على حدة</h2>
              <Link to="/letters" className="text-xs font-semibold text-[#78716C] hover:text-[#141517]">
                عرض الكل
              </Link>
            </div>

            <div className="space-y-3.5">
              {letters.map((lt) => {
                const sec = lt.telemetry?.readSeconds || 0;
                const pct = Math.min(100, Math.round((sec / maxReadSec) * 100));
                return (
                  <div key={lt.id} className="rounded-2xl bg-[#F8F7F4] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">إلى {lt.recipientName}</div>
                        <div className="text-[11px] text-[#78716C] truncate">{lt.content.heading}</div>
                      </div>
                      <div className="flex items-center gap-3 text-xs font-num shrink-0">
                        <span className="inline-flex items-center gap-1 text-[#57534E]">
                          <Eye className="w-3.5 h-3.5" /> {lt.views || 0}
                        </span>
                        <span className="font-bold">{formatDuration(sec)}</span>
                        <Link
                          to={`/studio/${encodeURIComponent(lt.id)}`}
                          className="w-7 h-7 rounded-full bg-white border border-black/[0.06] flex items-center justify-center"
                        >
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-black/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(pct, lt.views ? 8 : 0)}%`,
                          backgroundColor: lt.envelope.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recipient Replies Feed */}
          <div className="lg:col-span-5 rounded-[28px] bg-white border border-black/[0.05] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">الردود المستلمة</h2>
              <span className="text-xs text-[#78716C] font-num">{allReplies.length} رد</span>
            </div>

            {allReplies.length === 0 ? (
              <div className="rounded-2xl bg-[#F8F7F4] p-8 text-center space-y-2">
                <MessageSquare className="w-5 h-5 text-[#78716C] mx-auto" strokeWidth={1.65} />
                <p className="text-xs text-[#78716C]">
                  عندما يكتب المستلم ردّاً بعد قراءة رسالتك سيظهر هنا فوراً.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {allReplies.map((rep) => (
                  <div key={rep.id} className="rounded-2xl bg-[#F8F7F4] p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{rep.senderName}</span>
                      <Link
                        to={`/studio/${encodeURIComponent(rep.letterId)}`}
                        className="text-[11px] text-[#78716C] hover:underline"
                      >
                        رسالة إلى {rep.recipientName}
                      </Link>
                    </div>
                    <p className="text-xs text-[#44403C] leading-relaxed">«{rep.text}»</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
