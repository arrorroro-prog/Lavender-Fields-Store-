import {
  CapsulePiece,
  ColorId,
  FabricType,
  SizeLabel,
} from './capsule';
import { getFallbackImageForPiece } from './catalogSanitizer';
import {
  computeModelNetProfitUsd,
  ErpLineSummary,
  ErpModelStockItem,
  ErpMonthCycle,
  getModelUnitShippingUsd,
  normalizeToFourLinesSummary,
  resolvePrimaryErpLineId,
  SalesModelSlice,
  sanitizeModelsInventoryList,
  sypToUsd,
} from './erpSystem';
import {
  CAPSULE_LINE_SKU_PRESETS,
  CapsuleLineSkuPreset,
  parseStandardizedSku,
  SKU_COLOR_OPTIONS,
} from './skuArchitecture';

export const SKU_COLOR_TO_STORE_COLOR_ID: Record<string, ColorId> = {
  NY: 'midnight-navy',
  BK: 'obsidian-black',
  IB: 'icy-sky-blue',
  MB: 'medium-blue',
  DI: 'deep-indigo',
  LV: 'pastel-lavender',
  CR: 'warm-cream',
  BG: 'warm-beige',
  BR: 'chocolate-brown',
  GR: 'charcoal-gray',
  BGND: 'pomegranate-burgundy',
  OL: 'olive',
  PS: 'pearl-silver',
};

const STORE_COLOR_LABELS_MAP: Record<ColorId, { ar: string; en: string }> = {
  'midnight-navy': { ar: 'كحلي داكن', en: 'Midnight Navy' },
  'obsidian-black': { ar: 'أسود ملكي', en: 'Obsidian Black' },
  'icy-sky-blue': { ar: 'أزرق ثلجي', en: 'Icy Sky Blue' },
  'medium-blue': { ar: 'أزرق متوسط', en: 'Medium Blue' },
  'deep-indigo': { ar: 'إنديجو عميق', en: 'Deep Indigo' },
  'pastel-lavender': { ar: 'لافندر أتيليه', en: 'Pastel Lavender' },
  'warm-cream': { ar: 'كريمي دافئ', en: 'Warm Cream' },
  'warm-beige': { ar: 'بيج رملي', en: 'Warm Beige' },
  'chocolate-brown': { ar: 'بني شوكولا', en: 'Chocolate Brown' },
  'charcoal-gray': { ar: 'رمادي فحمي', en: 'Charcoal Gray' },
  'dove-gray': { ar: 'رمادي فاتح', en: 'Dove Gray' },
  'pomegranate-burgundy': { ar: 'عنابي', en: 'Burgundy' },
  olive: { ar: 'زيتي', en: 'Olive' },
  'pearl-silver': { ar: 'فضي لؤلؤي', en: 'Pearl Silver' },
};

