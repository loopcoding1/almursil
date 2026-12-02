import { EnvelopeStyle, PaperTexture } from '../types/letter';

export interface PaperDesignSpec {
  id: PaperTexture;
  title: string;
  subtitle: string;
  badge: string;
  textureUrl: string;
  thumbUrl: string;
  /** 'tintable' = neutral light paper where custom backgroundColor tints fibers; 'photographic' = rich heritage photo shown with full tonal character */
  photoMode: 'tintable' | 'photographic' | 'dark-card';
  recommendedBg: string;
  recommendedText: string;
  recommendedAccent: string;
  edgeStyle?: 'crisp' | 'deckled' | 'burnt';
}

export interface EnvelopeDesignSpec {
  id: EnvelopeStyle;
  title: string;
  subtitle: string;
  recommendedColor: string;
  recommendedLining: string;
  recommendedSeal: string;
  previewSwatchStyle: string;
}

export const PAPER_DESIGNS: PaperDesignSpec[] = [
  {
    id: 'white-cotton-rag',
    title: 'قطن مائي خشن',
    subtitle: 'ملمس بارز لحبيبات القطن الطبيعي الثقيل',
    badge: 'خامة حقيقية',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FAF8F5',
    recommendedText: '#1E1B18',
    recommendedAccent: '#7C2D12',
    edgeStyle: 'crisp',
  },
  {
    id: 'cream-plain',
    title: 'عاجي مراسلات فاخر',
    subtitle: 'ورق كريمي ناعم الألياف دافئ الإضاءة',
    badge: 'خامة حقيقية',
    textureUrl: '/papers/warm-ivory-rag.webp',
    thumbUrl: '/papers/thumbs/warm-ivory-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#F6F1E7',
    recommendedText: '#291D18',
    recommendedAccent: '#8C4A27',
    edgeStyle: 'crisp',
  },
  {
    id: 'antique-wrinkled',
    title: 'مخطوطة تاريخية متغضّنة',
    subtitle: 'طيّات وتجاعيد أصلية مع أثر السنين على الحواف',
    badge: 'عتيق أصلي',
    textureUrl: '/papers/antique-wrinkled.webp',
    thumbUrl: '/papers/thumbs/antique-wrinkled.webp',
    photoMode: 'photographic',
    recommendedBg: '#DFD2BC',
    recommendedText: '#2A1A10',
    recommendedAccent: '#6E3419',
    edgeStyle: 'crisp',
  },
  {
    id: 'vintage-parchment',
    title: 'رقّ ذهبي معتّق الحواف',
    subtitle: 'ورق بردي قديم بتدرج عنبري دافئ عند الأطراف',
    badge: 'عتيق أصلي',
    textureUrl: '/papers/aged-burnt-parchment.webp',
    thumbUrl: '/papers/thumbs/aged-burnt-parchment.webp',
    photoMode: 'photographic',
    recommendedBg: '#DEC094',
    recommendedText: '#2B170A',
    recommendedAccent: '#78350F',
    edgeStyle: 'crisp',
  },
  {
    id: 'deckled-handmade',
    title: 'ورق يدوي مقطوع الحواف',
    subtitle: 'حواف غير منتظمة مقطوعة باليد على قطن طبيعي',
    badge: 'حواف يدوية',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#F8F4EC',
    recommendedText: '#231F20',
    recommendedAccent: '#88394E',
    edgeStyle: 'deckled',
  },
  {
    id: 'burnt-scroll',
    title: 'مخطوطة بحواف محروقة',
    subtitle: 'أطراف متفحمة بنار المدفأة فوق رقّ قديم',
    badge: 'حواف متفحمة',
    textureUrl: '/papers/aged-burnt-parchment.webp',
    thumbUrl: '/papers/thumbs/aged-burnt-parchment.webp',
    photoMode: 'photographic',
    recommendedBg: '#D8B788',
    recommendedText: '#261308',
    recommendedAccent: '#7C2D12',
    edgeStyle: 'burnt',
  },
  {
    id: 'gold-bordered',
    title: 'ملكي بإطار مذهّب',
    subtitle: 'إطار مزدوج رفيع وزخرفة كلاسيكية في الأركان',
    badge: 'رسمي فاخر',
    textureUrl: '/papers/warm-ivory-rag.webp',
    thumbUrl: '/papers/thumbs/warm-ivory-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FFFDF8',
    recommendedText: '#2B1628',
    recommendedAccent: '#9E2A47',
    edgeStyle: 'crisp',
  },
  {
    id: 'lined-paper',
    title: 'دفتر رسائل مسطّر',
    subtitle: 'سطور حبر متوازنة مع هامش جانبي كلاسيكي',
    badge: 'مسطّر',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FFFDF9',
    recommendedText: '#1E293B',
    recommendedAccent: '#255799',
    edgeStyle: 'crisp',
  },
  {
    id: 'french-grid',
    title: 'دفتر بشبكة هندسية',
    subtitle: 'مربعات دقيقة خفيفة بأسلوب المذكرات الفرنسية',
    badge: 'شبكة',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FAF9F6',
    recommendedText: '#1E293B',
    recommendedAccent: '#475569',
    edgeStyle: 'crisp',
  },
  {
    id: 'airmail-paravion',
    title: 'ورقة بريد جوي عتيق',
    subtitle: 'شريط جوي أحمر وأزرق يحيط بحواف الرسالة',
    badge: 'بريدي',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FDFBF7',
    recommendedText: '#172554',
    recommendedAccent: '#B91C1C',
    edgeStyle: 'crisp',
  },
  {
    id: 'ottoman-arabesque',
    title: 'زخرفة أرابيسك شرقية',
    subtitle: 'إطار هندسي شرقي دقيق بروح المخطوطات السلطانية',
    badge: 'زخرفي',
    textureUrl: '/papers/warm-ivory-rag.webp',
    thumbUrl: '/papers/thumbs/warm-ivory-rag.webp',
    photoMode: 'tintable',
    recommendedBg: '#FCF8EE',
    recommendedText: '#13382C',
    recommendedAccent: '#B45309',
    edgeStyle: 'crisp',
  },
  {
    id: 'botanical-pressed',
    title: 'أوراق نباتية مجففة',
    subtitle: 'ورق حرفي مطعّم بأغصان الزيتون والزهور الجافة',
    badge: 'طبيعي',
    textureUrl: '/papers/botanical-handmade.webp',
    thumbUrl: '/papers/thumbs/botanical-handmade.webp',
    photoMode: 'photographic',
    recommendedBg: '#F6F1E6',
    recommendedText: '#292524',
    recommendedAccent: '#3F6212',
    edgeStyle: 'deckled',
  },
  {
    id: 'kraft-artisan',
    title: 'ورق كرافت بالألياف',
    subtitle: 'ورق بني طبيعي دافئ بألياف الخشب العضوية',
    badge: 'كرافت',
    textureUrl: '/papers/vintage-kraft-paper.webp',
    thumbUrl: '/papers/thumbs/vintage-kraft-paper.webp',
    photoMode: 'photographic',
    recommendedBg: '#C8A984',
    recommendedText: '#24160D',
    recommendedAccent: '#5C2610',
    edgeStyle: 'crisp',
  },
  {
    id: 'midnight-velvet',
    title: 'بطاقة ليلية بماء الذهب',
    subtitle: 'ورق داكن مخملي الحبيبات مع حبر ذهبي أو عاجي',
    badge: 'ليلي فاخر',
    textureUrl: '/papers/white-cotton-rag.webp',
    thumbUrl: '/papers/thumbs/white-cotton-rag.webp',
    photoMode: 'dark-card',
    recommendedBg: '#141926',
    recommendedText: '#F8FAFC',
    recommendedAccent: '#E5C185',
    edgeStyle: 'crisp',
  },
];

