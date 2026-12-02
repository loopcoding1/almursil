import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { PrivateLetter } from '../types/letter';
import { LETTER_PRESETS } from '../lib/letterPresets';
import { Interactive3DLetter } from '../components/Interactive3DLetter';

export const PublicLetterView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [letter, setLetter] = useState<PrivateLetter | null>(() =>
    slug === 'secret-confession' ? LETTER_PRESETS[0].buildLetter() : null
  );
  const [loading, setLoading] = useState(() => slug !== 'secret-confession');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/public/letters/${encodeURIComponent(slug || '')}?track=1`);
        if (res.ok) {
          const data = await res.json();
          if (data.letter && !cancelled) {
            setLetter(data.letter);
            document.title = `مِرسال — رسالة خاصة إلى ${data.letter.recipientName}`;
            setLoading(false);
            return;
          }
        }
      } catch {}

      if (slug === 'secret-confession' && !cancelled) {
        const demo = LETTER_PRESETS[0].buildLetter();
        setLetter(demo);
        document.title = `مِرسال — رسالة سرية إلى ${demo.recipientName}`;
      }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#160812] text-white/85 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-white/10 mx-auto flex items-center justify-center">
            <Mail className="w-5 h-5" strokeWidth={1.65} />
          </div>
          <p className="text-xs opacity-75">جاري تحضير الظرف المختوم...</p>
        </div>
      </div>
    );
  }

  if (!letter) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F6F5F2] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white rounded-[28px] p-8 border border-black/[0.05] shadow-sm space-y-4">
          <h1 className="text-xl font-bold">لم يتم العثور على هذه الرسالة</h1>
          <p className="text-xs text-[#78716C]">
            تأكد من صحة الرابط أو أنشئ رسالتك التفاعلية الخاصة الآن.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-2.5 rounded-full bg-[#141517] text-white text-xs font-bold"
          >
            العودة إلى الرئيسية
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col">
      <div className="flex-1 flex">
        <Interactive3DLetter letter={letter} previewMode={false} />
      </div>
    </div>
  );
};
