import type { CategoryFilter } from './capsule';
import type { ErpLineId } from './erpSystem';

export const SKU_MODEL_NUMBERS = [
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
] as const;

export type SkuModelNumber = (typeof SKU_MODEL_NUMBERS)[number];

export const SKU_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export type SkuSizeCode = (typeof SKU_SIZES)[number];

export interface SkuStyleOption {
  code: string;
  ar: string;
  en: string;
  fabricOverride?: string;
}

export interface CapsuleLineSkuPreset {
  id:
    | 'denim'
    | 'coats-jackets'
    | 'denim-skirts'
    | 'blouses-shirts'
    | 'dresses'
    | 'fabric-pants'
    | 'pajamas'
    | 'formal-sets';
  tagLabel: string;
  ar: string;
  en: string;
  defaultFabric: string;
  fabricChoices: Array<{ code: string; ar: string; en: string }>;
  styleOptions: SkuStyleOption[];
  erpLineId: ErpLineId;
  storeCategory: Exclude<CategoryFilter, 'All'>;
  defaultFabricAr: string;
  defaultFabricEn: string;
}

export const CAPSULE_LINE_SKU_PRESETS: CapsuleLineSkuPreset[] = [
  {
    id: 'denim',
    tagLabel: 'Denim · DN',
    ar: 'جينز (DN)',
    en: 'Denim (DN)',
    defaultFabric: 'DN',
    fabricChoices: [{ code: 'DN', ar: 'دنيم قطني (DN)', en: 'Cotton Denim (DN)' }],
    styleOptions: [
      { code: 'WD', ar: 'وايد ليغ واسع (WD)', en: 'Wide-Leg (WD)' },
      { code: 'STR', ar: 'ستريت مستقيم (STR)', en: 'Straight-Leg (STR)' },
      { code: 'BGY', ar: 'باغي كاجوال (BGY)', en: 'Baggy Relaxed (BGY)' },
      { code: 'MOM', ar: 'موم فيت (MOM)', en: 'Mom Fit (MOM)' },
      { code: 'FLR', ar: 'فلير بوت كات (FLR)', en: 'Flare Cut (FLR)' },
      { code: 'SKN', ar: 'سكيني (SKN)', en: 'Skinny (SKN)' },
    ],
    erpLineId: 'jeans',
    storeCategory: 'Denim',
    defaultFabricAr: 'دنيم قطني إنديجو',
    defaultFabricEn: 'Indigo Cotton Denim',
  },
  {
    id: 'coats-jackets',
    tagLabel: 'Coats/Jackets · WL/JK',
    ar: 'معاطف وجاكيتات (WL/JK)',
    en: 'Coats & Jackets (WL/JK)',
    defaultFabric: 'WL',
    fabricChoices: [
      { code: 'WL', ar: 'جوخ وصوف شتوي (WL)', en: 'Winter Wool (WL)' },
      { code: 'JK', ar: 'جاكيت أتيليه (JK)', en: 'Atelier Jacket (JK)' },
    ],
    styleOptions: [
      { code: 'OVC', ar: 'معطف طويل 125 سم (OVC)', en: 'Long Overcoat (OVC)' },
      { code: 'CRP', ar: 'جاكيت قصير 85 سم (CRP)', en: 'Cropped Jacket (CRP)' },
      { code: 'BLZ', ar: 'بليزر رسمي (BLZ)', en: 'Structured Blazer (BLZ)' },
      { code: 'TRN', ar: 'ترينش كوت (TRN)', en: 'Trench Coat (TRN)' },
    ],
    erpLineId: 'coats',
    storeCategory: 'Coats & Jackets',
    defaultFabricAr: 'جوخ شتوي فاخر',
    defaultFabricEn: 'Grade-A Winter Broadcloth Wool',
  },
  {
    id: 'denim-skirts',
    tagLabel: 'Denim Skirts · DN-SKT',
    ar: 'تنانير جينز (DN-SKT)',
    en: 'Denim Skirts (DN-SKT)',
    defaultFabric: 'DN',
    fabricChoices: [{ code: 'DN', ar: 'دنيم متماسك (DN)', en: 'Structured Denim (DN)' }],
    styleOptions: [
      { code: 'SKT', ar: 'تنورة جينز كلاسيك (SKT)', en: 'Classic Denim Skirt (SKT)' },
      { code: 'MIDI', ar: 'تنورة جينز ميدي (MIDI)', en: 'Midi Denim Skirt (MIDI)' },
      { code: 'MXI', ar: 'تنورة جينز ماكسي (MXI)', en: 'Maxi Denim Skirt (MXI)' },
    ],
    erpLineId: 'jeans',
    storeCategory: 'Denim',
    defaultFabricAr: 'دنيم متماسك للسيريه',
    defaultFabricEn: 'Structured Selvedge Denim',
  },
  {
    id: 'blouses-shirts',
    tagLabel: 'Blouses/Shirts · TP/SH',
    ar: 'بلوزات وقمصان (TP/SH)',
    en: 'Blouses & Shirts (TP/SH)',
    defaultFabric: 'TP',
    fabricChoices: [
      { code: 'TP', ar: 'توب وبلوزات (TP)', en: 'Tops & Blouses (TP)' },
      { code: 'SH', ar: 'قمصان حرير/قطن (SH)', en: 'Atelier Shirts (SH)' },
    ],
    styleOptions: [
      { code: 'BLS', ar: 'بلوزة كلاسيكية (BLS)', en: 'Classic Blouse (BLS)' },
      { code: 'SHT', ar: 'قميص رسمي (SHT)', en: 'Tailored Shirt (SHT)' },
      { code: 'KNT', ar: 'كنزة صوف ناعمة (KNT)', en: 'Knit Sweater (KNT)' },
      { code: 'SAT', ar: 'ساتان مطبوع (SAT)', en: 'Printed Satin (SAT)' },
    ],
    erpLineId: 'tops',
    storeCategory: 'Shirts & Blouses',
    defaultFabricAr: 'ساتان وحرير ناعم',
    defaultFabricEn: 'Satin Silk-Touch Blend',
  },
  {
    id: 'dresses',
    tagLabel: 'Dresses · DRS/EVN',
    ar: 'فساتين يومية وسهرة (DRS/EVN)',
    en: 'Day & Evening Dresses (DRS/EVN)',
    defaultFabric: 'DRS',
    fabricChoices: [
      { code: 'DRS', ar: 'فستان يومي / شتوي (DRS)', en: 'Day Dress (DRS)' },
      { code: 'EVN', ar: 'فستان سهرة (EVN)', en: 'Evening Gown (EVN)' },
    ],
    styleOptions: [
      { code: 'DAY', ar: 'قصة يومية محتشمة (DAY)', en: 'Day Silhouette (DAY)' },
      { code: 'VEL', ar: 'مخمل سهرة (VEL)', en: 'Evening Velvet (VEL)' },
      { code: 'SWD', ar: 'شاموا سكوبا سويد (SWD)', en: 'Scuba Suede (SWD)' },
      { code: 'WRP', ar: 'فستان لف (WRP)', en: 'Wrap Dress (WRP)' },
    ],
    erpLineId: 'velvet',
    storeCategory: 'Dresses',
    defaultFabricAr: 'مخمل وشاموا سهرة',
    defaultFabricEn: 'Evening Velvet & Scuba Suede',
  },
  {
    id: 'fabric-pants',
    tagLabel: 'Fabric Pants · FB-PNT',
    ar: 'بناطيل قماش (FB-PNT)',
    en: 'Fabric Pants (FB-PNT)',
    defaultFabric: 'FB',
    fabricChoices: [
      { code: 'FB', ar: 'قماش جبردين/صوف (FB)', en: 'Tailored Fabric (FB)' },
    ],
    styleOptions: [
      { code: 'PNT', ar: 'بنطلون قماش كلاسيك (PNT)', en: 'Classic Fabric Pant (PNT)' },
      { code: 'WD', ar: 'بنطلون قماش واسع (WD)', en: 'Wide Fabric Trouser (WD)' },
      { code: 'PLT', ar: 'بنطلون بكسرات (PLT)', en: 'Pleated Trouser (PLT)' },
    ],
    erpLineId: 'wool',
    storeCategory: 'Fabric Trousers',
    defaultFabricAr: 'جبردين وصوف شتوي',
    defaultFabricEn: 'Heavy Winter Gabardine & Wool',
  },
  {
    id: 'pajamas',
    tagLabel: 'Pajamas · PJ',
    ar: 'بيجامات منزلية (PJ)',
    en: 'Pajamas & Loungewear (PJ)',
    defaultFabric: 'PJ',
    fabricChoices: [
      { code: 'PJ', ar: 'بيجاما ميلتون/فليس (PJ)', en: 'Lounge & Pajama (PJ)' },
    ],
    styleOptions: [
      { code: 'SET', ar: 'طقم بيجاما شتوي (SET)', en: 'Winter Pajama Set (SET)' },
      { code: 'SPR', ar: 'بيجاما سبور (SPR)', en: 'Sport Lounge Set (SPR)' },
      { code: 'VEL', ar: 'بيجاما مخمل (VEL)', en: 'Velvet Lounge Set (VEL)' },
    ],
    erpLineId: 'tops',
    storeCategory: 'Pajamas & Loungewear',
    defaultFabricAr: 'ميلتون وفليس قطني',
    defaultFabricEn: 'Brushed Cotton Milton Fleece',
  },
  {
    id: 'formal-sets',
    tagLabel: 'Formal Sets · SET',
    ar: 'أطقم رسمية (SET)',
    en: 'Formal 2-Piece Sets (SET)',
    defaultFabric: 'SET',
    fabricChoices: [
      { code: 'SET', ar: 'طقم رسمي متكامل (SET)', en: 'Formal Set (SET)' },
    ],
    styleOptions: [
      { code: 'FRM', ar: 'طقم بليزر وبنطال (FRM)', en: 'Formal Blazer Set (FRM)' },
      { code: 'VEL', ar: 'طقم مخمل سهرة (VEL)', en: 'Velvet 2-Piece Set (VEL)' },
      { code: 'SKT', ar: 'طقم جاكيت وتنورة (SKT)', en: 'Jacket & Skirt Set (SKT)' },
    ],
    erpLineId: 'velvet',
    storeCategory: "Women's Sets",
    defaultFabricAr: 'مخمل وجوخ فاخر للأطقم',
    defaultFabricEn: 'Silk-Finish Royal Velvet & Wool',
  },
];

