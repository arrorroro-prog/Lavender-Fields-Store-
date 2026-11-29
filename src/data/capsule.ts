export type ColorId =
  | 'midnight-navy'
  | 'pearl-silver'
  | 'pastel-lavender'
  | 'pomegranate-burgundy'
  | 'warm-cream'
  | 'warm-beige'
  | 'icy-sky-blue'
  | 'olive'
  | 'chocolate-brown'
  | 'dove-gray';

export type SizeLabel = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type CategoryFilter =
  | 'All'
  | 'Outerwear & Tailoring'
  | 'Trousers & Skirts'
  | 'Silk & Knitwear';

export interface ColorOption {
  id: ColorId;
  name: string;
  arabicName: string;
  hex: string;
  isLight: boolean;
}

export interface FabricSpecs {
  composition: string;
  weight: string;
  origin: string;
  construction: string;
  care: string;
}

export interface CapsulePiece {
  id: string;
  code: string;
  name: string;
  arabicName: string;
  price: number;
  category: Exclude<CategoryFilter, 'All'>;
  tagline: string;
  image?: string;
  imageAlt: string;
  atelierPlate?: 'belgravia' | 'solace';
  defaultColor: ColorId;
  availableColors: ColorId[];
  specs: FabricSpecs;
}

export interface CuratedLookItem {
  pieceId: string;
  colorId: ColorId;
}

export interface CuratedLook {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  items: CuratedLookItem[];
}

export const HERO_LOOKBOOK_IMAGE =
  '/src/assets/images/hero_lavender_capsule_1795958847646.jpg';

export const HOUSE_COLORS: ColorOption[] = [
  {
    id: 'midnight-navy',
    name: 'Midnight Navy',
    arabicName: 'أزرق كحلي داكن',
    hex: '#1B263B',
    isLight: false,
  },
  {
    id: 'pearl-silver',
    name: 'Pearl Silver',
    arabicName: 'فضي لؤلؤي',
    hex: '#C8CCD0',
    isLight: true,
  },
  {
    id: 'pastel-lavender',
    name: 'Pastel Lavender',
    arabicName: 'لافندر باستيل',
    hex: '#C8B6E2',
    isLight: true,
  },
  {
    id: 'pomegranate-burgundy',
    name: 'Pomegranate Burgundy',
    arabicName: 'عنابي رماني',
    hex: '#6D1D32',
    isLight: false,
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    arabicName: 'كريمي دافئ',
    hex: '#F2ECE1',
    isLight: true,
  },
  {
    id: 'warm-beige',
    name: 'Warm Beige',
    arabicName: 'بيج دافئ',
    hex: '#DFD2BE',
    isLight: true,
  },
  {
    id: 'icy-sky-blue',
    name: 'Icy Sky Blue',
    arabicName: 'أزرق سماوي ثلجي',
    hex: '#B6CBE0',
    isLight: true,
  },
  {
    id: 'olive',
    name: 'Olive',
    arabicName: 'زيتوني',
    hex: '#556046',
    isLight: false,
  },
  {
    id: 'chocolate-brown',
    name: 'Chocolate Brown',
    arabicName: 'بني شوكولاتة',
    hex: '#4A352A',
    isLight: false,
  },
  {
    id: 'dove-gray',
    name: 'Dove Gray',
    arabicName: 'رمادي حمامي',
    hex: '#9EA2A5',
    isLight: true,
  },
];

export const COLOR_MAP: Record<ColorId, ColorOption> = HOUSE_COLORS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<ColorId, ColorOption>
);

export const SIZES: SizeLabel[] = ['XS', 'S', 'M', 'L', 'XL'];

const PIECE_PALETTE_8: ColorId[] = [
  'midnight-navy',
  'pastel-lavender',
  'pomegranate-burgundy',
  'warm-cream',
  'olive',
  'chocolate-brown',
  'dove-gray',
  'icy-sky-blue',
];

