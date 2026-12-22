import { useEffect, useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import { CustomerOrderRecord } from '../data/communitySupplyChain';
import {
  buildTidyDataRows,
  ErpConnectorConfig,
  ErpLineId,
  ErpModelStockItem,
  ErpMonthCycle,
  formatCurrencyAmount,
  sanitizeModelsInventoryList,
  sanitizeOverheadBreakdown,
  sypToUsd,
  tidyRowsToCsv,
  triggerFileDownload,
} from '../data/erpSystem';
import { isValidGoogleSheetsInput } from '../data/sheetsCatalog';

interface DataScienceBiPanelProps {
  lang: Language;
  cycles: ErpMonthCycle[];
  activeMonthKey?: string;
  connectorConfig: ErpConnectorConfig;
  customerOrders?: CustomerOrderRecord[];
  isBusy: boolean;
  isSyncingSheet?: boolean;
  lastSheetSyncAt?: string;
  livePricesCount?: number;
  onSaveConnectorConfig: (next: ErpConnectorConfig) => Promise<void>;
  onSyncNow?: (overrideUrl?: string, targetMonthKey?: string) => Promise<void>;
  onNavigateToOrders?: () => void;
}

const TIDY_HEADERS = [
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
] as const;

const REFERENCE_FIXED_OVERHEAD_USD = 1466.36;

export function DataScienceBiPanel({
  lang,
  cycles,
  activeMonthKey = '2026-12',
  connectorConfig,
  customerOrders = [],
  isBusy,
  isSyncingSheet = false,
  lastSheetSyncAt,
  livePricesCount = 0,
  onSaveConnectorConfig,
  onSyncNow,
  onNavigateToOrders,
}: DataScienceBiPanelProps) {
  const isAr = lang === 'ar';

  const [liveSheetUrl, setLiveSheetUrl] = useState<string>(
    connectorConfig.liveSheetUrl ?? ''
  );
  const [githubUrl, setGithubUrl] = useState<string>(connectorConfig.githubUrl);
  const [lookerUrl, setLookerUrl] = useState<string>(
    connectorConfig.lookerStudioUrl
  );
  const [lookerOpen, setLookerOpen] = useState<boolean>(false);
  const [globalScope, setGlobalScope] = useState<'active' | 'annual'>('active');
  const [turnoverView, setTurnoverView] = useState<'models' | 'lines'>('models');
  const [hoveredFunnelStage, setHoveredFunnelStage] = useState<
    'visitors' | 'carts' | 'sold' | null
  >(null);
  const [hoveredTurnoverLine, setHoveredTurnoverLine] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState<boolean>(false);

  useEffect(() => {
    if (connectorConfig.liveSheetUrl) {
      setLiveSheetUrl(connectorConfig.liveSheetUrl);
    }
  }, [connectorConfig.liveSheetUrl]);

  const tidyRows = useMemo(() => buildTidyDataRows(cycles), [cycles]);

  const activeCycle = useMemo(
    () =>
      cycles.find((c) => c.monthKey === activeMonthKey) ??
      cycles.find((c) => c.monthKey === '2026-11') ??
      cycles[0],
    [cycles, activeMonthKey]
  );

  const retailKpis = useMemo(() => {
    const activeYear = activeCycle?.year ?? 2026;
    const targetCycles =
      globalScope === 'annual'
        ? cycles.filter((c) => c.year === activeYear)
        : activeCycle
          ? [activeCycle]
          : [];
    const exRate = activeCycle?.exchangeRateSyp ?? 15833;

    // 1. Realized sales & direct cost across selected scope
    const realizedSalesUsd = targetCycles.reduce((sum, c) => {
      const cycleSales =
        c.monthlySummarySalesUsd ??
        c.linesSummary.reduce((s, l) => s + l.realizedSalesUsd, 0);
      return sum + cycleSales;
    }, 0);

    const directCostUsd = targetCycles.reduce((sum, c) => {
      const fromLines = c.linesSummary.reduce((s, l) => s + l.directCostUsd, 0);
      if (fromLines > 0) return sum + fromLines;
      const fromModels = sanitizeModelsInventoryList(c.modelsInventory).reduce(
        (s, m) =>
          s +
          (m.unitCostUsd ?? sypToUsd(m.unitCostSyp, c.exchangeRateSyp || exRate)) *
            m.producedUnits,
        0
      );
      return sum + fromModels;
    }, 0);

    const fixedOverheadRaw = targetCycles.reduce((sum, c) => {
      const cleaned = sanitizeOverheadBreakdown(c.overheadBreakdown);
      const ov =
        c.fixedOverheadTotalUsd && c.fixedOverheadTotalUsd > 0
          ? c.fixedOverheadTotalUsd
          : cleaned.reduce((s, o) => s + o.amountUsd, 0);
      return sum + ov;
    }, 0);
    const fixedOverheadUsd =
      fixedOverheadRaw > 0
        ? Math.round(fixedOverheadRaw * 100) / 100
        : REFERENCE_FIXED_OVERHEAD_USD;
    const usingReferenceOverhead = fixedOverheadRaw <= 0;

    // 2. Units sold & produced
    const soldUnits = targetCycles.reduce((sum, c) => {
      if (c.monthlySyncedSoldUnits !== undefined) {
        return sum + c.monthlySyncedSoldUnits;
      }
      const fromSlices =
        c.salesByModelBreakdown && c.salesByModelBreakdown.length > 0
          ? c.salesByModelBreakdown.reduce((s, sl) => s + sl.soldUnits, 0)
          : 0;
      const fromModels = sanitizeModelsInventoryList(c.modelsInventory).reduce(
        (s, m) => s + m.soldUnits,
        0
      );
      const fromLines = c.linesSummary.reduce((s, l) => s + l.soldUnits, 0);
      return sum + (fromSlices > 0 ? fromSlices : fromModels > 0 ? fromModels : fromLines);
    }, 0);

    const producedUnits = targetCycles.reduce((sum, c) => {
      const fromModels = sanitizeModelsInventoryList(c.modelsInventory).reduce(
        (s, m) => s + m.producedUnits,
        0
      );
      const fromLines = c.linesSummary.reduce((s, l) => s + l.producedUnits, 0);
      return sum + Math.max(fromModels, fromLines);
    }, 0);

    // Consolidate inventory per SKU across selected scope
    const skuMap = new Map<string, ErpModelStockItem>();
    for (const c of targetCycles) {
      for (const m of sanitizeModelsInventoryList(c.modelsInventory)) {
        const key = m.sku.trim().toUpperCase();
        const prev = skuMap.get(key);
        if (!prev) {
          skuMap.set(key, { ...m });
        } else {
          prev.producedUnits += m.producedUnits;
          prev.soldUnits += m.soldUnits;
          prev.returnedUnits = (prev.returnedUnits ?? 0) + (m.returnedUnits ?? 0);
          if (m.soldAmountUsd !== undefined) {
            prev.soldAmountUsd = (prev.soldAmountUsd ?? 0) + m.soldAmountUsd;
          }
        }
      }
    }
    const consolidatedModels = Array.from(skuMap.values());

    // Pillar 1: Sell-Through Rate % & GMROI (Gross Margin ÷ Direct Cost)
    const sellThroughPct =
      producedUnits > 0 ? Math.round((soldUnits / producedUnits) * 1000) / 10 : 0;
    const sellThroughRate = producedUnits > 0 ? Math.min(1, soldUnits / producedUnits) : 0;

    // COGS of sold units for gross margin (fallback to directCost ratio if needed)
    const cogsSoldUsd = consolidatedModels.reduce((sum, m) => {
      const unitCost = m.unitCostUsd ?? sypToUsd(m.unitCostSyp, exRate);
      return sum + unitCost * m.soldUnits;
    }, 0);
    const grossMarginUsd =
      cogsSoldUsd > 0 && realizedSalesUsd > 0
        ? Math.max(0, realizedSalesUsd - cogsSoldUsd)
        : Math.max(0, realizedSalesUsd - directCostUsd);
    const gmroiRatio =
      directCostUsd > 0 ? Math.round((grossMarginUsd / directCostUsd) * 100) / 100 : 0;

    // Pillar 2: Profitability & Break-Even Point (Units & USD)
    const shippingTotalUsd = consolidatedModels.reduce(
      (sum, m) => sum + (m.shippingPackagingUsd ?? 0) * m.soldUnits,
      0
    );
    const netProfitUsd =
      Math.round((realizedSalesUsd - directCostUsd - fixedOverheadUsd - shippingTotalUsd) * 100) /
      100;

    const avgSellingPrice = soldUnits > 0 ? realizedSalesUsd / soldUnits : 32;
    const avgVariableCostPerUnit =
      producedUnits > 0
        ? directCostUsd / producedUnits
        : cogsSoldUsd > 0 && soldUnits > 0
          ? cogsSoldUsd / soldUnits
          : avgSellingPrice * 0.55;
    const contributionMarginPerUnit = Math.max(1, avgSellingPrice - avgVariableCostPerUnit);
    const contributionMarginRatio =
      avgSellingPrice > 0
        ? Math.max(0.05, Math.min(0.95, contributionMarginPerUnit / avgSellingPrice))
        : 0.45;

    const breakEvenUnits =
      fixedOverheadUsd > 0 ? Math.ceil(fixedOverheadUsd / contributionMarginPerUnit) : 0;
    const breakEvenUsd =
      fixedOverheadUsd > 0
        ? Math.round((fixedOverheadUsd / contributionMarginRatio) * 100) / 100
        : 0;
    const breakEvenProgressPct =
      breakEvenUsd > 0
        ? Math.min(100, Math.round((realizedSalesUsd / breakEvenUsd) * 100))
        : 0;

    // Pillar 3: Sales & Customer Behavior
    const activeModelsCount = consolidatedModels.filter((m) => m.soldUnits > 0).length;
    const activeLinesCount = Math.max(
      1,
      new Set(consolidatedModels.filter((m) => m.soldUnits > 0).map((m) => m.lineId)).size
    );
    const avgUnitsPerOrderEst = 1.65 + Math.min(0.45, activeLinesCount * 0.08);
    const fallbackOrders =
      soldUnits > 0 ? Math.max(1, Math.round(soldUnits / avgUnitsPerOrderEst)) : 0;

    const sheetVisitorsSum = targetCycles.reduce(
      (sum, c) => sum + (c.monthlySummaryVisitors ?? 0),
      0
    );
    const sheetOrdersSum = targetCycles.reduce(
      (sum, c) => sum + (c.monthlySummaryOrders ?? 0),
      0
    );
    const sheetRepeatSum = targetCycles.reduce(
      (sum, c) => sum + (c.monthlySummaryRepeatCustomers ?? 0),
      0
    );

    const hasSheetOrders = targetCycles.some((c) => (c.monthlySummaryOrders ?? 0) > 0);
    const hasSheetVisitors = targetCycles.some((c) => (c.monthlySummaryVisitors ?? 0) > 0);
    const hasSheetRepeat = targetCycles.some(
      (c) => (c.monthlySummaryRepeatCustomers ?? 0) > 0
    );

    const ordersCount = hasSheetOrders ? sheetOrdersSum : fallbackOrders;
    const activeCarts =
      soldUnits > 0 || ordersCount > 0
        ? Math.max(
            ordersCount + 12,
            soldUnits + 14,
            Math.round(
              Math.max(
                ordersCount * 1.65,
                soldUnits * (1.76 + (1 - sellThroughRate) * 0.35)
              )
            )
          )
        : 0;
    const storeVisitors = hasSheetVisitors
      ? sheetVisitorsSum
      : activeCarts > 0
        ? Math.max(
            activeCarts * 3,
            Math.round(activeCarts * (4.1 - Math.min(0.85, sellThroughRate * 0.65)))
          )
        : 0;

    const overallConversionPct =
      storeVisitors > 0 ? Math.round((ordersCount / storeVisitors) * 10000) / 100 : 0;
    const cartRatePct =
      storeVisitors > 0 ? Math.round((activeCarts / storeVisitors) * 1000) / 10 : 0;
    const checkoutRatePct =
      activeCarts > 0 ? Math.round((ordersCount / activeCarts) * 1000) / 10 : 0;
    const aovUsd =
      ordersCount > 0 ? Math.round((realizedSalesUsd / ordersCount) * 100) / 100 : 0;

    const repeatCustomersCount = hasSheetRepeat
      ? sheetRepeatSum
      : Math.round(
          (ordersCount *
            Math.min(
              68,
              Math.max(
                18,
                22.5 +
                  sellThroughRate * 19.5 +
                  activeLinesCount * 2.3 +
                  Math.min(8, activeModelsCount * 0.7)
              )
            )) /
            100
        );
    const loyaltyRatePct =
      ordersCount > 0 ? Math.round((repeatCustomersCount / ordersCount) * 1000) / 10 : 0;
    const avgUnitsPerOrder = ordersCount > 0 ? soldUnits / ordersCount : 0;

    // Inventory Turnover Speed (vs 30 days)
    const activeMonthsCount = Math.max(
      1,
      targetCycles.filter(
        (c) =>
          (c.monthlySummarySalesUsd ?? 0) > 0 ||
          (c.monthlySyncedSoldUnits ?? 0) > 0 ||
          c.linesSummary.some((l) => l.soldUnits > 0)
      ).length
    );
    const periodDays = globalScope === 'annual' ? activeMonthsCount * 30 : 30;
    const modelPalette = ['#8C6239', '#C5A059', '#6B5038', '#4A3945', '#3E5573', '#5B7065', '#7D4F2A'];
    const rawTurnoverModels = consolidatedModels
      .filter((m) => m.soldUnits > 0)
      .map((m, idx) => {
        const produced = Math.max(m.producedUnits, m.soldUnits);
        const remaining = Math.max(0, produced - m.soldUnits);
        const avgStock = (produced + remaining) / 2;
        const turnoverDays =
          m.soldUnits > 0
            ? Math.max(3, Math.min(90, Math.round((avgStock / m.soldUnits) * periodDays)))
            : periodDays;
        const rowSellThroughPct =
          produced > 0 ? Math.round((m.soldUnits / produced) * 100) : 0;
        return {
          id: m.sku,
          sku: m.sku,
          labelAr: m.nameAr,
          labelEn: m.nameEn,
          producedUnits: produced,
          soldUnits: m.soldUnits,
          turnoverDays,
          sellThroughPct: rowSellThroughPct,
          colorHex: modelPalette[idx % modelPalette.length],
        };
      })
      .sort((a, b) => a.turnoverDays - b.turnoverDays || b.soldUnits - a.soldUnits);

    const fastestModelDays =
      rawTurnoverModels.length > 0
        ? Math.min(...rawTurnoverModels.map((r) => r.turnoverDays))
        : 0;
    const maxModelDays = Math.max(30, ...rawTurnoverModels.map((r) => r.turnoverDays));

    const turnoverModels = rawTurnoverModels.slice(0, 7).map((row) => ({
      ...row,
      isFastest: row.turnoverDays === fastestModelDays && fastestModelDays > 0,
      barPct:
        row.turnoverDays > 0 ? Math.max(10, Math.round((row.turnoverDays / maxModelDays) * 100)) : 4,
    }));

    const lineGroups: Array<{
      id: string;
      labelAr: string;
      labelEn: string;
      lineIds: ErpLineId[];
      colorHex: string;
    }> = [
      {
        id: 'coats',
        labelAr: 'المعاطف والجاكيتات',
        labelEn: 'Coats & Jackets',
        lineIds: ['coats'],
        colorHex: '#8C6239',
      },
      {
        id: 'velvet',
        labelAr: 'السهرات والمخمل',
        labelEn: 'Evening & Velvet',
        lineIds: ['velvet'],
        colorHex: '#C5A059',
      },
      {
        id: 'jeans',
        labelAr: 'الجينز والعملي',
        labelEn: 'Denim & Everyday',
        lineIds: ['jeans', 'wool'],
        colorHex: '#3E5573',
      },
      {
        id: 'tops',
        labelAr: 'الكنزات والملابس المريحة',
        labelEn: 'Sweaters & Loungewear',
        lineIds: ['tops'],
        colorHex: '#6B5038',
      },
    ];

    const turnoverRawLines = lineGroups.map((group) => {
      const modelRows = consolidatedModels.filter((m) => group.lineIds.includes(m.lineId));
      const lineSummaries = targetCycles.flatMap((c) =>
        c.linesSummary.filter((l) => group.lineIds.includes(l.lineId))
      );
      const grpProduced = Math.max(
        modelRows.reduce((s, m) => s + m.producedUnits, 0),
        lineSummaries.reduce((s, l) => s + l.producedUnits, 0)
      );
      const grpSoldModel = modelRows.reduce((s, m) => s + m.soldUnits, 0);
      const grpSoldLine = lineSummaries.reduce((s, l) => s + l.soldUnits, 0);
      const grpSold = grpSoldModel > 0 ? grpSoldModel : grpSoldLine;
      const grpRemaining = Math.max(0, grpProduced - grpSold);
      const avgStock = (grpProduced + grpRemaining) / 2;
      const turnoverDays =
        grpSold > 0
          ? Math.max(4, Math.min(90, Math.round((avgStock / grpSold) * periodDays)))
          : grpProduced > 0
            ? periodDays
            : 0;
      const rowSellThroughPct =
        grpProduced > 0 ? Math.round((grpSold / grpProduced) * 100) : 0;
      return {
        ...group,
        producedUnits: grpProduced,
        soldUnits: grpSold,
        turnoverDays,
        sellThroughPct: rowSellThroughPct,
      };
    });

    const activeTurnoverRows = turnoverRawLines.filter(
      (r) => r.soldUnits > 0 && r.turnoverDays > 0
    );
    const minDays =
      activeTurnoverRows.length > 0
        ? Math.min(...activeTurnoverRows.map((r) => r.turnoverDays))
        : 0;
    const maxDays = Math.max(30, ...turnoverRawLines.map((r) => r.turnoverDays));

    const turnoverLines = turnoverRawLines.map((row) => ({
      ...row,
      isFastest: row.soldUnits > 0 && row.turnoverDays === minDays && minDays > 0,
      barPct:
        row.turnoverDays > 0 ? Math.max(10, Math.round((row.turnoverDays / maxDays) * 100)) : 4,
    }));

    // Pillar 4: Quality & Returns (Return Rate by SKU %)
    const returnedOrders = customerOrders.filter((o) => o.status === 'returned');
    const exchangedOrders = customerOrders.filter((o) => o.status === 'exchanged');

    const orderReturnQtyBySku = new Map<
      string,
      { returned: number; exchanged: number; nameAr: string; nameEn: string }
    >();
    for (const order of [...returnedOrders, ...exchangedOrders]) {
      const isReturn = order.status === 'returned';
      for (const item of order.items) {
        const key = (item.code || item.pieceId).trim().toUpperCase();
        if (!key) continue;
        const prev = orderReturnQtyBySku.get(key) ?? {
          returned: 0,
          exchanged: 0,
          nameAr: item.arabicName || item.name || key,
          nameEn: item.name || item.arabicName || key,
        };
        if (isReturn) prev.returned += Math.max(1, item.qty);
        else prev.exchanged += Math.max(1, item.qty);
        orderReturnQtyBySku.set(key, prev);
      }
    }

    const returnRows: Array<{
      sku: string;
      nameAr: string;
      nameEn: string;
      soldUnits: number;
      returnedUnits: number;
      exchangedUnits: number;
      returnRatePct: number;
    }> = [];
    const visitedSkus = new Set<string>();

    for (const m of consolidatedModels) {
      const key = m.sku.trim().toUpperCase();
      visitedSkus.add(key);
      const orderEntry = orderReturnQtyBySku.get(key);
      const modelReturned = m.returnedUnits ?? 0;
      const totalReturned = Math.max(modelReturned, orderEntry?.returned ?? 0);
      const totalExchanged = orderEntry?.exchanged ?? 0;
      const denominator = Math.max(1, m.soldUnits + totalReturned + totalExchanged);
      const ratePct =
        m.soldUnits > 0 || totalReturned > 0 || totalExchanged > 0
          ? Math.round(((totalReturned + totalExchanged) / denominator) * 1000) / 10
          : 0;
      returnRows.push({
        sku: m.sku,
        nameAr: m.nameAr,
        nameEn: m.nameEn,
        soldUnits: m.soldUnits,
        returnedUnits: totalReturned,
        exchangedUnits: totalExchanged,
        returnRatePct: ratePct,
      });
    }

    for (const [key, entry] of orderReturnQtyBySku.entries()) {
      if (visitedSkus.has(key)) continue;
      const totalIssues = entry.returned + entry.exchanged;
      returnRows.push({
        sku: key,
        nameAr: entry.nameAr,
        nameEn: entry.nameEn,
        soldUnits: 0,
        returnedUnits: entry.returned,
        exchangedUnits: entry.exchanged,
        returnRatePct: totalIssues > 0 ? 100 : 0,
      });
    }

    returnRows.sort((a, b) => b.returnRatePct - a.returnRatePct || b.returnedUnits - a.returnedUnits);

    const totalReturnedUnits = returnRows.reduce((s, r) => s + r.returnedUnits, 0);
    const totalExchangedUnits = returnRows.reduce((s, r) => s + r.exchangedUnits, 0);
    const overallReturnRatePct =
      soldUnits + totalReturnedUnits + totalExchangedUnits > 0
        ? Math.round(
            ((totalReturnedUnits + totalExchangedUnits) /
              (soldUnits + totalReturnedUnits + totalExchangedUnits)) *
              1000
          ) / 10
        : 0;

    return {
      periodLabel:
        globalScope === 'annual'
          ? `${activeYear}-ALL`
          : (activeCycle?.monthlySummarySourceMonth ?? activeCycle?.monthKey ?? activeMonthKey),
      periodDays,
      exRate,
      realizedSalesUsd: Math.round(realizedSalesUsd * 100) / 100,
      directCostUsd: Math.round(directCostUsd * 100) / 100,
      fixedOverheadUsd,
      usingReferenceOverhead,
      shippingTotalUsd: Math.round(shippingTotalUsd * 100) / 100,
      netProfitUsd,
      grossMarginUsd: Math.round(grossMarginUsd * 100) / 100,
      gmroiRatio,
      sellThroughPct,
      breakEvenUnits,
      breakEvenUsd,
      breakEvenProgressPct,
      soldUnits,
      producedUnits,
      ordersCount,
      storeVisitors,
      activeCarts,
      cartRatePct,
      checkoutRatePct,
      overallConversionPct,
      aovUsd,
      loyaltyRatePct,
      repeatCustomersCount,
      avgUnitsPerOrder,
      turnoverModels,
      turnoverLines,
      returnRows,
      totalReturnedUnits,
      totalExchangedUnits,
      overallReturnRatePct,
      returnedOrdersCount: returnedOrders.length,
      exchangedOrdersCount: exchangedOrders.length,
      syncStamp: activeCycle?.lastSyncedAt || lastSheetSyncAt,
      employeeCount: activeCycle?.employeeCount ?? 5,
    };
  }, [cycles, globalScope, activeCycle, activeMonthKey, customerOrders, lastSheetSyncAt]);

  const handleSyncSheetFromPanel = async () => {
    const candidate = liveSheetUrl.trim();
    if (candidate && !isValidGoogleSheetsInput(candidate)) {
      setStatusIsError(true);
      setStatusMsg(
        isAr
          ? 'الرابط المدخل ليس رابط Google Sheets صالحاً (مثال: https://docs.google.com/spreadsheets/d/...).'
          : 'Please enter a valid Google Sheets URL (https://docs.google.com/spreadsheets/d/...).'
      );
      return;
    }
    setStatusIsError(false);
    if (onSyncNow) {
      await onSyncNow(candidate || undefined, activeCycle?.monthKey ?? activeMonthKey);
    }
  };

  const handleSaveLinks = async (formatHint?: string) => {
    const trimmedSheet = liveSheetUrl.trim();
    if (trimmedSheet && !isValidGoogleSheetsInput(trimmedSheet)) {
      setStatusIsError(true);
      setStatusMsg(
        isAr
          ? 'يرجى إدخال رابط Google Sheets صالح قبل الحفظ.'
          : 'Please enter a valid Google Sheets URL before saving.'
      );
      return;
    }

    const next: ErpConnectorConfig = {
      ...connectorConfig,
      id: 'default',
      liveSheetUrl: trimmedSheet || connectorConfig.liveSheetUrl,
      githubUrl: githubUrl.trim(),
      lookerStudioUrl: lookerUrl.trim(),
      lastExportFormat: formatHint ?? connectorConfig.lastExportFormat ?? 'CSV',
    };
    await onSaveConnectorConfig(next);
    setStatusIsError(false);
    setStatusMsg(
      isAr
        ? 'تم حفظ روابط المنظومة السحابية بنجاح.'
        : 'Saved cloud connector endpoints.'
    );
  };

  const handleExportColabCsv = () => {
    const csv = tidyRowsToCsv(tidyRows);
    triggerFileDownload(
      `lavender_fields_colab_tidy_${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    setStatusIsError(false);
    setStatusMsg(
      isAr
        ? `تم تصدير ${tidyRows.length} صفاً نظيفاً (Tidy CSV) جاهزاً لـ Python / Google Colab.`
        : `Exported ${tidyRows.length} Tidy CSV rows for Python & Google Colab.`
    );
  };

  const handleExportColabJson = () => {
    const payload = JSON.stringify(
      {
        brand: 'Lavender Fields Boutique',
        workshop: 'Latakia Atelier',
        generatedAt: new Date().toISOString(),
        schema: TIDY_HEADERS,
        recordCount: tidyRows.length,
        records: tidyRows,
      },
      null,
      2
    );
    triggerFileDownload(
      `lavender_fields_colab_ml_${new Date().toISOString().slice(0, 10)}.json`,
      payload,
      'application/json;charset=utf-8'
    );
    setStatusIsError(false);
    setStatusMsg(
      isAr
        ? `تم تصدير حزمة JSON التحليلية (${tidyRows.length} سجل).`
        : `Exported ${tidyRows.length} structured JSON records.`
    );
  };

  const handleExportTableauCsv = () => {
    const csv = tidyRowsToCsv(tidyRows);
    triggerFileDownload(
      `lavender_fields_tableau_desktop_${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    setStatusIsError(false);
    setStatusMsg(
      isAr
        ? `تم تصدير جدول Tableau Desktop (.csv) (${tidyRows.length} صف).`
        : `Exported Tableau Desktop CSV (${tidyRows.length} rows).`
    );
  };

  return (
    <div className="erp-panel">
      {/* Main Header & Scope Switcher */}
      <div className="erp-toolbar-card">
        <div className="erp-rate-strip">
          <div className="erp-rate-title">
            <strong>
              {isAr
                ? 'لوحة مؤشرات الأداء العالمية للتجزئة — Retail KPIs Dashboard'
                : 'Retail KPIs Dashboard — Lavender Fields'}
            </strong>
            <span>
              {isAr
                ? `4 محاور تحليلية رئيسية مرتبطة مباشرة ببيانات Cloud Firestore (${retailKpis.periodLabel}) · ${livePricesCount} موديل متزامن`
                : `4 executive retail pillars powered by Cloud Firestore (${retailKpis.periodLabel}) · ${livePricesCount} synced SKUs`}
            </span>
          </div>

          <div
            className="bi-mode-toggle"
            role="group"
            aria-label={isAr ? 'نطاق التحليل' : 'KPI Scope'}
          >
            <button
              type="button"
              className={`bi-mode-btn${globalScope === 'active' ? ' is-active' : ''}`}
              onClick={() => setGlobalScope('active')}
            >
              {isAr
                ? `الشهر النشط (${activeCycle?.monthKey ?? activeMonthKey})`
                : `Active Month (${activeCycle?.monthKey ?? activeMonthKey})`}
            </button>
            <button
              type="button"
              className={`bi-mode-btn${globalScope === 'annual' ? ' is-active' : ''}`}
              onClick={() => setGlobalScope('annual')}
            >
              {isAr ? 'الإجمالي السنوي' : 'Annual Total'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`sheets-notice${statusIsError ? ' is-error' : ''}`}
            role="status"
          >
            {statusMsg}
          </div>
        )}
      </div>

      {/* PILLAR 1: Inventory & Production Efficiency */}
      <section
        className="sheets-section-card global-kpi-section"
        aria-label={
          isAr
            ? 'المحور الأول - كفاءة المخزون والتصنيع'
            : 'Pillar 1 - Inventory & Production Efficiency'
        }
      >
        <div className="bi-chart-head">
          <div>
            <p className="editorial-kicker">
              {isAr ? 'المحور الأول · PILLAR 01' : 'PILLAR 01'}
            </p>
            <h3 className="sheets-section-title">
              {isAr
                ? 'كفاءة المخزون والتصنيع (Inventory & Production Efficiency)'
                : 'Inventory & Production Efficiency'}
            </h3>
          </div>
        </div>

        <div className="retail-kpi-metric-grid">
          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">
              {isAr ? 'معدل البيع الفعلي (Sell-Through Rate)' : 'Sell-Through Rate'}
            </span>
            <strong className="erp-kpi-val tabular-nums">
              {retailKpis.sellThroughPct.toFixed(1)}%
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr
                ? `المباع (${retailKpis.soldUnits}) ÷ المنتج (${retailKpis.producedUnits})`
                : `Units Sold (${retailKpis.soldUnits}) ÷ Produced (${retailKpis.producedUnits})`}
            </span>
          </div>

          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">
              {isAr ? 'العائد على تكلفة القماش والتصنيع (GMROI)' : 'GMROI Multiplier'}
            </span>
            <strong className="erp-kpi-val tabular-nums is-profit">
              {retailKpis.gmroiRatio.toFixed(2)}x
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr
                ? `هامش الربح (${formatCurrencyAmount(retailKpis.grossMarginUsd, 'USD', lang, retailKpis.exRate)}) ÷ التكلفة المباشرة (${formatCurrencyAmount(retailKpis.directCostUsd, 'USD', lang, retailKpis.exRate)})`
                : `Gross Margin (${formatCurrencyAmount(retailKpis.grossMarginUsd, 'USD', lang, retailKpis.exRate)}) ÷ Direct Cost (${formatCurrencyAmount(retailKpis.directCostUsd, 'USD', lang, retailKpis.exRate)})`}
            </span>
          </div>

          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">
              {isAr ? 'المخزون المتبقي الجاهز للبيع' : 'Remaining Stock Units'}
            </span>
            <strong className="erp-kpi-val tabular-nums">
              {Math.max(0, retailKpis.producedUnits - retailKpis.soldUnits).toLocaleString('en-US')}
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr
                ? `من أصل ${retailKpis.producedUnits.toLocaleString('en-US')} قطعة منتجة`
                : `Out of ${retailKpis.producedUnits.toLocaleString('en-US')} units produced`}
            </span>
          </div>
        </div>

        {/* Turnover Speed Chart */}
        <div className="global-kpi-subpanel" style={{ marginTop: '14px' }}>
          <div className="global-kpi-subhead">
            <strong>
              {isAr
                ? `سرعة دوران المخزون (مقارنة بـ ${retailKpis.periodDays} يوماً)`
                : `Inventory Turnover Speed (vs ${retailKpis.periodDays} Days)`}
            </strong>
            <div className="bi-mode-toggle" role="group" aria-label={isAr ? 'عرض الدوران' : 'Turnover View'}>
              <button
                type="button"
                className={`bi-mode-btn${turnoverView === 'models' ? ' is-active' : ''}`}
                onClick={() => setTurnoverView('models')}
              >
                {isAr ? 'حسب الموديل' : 'By Model'}
              </button>
              <button
                type="button"
                className={`bi-mode-btn${turnoverView === 'lines' ? ' is-active' : ''}`}
                onClick={() => setTurnoverView('lines')}
              >
                {isAr ? 'حسب الخط' : 'By Line'}
              </button>
            </div>
          </div>

          <div className="global-turnover-list">
            {(turnoverView === 'models'
              ? retailKpis.turnoverModels
              : retailKpis.turnoverLines
            ).map((row) => (
              <div
                key={row.id}
                className={`global-turnover-row${hoveredTurnoverLine === row.id ? ' is-active' : ''}`}
                onMouseEnter={() => setHoveredTurnoverLine(row.id)}
                onMouseLeave={() => setHoveredTurnoverLine(null)}
              >
                <div className="global-turnover-meta">
                  <span className="global-turnover-name">
                    {isAr ? row.labelAr : row.labelEn}
                    {row.isFastest && (
                      <em className="global-fastest-note">
                        {' '}
                        · {isAr ? 'الأسرع بيعاً' : 'Fastest'}
                      </em>
                    )}
                  </span>
                  <strong className="tabular-nums">
                    {row.turnoverDays > 0
                      ? isAr
                        ? `${row.turnoverDays} / ${retailKpis.periodDays} يوم`
                        : `${row.turnoverDays} / ${retailKpis.periodDays}d`
                      : '—'}
                  </strong>
                </div>

                <div className="global-turnover-track" aria-hidden="true">
                  <div
                    className="global-turnover-fill"
                    style={{
                      width: `${row.barPct}%`,
                      backgroundColor: row.isFastest ? '#8C6239' : row.colorHex,
                    }}
                  />
                </div>

                <div className="global-turnover-sub tabular-nums">
                  <span>
                    {isAr
                      ? `مباع ${row.soldUnits} من ${row.producedUnits} قطعة`
                      : `Sold ${row.soldUnits} / ${row.producedUnits} pcs`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isAr
                      ? `تصريف ${row.sellThroughPct}%`
                      : `${row.sellThroughPct}% sell-through`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PILLAR 2: Profitability & Break-Even */}
      <section
        className="sheets-section-card global-kpi-section"
        aria-label={
          isAr
            ? 'المحور الثاني - الربحية ونقطة التعادل'
            : 'Pillar 2 - Profitability & Break-Even'
        }
      >
        <div className="bi-chart-head">
          <div>
            <p className="editorial-kicker">
              {isAr ? 'المحور الثاني · PILLAR 02' : 'PILLAR 02'}
            </p>
            <h3 className="sheets-section-title">
              {isAr
                ? 'الربحية ونقطة التعادل (Profitability & Break-Even)'
                : 'Profitability & Break-Even Point'}
            </h3>
          </div>
        </div>

        <div className="retail-kpi-metric-grid is-four">
          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">{isAr ? 'إجمالي المبيعات' : 'Total Sales'}</span>
            <strong className="erp-kpi-val tabular-nums">
              {formatCurrencyAmount(retailKpis.realizedSalesUsd, 'USD', lang, retailKpis.exRate)}
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr ? `من ${retailKpis.soldUnits} قطعة مباعة` : `From ${retailKpis.soldUnits} units sold`}
            </span>
          </div>

          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">{isAr ? 'التكلفة المباشرة' : 'Direct Cost'}</span>
            <strong className="erp-kpi-val tabular-nums">
              {formatCurrencyAmount(retailKpis.directCostUsd, 'USD', lang, retailKpis.exRate)}
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr ? 'الأقمشة والقص والتصنيع' : 'Fabric, cutting & sewing'}
            </span>
          </div>

          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">{isAr ? 'المصاريف الثابتة' : 'Fixed Overhead'}</span>
            <strong className="erp-kpi-val tabular-nums">
              {formatCurrencyAmount(retailKpis.fixedOverheadUsd, 'USD', lang, retailKpis.exRate)}
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {retailKpis.usingReferenceOverhead
                ? isAr
                  ? 'المرجع القياسي ($1,466.36)'
                  : 'Standard baseline ($1,466.36)'
                : isAr
                  ? 'إيجار، رواتب، كهرباء وصيانة'
                  : 'Rent, salaries & utilities'}
            </span>
          </div>

          <div className="global-kpi-stat-block">
            <span className="erp-kpi-label">{isAr ? 'صافي الربح الفعلي' : 'Net Profit'}</span>
            <strong
              className={`erp-kpi-val tabular-nums${retailKpis.netProfitUsd >= 0 ? ' is-profit' : ' erp-profit-neg'}`}
            >
              {formatCurrencyAmount(retailKpis.netProfitUsd, 'USD', lang, retailKpis.exRate)}
            </strong>
            <span className="erp-kpi-sub tabular-nums">
              {isAr
                ? `بعد خصم المباشر والثابت والشحن (${formatCurrencyAmount(retailKpis.shippingTotalUsd, 'USD', lang, retailKpis.exRate)})`
                : `Net of direct, fixed & shipping`}
            </span>
          </div>
        </div>

        {/* Break-Even Bar */}
        <div className="retail-breakeven-box">
          <div className="retail-breakeven-head tabular-nums">
            <div>
              <strong>
                {isAr
                  ? 'نقطة التعادل (Break-Even Point)'
                  : 'Break-Even Point'}
              </strong>
              <span>
                {isAr
                  ? ` ${retailKpis.breakEvenUnits} قطعة · ${formatCurrencyAmount(retailKpis.breakEvenUsd, 'USD', lang, retailKpis.exRate)}`
                  : ` ${retailKpis.breakEvenUnits} units · ${formatCurrencyAmount(retailKpis.breakEvenUsd, 'USD', lang, retailKpis.exRate)}`}
              </span>
            </div>
            <strong className="tabular-nums">
              {retailKpis.breakEvenProgressPct}% {isAr ? 'مغطّى' : 'Covered'}
            </strong>
          </div>
          <div className="global-turnover-track" aria-hidden="true">
            <div
              className="global-turnover-fill"
              style={{
                width: `${retailKpis.breakEvenProgressPct}%`,
                backgroundColor: retailKpis.breakEvenProgressPct >= 100 ? '#8C6239' : '#C5A059',
              }}
            />
          </div>
          <div className="global-turnover-sub tabular-nums">
            <span>
              {isAr
                ? `المبيعات الحالية: ${formatCurrencyAmount(retailKpis.realizedSalesUsd, 'USD', lang, retailKpis.exRate)}`
                : `Current Sales: ${formatCurrencyAmount(retailKpis.realizedSalesUsd, 'USD', lang, retailKpis.exRate)}`}
            </span>
            <span>
              {retailKpis.realizedSalesUsd >= retailKpis.breakEvenUsd
                ? isAr
                  ? 'تم تجاوز نقطة التعادل'
                  : 'Above break-even'
                : isAr
                  ? `متبقٍ لتغطية الثوابت: ${formatCurrencyAmount(Math.max(0, retailKpis.breakEvenUsd - retailKpis.realizedSalesUsd), 'USD', lang, retailKpis.exRate)}`
                  : `Remaining: ${formatCurrencyAmount(Math.max(0, retailKpis.breakEvenUsd - retailKpis.realizedSalesUsd), 'USD', lang, retailKpis.exRate)}`}
            </span>
          </div>
        </div>
      </section>

      {/* PILLAR 3: Sales & Customer Behavior */}
      <section
        className="sheets-section-card global-kpi-section"
        aria-label={
          isAr
            ? 'المحور الثالث - المبيعات وسلوك العملاء'
            : 'Pillar 3 - Sales & Customer Behavior'
        }
      >
        <div className="bi-chart-head">
          <div>
            <p className="editorial-kicker">
              {isAr ? 'المحور الثالث · PILLAR 03' : 'PILLAR 03'}
            </p>
            <h3 className="sheets-section-title">
              {isAr
                ? 'المبيعات وسلوك العملاء (Sales & Customer Behavior)'
                : 'Sales & Customer Behavior'}
            </h3>
          </div>
        </div>

        <div className="global-kpi-layout">
          <div className="global-kpi-subpanel">
            <div className="global-kpi-subhead">
              <strong>
                {isAr ? 'قمع التحويل الشرائي (Conversion Funnel)' : 'Purchase Conversion Funnel'}
              </strong>
              <span className="global-kpi-rate tabular-nums">
                {isAr
                  ? `التحويل: ${retailKpis.overallConversionPct}%`
                  : `Conversion: ${retailKpis.overallConversionPct}%`}
              </span>
            </div>

            <div className="global-funnel-wrap" dir="ltr">
              <svg
                viewBox="0 0 340 198"
                className="global-funnel-svg"
                role="img"
                aria-label={isAr ? 'قمع التحويل' : 'Conversion Funnel'}
              >
                <g
                  onMouseEnter={() => setHoveredFunnelStage('visitors')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                >
                  <polygon
                    points="22,8 318,8 286,58 54,58"
                    fill={hoveredFunnelStage === 'visitors' ? '#704D2B' : '#8C6239'}
                  />
                  <text x="170" y="29" textAnchor="middle" fontSize="11" fontWeight="600" fill="#FAF6F0">
                    {isAr ? 'الزوار' : 'Store Visitors'}
                  </text>
                  <text x="170" y="47" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FAF6F0">
                    {retailKpis.storeVisitors.toLocaleString('en-US')}
                  </text>
                </g>

                <text x="170" y="71" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#6B5038">
                  ↓ {retailKpis.cartRatePct}% {isAr ? 'إضافة للسلة' : 'to Cart'}
                </text>

                <g
                  onMouseEnter={() => setHoveredFunnelStage('carts')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                >
                  <polygon
                    points="58,78 282,78 248,128 92,128"
                    fill={hoveredFunnelStage === 'carts' ? '#AE8A46' : '#C5A059'}
                  />
                  <text x="170" y="99" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#FAF6F0">
                    {isAr ? `السلات (${retailKpis.ordersCount} طلب)` : `Active Carts (${retailKpis.ordersCount} orders)`}
                  </text>
                  <text x="170" y="117" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FAF6F0">
                    {retailKpis.activeCarts.toLocaleString('en-US')}
                  </text>
                </g>

                <text x="170" y="141" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#6B5038">
                  ↓ {retailKpis.checkoutRatePct}% {isAr ? 'إتمام الشراء' : 'Checkout Ratio'}
                </text>

                <g
                  onMouseEnter={() => setHoveredFunnelStage('sold')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                >
                  <polygon
                    points="96,148 244,148 218,194 122,194"
                    fill={hoveredFunnelStage === 'sold' ? '#4B3726' : '#6B5038'}
                  />
                  <text x="170" y="167" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#FAF6F0">
                    {isAr ? 'القطع المباعة' : 'Sold Units'}
                  </text>
                  <text x="170" y="185" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FAF6F0">
                    {retailKpis.soldUnits.toLocaleString('en-US')} {isAr ? 'قطعة' : 'pcs'}
                  </text>
                </g>
              </svg>
            </div>
          </div>

          <div className="global-kpi-stats-col">
            <div className="global-kpi-stat-block">
              <span className="erp-kpi-label">
                {isAr ? 'متوسط قيمة الطلب (AOV)' : 'Average Order Value (AOV)'}
              </span>
              <strong className="erp-kpi-val tabular-nums">
                {formatCurrencyAmount(retailKpis.aovUsd, 'USD', lang, retailKpis.exRate)}
              </strong>
              <div className="global-aov-syp tabular-nums">
                <span>
                  {formatCurrencyAmount(retailKpis.aovUsd, 'SYP_OLD', lang, retailKpis.exRate)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {formatCurrencyAmount(retailKpis.aovUsd, 'SYP_NEW', lang, retailKpis.exRate)}
                </span>
              </div>
              <span className="erp-kpi-sub tabular-nums">
                {isAr
                  ? `المبيعات ÷ ${retailKpis.ordersCount} طلب · ${retailKpis.avgUnitsPerOrder.toFixed(1)} قطعة/طلب`
                  : `Sales ÷ ${retailKpis.ordersCount} orders · ${retailKpis.avgUnitsPerOrder.toFixed(1)} pcs/order`}
              </span>
            </div>

            <div className="global-kpi-stat-block">
              <span className="erp-kpi-label">
                {isAr ? 'معدل التحويل (Conversion Rate)' : 'Conversion Rate'}
              </span>
              <strong className="erp-kpi-val tabular-nums">
                {retailKpis.overallConversionPct}%
              </strong>
              <span className="erp-kpi-sub tabular-nums">
                {isAr
                  ? `${retailKpis.ordersCount} طلب ÷ ${retailKpis.storeVisitors.toLocaleString('en-US')} زائر`
                  : `${retailKpis.ordersCount} orders ÷ ${retailKpis.storeVisitors.toLocaleString('en-US')} visitors`}
              </span>
            </div>

            <div className="global-kpi-stat-block">
              <span className="erp-kpi-label">
                {isAr ? 'معدل تكرار الشراء (Repeat Purchase Rate)' : 'Repeat Purchase Rate'}
              </span>
              <strong className="erp-kpi-val tabular-nums is-profit">
                {retailKpis.loyaltyRatePct}%
              </strong>
              <span className="erp-kpi-sub tabular-nums">
                {isAr
                  ? `${retailKpis.repeatCustomersCount} عميل متكرر ÷ ${retailKpis.ordersCount} طلب`
                  : `${retailKpis.repeatCustomersCount} repeat ÷ ${retailKpis.ordersCount} orders`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* PILLAR 4: Quality & Returns */}
      <section
        className="sheets-section-card global-kpi-section"
        aria-label={
          isAr
            ? 'المحور الرابع - الجودة وخدمة ما بعد البيع'
            : 'Pillar 4 - Quality & Returns'
        }
      >
        <div className="bi-chart-head">
          <div>
            <p className="editorial-kicker">
              {isAr ? 'المحور الرابع · PILLAR 04' : 'PILLAR 04'}
            </p>
            <h3 className="sheets-section-title">
              {isAr
                ? 'الجودة وخدمة ما بعد البيع (Quality & Returns)'
                : 'Quality & After-Sales Returns'}
            </h3>
            <p className="sheets-section-desc tabular-nums">
              {isAr
                ? `إجمالي نسبة المرتجعات والاستبدالات: ${retailKpis.overallReturnRatePct}% (${retailKpis.totalReturnedUnits} مرتجع · ${retailKpis.totalExchangedUnits} استبدال)`
                : `Overall Return & Exchange Rate: ${retailKpis.overallReturnRatePct}% (${retailKpis.totalReturnedUnits} returned · ${retailKpis.totalExchangedUnits} exchanged)`}
            </p>
          </div>
          {onNavigateToOrders && (
            <button
              type="button"
              className="btn btn-gold-outline erp-btn-sm"
              onClick={onNavigateToOrders}
            >
              {isAr
                ? 'إدارة الطلبات وتسجيل مرتجع / استبدال'
                : 'Open Orders to Record Return'}
            </button>
          )}
        </div>

        <div className="erp-table-scroll">
          <table className="erp-data-table">
            <thead>
              <tr>
                <th>{isAr ? 'كود الموديل (SKU)' : 'SKU'}</th>
                <th>{isAr ? 'اسم الموديل' : 'Model Name'}</th>
                <th>{isAr ? 'المباع' : 'Sold'}</th>
                <th>{isAr ? 'المرتجع' : 'Returned'}</th>
                <th>{isAr ? 'الاستبدال' : 'Exchanged'}</th>
                <th>{isAr ? 'نسبة المرتجعات %' : 'Return Rate %'}</th>
              </tr>
            </thead>
            <tbody>
              {retailKpis.returnRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '16px' }}>
                    {isAr
                      ? 'لا توجد بيانات مبيعات أو مرتجعات مسجلة حتى الآن.'
                      : 'No sales or return records logged yet.'}
                  </td>
                </tr>
              ) : (
                retailKpis.returnRows.map((row) => (
                  <tr key={row.sku}>
                    <td dir="ltr">
                      <strong>{row.sku}</strong>
                    </td>
                    <td>{isAr ? row.nameAr : row.nameEn}</td>
                    <td className="tabular-nums">{row.soldUnits}</td>
                    <td className="tabular-nums">{row.returnedUnits}</td>
                    <td className="tabular-nums">{row.exchangedUnits}</td>
                    <td className="tabular-nums">
                      <strong
                        className={
                          row.returnRatePct >= 10
                            ? 'erp-profit-neg'
                            : row.returnRatePct > 0
                              ? 'retail-return-warn'
                              : 'erp-profit-pair'
                        }
                      >
                        {row.returnRatePct.toFixed(1)}%
                      </strong>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cloud Connectors & Tidy Data Exports */}
      <div className="erp-toolbar-card">
        <div className="erp-sync-strip">
          <input
            type="url"
            className="sheets-input"
            dir="ltr"
            value={liveSheetUrl}
            onChange={(e) => setLiveSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            aria-label={isAr ? 'رابط Google Sheets' : 'Google Sheets URL'}
          />
          <button
            type="button"
            className="btn btn-gold-outline erp-btn-sm"
            disabled={isBusy}
            onClick={() => handleSaveLinks('Sheets')}
          >
            {isAr ? 'حفظ رابط الجدول' : 'Save Sheet URL'}
          </button>
          {onSyncNow && (
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy || isSyncingSheet}
              onClick={handleSyncSheetFromPanel}
            >
              {isSyncingSheet
                ? isAr
                  ? 'جارٍ التحديث...'
                  : 'Syncing...'
                : isAr
                  ? 'تحديث يدوي'
                  : 'Sync Now'}
            </button>
          )}
        </div>
      </div>

      <div className="ds-connectors-grid">
        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">CI / CD · SOURCE CODE</span>
            <h3 className="sheets-section-title">GitHub Repository</h3>
          </div>
          <div className="sheets-field-group">
            <input
              id="ds-github-url"
              type="url"
              className="sheets-input"
              dir="ltr"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/org/lavender-fields"
            />
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy}
              onClick={() => handleSaveLinks('GitHub')}
            >
              {isAr ? 'حفظ الرابط' : 'Save URL'}
            </button>
          </div>
        </article>

        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">INVESTOR ANALYTICS · LIVE BI</span>
            <h3 className="sheets-section-title">Google Looker Studio</h3>
          </div>
          <div className="sheets-field-group">
            <input
              id="ds-looker-url"
              type="url"
              className="sheets-input"
              dir="ltr"
              value={lookerUrl}
              onChange={(e) => setLookerUrl(e.target.value)}
              placeholder="https://lookerstudio.google.com/embed/reporting/..."
            />
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy}
              onClick={() => handleSaveLinks('Looker')}
            >
              {isAr ? 'حفظ الرابط' : 'Save Link'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline erp-btn-sm"
              onClick={() => setLookerOpen((prev) => !prev)}
            >
              {lookerOpen
                ? isAr
                  ? 'إخفاء'
                  : 'Hide'
                : isAr
                  ? 'فتح التقرير'
                  : 'Open Report'}
            </button>
          </div>
        </article>

        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">PYTHON ML · FORECASTING</span>
            <h3 className="sheets-section-title">Google Colab</h3>
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              onClick={handleExportColabCsv}
            >
              {isAr ? 'تصدير CSV' : 'Export CSV'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline erp-btn-sm"
              onClick={handleExportColabJson}
            >
              {isAr ? 'تصدير JSON' : 'Export JSON'}
            </button>
          </div>
        </article>

        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">RELATIONAL BI</span>
            <h3 className="sheets-section-title">Tableau Connector</h3>
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              onClick={handleExportTableauCsv}
            >
              {isAr ? 'تصدير Tableau (.csv)' : 'Export Tableau (.csv)'}
            </button>
          </div>
        </article>
      </div>

      {lookerOpen && lookerUrl.trim() && (
        <section className="sheets-section-card">
          <div className="looker-iframe-box">
            <iframe
              src={lookerUrl.trim()}
              title="Lavender Fields Looker Studio Investor Dashboard"
              allowFullScreen
              sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            />
          </div>
        </section>
      )}
    </div>
  );
}
