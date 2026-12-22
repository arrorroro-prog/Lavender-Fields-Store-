import { Language } from './capsule';
import {
  hasArabicCharacters,
  isValidStandardizedSku,
  standardizeLegacyOrCustomSku,
} from './skuArchitecture';

export type ErpCurrency = 'USD' | 'SYP_NEW' | 'SYP_OLD';

export type ErpLineId = 'jeans' | 'wool' | 'velvet' | 'tops' | 'coats';

export const FOUR_PRIMARY_LINE_IDS: ErpLineId[] = [
  'coats',
  'velvet',
  'jeans',
  'tops',
];

export interface ErpLineSummary {
  lineId: ErpLineId;
  rolls: number;
  meters: number;
  pricePerMeterUsd?: number;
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
  returnedUnits?: number;
  unitCostSyp: number;
  wholesalePriceSyp: number;
  retailPriceSyp: number;
  uncollectedUsd: number;
  shippingPackagingUsd?: number;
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
export const ERP_MONTH_CYCLE_STORAGE_PREFIX = 'lf_production_cycle_';
export const ERP_MONTH_CYCLE_STORAGE_SUFFIX = '_v1';
export const ERP_CONNECTORS_STORAGE_KEY = 'lf_erp_connectors_v1';

export function getMonthCycleStorageKey(monthKey: string): string {
  return `${ERP_MONTH_CYCLE_STORAGE_PREFIX}${monthKey}${ERP_MONTH_CYCLE_STORAGE_SUFFIX}`;
}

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
  coats: { ar: 'المعاطف والجاكيتات', en: 'Coats & Jackets', color: '#2F2C2A' },
  velvet: { ar: 'السهرات والمخمل', en: 'Evening & Velvet', color: '#6E4C66' },
  jeans: { ar: 'الجينز والعملي', en: 'Denim & Everyday', color: '#3E5573' },
  tops: { ar: 'الكنزات والملابس المريحة', en: 'Sweaters & Loungewear', color: '#8F7AA3' },
  wool: { ar: 'الجينز والعملي', en: 'Denim & Everyday', color: '#3E5573' },
};

export const ERP_SUPPORTED_YEARS = [2026, 2027] as const;

export function getYearMonthLabels(year = 2026): Array<{
  monthIndex: number;
  monthKey: string;
  year: number;
  ar: string;
  en: string;
  shortEn: string;
  isActiveDefault?: boolean;
}> {
  const base: Array<{
    monthIndex: number;
    ar: string;
    en: string;
    shortEn: string;
  }> = [
    { monthIndex: 1, ar: 'كانون الثاني', en: 'January', shortEn: 'Jan' },
    { monthIndex: 2, ar: 'شباط', en: 'February', shortEn: 'Feb' },
    { monthIndex: 3, ar: 'آذار', en: 'March', shortEn: 'Mar' },
    { monthIndex: 4, ar: 'نيسان', en: 'April', shortEn: 'Apr' },
    { monthIndex: 5, ar: 'أيار', en: 'May', shortEn: 'May' },
    { monthIndex: 6, ar: 'حزيران', en: 'June', shortEn: 'Jun' },
    { monthIndex: 7, ar: 'تموز', en: 'July', shortEn: 'Jul' },
    { monthIndex: 8, ar: 'آب', en: 'August', shortEn: 'Aug' },
    { monthIndex: 9, ar: 'أيلول', en: 'September', shortEn: 'Sep' },
    { monthIndex: 10, ar: 'تشرين الأول', en: 'October', shortEn: 'Oct' },
    { monthIndex: 11, ar: 'تشرين الثاني', en: 'November', shortEn: 'Nov' },
    { monthIndex: 12, ar: 'كانون الأول', en: 'December', shortEn: 'Dec' },
  ];
  return base.map((item) => {
    const monthKey = `${year}-${String(item.monthIndex).padStart(2, '0')}`;
    return {
      ...item,
      year,
      monthKey,
      isActiveDefault: year === 2026 && item.monthIndex === 12,
    };
  });
}

export const ERP_MONTH_LABELS = getYearMonthLabels(2026);

// Official November 2026 Latakia Workshop Seed (Winter 230 units + Denim 255 units)
const NOVEMBER_2026_MODELS: ErpModelStockItem[] = [
  {
    sku: 'LF-WL-CRP-GR-01-M',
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
    sku: 'LF-WL-OVC-NY-02-M',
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
    sku: 'LF-SET-VEL-NY-01-M',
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
    sku: 'LF-SKT-PLT-LV-02-M',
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
    sku: 'LF-TP-SAT-BG-01-M',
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
    sku: 'LF-FB-WD-BR-03-M',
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
    sku: 'LF-DRS-SWD-LV-01-M',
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
    sku: 'LF-PJ-SPR-CR-01-M',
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
    sku: 'LF-DN-STR-DI-01-M',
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
    sku: 'LF-DN-WD-DI-03-M',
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
    sku: 'LF-DN-BGY-IB-08-M',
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
    sku: 'LF-DN-MIDI-DI-01-M',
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
    lineId: 'coats',
    rolls: 4,
    meters: 225,
    pricePerMeterUsd: 4.1,
    producedUnits: 48,
    directCostUsd: 922.26,
    fixedOverheadUsd: 350.0,
    soldUnits: 23,
    realizedSalesUsd: 749.9,
    uncollectedUsd: 215.0,
    remainingStockValueUsd: 480.4,
    targetWholesaleProfitUsd: 180.3,
    targetRetailProfitUsd: 360.7,
  },
  {
    lineId: 'velvet',
    rolls: 4,
    meters: 240,
    pricePerMeterUsd: 5.89,
    producedUnits: 60,
    directCostUsd: 1412.6,
    fixedOverheadUsd: 390.0,
    soldUnits: 25,
    realizedSalesUsd: 931.5,
    uncollectedUsd: 205.0,
    remainingStockValueUsd: 824.0,
    targetWholesaleProfitUsd: 258.5,
    targetRetailProfitUsd: 517.0,
  },
  {
    lineId: 'jeans',
    rolls: 10,
    meters: 575,
    pricePerMeterUsd: 5.17,
    producedUnits: 317,
    directCostUsd: 2969.91,
    fixedOverheadUsd: 440.0,
    soldUnits: 57,
    realizedSalesUsd: 1135.3,
    uncollectedUsd: 215.0,
    remainingStockValueUsd: 2295.45,
    targetWholesaleProfitUsd: 491.9,
    targetRetailProfitUsd: 983.9,
  },
  {
    lineId: 'tops',
    rolls: 3,
    meters: 175,
    pricePerMeterUsd: 4.71,
    producedUnits: 60,
    directCostUsd: 824.8,
    fixedOverheadUsd: 286.36,
    soldUnits: 32,
    realizedSalesUsd: 702.0,
    uncollectedUsd: 140.0,
    remainingStockValueUsd: 385.1,
    targetWholesaleProfitUsd: 158.3,
    targetRetailProfitUsd: 316.6,
  },
];

