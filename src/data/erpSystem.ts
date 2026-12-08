import { Language } from './capsule';

export type ErpCurrency = 'USD' | 'SYP_NEW' | 'SYP_OLD';

export type ErpLineId = 'jeans' | 'wool' | 'velvet' | 'tops' | 'coats';

export interface ErpLineSummary {
  lineId: ErpLineId;
  rolls: number;
  meters: number;
  producedUnits: number;
  directCostUsd: number;
  fixedOverheadUsd: number;
  soldUnits: number;
  realizedSalesUsd: number;
  uncollectedUsd: number;
  remainingStockValueUsd: number;
  targetWholesaleProfitUsd: number;
  targetRetailProfitUsd: number;
}

export interface ErpModelStockItem {
  sku: string;
  nameAr: string;
  nameEn: string;
  lineId: ErpLineId;
  categoryEn: string;
  fabricEn: string;
  fabricAr: string;
  sizeSummary: string;
  producedUnits: number;
  soldUnits: number;
  unitCostSyp: number;
  wholesalePriceSyp: number;
  retailPriceSyp: number;
  uncollectedUsd: number;
}

export interface ErpMonthCycle {
  id: string;
  monthKey: string;
  monthIndex: number; // 1..12
  year: number;
  isActiveCycle: boolean;
  exchangeRateSyp: number;
  wholesaleMarginPct: number;
  retailMarginPct: number;
  fixedOverheadTotalUsd: number;
  linesSummary: ErpLineSummary[];
  modelsInventory: ErpModelStockItem[];
}

export interface ErpConnectorConfig {
  id: string;
  githubUrl: string;
  lookerStudioUrl: string;
  lastExportFormat?: string;
}

export interface OverheadCategory {
  id: string;
  labelAr: string;
  labelEn: string;
  amountUsd: number;
  percentage: number;
  colorHex: string;
}

export interface TidyDataRow {
  Date: string;
  Month: string;
  SKU: string;
  Category: string;
  Fabric: string;
  Size: string;
  Production_Cost_USD: number;
  Retail_Price_USD: number;
  Units_Produced: number;
  Units_Sold: number;
  Remaining_Stock: number;
  Net_Profit_USD: number;
}

export const ERP_CYCLES_STORAGE_KEY = 'lf_erp_cycles_v1';
export const ERP_CONNECTORS_STORAGE_KEY = 'lf_erp_connectors_v1';

export const EXCHANGE_RATE_OLD_SYP = 15833;
export const EXCHANGE_RATE_NEW_SYP = 158.33;
export const LOW_STOCK_THRESHOLD = 3;

export const LATAKIA_OVERHEAD_BREAKDOWN: OverheadCategory[] = [
  {
    id: 'salaries',
    labelAr: 'رواتب الطاقم (5 أفراد)',
    labelEn: 'Staff Salaries (5)',
    amountUsd: 991.36,
    percentage: 67.6,
    colorHex: '#4A3945',
  },
  {
    id: 'rent',
    labelAr: 'إيجار مشغل اللاذقية',
    labelEn: 'Workshop Rent',
    amountUsd: 400.0,
    percentage: 27.3,
    colorHex: '#A6947A',
  },
  {
    id: 'maintenance',
    labelAr: 'صيانة ونثريات',
    labelEn: 'Maintenance & Misc',
    amountUsd: 40.0,
    percentage: 2.7,
    colorHex: '#7A6888',
  },
  {
    id: 'electricity',
    labelAr: 'كهرباء الماكينات والشودير',
    labelEn: 'Boiler & Electricity',
    amountUsd: 35.0,
    percentage: 2.4,
    colorHex: '#C8BCE0',
  },
];

export const ERP_LINE_META: Record<
  ErpLineId,
  { ar: string; en: string; color: string }
> = {
  jeans: { ar: 'خط الجينز', en: 'Denim Line', color: '#3E5573' },
  wool: { ar: 'خط الجوخ والأقمشة', en: 'Wool & Fabrics', color: '#7D6A56' },
  velvet: { ar: 'خط المخمل والسهرات', en: 'Velvet & Evening', color: '#6E4C66' },
  tops: { ar: 'خط البلوز والبيجامات', en: 'Blouses & Lounge', color: '#8F7AA3' },
  coats: { ar: 'خط المعاطف والجاكيتات', en: 'Coats & Jackets', color: '#2F2C2A' },
};