export const SKU_COLOR_OPTIONS: Array<{ code: string; ar: string; en: string }> = [
  { code: 'NY', ar: 'كحلي داكن (NY)', en: 'Navy (NY)' },
  { code: 'BK', ar: 'أسود ملكي (BK)', en: 'Black (BK)' },
  { code: 'IB', ar: 'أزرق ثلجي (IB)', en: 'Ice Blue (IB)' },
  { code: 'MB', ar: 'أزرق متوسط (MB)', en: 'Medium Blue (MB)' },
  { code: 'DI', ar: 'إنديجو عميق (DI)', en: 'Deep Indigo (DI)' },
  { code: 'LV', ar: 'لافندر أتيليه (LV)', en: 'Atelier Lavender (LV)' },
  { code: 'CR', ar: 'كريمي دافئ (CR)', en: 'Warm Cream (CR)' },
  { code: 'BG', ar: 'بيج رملي (BG)', en: 'Sand Beige (BG)' },
  { code: 'BR', ar: 'بني شوكولا (BR)', en: 'Chocolate Brown (BR)' },
  { code: 'GR', ar: 'رمادي فحمي (GR)', en: 'Charcoal Gray (GR)' },
  { code: 'BGND', ar: 'عنابي (BGND)', en: 'Burgundy (BGND)' },
  { code: 'OL', ar: 'زيتي (OL)', en: 'Olive Green (OL)' },
  { code: 'PS', ar: 'فضي لؤلؤي (PS)', en: 'Pearl Silver (PS)' },
];