export function resolvePrimaryErpLineId(lineId: string | undefined): ErpLineId {
  if (lineId === 'coats' || lineId === 'velvet' || lineId === 'jeans' || lineId === 'tops') {
    return lineId;
  }
  return 'jeans';
}

export function createZeroLineSummaries(): ErpLineSummary[] {
  return FOUR_PRIMARY_LINE_IDS.map((lineId) => ({
    lineId,
    rolls: 0,
    meters: 0,
    pricePerMeterUsd: 0,
    producedUnits: 0,
    directCostUsd: 0,
    fixedOverheadUsd: 0,
    soldUnits: 0,
    realizedSalesUsd: 0,
    uncollectedUsd: 0,
    remainingStockValueUsd: 0,
    targetWholesaleProfitUsd: 0,
    targetRetailProfitUsd: 0,
  }));
}

export function normalizeToFourLinesSummary(
  lines: ErpLineSummary[] | undefined
): ErpLineSummary[] {
  const map = new Map<ErpLineId, ErpLineSummary>();
  const explicitPrices = new Map<ErpLineId, number[]>();

  for (const id of FOUR_PRIMARY_LINE_IDS) {
    map.set(id, {
      lineId: id,
      rolls: 0,
      meters: 0,
      pricePerMeterUsd: 0,
      producedUnits: 0,
      directCostUsd: 0,
      fixedOverheadUsd: 0,
      soldUnits: 0,
      realizedSalesUsd: 0,
      uncollectedUsd: 0,
      remainingStockValueUsd: 0,
      targetWholesaleProfitUsd: 0,
      targetRetailProfitUsd: 0,
    });
    explicitPrices.set(id, []);
  }

  for (const raw of lines ?? []) {
    if (!raw || typeof raw !== 'object') continue;
    const primaryId = resolvePrimaryErpLineId(raw.lineId);
    const target = map.get(primaryId)!;
    const rolls = Math.max(0, Math.round(Number(raw.rolls) || 0));
    const meters = Math.max(0, Math.round(Number(raw.meters) || 0));
    const directCostUsd = Math.max(0, Number(raw.directCostUsd) || 0);

    target.rolls += rolls;
    target.meters += meters;
    target.producedUnits += Math.max(0, Math.round(Number(raw.producedUnits) || 0));
    target.directCostUsd = Math.round((target.directCostUsd + directCostUsd) * 100) / 100;
    target.fixedOverheadUsd =
      Math.round((target.fixedOverheadUsd + Math.max(0, Number(raw.fixedOverheadUsd) || 0)) * 100) /
      100;
    target.soldUnits += Math.max(0, Math.round(Number(raw.soldUnits) || 0));
    target.realizedSalesUsd =
      Math.round((target.realizedSalesUsd + Math.max(0, Number(raw.realizedSalesUsd) || 0)) * 100) /
      100;
    target.uncollectedUsd =
      Math.round((target.uncollectedUsd + Math.max(0, Number(raw.uncollectedUsd) || 0)) * 100) / 100;
    target.remainingStockValueUsd =
      Math.round(
        (target.remainingStockValueUsd + Math.max(0, Number(raw.remainingStockValueUsd) || 0)) *
          100
      ) / 100;
    target.targetWholesaleProfitUsd =
      Math.round(
        (target.targetWholesaleProfitUsd +
          Math.max(0, Number(raw.targetWholesaleProfitUsd) || 0)) *
          100
      ) / 100;
    target.targetRetailProfitUsd =
      Math.round(
        (target.targetRetailProfitUsd + Math.max(0, Number(raw.targetRetailProfitUsd) || 0)) * 100
      ) / 100;

    if (
      typeof raw.pricePerMeterUsd === 'number' &&
      Number.isFinite(raw.pricePerMeterUsd) &&
      raw.pricePerMeterUsd >= 0
    ) {
      explicitPrices.get(primaryId)!.push(
        Math.min(100000, Math.round(raw.pricePerMeterUsd * 100) / 100)
      );
    }
  }

  return FOUR_PRIMARY_LINE_IDS.map((id) => {
    const entry = map.get(id)!;
    const prices = explicitPrices.get(id) ?? [];
    if (entry.meters > 0 && entry.directCostUsd > 0) {
      entry.pricePerMeterUsd =
        prices.length === 1 && prices[0] > 0 && Math.abs(entry.meters * prices[0] - entry.directCostUsd) < 1
          ? prices[0]
          : Math.round((entry.directCostUsd / entry.meters) * 100) / 100;
    } else if (prices.length > 0) {
      entry.pricePerMeterUsd = prices[0];
    } else {
      entry.pricePerMeterUsd = 0;
    }
    return entry;
  });
}

export function parseMonthKeyParts(monthKey: string): {
  monthKey: string;
  year: number;
  monthIndex: number;
} {
  const m = monthKey.trim().match(/^(\d{4})-(\d{1,2})$/);
  if (m) {
    const year = Math.min(2040, Math.max(2024, Number(m[1])));
    const monthIndex = Math.min(12, Math.max(1, Number(m[2])));
    return {
      monthKey: `${year}-${String(monthIndex).padStart(2, '0')}`,
      year,
      monthIndex,
    };
  }
  return { monthKey: '2026-11', year: 2026, monthIndex: 11 };
}

export function createEmptyZeroErpCycle(monthKeyInput: string): ErpMonthCycle {
  const { monthKey, year, monthIndex } = parseMonthKeyParts(monthKeyInput);
  return {
    id: monthKey,
    monthKey,
    monthIndex,
    year,
    isActiveCycle: false,
    exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: 0,
    retailMarginPct: 0,
    fixedOverheadTotalUsd: 0,
    employeeCount: 0,
    overheadBreakdown: [],
    salesByModelBreakdown: [],
    linesSummary: createZeroLineSummaries(),
    modelsInventory: [],
  };
}

export function createNovember2026SeedCycle(): ErpMonthCycle {
  return {
    id: '2026-11',
    monthKey: '2026-11',
    monthIndex: 11,
    year: 2026,
    isActiveCycle: true,
    exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: 15,
    retailMarginPct: 30,
    fixedOverheadTotalUsd: 1466.36,
    employeeCount: 5,
    overheadBreakdown: LATAKIA_OVERHEAD_BREAKDOWN.map((o) => ({ ...o })),
    linesSummary: NOVEMBER_2026_LINES.map((l) => ({ ...l })),
    modelsInventory: NOVEMBER_2026_MODELS.map((m) => ({ ...m })),
  };
}

