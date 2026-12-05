export type LetterCategory =
  | 'love'
  | 'apology'
  | 'secret'
  | 'friendship'
  | 'family'
  | 'siblings'
  | 'congrats'
  | 'eid'
  | 'wedding'
  | 'birthday';

export type EnvelopeStyle =
  | 'velvet'
  | 'royal-gold'
  | 'linen-weave'
  | 'suede-stitched'
  | 'wax-cord'
  | 'vintage-kraft'
  | 'airmail'
  | 'pearl-silk'
  | 'classic'
  | 'minimal'
  | 'rose-gold'
  | 'midnight-blue'
  | 'olive-branch'
  | 'festive-red';

export type SealIconType =
  | 'heart'
  | 'crown'
  | 'star'
  | 'dove'
  | 'rose'
  | 'feather';

export type PaperTexture =
  | 'white-cotton-rag'
  | 'cream-plain'
  | 'antique-wrinkled'
  | 'vintage-parchment'
  | 'deckled-handmade'
  | 'burnt-scroll'
  | 'gold-bordered'
  | 'lined-paper'
  | 'french-grid'
  | 'airmail-paravion'
  | 'ottoman-arabesque'
  | 'botanical-pressed'
  | 'kraft-artisan'
  | 'midnight-velvet';

export type LetterFont =
  | 'amiri'
  | 'ruqaa'
  | 'scheherazade'
  | 'naskh'
  | 'kufi'
  | 'cairo'
  | 'readex'
  | 'tajawal';

export type FontWeightValue = 300 | 400 | 500 | 600 | 700 | 800;

export type SceneParticles =
  | 'petals'
  | 'gold-dust'
  | 'stars'
  | 'hearts'
  | 'embers'
  | 'none';

export type MelodyPreset =
  | 'none'
  | 'romantic-song'
  | 'warm-oud'
  | 'dreamy-piano'
  | 'joyful-breeze'
  | 'music-box';

export type SenderVisibilityMode = 'visible' | 'anonymous' | 'conditional';

export type LetterStatus =
  | 'sealed'
  | 'opened'
  | 'burned-unread'
  | 'burned-after-read'
  | 'expired-read-once';

export interface LetterReply {
  id: string;
  senderName: string;
  emoji: string;
  text: string;
  createdAt: string;
}

export interface PrivateLetter {
  id: string;
  slug: string;
  category: LetterCategory;
  senderName: string;
  recipientName: string;

  privacy: {
    senderMode: SenderVisibilityMode;
    senderClue: string;
    revealPromptLabel: string;
  };

  mechanics: {
    allowBurnBeforeRead: boolean;
    allowBurnAfterRead: boolean;
    readOnce: boolean;
    unlockAt?: string; // ISO datetime string for Time-Lock
  };

  envelope: {
    style: EnvelopeStyle;
    color: string;
    liningColor: string;
    sealColor: string;
    sealIcon: SealIconType;
    frontCalligraphy: string;
    frontSubtext: string;
    stampEmoji: string;
  };

  paper: {
    backgroundColor: string;
    texture: PaperTexture;
    textColor: string;
    accentColor: string;
    fontFamily: LetterFont;
    headingFontFamily?: LetterFont;
    fontSize: 'sm' | 'md' | 'lg';
    bodyFontSizePx?: number;
    headingFontSizePx?: number;
    fontWeight?: FontWeightValue;
    headingWeight?: FontWeightValue;
    lineHeightScale?: number;
    wordSpacingPx?: number;
    paragraphGapPx?: number;
    isItalic?: boolean;
    inkBleedEffect?: boolean;
    textAlign: 'center' | 'right' | 'justify';
  };

  scene: {
    bgTop: string;
    bgBottom: string;
    particles: SceneParticles;
  };

  content: {
    dateLabel: string;
    heading: string;
    salutation: string;
    body: string;
    psNote?: string;
    signatureTitle: string;
    signatureName: string;
    photoUrl?: string;
    photoCaption?: string;
  };

  audio: {
    enabled: boolean;
    voiceUrl?: string;
    voiceLabel: string;
    melodyPreset: MelodyPreset;
    musicUrl?: string;
    musicTitle?: string;
    musicArtist?: string;
    musicArtwork?: string;
    volume: number;
    autoPlayOnOpen: boolean;
  };

  lock: {
    enabled: boolean;
    passcode: string;
    hint: string;
  };

  status: LetterStatus;
  views: number;
  telemetry: {
    openedAt?: string;
    burnedAt?: string;
    readSeconds: number;
    audioPlays: number;
    identityRevealed: boolean;
  };
  replies: LetterReply[];
  createdAt: string;
  updatedAt: string;
}
