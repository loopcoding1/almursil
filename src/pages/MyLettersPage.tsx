import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpLeft,
  Clock,
  Eye,
  EyeOff,
  Mail,
  MessageSquare,
  PenLine,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { PrivateLetter } from '../types/letter';
import { useLettersStore } from '../lib/useLettersStore';
import { AppNavbar } from '../components/AppNavbar';
import { ShareLetterModal } from '../components/ShareLetterModal';

function formatDuration(sec: number) {
  if (!sec) return '0 ث';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} د ${s} ث` : `${s} ث`;
}

function statusBadge(lt: PrivateLetter) {
  if (lt.status === 'burned-unread')
    return { text: 'أُتلف قبل القراءة', cls: 'bg-orange-50 text-orange-700' };
  if (lt.status === 'burned-after-read')
    return { text: 'أُتلف بعد القراءة', cls: 'bg-amber-50 text-amber-800' };
  if (lt.status === 'expired-read-once')
    return { text: 'قُرئت مرة واحدة', cls: 'bg-stone-100 text-stone-600' };
  if (lt.mechanics?.unlockAt && new Date(lt.mechanics.unlockAt).getTime() > Date.now()) {
    return { text: 'مقفولة زمنياً', cls: 'bg-indigo-50 text-indigo-700' };
  }
  if (lt.status === 'opened')
    return { text: 'تم فتح الظرف', cls: 'bg-emerald-50 text-emerald-700' };
  return { text: 'مختومة', cls: 'bg-stone-100 text-stone-700' };
}

export const MyLettersPage: React.FC = () => {
  const { letters, loading, loadError, refresh, deleteLetter, updateSlug } = useLettersStore();
  const [filter, setFilter] = useState<'all' | 'sealed' | 'opened' | 'burned' | 'replies'>('all');
  const [query, setQuery] = useState('');
  const [shareItem, setShareItem] = useState<PrivateLetter | null>(null);

  const filtered = useMemo(() => {
    return letters.filter((lt) => {
      if (filter === 'sealed' && lt.status !== 'sealed') return false;
      if (filter === 'opened' && lt.status !== 'opened') return false;
      if (
        filter === 'burned' &&
        lt.status !== 'burned-unread' &&
        lt.status !== 'burned-after-read'
      ) {
        return false;
      }
      if (filter === 'replies' && (!lt.replies || lt.replies.length === 0)) return false;

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${lt.recipientName} ${lt.senderName} ${lt.content.heading}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [letters, filter, query]);

  return (
    <div
      dir="rtl"
      className="min-h-dvh text-[#141517] pb-28 md:pb-12"
      style={{
        background:
          'radial-gradient(800px 500px at 10% 0%, rgba(187, 247, 208, 0.28), transparent 60%), #F6F5F2',
      }}
    >
      <AppNavbar variant="light" />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 pt-4 space-y-6">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">رسائلي</h1>
            <p className="text-xs sm:text-sm text-[#78716C] mt-1">
              تابع حالة الأظرفة المرسلة، عدّل محتواها، أو شارك روابطها ورموز QR
            </p>
          </div>

          <div className="w-full md:w-72 h-10 rounded-full bg-white border border-black/[0.06] px-4 flex items-center gap-2 shadow-2xs">
            <Search className="w-4 h-4 text-[#78716C] shrink-0" strokeWidth={1.75} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث باسم المستلم أو العنوان..."
              className="bg-transparent text-xs flex-1 outline-none placeholder:text-[#9A948C]"
            />
          </div>
        </div>

        {loadError && !loading && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs leading-relaxed text-red-800 flex items-center justify-between gap-3">
            <span>تعذّر تحميل رسائلك من الخادم — لم نعرض أي رسائل تجريبية بدلاً منها.</span>
            <button
              type="button"
              onClick={() => refresh()}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#141517] text-white text-[11px] font-bold cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: `الكل (${letters.length})` },
            { id: 'sealed', label: 'مختومة' },
            { id: 'opened', label: 'مفتوحة' },
            { id: 'burned', label: 'في المدفأة' },
            { id: 'replies', label: 'بها ردود' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`h-9 px-4 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                filter === f.id
                  ? 'bg-[#141517] text-white'
                  : 'bg-white text-[#6E6A63] border border-black/[0.05] hover:text-[#141517]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Letters Grid / List */}
        {loading ? (
          <div className="rounded-[28px] bg-white/85 border border-black/[0.04] p-12 text-center text-xs text-[#78716C]">
            جاري تحميل الرسائل...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-[28px] bg-white border border-black/[0.05] p-12 text-center space-y-4">
            <p className="text-sm font-semibold text-[#57534E]">
              لا توجد رسائل مطابقة لهذا التصنيف حالياً
            </p>
            <Link
              to="/studio/new"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#141517] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> إنشاء ظرف جديد
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((lt) => {
              const st = statusBadge(lt);
              return (
                <div
                  key={lt.id}
                  className="rounded-[26px] bg-white border border-black/[0.05] shadow-[0_8px_28px_rgba(0,0,0,0.03)] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: lt.envelope.color }}
                        >
                          {lt.privacy?.senderMode === 'visible' ? (
                            <Mail className="w-4 h-4" strokeWidth={1.7} />
                          ) : (
                            <EyeOff className="w-4 h-4" strokeWidth={1.7} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-bold text-sm truncate">إلى {lt.recipientName}</h2>
                          <p className="text-xs text-[#78716C] truncate mt-0.5">
                            {lt.content.heading}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${st.cls}`}
                      >
                        {st.text}
                      </span>
                    </div>

                    {/* Meta Stats Row */}
                    <div className="flex items-center gap-4 text-xs text-[#78716C] pt-1">
                      <span className="inline-flex items-center gap-1 font-num">
                        <Eye className="w-3.5 h-3.5" strokeWidth={1.65} />
                        {lt.views || 0} زيارة
                      </span>
                      <span className="inline-flex items-center gap-1 font-num">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.65} />
                        {formatDuration(lt.telemetry?.readSeconds || 0)}
                      </span>
                      <span className="text-[11px]">
                        {lt.privacy.senderMode === 'visible'
                          ? `باسم ${lt.senderName}`
                          : lt.privacy.senderMode === 'conditional'
                          ? 'معرفة مشروطة'
                          : 'مرسل خفيّ الاسم'}
                      </span>
                    </div>

                    {/* Latest Reply Preview if present */}
                    {lt.replies && lt.replies.length > 0 && (
                      <div className="rounded-2xl bg-[#F6F5F2] px-3.5 py-2.5 text-xs text-[#292524] flex items-start gap-2">
                        <MessageSquare
                          className="w-3.5 h-3.5 text-[#78716C] shrink-0 mt-0.5"
                          strokeWidth={1.7}
                        />
                        <div className="min-w-0">
                          <span className="font-bold">{lt.replies[0].senderName}: </span>
                          <span className="text-[#57534E]">{lt.replies[0].text}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Clean Action Footer */}
                  <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/studio/${encodeURIComponent(lt.id)}`}
                        className="h-9 px-3.5 rounded-full bg-[#F4F3EF] hover:bg-[#141517] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <PenLine className="w-3.5 h-3.5" strokeWidth={1.7} />
                        تعديل
                      </Link>
                      <button
                        type="button"
                        onClick={() => setShareItem(lt)}
                        className="h-9 px-3.5 rounded-full bg-[#141517] text-white hover:bg-black/85 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                        مشاركة
                      </button>
                      <Link
                        to={`/m/${encodeURIComponent(lt.slug)}`}
                        title="فتح رابط المستلم"
                        className="w-9 h-9 rounded-full bg-[#F4F3EF] hover:bg-black/10 flex items-center justify-center transition-colors"
                      >
                        <ArrowUpLeft className="w-4 h-4" strokeWidth={1.75} />
                      </Link>
                    </div>

                    {letters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteLetter(lt.id)}
                        aria-label="حذف"
                        className="w-9 h-9 rounded-full text-[#78716C] hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.7} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {shareItem && (
        <ShareLetterModal
          letter={shareItem}
          saveState="saved"
          onRetrySave={() => refresh()}
          onClose={() => setShareItem(null)}
          onChangeSlug={async (slug) => {
            const updated = await updateSlug(shareItem, slug);
            if (updated) setShareItem(updated);
          }}
        />
      )}
    </div>
  );
};