function normalizeInventoryText(raw: string): string {
  return raw
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Identifies non-product configuration, fixed overhead, or summary rows
 * (e.g. "سعر الصرف المعتمد", "إيجار المشغل", "رواتب طاقم العمل", "صيانة ونثريات", "الإجمالي")
 * so they never enter Inventory tables, KPIs, or Storefront catalogs.
 */
export function isNonProductInventoryRow(
  skuOrCode: string | undefined,
  extraName?: string
): boolean {
  const normalizedSku = normalizeInventoryText(skuOrCode ?? '');
  const normalizedExtra = normalizeInventoryText(extraName ?? '');
  const combined = `${normalizedSku} ${normalizedExtra}`.trim();

  if (!combined) return true;
  if (['—', '-', '_', 'sku', 'code', 'الكود', 'كود', 'اسم المنتج', 'اسم الموديل', 'الموديل'].includes(normalizedSku)) {
    return true;
  }

  const blockedArabicPhrases = [
    'سعر الصرف',
    'سعر صرف',
    'صرف الدولار',
    'ايجار المشغل',
    'ايجار مشغل',
    'ايجار',
    'رواتب طاقم العمل',
    'رواتب الطاقم',
    'رواتب',
    'طاقم العمل',
    'صيانه ونثريات',
    'نثريات',
    'كهرباء الماكينات',
    'الشودير',
    'البند الثابت',
    'المصاريف الثابته',
    'مصاريف ثابته',
    'اجمالي المصاريف',
    'اجمالي القطع',
    'الاجمالي',
    'اجمالي',
    'المجموع',
    'تفصيل هيكل',
    'المعادل',
    'عدد الموظفين',
    'عدد العمال',
    'نصيب القطعه',
    'حصه القطعه',
  ];

  if (blockedArabicPhrases.some((phrase) => combined.includes(phrase))) {
    return true;
  }

  if (
    /\b(exchange\s*rate|fx\s*rate|workshop\s*rent|staff\s*salaries|salaries|payroll|wages|fixed\s*overhead|grand\s*total|subtotal|employee\s*count|headcount)\b/i.test(
      combined
    ) ||
    /^(total|sum|summary|rent|electricity|maintenance)\b/i.test(normalizedSku) ||
    /^(total|sum|summary|rent|electricity|maintenance)\b/i.test(normalizedExtra)
  ) {
    return true;
  }

  return false;
}

export function isCorruptedInventoryQuantity(value: number | undefined | null): boolean {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  return value >= 2000 || value < 0;
}

export function sanitizeModelsInventoryList(
  items: ErpModelStockItem[] | undefined
): ErpModelStockItem[] {
  if (!Array.isArray(items)) return [];

  const dedupedBySku = new Map<string, ErpModelStockItem>();
  const seenNamesAr = new Set<string>();
  const seenNamesEn = new Set<string>();

  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') continue;

    const rawSku = String(rawItem.sku ?? '').trim();
    const combinedLabel = `${rawItem.nameAr ?? ''} ${rawItem.nameEn ?? ''} ${rawItem.categoryEn ?? ''}`;
    const normAr = normalizeInventoryText(rawItem.nameAr ?? '');
    const normEn = normalizeInventoryText(rawItem.nameEn ?? '');

    // Purge experimental duplicate wide-leg jeans row explicitly
    if (normAr === 'جينز وايد ليغ واسع' || normAr.includes('جينز وايد ليغ واسع')) {
      continue;
    }

    // Drop non-product overhead/currency rows
    if (isNonProductInventoryRow(rawSku, combinedLabel)) {
      continue;
    }

    // Purge any duplicate/corrupted record containing Arabic text inside the SKU column (e.g. "جاكيت جوخ قصير")
    if (hasArabicCharacters(rawSku)) {
      continue;
    }

    // Purge SYP-leaked absurd quantities (e.g. 15000, 18000)
    if (
      isCorruptedInventoryQuantity(rawItem.producedUnits) ||
      isCorruptedInventoryQuantity(rawItem.soldUnits)
    ) {
      continue;
    }

    const standardizedSku = standardizeLegacyOrCustomSku(rawSku, {
      lineId: rawItem.lineId,
      categoryEn: `${rawItem.categoryEn ?? ''} ${rawItem.nameEn ?? ''}`,
    });

    const cleanItem: ErpModelStockItem = {
      ...rawItem,
      sku: standardizedSku,
      producedUnits: Math.max(0, Math.round(Number(rawItem.producedUnits) || 0)),
      soldUnits: Math.max(0, Math.round(Number(rawItem.soldUnits) || 0)),
      returnedUnits: Math.max(0, Math.round(Number(rawItem.returnedUnits) || 0)),
    };

    const existing = dedupedBySku.get(standardizedSku);
    if (existing) {
      const existingWasLegacy = !isValidStandardizedSku(rawSku);
      const currentIsStandard = isValidStandardizedSku(rawSku);
      if (currentIsStandard && !existingWasLegacy) {
        if (cleanItem.producedUnits > existing.producedUnits || cleanItem.soldUnits > existing.soldUnits) {
          dedupedBySku.set(standardizedSku, cleanItem);
        }
      } else if (currentIsStandard && existingWasLegacy) {
        dedupedBySku.set(standardizedSku, cleanItem);
      }
      continue;
    }

    if ((normAr && seenNamesAr.has(normAr)) || (normEn && seenNamesEn.has(normEn))) {
      continue;
    }

    dedupedBySku.set(standardizedSku, cleanItem);
    if (normAr) seenNamesAr.add(normAr);
    if (normEn) seenNamesEn.add(normEn);
  }

  return Array.from(dedupedBySku.values());
}

export function sanitizeSalesBreakdownList(
  items: SalesModelSlice[] | undefined
): SalesModelSlice[] {
  if (!Array.isArray(items)) return [];
  const bySku = new Map<string, SalesModelSlice>();

  for (const slice of items) {
    if (!slice || typeof slice !== 'object') continue;
    const rawSku = String(slice.sku ?? '').trim();
    if (
      !rawSku ||
      hasArabicCharacters(rawSku) ||
      isNonProductInventoryRow(rawSku, `${slice.nameAr ?? ''} ${slice.nameEn ?? ''}`) ||
      isCorruptedInventoryQuantity(slice.soldUnits)
    ) {
      continue;
    }
    const standardizedSku = standardizeLegacyOrCustomSku(rawSku, {
      categoryEn: `${slice.nameEn ?? ''} ${slice.nameAr ?? ''}`,
    });
    const cleanSlice: SalesModelSlice = {
      ...slice,
      sku: standardizedSku,
    };
    const existing = bySku.get(standardizedSku);
    if (!existing) {
      bySku.set(standardizedSku, cleanSlice);
    } else if (isValidStandardizedSku(rawSku)) {
      bySku.set(standardizedSku, cleanSlice);
    }
  }

  return Array.from(bySku.values());
}

/**
 * Clean clothing-only baseline SKUs initialized to 0 produced / 0 sold for new cycles (e.g. December 2026).
 */
