import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { auth } from './client';
import { CapsulePiece } from '../data/capsule';
import {
  capsulePiecesToSheetRows,
  extractPricingMetaByCode,
  extractSpreadsheetId,
  extractStorefrontPricesByCode,
  fetchGoogleSheetsCatalog,
  fetchPublicSheetTabRows,
  mapTableRowsToCapsulePieces,
  StorefrontLivePriceEntry,
} from '../data/sheetsCatalog';
import {
  applyOverheadToSingleCycle,
  cycleHasSavedData,
  ErpMonthCycle,
  OverheadCategory,
  parseExpensesTabRows,
  parseSalesTabRowsToSingleCycle,
  syncStorefrontPricesToSingleCycle,
} from '../data/erpSystem';

export const LIVE_PRICES_STORAGE_KEY = 'lf_live_prices_by_code_v1';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
];

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// In-memory access token cache ONLY (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google Sign-In');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  sheetTitles: string[];
}

export async function listUserSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent(
    'files(id,name,modifiedTime,webViewLink)'
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=25`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Google Drive request failed (${res.status})`);
  }

  const data = (await res.json()) as { files?: DriveSpreadsheetFile[] };
  return data.files ?? [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const fields = encodeURIComponent(
    'spreadsheetId,properties.title,sheets.properties.title'
  );
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=${fields}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Google Sheets metadata request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const sheetTitles = (data.sheets ?? [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  return {
    spreadsheetId: data.spreadsheetId || spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheetTitles,
  };
}

export async function readSheetTabValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  range = 'A1:Z500'
): Promise<string[][]> {
  const escapedTitle = `'${sheetTitle.replace(/'/g, "''")}'!${range}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(escapedTitle)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`Google Sheets read failed (${res.status})`);
  }

  const data = (await res.json()) as { values?: string[][] };
  return data.values ?? [];
}

export async function readCatalogFromGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<CapsulePiece[] | null> {
  const rows = await readSheetTabValues(accessToken, spreadsheetId, sheetTitle);

  let pricingOverrides;
  const companionTab =
    sheetTitle === 'جرد المخزون والمقاسات'
      ? "'كانون الثاني'"
      : sheetTitle === 'تكاليف وأرباح القماش'
        ? "'جرد المخزون والمبيعات الفعلية للقطع السبع'"
        : null;

  if (companionTab) {
    try {
      const pricingTab = encodeURIComponent(companionTab);
      const pricingRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
          spreadsheetId
        )}/values/${pricingTab}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (pricingRes.ok) {
        const pricingData = (await pricingRes.json()) as {
          values?: string[][];
        };
        if (pricingData.values) {
          pricingOverrides = extractPricingMetaByCode(pricingData.values);
        }
      }
    } catch {
      // Optional companion tab merge; continue with main tab
    }
  }

  const parsed = mapTableRowsToCapsulePieces(rows, pricingOverrides);
  return parsed.length > 0 ? parsed : null;
}

export async function writeCatalogToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  pieces: CapsulePiece[]
): Promise<void> {
  const escapedTitle = `'${sheetTitle.replace(/'/g, "''")}'`;

  const clearRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(escapedTitle)}:clear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  if (!clearRes.ok) {
    throw new Error(`Failed to clear sheet range (${clearRes.status})`);
  }

  const rows = capsulePiecesToSheetRows(pieces);
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${escapedTitle}!A1`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `${escapedTitle}!A1`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!updateRes.ok) {
    throw new Error(`Failed to update spreadsheet (${updateRes.status})`);
  }
}

export async function createCatalogSpreadsheet(
  accessToken: string,
  title: string,
  pieces: CapsulePiece[]
): Promise<{ spreadsheetId: string; title: string; sheetTitle: string; spreadsheetUrl?: string }> {
  const defaultTabName = 'Catalog';

  const createRes = await fetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: { title },
        sheets: [{ properties: { title: defaultTabName } }],
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(`Failed to create spreadsheet (${createRes.status})`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const actualTab = created.sheets?.[0]?.properties?.title ?? defaultTabName;
  await writeCatalogToGoogleSheet(
    accessToken,
    created.spreadsheetId,
    actualTab,
    pieces
  );

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title ?? title,
    sheetTitle: actualTab,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}

export interface FullWorkbookSyncResult {
  sourceMode: 'oauth-api' | 'public-csv';
  spreadsheetId: string;
  spreadsheetTitle?: string;
  matchedTabs: {
    storefront?: string;
    sales?: string;
    expenses?: string;
    pricing?: string;
  };
  storefrontPieces: CapsulePiece[];
  livePricesByCode: Record<string, StorefrontLivePriceEntry>;
  targetMonthKey: string;
  updatedCycle: ErpMonthCycle;
  cycleMutated: boolean;
  updatedMonthsCount: number;
  updatedModelsCount: number;
  overheadResult: {
    overheadBreakdown: OverheadCategory[];
    totalMonthlyUsd: number;
    employeeCount: number;
  } | null;
  syncedAt: string;
}

export function findMatchingTabTitle(
  sheetTitles: string[],
  candidates: string[]
): string | undefined {
  const normalize = (s: string) => s.trim().toLowerCase();
  const normalizedMap = sheetTitles.map((raw) => ({
    raw,
    norm: normalize(raw),
  }));

  for (const cand of candidates) {
    const cNorm = normalize(cand);
    const exact = normalizedMap.find((t) => t.norm === cNorm);
    if (exact) return exact.raw;
  }

  for (const cand of candidates) {
    const cNorm = normalize(cand);
    const partial = normalizedMap.find((t) => t.norm.includes(cNorm));
    if (partial) return partial.raw;
  }

  return undefined;
}

export async function syncFullWorkbookWithToken(
  accessToken: string,
  spreadsheetId: string,
  targetCycle: ErpMonthCycle,
  options?: { isManualSync?: boolean }
): Promise<FullWorkbookSyncResult> {
  const isManualSync = options?.isManualSync ?? true;
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const storefrontTab =
    findMatchingTabTitle(meta.sheetTitles, [
      'واجهة المتجر',
      'المتجر',
      'storefront',
      'catalog',
      'المخزن وحاسبة التسعير',
    ]) ?? meta.sheetTitles[0];

  const salesTab = findMatchingTabTitle(meta.sheetTitles, [
    'حساب المبيعات',
    'المبيعات',
    'sales',
    'تشرين الثاني',
    'كانون الثاني',
  ]);

  const expensesTab = findMatchingTabTitle(meta.sheetTitles, [
    'المصاريف',
    'مصاريف',
    'overhead',
    'expenses',
  ]);

  const pricingTab = findMatchingTabTitle(meta.sheetTitles, [
    'التكاليف والتسعيرة',
    'التكاليف والتسعير',
    'التكاليف',
    'التسعيرة',
    'costs',
    'pricing',
  ]);

  const [storefrontRows, salesRows, expensesRows, pricingRows] = await Promise.all([
    storefrontTab
      ? readSheetTabValues(accessToken, spreadsheetId, storefrontTab).catch(() => [])
      : Promise.resolve([]),
    salesTab
      ? readSheetTabValues(accessToken, spreadsheetId, salesTab).catch(() => [])
      : Promise.resolve([]),
    expensesTab
      ? readSheetTabValues(accessToken, spreadsheetId, expensesTab).catch(() => [])
      : Promise.resolve([]),
    pricingTab
      ? readSheetTabValues(accessToken, spreadsheetId, pricingTab).catch(() => [])
      : Promise.resolve([]),
  ]);

  const pricingOverrides =
    pricingRows.length > 1 ? extractPricingMetaByCode(pricingRows) : undefined;
  const pricingTabLiveMap =
    pricingRows.length > 1 ? extractStorefrontPricesByCode(pricingRows) : {};

  const storefrontPieces =
    storefrontRows.length > 1
      ? mapTableRowsToCapsulePieces(storefrontRows, pricingOverrides)
      : [];
  const livePricesByCode: Record<string, StorefrontLivePriceEntry> = {
    ...pricingTabLiveMap,
    ...(storefrontRows.length > 1 ? extractStorefrontPricesByCode(storefrontRows) : {}),
  };

  let workingCycle = targetCycle;
  let updatedMonthsCount = 0;
  let updatedModelsCount = 0;
  let cycleMutated = false;

  if (salesRows.length > 1) {
    const salesParsed = parseSalesTabRowsToSingleCycle(salesRows, workingCycle);
    workingCycle = salesParsed.cycle;
    if (salesParsed.updated) {
      updatedMonthsCount = 1;
      updatedModelsCount = salesParsed.updatedModelsCount;
      cycleMutated = true;
    }
  }

  if (Object.keys(livePricesByCode).length > 0 && workingCycle.modelsInventory.length > 0) {
    const syncedPricesCycle = syncStorefrontPricesToSingleCycle(workingCycle, livePricesByCode);
    if (syncedPricesCycle !== workingCycle) {
      workingCycle = syncedPricesCycle;
      cycleMutated = true;
    }
  }

  const activeRate = workingCycle.exchangeRateSyp || 15833;
  const overheadResult =
    expensesRows.length > 1 ? parseExpensesTabRows(expensesRows, activeRate) : null;

  const syncedAt = new Date().toISOString();
  const shouldApplyOverhead =
    overheadResult !== null &&
    (isManualSync || cycleMutated || cycleHasSavedData(workingCycle));
  if (overheadResult && shouldApplyOverhead) {
    workingCycle = applyOverheadToSingleCycle(workingCycle, overheadResult, syncedAt);
    cycleMutated = true;
  }

  return {
    sourceMode: 'oauth-api',
    spreadsheetId,
    spreadsheetTitle: meta.title,
    matchedTabs: {
      storefront: storefrontTab,
      sales: salesTab,
      expenses: expensesTab,
      pricing: pricingTab,
    },
    storefrontPieces,
    livePricesByCode,
    targetMonthKey: workingCycle.monthKey,
    updatedCycle: workingCycle,
    cycleMutated,
    updatedMonthsCount,
    updatedModelsCount,
    overheadResult,
    syncedAt,
  };
}

export async function syncFullWorkbookPublic(
  sheetUrlOrId: string,
  targetCycle: ErpMonthCycle,
  signal?: AbortSignal,
  options?: { isManualSync?: boolean }
): Promise<FullWorkbookSyncResult | null> {
  const isManualSync = options?.isManualSync ?? false;
  const spreadsheetId = extractSpreadsheetId(sheetUrlOrId);
  if (!spreadsheetId) return null;

  const [storefrontRows, salesRows, expensesRows, pricingRows, fallbackPieces] = await Promise.all([
    fetchPublicSheetTabRows(spreadsheetId, 'واجهة المتجر', signal).catch(() => []),
    fetchPublicSheetTabRows(spreadsheetId, 'حساب المبيعات', signal).catch(() => []),
    fetchPublicSheetTabRows(spreadsheetId, 'المصاريف', signal).catch(() => []),
    fetchPublicSheetTabRows(spreadsheetId, 'التكاليف والتسعيرة', signal).catch(() => []),
    fetchGoogleSheetsCatalog(signal, sheetUrlOrId).catch(() => null),
  ]);

  const pricingOverrides =
    pricingRows.length > 1 ? extractPricingMetaByCode(pricingRows) : undefined;
  const pricingTabLiveMap =
    pricingRows.length > 1 ? extractStorefrontPricesByCode(pricingRows) : {};

  const storefrontPiecesFromTab =
    storefrontRows.length > 1
      ? mapTableRowsToCapsulePieces(storefrontRows, pricingOverrides)
      : [];
  const storefrontPieces =
    storefrontPiecesFromTab.length > 0
      ? storefrontPiecesFromTab
      : (fallbackPieces ?? []);

  const livePricesByCode: Record<string, StorefrontLivePriceEntry> = {
    ...pricingTabLiveMap,
    ...(storefrontRows.length > 1 ? extractStorefrontPricesByCode(storefrontRows) : {}),
  };

  if (Object.keys(livePricesByCode).length === 0 && storefrontPieces.length > 0) {
    for (const p of storefrontPieces) {
      if (p.code && p.price > 0) {
        livePricesByCode[p.code.trim().toUpperCase()] = {
          code: p.code.trim().toUpperCase(),
          price: p.price,
          nameAr: p.arabicName,
          nameEn: p.name,
        };
      }
    }
  }

  let workingCycle = targetCycle;
  let updatedMonthsCount = 0;
  let updatedModelsCount = 0;
  let cycleMutated = false;

  if (salesRows.length > 1) {
    const salesParsed = parseSalesTabRowsToSingleCycle(salesRows, workingCycle);
    workingCycle = salesParsed.cycle;
    if (salesParsed.updated) {
      updatedMonthsCount = 1;
      updatedModelsCount = salesParsed.updatedModelsCount;
      cycleMutated = true;
    }
  }

  if (Object.keys(livePricesByCode).length > 0 && workingCycle.modelsInventory.length > 0) {
    const syncedPricesCycle = syncStorefrontPricesToSingleCycle(workingCycle, livePricesByCode);
    if (syncedPricesCycle !== workingCycle) {
      workingCycle = syncedPricesCycle;
      cycleMutated = true;
    }
  }

  const activeRate = workingCycle.exchangeRateSyp || 15833;
  const overheadResult =
    expensesRows.length > 1 ? parseExpensesTabRows(expensesRows, activeRate) : null;

  const syncedAt = new Date().toISOString();
  const shouldApplyOverhead =
    overheadResult !== null &&
    (isManualSync || cycleMutated || cycleHasSavedData(workingCycle));
  if (overheadResult && shouldApplyOverhead) {
    workingCycle = applyOverheadToSingleCycle(workingCycle, overheadResult, syncedAt);
    cycleMutated = true;
  }

  if (
    storefrontPieces.length === 0 &&
    Object.keys(livePricesByCode).length === 0 &&
    !cycleMutated &&
    !overheadResult
  ) {
    return null;
  }

  return {
    sourceMode: 'public-csv',
    spreadsheetId,
    matchedTabs: {
      storefront: storefrontRows.length > 1 ? 'واجهة المتجر' : undefined,
      sales: salesRows.length > 1 ? 'حساب المبيعات' : undefined,
      expenses: expensesRows.length > 1 ? 'المصاريف' : undefined,
      pricing: pricingRows.length > 1 ? 'التكاليف والتسعيرة' : undefined,
    },
    storefrontPieces,
    livePricesByCode,
    targetMonthKey: workingCycle.monthKey,
    updatedCycle: workingCycle,
    cycleMutated,
    updatedMonthsCount,
    updatedModelsCount,
    overheadResult,
    syncedAt,
  };
}