export const ERP_MONTH_LABELS: Array<{
  monthIndex: number;
  monthKey: string;
  ar: string;
  en: string;
  shortEn: string;
  isActiveDefault?: boolean;
}> = [
  { monthIndex: 1, monthKey: '2026-01', ar: 'كانون الثاني', en: 'January', shortEn: 'Jan' },
  { monthIndex: 2, monthKey: '2026-02', ar: 'شباط', en: 'February', shortEn: 'Feb' },
  { monthIndex: 3, monthKey: '2026-03', ar: 'آذار', en: 'March', shortEn: 'Mar' },
  { monthIndex: 4, monthKey: '2026-04', ar: 'نيسان', en: 'April', shortEn: 'Apr' },
  { monthIndex: 5, monthKey: '2026-05', ar: 'أيار', en: 'May', shortEn: 'May' },
  { monthIndex: 6, monthKey: '2026-06', ar: 'حزيران', en: 'June', shortEn: 'Jun' },
  { monthIndex: 7, monthKey: '2026-07', ar: 'تموز', en: 'July', shortEn: 'Jul' },
  { monthIndex: 8, monthKey: '2026-08', ar: 'آب', en: 'August', shortEn: 'Aug' },
  { monthIndex: 9, monthKey: '2026-09', ar: 'أيلول', en: 'September', shortEn: 'Sep' },
  { monthIndex: 10, monthKey: '2026-10', ar: 'تشرين الأول', en: 'October', shortEn: 'Oct' },
  {
    monthIndex: 11,
    monthKey: '2026-11',
    ar: 'تشرين الثاني',
    en: 'November',
    shortEn: 'Nov',
    isActiveDefault: true,
  },
  {
    monthIndex: 12,
    monthKey: '2026-12',
    ar: 'كانون الأول',
    en: 'December',
    shortEn: 'Dec',
    isActiveDefault: true,
  },
];

