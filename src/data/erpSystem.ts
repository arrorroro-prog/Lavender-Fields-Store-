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

export interface SalesModelSlice {
  sku: string;
  nameAr: string;
  nameEn: string;
  soldUnits: number;
  totalSalesUsd: number;
  netProfitUsd: number;
  colorHex: string;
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
  saleDate?: string;
  unitPriceUsd?: number;
  unitCostUsd?: number;
  soldAmountUsd?: number;
  netProfitUsd?: number;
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
  employeeCount?: number;
  overheadBreakdown?: OverheadCategory[];
  monthlySummarySourceMonth?: string;
  monthlySummarySalesUsd?: number;
  monthlySummaryProfitUsd?: number;
  monthlySummaryVisitors?: number;
  monthlySummaryOrders?: number;
  monthlySummaryRepeatCustomers?: number;
  monthlySyncedSoldUnits?: number;
  salesByModelBreakdown?: SalesModelSlice[];
  syncedSourceLabel?: string;
  lastSyncedAt?: string;
  linesSummary: ErpLineSummary[];
  modelsInventory: ErpModelStockItem[];
}

export interface ErpConnectorConfig {
  id: string;
  githubUrl: string;
  lookerStudioUrl: string;
  liveSheetUrl?: string;
  lastSyncedAt?: string;
  syncedEmployeeCount?: number;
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
  liveSheetUrl: '',
  syncedEmployeeCount: 5,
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
    const isWhole = Math.abs(safeUsd - Math.round(safeUsd)) < 0.005;
    return `$${safeUsd.toLocaleString('en-US', {
      minimumFractionDigits: isWhole ? 0 : 2,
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

const ARABIC_NUMERALS = '٠١٢٣٤٥٦٧٨٩';

function normalizeErpDigits(raw: string): string {
  return raw.replace(/[٠-٩]/g, (ch) => {
    const idx = ARABIC_NUMERALS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function parseErpNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = normalizeErpDigits(raw).replace(/,/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '—') return null;
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) ? num : null;
}

const MONTH_TOKEN_MAP: Array<{ monthIndex: number; tokens: string[] }> = [
  { monthIndex: 1, tokens: ['كانون الثاني', 'يناير', 'january', 'jan', '2026-01', '-01'] },
  { monthIndex: 2, tokens: ['شباط', 'فبراير', 'february', 'feb', '2026-02', '-02'] },
  { monthIndex: 3, tokens: ['آذار', 'اذار', 'مارس', 'march', 'mar', '2026-03', '-03'] },
  { monthIndex: 4, tokens: ['نيسان', 'أبريل', 'ابريل', 'april', 'apr', '2026-04', '-04'] },
  { monthIndex: 5, tokens: ['أيار', 'ايار', 'مايو', 'may', '2026-05', '-05'] },
  { monthIndex: 6, tokens: ['حزيران', 'يونيو', 'june', 'jun', '2026-06', '-06'] },
  { monthIndex: 7, tokens: ['تموز', 'يوليو', 'july', 'jul', '2026-07', '-07'] },
  { monthIndex: 8, tokens: ['آب', 'اب', 'أغسطس', 'اغسطس', 'august', 'aug', '2026-08', '-08'] },
  { monthIndex: 9, tokens: ['أيلول', 'ايلول', 'سبتمبر', 'september', 'sep', '2026-09', '-09'] },
  { monthIndex: 10, tokens: ['تشرين الأول', 'تشرين الاول', 'أكتوبر', 'اكتوبر', 'october', 'oct', '2026-10', '-10'] },
  { monthIndex: 11, tokens: ['تشرين الثاني', 'نوفمبر', 'november', 'nov', '2026-11', '-11'] },
  { monthIndex: 12, tokens: ['كانون الأول', 'كانون الاول', 'ديسمبر', 'december', 'dec', '2026-12', '-12'] },
];

function matchMonthIndex(rawMonth: string | undefined): number | null {
  if (!rawMonth) return null;
  const cleaned = normalizeErpDigits(rawMonth).trim().toLowerCase();
  if (!cleaned) return null;

  // Match YYYY-MM or YYYY/MM or YYYY-MM-DD first so day digits never confuse month extraction
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/);
  if (isoMatch) {
    const m = Number(isoMatch[2]);
    if (m >= 1 && m <= 12) return m;
  }

  // Match DD/MM/YYYY or D-M-YYYY (Syria/Arab standard date ordering)
  const dmyMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    if (second >= 1 && second <= 12) return second;
    if (first >= 1 && first <= 12) return first;
  }

  for (const entry of MONTH_TOKEN_MAP) {
    if (entry.tokens.some((tok) => cleaned.includes(tok))) {
      return entry.monthIndex;
    }
  }

  const numMatch = cleaned.match(/^\d{1,2}$/);
  if (numMatch) {
    const val = Number(numMatch[0]);
    if (val >= 1 && val <= 12) return val;
  }
  return null;
}

function parseCurrencyUsd(rawCell: string | undefined, exRate: number): number | null {
  const num = parseErpNumber(rawCell);
  if (num === null) return null;
  const raw = (rawCell ?? '').toLowerCase();
  const hasUsdMarker = raw.includes('$') || raw.includes('usd') || raw.includes('دولار');
  const hasSypMarker =
    raw.includes('ل.س') || raw.includes('ل.ج') || raw.includes('syp') || raw.includes('ليرة');

  if (hasUsdMarker) {
    return Math.round(num * 100) / 100;
  }
  if (hasSypMarker && exRate > 0) {
    return Math.round((num / exRate) * 100) / 100;
  }
  if (Math.abs(num) >= 25000 && exRate > 0) {
    return Math.round((num / exRate) * 100) / 100;
  }
  return Math.round(num * 100) / 100;
}

function detectLineIdFromHint(hint: string): ErpLineId {
  const v = hint.toLowerCase();
  if (v.includes('جينز') || v.includes('denim') || v.includes('dnm')) return 'jeans';
  if (v.includes('مخمل') || v.includes('velvet') || v.includes('فستان') || v.includes('dress')) return 'velvet';
  if (v.includes('بلوز') || v.includes('قميص') || v.includes('بيجاما') || v.includes('blouse') || v.includes('top')) return 'tops';
  if (v.includes('معطف') || v.includes('جاكيت') || v.includes('كبوت') || v.includes('coat') || v.includes('cot')) return 'coats';
  return 'wool';
}

function recomputeLinesFromModels(
  baseLines: ErpLineSummary[],
  models: ErpModelStockItem[],
  exchangeRate: number
): ErpLineSummary[] {
  return baseLines.map((line) => {
    const lineModels = models.filter((m) => m.lineId === line.lineId);
    if (lineModels.length === 0) return line;
    const producedUnits = lineModels.reduce((s, m) => s + m.producedUnits, 0);
    const soldUnits = lineModels.reduce((s, m) => s + m.soldUnits, 0);
    const uncollectedUsd = lineModels.reduce((s, m) => s + m.uncollectedUsd, 0);
    const directCostUsd = lineModels.reduce(
      (s, m) => s + sypToUsd(m.unitCostSyp, exchangeRate) * m.producedUnits,
      0
    );
    const realizedSalesUsd = lineModels.reduce(
      (s, m) =>
        s +
        (m.soldAmountUsd !== undefined
          ? m.soldAmountUsd
          : sypToUsd(m.retailPriceSyp, exchangeRate) * m.soldUnits),
      0
    );
    const remainingStockValueUsd = lineModels.reduce(
      (s, m) =>
        s +
        sypToUsd(m.unitCostSyp, exchangeRate) *
          Math.max(0, m.producedUnits - m.soldUnits),
      0
    );
    const targetWholesaleProfitUsd = lineModels.reduce(
      (s, m) =>
        s +
        Math.max(
          0,
          sypToUsd(m.wholesalePriceSyp - m.unitCostSyp, exchangeRate)
        ) *
          m.producedUnits,
      0
    );
    const targetRetailProfitUsd = lineModels.reduce(
      (s, m) =>
        s +
        (m.netProfitUsd !== undefined
          ? m.netProfitUsd
          : Math.max(0, sypToUsd(m.retailPriceSyp - m.unitCostSyp, exchangeRate)) *
            m.producedUnits),
      0
    );

    return {
      ...line,
      producedUnits,
      soldUnits,
      directCostUsd: Math.round(directCostUsd * 100) / 100,
      realizedSalesUsd: Math.round(realizedSalesUsd * 100) / 100,
      uncollectedUsd: Math.round(uncollectedUsd * 100) / 100,
      remainingStockValueUsd: Math.round(remainingStockValueUsd * 100) / 100,
      targetWholesaleProfitUsd: Math.round(targetWholesaleProfitUsd * 100) / 100,
      targetRetailProfitUsd: Math.round(targetRetailProfitUsd * 100) / 100,
    };
  });
}

function findBestHeaderIdx(rows: string[][], hintKeywords: string[]): number {
  const maxScan = Math.min(rows.length, 12);
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < maxScan; i += 1) {
    const joined = rows[i].map((c) => c.trim().toLowerCase());
    let score = 0;
    for (const cell of joined) {
      if (hintKeywords.some((kw) => cell.includes(kw))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestScore >= 2 ? bestIdx : 0;
}

const MODEL_DONUT_PALETTE = [
  '#4A3945',
  '#A6947A',
  '#7A6888',
  '#3E5573',
  '#7D4F2A',
  '#6E4C66',
  '#5B7065',
  '#8F7AA3',
  '#9E7B66',
  '#C8BCE0',
];

/**
 * Parses Google Sheets tab "حساب المبيعات" supporting side-by-side tables:
 * 1) Left Table (Cols B..I):
 *    B: الكود | C: التاريخ | D: اسم المنتج | E: الكمية المباعة | F: سعر البيع | G: التكلفة | H: إجمالي المبيعات | I: صافي الربح
 * 2) Right Monthly Summary (Cols L..N):
 *    L: الشهر (e.g. 2026-11) | M: مبيعات الشهر ($7,051.45) | N: أرباح الشهر ($1,627.18)
 */
export function parseSalesTabRowsToErpCycles(
  rows: string[][],
  existingCycles: ErpMonthCycle[]
): {
  cycles: ErpMonthCycle[];
  updatedMonthsCount: number;
  updatedModelsCount: number;
} {
  if (rows.length < 2) {
    return { cycles: existingCycles, updatedMonthsCount: 0, updatedModelsCount: 0 };
  }

  const headerIdx = findBestHeaderIdx(rows, [
    'الكود',
    'كود',
    'التاريخ',
    'اسم المنتج',
    'الكمية المباعة',
    'سعر البيع',
    'التكلفة',
    'إجمالي المبيعات',
    'صافي الربح',
    'الشهر',
    'مبيعات الشهر',
    'أرباح الشهر',
    'sku',
    'code',
    'date',
    'month',
    'sales',
    'profit',
  ]);

  const headers = rows[headerIdx].map((h) =>
    h.replace(/^\uFEFF/, '').replace(/\s+/g, ' ').trim().toLowerCase()
  );

  const findColInRange = (tokens: string[], minCol = 0, maxCol = headers.length - 1): number => {
    for (let i = minCol; i <= Math.min(maxCol, headers.length - 1); i += 1) {
      const h = headers[i];
      if (h && tokens.some((t) => h.includes(t))) return i;
    }
    return -1;
  };

  // Detect whether Column A is empty (or label offset) -> B is col 1, L is col 11
  const colBHeader = headers[1] ?? '';
  const colAHeader = headers[0] ?? '';
  const hasColAShift =
    !colAHeader &&
    (colBHeader.includes('كود') ||
      colBHeader.includes('code') ||
      colBHeader.includes('sku') ||
      headers.length >= 12);

  // Left table column indices (B..I)
  const leftMaxCol = Math.min(10, headers.length - 1);
  const skuIdxHeader = findColInRange(['الكود', 'كود', 'sku', 'code', 'رمز'], 0, leftMaxCol);
  const dateIdxHeader = findColInRange(['التاريخ', 'تاريخ', 'date', 'الشهر', 'month'], 0, leftMaxCol);
  const nameIdxHeader = findColInRange(['اسم المنتج', 'الموديل', 'الاسم', 'المنتج', 'name', 'model', 'product'], 0, leftMaxCol);
  const soldIdxHeader = findColInRange(['الكمية المباعة', 'المباعة', 'المباع', 'sold', 'qty', 'quantity'], 0, leftMaxCol);
  const sellPriceIdxHeader = findColInRange(['سعر البيع', 'سعر المفرق', 'المفرق', 'retail', 'selling', 'price'], 0, leftMaxCol);
  const costIdxHeader = findColInRange(['التكلفة', 'تكلفة', 'cost'], 0, leftMaxCol);
  const totalSalesIdxHeader = findColInRange(['إجمالي المبيعات', 'اجمالي المبيعات', 'المبيعات', 'total sales', 'sales', 'revenue'], 0, leftMaxCol);
  const netProfitIdxHeader = findColInRange(['صافي الربح', 'الربح الصافي', 'الربح', 'net profit', 'profit'], 0, leftMaxCol);
  const lineIdxHeader = findColInRange(['خط', 'الفئة', 'line', 'category'], 0, leftMaxCol);
  const prodIdxHeader = findColInRange(['المنتج', 'المنتجة', 'الإنتاج', 'produced'], 0, leftMaxCol);
  const rateIdxHeader = findColInRange(['سعر الصرف', 'الصرف', 'exchange', 'rate'], 0, headers.length - 1);

  const skuIdx = skuIdxHeader >= 0 ? skuIdxHeader : hasColAShift ? 1 : 0;
  const dateIdx = dateIdxHeader >= 0 ? dateIdxHeader : hasColAShift ? 2 : 1;
  const nameIdx = nameIdxHeader >= 0 ? nameIdxHeader : hasColAShift ? 3 : 2;
  const soldIdx = soldIdxHeader >= 0 ? soldIdxHeader : hasColAShift ? 4 : 3;
  const sellPriceIdx = sellPriceIdxHeader >= 0 ? sellPriceIdxHeader : hasColAShift ? 5 : 4;
  const costIdx = costIdxHeader >= 0 ? costIdxHeader : hasColAShift ? 6 : 5;
  const totalSalesIdx = totalSalesIdxHeader >= 0 ? totalSalesIdxHeader : hasColAShift ? 7 : 6;
  const netProfitIdx = netProfitIdxHeader >= 0 ? netProfitIdxHeader : hasColAShift ? 8 : 7;

  // Right summary table column indices (L=11, M=12, N=13, O=14, P=15, Q=16)
  const rightMinCol = 9;
  const sumMonthIdxHeader = findColInRange(['الشهر', 'month', 'الدورة'], rightMinCol);
  const sumSalesIdxHeader = findColInRange(['مبيعات الشهر', 'المبيعات', 'monthly sales', 'sales'], rightMinCol);
  const sumProfitIdxHeader = findColInRange(['أرباح الشهر', 'ارباح الشهر', 'صافي الربح', 'الأرباح', 'profit'], rightMinCol);
  const sumVisitorsIdxHeader = findColInRange(['عدد الزوار', 'الزوار', 'زوار', 'visitors'], rightMinCol);
  const sumOrdersIdxHeader = findColInRange(['عدد الطلبات', 'الطلبات', 'طلبات', 'orders'], rightMinCol);
  const sumRepeatIdxHeader = findColInRange(['الزبائن المتكررين', 'المتكررين', 'تكرار الشراء', 'تكرار', 'ولاء', 'repeat'], rightMinCol);

  const sumMonthIdx = sumMonthIdxHeader >= 0 ? sumMonthIdxHeader : 11;
  const sumSalesIdx = sumSalesIdxHeader >= 0 ? sumSalesIdxHeader : 12;
  const sumProfitIdx = sumProfitIdxHeader >= 0 ? sumProfitIdxHeader : 13;
  const sumVisitorsIdx = sumVisitorsIdxHeader >= 0 ? sumVisitorsIdxHeader : 14;
  const sumOrdersIdx = sumOrdersIdxHeader >= 0 ? sumOrdersIdxHeader : 15;
  const sumRepeatIdx = sumRepeatIdxHeader >= 0 ? sumRepeatIdxHeader : 16;

  const nextCycles = existingCycles.map((c) => ({
    ...c,
    linesSummary: c.linesSummary.map((l) => ({ ...l })),
    modelsInventory: c.modelsInventory.map((m) => ({ ...m })),
  }));

  const touchedMonths = new Set<number>();
  const nowIso = new Date().toISOString();

  interface AggregatedSkuSale {
    sku: string;
    name: string;
    latestDate: string;
    lineHint: string;
    soldUnits: number;
    producedUnitsOpt: number | null;
    unitPriceUsd: number | null;
    unitCostUsd: number | null;
    totalSalesUsd: number;
    netProfitUsd: number;
    rowCount: number;
  }

  const perMonthSkuAgg = new Map<number, Map<string, AggregatedSkuSale>>();
  const perMonthColESoldTotal = new Map<number, number>();

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cols = rows[r].map((c) => (c ?? '').trim());
    if (cols.every((c) => !c)) continue;

    // Detect global rate if provided in row
    const maybeRate = rateIdxHeader >= 0 ? parseErpNumber(cols[rateIdxHeader]) : null;
    const defaultExRate =
      maybeRate && maybeRate > 100
        ? maybeRate
        : nextCycles.find((c) => c.monthIndex === 11)?.exchangeRateSyp ?? EXCHANGE_RATE_OLD_SYP;

    // 1) Parse Right Monthly Summary columns L..Q independently of Left table rows
    const rawSumMonth = cols[sumMonthIdx] ?? '';
    const sumMonthIdxMatched = matchMonthIndex(rawSumMonth);
    if (sumMonthIdxMatched !== null) {
      const sumCycle = nextCycles.find((c) => c.monthIndex === sumMonthIdxMatched);
      if (sumCycle) {
        const exRate = sumCycle.exchangeRateSyp || defaultExRate;
        const mSalesUsd = parseCurrencyUsd(cols[sumSalesIdx], exRate);
        const nProfitUsd = parseCurrencyUsd(cols[sumProfitIdx], exRate);
        const oVisitors = parseErpNumber(cols[sumVisitorsIdx]);
        const pOrders = parseErpNumber(cols[sumOrdersIdx]);
        const qRepeat = parseErpNumber(cols[sumRepeatIdx]);

        if (
          mSalesUsd !== null ||
          nProfitUsd !== null ||
          oVisitors !== null ||
          pOrders !== null ||
          qRepeat !== null
        ) {
          sumCycle.monthlySummarySourceMonth = rawSumMonth;
          if (mSalesUsd !== null) {
            sumCycle.monthlySummarySalesUsd = mSalesUsd;
          }
          if (nProfitUsd !== null) {
            sumCycle.monthlySummaryProfitUsd = nProfitUsd;
          }
          if (oVisitors !== null && oVisitors >= 0) {
            sumCycle.monthlySummaryVisitors = Math.round(oVisitors);
          }
          if (pOrders !== null && pOrders >= 0) {
            sumCycle.monthlySummaryOrders = Math.round(pOrders);
          }
          if (qRepeat !== null && qRepeat >= 0) {
            sumCycle.monthlySummaryRepeatCustomers = Math.round(qRepeat);
          }
          sumCycle.syncedSourceLabel = 'Google Sheets (حساب المبيعات)';
          sumCycle.lastSyncedAt = nowIso;
          touchedMonths.add(sumMonthIdxMatched);
        }
      }
    }

    // 2) Parse Left Per-Product Sales Rows (B..I)
    const rawSkuCell = (cols[skuIdx] ?? '').trim();
    const rawDateCell = (cols[dateIdx] ?? '').trim();
    const rawNameCell = (cols[nameIdx] ?? '').trim();

    const leftJoined = [rawSkuCell, rawDateCell, rawNameCell].join(' ').toLowerCase();
    if (
      leftJoined.startsWith('الإجمالي') ||
      leftJoined.startsWith('الاجمالي') ||
      leftJoined.startsWith('المجموع') ||
      leftJoined.startsWith('total') ||
      ['الإجمالي', 'الاجمالي', 'المجموع', 'TOTAL', '—', '-'].includes(rawSkuCell.toUpperCase())
    ) {
      continue;
    }

    if (!rawSkuCell && !rawNameCell) continue;
    // Skip accidental right-table-only or header repeat rows
    const normalizedSku = (rawSkuCell || rawNameCell).toUpperCase();
    if (
      normalizedSku === 'الكود' ||
      normalizedSku === 'CODE' ||
      normalizedSku === 'SKU' ||
      normalizedSku === 'اسم المنتج'
    ) {
      continue;
    }

    const rowMonthIdx = matchMonthIndex(rawDateCell) ?? 11;
    const cycleRef = nextCycles.find((c) => c.monthIndex === rowMonthIdx);
    if (!cycleRef) continue;
    const exRate = cycleRef.exchangeRateSyp || defaultExRate;

    const soldQty = parseErpNumber(cols[soldIdx]);
    const unitSellUsd = parseCurrencyUsd(cols[sellPriceIdx], exRate);
    const unitCostUsd = parseCurrencyUsd(cols[costIdx], exRate);
    const rowTotalSalesUsd = parseCurrencyUsd(cols[totalSalesIdx], exRate);
    const rowNetProfitUsd = parseCurrencyUsd(cols[netProfitIdx], exRate);
    const rowProducedOpt =
      prodIdxHeader >= 0 && prodIdxHeader !== nameIdx ? parseErpNumber(cols[prodIdxHeader]) : null;

    // Require at least one sales numeric indicator so stray notes don't count as products
    if (
      soldQty === null &&
      rowTotalSalesUsd === null &&
      unitSellUsd === null &&
      rowNetProfitUsd === null
    ) {
      continue;
    }

    const unitsSoldVal = soldQty !== null ? Math.max(0, Math.round(soldQty)) : 0;
    perMonthColESoldTotal.set(
      rowMonthIdx,
      (perMonthColESoldTotal.get(rowMonthIdx) ?? 0) + unitsSoldVal
    );
    const computedSalesUsd =
      rowTotalSalesUsd !== null
        ? rowTotalSalesUsd
        : unitSellUsd !== null
          ? Math.round(unitSellUsd * unitsSoldVal * 100) / 100
          : 0;
    const computedProfitUsd =
      rowNetProfitUsd !== null
        ? rowNetProfitUsd
        : unitSellUsd !== null && unitCostUsd !== null
          ? Math.round((unitSellUsd - unitCostUsd) * unitsSoldVal * 100) / 100
          : 0;

    let monthMap = perMonthSkuAgg.get(rowMonthIdx);
    if (!monthMap) {
      monthMap = new Map<string, AggregatedSkuSale>();
      perMonthSkuAgg.set(rowMonthIdx, monthMap);
    }

    const prev = monthMap.get(normalizedSku);
    if (prev) {
      prev.soldUnits += unitsSoldVal;
      prev.totalSalesUsd = Math.round((prev.totalSalesUsd + computedSalesUsd) * 100) / 100;
      prev.netProfitUsd = Math.round((prev.netProfitUsd + computedProfitUsd) * 100) / 100;
      if (rawNameCell) prev.name = rawNameCell;
      if (rawDateCell) prev.latestDate = rawDateCell;
      if (unitSellUsd !== null && unitSellUsd > 0) prev.unitPriceUsd = unitSellUsd;
      if (unitCostUsd !== null && unitCostUsd > 0) prev.unitCostUsd = unitCostUsd;
      if (rowProducedOpt !== null) {
        prev.producedUnitsOpt = (prev.producedUnitsOpt ?? 0) + Math.max(0, Math.round(rowProducedOpt));
      }
      prev.rowCount += 1;
    } else {
      monthMap.set(normalizedSku, {
        sku: normalizedSku,
        name: rawNameCell || normalizedSku,
        latestDate: rawDateCell,
        lineHint: lineIdxHeader >= 0 ? (cols[lineIdxHeader] ?? '') : '',
        soldUnits: unitsSoldVal,
        producedUnitsOpt: rowProducedOpt !== null ? Math.max(0, Math.round(rowProducedOpt)) : null,
        unitPriceUsd: unitSellUsd,
        unitCostUsd: unitCostUsd,
        totalSalesUsd: Math.round(computedSalesUsd * 100) / 100,
        netProfitUsd: Math.round(computedProfitUsd * 100) / 100,
        rowCount: 1,
      });
    }
  }

  let updatedModelsCount = 0;

  // Apply aggregated per-SKU sales rows cleanly per month
  for (const [monthIndex, skuMap] of perMonthSkuAgg.entries()) {
    const cycleIdx = nextCycles.findIndex((c) => c.monthIndex === monthIndex);
    if (cycleIdx < 0) continue;

    const targetCycle = nextCycles[cycleIdx];
    const exRate = targetCycle.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    targetCycle.monthlySyncedSoldUnits = perMonthColESoldTotal.get(monthIndex) ?? 0;

    // Reset stale seed soldUnits on models for this synced month so total sold units match sheet (e.g. 230)
    targetCycle.modelsInventory = targetCycle.modelsInventory.map((m) => ({
      ...m,
      soldUnits: 0,
      soldAmountUsd: undefined,
      netProfitUsd: undefined,
    }));

    const slices: SalesModelSlice[] = [];
    let colorCounter = 0;

    for (const agg of skuMap.values()) {
      const existingModelIdx = targetCycle.modelsInventory.findIndex(
        (m) =>
          m.sku.trim().toUpperCase() === agg.sku ||
          (agg.name &&
            (m.nameAr.trim() === agg.name.trim() ||
              m.nameEn.trim().toLowerCase() === agg.name.trim().toLowerCase()))
      );

      let displayNameAr = agg.name;
      let displayNameEn = agg.name;

      if (existingModelIdx >= 0) {
        const cur = targetCycle.modelsInventory[existingModelIdx];
        const nextUnitCostSyp =
          agg.unitCostUsd !== null && agg.unitCostUsd > 0
            ? Math.round(agg.unitCostUsd * exRate)
            : cur.unitCostSyp;
        const nextRetailSyp =
          agg.unitPriceUsd !== null && agg.unitPriceUsd > 0
            ? Math.round(agg.unitPriceUsd * exRate)
            : cur.retailPriceSyp;
        const nextProduced =
          agg.producedUnitsOpt !== null
            ? Math.max(agg.producedUnitsOpt, agg.soldUnits)
            : Math.max(cur.producedUnits, agg.soldUnits);

        displayNameAr = agg.name || cur.nameAr;
        displayNameEn = cur.nameEn || agg.name;

        targetCycle.modelsInventory[existingModelIdx] = {
          ...cur,
          nameAr: displayNameAr,
          producedUnits: nextProduced,
          soldUnits: agg.soldUnits,
          unitCostSyp: nextUnitCostSyp,
          retailPriceSyp: nextRetailSyp,
          wholesalePriceSyp:
            agg.unitPriceUsd !== null && agg.unitPriceUsd > 0
              ? Math.round(nextUnitCostSyp * 1.15)
              : cur.wholesalePriceSyp,
          saleDate: agg.latestDate || cur.saleDate,
          unitPriceUsd:
            agg.unitPriceUsd !== null
              ? agg.unitPriceUsd
              : Math.round(sypToUsd(nextRetailSyp, exRate) * 100) / 100,
          unitCostUsd:
            agg.unitCostUsd !== null
              ? agg.unitCostUsd
              : Math.round(sypToUsd(nextUnitCostSyp, exRate) * 100) / 100,
          soldAmountUsd: agg.totalSalesUsd,
          netProfitUsd: agg.netProfitUsd,
        };
      } else {
        const lineId = detectLineIdFromHint(`${agg.sku} ${agg.name} ${agg.lineHint}`);
        const derivedCostUsd = agg.unitCostUsd !== null && agg.unitCostUsd > 0 ? agg.unitCostUsd : 18;
        const derivedSellUsd =
          agg.unitPriceUsd !== null && agg.unitPriceUsd > 0
            ? agg.unitPriceUsd
            : agg.soldUnits > 0 && agg.totalSalesUsd > 0
              ? Math.round((agg.totalSalesUsd / agg.soldUnits) * 100) / 100
              : Math.round(derivedCostUsd * 1.3 * 100) / 100;

        const unitCostSyp = Math.round(derivedCostUsd * exRate);
        const retailPriceSyp = Math.round(derivedSellUsd * exRate);
        const wholesalePriceSyp = Math.round(unitCostSyp * 1.15);
        const nextProduced =
          agg.producedUnitsOpt !== null
            ? Math.max(agg.producedUnitsOpt, agg.soldUnits)
            : agg.soldUnits;

        targetCycle.modelsInventory.push({
          sku: agg.sku,
          nameAr: displayNameAr,
          nameEn: displayNameEn,
          lineId,
          categoryEn: agg.lineHint || ERP_LINE_META[lineId].en,
          fabricEn: 'Atelier Fabric',
          fabricAr: 'قماش أتيليه',
          sizeSummary: 'S–XL (Series)',
          producedUnits: nextProduced,
          soldUnits: agg.soldUnits,
          unitCostSyp,
          wholesalePriceSyp,
          retailPriceSyp,
          uncollectedUsd: 0,
          saleDate: agg.latestDate || undefined,
          unitPriceUsd: derivedSellUsd,
          unitCostUsd: derivedCostUsd,
          soldAmountUsd: agg.totalSalesUsd,
          netProfitUsd: agg.netProfitUsd,
        });
      }

      if (agg.soldUnits > 0) {
        slices.push({
          sku: agg.sku,
          nameAr: displayNameAr,
          nameEn: displayNameEn,
          soldUnits: agg.soldUnits,
          totalSalesUsd: agg.totalSalesUsd,
          netProfitUsd: agg.netProfitUsd,
          colorHex: MODEL_DONUT_PALETTE[colorCounter % MODEL_DONUT_PALETTE.length],
        });
        colorCounter += 1;
      }

      updatedModelsCount += 1;
    }

    // Sort donut slices descending by soldUnits and normalize colors
    slices.sort((a, b) => b.soldUnits - a.soldUnits);
    targetCycle.salesByModelBreakdown = slices.map((s, idx) => ({
      ...s,
      colorHex: MODEL_DONUT_PALETTE[idx % MODEL_DONUT_PALETTE.length],
    }));

    // Recompute line summaries while keeping monthlySummarySalesUsd & monthlySummaryProfitUsd intact
    targetCycle.linesSummary = recomputeLinesFromModels(
      targetCycle.linesSummary,
      targetCycle.modelsInventory,
      exRate
    );
    targetCycle.syncedSourceLabel = 'Google Sheets (حساب المبيعات)';
    targetCycle.lastSyncedAt = nowIso;
    touchedMonths.add(monthIndex);
  }

  return {
    cycles: nextCycles,
    updatedMonthsCount: touchedMonths.size,
    updatedModelsCount,
  };
}

const EXPENSE_PALETTE = ['#4A3945', '#A6947A', '#7A6888', '#C8BCE0', '#7D4F2A', '#3E5573'];

/**
 * Identifies non-expense summary, piece-count, per-piece allocation, or headcount rows
 * (e.g., إجمالي المصاريف الشهرية, إجمالي القطع, عدد القطع, نصيب القطعة, المجموع)
 * so they are excluded from the Fixed Overhead Donut Chart.
 */
export function isNonExpenseSummaryLabel(rawLabel: string): boolean {
  const normalized = rawLabel
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();

  if (!normalized) return true;

  const blockedPhrases = [
    'اجمالي',
    'الاجمالي',
    'المجموع',
    'مجموع',
    'عدد القطع',
    'كمية القطع',
    'حجم الانتاج',
    'نصيب القطعة',
    'نصيب القطعه',
    'حصة القطعة',
    'حصه القطعه',
    'المصاريف للقطعة',
    'للقطعة الواحدة',
    'عدد الموظفين',
    'عدد العمال',
    'سعر الصرف',
    'صرف الدولار',
    'grand total',
    'monthly total',
    'total monthly',
    'total expenses',
    'total overhead',
    'total pieces',
    'total units',
    'piece count',
    'pieces count',
    'per piece',
    'per unit',
    'unit share',
    'overhead per',
    'employee count',
    'staff count',
    'headcount',
    'exchange rate',
    'subtotal',
  ];

  if (blockedPhrases.some((phrase) => normalized.includes(phrase))) {
    return true;
  }

  if (/^(total|sum|summary)\b/.test(normalized)) {
    return true;
  }

  return false;
}

export function sanitizeOverheadBreakdown(
  items: OverheadCategory[] | undefined
): OverheadCategory[] {
  if (!items || items.length === 0) return [];
  const filtered = items.filter(
    (item) =>
      item.amountUsd > 0 &&
      !isNonExpenseSummaryLabel(item.labelAr) &&
      !isNonExpenseSummaryLabel(item.labelEn)
  );
  if (filtered.length === 0) return [];
  const totalUsd = filtered.reduce((sum, item) => sum + item.amountUsd, 0);
  return filtered.map((item, idx) => ({
    ...item,
    colorHex: item.colorHex || EXPENSE_PALETTE[idx % EXPENSE_PALETTE.length],
    percentage:
      totalUsd > 0 ? Math.round((item.amountUsd / totalUsd) * 1000) / 10 : 0,
  }));
}

/**
 * Parses Google Sheets tab "المصاريف" for fixed overhead expenses breakdown & employee count ("عدد الموظفين").
 */
export function parseExpensesTabRows(
  rows: string[][],
  exchangeRateSyp = EXCHANGE_RATE_OLD_SYP
): {
  overheadBreakdown: OverheadCategory[];
  totalMonthlyUsd: number;
  employeeCount: number;
} | null {
  if (rows.length < 2) return null;

  const headerIdx = findBestHeaderIdx(rows, [
    'البند',
    'المصروف',
    'البيان',
    'التكلفة',
    'القيمة',
    'المبلغ',
    'الموظفين',
    'item',
    'expense',
    'amount',
    'usd',
    'employees',
    'staff',
  ]);

  const headers = rows[headerIdx].map((h) => h.replace(/^\uFEFF/, '').trim().toLowerCase());
  const findCol = (tokens: string[]) =>
    headers.findIndex((h) => tokens.some((t) => h.includes(t)));

  const labelIdx = findCol(['البند', 'المصروف', 'البيان', 'الاسم', 'item', 'expense', 'category', 'name', 'description']);
  const amountUsdIdx = findCol(['($)', 'usd', 'دولار', 'المبلغ', 'القيمة', 'التكلفة', 'amount', 'cost']);
  const amountSypIdx = findCol(['ل.س', 'ليرة', 'syp']);
  const empColIdx = findCol(['عدد الموظفين', 'الموظفين', 'موظفين', 'عدد العمال', 'employees', 'staff']);

  const parsedItems: Array<{ label: string; amountUsd: number }> = [];
  let detectedEmployees: number | null = null;
  let explicitTotalMonthlyUsd: number | null = null;

  // Read explicit sheet cells B3 (rows[2][1] -> Employee count: 5) and B7 (rows[6][1] -> Total monthly overhead: $1,466.36)
  const b3Cell = rows[2]?.[1];
  const b3Label = (rows[2]?.[0] ?? '').toLowerCase();
  const b3Num = parseErpNumber(b3Cell);
  if (
    b3Num !== null &&
    b3Num > 0 &&
    b3Num <= 500 &&
    (!b3Label ||
      b3Label.includes('موظف') ||
      b3Label.includes('طاقم') ||
      b3Label.includes('عمال') ||
      b3Label.includes('staff') ||
      b3Label.includes('employee'))
  ) {
    detectedEmployees = Math.round(b3Num);
  }

  const b7Cell = rows[6]?.[1];
  const b7Label = (rows[6]?.[0] ?? '').toLowerCase();
  const b7Usd = parseCurrencyUsd(b7Cell, exchangeRateSyp);
  if (
    b7Usd !== null &&
    b7Usd > 0 &&
    (!b7Label ||
      b7Label.includes('إجمالي') ||
      b7Label.includes('اجمالي') ||
      b7Label.includes('مصاريف') ||
      b7Label.includes('مجموع') ||
      b7Label.includes('total') ||
      b7Label.includes('overhead'))
  ) {
    explicitTotalMonthlyUsd = b7Usd;
  }

  // Also scan labels dynamically in case rows shift
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    if (r > headerIdx && empColIdx >= 0 && detectedEmployees === null) {
      const empCellVal = parseErpNumber(row[empColIdx]);
      if (empCellVal !== null && empCellVal > 0 && empCellVal <= 500) {
        detectedEmployees = Math.round(empCellVal);
      }
    }

    for (let c = 0; c < row.length; c += 1) {
      const cell = (row[c] ?? '').trim();
      const lower = cell.toLowerCase();
      if (
        lower.includes('عدد الموظفين') ||
        lower.includes('عدد العمال') ||
        lower.includes('employees') ||
        lower.includes('staff count')
      ) {
        const inlineNum = parseErpNumber(cell);
        if (inlineNum !== null && inlineNum > 0 && inlineNum <= 500) {
          detectedEmployees = Math.round(inlineNum);
        } else {
          for (let k = c + 1; k < Math.min(row.length, c + 4); k += 1) {
            const adjNum = parseErpNumber(row[k]);
            if (adjNum !== null && adjNum > 0 && adjNum <= 500) {
              detectedEmployees = Math.round(adjNum);
              break;
            }
          }
        }
      } else if (
        explicitTotalMonthlyUsd === null &&
        (lower.includes('إجمالي المصاريف') ||
          lower.includes('اجمالي المصاريف') ||
          lower.includes('مجموع المصاريف') ||
          lower.includes('total monthly overhead'))
      ) {
        for (let k = c + 1; k < Math.min(row.length, c + 4); k += 1) {
          const adjUsd = parseCurrencyUsd(row[k], exchangeRateSyp);
          if (adjUsd !== null && adjUsd > 0) {
            explicitTotalMonthlyUsd = adjUsd;
            break;
          }
        }
      } else if (lower.includes('رواتب') || lower.includes('طاقم') || lower.includes('salaries')) {
        const staffParenMatch = normalizeErpDigits(cell).match(/\((\d+)\s*(?:أفراد|موظف|عمال|staff)?/);
        if (staffParenMatch) {
          const val = Number(staffParenMatch[1]);
          if (val > 0 && val <= 500 && detectedEmployees === null) {
            detectedEmployees = val;
          }
        }
      }
    }
  }

  const effectiveLabelIdx = labelIdx >= 0 ? labelIdx : 0;
  const effectiveAmountIdx = amountUsdIdx >= 0 ? amountUsdIdx : effectiveLabelIdx + 1;

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cols = rows[r].map((c) => c.trim());
    const label = cols[effectiveLabelIdx] ?? '';
    if (!label) continue;

    // Exclude totals, piece counts, per-piece shares, and headcount summary rows
    if (isNonExpenseSummaryLabel(label)) {
      continue;
    }

    let usdVal = parseCurrencyUsd(cols[effectiveAmountIdx], exchangeRateSyp);
    if (usdVal === null && amountSypIdx >= 0) {
      const sypVal = parseErpNumber(cols[amountSypIdx]);
      if (sypVal !== null && sypVal > 0 && exchangeRateSyp > 0) {
        usdVal = Math.round((sypVal / exchangeRateSyp) * 100) / 100;
      }
    }

    if (usdVal === null || usdVal <= 0) continue;

    parsedItems.push({
      label,
      amountUsd: Math.round(usdVal * 100) / 100,
    });
  }

  if (parsedItems.length === 0 && detectedEmployees === null && explicitTotalMonthlyUsd === null) {
    return null;
  }

  const finalItems =
    parsedItems.length > 0
      ? parsedItems
      : LATAKIA_OVERHEAD_BREAKDOWN.map((o) => ({
          label: o.labelAr,
          amountUsd: o.amountUsd,
        }));

  const itemsSumUsd =
    Math.round(finalItems.reduce((s, item) => s + item.amountUsd, 0) * 100) / 100;
  const totalMonthlyUsd =
    explicitTotalMonthlyUsd !== null && explicitTotalMonthlyUsd > 0
      ? explicitTotalMonthlyUsd
      : itemsSumUsd;

  const overheadBreakdown: OverheadCategory[] = finalItems.map((item, idx) => ({
    id: `exp-${idx + 1}`,
    labelAr: item.label,
    labelEn: item.label,
    amountUsd: item.amountUsd,
    percentage:
      itemsSumUsd > 0
        ? Math.round((item.amountUsd / itemsSumUsd) * 1000) / 10
        : 0,
    colorHex: EXPENSE_PALETTE[idx % EXPENSE_PALETTE.length],
  }));

  return {
    overheadBreakdown,
    totalMonthlyUsd,
    employeeCount: detectedEmployees ?? 5,
  };
}

export function applyOverheadToErpCycles(
  cycles: ErpMonthCycle[],
  overheadResult: {
    overheadBreakdown: OverheadCategory[];
    totalMonthlyUsd: number;
    employeeCount: number;
  },
  syncedAt = new Date().toISOString()
): ErpMonthCycle[] {
  return cycles.map((cycle) => {
    const perLineOverhead =
      Math.round(
        (overheadResult.totalMonthlyUsd / Math.max(1, cycle.linesSummary.length)) * 100
      ) / 100;

    return {
      ...cycle,
      fixedOverheadTotalUsd: overheadResult.totalMonthlyUsd,
      employeeCount: overheadResult.employeeCount,
      overheadBreakdown: overheadResult.overheadBreakdown,
      lastSyncedAt: syncedAt,
      linesSummary: cycle.linesSummary.map((line) => ({
        ...line,
        fixedOverheadUsd: perLineOverhead,
      })),
    };
  });
}

export function syncStorefrontPricesToErpCycles(
  cycles: ErpMonthCycle[],
  livePricesByCode: Record<string, { price: number }>
): ErpMonthCycle[] {
  const keys = Object.keys(livePricesByCode);
  if (keys.length === 0) return cycles;

  return cycles.map((cycle) => {
    const exRate = cycle.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    let changed = false;
    const nextModels = cycle.modelsInventory.map((item) => {
      const match = livePricesByCode[item.sku.trim().toUpperCase()];
      if (!match || match.price <= 0) return item;
      const nextRetailSyp = Math.round(match.price * exRate);
      if (Math.abs(nextRetailSyp - item.retailPriceSyp) <= 10) return item;
      changed = true;
      return {
        ...item,
        retailPriceSyp: nextRetailSyp,
      };
    });

    if (!changed) return cycle;
    return {
      ...cycle,
      modelsInventory: nextModels,
      linesSummary: recomputeLinesFromModels(cycle.linesSummary, nextModels, exRate),
    };
  });
}

