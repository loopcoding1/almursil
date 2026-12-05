import React from 'react';
import { Eye, UserX } from 'lucide-react';
import { LetterFont, PrivateLetter } from '../types/letter';
import { getPaperSpec } from '../lib/stationeryCatalog';

export function getLetterFontClass(font: LetterFont | undefined): string {
  switch (font) {
    case 'ruqaa':
      return 'font-letter-ruqaa';
    case 'scheherazade':
      return 'font-letter-scheherazade';
    case 'naskh':
      return 'font-letter-naskh';
    case 'kufi':
      return 'font-letter-kufi';
    case 'cairo':
      return 'font-letter-cairo';
    case 'readex':
      return 'font-letter-readex';
    case 'tajawal':
      return 'font-letter-tajawal';
    case 'amiri':
    default:
      return 'font-letter-amiri';
  }
}

interface RealisticPaperSheetProps {
  letter: PrivateLetter;
  identityRevealed: boolean;
  onRevealIdentity?: () => void;
  burnProgress?: number;
}

function isDarkColor(hex: string): boolean {
  const c = hex.replace('#', '');
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.38;
}

// Hand-torn artisanal deckled edge polygon (subtle natural cotton rag undulations)
const DECKLED_CLIP_PATH =
  'polygon(0.6% 0.8%, 7% 0.2%, 14% 0.9%, 22% 0.3%, 31% 0.8%, 39% 0.2%, 48% 0.7%, 57% 0.2%, 66% 0.9%, 75% 0.3%, 84% 0.8%, 92% 0.2%, 99.3% 0.7%, 99.8% 7%, 99.2% 15%, 99.9% 24%, 99.3% 33%, 99.8% 43%, 99.1% 52%, 99.8% 62%, 99.2% 72%, 99.9% 81%, 99.3% 90%, 99.6% 99.2%, 92% 99.8%, 83% 99.1%, 74% 99.8%, 65% 99.2%, 55% 99.9%, 46% 99.2%, 37% 99.8%, 28% 99.1%, 19% 99.8%, 10% 99.2%, 0.7% 99.5%, 0.2% 91%, 0.8% 82%, 0.1% 72%, 0.7% 63%, 0.2% 53%, 0.9% 44%, 0.2% 34%, 0.8% 24%, 0.2% 15%, 0.7% 7%)';

// Singed / fire-scorched antique scroll edge polygon
const BURNT_CLIP_PATH =
  'polygon(1.8% 1.4%, 9% 0.4%, 17% 1.6%, 26% 0.5%, 35% 1.2%, 45% 0.3%, 54% 1.4%, 64% 0.5%, 73% 1.8%, 83% 0.6%, 91% 1.5%, 98.4% 2.2%, 99.5% 10%, 98.3% 19%, 99.6% 29%, 98.6% 39%, 99.7% 49%, 98.4% 59%, 99.5% 69%, 98.2% 79%, 99.4% 89%, 97.8% 98.2%, 89% 99.5%, 79% 98.3%, 69% 99.6%, 59% 98.5%, 49% 99.7%, 39% 98.4%, 29% 99.5%, 19% 98.2%, 9% 99.4%, 1.6% 97.8%, 0.5% 89%, 1.7% 79%, 0.4% 69%, 1.5% 59%, 0.3% 49%, 1.6% 39%, 0.5% 29%, 1.7% 19%, 0.6% 9%)';