// Official November 2026 Latakia Workshop Seed (Winter 230 units + Denim 255 units)
const NOVEMBER_2026_MODELS: ErpModelStockItem[] = [
  {
    sku: 'LF-COAT-85',
    nameAr: 'جاكيت جوخ قصير (85 سم)',
    nameEn: 'Cropped Wool Jacket (85 cm)',
    lineId: 'coats',
    categoryEn: 'Coats & Jackets',
    fabricEn: 'Grade-A Winter Broadcloth Wool',
    fabricAr: 'جوخ شتوي فاخر',
    sizeSummary: 'S–XL (Series)',
    producedUnits: 24,
    soldUnits: 11,
    unitCostSyp: 371443,
    wholesalePriceSyp: 427159,
    retailPriceSyp: 482876,
    uncollectedUsd: 95,
  },
  {
    sku: 'LF-COAT-125',
    nameAr: 'كبوت جوخ طويل (125 سم)',
    nameEn: 'Long Wool Overcoat (125 cm)',
    lineId: 'coats',
    categoryEn: 'Coats & Jackets',
    fabricEn: 'Double-Weave Heavy Wool',
    fabricAr: 'جوخ شتوي ثقيل',
    sizeSummary: 'S–XL (Series)',
    producedUnits: 24,
    soldUnits: 12,
    unitCostSyp: 420943,
    wholesalePriceSyp: 484084,
    retailPriceSyp: 547226,
    uncollectedUsd: 120,
  },
  {
    sku: 'LF-VELVET-SET',
    nameAr: 'طقم مخمل كحلي (جاكيت وبنطال)',
    nameEn: 'Navy Velvet 2-Piece Set',
    lineId: 'velvet',
    categoryEn: "Women's Sets",
    fabricEn: 'Silk-Finish Royal Velvet',
    fabricAr: 'مخمل كحلي فاخر',
    sizeSummary: 'S–XL (Series)',
    producedUnits: 36,
    soldUnits: 15,
    unitCostSyp: 503443,
    wholesalePriceSyp: 578959,
    retailPriceSyp: 654476,
    uncollectedUsd: 145,
  },
  {
    sku: 'LF-SKIRT-PL',
    nameAr: 'تنورة مكسرة واسعة',
    nameEn: 'Wide Pleated Winter Skirt',
    lineId: 'wool',
    categoryEn: 'Skirts',
    fabricEn: 'Merino Pleat Wool Blend',
    fabricAr: 'صوف مكسّر شتوي',
    sizeSummary: 'S–XL (Series)',
    producedUnits: 24,
    soldUnits: 9,
    unitCostSyp: 400443,
    wholesalePriceSyp: 460509,
    retailPriceSyp: 520576,
    uncollectedUsd: 65,
  },
  {
    sku: 'LF-BLOUSE-LP',
    nameAr: 'بلوزة نسائية (جلد النمر)',
    nameEn: 'Leopard Silk-Touch Blouse',
    lineId: 'tops',
    categoryEn: 'Shirts & Blouses',
    fabricEn: 'Printed Satin-Touch Silk Blend',
    fabricAr: 'ساتان حريري مطبوع',
    sizeSummary: 'S–L (Series)',
    producedUnits: 12,
    soldUnits: 10, // Remaining 2 -> triggers Low Stock (< 3) alert
    unitCostSyp: 196943,
    wholesalePriceSyp: 226484,
    retailPriceSyp: 256026,
    uncollectedUsd: 30,
  },
  {
    sku: 'LF-TROUSER-WD',
    nameAr: 'بنطلون واسع (6$ للمتر)',
    nameEn: 'Wide-Leg Trousers ($6/m Fabric)',
    lineId: 'wool',
    categoryEn: 'Fabric Trousers',
    fabricEn: 'Heavy Winter Gabardine ($6/m)',
    fabricAr: 'جبردين شتوي سميك',
    sizeSummary: '28–36 (Series)',
    producedUnits: 38,
    soldUnits: 16,
    unitCostSyp: 349693,
    wholesalePriceSyp: 402147,
    retailPriceSyp: 454601,
    uncollectedUsd: 85,
  },
  {
    sku: 'LF-DRESS-SD',
    nameAr: 'فستان شتوي (شاموا سكوبا سويد)',
    nameEn: 'Scuba Suede Winter Dress',
    lineId: 'velvet',
    categoryEn: 'Dresses',
    fabricEn: 'Winter Scuba Suede Chamois',
    fabricAr: 'شاموا سكوبا سويد',
    sizeSummary: 'S–XL (Series)',
    producedUnits: 24,
    soldUnits: 10,
    unitCostSyp: 379943,
    wholesalePriceSyp: 436934,
    retailPriceSyp: 493926,
    uncollectedUsd: 60,
  },
  {
    sku: 'LF-PAJAMA-SP',
    nameAr: 'بيجاما شتوية سبور (ميلتون/فليس)',
    nameEn: 'Winter Sport Lounge Set (Milton Fleece)',
    lineId: 'tops',
    categoryEn: 'Pajamas & Loungewear',
    fabricEn: 'Brushed Cotton Milton Fleece',
    fabricAr: 'ميلتون وفليس شتوي',
    sizeSummary: 'M–XXL (Series)',
    producedUnits: 48,
    soldUnits: 22,
    unitCostSyp: 298943,
    wholesalePriceSyp: 343784,
    retailPriceSyp: 388626,
    uncollectedUsd: 110,
  },
  // Denim Line Merged Batch: 6 Rolls (360 m) = 255 Produced | $1,821.36 Direct Cost | 32 Sold ($380) | $1,610.25 Stock Value
  {
    sku: 'LF-DNM-01',
    nameAr: 'جينز مستقيم كلاسيك (خط الدنيم)',
    nameEn: 'Classic Straight-Leg Denim',
    lineId: 'jeans',
    categoryEn: 'Denim',
    fabricEn: '12.5 oz Indigo Cotton Denim',
    fabricAr: 'دنيم قطني إنديجو 12.5 أونصة',
    sizeSummary: '28–36 (Series)',
    producedUnits: 100,
    soldUnits: 10,
    unitCostSyp: 113095,
    wholesalePriceSyp: 130059,
    retailPriceSyp: 188017,
    uncollectedUsd: 40,
  },
  {
    sku: 'LF-DNM-03',
    nameAr: 'جينز وايد ليغ (خط الدنيم)',
    nameEn: 'Wide-Leg Atelier Denim',
    lineId: 'jeans',
    categoryEn: 'Denim',
    fabricEn: '12.5 oz Indigo Cotton Denim',
    fabricAr: 'دنيم قطني واسع الساق',
    sizeSummary: '28–36 (Series)',
    producedUnits: 95,
    soldUnits: 6,
    unitCostSyp: 113095,
    wholesalePriceSyp: 130059,
    retailPriceSyp: 188017,
    uncollectedUsd: 25,
  },
  {
    sku: 'LF-DNM-08',
    nameAr: 'جينز باغي كاجوال (خط الدنيم)',
    nameEn: 'Relaxed Baggy Winter Denim',
    lineId: 'jeans',
    categoryEn: 'Denim',
    fabricEn: 'Washed Brushed Winter Denim',
    fabricAr: 'دنيم شتوي مبطن مغسول',
    sizeSummary: '28–36 (Series)',
    producedUnits: 48,
    soldUnits: 6,
    unitCostSyp: 113095,
    wholesalePriceSyp: 130059,
    retailPriceSyp: 188017,
    uncollectedUsd: 0,
  },
  {
    sku: 'LF-DNM-S01',
    nameAr: 'تنورة جينز ميدي (خط الدنيم)',
    nameEn: 'Boutique Midi Denim Skirt',
    lineId: 'jeans',
    categoryEn: 'Denim',
    fabricEn: 'Structured Selvedge Denim',
    fabricAr: 'دنيم متماسك للسيريه',
    sizeSummary: '28–34 (Series)',
    producedUnits: 12,
    soldUnits: 10, // Remaining 2 -> triggers Low Stock (< 3) alert
    unitCostSyp: 113095,
    wholesalePriceSyp: 130059,
    retailPriceSyp: 188017,
    uncollectedUsd: 0,
  },
];