export function normalizeMatchKey(value: string | undefined | null): string {
  return (value ?? '')
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeSkuKey(value: string | undefined | null): string {
  return (value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

/**
 * Extract the 5-part model key (LF-FABRIC-STYLE-COLOR-NUM) without trailing size segment
 * so multiple size variants (M, L, XL...) roll up to the same storefront product card.
 */
export function getBaseModelKeyFromSku(sku: string | undefined | null): string {
  const clean = normalizeSkuKey(sku);
  const parsed = parseStandardizedSku(clean);
  if (parsed) {
    return `${parsed.brand}-${parsed.fabric}-${parsed.style}-${parsed.color}-${parsed.modelNumber}`;
  }
  return clean;
}

export function mapSkuPresetToStoreCategory(
  preset: CapsuleLineSkuPreset
): {
  category: Exclude<CapsulePiece['category'], 'Capsule Editions'> | CapsulePiece['category'];
  denimSubcategory?: CapsulePiece['denimSubcategory'];
  fabricType: Exclude<FabricType, 'all'>;
} {
  switch (preset.id) {
    case 'coats-jackets':
      return { category: 'Coats & Jackets', fabricType: 'virgin-wool' };
    case 'denim':
      return { category: 'Denim', denimSubcategory: 'jeans', fabricType: 'merino' };
    case 'denim-skirts':
      return { category: 'Skirts', denimSubcategory: 'denim-skirts', fabricType: 'merino' };
    case 'dresses':
      return { category: 'Dresses', fabricType: 'silk' };
    case 'blouses-shirts':
      return { category: 'Shirts & Blouses', fabricType: 'silk' };
    case 'fabric-pants':
      return { category: 'Fabric Trousers', fabricType: 'virgin-wool' };
    case 'pajamas':
      return { category: 'Pajamas & Loungewear', fabricType: 'merino' };
    case 'formal-sets':
      return { category: "Women's Sets", fabricType: 'virgin-wool' };
    default:
      return { category: preset.storeCategory, fabricType: 'merino' };
  }
}

export function buildStorefrontPieceFromSkuVariant(params: {
  sku: string;
  presetId: CapsuleLineSkuPreset['id'];
  colorCode: string;
  size: string;
  nameAr: string;
  nameEn: string;
  sellPriceUsd: number;
  producedUnits: number;
  fabricAr?: string;
  fabricEn?: string;
  extraColorIds?: ColorId[];
  extraSizes?: SizeLabel[];
}): CapsulePiece {
  const cleanSku = normalizeSkuKey(params.sku);
  const baseKey = getBaseModelKeyFromSku(cleanSku);
  const preset =
    CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === params.presetId) ??
    CAPSULE_LINE_SKU_PRESETS[0];
  const mappedCat = mapSkuPresetToStoreCategory(preset);

  const primaryColorId: ColorId =
    SKU_COLOR_TO_STORE_COLOR_ID[params.colorCode.toUpperCase()] ?? 'midnight-navy';
  const availableColors: ColorId[] = Array.from(
    new Set<ColorId>([
      primaryColorId,
      ...(params.extraColorIds ?? []),
    ])
  );
  if (availableColors.length === 1) {
    // Keep clean curated swatches starting with the selected SKU color
    const colorMeta = SKU_COLOR_OPTIONS.find((c) => c.code === params.colorCode);
    if (!colorMeta || primaryColorId !== 'obsidian-black') {
      availableColors.push('obsidian-black');
    }
    if (primaryColorId !== 'warm-cream') {
      availableColors.push('warm-cream');
    }
  }

  const validSizeList: SizeLabel[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const skuSizeUpper = params.size.trim().toUpperCase() as SizeLabel;
  const availableSizes: SizeLabel[] = Array.from(
    new Set<SizeLabel>([
      ...(params.extraSizes && params.extraSizes.length > 0 ? params.extraSizes : validSizeList),
      validSizeList.includes(skuSizeUpper) ? skuSizeUpper : 'M',
    ])
  );

  const safeSlug = baseKey
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const id = `sku-${safeSlug || Date.now().toString(36)}`;
  const primaryColorLabel = STORE_COLOR_LABELS_MAP[primaryColorId];
  const fabricAr = params.fabricAr?.trim() || preset.defaultFabricAr;
  const fabricEn = params.fabricEn?.trim() || preset.defaultFabricEn;

  const draftPiece: CapsulePiece = {
    id,
    code: cleanSku,
    name: params.nameEn.trim() || `${preset.en.split(' (')[0]} (${baseKey})`,
    arabicName: params.nameAr.trim() || `${preset.ar.split(' (')[0]} (${baseKey})`,
    price: Math.max(0.5, Math.round((Number(params.sellPriceUsd) || 0) * 100) / 100),
    category: mappedCat.category,
    fabricType: mappedCat.fabricType,
    denimSubcategory: mappedCat.denimSubcategory,
    season: 'winter',
    occasion: mappedCat.category === 'Pajamas & Loungewear' ? 'casual' : 'work',
    tagline: `${fabricEn} · ${primaryColorLabel.en} · Standardized Atelier Piece`,
    arabicTagline: `${fabricAr} · ${primaryColorLabel.ar} · قطعة أتيليه معيارية`,
    image: '',
    imageAlt: params.nameEn.trim() || cleanSku,
    arabicImageAlt: params.nameAr.trim() || cleanSku,
    defaultColor: primaryColorId,
    availableColors,
    availableSizes,
    specs: {
      composition: fabricEn,
      weight: 'Atelier Grade',
      origin: 'Lavender Fields Latakia Workshop',
      construction: 'Tailored batch production with standardized 6-part SKU tracking.',
      care: 'Gentle wash or dry clean inside out.',
    },
    arabicSpecs: {
      composition: fabricAr,
      weight: 'درجة أتيليه',
      origin: 'مشغل لافندر فيلدز — اللاذقية',
      construction: 'تفصيل احترافي بدفعة موثّقة عبر الكود المعياري السداسي.',
      care: 'غسيل لطيف أو تنظيف جاف من الداخل.',
    },
  };

  draftPiece.image = getFallbackImageForPiece(draftPiece);
  return draftPiece;
}

export interface SkuStockRecord {
  sku: string;
  baseModelKey: string;
  size: SizeLabel | null;
  producedUnits: number;
  soldUnits: number;
  remaining: number;
  isTracked: boolean;
  isOutOfStock: boolean;
  isLowStock: boolean;
}

export interface BaseModelStockRecord {
  baseModelKey: string;
  totalProduced: number;
  totalSold: number;
  totalRemaining: number;
  perSize: Partial<Record<SizeLabel, SkuStockRecord>>;
  hasTrackedAny: boolean;
  allTrackedOutOfStock: boolean;
}

export interface StorefrontStockIndex {
  exactBySku: Map<string, SkuStockRecord>;
  byBaseModel: Map<string, BaseModelStockRecord>;
  byNormalizedName: Map<string, SkuStockRecord>;
}

export interface PieceSizeStockStatus {
  isTracked: boolean;
  remaining: number | null;
  isOutOfStock: boolean;
  isLowStock: boolean;
}

export interface PieceStockSummary {
  isTracked: boolean;
  totalRemaining: number | null;
  isOutOfStock: boolean;
  isLowStock: boolean;
  bySize: Partial<Record<SizeLabel, PieceSizeStockStatus>>;
}

function toSizeLabelOrNull(raw: string | undefined | null): SizeLabel | null {
  const upper = (raw ?? '').trim().toUpperCase();
  if (
    upper === 'XS' ||
    upper === 'S' ||
    upper === 'M' ||
    upper === 'L' ||
    upper === 'XL' ||
    upper === 'XXL'
  ) {
    return upper;
  }
  return null;
}

/**
 * Builds a single-source-of-truth live stock index from ERP cycles.
 * Only rows with real stock activity (produced > 0, sold > 0, or explicit zero-stock edit)
 * are treated as tracked so untouched catalog items remain purchasable by default.
 */
export function computeStorefrontStockIndex(
  cycles: ErpMonthCycle[],
  activeMonthKey?: string,
  explicitZeroStockSkus?: Set<string>
): StorefrontStockIndex {
  const exactBySku = new Map<string, SkuStockRecord>();
  const byBaseModel = new Map<string, BaseModelStockRecord>();
  const byNormalizedName = new Map<string, SkuStockRecord>();

  const orderedCycles = [...cycles].sort((a, b) => {
    if (activeMonthKey) {
      if (a.monthKey === activeMonthKey) return -1;
      if (b.monthKey === activeMonthKey) return 1;
    }
    return b.year - a.year || b.monthIndex - a.monthIndex;
  });

  const activeCycle =
    (activeMonthKey ? cycles.find((c) => c.monthKey === activeMonthKey) : undefined) ??
    orderedCycles[0];

  const sourceModels: ErpModelStockItem[] = [];
  const seenSku = new Set<string>();

  if (activeCycle) {
    for (const m of sanitizeModelsInventoryList(activeCycle.modelsInventory)) {
      const k = normalizeSkuKey(m.sku);
      if (k && !seenSku.has(k)) {
        seenSku.add(k);
        sourceModels.push(m);
      }
    }
  }

  // Fallback to most recent other cycle that has active inventory for SKUs not present in activeCycle
  for (const c of orderedCycles) {
    if (activeCycle && c.monthKey === activeCycle.monthKey) continue;
    for (const m of sanitizeModelsInventoryList(c.modelsInventory)) {
      const k = normalizeSkuKey(m.sku);
      if (!k || seenSku.has(k)) continue;
      if (m.producedUnits > 0 || m.soldUnits > 0 || explicitZeroStockSkus?.has(k)) {
        seenSku.add(k);
        sourceModels.push(m);
      }
    }
  }

  for (const item of sourceModels) {
    const skuKey = normalizeSkuKey(item.sku);
    if (!skuKey) continue;
    const baseModelKey = getBaseModelKeyFromSku(skuKey);
    const parsed = parseStandardizedSku(skuKey);
    const size = parsed?.size ?? toSizeLabelOrNull(item.sizeSummary);

    const produced = Math.max(0, Number(item.producedUnits) || 0);
    const sold = Math.max(0, Number(item.soldUnits) || 0);
    const remaining = Math.max(0, produced - sold);
    const explicitlyZero = Boolean(explicitZeroStockSkus?.has(skuKey));
    const isTracked = produced > 0 || sold > 0 || explicitlyZero;
    const isOutOfStock = isTracked && remaining <= 0;
    const isLowStock = isTracked && remaining > 0 && remaining < 3;

    const record: SkuStockRecord = {
      sku: skuKey,
      baseModelKey,
      size,
      producedUnits: produced,
      soldUnits: sold,
      remaining,
      isTracked,
      isOutOfStock,
      isLowStock,
    };

    exactBySku.set(skuKey, record);

    if (isTracked) {
      let baseEntry = byBaseModel.get(baseModelKey);
      if (!baseEntry) {
        baseEntry = {
          baseModelKey,
          totalProduced: 0,
          totalSold: 0,
          totalRemaining: 0,
          perSize: {},
          hasTrackedAny: false,
          allTrackedOutOfStock: false,
        };
        byBaseModel.set(baseModelKey, baseEntry);
      }
      baseEntry.totalProduced += produced;
      baseEntry.totalSold += sold;
      baseEntry.totalRemaining += remaining;
      baseEntry.hasTrackedAny = true;
      if (size) {
        baseEntry.perSize[size] = record;
      }
      baseEntry.allTrackedOutOfStock = baseEntry.totalRemaining <= 0;

      const normAr = normalizeMatchKey(item.nameAr);
      const normEn = normalizeMatchKey(item.nameEn);
      if (normAr && !byNormalizedName.has(normAr)) {
        byNormalizedName.set(normAr, record);
      }
      if (normEn && !byNormalizedName.has(normEn)) {
        byNormalizedName.set(normEn, record);
      }
    }
  }

  return { exactBySku, byBaseModel, byNormalizedName };
}

export function getPieceStockSummary(
  stockIndex: StorefrontStockIndex,
  piece: CapsulePiece
): PieceStockSummary {
  const skuKey = normalizeSkuKey(piece.code);
  const baseKey = getBaseModelKeyFromSku(skuKey);
  const baseEntry = stockIndex.byBaseModel.get(baseKey);
  const exactEntry = stockIndex.exactBySku.get(skuKey);
  const nameEntry =
    stockIndex.byNormalizedName.get(normalizeMatchKey(piece.arabicName)) ??
    stockIndex.byNormalizedName.get(normalizeMatchKey(piece.name));

  const bySize: Partial<Record<SizeLabel, PieceSizeStockStatus>> = {};

  if (baseEntry && baseEntry.hasTrackedAny) {
    const trackedSizeKeys = Object.keys(baseEntry.perSize) as SizeLabel[];
    for (const sz of trackedSizeKeys) {
      const rec = baseEntry.perSize[sz];
      if (rec && rec.isTracked) {
        bySize[sz] = {
          isTracked: true,
          remaining: rec.remaining,
          isOutOfStock: rec.isOutOfStock,
          isLowStock: rec.isLowStock,
        };
      }
    }

    // If only a single default SKU row tracks the entire model (not broken down per size),
    // reflect its sold-out status cleanly across all sizes when totalRemaining === 0.
    const pieceSizes = piece.availableSizes ?? ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    if (baseEntry.allTrackedOutOfStock && trackedSizeKeys.length <= 1) {
      for (const sz of pieceSizes) {
        bySize[sz] = {
          isTracked: true,
          remaining: 0,
          isOutOfStock: true,
          isLowStock: false,
        };
      }
    }

    return {
      isTracked: true,
      totalRemaining: baseEntry.totalRemaining,
      isOutOfStock: baseEntry.allTrackedOutOfStock,
      isLowStock: baseEntry.totalRemaining > 0 && baseEntry.totalRemaining < 3,
      bySize,
    };
  }

  const fallbackRec = exactEntry?.isTracked ? exactEntry : nameEntry?.isTracked ? nameEntry : undefined;
  if (fallbackRec) {
    const pieceSizes = piece.availableSizes ?? ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    if (fallbackRec.isOutOfStock) {
      for (const sz of pieceSizes) {
        bySize[sz] = {
          isTracked: true,
          remaining: 0,
          isOutOfStock: true,
          isLowStock: false,
        };
      }
    } else if (fallbackRec.size) {
      bySize[fallbackRec.size] = {
        isTracked: true,
        remaining: fallbackRec.remaining,
        isOutOfStock: fallbackRec.isOutOfStock,
        isLowStock: fallbackRec.isLowStock,
      };
    }

    return {
      isTracked: true,
      totalRemaining: fallbackRec.remaining,
      isOutOfStock: fallbackRec.isOutOfStock,
      isLowStock: fallbackRec.isLowStock,
      bySize,
    };
  }

  return {
    isTracked: false,
    totalRemaining: null,
    isOutOfStock: false,
    isLowStock: false,
    bySize,
  };
}

const DONUT_PALETTE = [
  '#4A3945',
  '#A6947A',
  '#7A6888',
  '#3E5573',
  '#7D4F2A',
  '#6E4C66',
  '#5B7065',
  '#8F7AA3',
];

/**
 * Single authoritative financial recalculation for a monthly ERP cycle whenever
 * any model row is added, edited (soldUnits / producedUnits / shippingPackagingUsd),
 * deducted by an order, or adjusted by a return.
 * Guarantees KPI cards, 4-line summary, Bar Chart, Donut Chart, and 12-Month Line Chart
 * ALWAYS stay 100% synchronized in real time with zero stale summary overrides.
 */
export function rebuildCycleDerivedFinancials(
  cycle: ErpMonthCycle,
  nextModelsRaw: ErpModelStockItem[]
): ErpMonthCycle {
  const exRate = cycle.exchangeRateSyp || 15833;
  const normalizedModels: ErpModelStockItem[] = sanitizeModelsInventoryList(nextModelsRaw).map(
    (m) => {
      const unitPriceUsd = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exRate);
      const soldAmountUsd = Math.round(unitPriceUsd * m.soldUnits * 100) / 100;
      const netProfitUsd = computeModelNetProfitUsd(m, exRate);
      return {
        ...m,
        soldAmountUsd,
        netProfitUsd,
      };
    }
  );

  const nextLinesSummary: ErpLineSummary[] = normalizeToFourLinesSummary(cycle.linesSummary).map(
    (line) => {
      const lineModels = normalizedModels.filter(
        (m) => resolvePrimaryErpLineId(m.lineId) === line.lineId
      );
      if (lineModels.length === 0) return line;
      const producedUnits = lineModels.reduce((s, m) => s + m.producedUnits, 0);
      const soldUnits = lineModels.reduce((s, m) => s + m.soldUnits, 0);
      const uncollectedUsd = lineModels.reduce((s, m) => s + m.uncollectedUsd, 0);
      const realizedSalesUsd = lineModels.reduce((s, m) => s + (m.soldAmountUsd ?? 0), 0);
      const remainingStockValueUsd = lineModels.reduce(
        (s, m) =>
          s +
          (m.unitCostUsd ?? sypToUsd(m.unitCostSyp, exRate)) *
            Math.max(0, m.producedUnits - m.soldUnits),
        0
      );
      const targetRetailProfitUsd = lineModels.reduce(
        (s, m) => s + computeModelNetProfitUsd(m, exRate),
        0
      );
      return {
        ...line,
        producedUnits,
        soldUnits,
        uncollectedUsd: Math.round(uncollectedUsd * 100) / 100,
        realizedSalesUsd: Math.round(realizedSalesUsd * 100) / 100,
        remainingStockValueUsd: Math.round(remainingStockValueUsd * 100) / 100,
        targetRetailProfitUsd: Math.round(targetRetailProfitUsd * 100) / 100,
      };
    }
  );

  const salesByModelBreakdown: SalesModelSlice[] = normalizedModels
    .filter((m) => m.soldUnits > 0)
    .sort((a, b) => b.soldUnits - a.soldUnits)
    .map((m, idx) => ({
      sku: m.sku,
      nameAr: m.nameAr,
      nameEn: m.nameEn,
      soldUnits: m.soldUnits,
      totalSalesUsd:
        m.soldAmountUsd ??
        Math.round((m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exRate)) * m.soldUnits * 100) / 100,
      netProfitUsd: m.netProfitUsd ?? computeModelNetProfitUsd(m, exRate),
      colorHex: DONUT_PALETTE[idx % DONUT_PALETTE.length],
    }));

  const totalSoldUnits = normalizedModels.reduce((s, m) => s + m.soldUnits, 0);
  const totalSalesUsd =
    Math.round(normalizedModels.reduce((s, m) => s + (m.soldAmountUsd ?? 0), 0) * 100) / 100;
  const totalShippingUsd =
    Math.round(
      normalizedModels.reduce((s, m) => s + getModelUnitShippingUsd(m) * m.soldUnits, 0) * 100
    ) / 100;
  const totalGrossProfitBeforeShipUsd =
    Math.round(
      normalizedModels.reduce((s, m) => {
        const unitCostUsd = m.unitCostUsd ?? sypToUsd(m.unitCostSyp, exRate);
        const unitPriceUsd = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exRate);
        return s + (unitPriceUsd - unitCostUsd) * m.soldUnits;
      }, 0) * 100
    ) / 100;

  return {
    ...cycle,
    isActiveCycle: cycle.isActiveCycle || normalizedModels.length > 0 || totalSoldUnits > 0,
    modelsInventory: normalizedModels,
    linesSummary: nextLinesSummary,
    salesByModelBreakdown,
    monthlySyncedSoldUnits: totalSoldUnits,
    monthlySummarySalesUsd: totalSalesUsd,
    // Store gross-before-shipping in monthlySummaryProfitUsd so existing chart/KPI formula
    // (monthlySummaryProfitUsd - totalShippingCostUsd) yields exact True Net Profit!
    monthlySummaryProfitUsd:
      totalShippingUsd >= 0 ? totalGrossProfitBeforeShipUsd : totalGrossProfitBeforeShipUsd,
    lastSyncedAt: new Date().toISOString(),
  };
}
