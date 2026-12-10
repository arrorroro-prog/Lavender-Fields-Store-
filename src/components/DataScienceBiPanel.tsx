import { useEffect, useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import {
  buildTidyDataRows,
  ErpConnectorConfig,
  ErpMonthCycle,
  formatCurrencyAmount,
  sanitizeOverheadBreakdown,
  tidyRowsToCsv,
  triggerFileDownload,
} from '../data/erpSystem';
import { isValidGoogleSheetsInput } from '../data/sheetsCatalog';

interface DataScienceBiPanelProps {
  lang: Language;
  cycles: ErpMonthCycle[];
  connectorConfig: ErpConnectorConfig;
  isBusy: boolean;
  isSyncingSheet?: boolean;
  lastSheetSyncAt?: string;
  livePricesCount?: number;
  onSaveConnectorConfig: (next: ErpConnectorConfig) => Promise<void>;
  onSyncNow?: (overrideUrl?: string) => Promise<void>;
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState<boolean>(false);

  useEffect(() => {
    if (connectorConfig.liveSheetUrl) {
      setLiveSheetUrl(connectorConfig.liveSheetUrl);
    }
  }, [connectorConfig.liveSheetUrl]);

  const tidyRows = useMemo(() => buildTidyDataRows(cycles), [cycles]);

  const liveMetrics = useMemo(() => {
    const activeCycle =
      cycles.find((c) => c.isActiveCycle) ??
      cycles.find((c) => c.monthIndex === 11) ??
      cycles[0];
    const monthlySalesUsd =
      activeCycle?.linesSummary.reduce((s, l) => s + l.realizedSalesUsd, 0) ?? 0;
    const cleanedOverhead = sanitizeOverheadBreakdown(activeCycle?.overheadBreakdown);
    const fixedOverheadUsd =
      cleanedOverhead.length > 0
        ? Math.round(cleanedOverhead.reduce((s, o) => s + o.amountUsd, 0) * 100) / 100
        : (activeCycle?.fixedOverheadTotalUsd ?? 1466.36);
    const employeeCount =
      activeCycle?.employeeCount ?? connectorConfig.syncedEmployeeCount ?? 5;
    const syncStamp = lastSheetSyncAt || connectorConfig.lastSyncedAt || activeCycle?.lastSyncedAt;
    return {
      monthlySalesUsd,
      fixedOverheadUsd,
      employeeCount,
      syncStamp,
      exchangeRate: activeCycle?.exchangeRateSyp ?? 15833,
      monthKey: activeCycle?.monthKey ?? '2026-11',
    };
  }, [cycles, connectorConfig, lastSheetSyncAt]);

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
      await onSyncNow(candidate || undefined);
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
                ? 'مزامنة حية مع أوراق Google Sheets (واجهة المتجر · حساب المبيعات · المصاريف) وحزم Tidy Data لـ Colab و Tableau.'
                : 'Live sync with Google Sheets tabs (Storefront, Sales, Expenses) plus cloud connectors for Looker Studio, Colab ML & Tableau.'}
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