export interface StandardizedSkuParts {
  brand: 'LF';
  fabric: string;
  style: string;
  color: string;
  modelNumber: SkuModelNumber;
  size: SkuSizeCode;
}

const STANDARD_SKU_REGEX =
  /^LF-([A-Z0-9]{2,6})-([A-Z0-9]{2,6})-([A-Z0-9]{2,6})-(0[1-9]|10)-(XS|S|M|L|XL|XXL)$/;

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export function hasArabicCharacters(value: string | undefined | null): boolean {
  if (!value) return false;
  return ARABIC_CHAR_REGEX.test(value);
}

export const LEGACY_TO_STANDARD_SKU_MAP: Record<string, string> = {
  // Capsule Signature Pieces
  'LF-LUX-01': 'LF-WL-OVC-NY-01-M',
  'LF-01': 'LF-WL-CRP-GR-01-M',
  'LF-02': 'LF-WL-BLZ-GR-02-M',
  'LF-03': 'LF-FB-WD-BR-01-M',
  'LF-04': 'LF-FB-BTC-BG-02-M',
  'LF-05': 'LF-SKT-PLT-LV-01-M',
  'LF-06': 'LF-SH-SAT-CR-01-M',
  'LF-07': 'LF-TP-KNT-OL-01-M',

  // Coats & Jackets Catalog
  'COT-WL01': 'LF-WL-OVC-BG-02-M',
  'COT-TR01': 'LF-JK-TRN-BG-03-M',
  'COT-BZ01': 'LF-WL-BLZ-NY-04-M',
  'COT-PF01': 'LF-JK-PFR-CR-05-M',
  'COT-LT01': 'LF-JK-MTO-BK-06-M',
  'COT-TD01': 'LF-WL-TDY-BR-07-M',
  'COT-DN01': 'LF-JK-SHP-DI-08-M',
  'COT-QT01': 'LF-JK-QLT-OL-09-M',
  'COT-CP01': 'LF-WL-CAP-BGND-10-M',
  'COT-BM01': 'LF-JK-BMB-OL-10-M',

  // Tops & Blouses Catalog
  'LF-BLOUSE-LP': 'LF-TP-SAT-BG-01-M',
  'TOP-KN01': 'LF-TP-KNT-CR-02-M',
  'TOP-TN01': 'LF-TP-TRL-BR-03-M',
  'TOP-CD01': 'LF-TP-CRD-BG-04-M',
  'TOP-ST01': 'LF-TP-SAT-CR-05-M',
  'TOP-SH01': 'LF-SH-SHT-CR-06-M',
  'TOP-OV01': 'LF-TP-OVR-LV-07-M',
  'TOP-CS01': 'LF-TP-CSH-BG-08-M',
  'TOP-PF01': 'LF-SH-PUF-PS-09-M',
  'TOP-BD01': 'LF-TP-BDS-BK-10-M',
  'TOP-SW01': 'LF-TP-SWT-GR-10-M',

  // Denim Catalog (Trousers & Skirts)
  'LF-DNM-01': 'LF-DN-STR-DI-01-M',
  'LF-DNM-02': 'LF-DN-SKN-NY-02-M',
  'LF-DNM-03': 'LF-DN-WD-DI-03-M',
  'LF-DNM-04': 'LF-DN-MOM-MB-04-M',
  'LF-DNM-05': 'LF-DN-BYF-MB-05-M',
  'LF-DNM-06': 'LF-DN-BTC-DI-06-M',
  'LF-DNM-07': 'LF-DN-FLR-NY-07-M',
  'LF-DNM-08': 'LF-DN-BGY-IB-08-M',
  'LF-DNM-09': 'LF-DN-CRP-IB-09-M',
  'LF-DNM-10': 'LF-DN-HIW-DI-10-M',
  'LF-DNM-S01': 'LF-DN-MIDI-DI-01-M',
  'LF-DNM-S02': 'LF-DN-MXI-MB-02-M',
  'LF-DNM-S03': 'LF-DN-SKT-NY-03-M',

  // Fabric Trousers Catalog
  'FAB-WL01': 'LF-FB-STR-BG-01-M',
  'FAB-CR01': 'LF-FB-WD-BR-02-M',
  'FAB-FL01': 'LF-FB-RLX-BK-03-M',
  'FAB-GB01': 'LF-FB-PLT-GR-04-M',
  'FAB-VL01': 'LF-FB-PAL-BGND-05-M',
  'FAB-TW01': 'LF-FB-TWD-OL-06-M',
  'FAB-CSH01': 'LF-FB-CSH-CR-07-M',
  'FAB-BDN01': 'LF-FB-BDN-DI-08-M',
  'FAB-CRP01': 'LF-FB-CRP-BR-09-M',
  'FAB-FLN01': 'LF-FB-FLN-GR-10-M',

  // ERP Winter & Cycle Presets
  'LF-COAT-85': 'LF-WL-CRP-GR-01-M',
  'LF-COAT-125': 'LF-WL-OVC-NY-02-M',
  'LF-VELVET-SET': 'LF-SET-VEL-NY-01-M',
  'LF-SKIRT-PL': 'LF-SKT-PLT-LV-02-M',
  'LF-TROUSER-WD': 'LF-FB-WD-BR-03-M',
  'LF-DRESS-SD': 'LF-DRS-SWD-LV-01-M',
  'LF-PAJAMA-SP': 'LF-PJ-SPR-CR-01-M',
};