const NOVEMBER_2026_LINES: ErpLineSummary[] = [
  {
    lineId: 'jeans',
    rolls: 6,
    meters: 360,
    producedUnits: 255,
    directCostUsd: 1821.36,
    fixedOverheadUsd: 290.0,
    soldUnits: 32,
    realizedSalesUsd: 380.0,
    uncollectedUsd: 65.0,
    remainingStockValueUsd: 1610.25,
    targetWholesaleProfitUsd: 273.2,
    targetRetailProfitUsd: 546.4,
  },
  {
    lineId: 'wool',
    rolls: 4,
    meters: 215,
    producedUnits: 62,
    directCostUsd: 1148.55,
    fixedOverheadUsd: 310.0,
    soldUnits: 25,
    realizedSalesUsd: 755.3,
    uncollectedUsd: 150.0,
    remainingStockValueUsd: 685.2,
    targetWholesaleProfitUsd: 218.7,
    targetRetailProfitUsd: 437.5,
  },
  {
    lineId: 'velvet',
    rolls: 4,
    meters: 240,
    producedUnits: 60,
    directCostUsd: 1412.6,
    fixedOverheadUsd: 320.0,
    soldUnits: 25,
    realizedSalesUsd: 931.5,
    uncollectedUsd: 205.0,
    remainingStockValueUsd: 824.0,
    targetWholesaleProfitUsd: 258.5,
    targetRetailProfitUsd: 517.0,
  },
  {
    lineId: 'tops',
    rolls: 3,
    meters: 175,
    producedUnits: 60,
    directCostUsd: 824.8,
    fixedOverheadUsd: 266.36,
    soldUnits: 32,
    realizedSalesUsd: 702.0,
    uncollectedUsd: 140.0,
    remainingStockValueUsd: 385.1,
    targetWholesaleProfitUsd: 158.3,
    targetRetailProfitUsd: 316.6,
  },
  {
    lineId: 'coats',
    rolls: 4,
    meters: 225,
    producedUnits: 48,
    directCostUsd: 922.26,
    fixedOverheadUsd: 280.0,
    soldUnits: 23,
    realizedSalesUsd: 749.9,
    uncollectedUsd: 215.0,
    remainingStockValueUsd: 480.4,
    targetWholesaleProfitUsd: 180.3,
    targetRetailProfitUsd: 360.7,
  },
];

