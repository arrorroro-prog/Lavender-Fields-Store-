import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import {
  DEFAULT_SHIPPING_RATES,
  GovernorateShippingRate,
} from '../data/communitySupplyChain';
import {
  computeModelNetProfitUsd,
  createEmptyZeroErpCycle,
  ERP_LINE_META,
  ERP_SUPPORTED_YEARS,
  ErpCurrency,
  ErpLineId,
  ErpLineSummary,
  ErpModelStockItem,
  ErpMonthCycle,
  formatCurrencyAmount,
  FOUR_PRIMARY_LINE_IDS,
  getModelUnitShippingUsd,
  getYearMonthLabels,
  isNonProductInventoryRow,
  LOW_STOCK_THRESHOLD,
  normalizeToFourLinesSummary,
  parseCsvToMonthUpdates,
  parseMonthKeyParts,
  resolvePrimaryErpLineId,
  SalesModelSlice,
  sanitizeModelsInventoryList,
  sanitizeOverheadBreakdown,
  sypToUsd,
} from '../data/erpSystem';
import {
  buildStandardizedSku,
  CAPSULE_LINE_SKU_PRESETS,
  CapsuleLineSkuPreset,
  isValidStandardizedSku,
  SKU_COLOR_OPTIONS,
  SKU_MODEL_NUMBERS,
  SKU_SIZES,
  suggestStandardizedSkuFromLegacy,
} from '../data/skuArchitecture';
import { CapsulePiece } from '../data/capsule';
import {
  buildStorefrontPieceFromSkuVariant,
  getBaseModelKeyFromSku,
  rebuildCycleDerivedFinancials,
} from '../data/skuStoreBridge';
import { isValidGoogleSheetsInput } from '../data/sheetsCatalog';

interface WorkshopErpBiPanelProps {
  lang: Language;
  cycles: ErpMonthCycle[];
  activeMonthKey?: string;
  isAdminUser: boolean;
  isBusy: boolean;
  liveSheetUrl?: string;
  isSyncingSheet?: boolean;
  lastSheetSyncAt?: string;
  shippingRates?: GovernorateShippingRate[];
  onSaveAllShippingRates?: (
    rates: GovernorateShippingRate[]
  ) => Promise<{ ok: boolean; syncedToFirestore: boolean }>;
  onSelectMonthKey?: (monthKey: string) => void;
  onUpdateCycle: (updated: ErpMonthCycle) => void;
  onSyncActiveMonthToFirebase: (cycle: ErpMonthCycle) => Promise<void>;
  onResetDefaults: () => void;
  onSyncNow?: (overrideUrl?: string, targetMonthKey?: string) => Promise<void>;
  onLiveSheetUrlChange?: (nextUrl: string) => void;
  onMigrateAllProductsToCloud?: () => Promise<{
    ok: boolean;
    count: number;
    messageAr: string;
    messageEn: string;
  }>;
  isMigratingCatalogToCloud?: boolean;
  onCleanupDuplicateSkus?: () => Promise<{
    ok: boolean;
    messageAr: string;
    messageEn: string;
  }>;
  isCleaningDuplicates?: boolean;
  onCreateStorefrontProductFromSku?: (
    piece: CapsulePiece,
    stockItem: ErpModelStockItem,
    monthKey: string
  ) => void;
  onMarkExplicitZeroStockSku?: (sku: string, isZero: boolean) => void;
}

const LINE_ORDER: ErpLineId[] = FOUR_PRIMARY_LINE_IDS;

function aggregateAnnualCycle(cycles: ErpMonthCycle[], targetYear: number): ErpMonthCycle {
  const yearCycles = cycles
    .filter((c) => c.year === targetYear)
    .sort((a, b) => a.monthIndex - b.monthIndex);
  const referenceCycle =
    [...yearCycles]
      .reverse()
      .find(
        (c) =>
          (c.overheadBreakdown && c.overheadBreakdown.length > 0) ||
          (c.employeeCount ?? 0) > 0 ||
          c.modelsInventory.length > 0
      ) ?? yearCycles[0];

  const linesMap = new Map<ErpLineId, ErpLineSummary>();
  for (const lineId of LINE_ORDER) {
    linesMap.set(lineId, {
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
    });
  }

  for (const cycle of yearCycles) {
    for (const line of cycle.linesSummary) {
      const target = linesMap.get(resolvePrimaryErpLineId(line.lineId));
      if (!target) continue;
      target.rolls += line.rolls;
      target.meters += line.meters;
      target.producedUnits += line.producedUnits;
      target.directCostUsd = Math.round((target.directCostUsd + line.directCostUsd) * 100) / 100;
      target.fixedOverheadUsd =
        Math.round((target.fixedOverheadUsd + line.fixedOverheadUsd) * 100) / 100;
      target.soldUnits += line.soldUnits;
      target.realizedSalesUsd =
        Math.round((target.realizedSalesUsd + line.realizedSalesUsd) * 100) / 100;
      target.uncollectedUsd =
        Math.round((target.uncollectedUsd + line.uncollectedUsd) * 100) / 100;
      target.remainingStockValueUsd =
        Math.round((target.remainingStockValueUsd + line.remainingStockValueUsd) * 100) / 100;
      target.targetWholesaleProfitUsd =
        Math.round((target.targetWholesaleProfitUsd + line.targetWholesaleProfitUsd) * 100) / 100;
      target.targetRetailProfitUsd =
        Math.round((target.targetRetailProfitUsd + line.targetRetailProfitUsd) * 100) / 100;
    }
  }
  for (const line of linesMap.values()) {
    line.pricePerMeterUsd =
      line.meters > 0 && line.directCostUsd > 0
        ? Math.round((line.directCostUsd / line.meters) * 100) / 100
        : 0;
  }

  const modelsMap = new Map<string, ErpModelStockItem>();
  for (const cycle of yearCycles) {
    for (const item of sanitizeModelsInventoryList(cycle.modelsInventory)) {
      const existing = modelsMap.get(item.sku);
      if (!existing) {
        modelsMap.set(item.sku, { ...item });
      } else {
        existing.producedUnits += item.producedUnits;
        existing.soldUnits += item.soldUnits;
        existing.uncollectedUsd += item.uncollectedUsd;
        if (item.soldAmountUsd !== undefined) {
          existing.soldAmountUsd = Math.round(((existing.soldAmountUsd ?? 0) + item.soldAmountUsd) * 100) / 100;
        }
        if (item.netProfitUsd !== undefined) {
          existing.netProfitUsd = Math.round(((existing.netProfitUsd ?? 0) + item.netProfitUsd) * 100) / 100;
        }
        if (item.saleDate) {
          existing.saleDate = item.saleDate;
        }
      }
    }
  }

  const refModels = sanitizeModelsInventoryList(referenceCycle?.modelsInventory);
  const latestBySkuMap = new Map(refModels.map((m) => [m.sku, m]));

  const mergedModels = Array.from(modelsMap.values()).map((m) => {
    const latest = latestBySkuMap.get(m.sku);
    return latest
      ? {
          ...m,
          unitCostSyp: latest.unitCostSyp,
          wholesalePriceSyp: latest.wholesalePriceSyp,
          retailPriceSyp: latest.retailPriceSyp,
          shippingPackagingUsd:
            latest.shippingPackagingUsd ?? m.shippingPackagingUsd ?? 0,
        }
      : m;
  });

  const summarySalesCycles = yearCycles.filter((c) => c.monthlySummarySalesUsd !== undefined);
  const summaryProfitCycles = yearCycles.filter((c) => c.monthlySummaryProfitUsd !== undefined);
  const summaryVisitorsCycles = yearCycles.filter((c) => c.monthlySummaryVisitors !== undefined);
  const summaryOrdersCycles = yearCycles.filter((c) => c.monthlySummaryOrders !== undefined);
  const summaryRepeatCycles = yearCycles.filter((c) => c.monthlySummaryRepeatCustomers !== undefined);
  const summarySyncedSoldCycles = yearCycles.filter((c) => c.monthlySyncedSoldUnits !== undefined);

  const donutColors = ['#4A3945', '#A6947A', '#7A6888', '#3E5573', '#7D4F2A', '#6E4C66', '#5B7065', '#8F7AA3'];
  const exRate = referenceCycle?.exchangeRateSyp ?? 15833;
  const salesByModelBreakdown: SalesModelSlice[] = mergedModels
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
      colorHex: donutColors[idx % donutColors.length],
    }));

  const maxStaffInYear = yearCycles.reduce(
    (maxVal, c) => Math.max(maxVal, c.employeeCount ?? 0),
    0
  );

  return {
    id: `annual-${targetYear}`,
    monthKey: `${targetYear}-ALL`,
    monthIndex: 0,
    year: targetYear,
    isActiveCycle: yearCycles.some((c) => c.isActiveCycle),
    exchangeRateSyp: exRate,
    wholesaleMarginPct: referenceCycle?.wholesaleMarginPct ?? 0,
    retailMarginPct: referenceCycle?.retailMarginPct ?? 0,
    fixedOverheadTotalUsd: yearCycles.reduce(
      (sum, c) => sum + c.fixedOverheadTotalUsd,
      0
    ),
    employeeCount: maxStaffInYear,
    overheadBreakdown: referenceCycle?.overheadBreakdown ?? [],
    monthlySummarySalesUsd:
      summarySalesCycles.length > 0
        ? Math.round(summarySalesCycles.reduce((s, c) => s + (c.monthlySummarySalesUsd ?? 0), 0) * 100) / 100
        : undefined,
    monthlySummaryProfitUsd:
      summaryProfitCycles.length > 0
        ? Math.round(summaryProfitCycles.reduce((s, c) => s + (c.monthlySummaryProfitUsd ?? 0), 0) * 100) / 100
        : undefined,
    monthlySummaryVisitors:
      summaryVisitorsCycles.length > 0
        ? summaryVisitorsCycles.reduce((s, c) => s + (c.monthlySummaryVisitors ?? 0), 0)
        : undefined,
    monthlySummaryOrders:
      summaryOrdersCycles.length > 0
        ? summaryOrdersCycles.reduce((s, c) => s + (c.monthlySummaryOrders ?? 0), 0)
        : undefined,
    monthlySummaryRepeatCustomers:
      summaryRepeatCycles.length > 0
        ? summaryRepeatCycles.reduce((s, c) => s + (c.monthlySummaryRepeatCustomers ?? 0), 0)
        : undefined,
    monthlySyncedSoldUnits:
      summarySyncedSoldCycles.length > 0
        ? summarySyncedSoldCycles.reduce((s, c) => s + (c.monthlySyncedSoldUnits ?? 0), 0)
        : undefined,
    salesByModelBreakdown,
    syncedSourceLabel: referenceCycle?.syncedSourceLabel,
    lastSyncedAt: referenceCycle?.lastSyncedAt,
    linesSummary: LINE_ORDER.map((id) => linesMap.get(id)!),
    modelsInventory: mergedModels,
  };
}

const ARABIC_DONUT_MONTH_NAMES: Record<number, string> = {
  1: 'يناير',
  2: 'فبراير',
  3: 'مارس',
  4: 'أبريل',
  5: 'مايو',
  6: 'يونيو',
  7: 'يوليو',
  8: 'أغسطس',
  9: 'سبتمبر',
  10: 'أكتوبر',
  11: 'نوفمبر',
  12: 'ديسمبر',
};