export function createZeroClothingInventoryModels(): ErpModelStockItem[] {
  return sanitizeModelsInventoryList(NOVEMBER_2026_MODELS).map((model) => ({
    ...model,
    producedUnits: 0,
    soldUnits: 0,
    uncollectedUsd: 0,
    shippingPackagingUsd: 0,
    saleDate: undefined,
    soldAmountUsd: undefined,
    netProfitUsd: undefined,
  }));
}

export function createDecember2026CleanCycle(): ErpMonthCycle {
  return {
    id: '2026-12',
    monthKey: '2026-12',
    monthIndex: 12,
    year: 2026,
    isActiveCycle: true,
    exchangeRateSyp: EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: 15,
    retailMarginPct: 30,
    fixedOverheadTotalUsd: 0,
    employeeCount: 0,
    overheadBreakdown: [],
    salesByModelBreakdown: [],
    syncedSourceLabel: 'Cloud Firestore',
    linesSummary: createZeroLineSummaries(),
    modelsInventory: createZeroClothingInventoryModels(),
  };
}

export function cycleHasSavedData(cycle: ErpMonthCycle | null | undefined): boolean {
  if (!cycle) return false;
  const cleanModels = sanitizeModelsInventoryList(cycle.modelsInventory);
  if (cleanModels.some((m) => m.producedUnits > 0 || m.soldUnits > 0 || m.uncollectedUsd > 0)) {
    return true;
  }
  if (cycle.fixedOverheadTotalUsd > 0) return true;
  if ((cycle.monthlySummarySalesUsd ?? 0) > 0) return true;
  if ((cycle.monthlySyncedSoldUnits ?? 0) > 0) return true;
  if (cycle.linesSummary.some((l) => l.producedUnits > 0 || l.soldUnits > 0 || l.realizedSalesUsd > 0)) {
    return true;
  }
  return Boolean(cycle.lastSyncedAt && cycle.monthKey !== '2026-12');
}