export const ID_TO_STANDARD_SKU_MAP: Record<string, string> = {
  'kensington-wool-coat': 'LF-WL-OVC-NY-01-M',
  'provence-tailored-blazer': 'LF-WL-BLZ-GR-02-M',
  'mayfair-wide-trousers': 'LF-FB-WD-BR-01-M',
  'belgravia-bootcut-trousers': 'LF-FB-BTC-BG-02-M',
  'elan-pleated-skirt': 'LF-SKT-PLT-LV-01-M',
  'lumiere-silk-blouse': 'LF-SH-SAT-CR-01-M',
  'solace-merino-knitwear': 'LF-TP-KNT-OL-01-M',
  'lf-short-jacket-85': 'LF-WL-CRP-GR-01-M',
  'lf-long-coat-125': 'LF-WL-OVC-NY-02-M',
  'lf-navy-velvet-set': 'LF-SET-VEL-NY-01-M',
  'lf-pleated-wide-skirt': 'LF-SKT-PLT-LV-02-M',
  'lf-leopard-blouse': 'LF-TP-SAT-BG-01-M',
  'lf-wide-trousers': 'LF-FB-WD-BR-03-M',
  'lf-winter-suede-dress': 'LF-DRS-SWD-LV-01-M',
  'lf-winter-sport-pajama': 'LF-PJ-SPR-CR-01-M',
};