export function WorkshopErpBiPanel({
  lang,
  cycles,
  activeMonthKey = '2026-11',
  isAdminUser,
  isBusy,
  liveSheetUrl = '',
  isSyncingSheet = false,
  lastSheetSyncAt,
  shippingRates,
  onSaveAllShippingRates,
  onSelectMonthKey,
  onUpdateCycle,
  onSyncActiveMonthToFirebase,
  onResetDefaults,
  onSyncNow,
  onLiveSheetUrlChange,
  onMigrateAllProductsToCloud,
  isMigratingCatalogToCloud = false,
  onCleanupDuplicateSkus,
  isCleaningDuplicates = false,
  onCreateStorefrontProductFromSku,
  onMarkExplicitZeroStockSku,
}: WorkshopErpBiPanelProps) {
  const isAr = lang === 'ar';
  const initialParsed = parseMonthKeyParts(activeMonthKey);
  const [selectedYear, setSelectedYear] = useState<number>(initialParsed.year);
  const [selectedTab, setSelectedTab] = useState<'annual' | string>(initialParsed.monthKey);
  const [currency, setCurrency] = useState<ErpCurrency>('USD');
  const [donutMode, setDonutMode] = useState<'sales' | 'overhead'>('sales');
  const [hoveredOverheadId, setHoveredOverheadId] = useState<string | null>(null);
  const [hoveredSalesSku, setHoveredSalesSku] = useState<string | null>(null);
  const [hoveredModelSku, setHoveredModelSku] = useState<string | null>(null);
  const [hoveredLineMonth, setHoveredLineMonth] = useState<number | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [sheetUrlDraft, setSheetUrlDraft] = useState<string>(liveSheetUrl);
  const [shippingDrafts, setShippingDrafts] = useState<GovernorateShippingRate[]>(() => {
    const source = shippingRates && shippingRates.length > 0 ? shippingRates : DEFAULT_SHIPPING_RATES;
    const byId = new Map(source.map((r) => [r.id, r]));
    return DEFAULT_SHIPPING_RATES.map((def) => byId.get(def.id) ?? { ...def });
  });
  const [savingShipping, setSavingShipping] = useState<boolean>(false);
  const [shippingNotice, setShippingNotice] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  // 6-Part Standardized SKU Builder State (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE])
  const [skuPresetId, setSkuPresetId] =
    useState<CapsuleLineSkuPreset['id']>('denim');
  const [skuFabric, setSkuFabric] = useState<string>('DN');
  const [skuStyle, setSkuStyle] = useState<string>('WD');
  const [skuColor, setSkuColor] = useState<string>('NY');
  const [skuModelNum, setSkuModelNum] = useState<string>('01');
  const [skuSize, setSkuSize] = useState<string>('M');
  const [customSkuInput, setCustomSkuInput] = useState<string>('LF-DN-WD-NY-01-M');
  const [newSkuNameAr, setNewSkuNameAr] = useState<string>('');
  const [newSkuNameEn, setNewSkuNameEn] = useState<string>('');
  const [newSkuCostUsd, setNewSkuCostUsd] = useState<number>(12);
  const [newSkuSellUsd, setNewSkuSellUsd] = useState<number>(24);
  const [newSkuShippingUsd, setNewSkuShippingUsd] = useState<number>(1.5);
  const [newSkuProduced, setNewSkuProduced] = useState<number>(12);
  const [editingSkuRowKey, setEditingSkuRowKey] = useState<string | null>(null);
  const [editingSkuDraft, setEditingSkuDraft] = useState<string>('');
  const [lineDrafts, setLineDrafts] = useState<
    Record<string, { rolls: number; meters: number; pricePerMeterUsd: number }>
  >({});
  const [hasUnsavedLineEdits, setHasUnsavedLineEdits] = useState<boolean>(false);
  const [isSavingLines, setIsSavingLines] = useState<boolean>(false);

  useEffect(() => {
    const source = shippingRates && shippingRates.length > 0 ? shippingRates : DEFAULT_SHIPPING_RATES;
    const byId = new Map(source.map((r) => [r.id, r]));
    setShippingDrafts(
      DEFAULT_SHIPPING_RATES.map((def) => byId.get(def.id) ?? { ...def })
    );
  }, [shippingRates]);

  useEffect(() => {
    if (liveSheetUrl) {
      setSheetUrlDraft(liveSheetUrl);
    }
  }, [liveSheetUrl]);

  useEffect(() => {
    if (activeMonthKey && selectedTab !== 'annual') {
      const parsed = parseMonthKeyParts(activeMonthKey);
      setSelectedYear(parsed.year);
      setSelectedTab(parsed.monthKey);
    }
  }, [activeMonthKey]);

  const yearMonthMetaList = useMemo(
    () => getYearMonthLabels(selectedYear),
    [selectedYear]
  );

  const sortedYearCycles = useMemo(
    () =>
      cycles
        .filter((c) => c.year === selectedYear)
        .sort((a, b) => a.monthIndex - b.monthIndex),
    [cycles, selectedYear]
  );

  const activeCycle = useMemo(() => {
    const rawCycle =
      selectedTab === 'annual'
        ? aggregateAnnualCycle(cycles, selectedYear)
        : (cycles.find((c) => c.monthKey === selectedTab) ??
          createEmptyZeroErpCycle(selectedTab));
    return {
      ...rawCycle,
      linesSummary: normalizeToFourLinesSummary(rawCycle.linesSummary),
      modelsInventory: sanitizeModelsInventoryList(rawCycle.modelsInventory),
    };
  }, [selectedTab, cycles, selectedYear]);

  useEffect(() => {
    setHasUnsavedLineEdits(false);
  }, [selectedTab, selectedYear]);

  useEffect(() => {
    if (hasUnsavedLineEdits) return;
    const nextDrafts: Record<
      string,
      { rolls: number; meters: number; pricePerMeterUsd: number }
    > = {};
    for (const line of activeCycle.linesSummary) {
      const derivedPrice =
        typeof line.pricePerMeterUsd === 'number' &&
        Number.isFinite(line.pricePerMeterUsd)
          ? line.pricePerMeterUsd
          : line.meters > 0 && line.directCostUsd > 0
            ? Math.round((line.directCostUsd / line.meters) * 100) / 100
            : 0;
      nextDrafts[line.lineId] = {
        rolls: line.rolls,
        meters: line.meters,
        pricePerMeterUsd: derivedPrice,
      };
    }
    setLineDrafts(nextDrafts);
  }, [activeCycle.monthKey, activeCycle.linesSummary, hasUnsavedLineEdits]);

  const activeOverheadList = useMemo(() => {
    return sanitizeOverheadBreakdown(activeCycle?.overheadBreakdown);
  }, [activeCycle]);

  const activeOverheadTotalUsd = useMemo(() => {
    if (activeCycle?.fixedOverheadTotalUsd && activeCycle.fixedOverheadTotalUsd > 0) {
      return Math.round(activeCycle.fixedOverheadTotalUsd * 100) / 100;
    }
    const sumFromList =
      Math.round(activeOverheadList.reduce((s, o) => s + o.amountUsd, 0) * 100) / 100;
    return sumFromList > 0 ? sumFromList : 0;
  }, [activeCycle, activeOverheadList]);

  const activeEmployeeCount = activeCycle?.employeeCount ?? 0;
  const effectiveSyncTimestamp =
    selectedTab === 'annual'
      ? lastSheetSyncAt || activeCycle?.lastSyncedAt
      : activeCycle?.lastSyncedAt;

  const exchangeRate = activeCycle?.exchangeRateSyp || 15833;
  const fmt = (usd: number) =>
    formatCurrencyAmount(usd, currency, lang, exchangeRate);

  // Totals across active view — ALWAYS computed live from modelsInventory when present
  const totals = useMemo(() => {
    const lines = activeCycle?.linesSummary ?? [];
    const models = sanitizeModelsInventoryList(activeCycle?.modelsInventory);
    const hasModels = models.length > 0;
    const hasModelSales = models.some((m) => m.soldUnits > 0);
    const producedUnits = hasModels
      ? models.reduce((s, m) => s + m.producedUnits, 0)
      : lines.reduce((s, l) => s + l.producedUnits, 0);
    const soldUnitsFromModels = models.reduce((s, m) => s + m.soldUnits, 0);
    const soldUnitsFromLines = lines.reduce((s, l) => s + l.soldUnits, 0);
    const soldUnits = hasModels
      ? soldUnitsFromModels
      : activeCycle?.salesByModelBreakdown && activeCycle.salesByModelBreakdown.length > 0
        ? activeCycle.salesByModelBreakdown.reduce((s, m) => s + m.soldUnits, 0)
        : soldUnitsFromLines;
    const rolls = lines.reduce((s, l) => s + l.rolls, 0);
    const meters = lines.reduce((s, l) => s + l.meters, 0);
    const directCostUsd = lines.reduce((s, l) => s + l.directCostUsd, 0);
    const fixedOverheadUsd = lines.reduce((s, l) => s + l.fixedOverheadUsd, 0);
    const lineSalesUsd = lines.reduce((s, l) => s + l.realizedSalesUsd, 0);
    const modelSalesUsd =
      Math.round(
        models.reduce((s, m) => {
          const sellUsd = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exchangeRate);
          return s + Math.round(sellUsd * m.soldUnits * 100) / 100;
        }, 0) * 100
      ) / 100;
    const realizedSalesUsd = hasModels
      ? modelSalesUsd
      : activeCycle?.monthlySummarySalesUsd !== undefined
        ? activeCycle.monthlySummarySalesUsd
        : lineSalesUsd;
    const modelsNetProfitUsd =
      Math.round(
        models.reduce(
          (s, m) => s + computeModelNetProfitUsd(m, exchangeRate),
          0
        ) * 100
      ) / 100;
    const totalShippingCostUsd =
      Math.round(
        models.reduce(
          (s, m) => s + getModelUnitShippingUsd(m) * m.soldUnits,
          0
        ) * 100
      ) / 100;
    const targetWholesaleProfitUsd = lines.reduce(
      (s, l) => s + l.targetWholesaleProfitUsd,
      0
    );
    const targetRetailProfitUsd = hasModels
      ? modelsNetProfitUsd
      : lines.reduce((s, l) => s + l.targetRetailProfitUsd, 0);
    const realizedProfitUsd = hasModels
      ? modelsNetProfitUsd
      : activeCycle?.monthlySummaryProfitUsd !== undefined
        ? Math.round((activeCycle.monthlySummaryProfitUsd - totalShippingCostUsd) * 100) / 100
        : targetRetailProfitUsd;
    const uncollectedUsd = hasModels
      ? Math.round(models.reduce((s, m) => s + m.uncollectedUsd, 0) * 100) / 100
      : lines.reduce((s, l) => s + l.uncollectedUsd, 0);
    const remainingStockValueUsd = hasModels
      ? Math.round(
          models.reduce((s, m) => {
            const costUsd = m.unitCostUsd ?? sypToUsd(m.unitCostSyp, exchangeRate);
            return s + costUsd * Math.max(0, m.producedUnits - m.soldUnits);
          }, 0) * 100
        ) / 100
      : lines.reduce((s, l) => s + l.remainingStockValueUsd, 0);
    const lowStockCount = models.filter(
      (m) => m.producedUnits > 0 && Math.max(0, m.producedUnits - m.soldUnits) < LOW_STOCK_THRESHOLD
    ).length;

    return {
      producedUnits,
      soldUnits,
      hasModelSales,
      rolls,
      meters,
      directCostUsd,
      fixedOverheadUsd,
      realizedSalesUsd,
      realizedProfitUsd,
      totalShippingCostUsd,
      uncollectedUsd,
      remainingStockValueUsd,
      targetWholesaleProfitUsd,
      targetRetailProfitUsd,
      lowStockCount,
    };
  }, [activeCycle, exchangeRate]);

  // Bar Chart data (Net Revenue, Shipping & Packaging Costs, True Net Profit per model)
  // Always prioritizes models with active sales so newly recorded sales appear immediately.
  const chartModels = useMemo(() => {
    const list = sanitizeModelsInventoryList(activeCycle?.modelsInventory)
      .slice()
      .sort((a, b) => b.soldUnits - a.soldUnits || b.producedUnits - a.producedUnits)
      .slice(0, 9);
    return list.map((m) => {
      const unitCostUsd =
        m.unitCostUsd ?? sypToUsd(m.unitCostSyp, exchangeRate);
      const retailUnitUsd =
        m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exchangeRate);
      const shippingUnitUsd = getModelUnitShippingUsd(m);
      const hasActualSales = m.soldUnits > 0;
      const basisUnits = hasActualSales ? m.soldUnits : m.producedUnits;
      const netRevenueUsd = hasActualSales
        ? Math.round(retailUnitUsd * m.soldUnits * 100) / 100
        : Math.round(retailUnitUsd * m.producedUnits * 100) / 100;
      const shippingCostUsd =
        Math.round(shippingUnitUsd * basisUnits * 100) / 100;
      const trueNetProfitUsd = Math.max(
        0,
        Math.round((retailUnitUsd - unitCostUsd - shippingUnitUsd) * basisUnits * 100) / 100
      );
      return {
        sku: m.sku,
        label: isAr ? m.nameAr : m.nameEn,
        netRevenueUsd,
        shippingCostUsd,
        trueNetProfitUsd,
      };
    });
  }, [activeCycle, exchangeRate, isAr]);

  const maxBarValueUsd = useMemo(
    () =>
      Math.max(
        100,
        ...chartModels.map((c) =>
          Math.max(c.netRevenueUsd, c.shippingCostUsd, c.trueNetProfitUsd)
        )
      ),
    [chartModels]
  );

  // 12-Month Trajectory Line Chart (Net Revenue, Shipping & Packaging Costs, True Net Profit)
  // Always calculates live from modelsInventory when a cycle has model rows.
  const monthlySeries = useMemo(
    () =>
      yearMonthMetaList.map((meta) => {
        const c = sortedYearCycles.find((item) => item.monthKey === meta.monthKey);
        const ex = c?.exchangeRateSyp || 15833;
        const cleanModels = sanitizeModelsInventoryList(c?.modelsInventory);
        const hasModels = cleanModels.length > 0;
        const produced = c
          ? hasModels
            ? cleanModels.reduce((s, m) => s + m.producedUnits, 0)
            : c.linesSummary.reduce((s, l) => s + l.producedUnits, 0)
          : 0;
        const modelsSalesUsd = cleanModels.reduce((s, m) => {
          const sellUsd = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, ex);
          return s + Math.round(sellUsd * m.soldUnits * 100) / 100;
        }, 0);
        const salesUsd = c
          ? hasModels
            ? modelsSalesUsd
            : (c.monthlySummarySalesUsd ??
              c.linesSummary.reduce((s, l) => s + l.realizedSalesUsd, 0))
          : 0;
        const shippingCostUsd = c
          ? Math.round(
              cleanModels.reduce(
                (s, m) => s + getModelUnitShippingUsd(m) * m.soldUnits,
                0
              ) * 100
            ) / 100
          : 0;
        const modelsNetProfit = cleanModels.reduce(
          (s, m) => s + computeModelNetProfitUsd(m, ex),
          0
        );
        const lineRetailProfit = c
          ? c.linesSummary.reduce((s, l) => s + l.targetRetailProfitUsd, 0)
          : 0;
        const netProfitUsd = c
          ? hasModels
            ? Math.round(modelsNetProfit * 100) / 100
            : c.monthlySummaryProfitUsd !== undefined
              ? Math.round((c.monthlySummaryProfitUsd - shippingCostUsd) * 100) / 100
              : Math.round(lineRetailProfit * 100) / 100
          : 0;
        return {
          monthIndex: meta.monthIndex,
          monthKey: meta.monthKey,
          shortLabel: isAr ? meta.ar : meta.shortEn,
          produced,
          salesUsd: Math.round(salesUsd * 100) / 100,
          shippingCostUsd,
          netProfitUsd: Math.max(0, netProfitUsd),
          isActive: c?.isActiveCycle ?? false,
        };
      }),
    [yearMonthMetaList, sortedYearCycles, isAr]
  );

  const handleModelStockChange = (
    sku: string,
    field: 'producedUnits' | 'soldUnits' | 'uncollectedUsd' | 'shippingPackagingUsd',
    rawVal: number
  ) => {
    if (!activeCycle || selectedTab === 'annual') return;
    const safeRaw = Number.isFinite(rawVal) ? rawVal : 0;
    const cleanVal =
      field === 'shippingPackagingUsd'
        ? Math.min(1000, Math.max(0, Math.round(safeRaw * 100) / 100))
        : field === 'uncollectedUsd'
          ? Math.max(0, Math.round(safeRaw * 100) / 100)
          : Math.min(1999, Math.max(0, Math.round(safeRaw)));

    let editedRemaining = 0;
    const nextModels = activeCycle.modelsInventory.map((item) => {
      if (item.sku !== sku) return item;
      const updated = { ...item, [field]: cleanVal };
      if (updated.soldUnits > updated.producedUnits) {
        updated.soldUnits = updated.producedUnits;
      }
      editedRemaining = Math.max(0, updated.producedUnits - updated.soldUnits);
      const nextProfitUsd = computeModelNetProfitUsd(updated, exchangeRate);
      const sellUsd = updated.unitPriceUsd ?? sypToUsd(updated.retailPriceSyp, exchangeRate);
      return {
        ...updated,
        soldAmountUsd: Math.round(sellUsd * updated.soldUnits * 100) / 100,
        netProfitUsd: nextProfitUsd,
      };
    });

    if (field === 'producedUnits' || field === 'soldUnits') {
      onMarkExplicitZeroStockSku?.(sku, editedRemaining <= 0);
    }

    const rebuiltCycle = rebuildCycleDerivedFinancials(activeCycle, nextModels);
    onUpdateCycle(rebuiltCycle);
    setLocalNotice(
      isAr
        ? field === 'shippingPackagingUsd'
          ? `تم تحديث تكلفة الشحن والتغليف لـ ${sku} وإعادة حساب صافي الربح والرسوم البيانية فوراً.`
          : editedRemaining <= 0
            ? `تم تحديث ${sku} (نفدت الكمية = 0) ومزامنته مع المتجر والرسوم البيانية فوراً.`
            : `تم تحديث مخزون ومبيعات ${sku} وإعادة حساب الأرباح والرسوم البيانية فوراً.`
        : field === 'shippingPackagingUsd'
          ? `Updated shipping/packaging cost for ${sku} — profits & charts refreshed live.`
          : editedRemaining <= 0
            ? `Updated ${sku} (Out of Stock = 0) — synced with storefront & live charts.`
            : `Updated ${sku} stock & sales — KPIs & charts refreshed live.`
    );
  };

  const handleLineDraftChange = (
    lineId: ErpLineId,
    field: 'rolls' | 'meters' | 'pricePerMeterUsd',
    rawVal: number
  ) => {
    if (selectedTab === 'annual') return;
    const safeVal = Number.isFinite(rawVal) ? rawVal : 0;
    const cleanVal =
      field === 'pricePerMeterUsd'
        ? Math.min(100000, Math.max(0, Math.round(safeVal * 100) / 100))
        : Math.min(1000000, Math.max(0, Math.round(safeVal)));

    setLineDrafts((prev) => {
      const currentLine = activeCycle.linesSummary.find((l) => l.lineId === lineId);
      const existing = prev[lineId] ?? {
        rolls: currentLine?.rolls ?? 0,
        meters: currentLine?.meters ?? 0,
        pricePerMeterUsd:
          currentLine?.pricePerMeterUsd ??
          (currentLine && currentLine.meters > 0 && currentLine.directCostUsd > 0
            ? Math.round((currentLine.directCostUsd / currentLine.meters) * 100) / 100
            : 0),
      };
      return {
        ...prev,
        [lineId]: {
          ...existing,
          [field]: cleanVal,
        },
      };
    });
    setHasUnsavedLineEdits(true);
    setLocalNotice(null);
  };

  const handleSaveProductionLines = async () => {
    if (!activeCycle || selectedTab === 'annual') return;
    setIsSavingLines(true);
    try {
      const nextLines: ErpLineSummary[] = activeCycle.linesSummary.map((line) => {
        const draft = lineDrafts[line.lineId];
        if (!draft) return line;
        const rolls = Math.max(0, Math.round(draft.rolls));
        const meters = Math.max(0, Math.round(draft.meters));
        const pricePerMeterUsd = Math.max(
          0,
          Math.round(draft.pricePerMeterUsd * 100) / 100
        );
        const directCostUsd = Math.round(meters * pricePerMeterUsd * 100) / 100;
        return {
          ...line,
          rolls,
          meters,
          pricePerMeterUsd,
          directCostUsd,
        };
      });

      const nextCycle: ErpMonthCycle = {
        ...activeCycle,
        isActiveCycle: true,
        linesSummary: nextLines,
        lastSyncedAt: new Date().toISOString(),
      };

      onUpdateCycle(nextCycle);
      if (isAdminUser) {
        await onSyncActiveMonthToFirebase(nextCycle);
      }
      setHasUnsavedLineEdits(false);
      const totalDirectUsd =
        Math.round(
          nextLines.reduce((sum, l) => sum + l.directCostUsd, 0) * 100
        ) / 100;
      setLocalNotice(
        isAr
          ? `تم حفظ بيانات الرولات والأمتار وسعر المتر وحساب التكلفة المباشرة تلقائياً (${fmt(totalDirectUsd)}) في دورة ${activeCycle.monthKey}.`
          : `Saved rolls, meters & price/meter — Direct Cost auto-calculated (${fmt(totalDirectUsd)}) for ${activeCycle.monthKey}.`
      );
    } finally {
      setIsSavingLines(false);
    }
  };


  const handleRenameModelSku = (oldSku: string, nextSkuRaw: string) => {
    if (!activeCycle || selectedTab === 'annual') return;
    const cleanNextSku = nextSkuRaw.trim().toUpperCase();
    if (!isValidStandardizedSku(cleanNextSku)) {
      setLocalNotice(
        isAr
          ? 'صيغة الكود يجب أن تطابق المعيار السداسي: LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE] (مثال: LF-DN-WD-NY-01-M).'
          : 'SKU must match LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE] (e.g., LF-DN-WD-NY-01-M).'
      );
      return;
    }
    if (
      cleanNextSku !== oldSku &&
      activeCycle.modelsInventory.some(
        (m) => m.sku.trim().toUpperCase() === cleanNextSku
      )
    ) {
      setLocalNotice(
        isAr
          ? `الكود ${cleanNextSku} موجود مسبقاً في جدول المخزون.`
          : `SKU ${cleanNextSku} already exists in inventory.`
      );
      return;
    }
    const nextModels = activeCycle.modelsInventory.map((m) =>
      m.sku === oldSku ? { ...m, sku: cleanNextSku } : m
    );
    onUpdateCycle({
      ...activeCycle,
      modelsInventory: nextModels,
    });
    setEditingSkuRowKey(null);
    setLocalNotice(
      isAr
        ? `تم اعتماد الكود المعياري ${cleanNextSku} وحفظه في دورة ${activeCycle.monthKey}.`
        : `Updated SKU to standardized code ${cleanNextSku} in ${activeCycle.monthKey}.`
    );
  };

  const handleAddStandardizedSkuVariant = () => {
    if (!activeCycle || selectedTab === 'annual') return;
    const cleanSku = customSkuInput.trim().toUpperCase();
    if (!isValidStandardizedSku(cleanSku)) {
      setLocalNotice(
        isAr
          ? 'يرجى التأكد من صحة صيغة الكود السداسي: LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE].'
          : 'Please ensure the SKU matches LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE].'
      );
      return;
    }
    if (
      activeCycle.modelsInventory.some(
        (m) => m.sku.trim().toUpperCase() === cleanSku
      )
    ) {
      setLocalNotice(
        isAr
          ? `الموديل ${cleanSku} مضاف مسبقاً في جدول ${activeCycle.monthKey}.`
          : `SKU ${cleanSku} already exists in ${activeCycle.monthKey}.`
      );
      return;
    }

    const activePreset =
      CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === skuPresetId) ??
      CAPSULE_LINE_SKU_PRESETS[0];
    const selectedStyleMeta = activePreset.styleOptions.find(
      (s) => s.code === skuStyle
    );
    const resolvedNameAr =
      newSkuNameAr.trim() ||
      `${activePreset.ar.split(' (')[0]} ${selectedStyleMeta?.ar.split(' (')[0] ?? ''}`.trim();
    const resolvedNameEn =
      newSkuNameEn.trim() ||
      `${activePreset.en.split(' (')[0]} ${selectedStyleMeta?.en.split(' (')[0] ?? ''}`.trim();

    const norm = (v: string) =>
      v
        .trim()
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .toLowerCase();

    const normNewAr = norm(resolvedNameAr);
    const normNewEn = norm(resolvedNameEn);
    const newBaseKey = getBaseModelKeyFromSku(cleanSku);
    const duplicateNameRow = activeCycle.modelsInventory.find(
      (m) =>
        getBaseModelKeyFromSku(m.sku) !== newBaseKey &&
        ((normNewAr && norm(m.nameAr || '') === normNewAr) ||
          (normNewEn && norm(m.nameEn || '') === normNewEn))
    );
    if (duplicateNameRow) {
      setLocalNotice(
        isAr
          ? `لا يمكن إضافة منتج مكرر: الاسم مطابق للموديل الموجود (${duplicateNameRow.sku} — ${duplicateNameRow.nameAr}).`
          : `Duplicate blocked: name matches existing model (${duplicateNameRow.sku} — ${duplicateNameRow.nameEn}).`
      );
      return;
    }

    const costUsd = Math.max(0, Math.round((Number(newSkuCostUsd) || 0) * 100) / 100);
    const sellUsd = Math.max(0, Math.round((Number(newSkuSellUsd) || 0) * 100) / 100);
    const shipUsd = Math.max(
      0,
      Math.round((Number(newSkuShippingUsd) || 0) * 100) / 100
    );
    const producedQty = Math.min(1999, Math.max(0, Math.round(Number(newSkuProduced) || 0)));
    const unitCostSyp = Math.round(costUsd * exchangeRate);
    const retailPriceSyp = Math.round(sellUsd * exchangeRate);
    const wholesalePriceSyp = Math.round(unitCostSyp * 1.15);

    const newItem: ErpModelStockItem = {
      sku: cleanSku,
      nameAr: resolvedNameAr,
      nameEn: resolvedNameEn,
      lineId: activePreset.erpLineId,
      categoryEn: activePreset.storeCategory,
      fabricEn: activePreset.defaultFabricEn,
      fabricAr: activePreset.defaultFabricAr,
      sizeSummary: skuSize,
      producedUnits: producedQty,
      soldUnits: 0,
      unitCostSyp,
      wholesalePriceSyp,
      retailPriceSyp,
      unitCostUsd: costUsd,
      unitPriceUsd: sellUsd,
      shippingPackagingUsd: shipUsd,
      uncollectedUsd: 0,
      soldAmountUsd: 0,
      netProfitUsd: 0,
    };

    const nextModels = [...activeCycle.modelsInventory, newItem];
    const rebuiltCycle = rebuildCycleDerivedFinancials(activeCycle, nextModels);
    onUpdateCycle(rebuiltCycle);

    // Immediately sync the new 6-Part SKU product to the Public Storefront & Firestore
    onMarkExplicitZeroStockSku?.(cleanSku, producedQty <= 0);
    if (onCreateStorefrontProductFromSku) {
      const storePiece = buildStorefrontPieceFromSkuVariant({
        sku: cleanSku,
        presetId: skuPresetId,
        colorCode: skuColor,
        size: skuSize,
        nameAr: resolvedNameAr,
        nameEn: resolvedNameEn,
        sellPriceUsd: sellUsd,
        producedUnits: producedQty,
        fabricAr: activePreset.defaultFabricAr,
        fabricEn: activePreset.defaultFabricEn,
      });
      onCreateStorefrontProductFromSku(storePiece, newItem, activeCycle.monthKey);
    }

    setNewSkuNameAr('');
    setNewSkuNameEn('');
    setLocalNotice(
      isAr
        ? `تمت إضافة الصنف المعياري ${cleanSku} ونشره تلقائياً في واجهة المتجر ضمن قسمه المطابق (${producedQty === 0 ? 'نفدت الكمية' : `${producedQty} قطعة`}).`
        : `Added standardized SKU ${cleanSku} and published it live to the Public Storefront (${producedQty === 0 ? 'Out of Stock' : `${producedQty} pcs`}).`
    );
  };

  const handleShippingRateDraftChange = (govId: string, rawFee: number) => {
    const cleanFee = Number.isFinite(rawFee)
      ? Math.min(500, Math.max(0, Math.round(rawFee * 100) / 100))
      : 0;
    setShippingDrafts((prev) =>
      prev.map((r) => (r.id === govId ? { ...r, feeUsd: cleanFee } : r))
    );
    setShippingNotice(null);
  };

  const handleShippingDaysDraftChange = (govId: string, nextDays: string) => {
    setShippingDrafts((prev) =>
      prev.map((r) =>
        r.id === govId ? { ...r, estimatedDays: nextDays.slice(0, 40) } : r
      )
    );
    setShippingNotice(null);
  };

  const handleSaveShippingRatesClick = async () => {
    if (!onSaveAllShippingRates) return;
    setSavingShipping(true);
    setShippingNotice(null);
    try {
      const normalized = shippingDrafts.map((r) => ({
        ...r,
        feeUsd: Math.min(500, Math.max(0, Math.round((Number(r.feeUsd) || 0) * 100) / 100)),
      }));
      const res = await onSaveAllShippingRates(normalized);
      setShippingNotice({
        text: res.syncedToFirestore
          ? isAr
            ? 'تم حفظ تسعيرة الشحن لجميع المحافظات الـ 14 في Cloud Firestore (shipping_rates) ومزامنتها فوراً مع سلة الزبون.'
            : 'Saved all 14 governorate shipping rates to Cloud Firestore (shipping_rates) and synced with Customer Cart.'
          : isAr
            ? 'تم حفظ تسعيرة الشحن في المتجر وسلة الزبون محلياً (سجّلي دخول Google للمزامنة السحابية في Firestore).'
            : 'Saved shipping rates locally for Customer Cart (sign in with Google Admin to sync to Firestore).',
        isError: !res.ok,
      });
    } catch {
      setShippingNotice({
        text: isAr
          ? 'تعذر حفظ تسعيرة الشحن حالياً. يرجى المحاولة مجدداً.'
          : 'Unable to save shipping rates right now. Please try again.',
        isError: true,
      });
    } finally {
      setSavingShipping(false);
    }
  };

  const handleImportCsvUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeCycle || selectedTab === 'annual') return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const updated = parseCsvToMonthUpdates(text, activeCycle);
      onUpdateCycle(updated);
      setLocalNotice(
        isAr
          ? `تم استيراد وتحديث بيانات ${activeCycle.monthKey} من ملف "${file.name}".`
          : `Imported & merged "${file.name}" into ${activeCycle.monthKey}.`
      );
    };
    reader.readAsText(file, 'utf-8');
  };

  // SVG Donut Geometry for Fixed Overhead Breakdown
  const donutSegments = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const totalPct = activeOverheadList.reduce(
      (s, seg) => s + Math.max(0, seg.percentage),
      0
    );
    const divisor = totalPct > 0 ? totalPct : 100;
    let accumulatedPct = 0;
    return activeOverheadList.map((seg) => {
      const normalizedPct = (Math.max(0, seg.percentage) / divisor) * 100;
      const dash = (normalizedPct / 100) * circumference;
      const offset = -((accumulatedPct / 100) * circumference);
      accumulatedPct += normalizedPct;
      return {
        ...seg,
        dashArray: `${dash} ${Math.max(0, circumference - dash)}`,
        dashOffset: offset,
      };
    });
  }, [activeOverheadList]);

  // SVG Donut Geometry for Sold Units Distribution by Model (always live from modelsInventory)
  const salesDonutSlices = useMemo(() => {
    const palette = ['#4A3945', '#A6947A', '#7A6888', '#3E5573', '#7D4F2A', '#6E4C66', '#5B7065', '#8F7AA3'];
    const liveSoldModels = sanitizeModelsInventoryList(activeCycle?.modelsInventory)
      .filter((m) => m.soldUnits > 0)
      .sort((a, b) => b.soldUnits - a.soldUnits);

    const rawSlices: SalesModelSlice[] =
      liveSoldModels.length > 0
        ? liveSoldModels.map((m, idx) => {
            const sellUsd = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, exchangeRate);
            return {
              sku: m.sku,
              nameAr: m.nameAr,
              nameEn: m.nameEn,
              soldUnits: m.soldUnits,
              totalSalesUsd: Math.round(sellUsd * m.soldUnits * 100) / 100,
              netProfitUsd: computeModelNetProfitUsd(m, exchangeRate),
              colorHex: palette[idx % palette.length],
            };
          })
        : activeCycle?.salesByModelBreakdown && activeCycle.salesByModelBreakdown.length > 0
          ? activeCycle.salesByModelBreakdown.filter(
              (s) => !isNonProductInventoryRow(s.sku, `${s.nameAr} ${s.nameEn}`)
            )
          : [];

    const totalSold = rawSlices.reduce((s, item) => s + Math.max(0, item.soldUnits), 0);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let accumulatedPct = 0;

    return {
      totalSold,
      segments: rawSlices.map((item, idx) => {
        const pct = totalSold > 0 ? Math.round((item.soldUnits / totalSold) * 1000) / 10 : 0;
        const normalizedPct = totalSold > 0 ? (item.soldUnits / totalSold) * 100 : 0;
        const dash = (normalizedPct / 100) * circumference;
        const offset = -((accumulatedPct / 100) * circumference);
        accumulatedPct += normalizedPct;
        return {
          ...item,
          colorHex: item.colorHex || palette[idx % palette.length],
          percentage: pct,
          dashArray: `${dash} ${Math.max(0, circumference - dash)}`,
          dashOffset: offset,
        };
      }),
    };
  }, [activeCycle, exchangeRate]);

  const activeDonutMonthTitleAr =
    selectedTab === 'annual'
      ? `السنوي (${selectedYear})`
      : ARABIC_DONUT_MONTH_NAMES[activeCycle.monthIndex] ?? activeCycle.monthKey;
  const activeDonutMonthTitleEn =
    selectedTab === 'annual'
      ? String(selectedYear)
      : yearMonthMetaList.find((m) => m.monthIndex === activeCycle.monthIndex)?.en ?? activeCycle.monthKey;

  const maxLineUsd = Math.max(
    100,
    ...monthlySeries.map((m) =>
      Math.max(m.salesUsd, m.shippingCostUsd, m.netProfitUsd)
    )
  );

  const lineSvgPointsSales = monthlySeries
    .map((m, idx) => {
      const x = 36 + (idx / Math.max(1, monthlySeries.length - 1)) * 520;
      const y = 148 - (m.salesUsd / maxLineUsd) * 114;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const lineSvgPointsShipping = monthlySeries
    .map((m, idx) => {
      const x = 36 + (idx / Math.max(1, monthlySeries.length - 1)) * 520;
      const y = 148 - (m.shippingCostUsd / maxLineUsd) * 114;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const lineSvgPointsProfit = monthlySeries
    .map((m, idx) => {
      const x = 36 + (idx / Math.max(1, monthlySeries.length - 1)) * 520;
      const y = 148 - (m.netProfitUsd / maxLineUsd) * 114;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="erp-panel">
      {/* Top Executive Toolbar: Currency Converter + Actions */}
      <div className="erp-toolbar-card">
        <div className="erp-rate-strip">
          <div className="erp-rate-title">
            <strong>
              {isAr
                ? 'بيئة مشغل اللاذقية التنفيذية · Executive BI & ERP'
                : 'Latakia Workshop Executive BI & ERP'}
            </strong>
            <span>
              {isAr
                ? `سعر الصرف المعتمد: ${exchangeRate.toLocaleString('en-US')} ل.س/$ · جملة ${activeCycle.wholesaleMarginPct}% · مفرق ${activeCycle.retailMarginPct}%`
                : `Adopted Rate: ${exchangeRate.toLocaleString('en-US')} SYP/$ · Wholesale ${activeCycle.wholesaleMarginPct}% · Retail ${activeCycle.retailMarginPct}%`}
            </span>
          </div>

          <div
            className="erp-currency-toggle"
            role="group"
            aria-label={isAr ? 'محوّل العملات الفوري' : 'Instant Currency Switcher'}
          >
            <button
              type="button"
              className={`erp-curr-btn${currency === 'USD' ? ' is-active' : ''}`}
              onClick={() => setCurrency('USD')}
            >
              USD ($)
            </button>
            <button
              type="button"
              className={`erp-curr-btn${currency === 'SYP_NEW' ? ' is-active' : ''}`}
              onClick={() => setCurrency('SYP_NEW')}
            >
              {isAr ? 'الليرة الجديدة (1:100)' : 'New SYP (158.33)'}
            </button>
            <button
              type="button"
              className={`erp-curr-btn${currency === 'SYP_OLD' ? ' is-active' : ''}`}
              onClick={() => setCurrency('SYP_OLD')}
            >
              {isAr ? 'الليرة القديمة (15,833)' : 'Old SYP (15,833)'}
            </button>
          </div>
        </div>

        <div className="erp-actions-strip">
          {onSyncNow && (
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy || isSyncingSheet}
              onClick={() => {
                if (selectedTab === 'annual') {
                  setLocalNotice(
                    isAr
                      ? 'يرجى تحديد تبويب شهر محدد أولاً ليتم حفظ بيانات الجدول لهذا الشهر فقط.'
                      : 'Please select a specific month tab first so synced data is assigned strictly to that month.'
                  );
                  return;
                }
                const candidate = sheetUrlDraft.trim();
                if (candidate && !isValidGoogleSheetsInput(candidate)) {
                  setLocalNotice(
                    isAr
                      ? 'الرابط المدخل ليس رابط Google Sheets صالحاً (مثال: https://docs.google.com/spreadsheets/d/...). يرجى لصق رابط الجدول الفعلي.'
                      : 'The pasted URL is not a valid Google Sheets URL (e.g. https://docs.google.com/spreadsheets/d/...).'
                  );
                  return;
                }
                setLocalNotice(null);
                onSyncNow(candidate || undefined, activeCycle.monthKey);
              }}
            >
              {isSyncingSheet
                ? isAr
                  ? 'جارٍ تحديث الجدول...'
                  : 'Syncing Sheet...'
                : isAr
                  ? 'تحديث البيانات من الجدول (Sync Now)'
                  : 'Sync Now from Sheets'}
            </button>
          )}

          <label
            className={`btn btn-secondary erp-btn-sm${
              selectedTab === 'annual' ? ' is-disabled' : ''
            }`}
            title={
              selectedTab === 'annual'
                ? isAr
                  ? 'اختاري شهراً محدداً للاستيراد إليه'
                  : 'Select a specific month tab to import CSV rows'
                : undefined
            }
          >
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only-file"
              disabled={selectedTab === 'annual'}
              onChange={handleImportCsvUpload}
            />
            {isAr
              ? 'استيراد وتحديث بيانات الشهر من Excel/CSV'
              : 'Import Month from Excel/CSV'}
          </label>

          <button
            type="button"
            className="btn btn-gold-outline erp-btn-sm"
            onClick={() => {
              if (selectedTab === 'annual') {
                setLocalNotice(
                  isAr
                    ? 'اختاري تبويب الشهر المطلوب أولاً لحفظه بشكل مستقل في Firebase دون تعديل بقية الأشهر.'
                    : 'Select a specific month tab first to save only that month to Firebase.'
                );
                return;
              }
              setLocalNotice(null);
              onSyncActiveMonthToFirebase(activeCycle);
            }}
            disabled={isBusy || !isAdminUser}
            title={
              !isAdminUser
                ? isAr
                  ? 'سجّلي الدخول بحساب الإدارة لحفظ التغييرات في Firebase'
                  : 'Sign in with verified Admin Google account to sync Firebase'
                : isAr
                  ? `حفظ سجل ${activeCycle.monthKey} فقط في monthly_cycles/${activeCycle.monthKey}`
                  : `Save only monthly_cycles/${activeCycle.monthKey}`
            }
          >
            {isAr
              ? 'حفظ ومزامنة الدورات في Firebase'
              : 'Sync Cycles to Firebase'}
          </button>

          {onMigrateAllProductsToCloud && (
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy || isMigratingCatalogToCloud}
              onClick={async () => {
                setLocalNotice(null);
                const res = await onMigrateAllProductsToCloud();
                setLocalNotice(isAr ? res.messageAr : res.messageEn);
              }}
              title={
                isAr
                  ? 'رفع كافة المنتجات الافتراضية والحالية إلى مجموعة products في Firebase Firestore دفعة واحدة'
                  : 'Batch-upload all default and active catalog products to Firebase Firestore (products)'
              }
            >
              {isMigratingCatalogToCloud
                ? isAr
                  ? 'جارٍ ترحيل المنتجات للسحابة...'
                  : 'Migrating Products...'
                : isAr
                  ? 'ترحيل جميع المنتجات للسحابة'
                  : 'Migrate All Products to Cloud'}
            </button>
          )}

          {onCleanupDuplicateSkus && (
            <button
              type="button"
              className="btn btn-gold-outline erp-btn-sm"
              disabled={isBusy || isCleaningDuplicates}
              onClick={async () => {
                setLocalNotice(null);
                const res = await onCleanupDuplicateSkus();
                setLocalNotice(isAr ? res.messageAr : res.messageEn);
              }}
              title={
                isAr
                  ? 'حذف السجلات المكررة ذات الأسماء العربية والكميات التالفة وتوحيد جميع أكواد SKU وفق الصيغة المعيارية محلياً وفي السحابة'
                  : 'Purge duplicate Arabic-SKU or corrupted-quantity rows and standardize all SKUs locally and in Firestore'
              }
            >
              {isCleaningDuplicates
                ? isAr
                  ? 'جارٍ التنظيف والتوحيد...'
                  : 'Cleaning & Standardizing...'
                : isAr
                  ? 'تنظيف السجلات المكررة وتوحيد SKU'
                  : 'Clean Duplicates & Standardize SKUs'}
            </button>
          )}

          <button
            type="button"
            className="filter-reset-btn"
            onClick={() => {
              onResetDefaults();
              setSelectedYear(2026);
              setSelectedTab('2026-12');
              onSelectMonthKey?.('2026-12');
              setLocalNotice(
                isAr
                  ? 'تمت تهيئة كانون الأول 2026 بموديلات ملابس نظيفة وبكميات منتج ومباع (0)، مع حفظ سجل تشرين الثاني.'
                  : 'Initialized clean December 2026 clothing products at 0 produced/sold while preserving November records.'
              );
            }}
          >
            {isAr ? 'تصفير وتنظيف بيانات الدورات' : 'Reset Clean Cycles'}
          </button>
        </div>

        {onSyncNow && (
          <div className="erp-sync-strip">
            <input
              type="url"
              className="sheets-input"
              dir="ltr"
              value={sheetUrlDraft}
              onChange={(e) => {
                setSheetUrlDraft(e.target.value);
                onLiveSheetUrlChange?.(e.target.value);
              }}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              aria-label={
                isAr
                  ? 'رابط جدول Google Sheets المباشر'
                  : 'Live Google Sheets URL'
              }
            />
            <span className="erp-employee-pill tabular-nums">
              {isAr
                ? `عدد الموظفين: ${activeEmployeeCount}`
                : `Employees: ${activeEmployeeCount}`}
            </span>
            {effectiveSyncTimestamp && (
              <span className="erp-sync-stamp tabular-nums">
                {isAr
                  ? `متزامن (${activeCycle.monthKey}): ${new Date(effectiveSyncTimestamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}`
                  : `Synced (${activeCycle.monthKey}): ${new Date(effectiveSyncTimestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
              </span>
            )}
          </div>
        )}

        {localNotice && (
          <div className="sheets-notice" role="status">
            {localNotice}
          </div>
        )}
      </div>

      {/* Year & 12-Month Isolated Cycle Strip */}
      <div
        className="erp-months-strip"
        role="tablist"
        aria-label={isAr ? 'تبويبات الأشهر والملخص السنوي' : 'Monthly and Annual Tabs'}
      >
        <div
          className="erp-currency-toggle"
          role="group"
          aria-label={isAr ? 'السنة المالية' : 'Fiscal Year'}
        >
          {ERP_SUPPORTED_YEARS.map((yr) => (
            <button
              key={yr}
              type="button"
              className={`erp-curr-btn${selectedYear === yr ? ' is-active' : ''}`}
              onClick={() => {
                setSelectedYear(yr);
                if (selectedTab !== 'annual') {
                  const curMonth = parseMonthKeyParts(selectedTab).monthIndex;
                  const nextKey = `${yr}-${String(curMonth).padStart(2, '0')}`;
                  setSelectedTab(nextKey);
                  onSelectMonthKey?.(nextKey);
                }
              }}
            >
              {yr}
            </button>
          ))}
        </div>

        <button
          type="button"
          role="tab"
          aria-selected={selectedTab === 'annual'}
          className={`erp-month-btn is-annual${
            selectedTab === 'annual' ? ' is-active' : ''
          }`}
          onClick={() => setSelectedTab('annual')}
        >
          <span>
            {isAr
              ? `الملخص السنوي الشامل (${selectedYear})`
              : `Annual Summary (${selectedYear})`}
          </span>
        </button>

        {yearMonthMetaList.map((meta) => {
          const cycle = cycles.find((c) => c.monthKey === meta.monthKey);
          const hasData = Boolean(
            cycle &&
              (cycle.isActiveCycle ||
                cycle.modelsInventory.length > 0 ||
                cycle.fixedOverheadTotalUsd > 0 ||
                (cycle.monthlySummarySalesUsd ?? 0) > 0)
          );
          const isSelected = selectedTab === meta.monthKey;
          return (
            <button
              key={meta.monthKey}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`erp-month-btn${isSelected ? ' is-active' : ''}${
                hasData ? ' is-highlighted-cycle' : ''
              }`}
              onClick={() => {
                setSelectedTab(meta.monthKey);
                setLocalNotice(null);
                onSelectMonthKey?.(meta.monthKey);
              }}
            >
              <span>{isAr ? meta.ar : meta.shortEn}</span>
              {hasData && (
                <em className="erp-active-dot">
                  {isAr ? 'نشطة' : 'Active'}
                </em>
              )}
            </button>
          );
        })}
      </div>

      {/* KPI Metric Cards */}
      <div className="erp-kpi-grid">
        <div className="erp-kpi-card">
          <span className="erp-kpi-label">
            {isAr ? 'القطع المنتجة والمباعة' : 'Produced & Sold Units'}
          </span>
          <strong className="erp-kpi-val tabular-nums">
            {totals.soldUnits.toLocaleString('en-US')}{' '}
            <small>{isAr ? 'قطعة مباعة' : 'sold'}</small>
          </strong>
          <span className="erp-kpi-sub">
            {isAr
              ? `الإنتاج: ${totals.producedUnits.toLocaleString('en-US')} قطعة · ${totals.rolls} رول`
              : `Produced: ${totals.producedUnits.toLocaleString('en-US')} pcs · ${totals.rolls} rolls`}
          </span>
        </div>

        <div className="erp-kpi-card">
          <span className="erp-kpi-label">
            {isAr ? 'المبيعات المحققة فعلياً' : 'Realized Monthly Sales'}
          </span>
          <strong className="erp-kpi-val tabular-nums">
            {fmt(totals.realizedSalesUsd)}
          </strong>
          <span className="erp-kpi-sub">
            {activeCycle.monthlySummarySalesUsd !== undefined
              ? isAr
                ? `ملخص ${activeDonutMonthTitleAr} (${activeCycle.monthlySummarySourceMonth ?? activeCycle.monthKey}) · ${totals.soldUnits} قطعة`
                : `${activeDonutMonthTitleEn} summary (${activeCycle.monthlySummarySourceMonth ?? activeCycle.monthKey}) · ${totals.soldUnits} pcs`
              : isAr
                ? `${totals.soldUnits} قطعة مباعة · عائد مستهدف`
                : `${totals.soldUnits} sold units · realized total`}
          </span>
        </div>

        <div className="erp-kpi-card">
          <span className="erp-kpi-label">
            {isAr ? 'صافي الربح المحقق' : 'Realized Net Profit'}
          </span>
          <strong className="erp-kpi-val tabular-nums is-profit">
            {fmt(totals.realizedProfitUsd)}
          </strong>
          <span className="erp-kpi-sub">
            {totals.totalShippingCostUsd > 0
              ? isAr
                ? `بعد خصم الشحن والتغليف: -${fmt(totals.totalShippingCostUsd)}`
                : `After shipping & pkg: -${fmt(totals.totalShippingCostUsd)}`
              : activeCycle.monthlySummaryProfitUsd !== undefined
                ? isAr
                  ? `صافي أرباح ${activeDonutMonthTitleAr} محدّث لحظياً`
                  : `${activeDonutMonthTitleEn} net profit (live)`
                : isAr
                  ? `ربح المفرق المتوقع: ${fmt(totals.targetRetailProfitUsd)}`
                  : `Target retail profit: ${fmt(totals.targetRetailProfitUsd)}`}
          </span>
        </div>

        <div className="erp-kpi-card">
          <span className="erp-kpi-label">
            {isAr ? 'المصاريف الثابتة وعدد الموظفين' : 'Fixed Overhead & Staff'}
          </span>
          <strong className="erp-kpi-val tabular-nums is-amber">
            {fmt(activeOverheadTotalUsd)}
          </strong>
          <span className="erp-kpi-sub">
            {isAr
              ? `عدد الموظفين: ${activeEmployeeCount} · ذمم: ${fmt(totals.uncollectedUsd)}`
              : `Staff: ${activeEmployeeCount} · Receivables: ${fmt(totals.uncollectedUsd)}`}
          </span>
        </div>

        <div className="erp-kpi-card">
          <span className="erp-kpi-label">
            {isAr ? 'قيمة المخزون المتبقي' : 'Remaining Stock Value'}
          </span>
          <strong className="erp-kpi-val tabular-nums">
            {fmt(totals.remainingStockValueUsd)}
          </strong>
          <span
            className={`erp-kpi-sub${
              totals.lowStockCount > 0 ? ' is-alert-text' : ''
            }`}
          >
            {totals.lowStockCount > 0
              ? isAr
                ? `تنبيه نقص مخزون (< 3): ${totals.lowStockCount} موديل`
                : `Low-stock alert (< 3): ${totals.lowStockCount} SKUs`
              : isAr
                ? 'مستوى المخزون مستقر'
                : 'Stock levels healthy'}
          </span>
        </div>
      </div>

      {/* 4-Line Monthly / Annual Breakdown Table */}
      <section className="sheets-section-card">
        {(() => {
          const previewLines = activeCycle.linesSummary.map((line) => {
            const draft =
              selectedTab !== 'annual' ? lineDrafts[line.lineId] : undefined;
            const rolls = draft ? draft.rolls : line.rolls;
            const meters = draft ? draft.meters : line.meters;
            const pricePerMeterUsd = draft
              ? draft.pricePerMeterUsd
              : line.pricePerMeterUsd ??
                (line.meters > 0 && line.directCostUsd > 0
                  ? Math.round((line.directCostUsd / line.meters) * 100) / 100
                  : 0);
            const directCostUsd = draft
              ? Math.round(meters * pricePerMeterUsd * 100) / 100
              : line.directCostUsd;
            return {
              ...line,
              rolls,
              meters,
              pricePerMeterUsd,
              directCostUsd,
            };
          });
          const previewTotals = {
            rolls: previewLines.reduce((s, l) => s + l.rolls, 0),
            meters: previewLines.reduce((s, l) => s + l.meters, 0),
            producedUnits: previewLines.reduce((s, l) => s + l.producedUnits, 0),
            directCostUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.directCostUsd, 0) * 100
              ) / 100,
            fixedOverheadUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.fixedOverheadUsd, 0) * 100
              ) / 100,
            soldUnits: previewLines.reduce((s, l) => s + l.soldUnits, 0),
            realizedSalesUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.realizedSalesUsd, 0) * 100
              ) / 100,
            uncollectedUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.uncollectedUsd, 0) * 100
              ) / 100,
            remainingStockValueUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.remainingStockValueUsd, 0) *
                  100
              ) / 100,
            targetWholesaleProfitUsd:
              Math.round(
                previewLines.reduce(
                  (s, l) => s + l.targetWholesaleProfitUsd,
                  0
                ) * 100
              ) / 100,
            targetRetailProfitUsd:
              Math.round(
                previewLines.reduce((s, l) => s + l.targetRetailProfitUsd, 0) *
                  100
              ) / 100,
          };

          return (
            <>
              <div className="admin-designers-head">
                <div>
                  <h3 className="sheets-section-title">
                    {selectedTab === 'annual'
                      ? isAr
                        ? `ملخص خطوط الإنتاج الأربعة — الإجمالي السنوي (${selectedYear})`
                        : `4-Line Production & Financials — ${selectedYear} Annual Summary`
                      : isAr
                        ? `تفاصيل خطوط الإنتاج الأربعة (${activeCycle.monthKey})`
                        : `4-Line Monthly Breakdown (${activeCycle.monthKey})`}
                  </h3>
                  <p className="erp-lines-formula-hint">
                    {selectedTab === 'annual'
                      ? isAr
                        ? 'للتعديل المباشر على الرولات والأمتار وسعر المتر، اختاري تبويب شهر محدد من الأعلى.'
                        : 'Select a monthly tab above to edit rolls, meters, and price per meter inline.'
                      : isAr
                        ? 'عدّلي الرولات والأمتار وسعر المتر ($) مباشرة داخل الجدول، ثم اضغطي حفظ لحساب التكلفة المباشرة تلقائياً (الأمتار × سعر المتر).'
                        : 'Edit rolls, meters & $/meter inline, then click Save to auto-calculate Direct Cost (Meters × Price/m).'}
                  </p>
                </div>

                <div className="erp-lines-head-actions">
                  <span className="erp-note-badge">
                    {isAr
                      ? `تكلفة مباشرة: ${fmt(previewTotals.directCostUsd)} + ثابتة ${fmt(previewTotals.fixedOverheadUsd)}`
                      : `Direct: ${fmt(previewTotals.directCostUsd)} + Overhead ${fmt(previewTotals.fixedOverheadUsd)}`}
                  </span>
                  {selectedTab !== 'annual' && (
                    <button
                      type="button"
                      className="btn btn-primary erp-btn-sm"
                      disabled={isBusy || isSavingLines}
                      onClick={handleSaveProductionLines}
                    >
                      {isSavingLines
                        ? isAr
                          ? 'جارٍ الحفظ والحساب...'
                          : 'Saving...'
                        : hasUnsavedLineEdits
                          ? isAr
                            ? 'حفظ وحساب التكلفة المباشرة *'
                            : 'Save & Calculate Direct Cost *'
                          : isAr
                            ? 'حفظ وحساب التكلفة المباشرة'
                            : 'Save & Calculate Direct Cost'}
                    </button>
                  )}
                </div>
              </div>

              <div className="erp-table-scroll">
                <table className="erp-data-table">
                  <thead>
                    <tr>
                      <th>{isAr ? 'خط الإنتاج' : 'Product Line'}</th>
                      <th>{isAr ? 'الرولات' : 'Rolls'}</th>
                      <th>{isAr ? 'الأمتار' : 'Meters'}</th>
                      <th>{isAr ? 'سعر المتر ($)' : 'Price / m ($)'}</th>
                      <th>{isAr ? 'المنتج' : 'Produced'}</th>
                      <th>{isAr ? 'التكلفة المباشرة' : 'Direct Cost'}</th>
                      <th>{isAr ? 'المصاريف الثابتة' : 'Fixed Overhead'}</th>
                      <th>{isAr ? 'المباع' : 'Sold'}</th>
                      <th>{isAr ? 'المبيعات المحققة' : 'Realized Sales'}</th>
                      <th>{isAr ? 'الذمم' : 'Uncollected'}</th>
                      <th>{isAr ? 'قيمة المخزون' : 'Stock Value'}</th>
                      <th>{isAr ? 'ربح الجملة / المفرق' : 'Wholesale / Retail'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewLines.map((line) => {
                      const meta = ERP_LINE_META[line.lineId];
                      return (
                        <tr key={line.lineId}>
                          <td>
                            <span
                              className="erp-line-dot"
                              style={{ backgroundColor: meta.color }}
                            />
                            <strong>{isAr ? meta.ar : meta.en}</strong>
                          </td>
                          <td className="tabular-nums">
                            {selectedTab === 'annual' ? (
                              line.rolls
                            ) : (
                              <input
                                type="number"
                                min={0}
                                max={10000}
                                step="1"
                                className="erp-inline-num-input tabular-nums"
                                value={line.rolls}
                                aria-label={`${meta.ar} rolls`}
                                onChange={(e) =>
                                  handleLineDraftChange(
                                    line.lineId,
                                    'rolls',
                                    Number(e.target.value)
                                  )
                                }
                              />
                            )}
                          </td>
                          <td className="tabular-nums">
                            {selectedTab === 'annual' ? (
                              line.meters.toLocaleString('en-US')
                            ) : (
                              <input
                                type="number"
                                min={0}
                                max={1000000}
                                step="1"
                                className="erp-inline-num-input tabular-nums"
                                value={line.meters}
                                aria-label={`${meta.ar} meters`}
                                onChange={(e) =>
                                  handleLineDraftChange(
                                    line.lineId,
                                    'meters',
                                    Number(e.target.value)
                                  )
                                }
                              />
                            )}
                          </td>
                          <td className="tabular-nums">
                            {selectedTab === 'annual' ? (
                              `$${(line.pricePerMeterUsd ?? 0).toFixed(2)}`
                            ) : (
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                step="0.1"
                                className="erp-inline-num-input tabular-nums"
                                value={line.pricePerMeterUsd ?? 0}
                                aria-label={`${meta.ar} price per meter usd`}
                                onChange={(e) =>
                                  handleLineDraftChange(
                                    line.lineId,
                                    'pricePerMeterUsd',
                                    Number(e.target.value)
                                  )
                                }
                              />
                            )}
                          </td>
                          <td className="tabular-nums">{line.producedUnits}</td>
                          <td className="tabular-nums">
                            <strong className="erp-direct-cost-preview">
                              {fmt(line.directCostUsd)}
                            </strong>
                          </td>
                          <td className="tabular-nums">
                            {fmt(line.fixedOverheadUsd)}
                          </td>
                          <td className="tabular-nums">{line.soldUnits}</td>
                          <td className="tabular-nums">
                            <strong>{fmt(line.realizedSalesUsd)}</strong>
                          </td>
                          <td className="tabular-nums">
                            {fmt(line.uncollectedUsd)}
                          </td>
                          <td className="tabular-nums">
                            {fmt(line.remainingStockValueUsd)}
                          </td>
                          <td className="tabular-nums">
                            <span className="erp-profit-pair">
                              {fmt(line.targetWholesaleProfitUsd)} /{' '}
                              {fmt(line.targetRetailProfitUsd)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="erp-table-tfoot-summary tabular-nums">
                      <td>
                        <strong>{isAr ? 'الإجمالي (4 خطوط)' : 'Total (4 Lines)'}</strong>
                      </td>
                      <td>
                        <strong>{previewTotals.rolls.toLocaleString('en-US')}</strong>
                      </td>
                      <td>
                        <strong>{previewTotals.meters.toLocaleString('en-US')}</strong>
                      </td>
                      <td>
                        <strong>
                          {previewTotals.meters > 0
                            ? `$${(
                                previewTotals.directCostUsd / previewTotals.meters
                              ).toFixed(2)}`
                            : '$0.00'}
                        </strong>
                      </td>
                      <td>
                        <strong>{previewTotals.producedUnits.toLocaleString('en-US')}</strong>
                      </td>
                      <td>
                        <strong className="erp-direct-cost-preview">
                          {fmt(previewTotals.directCostUsd)}
                        </strong>
                      </td>
                      <td>
                        <strong>{fmt(previewTotals.fixedOverheadUsd)}</strong>
                      </td>
                      <td>
                        <strong>{previewTotals.soldUnits.toLocaleString('en-US')}</strong>
                      </td>
                      <td>
                        <strong>{fmt(previewTotals.realizedSalesUsd)}</strong>
                      </td>
                      <td>
                        <strong>{fmt(previewTotals.uncollectedUsd)}</strong>
                      </td>
                      <td>
                        <strong>{fmt(previewTotals.remainingStockValueUsd)}</strong>
                      </td>
                      <td>
                        <strong className="erp-profit-pair">
                          {fmt(previewTotals.targetWholesaleProfitUsd)} /{' '}
                          {fmt(previewTotals.targetRetailProfitUsd)}
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          );
        })()}
      </section>

      {/* 3 Executive Investor SVG Charts */}
      <section className="bi-charts-grid" aria-label={isAr ? 'رسوم ذكاء الأعمال' : 'Executive BI Charts'}>
        {/* Chart 1: Grouped Bar Chart (Net Revenue vs Shipping/Pkg Costs vs True Net Profit) */}
        <article className="sheets-section-card bi-chart-card">
          <div className="bi-chart-head">
            <h4 className="sheets-section-title">
              {isAr
                ? 'إجمالي المبيعات مقابل تكاليف الشحن وصافي الربح الفعلي'
                : 'Net Revenue, Shipping/Pkg Costs & True Net Profit'}
            </h4>
            <span className="bi-chart-caption">
              {hoveredModelSku
                ? (() => {
                    const m = chartModels.find((x) => x.sku === hoveredModelSku);
                    return m
                      ? `${m.sku}: ${fmt(m.netRevenueUsd)} · ${isAr ? 'شحن' : 'Ship'} -${fmt(m.shippingCostUsd)} · ${isAr ? 'صافي' : 'Net'} ${fmt(m.trueNetProfitUsd)}`
                      : '';
                  })()
                : isAr
                  ? 'مرري المؤشر لعرض تأثير الشحن على صافي الربح'
                  : 'Hover bars to see shipping impact on profit'}
            </span>
          </div>

          <div className="bi-chart-svg-wrap" dir="ltr">
            <svg viewBox="0 0 460 190" className="bi-svg-chart">
              <line x1="28" y1="150" x2="448" y2="150" stroke="#D8D2C8" strokeWidth="1" />
              <line x1="28" y1="90" x2="448" y2="90" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="28" y1="30" x2="448" y2="30" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />

              {chartModels.map((item, idx) => {
                const slotW = 415 / Math.max(1, chartModels.length);
                const x0 = 34 + idx * slotW;
                const barW = Math.min(11, Math.max(6, slotW * 0.25));
                const hRev =
                  item.netRevenueUsd > 0
                    ? Math.max(4, (item.netRevenueUsd / maxBarValueUsd) * 124)
                    : 2;
                const hShip =
                  item.shippingCostUsd > 0
                    ? Math.max(4, (item.shippingCostUsd / maxBarValueUsd) * 124)
                    : 2;
                const hProfit =
                  item.trueNetProfitUsd > 0
                    ? Math.max(4, (item.trueNetProfitUsd / maxBarValueUsd) * 124)
                    : 2;
                const isHovered = hoveredModelSku === item.sku;
                return (
                  <g
                    key={item.sku}
                    onMouseEnter={() => setHoveredModelSku(item.sku)}
                    onMouseLeave={() => setHoveredModelSku(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={x0}
                      y={150 - hRev}
                      width={barW}
                      height={hRev}
                      rx="2"
                      fill={isHovered ? '#2F2C2A' : '#4A3945'}
                    />
                    <rect
                      x={x0 + barW + 2}
                      y={150 - hShip}
                      width={barW}
                      height={hShip}
                      rx="2"
                      fill={isHovered ? '#B45309' : '#D97706'}
                    />
                    <rect
                      x={x0 + (barW + 2) * 2}
                      y={150 - hProfit}
                      width={barW}
                      height={hProfit}
                      rx="2"
                      fill={isHovered ? '#166534' : '#255237'}
                    />
                    <text
                      x={x0 + barW * 1.4}
                      y="168"
                      textAnchor="middle"
                      fontSize="8"
                      fill="#5D5852"
                      fontFamily="monospace"
                    >
                      {item.sku.replace('LF-', '').slice(0, 10)}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="bi-chart-legend">
              <span>
                <i style={{ background: '#4A3945' }} />
                {isAr ? 'إجمالي المبيعات' : 'Net Revenue'}
              </span>
              <span>
                <i style={{ background: '#D97706' }} />
                {isAr ? 'تكاليف الشحن والتغليف' : 'Shipping & Packaging Costs'}
              </span>
              <span>
                <i style={{ background: '#255237' }} />
                {isAr ? 'صافي الربح الفعلي' : 'True Net Profit'}
              </span>
            </div>
          </div>
        </article>

        {/* Chart 2: Dynamic Sales Distribution by Model Donut Chart (with Overhead toggle) */}
        <article className="sheets-section-card bi-chart-card">
          <div className="bi-chart-head">
            <h4 className="sheets-section-title">
              {donutMode === 'sales'
                ? isAr
                  ? `توزيع مبيعات ${activeDonutMonthTitleAr} حسب الموديل - ${salesDonutSlices.totalSold.toLocaleString('en-US')} قطعة`
                  : `${activeDonutMonthTitleEn} Sales by Model - ${salesDonutSlices.totalSold.toLocaleString('en-US')} Units`
                : isAr
                  ? 'توزيع المصاريف الثابتة وعدد الموظفين'
                  : 'Fixed Overhead & Staff Structure'}
            </h4>
            <div className="bi-mode-toggle" role="group" aria-label={isAr ? 'نوع الرسم الدائري' : 'Donut chart mode'}>
              <button
                type="button"
                className={`bi-mode-btn${donutMode === 'sales' ? ' is-active' : ''}`}
                onClick={() => setDonutMode('sales')}
              >
                {isAr ? 'حسب الموديل' : 'By Model'}
              </button>
              <button
                type="button"
                className={`bi-mode-btn${donutMode === 'overhead' ? ' is-active' : ''}`}
                onClick={() => setDonutMode('overhead')}
              >
                {isAr ? 'المصاريف الثابتة' : 'Overhead'}
              </button>
            </div>
          </div>

          {donutMode === 'sales' ? (
            <div className="bi-donut-layout">
              <svg viewBox="0 0 150 150" className="bi-donut-svg">
                <circle
                  cx="75"
                  cy="75"
                  r="52"
                  fill="none"
                  stroke="#EFECE6"
                  strokeWidth="22"
                />
                {salesDonutSlices.segments.map((seg) => (
                  <circle
                    key={seg.sku}
                    cx="75"
                    cy="75"
                    r="52"
                    fill="none"
                    stroke={seg.colorHex}
                    strokeWidth={hoveredSalesSku === seg.sku ? 26 : 22}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    transform="rotate(-90 75 75)"
                    onMouseEnter={() => setHoveredSalesSku(seg.sku)}
                    onMouseLeave={() => setHoveredSalesSku(null)}
                    style={{ cursor: 'pointer', transition: 'stroke-width 150ms' }}
                  />
                ))}
                <text
                  x="75"
                  y="71"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="currentColor"
                >
                  {hoveredSalesSku
                    ? `${salesDonutSlices.segments.find((s) => s.sku === hoveredSalesSku)?.percentage ?? 0}%`
                    : `${salesDonutSlices.totalSold}`}
                </text>
                <text
                  x="75"
                  y="88"
                  textAnchor="middle"
                  fontSize="9"
                  fill="#7D756D"
                >
                  {hoveredSalesSku
                    ? `${salesDonutSlices.segments.find((s) => s.sku === hoveredSalesSku)?.soldUnits ?? 0} ${isAr ? 'قطعة' : 'pcs'}`
                    : isAr
                      ? 'قطعة مباعة'
                      : 'Sold Units'}
                </text>
              </svg>

              <ul className="bi-overhead-list">
                {salesDonutSlices.segments.map((seg) => (
                  <li
                    key={seg.sku}
                    className={hoveredSalesSku === seg.sku ? 'is-active' : undefined}
                    onMouseEnter={() => setHoveredSalesSku(seg.sku)}
                    onMouseLeave={() => setHoveredSalesSku(null)}
                  >
                    <span
                      className="bi-legend-dot"
                      style={{ backgroundColor: seg.colorHex }}
                    />
                    <span className="bi-oh-name">
                      {isAr ? seg.nameAr : seg.nameEn}
                    </span>
                    <strong className="tabular-nums">
                      {seg.soldUnits} {isAr ? 'قطعة' : 'pcs'} ({seg.percentage}%) · {fmt(seg.totalSalesUsd)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="bi-donut-layout">
              <svg viewBox="0 0 150 150" className="bi-donut-svg">
                <circle
                  cx="75"
                  cy="75"
                  r="52"
                  fill="none"
                  stroke="#EFECE6"
                  strokeWidth="22"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="75"
                    cy="75"
                    r="52"
                    fill="none"
                    stroke={seg.colorHex}
                    strokeWidth={hoveredOverheadId === seg.id ? 26 : 22}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    transform="rotate(-90 75 75)"
                    onMouseEnter={() => setHoveredOverheadId(seg.id)}
                    onMouseLeave={() => setHoveredOverheadId(null)}
                    style={{ cursor: 'pointer', transition: 'stroke-width 150ms' }}
                  />
                ))}
                <text
                  x="75"
                  y="72"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="currentColor"
                >
                  {hoveredOverheadId
                    ? `${activeOverheadList.find((s) => s.id === hoveredOverheadId)?.percentage ?? 0}%`
                    : `${activeEmployeeCount} ${isAr ? 'موظف' : 'Staff'}`}
                </text>
                <text
                  x="75"
                  y="88"
                  textAnchor="middle"
                  fontSize="9"
                  fill="#7D756D"
                >
                  {hoveredOverheadId
                    ? fmt(
                        activeOverheadList.find(
                          (s) => s.id === hoveredOverheadId
                        )?.amountUsd ?? activeOverheadTotalUsd
                      )
                    : fmt(activeOverheadTotalUsd)}
                </text>
              </svg>

              <ul className="bi-overhead-list">
                {activeOverheadList.map((seg) => (
                  <li
                    key={seg.id}
                    className={hoveredOverheadId === seg.id ? 'is-active' : undefined}
                    onMouseEnter={() => setHoveredOverheadId(seg.id)}
                    onMouseLeave={() => setHoveredOverheadId(null)}
                  >
                    <span
                      className="bi-legend-dot"
                      style={{ backgroundColor: seg.colorHex }}
                    />
                    <span className="bi-oh-name">
                      {isAr ? seg.labelAr : seg.labelEn}
                    </span>
                    <strong className="tabular-nums">
                      {seg.percentage}% · {fmt(seg.amountUsd)}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>

        {/* Chart 3: 12-Month Net Revenue, Shipping Costs & True Net Profit Trajectory */}
        <article className="sheets-section-card bi-chart-card is-span-2">
          <div className="bi-chart-head">
            <h4 className="sheets-section-title">
              {isAr
                ? `منحنى المبيعات وتكاليف الشحن وصافي الربح الفعلي (${selectedYear})`
                : `12-Month Net Revenue, Shipping Costs & True Net Profit (${selectedYear})`}
            </h4>
            <span className="bi-chart-caption">
              {hoveredLineMonth
                ? (() => {
                    const pt = monthlySeries.find(
                      (m) => m.monthIndex === hoveredLineMonth
                    );
                    return pt
                      ? `${pt.shortLabel}: ${fmt(pt.salesUsd)} ${isAr ? 'مبيعات' : 'Sales'} · -${fmt(pt.shippingCostUsd)} ${isAr ? 'شحن' : 'Ship'} · ${fmt(pt.netProfitUsd)} ${isAr ? 'صافي ربح' : 'Net Profit'} (${pt.produced} ${isAr ? 'قطعة' : 'pcs'})`
                      : '';
                  })()
                : isAr
                  ? `إجمالي الشحن/التغليف للدورة: ${fmt(totals.totalShippingCostUsd)}`
                  : `Cycle Shipping/Pkg Impact: ${fmt(totals.totalShippingCostUsd)}`}
            </span>
          </div>

          <div className="bi-chart-svg-wrap" dir="ltr">
            <svg viewBox="0 0 580 185" className="bi-svg-line-chart">
              <line x1="36" y1="148" x2="556" y2="148" stroke="#D8D2C8" strokeWidth="1" />
              <line x1="36" y1="90" x2="556" y2="90" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="36" y1="34" x2="556" y2="34" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />

              <polyline
                fill="none"
                stroke="#4A3945"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={lineSvgPointsSales}
              />
              <polyline
                fill="none"
                stroke="#D97706"
                strokeWidth="2.2"
                strokeDasharray="4 3"
                strokeLinejoin="round"
                points={lineSvgPointsShipping}
              />
              <polyline
                fill="none"
                stroke="#255237"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={lineSvgPointsProfit}
              />

              {monthlySeries.map((pt, idx) => {
                const x = 36 + (idx / Math.max(1, monthlySeries.length - 1)) * 520;
                const ySales = 148 - (pt.salesUsd / maxLineUsd) * 114;
                const yShip = 148 - (pt.shippingCostUsd / maxLineUsd) * 114;
                const yProfit = 148 - (pt.netProfitUsd / maxLineUsd) * 114;
                const isHov = hoveredLineMonth === pt.monthIndex;
                return (
                  <g
                    key={pt.monthIndex}
                    onMouseEnter={() => setHoveredLineMonth(pt.monthIndex)}
                    onMouseLeave={() => setHoveredLineMonth(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      cx={x}
                      cy={ySales}
                      r={pt.isActive || isHov ? 4.8 : 3.2}
                      fill="#4A3945"
                      stroke="#FAF9F6"
                      strokeWidth="1.4"
                    />
                    <circle
                      cx={x}
                      cy={yShip}
                      r={isHov ? 4.5 : 3}
                      fill="#D97706"
                      stroke="#FAF9F6"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx={x}
                      cy={yProfit}
                      r={pt.isActive || isHov ? 4.8 : 3.2}
                      fill="#255237"
                      stroke="#FAF9F6"
                      strokeWidth="1.4"
                    />
                    <text
                      x={x}
                      y="170"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight={pt.isActive ? '700' : '400'}
                      fill={pt.isActive ? '#4A3945' : '#6C6660'}
                    >
                      {pt.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="bi-chart-legend">
              <span>
                <i style={{ background: '#4A3945' }} />
                {isAr ? 'إجمالي المبيعات' : 'Net Revenue'}
              </span>
              <span>
                <i style={{ background: '#D97706' }} />
                {isAr ? 'تكاليف الشحن والتغليف' : 'Shipping & Packaging Costs'}
              </span>
              <span>
                <i style={{ background: '#255237' }} />
                {isAr ? 'صافي الربح الفعلي' : 'True Net Profit'}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* SKU Inventory & Low-Stock (< 3) Live Control Table */}
      <section className="sheets-section-card">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? 'إدارة المخزون والقطع المتبقية وتنبيه النقص (< 3 قطع)'
                : 'SKU Stock Control & Low-Stock Alerts (< 3 Units)'}
            </h3>
            <p className="sheets-section-desc">
              {selectedTab === 'annual'
                ? isAr
                  ? 'للتعديل المباشر على الكميات المباعة أو المنتجة، اختاري تبويب شهر محدد من الأعلى.'
                  : 'Select an individual month tab above to edit SKU produced/sold figures inline.'
                : isAr
                  ? 'عدّلي الكمية المنتجة أو المباعة وتكلفة الشحن أو أضيفي موديلات بالصيغة المعيارية (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE]).'
                  : 'Adjust stock & shipping inline or add standardized variants (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE]).'}
            </p>
          </div>
        </div>

        {/* Standardized 6-Part SKU Generator & Capsule Helper Tags */}
        {selectedTab !== 'annual' && (
          <div className="sku-builder-box erp-sku-builder-panel">
            <div className="sku-builder-head">
              <strong>
                {isAr
                  ? 'إضافة صنف بالصيغة المعيارية الموحدة (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE])'
                  : 'Add Variant via Standardized 6-Part SKU (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE])'}
              </strong>
              <span
                className={`sku-validation-pill ${
                  isValidStandardizedSku(customSkuInput) ? 'is-valid' : 'is-legacy'
                }`}
              >
                {isValidStandardizedSku(customSkuInput)
                  ? isAr
                    ? '✓ صيغة معيارية صالحة (6 أجزاء)'
                    : '✓ Valid 6-Part SKU'
                  : isAr
                    ? 'أدخلي صيغة مثل: LF-DN-WD-NY-01-M'
                    : 'Format: LF-DN-WD-NY-01-M'}
              </span>
            </div>

            <div
              className="sku-preset-tags"
              role="group"
              aria-label={isAr ? 'تصنيفات الكبسولة السريعة' : 'Quick Capsule Line Tags'}
            >
              {CAPSULE_LINE_SKU_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`sku-preset-tag${skuPresetId === preset.id ? ' is-active' : ''}`}
                  onClick={() => {
                    const nextFab = preset.defaultFabric;
                    const nextStyle = preset.styleOptions[0].code;
                    setSkuPresetId(preset.id);
                    setSkuFabric(nextFab);
                    setSkuStyle(nextStyle);
                    setCustomSkuInput(
                      buildStandardizedSku({
                        fabric: nextFab,
                        style: nextStyle,
                        color: skuColor,
                        modelNumber: skuModelNum,
                        size: skuSize,
                      })
                    );
                  }}
                >
                  {preset.tagLabel}
                </button>
              ))}
            </div>

            {(() => {
              const activePreset =
                CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === skuPresetId) ??
                CAPSULE_LINE_SKU_PRESETS[0];
              return (
                <div className="erp-sku-builder-grid">
                  <select
                    className="sheets-select sku-mini-select"
                    aria-label={isAr ? 'رمز القماش' : 'Fabric'}
                    value={skuFabric}
                    onChange={(e) => {
                      const nextFab = e.target.value;
                      setSkuFabric(nextFab);
                      setCustomSkuInput(
                        buildStandardizedSku({
                          fabric: nextFab,
                          style: skuStyle,
                          color: skuColor,
                          modelNumber: skuModelNum,
                          size: skuSize,
                        })
                      );
                    }}
                  >
                    {activePreset.fabricChoices.map((fc) => (
                      <option key={fc.code} value={fc.code}>
                        {isAr ? fc.ar : fc.en}
                      </option>
                    ))}
                  </select>

                  <select
                    className="sheets-select sku-mini-select"
                    aria-label={isAr ? 'الستايل والقصة' : 'Cut / Style'}
                    value={skuStyle}
                    onChange={(e) => {
                      const nextStyle = e.target.value;
                      setSkuStyle(nextStyle);
                      setCustomSkuInput(
                        buildStandardizedSku({
                          fabric: skuFabric,
                          style: nextStyle,
                          color: skuColor,
                          modelNumber: skuModelNum,
                          size: skuSize,
                        })
                      );
                    }}
                  >
                    {activePreset.styleOptions.map((st) => (
                      <option key={st.code} value={st.code}>
                        {isAr ? st.ar : st.en}
                      </option>
                    ))}
                  </select>

                  <select
                    className="sheets-select sku-mini-select"
                    aria-label={isAr ? 'اللون' : 'Color'}
                    value={skuColor}
                    onChange={(e) => {
                      const nextColor = e.target.value;
                      setSkuColor(nextColor);
                      setCustomSkuInput(
                        buildStandardizedSku({
                          fabric: skuFabric,
                          style: skuStyle,
                          color: nextColor,
                          modelNumber: skuModelNum,
                          size: skuSize,
                        })
                      );
                    }}
                  >
                    {SKU_COLOR_OPTIONS.map((col) => (
                      <option key={col.code} value={col.code}>
                        {isAr ? col.ar : col.en}
                      </option>
                    ))}
                  </select>

                  <select
                    className="sheets-select sku-mini-select"
                    aria-label={isAr ? 'رقم الموديل 01..10' : 'Model # 01..10'}
                    value={skuModelNum}
                    onChange={(e) => {
                      const nextNum = e.target.value;
                      setSkuModelNum(nextNum);
                      setCustomSkuInput(
                        buildStandardizedSku({
                          fabric: skuFabric,
                          style: skuStyle,
                          color: skuColor,
                          modelNumber: nextNum,
                          size: skuSize,
                        })
                      );
                    }}
                  >
                    {SKU_MODEL_NUMBERS.map((num) => (
                      <option key={num} value={num}>
                        #{num}
                      </option>
                    ))}
                  </select>

                  <select
                    className="sheets-select sku-mini-select"
                    aria-label={isAr ? 'المقاس' : 'Size'}
                    value={skuSize}
                    onChange={(e) => {
                      const nextSz = e.target.value;
                      setSkuSize(nextSz);
                      setCustomSkuInput(
                        buildStandardizedSku({
                          fabric: skuFabric,
                          style: skuStyle,
                          color: skuColor,
                          modelNumber: skuModelNum,
                          size: nextSz,
                        })
                      );
                    }}
                  >
                    {SKU_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    className="sheets-input erp-sku-preview-input tabular-nums"
                    dir="ltr"
                    value={customSkuInput}
                    onChange={(e) => setCustomSkuInput(e.target.value.toUpperCase())}
                    placeholder="LF-DN-WD-NY-01-M"
                    aria-label={isAr ? 'الكود المولد' : 'Generated SKU'}
                  />

                  <input
                    type="text"
                    className="sheets-input"
                    value={newSkuNameAr}
                    onChange={(e) => setNewSkuNameAr(e.target.value)}
                    placeholder={isAr ? 'اسم الموديل بالعربية (اختياري)' : 'Arabic Name (optional)'}
                    aria-label={isAr ? 'اسم الموديل' : 'Model Name'}
                  />

                  <div className="erp-sku-num-pair">
                    <label className="erp-sku-mini-field">
                      <span>{isAr ? 'التكلفة $' : 'Cost $'}</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        className="erp-inline-num-input tabular-nums"
                        value={newSkuCostUsd}
                        onChange={(e) => setNewSkuCostUsd(Number(e.target.value))}
                      />
                    </label>
                    <label className="erp-sku-mini-field">
                      <span>{isAr ? 'البيع $' : 'Sell $'}</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        className="erp-inline-num-input tabular-nums"
                        value={newSkuSellUsd}
                        onChange={(e) => setNewSkuSellUsd(Number(e.target.value))}
                      />
                    </label>
                    <label className="erp-sku-mini-field">
                      <span>{isAr ? 'شحن/تغليف $' : 'Ship $'}</span>
                      <input
                        type="number"
                        min={0}
                        step="0.25"
                        className="erp-inline-num-input tabular-nums"
                        value={newSkuShippingUsd}
                        onChange={(e) => setNewSkuShippingUsd(Number(e.target.value))}
                      />
                    </label>
                    <label className="erp-sku-mini-field">
                      <span>{isAr ? 'الكمية' : 'Qty'}</span>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        className="erp-inline-num-input tabular-nums"
                        value={newSkuProduced}
                        onChange={(e) => setNewSkuProduced(Number(e.target.value))}
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary erp-btn-sm"
                    onClick={handleAddStandardizedSkuVariant}
                    disabled={!isValidStandardizedSku(customSkuInput)}
                  >
                    {isAr ? '+ إضافة الموديل للمخزون' : '+ Add SKU Variant'}
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        <div className="erp-table-scroll">
          <table className="erp-data-table">
            <thead>
              <tr>
                <th>{isAr ? 'الكود' : 'SKU'}</th>
                <th>{isAr ? 'اسم المنتج والتاريخ' : 'Product & Date'}</th>
                <th>{isAr ? 'التكلفة' : 'Cost'}</th>
                <th>{isAr ? 'سعر البيع' : 'Sell Price'}</th>
                <th>{isAr ? 'تكلفة الشحن/تغليف ($)' : 'Shipping/Pkg ($)'}</th>
                <th>{isAr ? 'المنتج' : 'Produced'}</th>
                <th>{isAr ? 'المباع' : 'Sold'}</th>
                <th>{isAr ? 'إجمالي المبيعات' : 'Total Sales'}</th>
                <th>{isAr ? 'صافي الربح' : 'Net Profit'}</th>
                <th>{isAr ? 'المتبقي' : 'Remaining'}</th>
                <th>{isAr ? 'حالة المخزون' : 'Stock Status'}</th>
              </tr>
            </thead>
            <tbody>
              {activeCycle.modelsInventory.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <div style={{ textAlign: 'center', padding: '1.25rem 0.5rem', color: '#7D756D' }}>
                      {isAr
                        ? `لا توجد بيانات مبيعات أو موديلات مسجلة لشهر ${activeCycle.monthKey} بعد (0). يمكنك استيراد ملف Excel/CSV أو الضغط على Sync Now لتعبئة هذا الشهر فقط.`
                        : `No models or sales recorded for ${activeCycle.monthKey} yet (0). Import Excel/CSV or click Sync Now to assign data to this month.`}
                    </div>
                  </td>
                </tr>
              ) : (
                activeCycle.modelsInventory.map((item) => {
                  const remaining = Math.max(
                    0,
                    item.producedUnits - item.soldUnits
                  );
                  const isUnstartedZero =
                    item.producedUnits === 0 && item.soldUnits === 0;
                  const isLow = !isUnstartedZero && remaining < LOW_STOCK_THRESHOLD;
                  const unitCostUsd =
                    item.unitCostUsd ?? sypToUsd(item.unitCostSyp, exchangeRate);
                  const sellPriceUsd =
                    item.unitPriceUsd ?? sypToUsd(item.retailPriceSyp, exchangeRate);
                  const shippingPkgUsd = getModelUnitShippingUsd(item);
                  const rowShippingTotalUsd =
                    Math.round(shippingPkgUsd * item.soldUnits * 100) / 100;
                  const rowSalesUsd =
                    item.soldAmountUsd ??
                    Math.round(sellPriceUsd * item.soldUnits * 100) / 100;
                  const rowProfitUsd =
                    Math.round(
                      (sellPriceUsd - unitCostUsd - shippingPkgUsd) *
                        item.soldUnits *
                        100
                    ) / 100;

                  return (
                    <tr
                      key={item.sku}
                      className={isLow ? 'is-low-stock-row' : undefined}
                    >
                      <td className="tabular-nums">
                        {editingSkuRowKey === item.sku && selectedTab !== 'annual' ? (
                          <div className="erp-sku-edit-inline">
                            <input
                              type="text"
                              className="erp-inline-text-input tabular-nums"
                              dir="ltr"
                              value={editingSkuDraft}
                              onChange={(e) =>
                                setEditingSkuDraft(e.target.value.toUpperCase())
                              }
                            />
                            <div className="erp-sku-edit-actions">
                              <button
                                type="button"
                                className="sku-mini-btn is-save"
                                onClick={() =>
                                  handleRenameModelSku(item.sku, editingSkuDraft)
                                }
                              >
                                ✓
                              </button>
                              <button
                                type="button"
                                className="sku-mini-btn"
                                onClick={() => setEditingSkuRowKey(null)}
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="erp-sku-code-stack">
                            <strong dir="ltr">{item.sku}</strong>
                            {isValidStandardizedSku(item.sku) ? (
                              <span className="sku-validation-pill is-valid">
                                {isAr ? 'معياري ✓' : '6-Part ✓'}
                              </span>
                            ) : selectedTab !== 'annual' ? (
                              <button
                                type="button"
                                className="sku-upgrade-btn"
                                onClick={() => {
                                  setEditingSkuRowKey(item.sku);
                                  setEditingSkuDraft(
                                    suggestStandardizedSkuFromLegacy(
                                      item.sku,
                                      item.lineId,
                                      item.categoryEn
                                    )
                                  );
                                }}
                              >
                                {isAr ? 'ترقية إلى 6 أجزاء' : 'Upgrade SKU'}
                              </button>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="erp-sku-cell">
                          <strong>{isAr ? item.nameAr : item.nameEn}</strong>
                          <span>
                            {item.saleDate ? `${item.saleDate} · ` : ''}
                            {isAr ? item.fabricAr : item.fabricEn} · {item.sizeSummary}
                          </span>
                        </div>
                      </td>
                      <td className="tabular-nums">
                        {fmt(unitCostUsd)}
                      </td>
                      <td className="tabular-nums">
                        {fmt(sellPriceUsd)}
                      </td>
                      <td className="tabular-nums">
                        {selectedTab === 'annual' ? (
                          <span>
                            ${shippingPkgUsd.toFixed(2)}
                          </span>
                        ) : (
                          <div className="erp-shipping-cell-wrap">
                            <input
                              type="number"
                              min={0}
                              max={1000}
                              step="0.25"
                              className="erp-inline-num-input erp-shipping-num-input tabular-nums"
                              value={shippingPkgUsd}
                              aria-label={`${item.sku} shipping packaging usd`}
                              onChange={(e) =>
                                handleModelStockChange(
                                  item.sku,
                                  'shippingPackagingUsd',
                                  Number(e.target.value)
                                )
                              }
                            />
                            {rowShippingTotalUsd > 0 && (
                              <span className="erp-shipping-row-sub">
                                -{fmt(rowShippingTotalUsd)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td>
                        {selectedTab === 'annual' ? (
                          <span className="tabular-nums">{item.producedUnits}</span>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            max={1999}
                            className="erp-inline-num-input tabular-nums"
                            value={item.producedUnits}
                            aria-label={`${item.sku} produced`}
                            onChange={(e) =>
                              handleModelStockChange(
                                item.sku,
                                'producedUnits',
                                Number(e.target.value)
                              )
                            }
                          />
                        )}
                      </td>
                      <td>
                        {selectedTab === 'annual' ? (
                          <span className="tabular-nums">{item.soldUnits}</span>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            max={item.producedUnits}
                            className="erp-inline-num-input tabular-nums"
                            value={item.soldUnits}
                            aria-label={`${item.sku} sold`}
                            onChange={(e) =>
                              handleModelStockChange(
                                item.sku,
                                'soldUnits',
                                Number(e.target.value)
                              )
                            }
                          />
                        )}
                      </td>
                      <td className="tabular-nums">
                        <strong>{fmt(rowSalesUsd)}</strong>
                      </td>
                      <td className="tabular-nums">
                        <span
                          className={
                            rowProfitUsd < 0 ? 'erp-profit-neg' : 'erp-profit-pair'
                          }
                        >
                          {fmt(rowProfitUsd)}
                        </span>
                      </td>
                      <td className="tabular-nums">
                        <strong>{remaining}</strong>
                      </td>
                      <td>
                        {isUnstartedZero ? (
                          <span className="stock-ok-flag">
                            {isAr ? 'بداية الدورة (0)' : 'Cycle Start (0)'}
                          </span>
                        ) : isLow ? (
                          <span className="low-stock-flag">
                            {isAr
                              ? `تنبيه نقص (< 3)`
                              : `Low Stock (${remaining})`}
                          </span>
                        ) : (
                          <span className="stock-ok-flag">
                            {isAr ? 'متوفر' : 'Healthy'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {activeCycle.modelsInventory.length > 0 && (() => {
              const totalInventoryValueAtCostUsd = activeCycle.modelsInventory.reduce(
                (s, item) => {
                  const unitCostUsd =
                    item.unitCostUsd ?? sypToUsd(item.unitCostSyp, exchangeRate);
                  const remaining = Math.max(0, item.producedUnits - item.soldUnits);
                  return s + unitCostUsd * remaining;
                },
                0
              );
              const totalExpectedProfitUsd = activeCycle.modelsInventory.reduce(
                (s, item) => {
                  const unitCostUsd =
                    item.unitCostUsd ?? sypToUsd(item.unitCostSyp, exchangeRate);
                  const sellPriceUsd =
                    item.unitPriceUsd ?? sypToUsd(item.retailPriceSyp, exchangeRate);
                  const shippingPkgUsd = item.shippingPackagingUsd ?? 0;
                  return (
                    s +
                    (sellPriceUsd - unitCostUsd - shippingPkgUsd) * item.producedUnits
                  );
                },
                0
              );
              const totalSoldSalesUsd = activeCycle.modelsInventory.reduce(
                (s, item) => {
                  const sellPriceUsd =
                    item.unitPriceUsd ?? sypToUsd(item.retailPriceSyp, exchangeRate);
                  return (
                    s +
                    (item.soldAmountUsd ??
                      Math.round(sellPriceUsd * item.soldUnits * 100) / 100)
                  );
                },
                0
              );
              const totalRemainingUnits = activeCycle.modelsInventory.reduce(
                (s, m) => s + Math.max(0, m.producedUnits - m.soldUnits),
                0
              );

              return (
                <tfoot>
                  <tr className="erp-table-tfoot-summary tabular-nums">
                    <td colSpan={4}>
                      <strong>
                        {isAr
                          ? 'إجمالي قيمة المخزون بالتكلفة'
                          : 'Total Inventory Value at Cost'}
                      </strong>
                      <div className="erp-tfoot-note">
                        {fmt(totalInventoryValueAtCostUsd)}
                      </div>
                    </td>
                    <td>
                      <strong>{fmt(totals.totalShippingCostUsd)}</strong>
                    </td>
                    <td>
                      <strong>
                        {activeCycle.modelsInventory
                          .reduce((s, m) => s + m.producedUnits, 0)
                          .toLocaleString('en-US')}
                      </strong>
                    </td>
                    <td>
                      <strong>
                        {activeCycle.modelsInventory
                          .reduce((s, m) => s + m.soldUnits, 0)
                          .toLocaleString('en-US')}
                      </strong>
                    </td>
                    <td>
                      <strong>{fmt(totalSoldSalesUsd)}</strong>
                    </td>
                    <td>
                      <strong className="erp-profit-pair">
                        {fmt(totalExpectedProfitUsd)}
                      </strong>
                      <div className="erp-tfoot-note">
                        {isAr ? 'إجمالي الربح المتوقع' : 'Expected Profit'}
                      </div>
                    </td>
                    <td>
                      <strong>{totalRemainingUnits.toLocaleString('en-US')}</strong>
                    </td>
                    <td>
                      <span className="erp-tfoot-note">
                        {isAr ? 'محدّث لحظياً' : 'Live Net'}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              );
            })()}
          </table>
        </div>
      </section>

      {/* Editable 14 Syrian Governorates Shipping Pricing Table linked to Firestore shipping_rates */}
      <section className="sheets-section-card erp-shipping-rates-panel">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? 'تسعيرة الشحن والتوصيل للمحافظات (shipping_rates)'
                : 'Shipping Rates by Governorate (shipping_rates)'}
            </h3>
            <p className="sheets-section-desc" style={{ marginBottom: 0 }}>
              {isAr
                ? 'تحكّمي بأجرة الشحن والتوصيل للمحافظات السورية الـ 14 بالدولار. عند الحفظ تتحدّث مجموعة shipping_rates في Cloud Firestore وسلة المشتريات للزبائن تلقائياً.'
                : 'Configure USD delivery rates for all 14 Syrian governorates. Saving updates Cloud Firestore (shipping_rates) and syncs directly with Customer Cart Checkout.'}
            </p>
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-secondary erp-btn-sm"
              disabled={savingShipping}
              onClick={() => {
                setShippingDrafts(DEFAULT_SHIPPING_RATES.map((r) => ({ ...r })));
                setShippingNotice({
                  text: isAr
                    ? 'تمت تعبئة الأسعار الافتراضية (اللاذقية $2.00، الوسطى/دمشق $3.50، البقية $4.50). اضغطي "حفظ تسعيرة الشحن" للتثبيت.'
                    : 'Reset draft fees to default rates (Latakia $2.00, Central/Damascus $3.50, Others $4.50). Click Save Shipping Rates to apply.',
                });
              }}
            >
              {isAr ? 'استعادة الأسعار الافتراضية' : 'Reset Defaults'}
            </button>
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={savingShipping || !onSaveAllShippingRates}
              onClick={handleSaveShippingRatesClick}
            >
              {savingShipping
                ? isAr
                  ? 'جارٍ الحفظ...'
                  : 'Saving...'
                : isAr
                  ? 'حفظ تسعيرة الشحن'
                  : 'Save Shipping Rates'}
            </button>
          </div>
        </div>

        {shippingNotice && (
          <div
            className={`sheets-notice${shippingNotice.isError ? ' is-error' : ''}`}
            role="status"
          >
            {shippingNotice.text}
          </div>
        )}

        <div className="erp-table-scroll">
          <table className="erp-data-table erp-shipping-table">
            <thead>
              <tr>
                <th>#</th>
                <th>{isAr ? 'المحافظة' : 'Governorate'}</th>
                <th>{isAr ? 'الاسم بالإنجليزية' : 'Arabic Name'}</th>
                <th>{isAr ? 'مدة التوصيل المتوقعة' : 'Estimated Delivery'}</th>
                <th>{isAr ? 'أجرة الشحن (USD $)' : 'Shipping Rate ($ USD)'}</th>
              </tr>
            </thead>
            <tbody>
              {shippingDrafts.map((gov, idx) => (
                <tr key={gov.id}>
                  <td className="tabular-nums">{idx + 1}</td>
                  <td>
                    <strong>{isAr ? gov.governorateNameAr : gov.governorateNameEn}</strong>
                  </td>
                  <td>
                    <span className="erp-shipping-alt-name">
                      {isAr ? gov.governorateNameEn : gov.governorateNameAr}
                    </span>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="erp-inline-text-input"
                      value={gov.estimatedDays ?? ''}
                      placeholder="1-3 days"
                      aria-label={`${gov.governorateNameEn} estimated days`}
                      onChange={(e) =>
                        handleShippingDaysDraftChange(gov.id, e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <div className="erp-shipping-usd-cell">
                      <span className="erp-usd-prefix">$</span>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        step="0.5"
                        className="erp-inline-num-input tabular-nums"
                        value={gov.feeUsd}
                        aria-label={`${gov.governorateNameEn} shipping fee usd`}
                        onChange={(e) =>
                          handleShippingRateDraftChange(
                            gov.id,
                            Number(e.target.value)
                          )
                        }
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
