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

export function suggestStandardizedSkuFromLegacy(
  legacySku: string,
  lineId: ErpLineId,
  categoryEn = ''
): string {
  const upper = `${legacySku} ${categoryEn}`.toUpperCase();
  let presetId: CapsuleLineSkuPreset['id'] = 'denim';
  if (upper.includes('SKIRT') && upper.includes('DNM')) presetId = 'denim-skirts';
  else if (lineId === 'jeans' || upper.includes('DNM')) presetId = 'denim';
  else if (lineId === 'coats' || upper.includes('COAT')) presetId = 'coats-jackets';
  else if (upper.includes('TROUSER') || upper.includes('PNT')) presetId = 'fabric-pants';
  else if (upper.includes('PAJAMA') || upper.includes('PJ')) presetId = 'pajamas';
  else if (upper.includes('SET')) presetId = 'formal-sets';
  else if (upper.includes('DRESS') || lineId === 'velvet') presetId = 'dresses';
  else if (lineId === 'tops' || upper.includes('BLOUSE')) presetId = 'blouses-shirts';
  else if (lineId === 'wool') presetId = 'fabric-pants';

  const preset =
    CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === presetId) ??
    CAPSULE_LINE_SKU_PRESETS[0];
  const digitsMatch = legacySku.match(/(\d{1,2})/);
  const numVal = digitsMatch ? Math.min(10, Math.max(1, Number(digitsMatch[1]))) : 1;

  return buildStandardizedSku({
    fabric: preset.defaultFabric,
    style: preset.styleOptions[0].code,
    color: lineId === 'jeans' ? 'NY' : 'BK',
    modelNumber: String(numVal).padStart(2, '0'),
    size: 'M',
  });
}
