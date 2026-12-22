import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CapsulePiece, Language } from '../data/capsule';
import {
  ACTIVE_SHEET_URL_STORAGE_KEY,
  fetchGoogleSheetsCatalog,
  isValidGoogleSheetsInput,
} from '../data/sheetsCatalog';
import { ADMIN_EMAIL, subscribeFirebaseAuth } from '../firebase/client';
import {
  deleteDesignerFromFirestore,
  isStoreAdmin,
  loadFirestoreCatalog,
  publishCatalogToFirestore,
  saveSingleProductionCycleToFirestore,
  upsertDesignerInFirestore,
} from '../firebase/firestoreStore';
import {
  DesignerProfile,
  normalizeSkuCode,
} from '../data/designersAtelier';
import {
  hasArabicCharacters,
  standardizeLegacyOrCustomSku,
} from '../data/skuArchitecture';
import {
  createEmptyZeroErpCycle,
  ErpConnectorConfig,
  ErpModelStockItem,
  ErpMonthCycle,
} from '../data/erpSystem';
import { WorkshopErpBiPanel } from './WorkshopErpBiPanel';
import { DataScienceBiPanel } from './DataScienceBiPanel';
import { FinancialCalculatorsPanel } from './FinancialCalculatorsPanel';
import {
  createCatalogSpreadsheet,
  DriveSpreadsheetFile,
  getAccessToken,
  getSpreadsheetMetadata,
  googleSignIn,
  initAuth,
  listUserSpreadsheets,
  logout,
  readCatalogFromGoogleSheet,
  writeCatalogToGoogleSheet,
} from '../firebase/googleWorkspace';

import {
  CUSTOMER_ORDER_STATUS_META,
  CustomerOrderRecord,
  CustomerOrderStatus,
  GovernorateShippingRate,
} from '../data/communitySupplyChain';

export type AdminModalTab =
  | 'orders'
  | 'erp-bi'
  | 'data-science'
  | 'calculators'
  | 'designers'
  | 'sheets'
  | 'settings';

interface GoogleSheetsCatalogModalProps {
  open: boolean;
  initialTab?: AdminModalTab;
  lang: Language;
  currentPieces: CapsulePiece[];
  designers: DesignerProfile[];
  erpCycles: ErpMonthCycle[];
  activeErpMonthKey?: string;
  connectorConfig: ErpConnectorConfig;
  storeContactPhone?: string;
  customerOrders?: CustomerOrderRecord[];
  shippingRates?: GovernorateShippingRate[];
  livePricesCount?: number;
  lastSheetSyncAt?: string;
  isSyncingSheet?: boolean;
  quickAdminActive?: boolean;
  onClose: () => void;
  onApplyCatalog: (pieces: CapsulePiece[]) => void;
  onResetCatalog: () => void;
  onSaveDesigner: (designer: DesignerProfile) => void;
  onDeleteDesigner: (designerId: string) => void;
  onResetDesigners: () => void;
  onSelectErpMonthKey?: (monthKey: string) => void;
  onUpdateErpCycle: (updated: ErpMonthCycle) => void;
  onResetErpCycles: () => void;
  onSaveConnectorConfig: (next: ErpConnectorConfig) => Promise<void>;
  onSaveStoreContactPhone?: (
    nextPhone: string
  ) => Promise<{ ok: boolean; syncedToFirestore: boolean }>;
  onUpdateCustomerOrderStatus?: (
    orderId: string,
    status: CustomerOrderStatus
  ) => Promise<void>;
  onDeductOrderInventory?: (
    order: CustomerOrderRecord,
    targetMonthKey: string
  ) => Promise<{ ok: boolean; matchedSkus: number; syncedToFirestore: boolean }>;
  onRecordOrderReturn?: (
    order: CustomerOrderRecord,
    returnType: 'returned' | 'exchanged',
    targetMonthKey: string
  ) => Promise<{ ok: boolean; matchedSkus: number; syncedToFirestore: boolean }>;
  onSaveShippingRate?: (
    rate: GovernorateShippingRate
  ) => Promise<{ ok: boolean; syncedToFirestore: boolean }>;
  onSaveAllShippingRates?: (
    rates: GovernorateShippingRate[]
  ) => Promise<{ ok: boolean; syncedToFirestore: boolean }>;
  onSeedShippingRatesToFirestore?: () => Promise<{
    ok: boolean;
    syncedToFirestore: boolean;
  }>;
  onSyncNow?: (
    overrideUrl?: string,
    targetMonthKey?: string
  ) => Promise<{ ok: boolean; messageAr: string; messageEn: string }>;
  onOpenAddModel?: () => void;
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

type PendingMutation =
  | {
      type: 'write-existing';
      spreadsheetId: string;
      spreadsheetName: string;
      sheetTitle: string;
      rowCount: number;
    }
  | {
      type: 'create-new';
      title: string;
      rowCount: number;
    };

export function GoogleSheetsCatalogModal({
  open,
  initialTab = 'erp-bi',
  lang,
  currentPieces,
  designers,
  erpCycles,
  activeErpMonthKey = '2026-12',
  connectorConfig,
  storeContactPhone = '',
  customerOrders = [],
  shippingRates = [],
  livePricesCount = 0,
  lastSheetSyncAt,
  isSyncingSheet = false,
  quickAdminActive = false,
  onClose,
  onApplyCatalog,
  onResetCatalog,
  onSaveDesigner,
  onDeleteDesigner,
  onResetDesigners,
  onSelectErpMonthKey,
  onUpdateErpCycle,
  onResetErpCycles,
  onSaveConnectorConfig,
  onSaveStoreContactPhone,
  onUpdateCustomerOrderStatus,
  onDeductOrderInventory,
  onRecordOrderReturn,
  onSaveShippingRate,
  onSaveAllShippingRates,
  onSeedShippingRatesToFirestore,
  onSyncNow,
  onOpenAddModel,
  onMigrateAllProductsToCloud,
  isMigratingCatalogToCloud = false,
  onCleanupDuplicateSkus,
  isCleaningDuplicates = false,
  onCreateStorefrontProductFromSku,
  onMarkExplicitZeroStockSku,
}: GoogleSheetsCatalogModalProps) {
  const isAr = lang === 'ar';
  const [localActiveMonthKey, setLocalActiveMonthKey] = useState<string>(activeErpMonthKey);
  useEffect(() => {
    setLocalActiveMonthKey(activeErpMonthKey);
  }, [activeErpMonthKey]);

  const effectiveActiveMonthKey = onSelectErpMonthKey ? activeErpMonthKey : localActiveMonthKey;
  const handleMonthKeyChange = (monthKey: string) => {
    setLocalActiveMonthKey(monthKey);
    onSelectErpMonthKey?.(monthKey);
  };

  const [activeTab, setActiveTab] = useState<AdminModalTab>(initialTab);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheetFile[]>([]);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] =
    useState<string>('');
  const [sheetTitles, setSheetTitles] = useState<string[]>([]);
  const [selectedSheetTitle, setSelectedSheetTitle] = useState<string>('');
  const [publicCsvUrl, setPublicCsvUrl] = useState<string>(() => {
    if (connectorConfig.liveSheetUrl && isValidGoogleSheetsInput(connectorConfig.liveSheetUrl)) {
      return connectorConfig.liveSheetUrl;
    }
    try {
      const saved = window.localStorage.getItem(ACTIVE_SHEET_URL_STORAGE_KEY)?.trim();
      if (
        saved &&
        isValidGoogleSheetsInput(saved) &&
        !saved.includes('1cz6Tic4xbFcUErMZPcqcGOQCRl-tGXtmQJ9Y7Te7oFk')
      ) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return '';
  });

  useEffect(() => {
    if (connectorConfig.liveSheetUrl && isValidGoogleSheetsInput(connectorConfig.liveSheetUrl)) {
      setPublicCsvUrl(connectorConfig.liveSheetUrl);
    }
  }, [connectorConfig.liveSheetUrl]);

  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);
  const [pendingMutation, setPendingMutation] =
    useState<PendingMutation | null>(null);

  // Manage Designers tab form state
  const [editingDesignerId, setEditingDesignerId] = useState<string | null>(null);
  const [designerNameEn, setDesignerNameEn] = useState<string>('');
  const [designerNameAr, setDesignerNameAr] = useState<string>('');
  const [designerMonogram, setDesignerMonogram] = useState<string>('');
  const [designerSpecialtyEn, setDesignerSpecialtyEn] = useState<string>('');
  const [designerSpecialtyAr, setDesignerSpecialtyAr] = useState<string>('');
  const [designerBioEn, setDesignerBioEn] = useState<string>('');
  const [designerBioAr, setDesignerBioAr] = useState<string>('');
  const [designerImage, setDesignerImage] = useState<string>('');
  const [designerCodesInput, setDesignerCodesInput] = useState<string>('');

  // Store Settings / Contact Number & Orders / Shipping drafts
  const [contactPhoneDraft, setContactPhoneDraft] = useState<string>(storeContactPhone);
  const [savingPhone, setSavingPhone] = useState<boolean>(false);
  const [orderActionId, setOrderActionId] = useState<string | null>(null);
  const [shippingFeeDrafts, setShippingFeeDrafts] = useState<Record<string, string>>({});
  const [syncingShippingRates, setSyncingShippingRates] = useState<boolean>(false);
  const [showShippingRatesEditor, setShowShippingRatesEditor] = useState<boolean>(false);