export const CAPSULE_PIECES: CapsulePiece[] = [
  {
    id: 'kensington-wool-coat',
    code: 'LF-01',
    name: 'The Kensington Wool Coat',
    arabicName: 'معطف كينسينغتون الصوفي',
    price: 185,
    category: 'Outerwear & Tailoring',
    tagline:
      'Architectural double-faced overcoat with hand-finished notched lapels.',
    image: '/src/assets/images/kensington_wool_coat_1795958848194.jpg',
    imageAlt:
      'The Kensington Wool Coat in Midnight Navy tailored double-faced wool',
    defaultColor: 'midnight-navy',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Double-Faced Australian Merino Wool',
      weight: '540 gsm · Brushed double-weave',
      origin: 'Woven in Biella, Italy',
      construction:
        'Hand-felled blind seams, horn buttons, Bemberg cupro sleeve lining',
      care: 'Specialist dry clean · Store on wide cedar hanger',
    },
  },
  {
    id: 'provence-tailored-blazer',
    code: 'LF-02',
    name: 'The Provence Tailored Blazer',
    arabicName: 'بليزر بروفانس المفصّل',
    price: 135,
    category: 'Outerwear & Tailoring',
    tagline: 'Single-breasted waisted silhouette with softly roped shoulders.',
    image: '/src/assets/images/provence_tailored_blazer_1795958847965.jpg',
    imageAlt:
      'The Provence Tailored Blazer in Dove Gray virgin wool gabardine',
    defaultColor: 'dove-gray',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Super 120s Virgin Wool Gabardine',
      weight: '290 gsm · All-season twill',
      origin: 'Milled in Vicenza, Italy',
      construction:
        'Floating half-canvas chest, antique bronze-gold buttons, silk lining',
      care: 'Dry clean · Gentle steam between wears',
    },
  },
  {
    id: 'mayfair-wide-trousers',
    code: 'LF-03',
    name: 'The Mayfair Wide-Leg Trousers',
    arabicName: 'بنطلون مايفير واسع الساق',
    price: 95,
    category: 'Trousers & Skirts',
    tagline: 'High-rise full-length trouser with crisp double front pleats.',
    image: '/src/assets/images/mayfair_wide_trousers_1795958848543.jpg',
    imageAlt:
      'The Mayfair Wide-Leg Trousers in Chocolate Brown tailored wool-crepe',
    defaultColor: 'chocolate-brown',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '98% Virgin Wool Crepe, 2% Elastane',
      weight: '260 gsm · Fluid high-twist drape',
      origin: 'Woven in Como, Italy',
      construction:
        'Extended French bearer waistband, knee-length silk-blend twill lining',
      care: 'Dry clean or cool steam · Hang from hem clamps',
    },
  },
  {
    id: 'belgravia-bootcut-trousers',
    code: 'LF-04',
    name: 'The Belgravia Bootcut Trousers',
    arabicName: 'بنطلون بلغرافيا بقصة بوت كت',
    price: 95,
    category: 'Trousers & Skirts',
    tagline:
      'Elongated slim-thigh cut with a subtle architectural flare from the knee.',
    imageAlt:
      'The Belgravia Bootcut Trousers atelier tailoring pattern and swatch',
    atelierPlate: 'belgravia',
    defaultColor: 'warm-beige',
    availableColors: [
      'warm-beige',
      'midnight-navy',
      'chocolate-brown',
      'olive',
      'pomegranate-burgundy',
      'dove-gray',
      'warm-cream',
      'icy-sky-blue',
    ],
    specs: {
      composition: '96% Italian Cavalry Twill Wool, 4% Elastane',
      weight: '310 gsm · High-recovery diagonal rib',
      origin: 'Milled in Tuscany, Italy',
      construction:
        'Contoured mid-high rise, concealed hook-and-bar closure, blind hem',
      care: 'Dry clean recommended · Low press inside out',
    },
  },
  {
    id: 'elan-pleated-skirt',
    code: 'LF-05',
    name: 'The Élan Pleated Midi Skirt',
    arabicName: 'تنورة إيلان ميدي بكسرات',
    price: 90,
    category: 'Trousers & Skirts',
    tagline:
      'Sunburst knife pleats engineered to hold crisp motion from morning to dusk.',
    image: '/src/assets/images/elan_pleated_skirt_1795958849670.jpg',
    imageAlt:
      'The Élan Pleated Midi Skirt in Pastel Lavender fluid knife-pleated satin-silk',
    defaultColor: 'pastel-lavender',
    availableColors: [
      'pastel-lavender',
      'pearl-silver',
      'midnight-navy',
      'pomegranate-burgundy',
      'warm-cream',
      'olive',
      'chocolate-brown',
      'icy-sky-blue',
    ],
    specs: {
      composition: '75% Mulberry Silk Georgette, 25% Fine Merino',
      weight: '165 gsm · Permanent heat-set micro-pleat',
      origin: 'Pleated in Lyon, France',
      construction:
        'Grosgrain interior waist ribbon, invisible side zip, full crêpe lining',
      care: 'Cool dry clean · Store hanging unobstructed',
    },
  },
  {
    id: 'lumiere-silk-blouse',
    code: 'LF-06',
    name: 'The Lumière Silk-Satin Blouse',
    arabicName: 'بلوزة لوميير حرير ساتان',
    price: 85,
    category: 'Silk & Knitwear',
    tagline:
      'Liquid-drape shirt with French cuffs and concealed placket detailing.',
    image: '/src/assets/images/lumiere_silk_blouse_1795958849778.jpg',
    imageAlt:
      'The Lumière Silk-Satin Blouse in Warm Cream mulberry silk with mother-of-pearl buttons',
    defaultColor: 'warm-cream',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% 6A Grade Mulberry Silk Satin',
      weight: '19 momme · Double-faced matte/lustre finish',
      origin: 'Woven in Como, Italy',
      construction:
        'Single-needle French seams, Australian mother-of-pearl buttons',
      care: 'Cold hand wash with silk detergent or dry clean',
    },
  },
  {
    id: 'solace-merino-knitwear',
    code: 'LF-07',
    name: 'The Solace Merino Knitwear',
    arabicName: 'كنزة سولاس من صوف الميرينو',
    price: 75,
    category: 'Silk & Knitwear',
    tagline:
      'Featherlight fine-gauge crewneck crafted for effortless layering.',
    imageAlt:
      'The Solace Merino Knitwear atelier flat-sketch and superfine knit swatch',
    atelierPlate: 'solace',
    defaultColor: 'olive',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Extrafine Zegna Baruffa Merino Wool',
      weight: '17.5 micron · 12-gauge jersey stitch',
      origin: 'Spun in Piedmont, Italy',
      construction:
        'Fully-fashioned saddle shoulders, hand-linked ribbed collar and cuffs',
      care: 'Cool hand wash · Reshape and dry flat on towel',
    },
  },
];