function createDecember2026Cycle(): ErpMonthCycle {
  const decModels: ErpModelStockItem[] = NOVEMBER_2026_MODELS.map((m) => ({
    ...m,
    producedUnits: Math.max(12, Math.round(m.producedUnits * 0.9)),
    soldUnits: Math.max(4, Math.round(m.soldUnits * 0.65)),
    uncollectedUsd: Math.round(m.uncollectedUsd * 0.6),
  }));
  const decLines: ErpLineSummary[] = NOVEMBER_2026_LINES.map((l) => ({
    ...l,
    rolls: Math.max(2, Math.round(l.rolls * 0.9)),
    meters: Math.round(l.meters * 0.9),
    producedUnits: Math.round(l.producedUnits * 0.9),
    directCostUsd: Math.round(l.directCostUsd * 0.9 * 100) / 100,
    soldUnits: Math.round(l.soldUnits * 0.7),
    realizedSalesUsd: Math.round(l.realizedSalesUsd * 0.72 * 100) / 100,
    uncollectedUsd: Math.round(l.uncollectedUsd * 0.5 * 100) / 100,
    remainingStockValueUsd: Math.round(l.remainingStockValueUsd * 1.05 * 100) / 100,
    targetWholesaleProfitUsd: Math.round(l.targetWholesaleProfitUsd * 0.9 * 100) / 100,
    targetRetailProfitUsd: Math.round(l.targetRetailProfitUsd * 0.9 * 100) / 100,
  }));

  return {
    id: 'cycle-2026-12',
    monthKey: '2026-12',
    monthIndex: 12,
    year: 2026,
    isActiveCycle: true,
    exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: 15,
    retailMarginPct: 30,
    fixedOverheadTotalUsd: 1466.36,
    linesSummary: decLines,
    modelsInventory: decModels,
  };
}

function createHistoricalBaselineCycle(
  monthIndex: number,
  monthKey: string
): ErpMonthCycle {
  // Realistic seasonal trajectory building up to Nov-Dec winter launch
  const seasonalCurve: Record<number, number> = {
    1: 0.35,
    2: 0.38,
    3: 0.45,
    4: 0.48,
    5: 0.52,
    6: 0.46,
    7: 0.42,
    8: 0.5,
    9: 0.64,
    10: 0.82,
  };
  const scale = seasonalCurve[monthIndex] ?? 0.5;
  const overheadPerLine = Math.round((1466.36 / 5) * 100) / 100;

  return {
    id: `cycle-${monthKey}`,
    monthKey,
    monthIndex,
    year: 2026,
    isActiveCycle: false,
    exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: 15,
    retailMarginPct: 30,
    fixedOverheadTotalUsd: 1466.36,
    linesSummary: NOVEMBER_2026_LINES.map((l) => {
      const rolls = Math.max(1, Math.round(l.rolls * scale));
      const meters = Math.round(rolls * 55);
      const producedUnits = Math.max(8, Math.round(l.producedUnits * scale));
      const directCostUsd = Math.round(l.directCostUsd * scale * 100) / 100;
      const soldUnits = Math.max(5, Math.round(producedUnits * 0.86));
      const realizedSalesUsd =
        Math.round(directCostUsd * 1.24 * 100) / 100;
      return {
        lineId: l.lineId,
        rolls,
        meters,
        producedUnits,
        directCostUsd,
        fixedOverheadUsd: overheadPerLine,
        soldUnits,
        realizedSalesUsd,
        uncollectedUsd: Math.round(realizedSalesUsd * 0.08 * 100) / 100,
        remainingStockValueUsd: Math.round(directCostUsd * 0.14 * 100) / 100,
        targetWholesaleProfitUsd:
          Math.round(directCostUsd * 0.15 * 100) / 100,
        targetRetailProfitUsd:
          Math.round(directCostUsd * 0.3 * 100) / 100,
      };
    }),
    modelsInventory: NOVEMBER_2026_MODELS.slice(0, 5).map((m) => {
      const producedUnits = Math.max(6, Math.round(m.producedUnits * scale));
      const soldUnits = Math.max(4, Math.min(producedUnits, producedUnits - 3));
      return {
        ...m,
        producedUnits,
        soldUnits,
        uncollectedUsd: 25,
      };
    }),
  };
}