export function loadSingleMonthCycleFromLocalStorage(
  monthKeyInput: string
): ErpMonthCycle | null {
  const { monthKey, year, monthIndex } = parseMonthKeyParts(monthKeyInput);
  try {
    const raw = window.localStorage.getItem(getMonthCycleStorageKey(monthKey));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ErpMonthCycle> | null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const base =
          monthKey === '2026-12'
            ? createDecember2026CleanCycle()
            : createEmptyZeroErpCycle(monthKey);
        const rawModels = Array.isArray(parsed.modelsInventory)
          ? parsed.modelsInventory
          : [];
        const cleanedModels = sanitizeModelsInventoryList(rawModels);
        const hadNonProductOrDuplicateRows = rawModels.length !== cleanedModels.length;
        const hadLegacySkus = rawModels.some(
          (m) => m && (!isValidStandardizedSku(m.sku) || hasArabicCharacters(m.sku))
        );
        const wasSheetPolluted =
          typeof parsed.syncedSourceLabel === 'string' &&
          parsed.syncedSourceLabel.toLowerCase().includes('google sheets');

        if (monthKey === '2026-12' && (wasSheetPolluted || cleanedModels.length === 0)) {
          const cleanDec = createDecember2026CleanCycle();
          saveSingleMonthCycleToLocalStorage(cleanDec);
          return cleanDec;
        }

        const rawSlices = Array.isArray(parsed.salesByModelBreakdown)
          ? parsed.salesByModelBreakdown
          : [];
        const cleanedSlices = sanitizeSalesBreakdownList(rawSlices);
        const hadDirtySlices =
          rawSlices.length !== cleanedSlices.length ||
          rawSlices.some((s) => s && !isValidStandardizedSku(s.sku));

        const cleanedLines =
          Array.isArray(parsed.linesSummary) && parsed.linesSummary.length > 0
            ? hadNonProductOrDuplicateRows || hadLegacySkus
              ? recomputeLinesFromModels(
                  normalizeToFourLinesSummary(parsed.linesSummary),
                  cleanedModels,
                  parsed.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP
                )
              : normalizeToFourLinesSummary(parsed.linesSummary)
            : base.linesSummary;

        const normalizedLoaded: ErpMonthCycle = {
          ...base,
          ...parsed,
          id: monthKey,
          monthKey,
          year,
          monthIndex,
          linesSummary: cleanedLines,
          modelsInventory: cleanedModels,
          overheadBreakdown: sanitizeOverheadBreakdown(
            Array.isArray(parsed.overheadBreakdown) ? parsed.overheadBreakdown : []
          ),
          salesByModelBreakdown: cleanedSlices,
        };

        if (hadNonProductOrDuplicateRows || hadLegacySkus || hadDirtySlices) {
          saveSingleMonthCycleToLocalStorage(normalizedLoaded);
        }

        return normalizedLoaded;
      }
    }

    // Migrate ONLY November 2026 if a legacy monolithic array exists; never copy legacy cloned Dec/Jan-Oct months
    if (monthKey === '2026-11') {
      const legacyRaw = window.localStorage.getItem(ERP_CYCLES_STORAGE_KEY);
      if (legacyRaw) {
        const legacyList = JSON.parse(legacyRaw);
        if (Array.isArray(legacyList)) {
          const novLegacy = legacyList.find(
            (c: Partial<ErpMonthCycle>) => c?.monthKey === '2026-11'
          ) as Partial<ErpMonthCycle> | undefined;
          if (novLegacy) {
            const migrated: ErpMonthCycle = {
              ...createNovember2026SeedCycle(),
              ...novLegacy,
              id: '2026-11',
              monthKey: '2026-11',
              year: 2026,
              monthIndex: 11,
              modelsInventory: sanitizeModelsInventoryList(
                Array.isArray(novLegacy.modelsInventory)
                  ? novLegacy.modelsInventory
                  : NOVEMBER_2026_MODELS
              ),
            };
            saveSingleMonthCycleToLocalStorage(migrated);
            return migrated;
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function saveSingleMonthCycleToLocalStorage(cycle: ErpMonthCycle): void {
  const { monthKey, year, monthIndex } = parseMonthKeyParts(cycle.monthKey || cycle.id);
  const normalized: ErpMonthCycle = {
    ...cycle,
    id: monthKey,
    monthKey,
    year,
    monthIndex,
    linesSummary: normalizeToFourLinesSummary(cycle.linesSummary),
    modelsInventory: sanitizeModelsInventoryList(cycle.modelsInventory),
    salesByModelBreakdown: sanitizeSalesBreakdownList(cycle.salesByModelBreakdown),
  };
  try {
    window.localStorage.setItem(
      getMonthCycleStorageKey(monthKey),
      JSON.stringify(normalized)
    );
  } catch {
    // Ignore storage quota
  }
}

export function resolveSingleMonthCycle(monthKeyInput: string): ErpMonthCycle {
  const { monthKey } = parseMonthKeyParts(monthKeyInput);
  const stored = loadSingleMonthCycleFromLocalStorage(monthKey);
  if (stored) return stored;
  if (monthKey === '2026-11') {
    const seedNov = createNovember2026SeedCycle();
    saveSingleMonthCycleToLocalStorage(seedNov);
    return seedNov;
  }
  if (monthKey === '2026-12') {
    const cleanDec = createDecember2026CleanCycle();
    saveSingleMonthCycleToLocalStorage(cleanDec);
    return cleanDec;
  }
  return createEmptyZeroErpCycle(monthKey);
}

export function clearAllSavedMonthCyclesFromLocalStorage(): void {
  try {
    window.localStorage.removeItem(ERP_CYCLES_STORAGE_KEY);
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(ERP_MONTH_CYCLE_STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage restrictions
  }
}

export function createInitialErpCycles(years: readonly number[] = ERP_SUPPORTED_YEARS): ErpMonthCycle[] {
  const all: ErpMonthCycle[] = [];
  for (const year of years) {
    for (const meta of getYearMonthLabels(year)) {
      all.push(resolveSingleMonthCycle(meta.monthKey));
    }
  }
  return all;
}

export function resetErpCyclesToOfficialNovember(years: readonly number[] = ERP_SUPPORTED_YEARS): ErpMonthCycle[] {
  clearAllSavedMonthCyclesFromLocalStorage();
  const novSeed = createNovember2026SeedCycle();
  const decClean = createDecember2026CleanCycle();
  saveSingleMonthCycleToLocalStorage(novSeed);
  saveSingleMonthCycleToLocalStorage(decClean);
  const all: ErpMonthCycle[] = [];
  for (const year of years) {
    for (const meta of getYearMonthLabels(year)) {
      if (meta.monthKey === '2026-11') {
        all.push(novSeed);
      } else if (meta.monthKey === '2026-12') {
        all.push(decClean);
      } else {
        all.push(createEmptyZeroErpCycle(meta.monthKey));
      }
    }
  }
  return all;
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

export function getModelUnitShippingUsd(item: ErpModelStockItem): number {
  const val = Number(item.shippingPackagingUsd);
  if (!Number.isFinite(val) || val <= 0) return 0;
  return Math.min(10000, Math.round(val * 100) / 100);
}

export function computeModelNetProfitUsd(
  item: ErpModelStockItem,
  exchangeRateOld = EXCHANGE_RATE_OLD_SYP
): number {
  const unitCostUsd = item.unitCostUsd ?? sypToUsd(item.unitCostSyp, exchangeRateOld);
  const sellPriceUsd = item.unitPriceUsd ?? sypToUsd(item.retailPriceSyp, exchangeRateOld);
  const shippingPkgUsd = getModelUnitShippingUsd(item);
  return Math.round((sellPriceUsd - unitCostUsd - shippingPkgUsd) * item.soldUnits * 100) / 100;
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
      const shippingPkgUsd = getModelUnitShippingUsd(model);
      const remaining = Math.max(0, model.producedUnits - model.soldUnits);
      const netProfitUsd =
        Math.round((retailUsd - unitCostUsd - shippingPkgUsd) * model.soldUnits * 100) / 100;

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
      } else if ((ch === ',' || ch === ';') && !inQuotes) {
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
  const prodIdx = findCol(['units_produced', 'produced', 'منتج', 'الإنتاج', 'الكمية المنتجة']);
  const soldIdx = findCol(['units_sold', 'sold', 'مباع', 'الكمية المباعة', 'الكمية']);
  const costIdx = findCol(['cost', 'التكلفة', 'تكلفة']);
  const retailIdx = findCol(['retail', 'sell', 'price', 'سعر البيع', 'المفرق', 'السعر']);
  const nameIdx = findCol(['name', 'model', 'category', 'الموديل', 'المنتج', 'الاسم']);
  const lineIdx = findCol(['line', 'category', 'الخط', 'الفئة']);
  const salesTotalIdx = findCol(['total_sales', 'total sales', 'إجمالي المبيعات', 'المبيعات']);
  const profitTotalIdx = findCol(['net_profit', 'net profit', 'صافي الربح', 'الربح']);
  const shippingCostIdx = findCol(['shipping', 'packaging', 'تكلفة الشحن', 'شحن', 'تغليف']);

  if (skuIdx < 0 && nameIdx < 0) return baseCycle;

  const exRate = baseCycle.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
  const updatedModels = sanitizeModelsInventoryList(baseCycle.modelsInventory);
  let importedAny = false;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitRow(lines[i]);
    const rawName = (nameIdx >= 0 ? cols[nameIdx] : '') ?? '';
    const rawSkuCell = ((skuIdx >= 0 ? cols[skuIdx] : rawName) ?? '').trim();
    if (
      !rawSkuCell ||
      hasArabicCharacters(rawSkuCell) ||
      isNonProductInventoryRow(rawSkuCell, rawName)
    ) {
      continue;
    }

    const rawLineHint = lineIdx >= 0 ? cols[lineIdx] ?? '' : '';
    const rawSku = standardizeLegacyOrCustomSku(rawSkuCell, {
      categoryEn: `${rawName} ${rawLineHint}`,
    });

    const produced =
      prodIdx >= 0 ? Math.max(0, Math.round(parseErpNumber(cols[prodIdx]) ?? 0)) : undefined;
    const sold =
      soldIdx >= 0 ? Math.max(0, Math.round(parseErpNumber(cols[soldIdx]) ?? 0)) : undefined;
    if (
      isCorruptedInventoryQuantity(produced) ||
      isCorruptedInventoryQuantity(sold)
    ) {
      continue;
    }
    const costUsd = costIdx >= 0 ? parseCurrencyUsd(cols[costIdx], exRate) ?? 0 : 0;
    const retailUsd = retailIdx >= 0 ? parseCurrencyUsd(cols[retailIdx], exRate) ?? 0 : 0;
    const shippingUsd =
      shippingCostIdx >= 0
        ? Math.max(0, parseCurrencyUsd(cols[shippingCostIdx], exRate) ?? 0)
        : undefined;
    const totalSalesUsd = salesTotalIdx >= 0 ? parseCurrencyUsd(cols[salesTotalIdx], exRate) : null;
    const netProfitUsd = profitTotalIdx >= 0 ? parseCurrencyUsd(cols[profitTotalIdx], exRate) : null;

    const existingIdx = updatedModels.findIndex(
      (m) => m.sku.toUpperCase() === rawSku
    );
    importedAny = true;

    if (existingIdx >= 0) {
      const cur = updatedModels[existingIdx];
      const nextUnitCostSyp =
        costUsd > 0 ? Math.round(costUsd * exRate) : cur.unitCostSyp;
      const nextRetailSyp =
        retailUsd > 0 ? Math.round(retailUsd * exRate) : cur.retailPriceSyp;
      const nextSold = sold !== undefined ? sold : cur.soldUnits;
      const nextProduced =
        produced !== undefined
          ? Math.max(produced, nextSold)
          : Math.max(cur.producedUnits, nextSold);
      const nextShippingPkg =
        shippingUsd !== undefined ? shippingUsd : getModelUnitShippingUsd(cur);
      updatedModels[existingIdx] = {
        ...cur,
        producedUnits: nextProduced,
        soldUnits: nextSold,
        unitCostSyp: nextUnitCostSyp,
        wholesalePriceSyp:
          costUsd > 0 ? Math.round(nextUnitCostSyp * 1.15) : cur.wholesalePriceSyp,
        retailPriceSyp: nextRetailSyp,
        shippingPackagingUsd: nextShippingPkg,
        unitCostUsd: costUsd > 0 ? costUsd : cur.unitCostUsd,
        unitPriceUsd: retailUsd > 0 ? retailUsd : cur.unitPriceUsd,
        soldAmountUsd:
          totalSalesUsd !== null
            ? totalSalesUsd
            : retailUsd > 0
              ? Math.round(retailUsd * nextSold * 100) / 100
              : cur.soldAmountUsd,
        netProfitUsd:
          netProfitUsd !== null
            ? netProfitUsd
            : retailUsd > 0 && costUsd > 0
              ? Math.round((retailUsd - costUsd - nextShippingPkg) * nextSold * 100) / 100
              : cur.netProfitUsd,
      };
    } else {
      const label = (nameIdx >= 0 ? cols[nameIdx] : rawSku) || rawSku;
      const lineHint = lineIdx >= 0 ? cols[lineIdx] ?? '' : '';
      const lineId = detectLineIdFromHint(`${rawSku} ${label} ${lineHint}`);
      const effSold = sold ?? 0;
      const effProduced = produced !== undefined ? Math.max(produced, effSold) : effSold;
      const unitCostSyp = Math.round(costUsd * exRate);
      const retailPriceSyp = Math.round(retailUsd * exRate);
      const effShippingPkg = shippingUsd ?? 0;
      updatedModels.push({
        sku: rawSku,
        nameAr: label,
        nameEn: label,
        lineId,
        categoryEn: lineHint || ERP_LINE_META[lineId].en,
        fabricEn: 'Winter Atelier Blend',
        fabricAr: 'قماش أتيليه شتوي',
        sizeSummary: 'S–XL (Series)',
        producedUnits: effProduced,
        soldUnits: effSold,
        unitCostSyp,
        wholesalePriceSyp: Math.round(unitCostSyp * 1.15),
        retailPriceSyp,
        uncollectedUsd: 0,
        shippingPackagingUsd: effShippingPkg,
        unitCostUsd: costUsd > 0 ? costUsd : undefined,
        unitPriceUsd: retailUsd > 0 ? retailUsd : undefined,
        soldAmountUsd:
          totalSalesUsd !== null
            ? totalSalesUsd
            : retailUsd > 0 && effSold > 0
              ? Math.round(retailUsd * effSold * 100) / 100
              : undefined,
        netProfitUsd:
          netProfitUsd !== null
            ? netProfitUsd
            : retailUsd > 0 && costUsd > 0 && effSold > 0
              ? Math.round((retailUsd - costUsd - effShippingPkg) * effSold * 100) / 100
              : undefined,
      });
    }
  }

  if (!importedAny) return baseCycle;

  const zeroOrExistingLines =
    baseCycle.linesSummary.length > 0 ? baseCycle.linesSummary : createZeroLineSummaries();
  const nextLines = recomputeLinesFromModels(zeroOrExistingLines, updatedModels, exRate);
  const slices: SalesModelSlice[] = updatedModels
    .filter((m) => m.soldUnits > 0)
    .sort((a, b) => b.soldUnits - a.soldUnits)
    .map((m, idx) => ({
      sku: m.sku,
      nameAr: m.nameAr,
      nameEn: m.nameEn,
      soldUnits: m.soldUnits,
      totalSalesUsd:
        m.soldAmountUsd ??
        Math.round(sypToUsd(m.retailPriceSyp, exRate) * m.soldUnits * 100) / 100,
      netProfitUsd:
        m.netProfitUsd ??
        Math.round(sypToUsd(m.retailPriceSyp - m.unitCostSyp, exRate) * m.soldUnits * 100) / 100,
      colorHex: MODEL_DONUT_PALETTE[idx % MODEL_DONUT_PALETTE.length],
    }));

  const nowIso = new Date().toISOString();
  return {
    ...baseCycle,
    isActiveCycle: true,
    monthlySyncedSoldUnits: updatedModels.reduce((s, m) => s + m.soldUnits, 0),
    monthlySummarySalesUsd: undefined,
    monthlySummaryProfitUsd: undefined,
    salesByModelBreakdown: slices,
    syncedSourceLabel: 'CSV/Excel Import',
    lastSyncedAt: nowIso,
    linesSummary: nextLines,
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
  { monthIndex: 1, tokens: ['كانون الثاني', 'يناير', 'january', 'jan', '-01'] },
  { monthIndex: 2, tokens: ['شباط', 'فبراير', 'february', 'feb', '-02'] },
  { monthIndex: 3, tokens: ['آذار', 'اذار', 'مارس', 'march', 'mar', '-03'] },
  { monthIndex: 4, tokens: ['نيسان', 'أبريل', 'ابريل', 'april', 'apr', '-04'] },
  { monthIndex: 5, tokens: ['أيار', 'ايار', 'مايو', 'may', '-05'] },
  { monthIndex: 6, tokens: ['حزيران', 'يونيو', 'june', 'jun', '-06'] },
  { monthIndex: 7, tokens: ['تموز', 'يوليو', 'july', 'jul', '-07'] },
  { monthIndex: 8, tokens: ['آب', 'اب', 'أغسطس', 'اغسطس', 'august', 'aug', '-08'] },
  { monthIndex: 9, tokens: ['أيلول', 'ايلول', 'سبتمبر', 'september', 'sep', '-09'] },
  { monthIndex: 10, tokens: ['تشرين الأول', 'تشرين الاول', 'أكتوبر', 'اكتوبر', 'october', 'oct', '-10'] },
  { monthIndex: 11, tokens: ['تشرين الثاني', 'نوفمبر', 'november', 'nov', '-11'] },
  { monthIndex: 12, tokens: ['كانون الأول', 'كانون الاول', 'ديسمبر', 'december', 'dec', '-12'] },
];

function matchRowYearMonth(
  rawMonth: string | undefined
): { monthKey: string | null; monthIndex: number | null; explicitYear: boolean } {
  if (!rawMonth) return { monthKey: null, monthIndex: null, explicitYear: false };
  const cleaned = normalizeErpDigits(rawMonth).trim().toLowerCase();
  if (!cleaned) return { monthKey: null, monthIndex: null, explicitYear: false };

  // Match YYYY-MM or YYYY/MM or YYYY-MM-DD first
  const isoMatch = cleaned.match(/(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    if (y >= 2024 && y <= 2040 && m >= 1 && m <= 12) {
      return {
        monthKey: `${y}-${String(m).padStart(2, '0')}`,
        monthIndex: m,
        explicitYear: true,
      };
    }
  }

  // Match DD/MM/YYYY or D-M-YYYY
  const dmyMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const rawYear = Number(dmyMatch[3]);
    const fullYear = rawYear < 100 ? 2000 + rawYear : rawYear;
    const m = second >= 1 && second <= 12 ? second : first >= 1 && first <= 12 ? first : null;
    if (m && fullYear >= 2024 && fullYear <= 2040) {
      return {
        monthKey: `${fullYear}-${String(m).padStart(2, '0')}`,
        monthIndex: m,
        explicitYear: true,
      };
    }
  }

  const explicitYearMatch = cleaned.match(/\b(202[4-9]|203\d|2040)\b/);
  const explicitYearVal = explicitYearMatch ? Number(explicitYearMatch[1]) : null;

  for (const entry of MONTH_TOKEN_MAP) {
    if (entry.tokens.some((tok) => cleaned.includes(tok))) {
      return {
        monthKey:
          explicitYearVal !== null
            ? `${explicitYearVal}-${String(entry.monthIndex).padStart(2, '0')}`
            : null,
        monthIndex: entry.monthIndex,
        explicitYear: explicitYearVal !== null,
      };
    }
  }

  const numMatch = cleaned.match(/^\d{1,2}$/);
  if (numMatch) {
    const val = Number(numMatch[0]);
    if (val >= 1 && val <= 12) {
      return { monthKey: null, monthIndex: val, explicitYear: false };
    }
  }
  return { monthKey: null, monthIndex: null, explicitYear: false };
}

function doesCellMatchTargetCycle(
  rawCell: string | undefined,
  targetCycle: ErpMonthCycle
): { isMatch: boolean; hasDateToken: boolean } {
  const parsed = matchRowYearMonth(rawCell);
  if (parsed.monthIndex === null) {
    return { isMatch: false, hasDateToken: false };
  }
  if (parsed.explicitYear && parsed.monthKey) {
    return {
      isMatch: parsed.monthKey === targetCycle.monthKey,
      hasDateToken: true,
    };
  }
  // Month name/number without explicit year applies only to matching monthIndex within 2026 baseline
  return {
    isMatch: parsed.monthIndex === targetCycle.monthIndex && targetCycle.year === 2026,
    hasDateToken: true,
  };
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
  if (v.includes('معطف') || v.includes('جاكيت') || v.includes('كبوت') || v.includes('coat') || v.includes('cot') || v.includes('جوخ')) return 'coats';
  if (v.includes('مخمل') || v.includes('سهر') || v.includes('velvet') || v.includes('فستان') || v.includes('dress') || v.includes('evening')) return 'velvet';
  if (v.includes('بلوز') || v.includes('كنز') || v.includes('قميص') || v.includes('بيجاما') || v.includes('مريح') || v.includes('blouse') || v.includes('top') || v.includes('sweater') || v.includes('lounge') || v.includes('pajama')) return 'tops';
  return 'jeans';
}

function recomputeLinesFromModels(
  baseLines: ErpLineSummary[],
  models: ErpModelStockItem[],
  exchangeRate: number
): ErpLineSummary[] {
  const normalizedBase = normalizeToFourLinesSummary(baseLines);
  return normalizedBase.map((line) => {
    const lineModels = models.filter(
      (m) => resolvePrimaryErpLineId(m.lineId) === line.lineId
    );
    if (lineModels.length === 0) return line;
    const producedUnits = lineModels.reduce((s, m) => s + m.producedUnits, 0);
    const soldUnits = lineModels.reduce((s, m) => s + m.soldUnits, 0);
    const uncollectedUsd = lineModels.reduce((s, m) => s + m.uncollectedUsd, 0);
    const modelDirectCostUsd = lineModels.reduce(
      (s, m) => s + sypToUsd(m.unitCostSyp, exchangeRate) * m.producedUnits,
      0
    );
    const hasManualFabricDirectCost =
      line.meters > 0 && (line.pricePerMeterUsd ?? 0) > 0;
    const directCostUsd = hasManualFabricDirectCost
      ? Math.round(line.meters * (line.pricePerMeterUsd ?? 0) * 100) / 100
      : line.directCostUsd > 0 && line.rolls > 0
        ? line.directCostUsd
        : Math.round(modelDirectCostUsd * 100) / 100;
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
          : computeModelNetProfitUsd(m, exchangeRate)),
      0
    );

    return {
      ...line,
      producedUnits,
      soldUnits,
      directCostUsd,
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
 * Parses Google Sheets tab "حساب المبيعات" STRICTLY for a SINGLE target month cycle.
 * Never mutates, copies into, or reads into other months.
 */
export function parseSalesTabRowsToSingleCycle(
  rows: string[][],
  targetCycle: ErpMonthCycle
): {
  cycle: ErpMonthCycle;
  updated: boolean;
  updatedModelsCount: number;
  matchedRowsCount: number;
} {
  if (rows.length < 2) {
    return { cycle: targetCycle, updated: false, updatedModelsCount: 0, matchedRowsCount: 0 };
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

  const colBHeader = headers[1] ?? '';
  const colAHeader = headers[0] ?? '';
  const hasColAShift =
    !colAHeader &&
    (colBHeader.includes('كود') ||
      colBHeader.includes('code') ||
      colBHeader.includes('sku') ||
      headers.length >= 12);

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

  const workingCycle: ErpMonthCycle = {
    ...targetCycle,
    linesSummary:
      targetCycle.linesSummary.length > 0
        ? targetCycle.linesSummary.map((l) => ({ ...l }))
        : createZeroLineSummaries(),
    modelsInventory: targetCycle.modelsInventory.map((m) => ({ ...m })),
  };

  const nowIso = new Date().toISOString();
  let summaryMatched = false;

  // Scan first to check whether left product rows carry explicit date/month tokens anywhere
  let sheetHasExplicitProductDates = false;
  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const rawDateCell = (rows[r]?.[dateIdx] ?? '').trim();
    if (matchRowYearMonth(rawDateCell).monthIndex !== null) {
      sheetHasExplicitProductDates = true;
      break;
    }
  }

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

  const skuAggMap = new Map<string, AggregatedSkuSale>();
  let colESoldTotal = 0;
  let matchedLeftRows = 0;

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cols = rows[r].map((c) => (c ?? '').trim());
    if (cols.every((c) => !c)) continue;

    const maybeRate = rateIdxHeader >= 0 ? parseErpNumber(cols[rateIdxHeader]) : null;
    const exRate =
      maybeRate && maybeRate > 100
        ? maybeRate
        : workingCycle.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;

    // 1) Right Monthly Summary columns L..Q -> ONLY if row month matches targetCycle!
    const rawSumMonth = cols[sumMonthIdx] ?? '';
    const sumMonthCheck = doesCellMatchTargetCycle(rawSumMonth, targetCycle);
    if (sumMonthCheck.isMatch) {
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
        workingCycle.monthlySummarySourceMonth = rawSumMonth;
        if (mSalesUsd !== null) workingCycle.monthlySummarySalesUsd = mSalesUsd;
        if (nProfitUsd !== null) workingCycle.monthlySummaryProfitUsd = nProfitUsd;
        if (oVisitors !== null && oVisitors >= 0) {
          workingCycle.monthlySummaryVisitors = Math.round(oVisitors);
        }
        if (pOrders !== null && pOrders >= 0) {
          workingCycle.monthlySummaryOrders = Math.round(pOrders);
        }
        if (qRepeat !== null && qRepeat >= 0) {
          workingCycle.monthlySummaryRepeatCustomers = Math.round(qRepeat);
        }
        workingCycle.isActiveCycle = true;
        workingCycle.syncedSourceLabel = 'Google Sheets (حساب المبيعات)';
        workingCycle.lastSyncedAt = nowIso;
        summaryMatched = true;
      }
    }

    // 2) Left Per-Product Sales Rows (B..I)
    const rawSkuCell = (cols[skuIdx] ?? '').trim();
    const rawDateCell = (cols[dateIdx] ?? '').trim();
    const rawNameCell = (cols[nameIdx] ?? '').trim();

    if (
      !rawSkuCell ||
      hasArabicCharacters(rawSkuCell) ||
      isNonProductInventoryRow(rawSkuCell, `${rawDateCell} ${rawNameCell}`)
    ) {
      continue;
    }

    const normalizedSku = standardizeLegacyOrCustomSku(rawSkuCell, {
      categoryEn: `${rawNameCell} ${lineIdxHeader >= 0 ? cols[lineIdxHeader] ?? '' : ''}`,
    });

    // Strict isolation: if rows carry explicit dates, keep ONLY rows belonging to targetCycle
    if (sheetHasExplicitProductDates) {
      const dateCheck = doesCellMatchTargetCycle(rawDateCell, targetCycle);
      if (!dateCheck.isMatch) {
        continue;
      }
    }

    const soldQty = parseErpNumber(cols[soldIdx]);
    const unitSellUsd = parseCurrencyUsd(cols[sellPriceIdx], exRate);
    const unitCostUsd = parseCurrencyUsd(cols[costIdx], exRate);
    const rowTotalSalesUsd = parseCurrencyUsd(cols[totalSalesIdx], exRate);
    const rowNetProfitUsd = parseCurrencyUsd(cols[netProfitIdx], exRate);
    const rowProducedOpt =
      prodIdxHeader >= 0 && prodIdxHeader !== nameIdx ? parseErpNumber(cols[prodIdxHeader]) : null;

    if (
      isCorruptedInventoryQuantity(soldQty) ||
      isCorruptedInventoryQuantity(rowProducedOpt)
    ) {
      continue;
    }

    if (
      soldQty === null &&
      rowTotalSalesUsd === null &&
      unitSellUsd === null &&
      rowNetProfitUsd === null
    ) {
      continue;
    }

    matchedLeftRows += 1;
    const unitsSoldVal = soldQty !== null ? Math.max(0, Math.round(soldQty)) : 0;
    colESoldTotal += unitsSoldVal;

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

    const prev = skuAggMap.get(normalizedSku);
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
      skuAggMap.set(normalizedSku, {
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

  if (skuAggMap.size > 0) {
    const exRate = workingCycle.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    workingCycle.monthlySyncedSoldUnits = colESoldTotal;

    workingCycle.modelsInventory = workingCycle.modelsInventory.map((m) => ({
      ...m,
      soldUnits: 0,
      soldAmountUsd: undefined,
      netProfitUsd: undefined,
    }));

    const slices: SalesModelSlice[] = [];
    let colorCounter = 0;

    for (const agg of skuAggMap.values()) {
      const existingModelIdx = workingCycle.modelsInventory.findIndex(
        (m) =>
          m.sku.trim().toUpperCase() === agg.sku ||
          (agg.name &&
            (m.nameAr.trim() === agg.name.trim() ||
              m.nameEn.trim().toLowerCase() === agg.name.trim().toLowerCase()))
      );

      let displayNameAr = agg.name;
      let displayNameEn = agg.name;

      if (existingModelIdx >= 0) {
        const cur = workingCycle.modelsInventory[existingModelIdx];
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

        const curShippingPkg = getModelUnitShippingUsd(cur);
        const computedShippingAdjustedProfit =
          Math.round((agg.netProfitUsd - curShippingPkg * agg.soldUnits) * 100) / 100;

        workingCycle.modelsInventory[existingModelIdx] = {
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
          shippingPackagingUsd: curShippingPkg,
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
          netProfitUsd: computedShippingAdjustedProfit,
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

        workingCycle.modelsInventory.push({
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

    slices.sort((a, b) => b.soldUnits - a.soldUnits);
    workingCycle.salesByModelBreakdown = slices.map((s, idx) => ({
      ...s,
      colorHex: MODEL_DONUT_PALETTE[idx % MODEL_DONUT_PALETTE.length],
    }));

    workingCycle.linesSummary = recomputeLinesFromModels(
      workingCycle.linesSummary,
      workingCycle.modelsInventory,
      exRate
    );
    workingCycle.isActiveCycle = true;
    workingCycle.syncedSourceLabel = 'Google Sheets (حساب المبيعات)';
    workingCycle.lastSyncedAt = nowIso;
  }

  return {
    cycle: workingCycle,
    updated: summaryMatched || updatedModelsCount > 0,
    updatedModelsCount,
    matchedRowsCount: matchedLeftRows + (summaryMatched ? 1 : 0),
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

export function applyOverheadToSingleCycle(
  cycle: ErpMonthCycle,
  overheadResult: {
    overheadBreakdown: OverheadCategory[];
    totalMonthlyUsd: number;
    employeeCount: number;
  },
  syncedAt = new Date().toISOString()
): ErpMonthCycle {
  const baseLines =
    cycle.linesSummary.length > 0 ? cycle.linesSummary : createZeroLineSummaries();
  const perLineOverhead =
    Math.round(
      (overheadResult.totalMonthlyUsd / Math.max(1, baseLines.length)) * 100
    ) / 100;

  return {
    ...cycle,
    isActiveCycle: true,
    fixedOverheadTotalUsd: overheadResult.totalMonthlyUsd,
    employeeCount: overheadResult.employeeCount,
    overheadBreakdown: overheadResult.overheadBreakdown,
    lastSyncedAt: syncedAt,
    linesSummary: baseLines.map((line) => ({
      ...line,
      fixedOverheadUsd: perLineOverhead,
    })),
  };
}

export function syncStorefrontPricesToSingleCycle(
  cycle: ErpMonthCycle,
  livePricesByCode: Record<string, { price: number }>
): ErpMonthCycle {
  const keys = Object.keys(livePricesByCode);
  if (keys.length === 0 || cycle.modelsInventory.length === 0) return cycle;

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
}