export const CURATED_LOOKS: CuratedLook[] = [
  {
    id: 'look-1',
    number: 'Look 01',
    title: 'Midnight Navy & Pearl Silver',
    subtitle:
      'Structured double-faced tailoring layered over luminous ivory silk and fluid pearl-silver pleats.',
    image: '/src/assets/images/look_01_navy_silver_1795959638193.jpg',
    imageAlt:
      'Look 01: Midnight Navy Kensington Wool Coat with Warm Cream silk blouse and Pearl Silver pleated midi skirt',
    imagePosition: 'center 18%',
    items: [
      { pieceId: 'kensington-wool-coat', colorId: 'midnight-navy' },
      { pieceId: 'lumiere-silk-blouse', colorId: 'warm-cream' },
      { pieceId: 'elan-pleated-skirt', colorId: 'pearl-silver' },
    ],
  },
  {
    id: 'look-2',
    number: 'Look 02',
    title: 'Pomegranate Burgundy & Warm Beige Bootcut',
    subtitle:
      'Rich jewel-toned 19-momme mulberry silk paired with architectural warm beige cavalry twill trousers.',
    image: '/src/assets/images/look_02_burgundy_beige_1795959638806.jpg',
    imageAlt:
      'Look 02: Pomegranate Burgundy silk blouse tucked into Warm Beige Belgravia Bootcut Trousers',
    imagePosition: 'center 18%',
    items: [
      { pieceId: 'lumiere-silk-blouse', colorId: 'pomegranate-burgundy' },
      { pieceId: 'belgravia-bootcut-trousers', colorId: 'warm-beige' },
    ],
  },
  {
    id: 'look-3',
    number: 'Look 03',
    title: 'Icy Sky Blue Blazer with Navy & Cream',
    subtitle:
      'Crisp pastel tailoring balanced by warm cream silk and deep midnight navy wide-leg drape.',
    image: '/src/assets/images/look_03_skyblue_blazer_1795959638968.jpg',
    imageAlt:
      'Look 03: Icy Sky Blue Provence Tailored Blazer worn with Warm Cream silk blouse and Midnight Navy wide-leg trousers',
    imagePosition: 'left center',
    items: [
      { pieceId: 'provence-tailored-blazer', colorId: 'icy-sky-blue' },
      { pieceId: 'lumiere-silk-blouse', colorId: 'warm-cream' },
      { pieceId: 'mayfair-wide-trousers', colorId: 'midnight-navy' },
    ],
  },
  {
    id: 'look-4',
    number: 'Look 04',
    title: 'Olive Knit & Chocolate Brown',
    subtitle:
      'Earthy tonal harmony uniting featherlight extrafine merino knitwear with espresso wool-crepe tailoring.',
    image: '/src/assets/images/look_04_olive_chocolate_1795959639634.jpg',
    imageAlt:
      'Look 04: Olive Solace Merino Knitwear paired with Chocolate Brown Mayfair Wide-Leg Trousers',
    imagePosition: 'center 20%',
    items: [
      { pieceId: 'solace-merino-knitwear', colorId: 'olive' },
      { pieceId: 'mayfair-wide-trousers', colorId: 'chocolate-brown' },
    ],
  },
];

export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING_FEE = 12;

export function getBundleDiscountRate(totalQty: number): number {
  if (totalQty >= 4) return 0.2;
  if (totalQty === 3) return 0.15;
  if (totalQty === 2) return 0.1;
  return 0;
}
