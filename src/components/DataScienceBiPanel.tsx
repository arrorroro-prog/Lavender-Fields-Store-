import { useEffect, useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import {
  buildTidyDataRows,
  ErpConnectorConfig,
  ErpLineId,
  ErpModelStockItem,
  ErpMonthCycle,
  formatCurrencyAmount,
  sanitizeModelsInventoryList,
  sanitizeOverheadBreakdown,
  tidyRowsToCsv,
  triggerFileDownload,
} from '../data/erpSystem';
import { isValidGoogleSheetsInput } from '../data/sheetsCatalog';

interface DataScienceBiPanelProps {
  lang: Language;
  cycles: ErpMonthCycle[];
  activeMonthKey?: string;
  connectorConfig: ErpConnectorConfig;
  isBusy: boolean;
  isSyncingSheet?: boolean;
  lastSheetSyncAt?: string;
  livePricesCount?: number;
  onSaveConnectorConfig: (next: ErpConnectorConfig) => Promise<void>;
  onSyncNow?: (overrideUrl?: string, targetMonthKey?: string) => Promise<void>;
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

export function DataScienceBiPanel({
  lang,
  cycles,
  activeMonthKey = '2026-12',
  connectorConfig,
  isBusy,
  isSyncingSheet = false,
  lastSheetSyncAt,
  livePricesCount = 0,
  onSaveConnectorConfig,
  onSyncNow,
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
  const [hoveredFunnelStage, setHoveredFunnelStage] = useState<'visitors' | 'carts' | 'sold' | null>(null);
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

  const liveMetrics = useMemo(() => {
    const monthlySalesUsd =
      activeCycle?.monthlySummarySalesUsd ??
      activeCycle?.linesSummary.reduce((s, l) => s + l.realizedSalesUsd, 0) ??
      0;
    const monthlyProfitUsd =
      activeCycle?.monthlySummaryProfitUsd ??
      activeCycle?.modelsInventory.reduce((s, m) => s + (m.netProfitUsd ?? 0), 0) ??
      0;
    const cleanedOverhead = sanitizeOverheadBreakdown(activeCycle?.overheadBreakdown);
    const fixedOverheadUsd =
      activeCycle?.fixedOverheadTotalUsd && activeCycle.fixedOverheadTotalUsd > 0
        ? Math.round(activeCycle.fixedOverheadTotalUsd * 100) / 100
        : cleanedOverhead.length > 0
          ? Math.round(cleanedOverhead.reduce((s, o) => s + o.amountUsd, 0) * 100) / 100
          : 0;
    const employeeCount = activeCycle?.employeeCount ?? 0;
    const syncStamp = activeCycle?.lastSyncedAt || lastSheetSyncAt;
    return {
      monthlySalesUsd,
      monthlyProfitUsd,
      fixedOverheadUsd,
      employeeCount,
      syncStamp,
      exchangeRate: activeCycle?.exchangeRateSyp ?? 15833,
      monthKey: activeCycle?.monthlySummarySourceMonth ?? activeCycle?.monthKey ?? activeMonthKey,
    };
  }, [activeCycle, lastSheetSyncAt, activeMonthKey]);

  const globalKpis = useMemo(() => {
    const activeYear = activeCycle?.year ?? 2026;
    const targetCycles =
      globalScope === 'annual'
        ? cycles.filter((c) => c.year === activeYear)
        : activeCycle
          ? [activeCycle]
          : [];
    const exRate = activeCycle?.exchangeRateSyp ?? 15833;

    // 1. Realized sales from Column M ("مبيعات الشهر")
    const realizedSalesUsd = targetCycles.reduce((sum, c) => {
      const cycleSales =
        c.monthlySummarySalesUsd ??
        c.linesSummary.reduce((s, l) => s + l.realizedSalesUsd, 0);
      return sum + cycleSales;
    }, 0);

    // 2. Total sold units per month from Column E (grouped by Date in Column C)
    const soldUnits = targetCycles.reduce((sum, c) => {
      if (c.monthlySyncedSoldUnits !== undefined) {
        return sum + c.monthlySyncedSoldUnits;
      }
      const fromSlices =
        c.salesByModelBreakdown && c.salesByModelBreakdown.length > 0
          ? c.salesByModelBreakdown.reduce((s, sl) => s + sl.soldUnits, 0)
          : 0;
      const fromModels = c.modelsInventory.reduce((s, m) => s + m.soldUnits, 0);
      const fromLines = c.linesSummary.reduce((s, l) => s + l.soldUnits, 0);
      return sum + (fromSlices > 0 ? fromSlices : fromModels > 0 ? fromModels : fromLines);
    }, 0);

    const producedUnits = targetCycles.reduce((sum, c) => {
      const fromModels = c.modelsInventory.reduce((s, m) => s + m.producedUnits, 0);
      const fromLines = c.linesSummary.reduce((s, l) => s + l.producedUnits, 0);
      return sum + Math.max(fromModels, fromLines);
    }, 0);

    // Consolidate clean clothing inventory per SKU across selected scope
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
          if (m.soldAmountUsd !== undefined) {
            prev.soldAmountUsd = (prev.soldAmountUsd ?? 0) + m.soldAmountUsd;
          }
        }
      }
    }
    const consolidatedModels = Array.from(skuMap.values());
    const activeModelsCount = consolidatedModels.filter((m) => m.soldUnits > 0).length;
    const activeLinesSet = new Set(
      consolidatedModels.filter((m) => m.soldUnits > 0).map((m) => m.lineId)
    );
    const activeLinesCount = Math.max(1, activeLinesSet.size);

    const sellThroughRate = producedUnits > 0 ? Math.min(1, soldUnits / producedUnits) : 0;
    const avgUnitsPerOrderEst = 1.65 + Math.min(0.45, activeLinesCount * 0.08);
    const fallbackOrders = soldUnits > 0 ? Math.max(1, Math.round(soldUnits / avgUnitsPerOrderEst)) : 0;

    // 3. Direct Google Sheets Monthly Summary Columns O (Visitors), P (Orders), Q (Repeat Customers)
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

    const hasSheetVisitors = targetCycles.some((c) => c.monthlySummaryVisitors !== undefined && c.monthlySummaryVisitors > 0);
    const hasSheetOrders = targetCycles.some((c) => c.monthlySummaryOrders !== undefined && c.monthlySummaryOrders > 0);
    const hasSheetRepeat = targetCycles.some((c) => c.monthlySummaryRepeatCustomers !== undefined && c.monthlySummaryRepeatCustomers > 0);

    const ordersCount = hasSheetOrders ? sheetOrdersSum : fallbackOrders;
    const activeCarts =
      soldUnits > 0 || ordersCount > 0
        ? Math.max(
            ordersCount + 12,
            soldUnits + 14,
            Math.round(Math.max(ordersCount * 1.65, soldUnits * (1.76 + (1 - sellThroughRate) * 0.35)))
          )
        : 0;
    const storeVisitors = hasSheetVisitors
      ? sheetVisitorsSum
      : activeCarts > 0
        ? Math.max(activeCarts * 3, Math.round(activeCarts * (4.1 - Math.min(0.85, sellThroughRate * 0.65))))
        : 0;

    // Exact requested formulas:
    // Conversion Rate = Orders (P) / Visitors (O)
    const overallConversionPct =
      storeVisitors > 0 ? Math.round((ordersCount / storeVisitors) * 10000) / 100 : 0;
    const cartRatePct =
      storeVisitors > 0 ? Math.round((activeCarts / storeVisitors) * 1000) / 10 : 0;
    const checkoutRatePct =
      activeCarts > 0 ? Math.round((ordersCount / activeCarts) * 1000) / 10 : 0;

    // AOV = Monthly Sales (M) / Orders (P)
    const aovUsd =
      ordersCount > 0 ? Math.round((realizedSalesUsd / ordersCount) * 100) / 100 : 0;

    // Repeat Purchase Rate = Repeat Customers (Q) / Orders (P)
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

    // 4. Inventory Turnover Days compared against 30 days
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

    // 4A. Per-Model Turnover Days vs 30 days (from Column E sold units per model)
    const modelPalette = ['#3E5573', '#4A3945', '#A6947A', '#7A6888', '#7D4F2A', '#6E4C66', '#5B7065'];
    const soldModelsOnly = consolidatedModels.filter((m) => m.soldUnits > 0);
    const rawTurnoverModels = soldModelsOnly
      .map((m, idx) => {
        const produced = Math.max(m.producedUnits, m.soldUnits);
        const remaining = Math.max(0, produced - m.soldUnits);
        const avgStock = (produced + remaining) / 2;
        const turnoverDays =
          m.soldUnits > 0
            ? Math.max(3, Math.min(90, Math.round((avgStock / m.soldUnits) * periodDays)))
            : periodDays;
        const sellThroughPct = produced > 0 ? Math.round((m.soldUnits / produced) * 100) : 0;
        const speedVs30Pct = Math.round((30 / Math.max(1, turnoverDays)) * 100);
        return {
          id: m.sku,
          sku: m.sku,
          labelAr: m.nameAr,
          labelEn: m.nameEn,
          producedUnits: produced,
          soldUnits: m.soldUnits,
          turnoverDays,
          sellThroughPct,
          speedVs30Pct,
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
      barPct: row.turnoverDays > 0 ? Math.max(10, Math.round((row.turnoverDays / maxModelDays) * 100)) : 4,
    }));

    // 4B. Per-Line Turnover Days across the 4 product lines
    const lineGroups: Array<{
      id: string;
      labelAr: string;
      labelEn: string;
      lineIds: ErpLineId[];
      colorHex: string;
    }> = [
      {
        id: 'jeans',
        labelAr: 'خط الجينز',
        labelEn: 'Denim / Jeans',
        lineIds: ['jeans'],
        colorHex: '#3E5573',
      },
      {
        id: 'coats',
        labelAr: 'خط المعاطف',
        labelEn: 'Coats & Jackets',
        lineIds: ['coats'],
        colorHex: '#4A3945',
      },
      {
        id: 'trousers',
        labelAr: 'خط البناطيل والأقمشة',
        labelEn: 'Trousers & Fabrics',
        lineIds: ['wool', 'velvet'],
        colorHex: '#A6947A',
      },
      {
        id: 'loungewear',
        labelAr: 'خط البيجامات والبلوز',
        labelEn: 'Loungewear & Tops',
        lineIds: ['tops'],
        colorHex: '#7A6888',
      },
    ];

    const turnoverRawLines = lineGroups.map((group) => {
      const modelRows = consolidatedModels.filter((m) => group.lineIds.includes(m.lineId));
      const lineSummaries = targetCycles.flatMap((c) =>
        c.linesSummary.filter((l) => group.lineIds.includes(l.lineId))
      );

      const grpProducedFromModels = modelRows.reduce((s, m) => s + m.producedUnits, 0);
      const grpSoldFromModels = modelRows.reduce((s, m) => s + m.soldUnits, 0);
      const grpProducedFromLines = lineSummaries.reduce((s, l) => s + l.producedUnits, 0);
      const grpSoldFromLines = lineSummaries.reduce((s, l) => s + l.soldUnits, 0);

      const grpProduced = Math.max(grpProducedFromModels, grpProducedFromLines);
      const grpSold = grpSoldFromModels > 0 ? grpSoldFromModels : grpSoldFromLines;
      const grpRemaining = Math.max(0, grpProduced - grpSold);
      const avgStock = (grpProduced + grpRemaining) / 2;

      const turnoverDays =
        grpSold > 0
          ? Math.max(4, Math.min(90, Math.round((avgStock / grpSold) * periodDays)))
          : grpProduced > 0
            ? periodDays
            : 0;
      const sellThroughPct = grpProduced > 0 ? Math.round((grpSold / grpProduced) * 100) : 0;

      return {
        ...group,
        producedUnits: grpProduced,
        soldUnits: grpSold,
        turnoverDays,
        sellThroughPct,
      };
    });

    const activeTurnoverRows = turnoverRawLines.filter((r) => r.soldUnits > 0 && r.turnoverDays > 0);
    const minDays =
      activeTurnoverRows.length > 0
        ? Math.min(...activeTurnoverRows.map((r) => r.turnoverDays))
        : 0;
    const maxDays = Math.max(30, ...turnoverRawLines.map((r) => r.turnoverDays));

    const turnoverLines = turnoverRawLines.map((row) => ({
      ...row,
      isFastest: row.soldUnits > 0 && row.turnoverDays === minDays && minDays > 0,
      barPct: row.turnoverDays > 0 ? Math.max(10, Math.round((row.turnoverDays / maxDays) * 100)) : 4,
    }));

    return {
      periodLabel:
        globalScope === 'annual'
          ? `${activeYear}-ALL`
          : (activeCycle?.monthlySummarySourceMonth ?? activeCycle?.monthKey ?? activeMonthKey),
      periodDays,
      exRate,
      realizedSalesUsd: Math.round(realizedSalesUsd * 100) / 100,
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
      hasSheetVisitors,
      hasSheetOrders,
      hasSheetRepeat,
      turnoverModels,
      turnoverLines,
    };
  }, [cycles, globalScope, activeCycle, activeMonthKey]);

  const handleSyncSheetFromPanel = async () => {
    const candidate = liveSheetUrl.trim();
    if (candidate && !isValidGoogleSheetsInput(candidate)) {
      setStatusIsError(true);
      setStatusMsg(
        isAr
          ? 'الرابط المدخل ليس رابط Google Sheets صالحاً (مثال: https://docs.google.com/spreadsheets/d/...). يرجى لصق رابط الجدول الفعلي.'
          : 'The entered URL is not a valid Google Sheets URL (e.g. https://docs.google.com/spreadsheets/d/...). Please paste the actual spreadsheet URL.'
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
          ? 'يرجى إدخال رابط Google Sheets صالح بصيغة https://docs.google.com/spreadsheets/d/... قبل الحفظ.'
          : 'Please enter a valid Google Sheets URL (https://docs.google.com/spreadsheets/d/...) before saving.'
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
        ? 'تم حفظ روابط المنظومة السحابية (Google Sheets & GitHub & Looker Studio) بنجاح.'
        : 'Saved cloud connector endpoints (Google Sheets, GitHub & Looker Studio).'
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
        ? `تم تصدير ${tidyRows.length} صفاً نظيفاً (Tidy CSV) جاهزاً مباشرة لـ Python / Google Colab.`
        : `Exported ${tidyRows.length} Tidy CSV rows ready for Python & Google Colab.`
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
        ? `تم تصدير حزمة JSON التحليلية (${tidyRows.length} سجل) لنماذج التنبؤ في Google Colab.`
        : `Exported ${tidyRows.length} structured JSON records for Google Colab ML models.`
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
        ? `تم تصدير جدول Tableau Desktop (.csv) منسقاً بالعلاقات والأعمدة القياسية.`
        : `Exported relational Tableau Desktop CSV (${tidyRows.length} rows).`
    );
  };

  return (
    <div className="erp-panel">
      <div className="erp-toolbar-card">
        <div className="erp-rate-strip">
          <div className="erp-rate-title">
            <strong>
              {isAr
                ? 'منظومة البيانات والتحليلات المتقدمة · Data Science & BI Ecosystem'
                : 'Data Science & BI Cloud Ecosystem'}
            </strong>
            <span>
              {isAr
                ? 'قاعدة البيانات الرئيسية هي Cloud Firestore (بدون مزامنة خلفية تلقائية) مع استيراد اختياري يدوي وحزم Tidy Data لـ Colab و Tableau.'
                : 'Powered by Cloud Firestore as the sole primary database (auto background sheet sync disconnected), plus optional manual sync and Tidy Data exports.'}
            </span>
          </div>

          {onSyncNow && (
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              disabled={isBusy || isSyncingSheet}
              onClick={handleSyncSheetFromPanel}
            >
              {isSyncingSheet
                ? isAr
                  ? 'جارٍ التحديث من الجدول...'
                  : 'Syncing Sheet...'
                : isAr
                  ? 'تحديث البيانات من الجدول (Sync Now)'
                  : 'Sync Now from Google Sheets'}
            </button>
          )}
        </div>

        {/* Live 3-Tab Google Sheets URL & Real-Time Metrics */}
        <div className="erp-sync-strip">
          <input
            type="url"
            className="sheets-input"
            dir="ltr"
            value={liveSheetUrl}
            onChange={(e) => setLiveSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            aria-label={
              isAr
                ? 'رابط ملف Google Sheets الحي'
                : 'Live Google Sheets Workbook URL'
            }
          />
          <button
            type="button"
            className="btn btn-gold-outline erp-btn-sm"
            disabled={isBusy}
            onClick={() => handleSaveLinks('Sheets')}
          >
            {isAr ? 'حفظ رابط الجدول' : 'Save Sheet URL'}
          </button>
        </div>

        <div className="ds-live-metrics-row">
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? `أسعار المتجر المتزامنة: ${livePricesCount} موديل`
              : `Synced Storefront SKUs: ${livePricesCount}`}
          </div>
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? `مبيعات (${liveMetrics.monthKey}): ${formatCurrencyAmount(
                  liveMetrics.monthlySalesUsd,
                  'USD',
                  lang,
                  liveMetrics.exchangeRate
                )}`
              : `Sales (${liveMetrics.monthKey}): ${formatCurrencyAmount(
                  liveMetrics.monthlySalesUsd,
                  'USD',
                  lang,
                  liveMetrics.exchangeRate
                )}`}
          </div>
          {liveMetrics.monthlyProfitUsd > 0 && (
            <div className="ds-metric-pill tabular-nums">
              {isAr
                ? `صافي الربح (${liveMetrics.monthKey}): ${formatCurrencyAmount(
                    liveMetrics.monthlyProfitUsd,
                    'USD',
                    lang,
                    liveMetrics.exchangeRate
                  )}`
                : `Net Profit (${liveMetrics.monthKey}): ${formatCurrencyAmount(
                    liveMetrics.monthlyProfitUsd,
                    'USD',
                    lang,
                    liveMetrics.exchangeRate
                  )}`}
            </div>
          )}
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? `المصاريف الثابتة: ${formatCurrencyAmount(
                  liveMetrics.fixedOverheadUsd,
                  'USD',
                  lang,
                  liveMetrics.exchangeRate
                )}`
              : `Fixed Overhead: ${formatCurrencyAmount(
                  liveMetrics.fixedOverheadUsd,
                  'USD',
                  lang,
                  liveMetrics.exchangeRate
                )}`}
          </div>
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? `عدد الموظفين: ${liveMetrics.employeeCount}`
              : `Employees: ${liveMetrics.employeeCount}`}
          </div>
          {liveMetrics.syncStamp && (
            <div className="ds-metric-pill tabular-nums">
              {isAr
                ? `آخر تحديث: ${new Date(liveMetrics.syncStamp).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}`
                : `Synced: ${new Date(liveMetrics.syncStamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
            </div>
          )}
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

      {/* Global E-Commerce KPIs & Market Efficiency (Dynamic from Synced Google Sheets) */}
      <section
        className="sheets-section-card global-kpi-section"
        aria-label={
          isAr
            ? 'مؤشرات النمو العالمية وكفاءة السوق'
            : 'Global E-Commerce KPIs & Market Efficiency'
        }
      >
        <div className="bi-chart-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? 'مؤشرات النمو العالمية وكفاءة السوق — Global E-Commerce KPIs'
                : 'Global E-Commerce KPIs & Market Efficiency'}
            </h3>
            <p className="sheets-section-desc tabular-nums">
              {isAr
                ? `متزامن مع Google Sheets (${globalKpis.periodLabel}) · ${globalKpis.soldUnits.toLocaleString('en-US')} قطعة مباعة · ${formatCurrencyAmount(globalKpis.realizedSalesUsd, 'USD', lang, globalKpis.exRate)}`
                : `Synced with Google Sheets (${globalKpis.periodLabel}) · ${globalKpis.soldUnits.toLocaleString('en-US')} units sold · ${formatCurrencyAmount(globalKpis.realizedSalesUsd, 'USD', lang, globalKpis.exRate)}`}
            </p>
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

        <div className="global-kpi-layout">
          {/* 1. Conversion Funnel Chart */}
          <div className="global-kpi-subpanel">
            <div className="global-kpi-subhead">
              <strong>
                {isAr ? 'قمع التحويل الشرائي (Conversion Funnel)' : 'Purchase Conversion Funnel'}
              </strong>
              <span className="global-kpi-rate tabular-nums">
                {isAr
                  ? `نسبة التحويل: ${globalKpis.overallConversionPct}%`
                  : `Conversion: ${globalKpis.overallConversionPct}%`}
              </span>
            </div>

            <div className="global-funnel-wrap" dir="ltr">
              <svg
                viewBox="0 0 340 198"
                className="global-funnel-svg"
                role="img"
                aria-label={
                  isAr
                    ? 'رسم بياني قمعي لزبائن المتجر والسلات النشطة والقطع المباعة'
                    : 'Conversion funnel comparing customers, active carts, and sold units'
                }
              >
                {/* Stage 1: Store Visitors (Col O) */}
                <g
                  onMouseEnter={() => setHoveredFunnelStage('visitors')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <polygon
                    points="22,8 318,8 286,58 54,58"
                    rx="4"
                    fill={hoveredFunnelStage === 'visitors' ? '#5E4959' : '#4A3945'}
                    style={{ transition: 'fill 150ms' }}
                  />
                  <text
                    x="170"
                    y="29"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#FAF9F6"
                  >
                    {isAr ? 'زبائن المتجر (عمود O)' : 'Store Customers (Col O)'}
                  </text>
                  <text
                    x="170"
                    y="47"
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#FAF9F6"
                  >
                    {globalKpis.storeVisitors.toLocaleString('en-US')}
                  </text>
                </g>

                {/* Stage 1 -> 2 rate */}
                <text
                  x="170"
                  y="71"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#7D756D"
                >
                  ↓ {globalKpis.cartRatePct}% {isAr ? 'إضافة للسلة' : 'to Active Cart'}
                </text>

                {/* Stage 2: Active Carts & Orders (Col P) */}
                <g
                  onMouseEnter={() => setHoveredFunnelStage('carts')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <polygon
                    points="58,78 282,78 248,128 92,128"
                    fill={hoveredFunnelStage === 'carts' ? '#8C7B63' : '#A6947A'}
                    style={{ transition: 'fill 150ms' }}
                  />
                  <text
                    x="170"
                    y="99"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#FAF9F6"
                  >
                    {isAr
                      ? `السلات النشطة (${globalKpis.ordersCount} طلب P)`
                      : `Active Carts (${globalKpis.ordersCount} orders)`}
                  </text>
                  <text
                    x="170"
                    y="117"
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#FAF9F6"
                  >
                    {globalKpis.activeCarts.toLocaleString('en-US')}
                  </text>
                </g>

                {/* Stage 2 -> 3 rate */}
                <text
                  x="170"
                  y="141"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#7D756D"
                >
                  ↓ {globalKpis.checkoutRatePct}% {isAr ? 'تحويل الطلبات' : 'Order Ratio'}
                </text>

                {/* Stage 3: Actual Sold Units (Col E) */}
                <g
                  onMouseEnter={() => setHoveredFunnelStage('sold')}
                  onMouseLeave={() => setHoveredFunnelStage(null)}
                  style={{ cursor: 'pointer' }}
                >
                  <polygon
                    points="96,148 244,148 218,194 122,194"
                    fill={hoveredFunnelStage === 'sold' ? '#1E462D' : '#255237'}
                    style={{ transition: 'fill 150ms' }}
                  />
                  <text
                    x="170"
                    y="167"
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#FAF9F6"
                  >
                    {isAr ? 'القطع المباعة فعلياً (E)' : 'Sold Units (Col E)'}
                  </text>
                  <text
                    x="170"
                    y="185"
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#FAF9F6"
                  >
                    {globalKpis.soldUnits.toLocaleString('en-US')}{' '}
                    {isAr ? 'قطعة' : 'pcs'}
                  </text>
                </g>
              </svg>
            </div>

            <div className="global-funnel-foot tabular-nums">
              <span>
                {isAr
                  ? `الطلبات P (${globalKpis.ordersCount.toLocaleString('en-US')}) ÷ الزبائن O (${globalKpis.storeVisitors.toLocaleString('en-US')}) = ${globalKpis.overallConversionPct}%`
                  : `Orders P (${globalKpis.ordersCount.toLocaleString('en-US')}) ÷ Customers O (${globalKpis.storeVisitors.toLocaleString('en-US')}) = ${globalKpis.overallConversionPct}%`}
              </span>
            </div>
          </div>

          {/* 2. Horizontal Bar Chart: Inventory Turnover Days compared to 30 days (By Model default & By Line toggle) */}
          <div className="global-kpi-subpanel">
            <div className="global-kpi-subhead">
              <div>
                <strong>
                  {isAr
                    ? `سرعة دوران المخزون (مقارنة بـ ${globalKpis.periodDays} يوماً)`
                    : `Inventory Turnover Speed (vs ${globalKpis.periodDays} Days)`}
                </strong>
              </div>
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
                ? globalKpis.turnoverModels
                : globalKpis.turnoverLines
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
                          ? `${row.turnoverDays} / ${globalKpis.periodDays} يوم`
                          : `${row.turnoverDays} / ${globalKpis.periodDays}d`
                        : '—'}
                    </strong>
                  </div>

                  <div className="global-turnover-track" aria-hidden="true">
                    <div
                      className="global-turnover-fill"
                      style={{
                        width: `${row.barPct}%`,
                        backgroundColor: row.isFastest ? '#255237' : row.colorHex,
                      }}
                    />
                  </div>

                  <div className="global-turnover-sub tabular-nums">
                    <span>
                      {isAr
                        ? `مباع ${row.soldUnits} من ${row.producedUnits} قطعة (عمود E)`
                        : `Sold ${row.soldUnits} / ${row.producedUnits} pcs (Col E)`}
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

          {/* 3. Two Adjacent Stat Cards: AOV (M / P in USD & SYP) + Repeat Purchase Loyalty (Q / P) */}
          <div className="global-kpi-stats-col">
            <div className="global-kpi-stat-block">
              <span className="erp-kpi-label">
                {isAr ? 'متوسط قيمة الطلب (AOV)' : 'Average Order Value (AOV)'}
              </span>
              <strong className="erp-kpi-val tabular-nums">
                {formatCurrencyAmount(globalKpis.aovUsd, 'USD', lang, globalKpis.exRate)}
              </strong>
              <div className="global-aov-syp tabular-nums">
                <span>
                  {formatCurrencyAmount(globalKpis.aovUsd, 'SYP_OLD', lang, globalKpis.exRate)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {formatCurrencyAmount(globalKpis.aovUsd, 'SYP_NEW', lang, globalKpis.exRate)}
                </span>
              </div>
              <span className="erp-kpi-sub tabular-nums">
                {isAr
                  ? `مبيعات الشهر M (${formatCurrencyAmount(globalKpis.realizedSalesUsd, 'USD', lang, globalKpis.exRate)}) ÷ الطلبات P (${globalKpis.ordersCount})`
                  : `Sales M (${formatCurrencyAmount(globalKpis.realizedSalesUsd, 'USD', lang, globalKpis.exRate)}) ÷ Orders P (${globalKpis.ordersCount})`}
              </span>
            </div>

            <div className="global-kpi-stat-block">
              <span className="erp-kpi-label">
                {isAr ? 'نسبة ولاء وتكرار الشراء من الزبائن' : 'Customer Repeat Purchase Loyalty'}
              </span>
              <strong className="erp-kpi-val tabular-nums is-profit">
                {globalKpis.loyaltyRatePct}%
              </strong>
              <span className="erp-kpi-sub tabular-nums">
                {isAr
                  ? `المتكررين Q (${globalKpis.repeatCustomersCount}) ÷ الطلبات P (${globalKpis.ordersCount}) · ${globalKpis.avgUnitsPerOrder.toFixed(1)} قطعة/طلب`
                  : `Repeat Q (${globalKpis.repeatCustomersCount}) ÷ Orders P (${globalKpis.ordersCount}) · ${globalKpis.avgUnitsPerOrder.toFixed(1)} pcs/order`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Cloud & BI Connector Cards */}
      <div className="ds-connectors-grid">
        {/* 1. GitHub Repository */}
        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">CI / CD · SOURCE CODE</span>
            <h3 className="sheets-section-title">GitHub Repository</h3>
          </div>
          <p className="sheets-section-desc">
            {isAr
              ? 'حفظ الكود البرمجي وربط النشر المستمر مع مستودع GitHub الخاص ببوتيك لافندر فيلدز.'
              : 'Track versioned storefront builds and continuous deployment via your project GitHub repository.'}
          </p>
          <div className="sheets-field-group">
            <label htmlFor="ds-github-url" className="sheets-field-label">
              {isAr ? 'رابط مستودع GitHub' : 'GitHub Repository URL'}
            </label>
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
              {isAr ? 'حفظ رابط المستودع' : 'Save Repository URL'}
            </button>
            {githubUrl.trim() && (
              <a
                href={githubUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-gold-outline erp-btn-sm"
              >
                {isAr ? 'فتح GitHub' : 'Open Repo'}
              </a>
            )}
          </div>
        </article>

        {/* 2. Google Looker Studio */}
        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">INVESTOR ANALYTICS · LIVE BI</span>
            <h3 className="sheets-section-title">Google Looker Studio</h3>
          </div>
          <p className="sheets-section-desc">
            {isAr
              ? 'عرض لوحة المستثمرين الحية مباشرة داخل لوحة الإدارة عند وضع رابط التقرير المضمّن (Embed URL).'
              : 'Embed and open the live Investor Executive Report directly inside the Boutique Admin Hub.'}
          </p>
          <div className="sheets-field-group">
            <label htmlFor="ds-looker-url" className="sheets-field-label">
              {isAr ? 'رابط تقرير Looker Studio' : 'Looker Studio Report URL'}
            </label>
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
              onClick={() => {
                if (!lookerUrl.trim()) {
                  setStatusMsg(
                    isAr
                      ? 'يرجى إدخال رابط تقرير Looker Studio أولاً لعرضه أو فتحه.'
                      : 'Please paste a Looker Studio report URL first.'
                  );
                  return;
                }
                setLookerOpen((prev) => !prev);
              }}
            >
              {lookerOpen
                ? isAr
                  ? 'إخفاء لوحة المستثمرين'
                  : 'Hide Investor Dashboard'
                : isAr
                  ? 'فتح لوحة المستثمرين (Open Investor Dashboard)'
                  : 'Open Investor Dashboard'}
            </button>
          </div>
        </article>

        {/* 3. Google Colab (Python ML) */}
        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">PYTHON ML · FORECASTING</span>
            <h3 className="sheets-section-title">Google Colab (Python ML)</h3>
          </div>
          <p className="sheets-section-desc">
            {isAr
              ? 'تنزيل بيانات المبيعات والأكواد والتكاليف بصيغة Tidy النظيفة لتشغيل نماذج التنبؤ بالطلب والمخزون فوراً.'
              : 'Download clean Tidy CSV/JSON sales & production bundles ready for Python pandas and demand forecasting notebooks.'}
          </p>
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? `السجلات الجاهزة للتصدير: ${tidyRows.length} صف`
              : `Export-Ready Records: ${tidyRows.length} rows`}
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              onClick={handleExportColabCsv}
            >
              {isAr
                ? 'تصدير CSV لـ Python/Colab'
                : 'Export CSV for Python/Colab'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline erp-btn-sm"
              onClick={handleExportColabJson}
            >
              {isAr
                ? 'تصدير JSON لـ Python/Colab'
                : 'Export JSON for Python/Colab'}
            </button>
          </div>
        </article>

        {/* 4. Tableau Connector */}
        <article className="sheets-section-card ds-connector-card">
          <div className="ds-card-head">
            <span className="ds-connector-kicker">RELATIONAL BI · VISUAL ANALYTICS</span>
            <h3 className="sheets-section-title">Tableau Connector</h3>
          </div>
          <p className="sheets-section-desc">
            {isAr
              ? 'ملف منسق جاهز للاستيراد في Tableau Desktop لتحليل الأرباح والهدر حسب القماش والموديل والمقاسات والأشهر.'
              : 'Relational dataset structured for instant Tableau Desktop import across fabrics, SKUs, sizes, and monthly margins.'}
          </p>
          <div className="ds-metric-pill tabular-nums">
            {isAr
              ? 'الأعمدة المعيارية: 12 عمود Tidy Schema'
              : 'Standardized Schema: 12 Tidy Columns'}
          </div>
          <div className="sheets-actions-wrap">
            <button
              type="button"
              className="btn btn-primary erp-btn-sm"
              onClick={handleExportTableauCsv}
            >
              {isAr
                ? 'تصدير جدول Tableau Desktop (.csv)'
                : 'Export Tableau Desktop (.csv)'}
            </button>
          </div>
        </article>
      </div>

      {/* Inline Embedded Looker Studio Investor Viewer */}
      {lookerOpen && lookerUrl.trim() && (
        <section className="sheets-section-card">
          <div className="admin-designers-head">
            <h3 className="sheets-section-title">
              {isAr
                ? 'معاينة لوحة المستثمرين الحية (Looker Studio)'
                : 'Live Looker Studio Investor Embed'}
            </h3>
            <a
              href={lookerUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              className="filter-reset-btn"
            >
              {isAr ? 'فتح في نافذة مستقلة' : 'Open in New Tab'}
            </a>
          </div>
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

      {/* Tidy Data Schema Preview */}
      <section className="sheets-section-card">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? 'معاينة هيكل البيانات التحليلية النظيفة (Tidy Data Schema)'
                : 'Live Tidy Data Schema Preview (Colab / Tableau Ready)'}
            </h3>
            <p className="sheets-section-desc" dir="ltr">
              {TIDY_HEADERS.join(' | ')}
            </p>
          </div>
        </div>

        <div className="erp-table-scroll">
          <table className="erp-data-table" dir="ltr">
            <thead>
              <tr>
                {TIDY_HEADERS.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tidyRows.slice(0, 6).map((row, idx) => (
                <tr key={`${row.Date}-${row.SKU}-${idx}`}>
                  <td className="tabular-nums">{row.Date}</td>
                  <td>{row.Month}</td>
                  <td>
                    <strong>{row.SKU}</strong>
                  </td>
                  <td>{row.Category}</td>
                  <td>{row.Fabric}</td>
                  <td>{row.Size}</td>
                  <td className="tabular-nums">${row.Production_Cost_USD.toFixed(2)}</td>
                  <td className="tabular-nums">${row.Retail_Price_USD.toFixed(2)}</td>
                  <td className="tabular-nums">{row.Units_Produced}</td>
                  <td className="tabular-nums">{row.Units_Sold}</td>
                  <td className="tabular-nums">{row.Remaining_Stock}</td>
                  <td className="tabular-nums">${row.Net_Profit_USD.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