export function normalizeSkuSegment(raw: string, fallback = 'XX'): string {
  const clean = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return (clean || fallback).slice(0, 6);
}

export function buildStandardizedSku(input: {
  fabric: string;
  style: string;
  color: string;
  modelNumber: string;
  size: string;
}): string {
  const fabric = normalizeSkuSegment(input.fabric, 'DN');
  const style = normalizeSkuSegment(input.style, 'WD');
  const color = normalizeSkuSegment(input.color, 'NY');
  const numNum = Number(String(input.modelNumber).replace(/\D/g, ''));
  const clampedNum = Number.isFinite(numNum)
    ? Math.min(10, Math.max(1, Math.round(numNum)))
    : 1;
  const modelNumber = String(clampedNum).padStart(2, '0');
  const upperSize = input.size.trim().toUpperCase();
  const size = (SKU_SIZES as readonly string[]).includes(upperSize)
    ? upperSize
    : 'M';

  return `LF-${fabric}-${style}-${color}-${modelNumber}-${size}`;
}

export function isValidStandardizedSku(sku: string | undefined | null): boolean {
  if (!sku) return false;
  return STANDARD_SKU_REGEX.test(sku.trim().toUpperCase());
}

export function parseStandardizedSku(
  sku: string | undefined | null
): StandardizedSkuParts | null {
  if (!sku) return null;
  const match = sku.trim().toUpperCase().match(STANDARD_SKU_REGEX);
  if (!match) return null;
  return {
    brand: 'LF',
    fabric: match[1],
    style: match[2],
    color: match[3],
    modelNumber: match[4] as SkuModelNumber,
    size: match[5] as SkuSizeCode,
  };
}