  useEffect(() => {
    setContactPhoneDraft(storeContactPhone);
  }, [storeContactPhone]);

  useEffect(() => {
    if (shippingRates.length > 0) {
      const next: Record<string, string> = {};
      shippingRates.forEach((r) => {
        next[r.id] = String(r.feeUsd);
      });
      setShippingFeeDrafts(next);
    }
  }, [shippingRates]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setContactPhoneDraft(storeContactPhone);
      setNotice(null);
    }
  }, [open, initialTab, storeContactPhone]);

  useEffect(() => {
    const unsubFb = subscribeFirebaseAuth(({ user: fbUser }) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        isStoreAdmin(fbUser)
          .then(setIsAdminUser)
          .catch(() => setIsAdminUser(false));
      } else {
        setIsAdminUser(false);
      }
    });
    return () => unsubFb();
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const loadDriveSheets = async (token: string) => {
    setIsBusy(true);
    setNotice(null);
    try {
      const files = await listUserSpreadsheets(token);
      setSpreadsheets(files);
      if (files.length > 0) {
        const firstId = files[0].id;
        setSelectedSpreadsheetId(firstId);
        const meta = await getSpreadsheetMetadata(token, firstId);
        setSheetTitles(meta.sheetTitles);
        setSelectedSheetTitle(meta.sheetTitles[0] ?? '');
      } else {
        setSelectedSpreadsheetId('');
        setSheetTitles([]);
        setSelectedSheetTitle('');
      }
    } catch (err) {
      setNotice({
        text: isAr
          ? 'تعذر قراءة ملفات Google Sheets من حسابك. تأكدي من الصلاحيات أو أعيدي تسجيل الدخول.'
          : err instanceof Error
            ? err.message
            : 'Unable to list Google Sheets files.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setNotice(null);
    try {
      const result = await googleSignIn();
      setAccessToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      await loadDriveSheets(result.accessToken);
    } catch {
      setNotice({
        text: isAr
          ? 'لم يكتمل تسجيل الدخول عبر Google. يمكنكِ المحاولة مجدداً أو استخدام رابط CSV العام.'
          : 'Google sign-in did not complete. Please try again or use a public CSV link.',
        isError: true,
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setSpreadsheets([]);
    setSelectedSpreadsheetId('');
    setSheetTitles([]);
    setSelectedSheetTitle('');
    setPendingMutation(null);
    setNotice(null);
  };

  const handleSpreadsheetChange = async (spreadsheetId: string) => {
    setSelectedSpreadsheetId(spreadsheetId);
    setSheetTitles([]);
    setSelectedSheetTitle('');
    setPendingMutation(null);
    setNotice(null);
    if (!spreadsheetId) return;

    const token = accessToken ?? (await getAccessToken());
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setIsBusy(true);
    try {
      const meta = await getSpreadsheetMetadata(token, spreadsheetId);
      setSheetTitles(meta.sheetTitles);
      setSelectedSheetTitle(meta.sheetTitles[0] ?? '');
    } catch {
      setNotice({
        text: isAr
          ? 'تعذر جلب أسماء الأوراق داخل الجدول المحدد.'
          : 'Could not read sheet tabs for the selected spreadsheet.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleReadSelectedSheet = async () => {
    const token = accessToken ?? (await getAccessToken());
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    if (!selectedSpreadsheetId || !selectedSheetTitle) return;

    setIsBusy(true);
    setNotice(null);
    try {
      const pieces = await readCatalogFromGoogleSheet(
        token,
        selectedSpreadsheetId,
        selectedSheetTitle
      );
      if (!pieces || pieces.length === 0) {
        onResetCatalog();
        setNotice({
          text: isAr
            ? 'لم يتم العثور على صفوف منتجات صالحة في الورقة المختارة؛ تم الإبقاء على الكتالوج الاحتياطي.'
            : 'No valid product rows were found in the selected sheet tab; fallback catalog retained.',
          isError: true,
        });
      } else {
        onApplyCatalog(pieces);
        setNotice({
          text: isAr
            ? `تم تحديث المتجر بنجاح بـ ${pieces.length} منتجات من Google Sheets.`
            : `Store catalog updated with ${pieces.length} products from Google Sheets.`,
        });
      }
    } catch {
      onResetCatalog();
      setNotice({
        text: isAr
          ? 'تعذر الاتصال بجدول البيانات؛ تم تفعيل الكتالوج الاحتياطي تلقائياً.'
          : 'Could not load products from Google Sheets; fallback catalog restored.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const requestWriteToSelectedSheet = () => {
    const selectedFile = spreadsheets.find(
      (f) => f.id === selectedSpreadsheetId
    );
    if (!selectedFile || !selectedSheetTitle) return;

    setNotice(null);
    setPendingMutation({
      type: 'write-existing',
      spreadsheetId: selectedFile.id,
      spreadsheetName: selectedFile.name,
      sheetTitle: selectedSheetTitle,
      rowCount: currentPieces.length,
    });
  };

  const requestCreateCatalogSheet = () => {
    setNotice(null);
    setPendingMutation({
      type: 'create-new',
      title: 'Lavender Fields Catalog',
      rowCount: currentPieces.length,
    });
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation) return;
    const token = accessToken ?? (await getAccessToken());
    if (!token) {
      setNeedsAuth(true);
      setPendingMutation(null);
      return;
    }

    setIsBusy(true);
    setNotice(null);
    try {
      if (pendingMutation.type === 'write-existing') {
        await writeCatalogToGoogleSheet(
          token,
          pendingMutation.spreadsheetId,
          pendingMutation.sheetTitle,
          currentPieces
        );
        setNotice({
          text: isAr
            ? `تمت مزامنة ${pendingMutation.rowCount} منتجات في ورقة "${pendingMutation.sheetTitle}" بنجاح.`
            : `Updated "${pendingMutation.spreadsheetName}" (${pendingMutation.sheetTitle}) with ${pendingMutation.rowCount} products.`,
        });
      } else {
        const created = await createCatalogSpreadsheet(
          token,
          pendingMutation.title,
          currentPieces
        );
        await loadDriveSheets(token);
        setSelectedSpreadsheetId(created.spreadsheetId);
        setSheetTitles([created.sheetTitle]);
        setSelectedSheetTitle(created.sheetTitle);
        setNotice({
          text: isAr
            ? `تم إنشاء جدول "${created.title}" في Google Drive وتعبئته بـ ${pendingMutation.rowCount} منتجات.`
            : `Created "${created.title}" in Google Drive with ${pendingMutation.rowCount} catalog rows.`,
        });
      }
    } catch {
      setNotice({
        text: isAr
          ? 'تعذر حفظ التغييرات على Google Sheets. يرجى التحقق من الصلاحيات والمحاولة مجدداً.'
          : 'Unable to save changes to Google Sheets. Please check permissions and retry.',
        isError: true,
      });
    } finally {
      setPendingMutation(null);
      setIsBusy(false);
    }
  };

  const handleTriggerSyncNow = async (overrideUrl?: string, explicitMonthKey?: string) => {
    if (!onSyncNow) return;
    setNotice(null);
    const targetMonthKey = explicitMonthKey || effectiveActiveMonthKey;
    const res = await onSyncNow(overrideUrl, targetMonthKey);
    if (res.ok && overrideUrl && isValidGoogleSheetsInput(overrideUrl)) {
      setPublicCsvUrl(overrideUrl.trim());
    }
    setNotice({
      text: isAr ? res.messageAr : res.messageEn,
      isError: !res.ok,
    });
  };

  const handleLoadPublicCsv = async () => {
    const trimmed = publicCsvUrl.trim();
    if (!isValidGoogleSheetsInput(trimmed)) {
      setNotice({
        text: isAr
          ? 'الرابط المدخل ليس رابط Google Sheets صالحاً (مثال: https://docs.google.com/spreadsheets/d/...). يرجى نسخ رابط جدول Google Sheets الفعلي.'
          : 'Please paste a valid Google Sheets URL (https://docs.google.com/spreadsheets/d/...). Generic links like google.com cannot be read as spreadsheets.',
        isError: true,
      });
      return;
    }

    if (onSyncNow) {
      await handleTriggerSyncNow(trimmed);
      return;
    }

    setIsBusy(true);
    setNotice(null);
    try {
      const pieces = await fetchGoogleSheetsCatalog(undefined, trimmed);
      if (!pieces || pieces.length === 0) {
        onResetCatalog();
        setNotice({
          text: isAr
            ? 'تأكدي من صحة رابط Google Sheets العام وتفعيل المشاركة العامة بصيغة CSV؛ تم الإبقاء على الكتالوج الاحتياطي.'
            : 'Please enter a valid publicly shared Google Sheets link; fallback catalog retained.',
          isError: true,
        });
      } else {
        try {
          window.localStorage.setItem(ACTIVE_SHEET_URL_STORAGE_KEY, trimmed);
        } catch {
          // Ignore storage restrictions
        }
        onApplyCatalog(pieces);
        setNotice({
          text: isAr
            ? `تم تحميل ${pieces.length} منتجات بنجاح من رابط CSV العام وتفعيل التحديث التلقائي.`
            : `Loaded ${pieces.length} products from the public Google Sheets CSV link and enabled live price auto-sync.`,
        });
      }
    } catch {
      onResetCatalog();
      setNotice({
        text: isAr
          ? 'تعذر جلب ملف CSV من الرابط المدخل؛ تم تفعيل الكتالوج الاحتياطي تلقائياً.'
          : 'Failed to fetch public CSV; fallback catalog remains active.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handlePublishToFirebase = async () => {
    if (!firebaseUser) {
      setNotice({
        text: isAr
          ? 'يرجى تسجيل الدخول بحساب Google الخاص بالمتجر أولاً للنشر في Firebase.'
          : 'Please sign in with your store Google account first to publish to Firebase.',
        isError: true,
      });
      return;
    }

    if (!isAdminUser) {
      setNotice({
        text: isAr
          ? `النشر إلى كتالوج المتجر متاح فقط لحساب الإدارة (${ADMIN_EMAIL}).`
          : `Catalog publishing is restricted to the store administrator account (${ADMIN_EMAIL}).`,
        isError: true,
      });
      return;
    }

    setIsBusy(true);
    setNotice(null);
    try {
      const count = await publishCatalogToFirestore(currentPieces, {
        sheetUrl: publicCsvUrl.trim() || 'firestore://products',
        spreadsheetId: selectedSpreadsheetId || undefined,
        sheetTitle: selectedSheetTitle || 'Catalog',
        productCount: currentPieces.length,
      });
      setNotice({
        text: isAr
          ? `تم حفظ ومزامنة ${count} منتجات بنجاح في قاعدة بيانات Firebase Firestore.`
          : `Published and synced ${count} products to Firebase Firestore.`,
      });
    } catch (err) {
      setNotice({
        text: isAr
          ? 'تعذر حفظ الكتالوج في Firebase. تأكدي من صلاحيات الحساب والمحاولة مجدداً.'
          : err instanceof Error
            ? err.message
            : 'Failed to publish catalog to Firebase Firestore.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLoadFromFirebase = async () => {
    setIsBusy(true);
    setNotice(null);
    try {
      const pieces = await loadFirestoreCatalog();
      if (!pieces || pieces.length === 0) {
        setNotice({
          text: isAr
            ? 'لا توجد منتجات محفوظة في Firebase حالياً. يمكنكِ مزامنة الكتالوج من Google Sheets ثم حفظه.'
            : 'No products are saved in Firebase yet. Load from Google Sheets and publish to save them.',
          isError: true,
        });
      } else {
        onApplyCatalog(pieces);
        setNotice({
          text: isAr
            ? `تم تحميل ${pieces.length} منتجات محفوظة من قاعدة بيانات Firebase.`
            : `Loaded ${pieces.length} saved products from Firebase Firestore.`,
        });
      }
    } catch {
      setNotice({
        text: isAr
          ? 'تعذر قراءة الكتالوج من Firebase؛ تم الإبقاء على المنتجات الحالية.'
          : 'Unable to load saved catalog from Firebase; current catalog retained.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const resetDesignerForm = () => {
    setEditingDesignerId(null);
    setDesignerNameEn('');
    setDesignerNameAr('');
    setDesignerMonogram('');
    setDesignerSpecialtyEn('');
    setDesignerSpecialtyAr('');
    setDesignerBioEn('');
    setDesignerBioAr('');
    setDesignerImage('');
    setDesignerCodesInput('');
  };

  const handleEditDesigner = (d: DesignerProfile) => {
    setEditingDesignerId(d.id);
    setDesignerNameEn(d.name);
    setDesignerNameAr(d.arabicName);
    setDesignerMonogram(d.monogram);
    setDesignerSpecialtyEn(d.specialty);
    setDesignerSpecialtyAr(d.arabicSpecialty);
    setDesignerBioEn(d.bio);
    setDesignerBioAr(d.arabicBio);
    setDesignerImage(d.image ?? '');
    setDesignerCodesInput(d.linkedCodes.join(', '));
    setNotice(null);
  };

  const handleToggleSkuChip = (skuCode: string) => {
    const normalizedTarget = normalizeSkuCode(skuCode);
    const currentList = designerCodesInput
      .split(',')
      .map(normalizeSkuCode)
      .filter(Boolean);
    const exists = currentList.includes(normalizedTarget);
    const nextList = exists
      ? currentList.filter((c) => c !== normalizedTarget)
      : [...currentList, normalizedTarget];
    setDesignerCodesInput(nextList.join(', '));
  };

  const handleSaveDesignerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAr = designerNameAr.trim();
    const cleanEn = designerNameEn.trim();
    if (!cleanAr && !cleanEn) {
      setNotice({
        text: isAr
          ? 'يرجى إدخال اسم المصمم بالعربية أو الإنجليزية.'
          : 'Please enter the designer name in Arabic or English.',
        isError: true,
      });
      return;
    }

    const finalEn = cleanEn || cleanAr;
    const finalAr = cleanAr || cleanEn;
    const generatedId =
      editingDesignerId ||
      `designer-${finalEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'custom'}-${Date.now().toString(36)}`;

    const fallbackMono = finalEn
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('·');

    const parsedCodes = Array.from(
      new Set(
        designerCodesInput
          .split(/[,\n]+/)
          .map((token) => token.trim())
          .filter((token) => Boolean(token) && !hasArabicCharacters(token))
          .map((token) => standardizeLegacyOrCustomSku(normalizeSkuCode(token)))
          .filter(Boolean)
      )
    ).slice(0, 40);

    const existingObj = designers.find((d) => d.id === generatedId);
    const payload: DesignerProfile = {
      id: generatedId,
      name: finalEn,
      arabicName: finalAr,
      specialty:
        designerSpecialtyEn.trim() ||
        designerSpecialtyAr.trim() ||
        'Atelier Designer',
      arabicSpecialty:
        designerSpecialtyAr.trim() ||
        designerSpecialtyEn.trim() ||
        'مصممة أزياء في الدار',
      bio:
        designerBioEn.trim() ||
        designerBioAr.trim() ||
        'Crafted at Lavender Atelier.',
      arabicBio:
        designerBioAr.trim() ||
        designerBioEn.trim() ||
        'تصميم خاص لدار لافندر فيلدز.',
      monogram: (designerMonogram.trim() || fallbackMono || 'L·F').slice(0, 16),
      ...(designerImage.trim() ? { image: designerImage.trim() } : {}),
      linkedCodes: parsedCodes,
      isActive: true,
      sortOrder: existingObj?.sortOrder ?? designers.length,
    };

    onSaveDesigner(payload);

    let syncedCloud = false;
    if (firebaseUser && isAdminUser) {
      setIsBusy(true);
      try {
        syncedCloud = await upsertDesignerInFirestore(payload);
      } catch {
        syncedCloud = false;
      } finally {
        setIsBusy(false);
      }
    }

    setNotice({
      text: syncedCloud
        ? isAr
          ? `تم حفظ "${finalAr}" ومزامنة ${parsedCodes.length} تصاميم مرتبطة في Firebase.`
          : `Saved "${finalEn}" and synced ${parsedCodes.length} linked SKUs to Firebase.`
        : isAr
          ? `تم حفظ "${finalAr}" وربط ${parsedCodes.length} تصاميم في المتجر.`
          : `Saved "${finalEn}" with ${parsedCodes.length} linked SKUs in the boutique.`,
    });
    resetDesignerForm();
  };

  const handleDeleteDesignerClick = async (designer: DesignerProfile) => {
    onDeleteDesigner(designer.id);
    if (editingDesignerId === designer.id) {
      resetDesignerForm();
    }
    if (firebaseUser && isAdminUser) {
      try {
        await deleteDesignerFromFirestore(designer.id);
      } catch {
        // Local deletion remains intact
      }
    }
    setNotice({
      text: isAr
        ? `تم حذف المصمم "${designer.arabicName}" من القائمة النشطة.`
        : `Removed designer "${designer.name}" from the active roster.`,
    });
  };

  const handleSaveActiveErpMonthToFirebase = async (explicitCycle?: ErpMonthCycle) => {
    if (!firebaseUser) {
      setNotice({
        text: isAr
          ? 'يرجى تسجيل الدخول بحساب Google الخاص بالمتجر لحفظ دورة الشهر في Firebase.'
          : 'Please sign in with the verified store Google account first.',
        isError: true,
      });
      return;
    }
    if (!isAdminUser) {
      setNotice({
        text: isAr
          ? `لوحة ذكاء الأعمال ومزامنة Firebase مقصورة على حساب الإدارة (${ADMIN_EMAIL}).`
          : `Confidential ERP Firebase sync is restricted to ${ADMIN_EMAIL}.`,
        isError: true,
      });
      return;
    }

    const targetCycle =
      explicitCycle ??
      erpCycles.find((c) => c.monthKey === effectiveActiveMonthKey) ??
      createEmptyZeroErpCycle(effectiveActiveMonthKey);

    setIsBusy(true);
    setNotice(null);
    try {
      await saveSingleProductionCycleToFirestore(targetCycle);
      setNotice({
        text: isAr
          ? `تم حفظ ومزامنة سجل شهر (${targetCycle.monthKey}) فقط في Firebase Firestore (monthly_cycles/${targetCycle.monthKey}) دون التأثير على بقية الأشهر.`
          : `Saved and synced only monthly cycle ${targetCycle.monthKey} to Firebase Firestore (monthly_cycles/${targetCycle.monthKey}) without modifying other months.`,
      });
    } catch (err) {
      setNotice({
        text: isAr
          ? 'تعذر حفظ بيانات الشهر في Firebase. تأكدي من صلاحيات الحساب والمحاولة مجدداً.'
          : err instanceof Error
            ? err.message
            : 'Failed to save monthly ERP cycle in Firebase Firestore.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  if (!open) return null;

  const activeSkuSet = new Set(
    designerCodesInput
      .split(/[,\n]+/)
      .map(normalizeSkuCode)
      .filter(Boolean)
  );

  const isWideTab =
    activeTab === 'erp-bi' ||
    activeTab === 'data-science' ||
    activeTab === 'calculators';

  return (
    <div
      className="sheets-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className={`sheets-modal${isWideTab ? ' is-wide-erp' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheets-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheets-modal-header">
          <div>
            <h2 id="sheets-modal-title" className="sheets-modal-title">
              {isAr
                ? 'لوحة الإدارة السرية، ذكاء الأعمال و ERP'
                : 'Confidential Boutique Admin, ERP & BI Hub'}
            </h2>
            <p className="sheets-modal-sub">
              {activeTab === 'orders'
                ? isAr
                  ? 'طلبات سلة المشتريات الواردة من الزبائن في Cloud Firestore مع تحديث الحالة وخصم المخزون الفوري.'
                  : 'Incoming storefront shopping cart orders from Cloud Firestore with live status updates and monthly inventory deduction.'
                : activeTab === 'erp-bi'
                  ? isAr
                    ? 'نظام إدارة الإنتاج والمبيعات والمخزون لمشغل اللاذقية، محوّل العملات الفوري، ورسوم المستثمرين.'
                    : 'Latakia Workshop full-collection ERP, instant USD/SYP converter, SKU low-stock alerts, and investor analytics.'
                  : activeTab === 'data-science'
                    ? isAr
                      ? 'منظومة الربط السحابي (GitHub و Looker Studio) وتصدير بيانات Tidy النظيفة لـ Python/Colab و Tableau.'
                      : 'Cloud BI connectors (GitHub, Looker Studio investor iframe) and clean Tidy Data exports for Google Colab & Tableau.'
                    : activeTab === 'calculators'
                      ? isAr
                        ? 'حاسبات تسعير سرية (PLCC، باقات العروض المجمعة، ومحاكاة نقطة التعادل) بالليرة السورية الجديدة والدولار.'
                        : 'Confidential PLCC exact-divisor pricing, Bundle Pricing comparison, and Batch Break-Even Simulator in New SYP & USD.'
                      : activeTab === 'sheets'
                      ? isAr
                        ? 'اقرئي المنتجات والأسعار والأوصاف والصور من Google Sheets واحفظيها في Firebase Firestore.'
                        : 'Read products, prices, bilingual descriptions, and images from Google Sheets and persist them to Firebase Firestore.'
                      : activeTab === 'settings'
                        ? isAr
                          ? 'إدارة رقم تواصل المتجر الرسمي وواتساب. عند ترك الحقل فارغاً يظهر نموذج استفسار تفاعلي للزبائن بدلاً من أي رقم شخصي.'
                          : 'Manage your official store phone & WhatsApp number. Leave empty to keep numbers private and show an interactive inquiry form instead.'
                        : isAr
                          ? 'أضيفي مصممين جدد لدار لافندر، حدّثي نبذاتهم الفنية، واربطي أكواد التصاميم (SKU) بكل مصمم مباشرة.'
                          : 'Add or edit Lavender Atelier designers, update their philosophy bios, and link boutique SKU codes directly.'}
            </p>
          </div>
          <div className="admin-header-cta-group">
            {onSyncNow && (
              <button
                type="button"
                className="btn btn-gold-outline erp-btn-sm"
                disabled={isBusy || isSyncingSheet}
                onClick={() => handleTriggerSyncNow(publicCsvUrl.trim() || undefined, effectiveActiveMonthKey)}
              >
                {isSyncingSheet
                  ? isAr
                    ? 'جارٍ المزامنة...'
                    : 'Syncing...'
                  : isAr
                    ? 'تحديث البيانات من الجدول (Sync Now)'
                    : 'Sync Now'}
              </button>
            )}
            {onOpenAddModel && (
              <button
                type="button"
                className="btn btn-primary erp-btn-sm"
                onClick={() => {
                  onClose();
                  onOpenAddModel();
                }}
              >
                {isAr ? '+ إضافة موديل جديد' : '+ Add New Model'}
              </button>
            )}
            <button
              type="button"
              className="drawer-close-btn"
              aria-label={isAr ? 'إغلاق نافذة الإدارة' : 'Close admin hub'}
              onClick={onClose}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <div
          className="admin-tabs-bar"
          role="tablist"
          aria-label={isAr ? 'أقسام لوحة الإدارة' : 'Admin Dashboard Tabs'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            className={`admin-tab-btn${activeTab === 'orders' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveTab('orders');
              setNotice(null);
            }}
          >
            {isAr
              ? `الطلبات الواردة (${customerOrders.length})`
              : `Orders (${customerOrders.length})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'erp-bi'}
            className={`admin-tab-btn${activeTab === 'erp-bi' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveTab('erp-bi');
              setNotice(null);
            }}
          >
            {isAr ? 'ذكاء الأعمال والمشغل ERP' : 'Executive BI & ERP'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'data-science'}
            className={`admin-tab-btn${
              activeTab === 'data-science' ? ' is-active' : ''
            }`}
            onClick={() => {
              setActiveTab('data-science');
              setNotice(null);
            }}
          >
            {isAr ? 'لوحة مؤشرات الأداء العالمية' : 'Retail KPIs Dashboard'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calculators'}
            className={`admin-tab-btn${
              activeTab === 'calculators' ? ' is-active' : ''
            }`}
            onClick={() => {
              setActiveTab('calculators');
              setNotice(null);
            }}
          >
            {isAr ? 'الحاسبات المالية والتسعير' : 'Financial Calculators'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'designers'}
            className={`admin-tab-btn${
              activeTab === 'designers' ? ' is-active' : ''
            }`}
            onClick={() => {
              setActiveTab('designers');
              setNotice(null);
            }}
          >
            {isAr
              ? `إدارة المصممين (${designers.length})`
              : `Manage Designers (${designers.length})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sheets'}
            className={`admin-tab-btn${activeTab === 'sheets' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveTab('sheets');
              setNotice(null);
            }}
          >
            {isAr ? 'ربط Sheets و Firebase' : 'Sheets & Firebase'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'settings'}
            className={`admin-tab-btn${activeTab === 'settings' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveTab('settings');
              setNotice(null);
            }}
          >
            {isAr ? 'إعدادات المتجر' : 'Store Settings'}
          </button>
        </div>

        <div className="sheets-modal-body">
          {notice && (
            <div
              className={`sheets-notice${notice.isError ? ' is-error' : ''}`}
              role="status"
            >
              {notice.text}
            </div>
          )}

          {activeTab === 'orders' ? (
            <>
              <section className="sheets-section-card admin-orders-kpi-card">
                <div className="admin-designers-head">
                  <div>
                    <h3 className="sheets-section-title">
                      {isAr
                        ? 'الطلبات الواردة ومعالجة المخزون (Cloud Firestore)'
                        : 'Customer Orders & Inventory Deduction (Cloud Firestore)'}
                    </h3>
                    <p className="sheets-section-desc" style={{ marginBottom: 0 }}>
                      {isAr
                        ? `كل طلب مؤكد من سلة المشتريات يُحفظ في customer_orders ويُربط مباشرة بدورة الشهر النشط (${effectiveActiveMonthKey}) عند الخصم.`
                        : `Confirmed storefront orders sync from customer_orders and deduct cleanly into the active cycle (${effectiveActiveMonthKey}).`}
                    </p>
                  </div>
                  {onSeedShippingRatesToFirestore && (
                    <button
                      type="button"
                      className="btn btn-gold-outline erp-btn-sm"
                      onClick={() => setShowShippingRatesEditor((v) => !v)}
                    >
                      {showShippingRatesEditor
                        ? isAr
                          ? 'إخفاء أسعار المحافظات'
                          : 'Hide Shipping Rates'
                        : isAr
                          ? 'إدارة أسعار المحافظات (shipping_rates)'
                          : 'Manage Governorate Shipping'}
                    </button>
                  )}
                </div>

                <div className="admin-orders-kpi-grid tabular-nums">
                  <div className="admin-orders-kpi-box">
                    <span>{isAr ? 'إجمالي الطلبات' : 'Total Orders'}</span>
                    <strong>{customerOrders.length}</strong>
                  </div>
                  <div className="admin-orders-kpi-box">
                    <span>{isAr ? 'بانتظار التأكيد' : 'Pending'}</span>
                    <strong>
                      {customerOrders.filter((o) => o.status === 'pending').length}
                    </strong>
                  </div>
                  <div className="admin-orders-kpi-box">
                    <span>{isAr ? 'تم خصم المخزون' : 'Stock Deducted'}</span>
                    <strong>
                      {customerOrders.filter((o) => o.inventoryDeducted).length}
                    </strong>
                  </div>
                  <div className="admin-orders-kpi-box">
                    <span>{isAr ? 'إجمالي قيمة الطلبات' : 'Order Volume'}</span>
                    <strong>
                      $
                      {customerOrders
                        .reduce((sum, o) => sum + (o.totalUsd || 0), 0)
                        .toFixed(2)}
                    </strong>
                  </div>
                </div>
              </section>

              {showShippingRatesEditor && shippingRates.length > 0 && (
                <section className="sheets-section-card">
                  <div className="admin-designers-head">
                    <h3 className="sheets-section-title">
                      {isAr
                        ? 'أسعار التوصيل للمحافظات (shipping_rates)'
                        : 'Governorate Delivery Fees (shipping_rates)'}
                    </h3>
                    {onSeedShippingRatesToFirestore && (
                      <button
                        type="button"
                        className="btn btn-primary erp-btn-sm"
                        disabled={syncingShippingRates}
                        onClick={async () => {
                          setSyncingShippingRates(true);
                          setNotice(null);
                          try {
                            const res = await onSeedShippingRatesToFirestore();
                            setNotice({
                              text: res.syncedToFirestore
                                ? isAr
                                  ? 'تمت مزامنة كافة أسعار المحافظات الـ 14 في Cloud Firestore (shipping_rates) بنجاح.'
                                  : 'Synced all 14 governorate delivery fees to Cloud Firestore (shipping_rates).'
                                : isAr
                                  ? 'تم تحديث الأسعار محلياً (سجّلي دخول Google للمزامنة مع السحابة).'
                                  : 'Rates updated locally (sign in with Google Admin to sync to Firestore).',
                              isError: !res.ok,
                            });
                          } finally {
                            setSyncingShippingRates(false);
                          }
                        }}
                      >
                        {syncingShippingRates
                          ? isAr
                            ? 'جارٍ المزامنة...'
                            : 'Syncing...'
                          : isAr
                            ? 'مزامنة الكل لـ Firestore'
                            : 'Sync All to Firestore'}
                      </button>
                    )}
                  </div>

                  <div className="admin-shipping-rates-grid">
                    {shippingRates.map((rate) => (
                      <div key={rate.id} className="admin-shipping-rate-row">
                        <span className="admin-shipping-rate-name">
                          {isAr ? rate.governorateNameAr : rate.governorateNameEn}
                        </span>
                        <div className="admin-shipping-rate-controls">
                          <input
                            type="number"
                            min={0}
                            max={500}
                            step="0.5"
                            className="sheets-input tabular-nums"
                            aria-label={isAr ? rate.governorateNameAr : rate.governorateNameEn}
                            value={shippingFeeDrafts[rate.id] ?? String(rate.feeUsd)}
                            onChange={(e) =>
                              setShippingFeeDrafts((prev) => ({
                                ...prev,
                                [rate.id]: e.target.value,
                              }))
                            }
                          />
                          {onSaveShippingRate && (
                            <button
                              type="button"
                              className="btn btn-secondary erp-btn-sm"
                              onClick={async () => {
                                const parsed = Math.max(
                                  0,
                                  Math.min(500, Number(shippingFeeDrafts[rate.id]) || 0)
                                );
                                const res = await onSaveShippingRate({
                                  ...rate,
                                  feeUsd: Math.round(parsed * 100) / 100,
                                });
                                setNotice({
                                  text: res.syncedToFirestore
                                    ? isAr
                                      ? `تم حفظ أجرة توصيل ${rate.governorateNameAr} ($${parsed.toFixed(2)}) في shipping_rates.`
                                      : `Saved ${rate.governorateNameEn} shipping ($${parsed.toFixed(2)}) to Firestore.`
                                    : isAr
                                      ? `تم تحديث أجرة ${rate.governorateNameAr} ($${parsed.toFixed(2)}) محلياً.`
                                      : `Updated ${rate.governorateNameEn} fee ($${parsed.toFixed(2)}) locally.`,
                                  isError: !res.ok,
                                });
                              }}
                            >
                              {isAr ? 'حفظ' : 'Save'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="sheets-section-card">
                {customerOrders.length === 0 ? (
                  <p className="sheets-section-desc" style={{ marginBottom: 0 }}>
                    {isAr
                      ? 'لا توجد طلبات واردة حتى الآن. عند تأكيد أي زبون لطلبه من سلة المشتريات سيظهر هنا فوراً للمعالجة وخصم المخزون.'
                      : 'No customer orders received yet. Confirmed cart orders will appear here immediately for processing and stock deduction.'}
                  </p>
                ) : (
                  <div className="admin-orders-list">
                    {customerOrders.map((order) => {
                      const statusMeta =
                        CUSTOMER_ORDER_STATUS_META[order.status] ??
                        CUSTOMER_ORDER_STATUS_META.pending;
                      const isProcessingThis = orderActionId === order.id;

                      return (
                        <article key={order.id} className="admin-order-card">
                          <div className="admin-order-card-head">
                            <div>
                              <div className="admin-order-num-row">
                                <strong className="tabular-nums" dir="ltr">
                                  #{order.orderNumber}
                                </strong>
                                <span className={`admin-order-status-tag is-${statusMeta.tone}`}>
                                  {isAr ? statusMeta.ar : statusMeta.en}
                                </span>
                                {order.inventoryDeducted && (
                                  <span className="admin-order-deducted-tag">
                                    {isAr
                                      ? `✓ تم خصم المخزون (${order.deductedMonthKey || effectiveActiveMonthKey})`
                                      : `✓ Deducted (${order.deductedMonthKey || effectiveActiveMonthKey})`}
                                  </span>
                                )}
                              </div>
                              <div className="admin-order-customer-line">
                                <strong>{order.customerName}</strong>
                                <span dir="ltr">{order.customerPhone}</span>
                                <span>
                                  {isAr ? order.governorateNameAr : order.governorateNameEn}
                                </span>
                              </div>
                              <p className="admin-order-address">{order.customerAddress}</p>
                            </div>

                            <div className="admin-order-totals tabular-nums">
                              <strong>${(order.totalUsd || 0).toFixed(2)}</strong>
                              <span>
                                {isAr
                                  ? `الشحن $${(order.shippingFeeUsd || 0).toFixed(2)}`
                                  : `Ship $${(order.shippingFeeUsd || 0).toFixed(2)}`}
                              </span>
                            </div>
                          </div>

                          <div className="admin-order-items-strip">
                            {order.items.map((item, idx) => (
                              <span
                                key={`${order.id}-${idx}`}
                                className="admin-order-item-chip"
                              >
                                <span className="tabular-nums">{item.qty}×</span>{' '}
                                {isAr ? item.arabicName || item.name : item.name} ·{' '}
                                <span dir="ltr">{item.code}</span> · {item.size}
                              </span>
                            ))}
                          </div>

                          <div className="admin-order-card-actions">
                            {onUpdateCustomerOrderStatus && (
                              <select
                                className="sheets-select admin-order-status-select"
                                value={order.status}
                                disabled={isProcessingThis}
                                aria-label={isAr ? 'حالة الطلب' : 'Order Status'}
                                onChange={async (e) => {
                                  const nextStatus = e.target.value as CustomerOrderStatus;
                                  setOrderActionId(order.id);
                                  try {
                                    await onUpdateCustomerOrderStatus(order.id, nextStatus);
                                  } finally {
                                    setOrderActionId(null);
                                  }
                                }}
                              >
                                {(['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned', 'exchanged'] as CustomerOrderStatus[]).map(
                                  (st) => (
                                    <option key={st} value={st}>
                                      {isAr
                                        ? CUSTOMER_ORDER_STATUS_META[st].ar
                                        : CUSTOMER_ORDER_STATUS_META[st].en}
                                    </option>
                                  )
                                )}
                              </select>
                            )}

                            {!order.inventoryDeducted &&
                              order.status !== 'returned' &&
                              order.status !== 'exchanged' &&
                              onDeductOrderInventory && (
                                <button
                                  type="button"
                                  className="btn btn-primary erp-btn-sm"
                                  disabled={isProcessingThis}
                                  onClick={async () => {
                                    setOrderActionId(order.id);
                                    setNotice(null);
                                    try {
                                      const res = await onDeductOrderInventory(
                                        order,
                                        effectiveActiveMonthKey
                                      );
                                      setNotice({
                                        text: res.ok
                                          ? isAr
                                            ? `تم تأكيد الطلب #${order.orderNumber} وخصم الكميات في مخزون شهر (${effectiveActiveMonthKey}) (${res.matchedSkus} موديلات مطابقة).`
                                            : `Confirmed #${order.orderNumber} and deducted ${res.matchedSkus} SKU(s) in cycle ${effectiveActiveMonthKey}.`
                                          : isAr
                                            ? 'تعذر خصم المخزون لهذا الطلب.'
                                            : 'Could not deduct inventory for this order.',
                                        isError: !res.ok,
                                      });
                                    } finally {
                                      setOrderActionId(null);
                                    }
                                  }}
                                >
                                  {isProcessingThis
                                    ? isAr
                                      ? 'جارٍ الخصم...'
                                      : 'Deducting...'
                                    : isAr
                                      ? `تأكيد وخصم المخزون (${effectiveActiveMonthKey})`
                                      : `Deduct Inventory (${effectiveActiveMonthKey})`}
                                </button>
                              )}

                            {onRecordOrderReturn &&
                              order.status !== 'returned' &&
                              order.status !== 'exchanged' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-gold-outline erp-btn-sm"
                                    disabled={isProcessingThis}
                                    onClick={async () => {
                                      setOrderActionId(order.id);
                                      setNotice(null);
                                      try {
                                        const res = await onRecordOrderReturn(
                                          order,
                                          'returned',
                                          order.deductedMonthKey || effectiveActiveMonthKey
                                        );
                                        setNotice({
                                          text: res.ok
                                            ? isAr
                                              ? `تم تسجيل الطلب #${order.orderNumber} كمرتجع وخصمه من المبيعات وتحديث نسبة المرتجعات.`
                                              : `Marked #${order.orderNumber} as returned, deducted from sales, and updated return rate.`
                                            : isAr
                                              ? 'تعذر تسجيل المرتجع.'
                                              : 'Could not record return.',
                                          isError: !res.ok,
                                        });
                                      } finally {
                                        setOrderActionId(null);
                                      }
                                    }}
                                  >
                                    {isAr ? 'تسجيل مرتجع' : 'Mark Returned'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-gold-outline erp-btn-sm"
                                    disabled={isProcessingThis}
                                    onClick={async () => {
                                      setOrderActionId(order.id);
                                      setNotice(null);
                                      try {
                                        const res = await onRecordOrderReturn(
                                          order,
                                          'exchanged',
                                          order.deductedMonthKey || effectiveActiveMonthKey
                                        );
                                        setNotice({
                                          text: res.ok
                                            ? isAr
                                              ? `تم تسجيل الطلب #${order.orderNumber} كاستبدال وتحديث نسبة المرتجعات.`
                                              : `Marked #${order.orderNumber} as exchanged and updated return rate.`
                                            : isAr
                                              ? 'تعذر تسجيل الاستبدال.'
                                              : 'Could not record exchange.',
                                          isError: !res.ok,
                                        });
                                      } finally {
                                        setOrderActionId(null);
                                      }
                                    }}
                                  >
                                    {isAr ? 'تسجيل استبدال' : 'Mark Exchanged'}
                                  </button>
                                </>
                              )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : activeTab === 'erp-bi' ? (
            <WorkshopErpBiPanel
              lang={lang}
              cycles={erpCycles}
              activeMonthKey={effectiveActiveMonthKey}
              isAdminUser={isAdminUser || quickAdminActive}
              isBusy={isBusy}
              liveSheetUrl={connectorConfig.liveSheetUrl || publicCsvUrl}
              isSyncingSheet={isSyncingSheet}
              lastSheetSyncAt={lastSheetSyncAt}
              shippingRates={shippingRates}
              onSaveAllShippingRates={onSaveAllShippingRates}
              onSelectMonthKey={handleMonthKeyChange}
              onUpdateCycle={onUpdateErpCycle}
              onSyncActiveMonthToFirebase={handleSaveActiveErpMonthToFirebase}
              onResetDefaults={onResetErpCycles}
              onSyncNow={handleTriggerSyncNow}
              onLiveSheetUrlChange={(next) => setPublicCsvUrl(next)}
              onMigrateAllProductsToCloud={onMigrateAllProductsToCloud}
              isMigratingCatalogToCloud={isMigratingCatalogToCloud}
              onCleanupDuplicateSkus={onCleanupDuplicateSkus}
              isCleaningDuplicates={isCleaningDuplicates}
              onCreateStorefrontProductFromSku={onCreateStorefrontProductFromSku}
              onMarkExplicitZeroStockSku={onMarkExplicitZeroStockSku}
            />
          ) : activeTab === 'data-science' ? (
            <DataScienceBiPanel
              lang={lang}
              cycles={erpCycles}
              activeMonthKey={effectiveActiveMonthKey}
              connectorConfig={connectorConfig}
              customerOrders={customerOrders}
              isBusy={isBusy}
              isSyncingSheet={isSyncingSheet}
              lastSheetSyncAt={lastSheetSyncAt}
              livePricesCount={livePricesCount}
              onSaveConnectorConfig={onSaveConnectorConfig}
              onSyncNow={handleTriggerSyncNow}
              onNavigateToOrders={() => setActiveTab('orders')}
            />
          ) : activeTab === 'calculators' ? (
            isAdminUser || quickAdminActive ? (
              <FinancialCalculatorsPanel
                lang={lang}
                cycles={erpCycles}
                activeMonthKey={effectiveActiveMonthKey}
              />
            ) : (
              <section className="sheets-section-card">
                <p className="sheets-section-desc" style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  {isAr
                    ? 'هذا القسم سري ومخصص للإدارة فقط. يرجى إدخال رمز الإدارة أو تسجيل الدخول بحساب الإدارة الموثّق.'
                    : 'This section is confidential and restricted to administrators. Please unlock Admin Mode or sign in with a verified admin account.'}
                </p>
              </section>
            )
          ) : activeTab === 'designers' ? (
            <>
              <section className="sheets-section-card">
                <div className="admin-designers-head">
                  <h3 className="sheets-section-title">
                    {isAr
                      ? 'المصممون المسجلون في الدار'
                      : 'Active Atelier Designers'}
                  </h3>
                  <button
                    type="button"
                    className="filter-reset-btn"
                    onClick={() => {
                      onResetDesigners();
                      resetDesignerForm();
                      setNotice({
                        text: isAr
                          ? 'تمت استعادة المصممين الافتراضيين للدار.'
                          : 'Restored default house designers.',
                      });
                    }}
                  >
                    {isAr ? 'استعادة الافتراضي' : 'Restore Defaults'}
                  </button>
                </div>

                <div className="admin-designers-list">
                  {designers.map((d) => (
                    <div key={d.id} className="admin-designer-row">
                      <div className="admin-designer-info">
                        <div className="admin-designer-title-line">
                          <span className="admin-designer-mono">{d.monogram}</span>
                          <strong>{isAr ? d.arabicName : d.name}</strong>
                          <span className="admin-designer-spec">
                            {isAr ? d.arabicSpecialty : d.specialty}
                          </span>
                        </div>
                        <div className="admin-designer-skus" dir="ltr">
                          {d.linkedCodes.length > 0
                            ? d.linkedCodes.join(' · ')
                            : isAr
                              ? 'لا توجد أكواد مرتبطة'
                              : 'No SKUs linked'}
                        </div>
                      </div>
                      <div className="admin-designer-row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary admin-mini-btn"
                          onClick={() => handleEditDesigner(d)}
                        >
                          {isAr ? 'تعديل' : 'Edit'}
                        </button>
                        {designers.length > 1 && (
                          <button
                            type="button"
                            className="filter-reset-btn admin-mini-del"
                            onClick={() => handleDeleteDesignerClick(d)}
                          >
                            {isAr ? 'حذف' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="sheets-section-card">
                <div className="admin-designers-head">
                  <h3 className="sheets-section-title">
                    {editingDesignerId
                      ? isAr
                        ? 'تعديل بيانات المصمم وتصاميمه'
                        : 'Edit Designer & Linked Designs'
                      : isAr
                        ? '+ إضافة مصمم جديد للدار'
                        : '+ Add New Atelier Designer'}
                  </h3>
                  {editingDesignerId && (
                    <button
                      type="button"
                      className="filter-reset-btn"
                      onClick={resetDesignerForm}
                    >
                      {isAr ? 'إلغاء التعديل' : 'New Designer'}
                    </button>
                  )}
                </div>

                <form
                  className="admin-designer-form"
                  onSubmit={handleSaveDesignerSubmit}
                >
                  <div className="admin-form-grid-2">
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'الاسم بالعربية *' : 'Arabic Name *'}
                      </label>
                      <input
                        type="text"
                        className="sheets-input"
                        value={designerNameAr}
                        onChange={(e) => setDesignerNameAr(e.target.value)}
                        placeholder="مثال: ريم العبدالله"
                      />
                    </div>
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'الاسم بالإنجليزية *' : 'English Name *'}
                      </label>
                      <input
                        type="text"
                        className="sheets-input"
                        dir="ltr"
                        value={designerNameEn}
                        onChange={(e) => setDesignerNameEn(e.target.value)}
                        placeholder="e.g. Reem Al-Abdullah"
                      />
                    </div>
                  </div>

                  <div className="admin-form-grid-2">
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'التخصص (عربي)' : 'Specialty (Arabic)'}
                      </label>
                      <input
                        type="text"
                        className="sheets-input"
                        value={designerSpecialtyAr}
                        onChange={(e) => setDesignerSpecialtyAr(e.target.value)}
                        placeholder="أزياء السهرة والتفصيل اليدوي"
                      />
                    </div>
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'التخصص (إنجليزي)' : 'Specialty (English)'}
                      </label>
                      <input
                        type="text"
                        className="sheets-input"
                        dir="ltr"
                        value={designerSpecialtyEn}
                        onChange={(e) => setDesignerSpecialtyEn(e.target.value)}
                        placeholder="Evening Couture & Tailoring"
                      />
                    </div>
                  </div>

                  <div className="admin-form-grid-2">
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'الشعار المختصر (Monogram)' : 'Monogram Mark'}
                      </label>
                      <input
                        type="text"
                        className="sheets-input"
                        dir="ltr"
                        value={designerMonogram}
                        onChange={(e) => setDesignerMonogram(e.target.value)}
                        placeholder="R·A"
                        maxLength={12}
                      />
                    </div>
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'رابط صورة المصمم (اختياري)' : 'Portrait Image URL (Optional)'}
                      </label>
                      <input
                        type="url"
                        className="sheets-input"
                        dir="ltr"
                        value={designerImage}
                        onChange={(e) => setDesignerImage(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <div className="admin-form-grid-2">
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'الفلسفة والنبذة (عربي)' : 'Design Philosophy (Arabic)'}
                      </label>
                      <textarea
                        className="sheets-input admin-textarea"
                        rows={3}
                        value={designerBioAr}
                        onChange={(e) => setDesignerBioAr(e.target.value)}
                        placeholder="نبذة ملهمة عن رؤية المصمم في الأقمشة والقصّات..."
                      />
                    </div>
                    <div className="sheets-field-group">
                      <label className="sheets-field-label">
                        {isAr ? 'الفلسفة والنبذة (إنجليزي)' : 'Design Philosophy (English)'}
                      </label>
                      <textarea
                        className="sheets-input admin-textarea"
                        dir="ltr"
                        rows={3}
                        value={designerBioEn}
                        onChange={(e) => setDesignerBioEn(e.target.value)}
                        placeholder="Inspiring story behind silhouette & textile philosophy..."
                      />
                    </div>
                  </div>

                  <div className="sheets-field-group">
                    <label className="sheets-field-label">
                      {isAr
                        ? 'أكواد التصاميم المرتبطة (SKU - مفصولة بفاصلة أو اختاري من القائمة أدناه)'
                        : 'Linked Design SKUs (Comma-separated or toggle below)'}
                    </label>
                    <input
                      type="text"
                      className="sheets-input"
                      dir="ltr"
                      value={designerCodesInput}
                      onChange={(e) => setDesignerCodesInput(e.target.value)}
                      placeholder="LF-WL-CRP-GR-01-M, LF-SKT-PLT-LV-01-M, LF-WL-OVC-BG-02-M"
                    />
                    <div className="admin-sku-picker">
                      {currentPieces.slice(0, 36).map((piece) => {
                        const codeUpper = normalizeSkuCode(piece.code);
                        const selected = activeSkuSet.has(codeUpper);
                        return (
                          <button
                            key={piece.id}
                            type="button"
                            className={`admin-sku-toggle${
                              selected ? ' is-selected' : ''
                            }`}
                            onClick={() => handleToggleSkuChip(piece.code)}
                            title={isAr ? piece.arabicName : piece.name}
                          >
                            <span dir="ltr">{piece.code}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sheets-actions-wrap">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={isBusy}
                    >
                      {editingDesignerId
                        ? isAr
                          ? 'حفظ تعديلات المصمم'
                          : 'Save Designer Changes'
                        : isAr
                          ? 'إضافة المصمم للدار'
                          : 'Add Designer to Atelier'}
                    </button>
                  </div>
                </form>
              </section>
            </>
          ) : activeTab === 'settings' ? (
            <section className="sheets-section-card store-settings-card">
              <div className="admin-designers-head">
                <h3 className="sheets-section-title">
                  {isAr
                    ? 'إعدادات المتجر — رقم التواصل والواتساب'
                    : 'Store Settings / Contact Number'}
                </h3>
                <span
                  className={`store-settings-status-badge${
                    storeContactPhone.trim() ? ' is-published' : ' is-private'
                  }`}
                >
                  {storeContactPhone.trim()
                    ? isAr
                      ? 'منشور للزبائن'
                      : 'Published on Storefront'
                    : isAr
                      ? 'خاص — نموذج استفسار فقط'
                      : 'Private — Inquiry Form Active'}
                </span>
              </div>

              <p className="sheets-section-desc">
                {isAr
                  ? 'أدخلي رقم الهاتف / واتساب الرسمي للعمل ليظهر في قسم "تواصل معنا" وأزرار الطلب. عند مسح الرقم وتركه فارغاً، يتم إخفاء أي رقم هاتف من الواجهة العامة وعرض نموذج "طلب تواصل / إرسال استفسار" بدلاً منه.'
                  : 'Enter your official business phone / WhatsApp number to publish it in Contact Us, the footer, and WhatsApp order buttons. Clearing and saving an empty value hides the direct phone number everywhere and switches Contact Us to an interactive Inquiry Form.'}
              </p>

              <form
                className="store-settings-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!onSaveStoreContactPhone) return;
                  setSavingPhone(true);
                  setNotice(null);
                  try {
                    const cleaned = contactPhoneDraft.trim().slice(0, 40);
                    const res = await onSaveStoreContactPhone(cleaned);
                    setContactPhoneDraft(cleaned);
                    setNotice({
                      text: cleaned
                        ? res.syncedToFirestore
                          ? isAr
                            ? `تم حفظ رقم التواصل الرسمي (${cleaned}) ومزامنته مع قاعدة البيانات.`
                            : `Saved official contact number (${cleaned}) and synced to Firestore.`
                          : isAr
                            ? `تم حفظ رقم التواصل (${cleaned}) محلياً بنجاح.`
                            : `Saved official contact number (${cleaned}) locally.`
                        : res.syncedToFirestore
                          ? isAr
                            ? 'تم مسح رقم التواصل وإخفاؤه من الواجهة العامة ومزامنة الإعدادات مع Firestore.'
                            : 'Contact number cleared. Direct phone hidden and Inquiry Form activated across Firestore.'
                          : isAr
                            ? 'تم مسح رقم التواصل وإخفاؤه من الواجهة العامة وتفعيل نموذج الاستفسار.'
                            : 'Contact number cleared. Direct phone hidden and Inquiry Form activated.',
                    });
                  } catch {
                    setNotice({
                      text: isAr
                        ? 'تعذر حفظ رقم التواصل حالياً. يرجى المحاولة مجدداً.'
                        : 'Unable to save contact phone right now. Please try again.',
                      isError: true,
                    });
                  } finally {
                    setSavingPhone(false);
                  }
                }}
              >
                <div className="sheets-field-group">
                  <label
                    htmlFor="admin-store-contact-phone"
                    className="sheets-field-label"
                  >
                    {isAr
                      ? 'رقم الهاتف / واتساب التجاري الرسمي'
                      : 'Official Business Phone / WhatsApp Number'}
                  </label>
                  <div className="sheets-input-row">
                    <input
                      id="admin-store-contact-phone"
                      type="tel"
                      className="sheets-input"
                      dir="ltr"
                      maxLength={40}
                      value={contactPhoneDraft}
                      onChange={(e) => setContactPhoneDraft(e.target.value)}
                      placeholder="+963 9XX XXX XXX"
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={savingPhone}
                    >
                      {savingPhone
                        ? isAr
                          ? 'جارٍ الحفظ...'
                          : 'Saving...'
                        : isAr
                          ? 'حفظ'
                          : 'Save'}
                    </button>
                  </div>
                </div>

                {storeContactPhone.trim() && (
                  <div className="store-settings-clear-row">
                    <button
                      type="button"
                      className="filter-reset-btn"
                      disabled={savingPhone}
                      onClick={async () => {
                        if (!onSaveStoreContactPhone) return;
                        setSavingPhone(true);
                        setNotice(null);
                        try {
                          setContactPhoneDraft('');
                          await onSaveStoreContactPhone('');
                          setNotice({
                            text: isAr
                              ? 'تم إخفاء الرقم وتفعيل نموذج الاستفسار العام بدلاً من الرقم المباشر.'
                              : 'Contact number cleared. Storefront now displays the Inquiry Form privately.',
                          });
                        } finally {
                          setSavingPhone(false);
                        }
                      }}
                    >
                      {isAr
                        ? 'مسح الرقم وإخفاؤه (تفعيل نموذج الاستفسار)'
                        : 'Clear Number & Keep Private'}
                    </button>
                  </div>
                )}
              </form>
            </section>
          ) : (
            <>

          {/* 1) Authenticated Google Drive & Sheets Connection */}
          <section className="sheets-section-card">
            <h3 className="sheets-section-title">
              {isAr
                ? 'الاتصال المباشر بحساب Google'
                : 'Connect Your Google Account'}
            </h3>

            {needsAuth || !accessToken ? (
              <>
                <p className="sheets-section-desc">
                  {isAr
                    ? 'سجّلي الدخول عبر Google لاختيار جدول بيانات من Google Drive أو حفظ الكتالوج والمفضلة والطلبات في Firebase.'
                    : 'Sign in with Google to browse your Drive spreadsheets, persist the catalog in Firebase, and sync wishlists & orders.'}
                </p>

                <button
                  type="button"
                  className="gsi-material-button"
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                >
                  <div className="gsi-material-button-state" />
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      Sign in with Google
                    </span>
                    <span style={{ display: 'none' }}>Sign in with Google</span>
                  </div>
                </button>
              </>
            ) : (
              <>
                <div className="sheets-user-bar">
                  <div className="sheets-user-info">
                    <strong>{user?.displayName || user?.email}</strong>
                    {user?.email && <span>{user.email}</span>}
                  </div>
                  <div className="sheets-actions-wrap">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: 36, padding: '6px 12px', fontSize: 12.5 }}
                      onClick={() => loadDriveSheets(accessToken)}
                      disabled={isBusy}
                    >
                      {isAr ? 'تحديث القائمة' : 'Refresh Files'}
                    </button>
                    <button
                      type="button"
                      className="filter-reset-btn"
                      onClick={handleLogout}
                    >
                      {isAr ? 'تسجيل الخروج' : 'Sign out'}
                    </button>
                  </div>
                </div>

                {spreadsheets.length > 0 ? (
                  <>
                    <div className="sheets-field-group">
                      <label
                        htmlFor="lf-drive-sheet-select"
                        className="sheets-field-label"
                      >
                        {isAr ? 'اختاري جدول البيانات' : 'Select Spreadsheet'}
                      </label>
                      <select
                        id="lf-drive-sheet-select"
                        className="sheets-select"
                        value={selectedSpreadsheetId}
                        onChange={(e) => handleSpreadsheetChange(e.target.value)}
                        disabled={isBusy}
                      >
                        {spreadsheets.map((file) => (
                          <option key={file.id} value={file.id}>
                            {file.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {sheetTitles.length > 0 && (
                      <div className="sheets-field-group">
                        <label
                          htmlFor="lf-drive-tab-select"
                          className="sheets-field-label"
                        >
                          {isAr ? 'اختاري الورقة (Tab)' : 'Select Sheet Tab'}
                        </label>
                        <select
                          id="lf-drive-tab-select"
                          className="sheets-select"
                          value={selectedSheetTitle}
                          onChange={(e) =>
                            setSelectedSheetTitle(e.target.value)
                          }
                          disabled={isBusy}
                        >
                          {sheetTitles.map((tab) => (
                            <option key={tab} value={tab}>
                              {tab}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="sheets-actions-wrap">
                      {onSyncNow && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleTriggerSyncNow(selectedSpreadsheetId)}
                          disabled={isBusy || isSyncingSheet || !selectedSpreadsheetId}
                        >
                          {isAr
                            ? 'مزامنة الجدول بالكامل (المتجر + المبيعات + المصاريف)'
                            : 'Sync Full Workbook (3 Tabs)'}
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleReadSelectedSheet}
                        disabled={isBusy || !selectedSheetTitle}
                      >
                        {isAr
                          ? 'جلب المنتجات من الورقة المحددة'
                          : 'Load Products from Tab'}
                      </button>

                      <button
                        type="button"
                        className="btn btn-gold-outline"
                        onClick={requestWriteToSelectedSheet}
                        disabled={isBusy || !selectedSheetTitle}
                      >
                        {isAr
                          ? 'تحديث الورقة بالكتالوج الحالي'
                          : 'Sync Catalog to Selected Sheet'}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="sheets-section-desc">
                    {isAr
                      ? 'لا توجد جداول بيانات في Google Drive حالياً. يمكنكِ إنشاء جدول كتالوج جاهز الآن.'
                      : 'No Google Sheets files were found in your Drive. You can create a ready-to-edit catalog spreadsheet below.'}
                  </p>
                )}

                <div className="sheets-actions-wrap">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={requestCreateCatalogSheet}
                    disabled={isBusy}
                  >
                    {isAr
                      ? 'إنشاء جدول كتالوج جديد في Google Drive'
                      : 'Create New Catalog Sheet in Drive'}
                  </button>
                </div>

                {pendingMutation && (
                  <div
                    className="sheets-confirm-card"
                    role="alertdialog"
                    aria-labelledby="sheets-confirm-title"
                  >
                    <h4
                      id="sheets-confirm-title"
                      className="sheets-confirm-title"
                    >
                      {isAr
                        ? 'تأكيد تعديل بيانات Google Drive'
                        : 'Confirm Google Sheets Action'}
                    </h4>
                    <p className="sheets-confirm-text">
                      {pendingMutation.type === 'write-existing'
                        ? isAr
                          ? `هل أنتِ متأكدة من استبدال محتوى الورقة "${pendingMutation.sheetTitle}" في الملف "${pendingMutation.spreadsheetName}" بـ ${pendingMutation.rowCount} منتجات؟`
                          : `Are you sure you want to overwrite the "${pendingMutation.sheetTitle}" tab in "${pendingMutation.spreadsheetName}" with ${pendingMutation.rowCount} catalog rows?`
                        : isAr
                          ? `هل تريدين إنشاء جدول بيانات جديد باسم "${pendingMutation.title}" في Google Drive وتعبئته بـ ${pendingMutation.rowCount} منتجات؟`
                          : `Create a new "${pendingMutation.title}" spreadsheet in your Google Drive populated with ${pendingMutation.rowCount} catalog rows?`}
                    </p>
                    <div className="sheets-actions-wrap">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={executeConfirmedMutation}
                        disabled={isBusy}
                      >
                        {isAr ? 'تأكيد المتابعة' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setPendingMutation(null)}
                        disabled={isBusy}
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* 2) Firebase Firestore Persistence */}
          <section className="sheets-section-card">
            <h3 className="sheets-section-title">
              {isAr
                ? 'حفظ ومزامنة الكتالوج في Firebase Firestore'
                : 'Firebase Firestore Store Sync'}
            </h3>
            <p className="sheets-section-desc">
              {isAr
                ? 'احفظي المنتجات المحمّلة من Google Sheets داخل قاعدة بيانات Firebase لتبقى متاحة وسريعة لجميع الزبائن، مع حفظ قائمة المفضلة والطلبات تلقائياً.'
                : 'Persist the active Google Sheets catalog to Firebase Firestore so storefront products stay synced for all customers alongside saved wishlists and orders.'}
            </p>
            <div className="sheets-actions-wrap">
              {onMigrateAllProductsToCloud && (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isBusy || isMigratingCatalogToCloud}
                  onClick={async () => {
                    setNotice(null);
                    const res = await onMigrateAllProductsToCloud();
                    setNotice({
                      text: isAr ? res.messageAr : res.messageEn,
                      isError: !res.ok,
                    });
                  }}
                >
                  {isMigratingCatalogToCloud
                    ? isAr
                      ? 'جارٍ ترحيل جميع المنتجات للسحابة...'
                      : 'Migrating All Products...'
                    : isAr
                      ? `ترحيل جميع المنتجات للسحابة (${currentPieces.length})`
                      : `Migrate All Products to Cloud (${currentPieces.length})`}
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePublishToFirebase}
                disabled={isBusy || isMigratingCatalogToCloud || currentPieces.length === 0}
              >
                {isAr
                  ? `حفظ الكتالوج في Firebase (${currentPieces.length})`
                  : `Publish Catalog to Firebase (${currentPieces.length})`}
              </button>

              <button
                type="button"
                className="btn btn-gold-outline"
                onClick={handleLoadFromFirebase}
                disabled={isBusy || isMigratingCatalogToCloud}
              >
                {isAr
                  ? 'استرجاع الكتالوج من Firebase'
                  : 'Load Saved Catalog from Firebase'}
              </button>
            </div>
          </section>

          {/* 3) Public CSV URL Fallback / Direct Link */}
          <section className="sheets-section-card">
            <h3 className="sheets-section-title">
              {isAr
                ? 'أو استخدمي رابط Google Sheets العام (CSV)'
                : 'Or Load a Public Google Sheets CSV Link'}
            </h3>
            <p className="sheets-section-desc">
              {isAr
                ? 'الصقي رابط الجدول العام لقراءة المنتجات تلقائياً، أو استعيدي البيانات الاحتياطية للمتجر.'
                : 'Paste any publicly shared Google Sheets URL to fetch rows as CSV, or restore the built-in capsule data.'}
            </p>
            <div className="sheets-input-row">
              <input
                type="url"
                className="sheets-input"
                dir="ltr"
                value={publicCsvUrl}
                onChange={(e) => setPublicCsvUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                aria-label={
                  isAr
                    ? 'رابط جدول Google Sheets العام'
                    : 'Public Google Sheets URL'
                }
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleLoadPublicCsv}
                disabled={isBusy || !publicCsvUrl.trim()}
              >
                {isAr ? 'جلب CSV' : 'Load CSV'}
              </button>
            </div>
            <div>
              <button
                type="button"
                className="filter-reset-btn"
                onClick={() => {
                  onResetCatalog();
                  setNotice({
                    text: isAr
                      ? 'تمت استعادة بيانات الكتالوج الافتراضية.'
                      : 'Restored built-in capsule catalog.',
                  });
                }}
              >
                {isAr
                  ? 'استعادة بيانات المتجر الافتراضية'
                  : 'Restore Built-in Capsule Catalog'}
              </button>
            </div>
          </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