export const ENVELOPE_DESIGNS: EnvelopeDesignSpec[] = [
  {
    id: 'velvet',
    title: 'مخمل ملكي ناعم',
    subtitle: 'قماش مخملي غني بالانعكاس الناعم وشرائط حريرية',
    recommendedColor: '#4E1629',
    recommendedLining: '#E5C185',
    recommendedSeal: '#9E243B',
    previewSwatchStyle: 'radial-gradient(circle at 30% 30%, #7c2845, #3a0d1d)',
  },
  {
    id: 'royal-gold',
    title: 'مخمل بحاشية الذهب',
    subtitle: 'تطريز معدني ذهبي بارز على حواف طيّات الظرف',
    recommendedColor: '#134E3A',
    recommendedLining: '#E5C185',
    recommendedSeal: '#B45309',
    previewSwatchStyle: 'linear-gradient(135deg, #1b634b 0%, #0d3829 75%, #e5c185 100%)',
  },
  {
    id: 'linen-weave',
    title: 'كتان منسوج بارز',
    subtitle: 'خيوط كتان متقاطعة بملمس قماشي طبيعي واضح',
    recommendedColor: '#D6C5B3',
    recommendedLining: '#8C583A',
    recommendedSeal: '#7F1D1D',
    previewSwatchStyle: 'repeating-linear-gradient(45deg, #d8c7b5 0px, #d8c7b5 3px, #cbb8a4 3px, #cbb8a4 6px)',
  },
  {
    id: 'suede-stitched',
    title: 'جلد سويدي مخيط',
    subtitle: 'جلد مطفي فاخر محاط بغرز خياطة دقيقة على الأطراف',
    recommendedColor: '#5C3A28',
    recommendedLining: '#E8CFA8',
    recommendedSeal: '#7C2D12',
    previewSwatchStyle: 'linear-gradient(145deg, #6e4732, #42281b)',
  },
  {
    id: 'wax-cord',
    title: 'موثّق بخيط مذهّب',
    subtitle: 'خيط متقاطع يلف الظرف بالكامل تحت الختم الشمعي',
    recommendedColor: '#2A162B',
    recommendedLining: '#E5B869',
    recommendedSeal: '#9E2A47',
    previewSwatchStyle: 'linear-gradient(135deg, #3c1f3e 44%, #e5c185 48%, #e5c185 52%, #231124 56%)',
  },
  {
    id: 'vintage-kraft',
    title: 'كرافت بريدي عتيق',
    subtitle: 'ورق كرافت أسمر بألياف طبيعية وختم بريد كلاسيكي',
    recommendedColor: '#B38B62',
    recommendedLining: '#4A321F',
    recommendedSeal: '#881337',
    previewSwatchStyle: 'linear-gradient(135deg, #c29b70, #967049)',
  },
  {
    id: 'airmail',
    title: 'بريد جوي كلاسيكي',
    subtitle: 'إطار البريد الجوي الأحمر والأزرق حول حواف الظرف',
    recommendedColor: '#F6F1E7',
    recommendedLining: '#1E3A8A',
    recommendedSeal: '#BE123C',
    previewSwatchStyle: 'repeating-linear-gradient(-45deg, #f6f1e7 0 6px, #be123c 6px 10px, #f6f1e7 10px 14px, #1d4ed8 14px 18px)',
  },
  {
    id: 'pearl-silk',
    title: 'حرير لؤلؤي لامع',
    subtitle: 'نسيج حريري صقيل يعكس الضوء بلمعة لؤلؤية ناعمة',
    recommendedColor: '#EAE2D7',
    recommendedLining: '#D4AF7A',
    recommendedSeal: '#9E243B',
    previewSwatchStyle: 'linear-gradient(135deg, #f8f4ee 0%, #dfd4c5 50%, #f5efe6 100%)',
  },
  {
    id: 'classic',
    title: 'قطن باروني ثقيل',
    subtitle: 'ورق قطني سميك مقوّى بطابع المراسلات الدبلوماسية',
    recommendedColor: '#27272A',
    recommendedLining: '#E5C185',
    recommendedSeal: '#9E243B',
    previewSwatchStyle: 'linear-gradient(145deg, #38383d, #18181b)',
  },
  {
    id: 'minimal',
    title: 'عصري بلسان مقوّس',
    subtitle: 'تصميم هادئ بغطاء علوي منحني وانسيابي',
    recommendedColor: '#334155',
    recommendedLining: '#E2E8F0',
    recommendedSeal: '#0F172A',
    previewSwatchStyle: 'linear-gradient(145deg, #475569, #1e293b)',
  },
];

export function getPaperSpec(id: PaperTexture): PaperDesignSpec {
  return PAPER_DESIGNS.find((p) => p.id === id) || PAPER_DESIGNS[0];
}

export function getEnvelopeSpec(id: EnvelopeStyle): EnvelopeDesignSpec {
  return ENVELOPE_DESIGNS.find((e) => e.id === id) || ENVELOPE_DESIGNS[0];
}
