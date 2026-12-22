import { useEffect, useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import {
  ErpMonthCycle,
  EXCHANGE_RATE_OLD_SYP,
  getModelUnitShippingUsd,
  sanitizeModelsInventoryList,
  sypToUsd,
} from '../data/erpSystem';

export interface FinancialCalculatorsPanelProps {
  lang: Language;
  cycles: ErpMonthCycle[];
  activeMonthKey?: string;
}

type InputCurrencyMode = 'SYP_NEW' | 'USD';

const SLICE_COLORS = [
  '#5B4028', // Fabric & trims
  '#B45309', // Waste
  '#8C6239', // Stitching & pkg
  '#C5A059', // Workshop fixed 7%
  '#4A3945', // Ads
  '#3E5573', // Affiliate
  '#7A2326', // Returns provision
  '#255237', // Net profit
];

function fmtNewSyp(amount: number, isAr: boolean): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('en-US')}${isAr ? ' ل.ج' : ' SYP-N'}`;
}

function fmtUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isWhole = Math.abs(safe - Math.round(safe)) < 0.005;
  return `$${safe.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function FinancialCalculatorsPanel({
  lang,
  cycles,
  activeMonthKey,
}: FinancialCalculatorsPanelProps) {
  const isAr = lang === 'ar';

  // Pull live data from active ERP cycle
  const activeCycle = useMemo(() => {
    if (activeMonthKey) {
      const exact = cycles.find((c) => c.monthKey === activeMonthKey);
      if (exact) return exact;
    }
    return (
      [...cycles]
        .sort((a, b) => b.year - a.year || b.monthIndex - a.monthIndex)
        .find((c) => c.modelsInventory.length > 0 || c.fixedOverheadTotalUsd > 0) ??
      cycles[0]
    );
  }, [cycles, activeMonthKey]);

  const cycleModels = useMemo(
    () => sanitizeModelsInventoryList(activeCycle?.modelsInventory),
    [activeCycle]
  );

  // Compute live cycle exchange rate & batch metrics
  const defaultNewSypRate = useMemo(() => {
    const oldRate = activeCycle?.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    return Math.round((oldRate / 100) * 100) / 100;
  }, [activeCycle]);

  const [newSypRate, setNewSypRate] = useState<number>(defaultNewSypRate);
  const [inputMode, setInputMode] = useState<InputCurrencyMode>('SYP_NEW');

  useEffect(() => {
    if (defaultNewSypRate > 0) {
      setNewSypRate(defaultNewSypRate);
    }
  }, [defaultNewSypRate]);

  const safeRate = Math.max(1, Number(newSypRate) || 158.33);
  const toUsd = (newSyp: number) => newSyp / safeRate;
  const toNewSyp = (usd: number) => usd * safeRate;

  // ------------------------------------------------------------------
  // 1. PLCC Calculator State (Stored canonically in New SYP for exactness)
  // ------------------------------------------------------------------
  const [selectedModelSku, setSelectedModelSku] = useState<string>('');
  const [fabricCostSyp, setFabricCostSyp] = useState<number>(1500);
  const [wastePct, setWastePct] = useState<number>(8);
  const [stitchPkgCostSyp, setStitchPkgCostSyp] = useState<number>(750);
  const [workshopFixedPct, setWorkshopFixedPct] = useState<number>(7);
  const [wholesaleMarkupPct, setWholesaleMarkupPct] = useState<number>(18);
  const [adsPct, setAdsPct] = useState<number>(10);
  const [affiliatePct, setAffiliatePct] = useState<number>(8);
  const [returnsPct, setReturnsPct] = useState<number>(5);
  const [targetProfitPct, setTargetProfitPct] = useState<number>(20);
  const [hoveredDonutId, setHoveredDonutId] = useState<string | null>(null);

  // ------------------------------------------------------------------
  // 2. Bundle Pricing Calculator State
  // ------------------------------------------------------------------
  const [orderShippingSyp, setOrderShippingSyp] = useState<number>(450);
  const [customAdCacEnabled, setCustomAdCacEnabled] = useState<boolean>(false);
  const [customOrderAdSyp, setCustomOrderAdSyp] = useState<number>(600);
  const [bundle2DiscountPct, setBundle2DiscountPct] = useState<number>(12);
  const [bundle3DiscountPct, setBundle3DiscountPct] = useState<number>(20);
  const [hoveredBundleQty, setHoveredBundleQty] = useState<number | null>(null);

  // ------------------------------------------------------------------
  // 3. Batch Break-Even Simulator State (live defaults from activeCycle)
  // ------------------------------------------------------------------
  const cycleTotalProduced = useMemo(() => {
    const fromModels = cycleModels.reduce((s, m) => s + Math.max(0, m.producedUnits), 0);
    if (fromModels > 0) return fromModels;
    const fromLines = (activeCycle?.linesSummary ?? []).reduce(
      (s, l) => s + Math.max(0, l.producedUnits),
      0
    );
    return fromLines;
  }, [activeCycle, cycleModels]);

  const cycleFixedOverheadUsd = useMemo(() => {
    if (activeCycle?.fixedOverheadTotalUsd && activeCycle.fixedOverheadTotalUsd > 0) {
      return activeCycle.fixedOverheadTotalUsd;
    }
    const fromBreakdown = (activeCycle?.overheadBreakdown ?? []).reduce(
      (s, o) => s + Math.max(0, o.amountUsd),
      0
    );
    return fromBreakdown > 0 ? fromBreakdown : 1466.36;
  }, [activeCycle]);

  const cycleAverages = useMemo(() => {
    const ex = activeCycle?.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    if (cycleModels.length === 0) {
      return { avgPriceUsd: 0, avgCostUsd: 0, avgShipUsd: 0, hasData: false };
    }
    const totalWeight = cycleModels.reduce(
      (s, m) => s + Math.max(1, m.producedUnits || m.soldUnits || 1),
      0
    );
    let priceSum = 0;
    let costSum = 0;
    let shipSum = 0;
    for (const m of cycleModels) {
      const w = Math.max(1, m.producedUnits || m.soldUnits || 1);
      const uPrice = m.unitPriceUsd ?? sypToUsd(m.retailPriceSyp, ex);
      const uCost = m.unitCostUsd ?? sypToUsd(m.unitCostSyp, ex);
      const uShip = getModelUnitShippingUsd(m);
      priceSum += uPrice * w;
      costSum += uCost * w;
      shipSum += uShip * w;
    }
    return {
      avgPriceUsd: priceSum / totalWeight,
      avgCostUsd: costSum / totalWeight,
      avgShipUsd: shipSum / totalWeight,
      hasData: priceSum > 0,
    };
  }, [activeCycle, cycleModels]);

  const [batchSource, setBatchSource] = useState<'plcc' | 'cycle'>('plcc');
  const [batchUnitsOverride, setBatchUnitsOverride] = useState<number | null>(null);
  const [batchFixedOverrideSyp, setBatchFixedOverrideSyp] = useState<number | null>(null);
  const [sellThroughPct, setSellThroughPct] = useState<number>(85);
  const [hoveredBeRatio, setHoveredBeRatio] = useState<number | null>(null);

  const effectiveBatchUnits = Math.max(
    1,
    Math.round(batchUnitsOverride ?? (cycleTotalProduced > 0 ? cycleTotalProduced : 120))
  );
  const effectiveFixedOverheadSyp = Math.max(
    0,
    batchFixedOverrideSyp ?? Math.round(toNewSyp(cycleFixedOverheadUsd))
  );

  // Helpers to convert input fields based on user's selected input currency
  const displayInputVal = (newSypVal: number) =>
    inputMode === 'SYP_NEW'
      ? Math.round(newSypVal)
      : Math.round(toUsd(newSypVal) * 100) / 100;

  const parseInputToNewSyp = (rawVal: number) => {
    const clean = Number.isFinite(rawVal) ? Math.max(0, rawVal) : 0;
    return inputMode === 'SYP_NEW' ? clean : clean * safeRate;
  };

  const handleLoadFromModel = (sku: string) => {
    setSelectedModelSku(sku);
    if (!sku) return;
    const found = cycleModels.find((m) => m.sku === sku);
    if (!found) return;
    const ex = activeCycle?.exchangeRateSyp || EXCHANGE_RATE_OLD_SYP;
    const totalUnitCostUsd = found.unitCostUsd ?? sypToUsd(found.unitCostSyp, ex);
    const shipUsd = getModelUnitShippingUsd(found);
    const totalUnitCostSyp = toNewSyp(totalUnitCostUsd);
    // Split estimated unit cost cleanly into fabric (~68%) and stitching/pkg (~32%)
    setFabricCostSyp(Math.round(totalUnitCostSyp * 0.68));
    setStitchPkgCostSyp(Math.round(totalUnitCostSyp * 0.32));
    if (shipUsd > 0) {
      setOrderShippingSyp(Math.round(toNewSyp(shipUsd)));
    }
  };

  // ------------------------------------------------------------------
  // PLCC Exact Calculations: Retail = ExWorkshopCost ÷ (1 - sum(selling ratios))
  // ------------------------------------------------------------------
  const plcc = useMemo(() => {
    const fabric = Math.max(0, fabricCostSyp);
    const wasteSyp = fabric * (Math.max(0, wastePct) / 100);
    const stitchPkg = Math.max(0, stitchPkgCostSyp);
    const baseDirectCostSyp = fabric + wasteSyp + stitchPkg;
    const workshopFixedSyp = baseDirectCostSyp * (Math.max(0, workshopFixedPct) / 100);
    const exWorkshopCostSyp = baseDirectCostSyp + workshopFixedSyp;

    const wholesalePriceSyp = exWorkshopCostSyp * (1 + Math.max(0, wholesaleMarkupPct) / 100);
    const sellingRatioSumPct =
      Math.max(0, adsPct) +
      Math.max(0, affiliatePct) +
      Math.max(0, returnsPct) +
      Math.max(0, targetProfitPct);

    const isRatioInvalid = sellingRatioSumPct >= 95;
    const denominator = Math.max(0.05, 1 - sellingRatioSumPct / 100);
    const retailPriceSyp = exWorkshopCostSyp / denominator;

    const adsAmountSyp = retailPriceSyp * (Math.max(0, adsPct) / 100);
    const affiliateAmountSyp = retailPriceSyp * (Math.max(0, affiliatePct) / 100);
    const returnsAmountSyp = retailPriceSyp * (Math.max(0, returnsPct) / 100);
    const netProfitAmountSyp = retailPriceSyp * (Math.max(0, targetProfitPct) / 100);

    const rawSlices = [
      {
        id: 'fabric',
        labelAr: 'القماش والملحقات',
        labelEn: 'Fabric & Trims',
        amountSyp: fabric,
        color: SLICE_COLORS[0],
      },
      {
        id: 'waste',
        labelAr: `نسبة الهالك (${wastePct}%)`,
        labelEn: `Waste (${wastePct}%)`,
        amountSyp: wasteSyp,
        color: SLICE_COLORS[1],
      },
      {
        id: 'stitch',
        labelAr: 'الخياطة والتغليف',
        labelEn: 'Stitching & Pkg',
        amountSyp: stitchPkg,
        color: SLICE_COLORS[2],
      },
      {
        id: 'workshop',
        labelAr: `المشغل الثابت (${workshopFixedPct}%)`,
        labelEn: `Workshop Overhead (${workshopFixedPct}%)`,
        amountSyp: workshopFixedSyp,
        color: SLICE_COLORS[3],
      },
      {
        id: 'ads',
        labelAr: `الإعلانات (${adsPct}%)`,
        labelEn: `Ads (${adsPct}%)`,
        amountSyp: adsAmountSyp,
        color: SLICE_COLORS[4],
      },
      {
        id: 'affiliate',
        labelAr: `عمولة المسوق (${affiliatePct}%)`,
        labelEn: `Affiliate (${affiliatePct}%)`,
        amountSyp: affiliateAmountSyp,
        color: SLICE_COLORS[5],
      },
      {
        id: 'returns',
        labelAr: `مخصص المرتجعات (${returnsPct}%)`,
        labelEn: `Returns Provision (${returnsPct}%)`,
        amountSyp: returnsAmountSyp,
        color: SLICE_COLORS[6],
      },
      {
        id: 'profit',
        labelAr: `صافي الربح (${targetProfitPct}%)`,
        labelEn: `Net Profit (${targetProfitPct}%)`,
        amountSyp: netProfitAmountSyp,
        color: SLICE_COLORS[7],
      },
    ];

    const total = Math.max(1, retailPriceSyp);
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let accPct = 0;

    const donutSegments = rawSlices.map((s) => {
      const pct = Math.max(0, (s.amountSyp / total) * 100);
      const dash = (pct / 100) * circumference;
      const offset = -((accPct / 100) * circumference);
      accPct += pct;
      return {
        ...s,
        pct: Math.round(pct * 10) / 10,
        dashArray: `${dash} ${Math.max(0, circumference - dash)}`,
        dashOffset: offset,
      };
    });

    return {
      fabric,
      wasteSyp,
      stitchPkg,
      baseDirectCostSyp,
      workshopFixedSyp,
      exWorkshopCostSyp,
      wholesalePriceSyp,
      sellingRatioSumPct: Math.round(sellingRatioSumPct * 10) / 10,
      isRatioInvalid,
      retailPriceSyp,
      adsAmountSyp,
      affiliateAmountSyp,
      returnsAmountSyp,
      netProfitAmountSyp,
      donutSegments,
    };
  }, [
    fabricCostSyp,
    wastePct,
    stitchPkgCostSyp,
    workshopFixedPct,
    wholesaleMarkupPct,
    adsPct,
    affiliatePct,
    returnsPct,
    targetProfitPct,
  ]);

  // ------------------------------------------------------------------
  // 2. Bundle Pricing Comparison (1 pc vs 2 pcs -12% vs 3 pcs -20%)
  // ------------------------------------------------------------------
  const bundleTiers = useMemo(() => {
    const unitRetail = plcc.retailPriceSyp;
    const unitCost = plcc.exWorkshopCostSyp;
    const shipPerOrder = Math.max(0, orderShippingSyp);
    const adPerOrder = customAdCacEnabled
      ? Math.max(0, customOrderAdSyp)
      : plcc.adsAmountSyp;
    const varSellPct = (Math.max(0, affiliatePct) + Math.max(0, returnsPct)) / 100;

    const configs = [
      {
        qty: 1,
        discountPct: 0,
        labelAr: 'قطعة واحدة',
        labelEn: 'Single Piece',
        tagAr: 'سعر المنصة',
        tagEn: 'Base Price',
        color: '#8C6239',
      },
      {
        qty: 2,
        discountPct: Math.max(0, Math.min(60, bundle2DiscountPct)),
        labelAr: `باقة قطعتين`,
        labelEn: `2-Piece Bundle`,
        tagAr: `خصم ${bundle2DiscountPct}%`,
        tagEn: `-${bundle2DiscountPct}% Off`,
        color: '#C5A059',
      },
      {
        qty: 3,
        discountPct: Math.max(0, Math.min(60, bundle3DiscountPct)),
        labelAr: `باقة 3 قطع`,
        labelEn: `3-Piece Bundle`,
        tagAr: `خصم ${bundle3DiscountPct}%`,
        tagEn: `-${bundle3DiscountPct}% Off`,
        color: '#255237',
      },
    ];

    const singleSharedCostPerPiece = shipPerOrder + adPerOrder;

    return configs.map((cfg) => {
      const grossRevenueSyp = unitRetail * cfg.qty;
      const discountAmountSyp = grossRevenueSyp * (cfg.discountPct / 100);
      const orderRevenueSyp = grossRevenueSyp - discountAmountSyp;
      const totalGoodsCostSyp = unitCost * cfg.qty;
      const varFeesSyp = orderRevenueSyp * varSellPct;
      const totalCostSyp = totalGoodsCostSyp + shipPerOrder + adPerOrder + varFeesSyp;
      const netProfitSyp = orderRevenueSyp - totalCostSyp;
      const netMarginPct = orderRevenueSyp > 0 ? (netProfitSyp / orderRevenueSyp) * 100 : 0;
      const sharedSavingsVsSeparateSyp =
        Math.max(0, (cfg.qty - 1) * singleSharedCostPerPiece);
      const profitPerUnitSyp = netProfitSyp / cfg.qty;

      return {
        ...cfg,
        grossRevenueSyp,
        discountAmountSyp,
        orderRevenueSyp,
        totalGoodsCostSyp,
        shipPerOrder,
        adPerOrder,
        varFeesSyp,
        totalCostSyp,
        netProfitSyp,
        netMarginPct: Math.round(netMarginPct * 10) / 10,
        sharedSavingsVsSeparateSyp,
        profitPerUnitSyp,
      };
    });
  }, [
    plcc.retailPriceSyp,
    plcc.exWorkshopCostSyp,
    plcc.adsAmountSyp,
    orderShippingSyp,
    customAdCacEnabled,
    customOrderAdSyp,
    affiliatePct,
    returnsPct,
    bundle2DiscountPct,
    bundle3DiscountPct,
  ]);

  const maxBundleBarVal = useMemo(
    () =>
      Math.max(
        100,
        ...bundleTiers.map((t) =>
          Math.max(t.orderRevenueSyp, t.totalCostSyp, Math.abs(t.netProfitSyp))
        )
      ),
    [bundleTiers]
  );

  // ------------------------------------------------------------------
  // 3. Batch Break-Even Simulator Calculations
  // ------------------------------------------------------------------
  const breakEven = useMemo(() => {
    const useCycle = batchSource === 'cycle' && cycleAverages.hasData;
    const avgRetailSyp = useCycle
      ? toNewSyp(cycleAverages.avgPriceUsd)
      : plcc.retailPriceSyp;
    const avgVarCostSyp = useCycle
      ? toNewSyp(cycleAverages.avgCostUsd + cycleAverages.avgShipUsd)
      : plcc.exWorkshopCostSyp +
        plcc.adsAmountSyp +
        plcc.affiliateAmountSyp +
        plcc.returnsAmountSyp;

    const unitContributionSyp = avgRetailSyp - avgVarCostSyp;
    const isProfitableUnit = unitContributionSyp > 0.01;
    const breakEvenUnitsExact = isProfitableUnit
      ? effectiveFixedOverheadSyp / unitContributionSyp
      : Infinity;
    const breakEvenUnits = isProfitableUnit ? Math.ceil(breakEvenUnitsExact) : 0;
    const breakEvenRevenueSyp = isProfitableUnit ? breakEvenUnits * avgRetailSyp : 0;
    const breakEvenSellThroughPct =
      isProfitableUnit && effectiveBatchUnits > 0
        ? Math.round((breakEvenUnits / effectiveBatchUnits) * 1000) / 10
        : 0;

    const simRatio = Math.max(0, Math.min(1, sellThroughPct / 100));
    const simulatedSoldUnits = Math.round(effectiveBatchUnits * simRatio);
    const simulatedRevenueSyp = simulatedSoldUnits * avgRetailSyp;
    const simulatedVarCostSyp = simulatedSoldUnits * avgVarCostSyp;
    const simulatedTotalCostSyp = effectiveFixedOverheadSyp + simulatedVarCostSyp;
    const simulatedNetProfitSyp = simulatedRevenueSyp - simulatedTotalCostSyp;

    const fullRevenueSyp = effectiveBatchUnits * avgRetailSyp;
    const fullTotalCostSyp = effectiveFixedOverheadSyp + effectiveBatchUnits * avgVarCostSyp;
    const fullNetProfitSyp = fullRevenueSyp - fullTotalCostSyp;

    // Curve points (0%, 25%, 50%, 70%, 80%, 90%, 100%)
    const curveMaxY = Math.max(
      100,
      fullRevenueSyp,
      fullTotalCostSyp,
      effectiveFixedOverheadSyp * 1.15
    );

    const chartW = 540;
    const chartH = 140;
    const leftPad = 48;
    const bottomY = 166;
    const xForRatio = (r: number) => leftPad + r * chartW;
    const yForVal = (v: number) => bottomY - (Math.max(0, v) / curveMaxY) * chartH;

    const beRatioOnChart =
      isProfitableUnit && effectiveBatchUnits > 0
        ? breakEvenUnitsExact / effectiveBatchUnits
        : null;

    return {
      useCycle,
      avgRetailSyp,
      avgVarCostSyp,
      unitContributionSyp,
      isProfitableUnit,
      breakEvenUnits,
      breakEvenRevenueSyp,
      breakEvenSellThroughPct,
      simulatedSoldUnits,
      simulatedRevenueSyp,
      simulatedVarCostSyp,
      simulatedTotalCostSyp,
      simulatedNetProfitSyp,
      fullRevenueSyp,
      fullTotalCostSyp,
      fullNetProfitSyp,
      simRatio,
      beRatioOnChart,
      curveMaxY,
      xForRatio,
      yForVal,
      leftPad,
      bottomY,
      chartW,
    };
  }, [
    batchSource,
    cycleAverages,
    effectiveBatchUnits,
    effectiveFixedOverheadSyp,
    plcc.retailPriceSyp,
    plcc.exWorkshopCostSyp,
    plcc.adsAmountSyp,
    plcc.affiliateAmountSyp,
    plcc.returnsAmountSyp,
    sellThroughPct,
    safeRate,
  ]);

  const activeDonutSlice = plcc.donutSegments.find((s) => s.id === hoveredDonutId);
  const inputSuffix = inputMode === 'SYP_NEW' ? (isAr ? 'ل.ج' : 'SYP-N') : '$';

  return (
    <div className="fcalc-root">
      {/* Top Confidential Header Toolbar & Currency Controls */}
      <div className="erp-toolbar-card fcalc-toolbar">
        <div className="erp-rate-strip">
          <div className="erp-rate-title">
            <strong>
              {isAr
                ? 'الحاسبات المالية والتسعير السرية · Financial Calculators'
                : 'Confidential Financial & Pricing Calculators'}
            </strong>
            <span>
              {isAr
                ? `متصلة بدورة ${activeCycle?.monthKey ?? 'الحالية'} · سعر الصرف المعتمد: 1$ = ${safeRate.toLocaleString('en-US')} ليرة جديدة (ل.ج)`
                : `Linked to cycle ${activeCycle?.monthKey ?? 'active'} · Rate: $1 = ${safeRate.toLocaleString('en-US')} New SYP`}
            </span>
          </div>

          <div className="fcalc-toolbar-controls">
            <label className="fcalc-rate-field">
              <span>{isAr ? 'سعر الصرف (ل.ج/$)' : 'Rate (SYP-N/$)'}</span>
              <input
                type="number"
                min={1}
                step="0.01"
                className="erp-inline-num-input tabular-nums"
                value={newSypRate}
                onChange={(e) => setNewSypRate(Math.max(1, Number(e.target.value) || 158.33))}
              />
            </label>

            <div className="erp-currency-toggle" role="group" aria-label={isAr ? 'عملة الإدخال' : 'Input currency'}>
              <button
                type="button"
                className={`erp-curr-btn${inputMode === 'SYP_NEW' ? ' is-active' : ''}`}
                onClick={() => setInputMode('SYP_NEW')}
              >
                {isAr ? 'ليرة جديدة (ل.ج)' : 'New SYP'}
              </button>
              <button
                type="button"
                className={`erp-curr-btn${inputMode === 'USD' ? ' is-active' : ''}`}
                onClick={() => setInputMode('USD')}
              >
                USD ($)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================
          1. PLCC CALCULATOR (Product Lifecycle Cost & Exact Divisor Pricing)
          ================================================================ */}
      <section className="sheets-section-card fcalc-section">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? '1. حاسبة دورة التكاليف والتسعير المتكاملة (PLCC Calculator)'
                : '1. Product Lifecycle Cost & Pricing (PLCC Calculator)'}
            </h3>
            <p className="sheets-section-desc">
              {isAr
                ? 'معادلة التسعير الدقيقة: سعر البيع النهائي = تكلفة باب المشغل ÷ (1 − مجموع نسب البيع: الإعلانات + عمولة المسوق + المرتجعات + هامش الربح المستهدف).'
                : 'Exact Divisor Formula: Final Retail = Ex-Workshop Cost ÷ (1 − [Ads% + Affiliate% + Returns% + Target Profit%]).'}
            </p>
          </div>

          {cycleModels.length > 0 && (
            <select
              className="sheets-select fcalc-model-select"
              value={selectedModelSku}
              onChange={(e) => handleLoadFromModel(e.target.value)}
              aria-label={isAr ? 'استيراد تكلفة موديل حالي' : 'Load cost from existing SKU'}
            >
              <option value="">
                {isAr ? '— استيراد تكلفة موديل من ERP —' : '— Load SKU cost from ERP —'}
              </option>
              {cycleModels.map((m) => (
                <option key={m.sku} value={m.sku}>
                  {m.sku} · {isAr ? m.nameAr : m.nameEn}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="fcalc-plcc-grid">
          {/* Inputs Column */}
          <div className="fcalc-controls-col">
            <div className="fcalc-slider-field">
              <div className="fcalc-slider-head">
                <label htmlFor="fcalc-fabric">
                  {isAr ? `تكلفة القماش والملحقات (${inputSuffix})` : `Fabric & Trims (${inputSuffix})`}
                </label>
                <div className="fcalc-val-input-wrap">
                  <input
                    id="fcalc-fabric"
                    type="number"
                    min={0}
                    step={inputMode === 'SYP_NEW' ? '50' : '0.5'}
                    className="fcalc-num-input tabular-nums"
                    value={displayInputVal(fabricCostSyp)}
                    onChange={(e) => setFabricCostSyp(parseInputToNewSyp(Number(e.target.value)))}
                  />
                  <span className="fcalc-sub-conv tabular-nums">
                    {inputMode === 'SYP_NEW' ? fmtUsd(toUsd(fabricCostSyp)) : fmtNewSyp(fabricCostSyp, isAr)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                className="fcalc-range"
                min={0}
                max={inputMode === 'SYP_NEW' ? 12000 : 75}
                step={inputMode === 'SYP_NEW' ? 50 : 0.5}
                value={Math.min(
                  displayInputVal(fabricCostSyp),
                  inputMode === 'SYP_NEW' ? 12000 : 75
                )}
                onChange={(e) => setFabricCostSyp(parseInputToNewSyp(Number(e.target.value)))}
              />
            </div>

            <div className="fcalc-slider-field">
              <div className="fcalc-slider-head">
                <label htmlFor="fcalc-waste">{isAr ? 'نسبة الهالك (%)' : 'Fabric Waste (%)'}</label>
                <div className="fcalc-val-input-wrap">
                  <input
                    id="fcalc-waste"
                    type="number"
                    min={0}
                    max={40}
                    step="0.5"
                    className="fcalc-num-input tabular-nums"
                    value={wastePct}
                    onChange={(e) => setWastePct(Math.max(0, Math.min(40, Number(e.target.value) || 0)))}
                  />
                  <span className="fcalc-sub-conv tabular-nums">{fmtNewSyp(plcc.wasteSyp, isAr)}</span>
                </div>
              </div>
              <input
                type="range"
                className="fcalc-range"
                min={0}
                max={35}
                step={0.5}
                value={wastePct}
                onChange={(e) => setWastePct(Number(e.target.value))}
              />
            </div>

            <div className="fcalc-slider-field">
              <div className="fcalc-slider-head">
                <label htmlFor="fcalc-stitch">
                  {isAr ? `أجرة الخياطة والتغليف (${inputSuffix})` : `Stitching & Packaging (${inputSuffix})`}
                </label>
                <div className="fcalc-val-input-wrap">
                  <input
                    id="fcalc-stitch"
                    type="number"
                    min={0}
                    step={inputMode === 'SYP_NEW' ? '25' : '0.25'}
                    className="fcalc-num-input tabular-nums"
                    value={displayInputVal(stitchPkgCostSyp)}
                    onChange={(e) => setStitchPkgCostSyp(parseInputToNewSyp(Number(e.target.value)))}
                  />
                  <span className="fcalc-sub-conv tabular-nums">
                    {inputMode === 'SYP_NEW'
                      ? fmtUsd(toUsd(stitchPkgCostSyp))
                      : fmtNewSyp(stitchPkgCostSyp, isAr)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                className="fcalc-range"
                min={0}
                max={inputMode === 'SYP_NEW' ? 6000 : 40}
                step={inputMode === 'SYP_NEW' ? 25 : 0.25}
                value={Math.min(
                  displayInputVal(stitchPkgCostSyp),
                  inputMode === 'SYP_NEW' ? 6000 : 40
                )}
                onChange={(e) => setStitchPkgCostSyp(parseInputToNewSyp(Number(e.target.value)))}
              />
            </div>

            <div className="fcalc-slider-field is-highlighted">
              <div className="fcalc-slider-head">
                <label htmlFor="fcalc-workshop">
                  {isAr ? 'نسبة المشغل الثابتة (%)' : 'Fixed Workshop Overhead (%)'}
                </label>
                <div className="fcalc-val-input-wrap">
                  <input
                    id="fcalc-workshop"
                    type="number"
                    min={0}
                    max={30}
                    step="0.5"
                    className="fcalc-num-input tabular-nums"
                    value={workshopFixedPct}
                    onChange={(e) =>
                      setWorkshopFixedPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))
                    }
                  />
                  <span className="fcalc-sub-conv tabular-nums">
                    {fmtNewSyp(plcc.workshopFixedSyp, isAr)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                className="fcalc-range"
                min={0}
                max={25}
                step={0.5}
                value={workshopFixedPct}
                onChange={(e) => setWorkshopFixedPct(Number(e.target.value))}
              />
            </div>

            <div className="fcalc-divider-label">
              {isAr ? 'نسب البيع والتسويق والربح الصافي المستهدف' : 'Selling Ratios & Target Net Profit'}
            </div>

            <div className="fcalc-ratio-grid">
              <div className="fcalc-slider-field">
                <div className="fcalc-slider-head">
                  <label htmlFor="fcalc-ads">{isAr ? 'الإعلانات (%)' : 'Ads (%)'}</label>
                  <strong className="tabular-nums">{adsPct}%</strong>
                </div>
                <input
                  id="fcalc-ads"
                  type="range"
                  className="fcalc-range"
                  min={0}
                  max={35}
                  step={0.5}
                  value={adsPct}
                  onChange={(e) => setAdsPct(Number(e.target.value))}
                />
              </div>

              <div className="fcalc-slider-field">
                <div className="fcalc-slider-head">
                  <label htmlFor="fcalc-aff">{isAr ? 'عمولة المسوق (%)' : 'Affiliate (%)'}</label>
                  <strong className="tabular-nums">{affiliatePct}%</strong>
                </div>
                <input
                  id="fcalc-aff"
                  type="range"
                  className="fcalc-range"
                  min={0}
                  max={30}
                  step={0.5}
                  value={affiliatePct}
                  onChange={(e) => setAffiliatePct(Number(e.target.value))}
                />
              </div>

              <div className="fcalc-slider-field">
                <div className="fcalc-slider-head">
                  <label htmlFor="fcalc-ret">{isAr ? 'مخصص المرتجعات (%)' : 'Returns (%)'}</label>
                  <strong className="tabular-nums">{returnsPct}%</strong>
                </div>
                <input
                  id="fcalc-ret"
                  type="range"
                  className="fcalc-range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={returnsPct}
                  onChange={(e) => setReturnsPct(Number(e.target.value))}
                />
              </div>

              <div className="fcalc-slider-field">
                <div className="fcalc-slider-head">
                  <label htmlFor="fcalc-profit">{isAr ? 'هامش الربح الصافي (%)' : 'Net Profit (%)'}</label>
                  <strong className="tabular-nums">{targetProfitPct}%</strong>
                </div>
                <input
                  id="fcalc-profit"
                  type="range"
                  className="fcalc-range"
                  min={0}
                  max={50}
                  step={0.5}
                  value={targetProfitPct}
                  onChange={(e) => setTargetProfitPct(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="fcalc-slider-field">
              <div className="fcalc-slider-head">
                <label htmlFor="fcalc-whs">{isAr ? 'هامش الجملة المقترح (%)' : 'Wholesale Markup (%)'}</label>
                <strong className="tabular-nums">{wholesaleMarkupPct}%</strong>
              </div>
              <input
                id="fcalc-whs"
                type="range"
                className="fcalc-range"
                min={5}
                max={45}
                step={1}
                value={wholesaleMarkupPct}
                onChange={(e) => setWholesaleMarkupPct(Number(e.target.value))}
              />
            </div>

            {plcc.isRatioInvalid && (
              <div className="fcalc-warning-box" role="alert">
                {isAr
                  ? `تنبيه: مجموع نسب البيع (${plcc.sellingRatioSumPct}%) مرتفع جداً (≥ 95%). يرجى خفض النسب لحساب معادلة القسمة بدقة.`
                  : `Warning: Combined selling ratios (${plcc.sellingRatioSumPct}%) must be below 95% for accurate divisor pricing.`}
              </div>
            )}
          </div>

          {/* Outputs & Interactive Donut Column */}
          <div className="fcalc-outputs-col">
            <div className="fcalc-output-cards">
              <div className="fcalc-kpi-card">
                <span className="fcalc-kpi-label">
                  {isAr ? 'تكلفة باب المشغل' : 'Ex-Workshop Cost'}
                </span>
                <strong className="fcalc-kpi-primary tabular-nums">
                  {fmtNewSyp(plcc.exWorkshopCostSyp, isAr)}
                </strong>
                <span className="fcalc-kpi-secondary tabular-nums">
                  {fmtUsd(toUsd(plcc.exWorkshopCostSyp))}
                </span>
              </div>

              <div className="fcalc-kpi-card">
                <span className="fcalc-kpi-label">
                  {isAr ? `سعر الجملة المقترح (+${wholesaleMarkupPct}%)` : `Suggested Wholesale (+${wholesaleMarkupPct}%)`}
                </span>
                <strong className="fcalc-kpi-primary tabular-nums">
                  {fmtNewSyp(plcc.wholesalePriceSyp, isAr)}
                </strong>
                <span className="fcalc-kpi-secondary tabular-nums">
                  {fmtUsd(toUsd(plcc.wholesalePriceSyp))}
                </span>
              </div>

              <div className="fcalc-kpi-card is-featured">
                <span className="fcalc-kpi-label">
                  {isAr ? 'سعر البيع النهائي على المنصة' : 'Final Platform Retail Price'}
                </span>
                <strong className="fcalc-kpi-primary tabular-nums">
                  {fmtNewSyp(plcc.retailPriceSyp, isAr)}
                </strong>
                <span className="fcalc-kpi-secondary tabular-nums">
                  {fmtUsd(toUsd(plcc.retailPriceSyp))} ·{' '}
                  {isAr
                    ? `القسمة على ${(Math.max(0.05, 1 - plcc.sellingRatioSumPct / 100)).toFixed(2)}`
                    : `÷ ${(Math.max(0.05, 1 - plcc.sellingRatioSumPct / 100)).toFixed(2)}`}
                </span>
              </div>
            </div>

            {/* Interactive Donut: Where every 1 SYP goes */}
            <div className="fcalc-donut-card">
              <div className="fcalc-donut-title">
                <strong>
                  {isAr ? 'توزيع كل ليرة سورية من سعر البيع النهائي' : 'Breakdown of Every 1 SYP of Retail Price'}
                </strong>
                <span className="tabular-nums">
                  {isAr
                    ? `مجموع نسب البيع: ${plcc.sellingRatioSumPct}%`
                    : `Selling Ratios: ${plcc.sellingRatioSumPct}%`}
                </span>
              </div>

              <div className="bi-donut-layout fcalc-donut-layout">
                <svg viewBox="0 0 160 160" className="bi-donut-svg fcalc-donut-svg">
                  <circle cx="80" cy="80" r="58" fill="none" stroke="#EFECE6" strokeWidth="24" />
                  {plcc.donutSegments.map((seg) => (
                    <circle
                      key={seg.id}
                      cx="80"
                      cy="80"
                      r="58"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={hoveredDonutId === seg.id ? 28 : 24}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      transform="rotate(-90 80 80)"
                      onMouseEnter={() => setHoveredDonutId(seg.id)}
                      onMouseLeave={() => setHoveredDonutId(null)}
                      style={{ cursor: 'pointer', transition: 'stroke-width 150ms ease' }}
                    />
                  ))}
                  <text
                    x="80"
                    y="75"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill="currentColor"
                  >
                    {activeDonutSlice ? `${activeDonutSlice.pct}%` : '100%'}
                  </text>
                  <text
                    x="80"
                    y="93"
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="#7D756D"
                  >
                    {activeDonutSlice
                      ? fmtNewSyp(activeDonutSlice.amountSyp, isAr)
                      : fmtNewSyp(plcc.retailPriceSyp, isAr)}
                  </text>
                </svg>

                <ul className="bi-overhead-list fcalc-legend-list">
                  {plcc.donutSegments.map((seg) => (
                    <li
                      key={seg.id}
                      className={hoveredDonutId === seg.id ? 'is-active' : undefined}
                      onMouseEnter={() => setHoveredDonutId(seg.id)}
                      onMouseLeave={() => setHoveredDonutId(null)}
                    >
                      <span className="bi-legend-dot" style={{ backgroundColor: seg.color }} />
                      <span className="bi-oh-name">{isAr ? seg.labelAr : seg.labelEn}</span>
                      <strong className="tabular-nums">
                        {seg.pct}% · {fmtNewSyp(seg.amountSyp, isAr)} ({fmtUsd(toUsd(seg.amountSyp))})
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          2. BUNDLE PRICING CALCULATOR (1 pc vs 2 pcs -12% vs 3 pcs -20%)
          ================================================================ */}
      <section className="sheets-section-card fcalc-section">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? '2. حاسبة باقات البيع والعروض المجمعة (Bundle Pricing Calculator)'
                : '2. Bundle Pricing & Multi-Unit Offer Calculator'}
            </h3>
            <p className="sheets-section-desc">
              {isAr
                ? 'تقارن تلقائياً صافي الربح ونسبة الربح للطلب الواحد بين قطعة واحدة، قطعتين، و3 قطع مع احتساب توفير الشحن والإعلان المشترك للطلب.'
                : 'Compares net profit and margin per order across 1 piece, 2-piece bundle, and 3-piece bundle with shared order shipping and acquisition ad savings.'}
            </p>
          </div>
        </div>

        <div className="fcalc-bundle-inputs">
          <label className="fcalc-inline-card-input">
            <span>{isAr ? `شحن الطلب الواحد (${inputSuffix})` : `Shipping / Order (${inputSuffix})`}</span>
            <input
              type="number"
              min={0}
              step={inputMode === 'SYP_NEW' ? '25' : '0.25'}
              className="fcalc-num-input tabular-nums"
              value={displayInputVal(orderShippingSyp)}
              onChange={(e) => setOrderShippingSyp(parseInputToNewSyp(Number(e.target.value)))}
            />
          </label>

          <label className="fcalc-inline-card-input">
            <span>{isAr ? 'خصم باقة قطعتين (%)' : '2-Pc Discount (%)'}</span>
            <input
              type="number"
              min={0}
              max={60}
              step="1"
              className="fcalc-num-input tabular-nums"
              value={bundle2DiscountPct}
              onChange={(e) =>
                setBundle2DiscountPct(Math.max(0, Math.min(60, Number(e.target.value) || 0)))
              }
            />
          </label>

          <label className="fcalc-inline-card-input">
            <span>{isAr ? 'خصم باقة 3 قطع (%)' : '3-Pc Discount (%)'}</span>
            <input
              type="number"
              min={0}
              max={60}
              step="1"
              className="fcalc-num-input tabular-nums"
              value={bundle3DiscountPct}
              onChange={(e) =>
                setBundle3DiscountPct(Math.max(0, Math.min(60, Number(e.target.value) || 0)))
              }
            />
          </label>

          <div className="fcalc-inline-card-input">
            <span>
              <label className="fcalc-check-label">
                <input
                  type="checkbox"
                  checked={customAdCacEnabled}
                  onChange={(e) => {
                    setCustomAdCacEnabled(e.target.checked);
                    if (e.target.checked) {
                      setCustomOrderAdSyp(Math.round(plcc.adsAmountSyp));
                    }
                  }}
                />
                {isAr ? `إعلان مشترك مخصص (${inputSuffix})` : `Custom Ad/Order (${inputSuffix})`}
              </label>
            </span>
            <input
              type="number"
              min={0}
              disabled={!customAdCacEnabled}
              step={inputMode === 'SYP_NEW' ? '25' : '0.25'}
              className="fcalc-num-input tabular-nums"
              value={displayInputVal(customAdCacEnabled ? customOrderAdSyp : plcc.adsAmountSyp)}
              onChange={(e) => setCustomOrderAdSyp(parseInputToNewSyp(Number(e.target.value)))}
            />
          </div>
        </div>

        <div className="fcalc-bundle-layout">
          <div className="fcalc-tier-cards">
            {bundleTiers.map((tier) => {
              const isBest =
                tier.netProfitSyp === Math.max(...bundleTiers.map((t) => t.netProfitSyp));
              const isNegative = tier.netProfitSyp < 0;
              return (
                <article
                  key={tier.qty}
                  className={`fcalc-tier-card${isBest && !isNegative ? ' is-best' : ''}${
                    hoveredBundleQty === tier.qty ? ' is-hovered' : ''
                  }`}
                  onMouseEnter={() => setHoveredBundleQty(tier.qty)}
                  onMouseLeave={() => setHoveredBundleQty(null)}
                >
                  <div className="fcalc-tier-head">
                    <strong>{isAr ? tier.labelAr : tier.labelEn}</strong>
                    <span className="fcalc-tier-tag">{isAr ? tier.tagAr : tier.tagEn}</span>
                  </div>

                  <div className="fcalc-tier-rows">
                    <div>
                      <span>{isAr ? 'قيمة الطلب النهائية' : 'Order Revenue'}</span>
                      <strong className="tabular-nums">
                        {fmtNewSyp(tier.orderRevenueSyp, isAr)}
                        <small>{fmtUsd(toUsd(tier.orderRevenueSyp))}</small>
                      </strong>
                    </div>
                    <div>
                      <span>{isAr ? 'التكلفة الإجمالية للطلب' : 'Total Order Cost'}</span>
                      <strong className="tabular-nums">
                        {fmtNewSyp(tier.totalCostSyp, isAr)}
                        <small>{fmtUsd(toUsd(tier.totalCostSyp))}</small>
                      </strong>
                    </div>
                    <div>
                      <span>{isAr ? 'توفير شحن وإعلان مشترك' : 'Shared Ship/Ad Savings'}</span>
                      <strong className="tabular-nums is-gold">
                        +{fmtNewSyp(tier.sharedSavingsVsSeparateSyp, isAr)}
                        <small>{fmtUsd(toUsd(tier.sharedSavingsVsSeparateSyp))}</small>
                      </strong>
                    </div>
                  </div>

                  <div className={`fcalc-tier-profit${isNegative ? ' is-loss' : ''}`}>
                    <span>{isAr ? 'صافي ربح الطلب الواحد' : 'Net Profit / Order'}</span>
                    <strong className="tabular-nums">
                      {fmtNewSyp(tier.netProfitSyp, isAr)}
                    </strong>
                    <em className="tabular-nums">
                      {fmtUsd(toUsd(tier.netProfitSyp))} · {tier.netMarginPct}%{' '}
                      {isAr ? 'هامش' : 'margin'}
                    </em>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Interactive Bundle Comparison SVG Bar Chart */}
          <div className="fcalc-chart-card" dir="ltr">
            <div className="bi-chart-head">
              <h4 className="sheets-section-title">
                {isAr ? 'مقارنة الإيراد والتكلفة وصافي الربح للطلب' : 'Order Revenue vs Cost vs Net Profit'}
              </h4>
            </div>
            <svg viewBox="0 0 420 190" className="bi-svg-chart">
              <line x1="34" y1="152" x2="398" y2="152" stroke="#D8D2C8" strokeWidth="1" />
              <line x1="34" y1="92" x2="398" y2="92" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="34" y1="32" x2="398" y2="32" stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />

              {bundleTiers.map((tier, idx) => {
                const centerX = 95 + idx * 120;
                const barW = 22;
                const hRev = Math.max(4, (tier.orderRevenueSyp / maxBundleBarVal) * 116);
                const hCost = Math.max(4, (tier.totalCostSyp / maxBundleBarVal) * 116);
                const hProf = Math.max(4, (Math.max(0, tier.netProfitSyp) / maxBundleBarVal) * 116);
                const active = hoveredBundleQty === tier.qty;
                return (
                  <g
                    key={tier.qty}
                    onMouseEnter={() => setHoveredBundleQty(tier.qty)}
                    onMouseLeave={() => setHoveredBundleQty(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={centerX - barW * 1.6}
                      y={152 - hRev}
                      width={barW}
                      height={hRev}
                      rx="2"
                      fill={active ? '#3A2A1E' : '#644323'}
                    />
                    <rect
                      x={centerX - barW * 0.5}
                      y={152 - hCost}
                      width={barW}
                      height={hCost}
                      rx="2"
                      fill={active ? '#B45309' : '#C5A059'}
                    />
                    <rect
                      x={centerX + barW * 0.6}
                      y={152 - hProf}
                      width={barW}
                      height={hProf}
                      rx="2"
                      fill={tier.netProfitSyp < 0 ? '#7A2326' : active ? '#166534' : '#255237'}
                    />
                    <text
                      x={centerX}
                      y="170"
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={active ? '700' : '500'}
                      fill="#5D5852"
                    >
                      {tier.qty === 1
                        ? isAr
                          ? '1 قطعة'
                          : '1 Pc'
                        : tier.qty === 2
                          ? isAr
                            ? `2 (-${tier.discountPct}%)`
                            : `2 (-${tier.discountPct}%)`
                          : isAr
                            ? `3 (-${tier.discountPct}%)`
                            : `3 (-${tier.discountPct}%)`}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="bi-chart-legend">
              <span>
                <i style={{ background: '#644323' }} />
                {isAr ? 'الإيراد' : 'Revenue'}
              </span>
              <span>
                <i style={{ background: '#C5A059' }} />
                {isAr ? 'إجمالي التكلفة' : 'Total Cost'}
              </span>
              <span>
                <i style={{ background: '#255237' }} />
                {isAr ? 'صافي الربح' : 'Net Profit'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          3. BATCH BREAK-EVEN SIMULATOR (Live ERP Data + Sell-Through 70–100%)
          ================================================================ */}
      <section className="sheets-section-card fcalc-section">
        <div className="admin-designers-head">
          <div>
            <h3 className="sheets-section-title">
              {isAr
                ? '3. حاسبة نقطة التعادل للدورة الإنتاجية (Batch Break-Even Simulator)'
                : '3. Batch Break-Even & Sell-Through Simulator'}
            </h3>
            <p className="sheets-section-desc">
              {isAr
                ? `تقرأ تلقائياً عدد القطع المنتجة (${cycleTotalProduced > 0 ? cycleTotalProduced : 120}) والمصاريف الثابتة (${fmtUsd(cycleFixedOverheadUsd)}) من بيانات الإدارة الحالية.`
                : `Automatically linked to active admin batch units (${cycleTotalProduced > 0 ? cycleTotalProduced : 120}) and fixed overhead (${fmtUsd(cycleFixedOverheadUsd)}).`}
            </p>
          </div>

          <div className="erp-currency-toggle" role="group" aria-label={isAr ? 'مصدر سعر القطعة' : 'Unit price basis'}>
            <button
              type="button"
              className={`erp-curr-btn${batchSource === 'plcc' ? ' is-active' : ''}`}
              onClick={() => setBatchSource('plcc')}
            >
              {isAr ? 'تسعير PLCC' : 'PLCC Pricing'}
            </button>
            <button
              type="button"
              disabled={!cycleAverages.hasData}
              className={`erp-curr-btn${batchSource === 'cycle' ? ' is-active' : ''}`}
              onClick={() => setBatchSource('cycle')}
            >
              {isAr ? 'متوسط ERP الفعلي' : 'ERP Actual Avg'}
            </button>
          </div>
        </div>

        <div className="fcalc-be-inputs">
          <label className="fcalc-inline-card-input">
            <span>{isAr ? 'عدد القطع المنتجة في الدورة' : 'Batch Produced Units'}</span>
            <input
              type="number"
              min={1}
              max={10000}
              className="fcalc-num-input tabular-nums"
              value={effectiveBatchUnits}
              onChange={(e) => setBatchUnitsOverride(Math.max(1, Math.round(Number(e.target.value) || 1)))}
            />
          </label>

          <label className="fcalc-inline-card-input">
            <span>
              {isAr ? `المصاريف الثابتة للدورة (${inputSuffix})` : `Fixed Batch Overhead (${inputSuffix})`}
            </span>
            <input
              type="number"
              min={0}
              step={inputMode === 'SYP_NEW' ? '500' : '10'}
              className="fcalc-num-input tabular-nums"
              value={displayInputVal(effectiveFixedOverheadSyp)}
              onChange={(e) => setBatchFixedOverrideSyp(parseInputToNewSyp(Number(e.target.value)))}
            />
          </label>

          <div className="fcalc-sellthrough-control">
            <div className="fcalc-slider-head">
              <label htmlFor="fcalc-st-range">
                {isAr ? 'محاكاة نسبة تصريف المخزون (Sell-Through)' : 'Simulated Sell-Through (%)'}
              </label>
              <strong className="tabular-nums">{sellThroughPct}% ({breakEven.simulatedSoldUnits} {isAr ? 'قطعة' : 'pcs'})</strong>
            </div>
            <input
              id="fcalc-st-range"
              type="range"
              className="fcalc-range"
              min={10}
              max={100}
              step={1}
              value={sellThroughPct}
              onChange={(e) => setSellThroughPct(Number(e.target.value))}
            />
            <div className="fcalc-preset-row">
              {[70, 80, 90, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className={`fcalc-preset-btn tabular-nums${sellThroughPct === pct ? ' is-active' : ''}`}
                  onClick={() => setSellThroughPct(pct)}
                >
                  {pct}%
                </button>
              ))}
              {(batchUnitsOverride !== null || batchFixedOverrideSyp !== null) && (
                <button
                  type="button"
                  className="fcalc-preset-btn is-reset"
                  onClick={() => {
                    setBatchUnitsOverride(null);
                    setBatchFixedOverrideSyp(null);
                  }}
                >
                  {isAr ? 'استعادة بيانات الإدارة' : 'Sync Admin Data'}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="fcalc-be-kpis">
          <div className="fcalc-kpi-card is-featured">
            <span className="fcalc-kpi-label">{isAr ? 'نقطة التعادل (عدد القطع)' : 'Break-Even Point'}</span>
            <strong className="fcalc-kpi-primary tabular-nums">
              {breakEven.isProfitableUnit
                ? `${breakEven.breakEvenUnits.toLocaleString('en-US')} ${isAr ? 'قطعة' : 'pcs'}`
                : isAr
                  ? 'غير قابل للتحقق'
                  : 'N/A'}
            </strong>
            <span className="fcalc-kpi-secondary tabular-nums">
              {breakEven.isProfitableUnit
                ? isAr
                  ? `${breakEven.breakEvenSellThroughPct}% من الدورة · ${fmtUsd(toUsd(breakEven.breakEvenRevenueSyp))}`
                  : `${breakEven.breakEvenSellThroughPct}% of batch · ${fmtUsd(toUsd(breakEven.breakEvenRevenueSyp))}`
                : isAr
                  ? 'التكلفة المتغيرة ≥ سعر البيع'
                  : 'Unit cost ≥ price'}
            </span>
          </div>

          <div className="fcalc-kpi-card">
            <span className="fcalc-kpi-label">
              {isAr ? `الربح عند تصريف ${sellThroughPct}%` : `Profit @ ${sellThroughPct}% Sell-Through`}
            </span>
            <strong
              className={`fcalc-kpi-primary tabular-nums${
                breakEven.simulatedNetProfitSyp >= 0 ? ' is-profit' : ' is-loss'
              }`}
            >
              {fmtNewSyp(breakEven.simulatedNetProfitSyp, isAr)}
            </strong>
            <span className="fcalc-kpi-secondary tabular-nums">
              {fmtUsd(toUsd(breakEven.simulatedNetProfitSyp))} ·{' '}
              {breakEven.simulatedNetProfitSyp >= 0
                ? isAr
                  ? 'فوق نقطة التعادل'
                  : 'Above Break-Even'
                : isAr
                  ? 'تحت نقطة التعادل'
                  : 'Below Break-Even'}
            </span>
          </div>

          <div className="fcalc-kpi-card">
            <span className="fcalc-kpi-label">
              {isAr ? 'صافي ربح الدورة الكاملة (100%)' : 'Full Batch Net Profit (100%)'}
            </span>
            <strong
              className={`fcalc-kpi-primary tabular-nums${
                breakEven.fullNetProfitSyp >= 0 ? ' is-profit' : ' is-loss'
              }`}
            >
              {fmtNewSyp(breakEven.fullNetProfitSyp, isAr)}
            </strong>
            <span className="fcalc-kpi-secondary tabular-nums">
              {fmtUsd(toUsd(breakEven.fullNetProfitSyp))} ·{' '}
              {isAr ? `إيراد ${fmtNewSyp(breakEven.fullRevenueSyp, isAr)}` : `Rev ${fmtNewSyp(breakEven.fullRevenueSyp, isAr)}`}
            </span>
          </div>
        </div>

        {/* Interactive Break-Even SVG Trajectory Chart */}
        <div className="fcalc-chart-card fcalc-be-chart-card" dir="ltr">
          <div className="bi-chart-head">
            <h4 className="sheets-section-title">
              {isAr ? 'منحنى نقطة التعادل (الإيرادات مقابل التكاليف الثابتة والمتغيرة)' : 'Break-Even Curve: Revenue vs Total & Fixed Costs'}
            </h4>
            <span className="bi-chart-caption tabular-nums">
              {hoveredBeRatio !== null
                ? (() => {
                    const u = Math.round(effectiveBatchUnits * hoveredBeRatio);
                    const rev = u * breakEven.avgRetailSyp;
                    const cost = effectiveFixedOverheadSyp + u * breakEven.avgVarCostSyp;
                    return `${Math.round(hoveredBeRatio * 100)}% (${u} ${isAr ? 'قطعة' : 'pcs'}) · ${isAr ? 'إيراد' : 'Rev'} ${fmtNewSyp(rev, isAr)} · ${isAr ? 'ربح' : 'Net'} ${fmtNewSyp(rev - cost, isAr)}`;
                  })()
                : isAr
                  ? `مساهمة القطعة الواحدة: ${fmtNewSyp(breakEven.unitContributionSyp, isAr)} (${fmtUsd(toUsd(breakEven.unitContributionSyp))})`
                  : `Unit Contribution Margin: ${fmtNewSyp(breakEven.unitContributionSyp, isAr)} (${fmtUsd(toUsd(breakEven.unitContributionSyp))})`}
            </span>
          </div>

          <svg viewBox="0 0 620 198" className="bi-svg-line-chart">
            <line x1={breakEven.leftPad} y1={breakEven.bottomY} x2={breakEven.leftPad + breakEven.chartW} y2={breakEven.bottomY} stroke="#D8D2C8" strokeWidth="1" />
            <line x1={breakEven.leftPad} y1={breakEven.yForVal(breakEven.curveMaxY * 0.5)} x2={breakEven.leftPad + breakEven.chartW} y2={breakEven.yForVal(breakEven.curveMaxY * 0.5)} stroke="#EFECE6" strokeDasharray="3 3" strokeWidth="1" />

            {/* Fixed Overhead Horizontal Line */}
            <line
              x1={breakEven.leftPad}
              y1={breakEven.yForVal(effectiveFixedOverheadSyp)}
              x2={breakEven.leftPad + breakEven.chartW}
              y2={breakEven.yForVal(effectiveFixedOverheadSyp)}
              stroke="#C5A059"
              strokeWidth="2"
              strokeDasharray="5 4"
            />

            {/* Total Cost Line */}
            <line
              x1={breakEven.xForRatio(0)}
              y1={breakEven.yForVal(effectiveFixedOverheadSyp)}
              x2={breakEven.xForRatio(1)}
              y2={breakEven.yForVal(breakEven.fullTotalCostSyp)}
              stroke="#7A2326"
              strokeWidth="2.4"
            />

            {/* Revenue Line */}
            <line
              x1={breakEven.xForRatio(0)}
              y1={breakEven.yForVal(0)}
              x2={breakEven.xForRatio(1)}
              y2={breakEven.yForVal(breakEven.fullRevenueSyp)}
              stroke="#255237"
              strokeWidth="2.6"
            />

            {/* Active Simulated Sell-Through Vertical Line */}
            <line
              x1={breakEven.xForRatio(breakEven.simRatio)}
              y1={24}
              x2={breakEven.xForRatio(breakEven.simRatio)}
              y2={breakEven.bottomY}
              stroke="#8C6239"
              strokeWidth="1.6"
              strokeDasharray="3 3"
            />

            {/* Simulated Point on Revenue Line */}
            <circle
              cx={breakEven.xForRatio(breakEven.simRatio)}
              cy={breakEven.yForVal(breakEven.simulatedRevenueSyp)}
              r="5"
              fill="#255237"
              stroke="#FAF6F0"
              strokeWidth="1.8"
            />

            {/* Break-Even Intersection Dot */}
            {breakEven.beRatioOnChart !== null &&
              breakEven.beRatioOnChart >= 0 &&
              breakEven.beRatioOnChart <= 1 && (
                <g>
                  <circle
                    cx={breakEven.xForRatio(breakEven.beRatioOnChart)}
                    cy={breakEven.yForVal(breakEven.breakEvenUnits * breakEven.avgRetailSyp)}
                    r="6.5"
                    fill="#C5A059"
                    stroke="#3A2A1E"
                    strokeWidth="2"
                  />
                  <text
                    x={breakEven.xForRatio(breakEven.beRatioOnChart)}
                    y={Math.max(18, breakEven.yForVal(breakEven.breakEvenUnits * breakEven.avgRetailSyp) - 12)}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#3A2A1E"
                  >
                    BE: {breakEven.breakEvenUnits}
                  </text>
                </g>
              )}

            {/* Hover hit zones along x-axis */}
            {[0, 0.25, 0.5, 0.7, 0.8, 0.9, 1].map((r) => (
              <g
                key={r}
                onMouseEnter={() => setHoveredBeRatio(r)}
                onMouseLeave={() => setHoveredBeRatio(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={breakEven.xForRatio(r) - 24}
                  y={20}
                  width={48}
                  height={160}
                  fill="transparent"
                />
                <text
                  x={breakEven.xForRatio(r)}
                  y="186"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight={Math.round(r * 100) === sellThroughPct ? '700' : '400'}
                  fill={Math.round(r * 100) === sellThroughPct ? '#8C6239' : '#6C6660'}
                >
                  {Math.round(r * 100)}%
                </text>
              </g>
            ))}
          </svg>

          <div className="bi-chart-legend">
            <span>
              <i style={{ background: '#255237' }} />
              {isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}
            </span>
            <span>
              <i style={{ background: '#7A2326' }} />
              {isAr ? 'إجمالي التكاليف (ثابتة + متغيرة)' : 'Total Cost (Fixed + Var)'}
            </span>
            <span>
              <i style={{ background: '#C5A059' }} />
              {isAr ? 'المصاريف الثابتة / نقطة التعادل' : 'Fixed Overhead / BE Point'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
