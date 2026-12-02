import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Instagram, Share2, X } from 'lucide-react';
import { PrivateLetter } from '../types/letter';

interface ShareLetterModalProps {
  letter: PrivateLetter;
  onClose: () => void;
  onChangeSlug: (slug: string) => void;
}

export const ShareLetterModal: React.FC<ShareLetterModalProps> = ({
  letter,
  onClose,
  onChangeSlug,
}) => {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const publicUrl = `${window.location.origin}/m/${encodeURIComponent(letter.slug)}`;

  useEffect(() => {
    QRCode.toDataURL(publicUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#141517', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [publicUrl]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Viral 9:16 Instagram / TikTok Story Card Generator (Mystery Sealed Envelope — Zero Spoiling!)
  const downloadViralStoryCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, 1920);
    grad.addColorStop(0, letter.scene.bgTop || '#1B0D1E');
    grad.addColorStop(1, letter.scene.bgBottom || '#0B060D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle luxury border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, 968, 1808);

    // Mystery badge
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 34px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      letter.privacy.senderMode === 'visible'
        ? `✉️ ظرف مختوم خاص من ${letter.senderName}`
        : '🎭 ظرف مختوم من مرسل سري…',
      540,
      260
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 74px "Aref Ruqaa", serif';
    ctx.fillText(`إلى ${letter.recipientName}`, 540, 390);

    // Stylized 3D Sealed Envelope graphic in center
    ctx.fillStyle = letter.envelope.color;
    ctx.fillRect(190, 620, 700, 440);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(190, 620, 700, 440);

    // Flap triangle
    ctx.beginPath();
    ctx.moveTo(190, 620);
    ctx.lineTo(890, 620);
    ctx.lineTo(540, 860);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fill();

    // Wax seal circle
    ctx.beginPath();
    ctx.arc(540, 840, 74, 0, Math.PI * 2);
    ctx.fillStyle = letter.envelope.sealColor;
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 46px Tajawal, sans-serif';
    ctx.fillText(
      letter.mechanics.allowBurnBeforeRead
        ? 'هل أفضّ الختم… أم ألقيه في المدفأة؟ 🔥'
        : 'رسالة مختومة بصوت وكلمات خاصة ✨',
      540,
      1260
    );

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '32px Plus Jakarta Sans, sans-serif';
    ctx.fillText('مِرسال 3D — ما لا يُقال في الرسائل العادية يُختم هنا', 540, 1740);

    const a = document.createElement('a');
    a.download = `story-mirsal-${letter.slug}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  const downloadQrCard = () => {
    if (!qrUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 700;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, 700, 900);
    ctx.strokeStyle = letter.envelope.color;
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 30, 640, 840);

    ctx.fillStyle = letter.envelope.sealColor;
    ctx.font = 'bold 24px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉️ ظرف سري مختوم — مِرسال 3D', 350, 120);

    ctx.fillStyle = '#141517';
    ctx.font = 'bold 44px "Aref Ruqaa", serif';
    ctx.fillText(`إلى ${letter.recipientName}`, 350, 200);

    ctx.fillStyle = '#6E6A63';
    ctx.font = '24px Amiri, serif';
    ctx.fillText(
      letter.privacy.senderMode === 'visible'
        ? `مُرسلة من ${letter.senderName}`
        : 'مرسل سري (هوية مخفية)',
      350,
      252
    );

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(190, 300, 320, 320);
      ctx.drawImage(img, 200, 310, 300, 300);

      ctx.fillStyle = '#141517';
      ctx.font = 'bold 23px Tajawal, sans-serif';
      ctx.fillText('امسح الكود لفضّ الختم أو رميه في المدفأة 🔥', 350, 695);

      ctx.fillStyle = '#6E6A63';
      ctx.font = '18px Plus Jakarta Sans, sans-serif';
      ctx.fillText(publicUrl, 350, 745);

      const a = document.createElement('a');
      a.download = `qr-mirsal-${letter.slug}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = qrUrl;
  };

  const mysteryText =
    letter.privacy.senderMode === 'visible'
      ? `✉️ ترك لك ${letter.senderName} رسالة خاصة داخل ظرف مختوم يا ${letter.recipientName}!\nافتح الرابط لفضّ الختم${
          letter.mechanics.allowBurnBeforeRead ? ' (أو إلقائه في المدفأة 🔥)' : ''
        }:\n${publicUrl}`
      : `🎭 ترك لك شخص سري رسالة داخل ظرف مختوم يا ${letter.recipientName}!\nهل ستفضّ الختم لقراءتها أم تلقيها في المدفأة؟ 🔥\n${publicUrl}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        dir="rtl"
        className="w-full max-w-lg rounded-[30px] bg-white p-6 shadow-2xl border border-black/8 space-y-5 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 left-5 w-9 h-9 rounded-full bg-[#F4F3EF] flex items-center justify-center hover:bg-black/8 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#78716C]">
            <Share2 className="w-3.5 h-3.5" strokeWidth={1.7} /> مشاركة الظرف
          </span>
          <h2 className="text-xl font-bold mt-1">أرسل رسالتك إلى {letter.recipientName}</h2>
          <p className="text-xs text-[#78716C] mt-0.5">
            انسخ الرابط، أو حمّل بطاقة Story أو بطاقة QR للطباعة.
          </p>
        </div>

        {/* Link Slug & Copy */}
        <div className="rounded-2xl bg-[#F4F3EF] p-3.5 space-y-2.5">
          <div className="flex items-center gap-2" dir="ltr">
            <span className="text-xs text-[#6E6A63] shrink-0">{window.location.host}/m/</span>
            <input
              type="text"
              value={letter.slug}
              onChange={(e) =>
                onChangeSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-_]/g, '-')
                    .slice(0, 40)
                )
              }
              className="flex-1 rounded-xl border border-black/12 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="flex-1 py-2.5 rounded-full bg-[#141517] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'تم نسخ الرابط!' : 'نسخ رابط الظرف'}
            </button>
            <a
              href={`/m/${encodeURIComponent(letter.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-full border border-black/15 bg-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> معاينة حية
            </a>
          </div>
        </div>

        {/* QR + Story Card */}
        <div className="rounded-2xl border border-black/8 p-4 flex flex-col sm:flex-row items-center gap-4 bg-[#F4F3EF]">
          {qrUrl && (
            <img
              src={qrUrl}
              alt="QR"
              className="w-28 h-28 rounded-xl bg-white p-2 border border-black/8 shrink-0"
            />
          )}
          <div className="space-y-2 text-center sm:text-right flex-1">
            <h3 className="font-bold text-sm">بطاقة Story مشوّقة + بطاقة QR للطباعة</h3>
            <p className="text-xs text-[#6E6A63] leading-relaxed">
              صمّمنا بطاقة عمودية للـ Story تُظهر الظرف المغلق والغموض فقط دون كشف سطر واحد من رسالتك!
            </p>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start pt-1">
              <button
                type="button"
                onClick={downloadViralStoryCard}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-l from-rose-600 to-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                <Instagram className="w-3.5 h-3.5" /> بطاقة Story
              </button>
              <button
                type="button"
                onClick={downloadQrCard}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141517] text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> بطاقة QR
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(mysteryText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141517] text-white text-xs font-semibold"
              >
                واتساب
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