export const RealisticPaperSheet: React.FC<RealisticPaperSheetProps> = ({
  letter,
  identityRevealed,
  onRevealIdentity,
  burnProgress = 0,
}) => {
  const { paper, content, privacy } = letter;
  const spec = getPaperSpec(paper.texture);
  const darkPaper = isDarkColor(paper.backgroundColor);
  const isCustomColorOnPhoto =
    spec.photoMode === 'photographic' &&
    paper.backgroundColor.toLowerCase() !== spec.recommendedBg.toLowerCase();

  const fontClass = getLetterFontClass(paper.fontFamily);
  const headingFontClass = getLetterFontClass(paper.headingFontFamily || 'ruqaa');

  const bodyPx =
    paper.bodyFontSizePx ??
    (paper.fontSize === 'sm' ? 17 : paper.fontSize === 'lg' ? 24 : 20);
  const headingPx = paper.headingFontSizePx ?? 32;
  const bodyWeight = paper.fontWeight ?? 400;
  const headingWeight = paper.headingWeight ?? 700;
  const lineScale = paper.lineHeightScale ?? 2.0;
  const ruleSpacing = Math.max(24, Math.round(bodyPx * lineScale));
  const wordSpacingPx = paper.wordSpacingPx ?? 0;
  const paragraphGapPx = paper.paragraphGapPx ?? 20;

  const alignClass =
    paper.textAlign === 'right'
      ? 'text-right'
      : paper.textAlign === 'center'
      ? 'text-center'
      : 'text-justify [text-align-last:center]';

  // Ensure thickness steps (500, 600, 800) are visibly distinct even on 2-weight calligraphy fonts
  const bodyStroke =
    bodyWeight === 800
      ? '0.45px currentColor'
      : bodyWeight === 600
      ? '0.22px currentColor'
      : undefined;
  const headingStroke = headingWeight === 800 ? '0.5px currentColor' : undefined;
  const inkShadow = paper.inkBleedEffect
    ? `0 0.6px 1.6px ${paper.textColor}38`
    : undefined;

  const isDeckled = spec.edgeStyle === 'deckled';
  const isBurntEdge = spec.edgeStyle === 'burnt';
  const sheetClipPath = isBurntEdge
    ? BURNT_CLIP_PATH
    : isDeckled
    ? DECKLED_CLIP_PATH
    : undefined;

  const vignetteShadow = isBurntEdge
    ? 'inset 0 0 28px rgba(24, 10, 3, 0.92), inset 0 0 68px rgba(92, 36, 8, 0.52)'
    : spec.photoMode === 'photographic'
    ? 'inset 0 0 42px rgba(72, 42, 16, 0.18)'
    : darkPaper
    ? 'inset 0 0 54px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
    : 'inset 0 0 38px rgba(120, 95, 65, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.85)';

  const isCustomTintColor =
    spec.photoMode === 'tintable' &&
    !darkPaper &&
    paper.backgroundColor.toLowerCase() !== spec.recommendedBg.toLowerCase();

  const outerBoxShadow = !sheetClipPath
    ? burnProgress > 0
      ? `0 0 48px rgba(249, 115, 22, 0.85), ${vignetteShadow}`
      : `0 26px 56px rgba(0, 0, 0, 0.44), 0 4px 12px rgba(0, 0, 0, 0.16), ${vignetteShadow}`
    : vignetteShadow;

  return (
    <div
      className="relative mx-auto w-full max-w-[650px]"
      style={
        sheetClipPath
          ? {
              filter:
                burnProgress > 0
                  ? 'drop-shadow(0 0 32px rgba(249, 115, 22, 0.85))'
                  : 'drop-shadow(0 18px 28px rgba(0, 0, 0, 0.42))',
            }
          : undefined
      }
    >
      {/* Underneath Second Sheet Depth (Hardware-accelerated, zero filter/image overhead!) */}
      {!sheetClipPath && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-1 top-2 bottom-[-5px] rounded-[3px] opacity-55 -rotate-[0.65deg]"
          style={{
            backgroundColor: darkPaper ? '#0B0F17' : '#DDD5C7',
          }}
        />
      )}

      {/* MAIN PHYSICAL STATIONERY SHEET */}
      <article
        style={{
          backgroundColor: paper.backgroundColor,
          backgroundImage:
            spec.photoMode === 'photographic' || (!darkPaper && !isCustomTintColor && spec.photoMode === 'tintable')
              ? `url(${spec.textureUrl})`
              : undefined,
          backgroundSize: spec.photoMode === 'photographic' ? '100% 100%' : 'cover',
          backgroundPosition: 'center',
          color: paper.textColor,
          clipPath: sheetClipPath,
          boxShadow: outerBoxShadow,
        }}
        className={`relative ${
          sheetClipPath ? '' : 'rounded-[3px]'
        } px-7 py-10 sm:px-14 sm:py-14 overflow-hidden select-text`}
      >
        {/* Optional Color Tint Layer ONLY when user customizes paper color or uses dark card */}
        {isCustomColorOnPhoto && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: paper.backgroundColor,
              mixBlendMode: darkPaper ? 'multiply' : 'color',
              opacity: darkPaper ? 0.82 : 0.45,
            }}
          />
        )}
        {(isCustomTintColor || darkPaper) && spec.photoMode !== 'photographic' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `url(${spec.textureUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              mixBlendMode: darkPaper ? 'soft-light' : 'multiply',
              opacity: darkPaper ? 0.28 : 0.94,
            }}
          />
        )}

        {/* Burnt Scroll Charred Perimeter Glow */}
        {isBurntEdge && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow:
                'inset 0 0 18px 6px rgba(20, 8, 2, 0.92), inset 0 0 46px 12px rgba(88, 32, 6, 0.46)',
            }}
          />
        )}

        {/* 2. Authentic Tri-Fold Envelope Creases */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[33.3%] h-3"
          style={{
            background: darkPaper
              ? 'linear-gradient(180deg, rgba(0,0,0,0.36) 0%, rgba(255,255,255,0.06) 38%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(65,45,25,0.075) 0%, rgba(255,255,255,0.52) 40%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[66.6%] h-3"
          style={{
            background: darkPaper
              ? 'linear-gradient(180deg, rgba(0,0,0,0.32) 0%, rgba(255,255,255,0.05) 38%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(65,45,25,0.065) 0%, rgba(255,255,255,0.46) 40%, transparent 100%)',
          }}
        />

        {/* 3. MODEL-SPECIFIC BORDERS, GRIDS & ARTISANAL ORNAMENTS */}

        {/* A) Royal Gold-Bordered Double Frame + Corner Filigree */}
        {paper.texture === 'gold-bordered' && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3.5 sm:inset-5 border"
              style={{ borderColor: `${paper.accentColor}58` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-5 sm:inset-6.5 border"
              style={{ borderColor: `${paper.accentColor}28` }}
            />
            {[
              'top-3.5 right-3.5',
              'top-3.5 left-3.5',
              'bottom-3.5 right-3.5',
              'bottom-3.5 left-3.5',
            ].map((pos, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className={`pointer-events-none absolute ${pos} w-3.5 h-3.5 border`}
                style={{ borderColor: paper.accentColor }}
              />
            ))}
          </>
        )}

        {/* B) Classic Fountain-Pen Margin Line */}
        {paper.texture === 'lined-paper' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-8 sm:right-12 w-px"
            style={{ backgroundColor: `${paper.accentColor}42` }}
          />
        )}

        {/* C) French Architectural Grid Journal */}
        {paper.texture === 'french-grid' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 sm:inset-6 border"
            style={{
              borderColor: `${paper.accentColor}26`,
              backgroundImage: `
                linear-gradient(to right, ${
                  darkPaper ? 'rgba(255,255,255,0.07)' : 'rgba(71,85,105,0.11)'
                } 1px, transparent 1px),
                linear-gradient(to bottom, ${
                  darkPaper ? 'rgba(255,255,255,0.07)' : 'rgba(71,85,105,0.11)'
                } 1px, transparent 1px)
              `,
              backgroundSize: '24px 24px',
            }}
          />
        )}

        {/* D) Vintage Airmail (Par Avion) Chevron Border */}
        {paper.texture === 'airmail-paravion' && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 p-[7px] sm:p-[9px]"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, transparent 0 10px, #be123c 10px 20px, transparent 20px 28px, #1d4ed8 28px 38px)',
                WebkitMask:
                  'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
                opacity: 0.78,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-5 px-2.5 py-0.5 border border-[#1d4ed8]/45 text-[#1d4ed8]/75 text-[10px] font-bold tracking-widest uppercase rounded-[2px]"
            >
              PAR AVION • بريد جوي
            </div>
          </>
        )}

        {/* E) Ottoman / Andalusian Arabesque Geometric Frame */}
        {paper.texture === 'ottoman-arabesque' && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3.5 sm:inset-5 border-2"
              style={{ borderColor: `${paper.accentColor}48` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-5 sm:inset-7 border border-dashed"
              style={{ borderColor: `${paper.accentColor}38` }}
            />
            {[
              'top-3.5 right-3.5',
              'top-3.5 left-3.5',
              'bottom-3.5 right-3.5',
              'bottom-3.5 left-3.5',
            ].map((pos, idx) => (
              <svg
                key={idx}
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={`pointer-events-none absolute ${pos} w-5 h-5 opacity-75`}
                style={{ color: paper.accentColor }}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <rect x="4" y="4" width="16" height="16" />
                <rect x="4" y="4" width="16" height="16" transform="rotate(45 12 12)" />
              </svg>
            ))}
          </>
        )}

        {/* F) Midnight Velvet Gold Foil Trim */}
        {paper.texture === 'midnight-velvet' && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 sm:inset-5 border"
              style={{ borderColor: `${paper.accentColor}52` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-5.5 sm:inset-6.5 border"
              style={{ borderColor: `${paper.accentColor}24` }}
            />
          </>
        )}

        {/* 4. LETTERHEAD CREST & DATE */}
        <header className="relative z-10 flex flex-col items-center text-center mb-7 space-y-2">
          <div className="flex items-center gap-3 opacity-85" style={{ color: paper.accentColor }}>
            <span className="w-8 h-px bg-current opacity-45" />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <path d="M12 3L14.5 9.5L21 12L14.5 14.5L12 21L9.5 14.5L3 12L9.5 9.5L12 3Z" />
            </svg>
            <span className="w-8 h-px bg-current opacity-45" />
          </div>

          {content.dateLabel && (
            <p className="text-xs tracking-wide opacity-70 font-medium">{content.dateLabel}</p>
          )}
        </header>

        {/* 5. HEADING & SALUTATION */}
        <div className="relative z-10 text-center mb-7 space-y-2.5">
          <h2
            className={`${headingFontClass} leading-relaxed`}
            style={{
              color: paper.textColor,
              fontSize: `${headingPx}px`,
              fontWeight: headingWeight,
              WebkitTextStroke: headingStroke,
              textShadow: inkShadow,
            }}
          >
            {content.heading}
          </h2>
          {content.salutation && (
            <p
              className={`${fontClass} italic`}
              style={{
                color: paper.accentColor,
                fontSize: `${Math.max(15, Math.round(bodyPx * 0.92))}px`,
                fontWeight: Math.min(700, bodyWeight + 100),
              }}
            >
              {content.salutation}
            </p>
          )}
        </div>

        {/* 6. OPTIONAL TUCKED PHOTO PRINT */}
        {content.photoUrl && (
          <figure className="relative z-10 my-7 mx-auto max-w-[250px] bg-white p-2.5 pb-4 rounded-[2px] shadow-[0_8px_24px_rgba(0,0,0,0.18)] border border-black/8 -rotate-1 hover:rotate-0 transition-transform">
            <img
              src={content.photoUrl}
              alt={content.photoCaption || ''}
              loading="lazy"
              decoding="async"
              className="w-full max-h-52 object-cover"
            />
            {content.photoCaption && (
              <figcaption className="text-center text-xs text-[#2C2520] font-letter-ruqaa mt-2.5">
                {content.photoCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* 7. LETTER BODY PARAGRAPHS */}
        <div
          className={`relative z-10 ${fontClass} ${alignClass} flex flex-col`}
          style={{
            fontSize: `${bodyPx}px`,
            lineHeight: `${ruleSpacing}px`,
            fontWeight: bodyWeight,
            fontStyle: paper.isItalic ? 'italic' : 'normal',
            wordSpacing: wordSpacingPx ? `${wordSpacingPx}px` : undefined,
            rowGap: `${paragraphGapPx}px`,
            WebkitTextStroke: bodyStroke,
            textShadow: inkShadow,
            backgroundImage:
              paper.texture === 'lined-paper'
                ? `repeating-linear-gradient(to bottom, transparent 0px, transparent ${
                    ruleSpacing - 1
                  }px, ${darkPaper ? 'rgba(255,255,255,0.14)' : 'rgba(71,85,105,0.24)'} ${
                    ruleSpacing - 1
                  }px, ${darkPaper ? 'rgba(255,255,255,0.14)' : 'rgba(71,85,105,0.24)'} ${ruleSpacing}px)`
                : undefined,
          }}
        >
          {content.body
            .split(/\n\s*\n/)
            .filter(Boolean)
            .map((para, idx) => (
              <p key={idx} className="whitespace-pre-line m-0">
                {para}
              </p>
            ))}
        </div>

        {/* 8. SIGNATURE & IDENTITY REVEAL */}
        <footer className="relative z-10 mt-10 pt-6 border-t border-current/15 flex flex-col items-center text-center space-y-2">
          {content.signatureTitle && (
            <p className={`${fontClass} text-sm opacity-75`}>{content.signatureTitle}</p>
          )}

          {privacy?.senderMode === 'anonymous' ? (
            <p
              className="font-letter-ruqaa text-xl font-bold inline-flex items-center gap-1.5 opacity-85"
              style={{ color: paper.accentColor }}
            >
              <UserX className="w-4 h-4" strokeWidth={1.7} /> مرسل سري
            </p>
          ) : privacy?.senderMode === 'conditional' && !identityRevealed ? (
            <div className="space-y-2.5 pt-1">
              <p className="font-letter-ruqaa text-2xl blur-sm select-none opacity-50">
                {content.signatureName || letter.senderName}
              </p>
              <button
                type="button"
                onClick={onRevealIdentity}
                className="px-5 py-2.5 rounded-full text-xs font-bold text-white shadow-md inline-flex items-center gap-1.5 cursor-pointer hover:scale-[1.02] transition-transform"
                style={{ backgroundColor: paper.accentColor }}
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.8} />
                {privacy.revealPromptLabel || 'معرفة من أرسلها'}
              </button>
            </div>
          ) : (
            <p
              className="font-letter-ruqaa text-2xl sm:text-3xl font-bold"
              style={{ color: paper.accentColor }}
            >
              {content.signatureName || letter.senderName}
            </p>
          )}
        </footer>

        {/* 9. P.S. MARGIN NOTE */}
        {content.psNote && (
          <div
            className="relative z-10 mt-7 pt-3 border-t border-dashed border-current/20 text-center text-xs sm:text-sm italic opacity-85"
            style={{ color: paper.textColor }}
          >
            ملاحظة: {content.psNote}
          </div>
        )}
      </article>
    </div>
  );
};