export function createInitialErpCycles(): ErpMonthCycle[] {
  return ERP_MONTH_LABELS.map((meta) => {
    if (meta.monthIndex === 11) {
      return {
        id: 'cycle-2026-11',
        monthKey: '2026-11',
        monthIndex: 11,
        year: 2026,
        isActiveCycle: true,
        exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
        wholesaleMarginPct: 15,
        retailMarginPct: 30,
        fixedOverheadTotalUsd: 1466.36,
        linesSummary: NOVEMBER_2026_LINES,
        modelsInventory: NOVEMBER_2026_MODELS,
      };
    }
    if (meta.monthIndex === 12) {
      return createDecember2026Cycle();
    }
    return createHistoricalBaselineCycle(meta.monthIndex, meta.monthKey);
  });
}

export const DEFAULT_CONNECTORS_CONFIG: ErpConnectorConfig = {
  id: 'default',
  githubUrl: 'https://github.com/lavender-fields-atelier/lavender-boutique',
  lookerStudioUrl: '',
  lastExportFormat: 'CSV',
};

export function formatCurrencyAmount(
  usdAmount: number,
  currency: ErpCurrency,
  lang: Language,
  exchangeRateOld = EXCHANGE_RATE_OLD_SYP
): string {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  if (currency === 'USD') {
    return `$${safeUsd.toLocaleString('en-US', {
      minimumFractionDigits: Math.abs(safeUsd) >= 1000 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (currency === 'SYP_NEW') {
    const newSyp = Math.round(safeUsd * (exchangeRateOld / 100));
    const suffix = lang === 'ar' ? ' ل.ج' : ' SYP-N';
    return `${newSyp.toLocaleString('en-US')}${suffix}`;
  }
  const oldSyp = Math.round(safeUsd * exchangeRateOld);
  const suffix = lang === 'ar' ? ' ل.س' : ' SYP';
  return `${oldSyp.toLocaleString('en-US')}${suffix}`;
}

export function sypToUsd(
  sypAmount: number,
  exchangeRateOld = EXCHANGE_RATE_OLD_SYP
): number {
  if (!Number.isFinite(sypAmount) || exchangeRateOld <= 0) return 0;
  return sypAmount / exchangeRateOld;
}

export function buildTidyDataRows(cycles: ErpMonthCycle[]): TidyDataRow[] {
  const rows: TidyDataRow[] = [];

  for (const cycle of cycles) {
    const monthMeta = ERP_MONTH_LABELS.find(
      (m) => m.monthIndex === cycle.monthIndex
    );
    const monthLabel = monthMeta ? `${monthMeta.en} ${cycle.year}` : cycle.monthKey;
    const isoDate = `${cycle.monthKey}-01`;

    for (const model of cycle.modelsInventory) {
      const unitCostUsd =
        Math.round(sypToUsd(model.unitCostSyp, cycle.exchangeRateSyp) * 100) /
        100;
      const retailUsd =
        Math.round(sypToUsd(model.retailPriceSyp, cycle.exchangeRateSyp) * 100) /
        100;
      const remaining = Math.max(0, model.producedUnits - model.soldUnits);
      const netProfitUsd =
        Math.round((retailUsd - unitCostUsd) * model.soldUnits * 100) / 100;

      rows.push({
        Date: isoDate,
        Month: monthLabel,
        SKU: model.sku,
        Category: model.categoryEn,
        Fabric: model.fabricEn,
        Size: model.sizeSummary,
        Production_Cost_USD: unitCostUsd,
        Retail_Price_USD: retailUsd,
        Units_Produced: model.producedUnits,
        Units_Sold: model.soldUnits,
        Remaining_Stock: remaining,
        Net_Profit_USD: netProfitUsd,
      });
    }
  }

  return rows;
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function tidyRowsToCsv(rows: TidyDataRow[]): string {
  const headers: Array<keyof TidyDataRow> = [
    'Date',
    'Month',
    'SKU',
    'Category',
    'Fabric',
    'Size',
    'Production_Cost_USD',
    'Retail_Price_USD',
    'Units_Produced',
    'Units_Sold',
    'Remaining_Stock',
    'Net_Profit_USD',
  ];

  const lines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCsvCell(r[h])).join(',')),
  ];
  return '\uFEFF' + lines.join('\n');
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCsvToMonthUpdates(
  csvText: string,
  baseCycle: ErpMonthCycle
): ErpMonthCycle {
  const clean = csvText.replace(/^\uFEFF/, '');
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return baseCycle;

  const splitRow = (rowStr: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < rowStr.length; i += 1) {
      const ch = rowStr[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const findCol = (names: string[]) =>
    headers.findIndex((h) => names.some((n) => h.includes(n)));

  const skuIdx = findCol(['sku', 'code', 'كود', 'الرمز']);
  const prodIdx = findCol(['units_produced', 'produced', 'منتج', 'الكمية']);
  const soldIdx = findCol(['units_sold', 'sold', 'مباع']);
  const costIdx = findCol(['cost', 'التكلفة']);
  const retailIdx = findCol(['retail', 'price', 'المفرق', 'السعر']);
  const nameIdx = findCol(['name', 'model', 'category', 'الموديل', 'الاسم']);

  if (skuIdx < 0) return baseCycle;

  const updatedModels = [...baseCycle.modelsInventory];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitRow(lines[i]);
    const rawSku = (cols[skuIdx] ?? '').trim().toUpperCase();
    if (!rawSku) continue;

    const produced =
      prodIdx >= 0 ? Math.max(0, Number(cols[prodIdx]) || 0) : undefined;
    const sold = soldIdx >= 0 ? Math.max(0, Number(cols[soldIdx]) || 0) : undefined;
    const costUsd = costIdx >= 0 ? Number(cols[costIdx]) || 0 : 0;
    const retailUsd = retailIdx >= 0 ? Number(cols[retailIdx]) || 0 : 0;

    const existingIdx = updatedModels.findIndex(
      (m) => m.sku.toUpperCase() === rawSku
    );
    if (existingIdx >= 0) {
      const cur = updatedModels[existingIdx];
      updatedModels[existingIdx] = {
        ...cur,
        producedUnits: produced !== undefined ? produced : cur.producedUnits,
        soldUnits: sold !== undefined ? sold : cur.soldUnits,
        unitCostSyp:
          costUsd > 0
            ? Math.round(costUsd * baseCycle.exchangeRateSyp)
            : cur.unitCostSyp,
        retailPriceSyp:
          retailUsd > 0
            ? Math.round(retailUsd * baseCycle.exchangeRateSyp)
            : cur.retailPriceSyp,
      };
    } else {
      const label = (nameIdx >= 0 ? cols[nameIdx] : rawSku) || rawSku;
      const unitCostSyp = Math.round(
        (costUsd > 0 ? costUsd : 18) * baseCycle.exchangeRateSyp
      );
      const retailPriceSyp = Math.round(
        (retailUsd > 0 ? retailUsd : 24) * baseCycle.exchangeRateSyp
      );
      updatedModels.push({
        sku: rawSku,
        nameAr: label,
        nameEn: label,
        lineId: 'wool',
        categoryEn: 'Atelier Production',
        fabricEn: 'Winter Atelier Blend',
        fabricAr: 'قماش أتيليه شتوي',
        sizeSummary: 'S–XL (Series)',
        producedUnits: produced ?? 20,
        soldUnits: sold ?? 0,
        unitCostSyp,
        wholesalePriceSyp: Math.round(unitCostSyp * 1.15),
        retailPriceSyp,
        uncollectedUsd: 0,
      });
    }
  }

  return {
    ...baseCycle,
    modelsInventory: updatedModels,
  };
}