export function inferErpLineFromCategoryOrSku(
  categoryOrSku: string | undefined | null
): ErpLineId {
  const upper = (categoryOrSku ?? '').toUpperCase();
  if (
    upper.includes('COAT') ||
    upper.includes('JACKET') ||
    upper.includes('WL-') ||
    upper.includes('JK-') ||
    upper.includes('COT-')
  ) {
    return 'coats';
  }
  if (
    upper.includes('DENIM') ||
    upper.includes('DN-') ||
    upper.includes('DNM') ||
    upper.includes('JEANS')
  ) {
    return 'jeans';
  }
  if (
    upper.includes('SET') ||
    upper.includes('DRESS') ||
    upper.includes('DRS-') ||
    upper.includes('EVN-') ||
    upper.includes('VELVET')
  ) {
    return 'velvet';
  }
  if (
    upper.includes('TOP') ||
    upper.includes('SHIRT') ||
    upper.includes('BLOUSE') ||
    upper.includes('TP-') ||
    upper.includes('SH-') ||
    upper.includes('PJ-')
  ) {
    return 'tops';
  }
  return 'wool';
}

export function suggestStandardizedSkuFromLegacy(
  legacySku: string,
  lineId: ErpLineId,
  categoryEn = ''
): string {
  const cleanUpper = legacySku.trim().toUpperCase().replace(/\s+/g, '');
  if (isValidStandardizedSku(cleanUpper)) {
    return cleanUpper;
  }
  if (LEGACY_TO_STANDARD_SKU_MAP[cleanUpper]) {
    return LEGACY_TO_STANDARD_SKU_MAP[cleanUpper];
  }

  const upper = `${cleanUpper} ${categoryEn}`.toUpperCase();
  let presetId: CapsuleLineSkuPreset['id'] = 'denim';
  if (upper.includes('SKIRT') && (upper.includes('DNM') || upper.includes('DN')))
    presetId = 'denim-skirts';
  else if (lineId === 'jeans' || upper.includes('DNM')) presetId = 'denim';
  else if (lineId === 'coats' || upper.includes('COAT') || upper.includes('COT'))
    presetId = 'coats-jackets';
  else if (upper.includes('TROUSER') || upper.includes('PNT') || upper.includes('FAB'))
    presetId = 'fabric-pants';
  else if (upper.includes('PAJAMA') || upper.includes('PJ')) presetId = 'pajamas';
  else if (upper.includes('SET')) presetId = 'formal-sets';
  else if (upper.includes('DRESS') || lineId === 'velvet') presetId = 'dresses';
  else if (lineId === 'tops' || upper.includes('BLOUSE') || upper.includes('TOP'))
    presetId = 'blouses-shirts';
  else if (lineId === 'wool') presetId = 'fabric-pants';

  const preset =
    CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === presetId) ??
    CAPSULE_LINE_SKU_PRESETS[0];
  const digitsMatch = cleanUpper.match(/(\d{1,2})/);
  const numVal = digitsMatch
    ? Math.min(10, Math.max(1, Number(digitsMatch[1])))
    : 1;

  return buildStandardizedSku({
    fabric: preset.defaultFabric,
    style: preset.styleOptions[0].code,
    color: lineId === 'jeans' ? 'NY' : 'BK',
    modelNumber: String(numVal).padStart(2, '0'),
    size: 'M',
  });
}

export function standardizeLegacyOrCustomSku(
  rawSku: string | undefined | null,
  hints?: {
    id?: string;
    lineId?: ErpLineId;
    categoryEn?: string;
  }
): string {
  const trimmed = (rawSku ?? '').trim();
  const upper = trimmed.toUpperCase().replace(/\s+/g, '');
  if (isValidStandardizedSku(upper)) {
    return upper;
  }
  if (hints?.id && ID_TO_STANDARD_SKU_MAP[hints.id]) {
    return ID_TO_STANDARD_SKU_MAP[hints.id];
  }
  if (upper && LEGACY_TO_STANDARD_SKU_MAP[upper]) {
    return LEGACY_TO_STANDARD_SKU_MAP[upper];
  }
  const resolvedLine =
    hints?.lineId ?? inferErpLineFromCategoryOrSku(`${hints?.categoryEn ?? ''} ${upper}`);
  return suggestStandardizedSkuFromLegacy(upper, resolvedLine, hints?.categoryEn ?? '');
}

