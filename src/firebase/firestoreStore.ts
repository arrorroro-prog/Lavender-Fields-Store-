import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminNotification,
  capChatMessagesTo50,
  ChallengeSubmission,
  ClientCareMessage,
  ClientCareSenderType,
  ClientCareStatus,
  computeWorkshopSpeedScore,
  FabricOfferStatus,
  FabricSupplyOffer,
  isValidGoogleMeetUrl,
  LiveMeetingSession,
  normalizeGoogleMeetUrl,
  NotificationType,
  SUPPLY_CHAT_MAX_MESSAGES,
  SupplyChatMessage,
  WorkshopSpeedRating,
} from '../data/collaborationEcosystem';
import {
  CAPSULE_PIECES,
  CapsulePiece,
  CategoryFilter,
  COAT_SUBCATEGORIES,
  CoatSubcategory,
  COLOR_MAP,
  ColorId,
  DENIM_CUTS,
  DenimCutId,
  FABRIC_TROUSER_TYPES,
  FabricSpecs,
  FabricTrouserType,
  FabricType,
  OCCASION_OPTIONS,
  OccasionId,
  SEASON_OPTIONS,
  SeasonId,
  SizeLabel,
  TOPS_SUBCATEGORIES,
  TopsSubcategory,
} from '../data/capsule';
import {
  findCanonicalCatalogPiece,
  reconcileCanonicalPiece,
} from '../data/catalogSanitizer';
import {
  DEFAULT_DESIGNERS,
  DesignerProfile,
  normalizeSkuCode,
} from '../data/designersAtelier';
import {
  createDecember2026CleanCycle,
  createEmptyZeroErpCycle,
  createZeroLineSummaries,
  DEFAULT_CONNECTORS_CONFIG,
  ErpConnectorConfig,
  ErpLineId,
  ErpLineSummary,
  ErpModelStockItem,
  ErpMonthCycle,
  EXCHANGE_RATE_OLD_SYP,
  isCorruptedInventoryQuantity,
  isNonProductInventoryRow,
  normalizeToFourLinesSummary,
  OverheadCategory,
  parseMonthKeyParts,
  resolvePrimaryErpLineId,
  SalesModelSlice,
  sanitizeModelsInventoryList,
  sanitizeSalesBreakdownList,
} from '../data/erpSystem';
import {
  hasArabicCharacters,
  isValidStandardizedSku,
  standardizeLegacyOrCustomSku,
} from '../data/skuArchitecture';
import {
  CommunityUserProfile,
  CustomerOrderLineItem,
  CustomerOrderRecord,
  CustomerOrderStatus,
  GOVERNORATE_BY_ID,
  GovernorateShippingRate,
  OrderFulfillmentRecord,
  PublicPartnerPin,
  PublicPartnerRole,
  ShipmentStatus,
  TeamStaffMember,
  UserRole,
  VerificationStatus,
} from '../data/communitySupplyChain';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './client';

export interface StoreCatalogMeta {
  sheetUrl: string;
  spreadsheetId?: string;
  sheetTitle: string;
  productCount: number;
}

export interface OrderLineInput {
  pieceId: string;
  pieceName: string;
  arabicPieceName: string;
  colorId: ColorId;
  size: SizeLabel;
  qty: number;
  unitPrice: number;
}

export interface CreateOrderInput {
  orderNumber: string;
  governorateId?: string;
  governorateName?: string;
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  finalTotal: number;
  whatsappSummary: string;
  items: OrderLineInput[];
}

export interface SavedOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  itemCount: number;
  finalTotal: number;
  createdAtMs: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_COLOR_RE = /^[a-z0-9-]+$/;

function sanitizeDocId(raw: string, fallbackPrefix: string, idx = 0): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '');
  const base = cleaned || `${fallbackPrefix}-${idx + 1}`;
  return base.slice(0, 128);
}

function clampStr(val: string | undefined, fallback: string, maxLen: number): string {
  const clean = (val ?? '').trim() || fallback;
  return clean.slice(0, maxLen);
}

function sanitizeSpecs(specs: FabricSpecs): FabricSpecs {
  return {
    composition: clampStr(specs.composition, 'Atelier Fabric', 240),
    weight: clampStr(specs.weight, 'All-season weight', 160),
    origin: clampStr(specs.origin, 'Lavender Fields Atelier', 160),
    construction: clampStr(specs.construction, 'Tailored finish', 240),
    care: clampStr(specs.care, 'Specialist care', 240),
  };
}

function resolveColorId(raw: string): ColorId {
  if (raw in COLOR_MAP) return raw as ColorId;
  return 'pastel-lavender';
}

const VALID_CATEGORIES: ReadonlySet<Exclude<CategoryFilter, 'All'>> = new Set([
  'Coats & Jackets',
  'Dresses',
  "Women's Sets",
  'Denim',
  'Fabric Trousers',
  'Shirts & Blouses',
  'Skirts',
  'Pajamas & Loungewear',
  'Capsule Editions',
]);

function resolveCategory(
  raw: string,
  nameHint = ''
): Exclude<CategoryFilter, 'All'> {
  if (VALID_CATEGORIES.has(raw as Exclude<CategoryFilter, 'All'>)) {
    return raw as Exclude<CategoryFilter, 'All'>;
  }

  const combined = `${raw} ${nameHint}`.toLowerCase();
  if (combined.includes('بيجاما') || combined.includes('pajama') || combined.includes('lounge')) {
    return 'Pajamas & Loungewear';
  }
  if (combined.includes('فستان') || combined.includes('dress')) {
    return 'Dresses';
  }
  if (combined.includes('طقم') || combined.includes('set') || combined.includes('suit')) {
    return "Women's Sets";
  }
  if (combined.includes('تنور') || combined.includes('skirt')) {
    return 'Skirts';
  }
  if (combined.includes('جينز') || combined.includes('denim') || combined.includes('jean')) {
    return 'Denim';
  }
  if (combined.includes('بنطلون') || combined.includes('بنطال') || combined.includes('trouser')) {
    return 'Fabric Trousers';
  }
  if (combined.includes('بلوز') || combined.includes('قميص') || combined.includes('blouse') || combined.includes('shirt') || combined.includes('silk')) {
    return 'Shirts & Blouses';
  }
  if (combined.includes('جاكيت') || combined.includes('كبوت') || combined.includes('معطف') || combined.includes('بليزر') || combined.includes('coat') || combined.includes('jacket') || combined.includes('blazer') || raw === 'Outerwear & Tailoring') {
    return 'Coats & Jackets';
  }
  if (raw === 'Silk & Knitwear') {
    return 'Capsule Editions';
  }
  return 'Capsule Editions';
}

function resolveFabric(raw: string): Exclude<FabricType, 'all'> {
  if (raw === 'merino' || raw === 'virgin-wool' || raw === 'silk') {
    return raw;
  }
  return 'virgin-wool';
}

const VALID_DENIM_CUT_SET = new Set<string>(DENIM_CUTS.map((c) => c.id));
const VALID_FABRIC_TROUSER_SET = new Set<string>(
  FABRIC_TROUSER_TYPES.map((f) => f.id)
);
const VALID_TOPS_SUBCATEGORY_SET = new Set<string>(
  TOPS_SUBCATEGORIES.map((t) => t.id)
);
const VALID_COAT_SUBCATEGORY_SET = new Set<string>(
  COAT_SUBCATEGORIES.map((c) => c.id)
);
const VALID_SEASON_SET = new Set<string>(SEASON_OPTIONS.map((s) => s.id));
const VALID_OCCASION_SET = new Set<string>(OCCASION_OPTIONS.map((o) => o.id));

export async function isStoreAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const adminPath = `admins/${user.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) return true;
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    if (userSnap.exists()) {
      const userData = userSnap.data();
      if (
        userData.role === 'super_admin' &&
        userData.verificationStatus === 'verified'
      ) {
        return true;
      }
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export async function ensureSuperAdminRecords(
  user: User | null
): Promise<boolean> {
  if (!user || !user.emailVerified || !user.email) return false;
  const isBootstrap =
    user.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
  if (!isBootstrap) {
    return isStoreAdmin(user);
  }

  const displayName = clampStr(
    user.displayName ?? undefined,
    'Lavender Fields Super Admin',
    160
  );
  const cleanEmail = user.email.trim().slice(0, 160);
  const adminRef = doc(db, 'admins', user.uid);
  const userRef = doc(db, 'users', user.uid);

  try {
    const adminSnap = await getDoc(adminRef);
    if (adminSnap.exists()) {
      await updateDoc(adminRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(adminRef, {
        uid: user.uid,
        email: cleanEmail,
        displayName,
        role: 'super_admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        fullName: displayName,
        role: 'super_admin',
        verificationStatus: 'verified',
        verifiedBy: user.uid,
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        email: cleanEmail,
        fullName: displayName,
        phone: '+963900000000',
        role: 'super_admin',
        verificationStatus: 'verified',
        governorate: 'latakia',
        lat: 35.5317,
        lng: 35.7901,
        specialty: 'Storefront Super Administration',
        verifiedBy: user.uid,
        verifiedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
  }
}

export async function loadFirestoreCatalog(): Promise<CapsulePiece[] | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(200)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const docs = snap.docs
      .map((docSnap) => ({ id: docSnap.id, data: docSnap.data() }))
      .sort((a, b) => {
        const orderA =
          typeof a.data.sortOrder === 'number' ? a.data.sortOrder : 999;
        const orderB =
          typeof b.data.sortOrder === 'number' ? b.data.sortOrder : 999;
        return orderA - orderB;
      });

    const pieces: CapsulePiece[] = docs.map(({ id, data }) => {
      const resolvedCategory = resolveCategory(
        String(data.category ?? ''),
        `${String(data.name ?? '')} ${String(data.arabicName ?? '')}`
      );
      const fallback = findCanonicalCatalogPiece({
        id: typeof data.id === 'string' ? data.id : id,
        code: typeof data.code === 'string' ? data.code : undefined,
        name: typeof data.name === 'string' ? data.name : undefined,
        arabicName: typeof data.arabicName === 'string' ? data.arabicName : undefined,
        category: resolvedCategory,
      });
      const rawColors = Array.isArray(data.availableColors)
        ? data.availableColors
            .filter((c): c is string => typeof c === 'string')
            .map(resolveColorId)
        : [];
      const availableColors =
        rawColors.length > 0
          ? Array.from(new Set(rawColors))
          : (fallback?.availableColors ?? ['pastel-lavender']);
      const defaultColor = resolveColorId(
        typeof data.defaultColor === 'string'
          ? data.defaultColor
          : availableColors[0]
      );

      return reconcileCanonicalPiece({
        id: typeof data.id === 'string' ? data.id : id,
        code:
          typeof data.code === 'string' && data.code.trim()
            ? data.code
            : (fallback?.code ?? id.toUpperCase()),
        name:
          typeof data.name === 'string' && data.name.trim()
            ? data.name
            : (fallback?.name ?? id),
        arabicName:
          typeof data.arabicName === 'string' && data.arabicName.trim()
            ? data.arabicName
            : (fallback?.arabicName ?? id),
        price:
          typeof data.price === 'number' && data.price > 0
            ? data.price
            : (fallback?.price ?? 95),
        category: resolvedCategory,
        fabricType: resolveFabric(String(data.fabricType ?? '')),
        ...(data.denimSubcategory === 'jeans' || data.denimSubcategory === 'denim-skirts'
          ? { denimSubcategory: data.denimSubcategory }
          : {}),
        ...(typeof data.denimCut === 'string' && VALID_DENIM_CUT_SET.has(data.denimCut)
          ? { denimCut: data.denimCut as DenimCutId }
          : {}),
        ...(typeof data.fabricTrouserType === 'string' &&
        VALID_FABRIC_TROUSER_SET.has(data.fabricTrouserType)
          ? { fabricTrouserType: data.fabricTrouserType as FabricTrouserType }
          : {}),
        ...(typeof data.topSubcategory === 'string' &&
        VALID_TOPS_SUBCATEGORY_SET.has(data.topSubcategory)
          ? { topSubcategory: data.topSubcategory as TopsSubcategory }
          : {}),
        ...(typeof data.coatSubcategory === 'string' &&
        VALID_COAT_SUBCATEGORY_SET.has(data.coatSubcategory)
          ? { coatSubcategory: data.coatSubcategory as CoatSubcategory }
          : {}),
        ...(typeof data.season === 'string' && VALID_SEASON_SET.has(data.season)
          ? { season: data.season as SeasonId }
          : {}),
        ...(typeof data.occasion === 'string' && VALID_OCCASION_SET.has(data.occasion)
          ? { occasion: data.occasion as OccasionId }
          : {}),
        tagline: typeof data.tagline === 'string' ? data.tagline : (fallback?.tagline ?? ''),
        arabicTagline:
          typeof data.arabicTagline === 'string'
            ? data.arabicTagline
            : (fallback?.arabicTagline ?? ''),
        image:
          typeof data.image === 'string' && data.image.trim() !== ''
            ? data.image
            : fallback?.image,
        imageAlt:
          typeof data.imageAlt === 'string'
            ? data.imageAlt
            : String(data.name ?? fallback?.name ?? id),
        arabicImageAlt:
          typeof data.arabicImageAlt === 'string'
            ? data.arabicImageAlt
            : String(data.arabicName ?? fallback?.arabicName ?? id),
        atelierPlate:
          data.atelierPlate === 'belgravia' || data.atelierPlate === 'solace'
            ? data.atelierPlate
            : fallback?.atelierPlate,
        defaultColor,
        availableColors,
        specs: (data.specs as FabricSpecs) ?? fallback?.specs ?? sanitizeSpecs({
          composition: '',
          weight: '',
          origin: '',
          construction: '',
          care: '',
        }),
        arabicSpecs:
          (data.arabicSpecs as FabricSpecs) ??
          fallback?.arabicSpecs ??
          sanitizeSpecs({
            composition: '',
            weight: '',
            origin: '',
            construction: '',
            care: '',
          }),
      });
    });

    const dedupedById = new Map<string, CapsulePiece>();
    const seenSkus = new Set<string>();
    for (const piece of pieces) {
      if (
        hasArabicCharacters(piece.code) ||
        isNonProductInventoryRow(
          piece.code,
          `${piece.arabicName ?? ''} ${piece.name ?? ''}`
        )
      ) {
        continue;
      }
      const normSku = normalizeSkuCode(piece.code);
      if (dedupedById.has(piece.id) || (normSku && seenSkus.has(normSku))) {
        continue;
      }
      dedupedById.set(piece.id, piece);
      if (normSku) seenSkus.add(normSku);
    }

    const cleanPieces = Array.from(dedupedById.values());
    return cleanPieces.length > 0 ? cleanPieces : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadFirestoreStoreMeta(): Promise<StoreCatalogMeta | null> {
  const path = 'storeMeta/catalogSync';
  try {
    const snap = await getDoc(doc(db, 'storeMeta', 'catalogSync'));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.sheetUrl !== 'string') return null;
    return {
      sheetUrl: data.sheetUrl,
      spreadsheetId:
        typeof data.spreadsheetId === 'string' ? data.spreadsheetId : undefined,
      sheetTitle:
        typeof data.sheetTitle === 'string' ? data.sheetTitle : 'Catalog',
      productCount:
        typeof data.productCount === 'number' ? data.productCount : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function publishCatalogToFirestore(
  pieces: CapsulePiece[],
  meta: StoreCatalogMeta
): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified Google account required to sync Firebase catalog.');
  }

  const admin = await isStoreAdmin(user);
  if (!admin) {
    throw new Error('Only the store administrator account can publish catalog changes to Firebase.');
  }

  const productsPath = 'products';
  const existingIds = new Set<string>();
  try {
    const existingSnap = await getDocs(query(collection(db, productsPath), limit(100)));
    existingSnap.forEach((docSnap) => existingIds.add(docSnap.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, productsPath);
  }

  const batch = writeBatch(db);
  const incomingIds = new Set<string>();
  const cappedPieces = pieces.slice(0, 100);

  cappedPieces.forEach((piece, idx) => {
    const docId = sanitizeDocId(piece.id, 'piece', idx);
    incomingIds.add(docId);

    const availableColors = Array.from(
      new Set(
        piece.availableColors
          .filter((c) => VALID_COLOR_RE.test(c))
          .map((c) => c.slice(0, 40))
      )
    ).slice(0, 16);
    if (availableColors.length === 0) {
      availableColors.push('pastel-lavender');
    }

    const defaultColor = VALID_COLOR_RE.test(piece.defaultColor)
      ? piece.defaultColor.slice(0, 40)
      : availableColors[0];

    const standardizedCode = standardizeLegacyOrCustomSku(piece.code, {
      id: piece.id,
      categoryEn: `${piece.category} ${piece.name}`,
    });

    const basePayload: Record<string, unknown> = {
      code: clampStr(standardizedCode, `LF-WL-OVC-NY-01-M`, 32),
      name: clampStr(piece.name, docId, 160),
      arabicName: clampStr(piece.arabicName, piece.name || docId, 160),
      price: Number.isFinite(piece.price) && piece.price > 0 ? Math.min(piece.price, 100000) : 10,
      category: resolveCategory(piece.category, `${piece.name} ${piece.arabicName}`),
      fabricType: resolveFabric(piece.fabricType),
      tagline: clampStr(piece.tagline, piece.name || docId, 400),
      arabicTagline: clampStr(piece.arabicTagline, piece.arabicName || docId, 400),
      imageAlt: clampStr(piece.imageAlt, piece.name || docId, 300),
      arabicImageAlt: clampStr(piece.arabicImageAlt, piece.arabicName || docId, 300),
      defaultColor,
      availableColors,
      specs: sanitizeSpecs(piece.specs),
      arabicSpecs: sanitizeSpecs(piece.arabicSpecs),
      source: 'google-sheets',
      isActive: true,
      sortOrder: idx,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    if (
      piece.image &&
      piece.image.trim().length > 0 &&
      !piece.image.trim().startsWith('data:') &&
      piece.image.trim().length <= 1000
    ) {
      basePayload.image = piece.image.trim();
    }
    if (piece.denimSubcategory === 'jeans' || piece.denimSubcategory === 'denim-skirts') {
      basePayload.denimSubcategory = piece.denimSubcategory;
    }
    if (piece.denimCut && VALID_DENIM_CUT_SET.has(piece.denimCut)) {
      basePayload.denimCut = piece.denimCut;
    }
    if (
      piece.fabricTrouserType &&
      VALID_FABRIC_TROUSER_SET.has(piece.fabricTrouserType)
    ) {
      basePayload.fabricTrouserType = piece.fabricTrouserType;
    }
    if (
      piece.topSubcategory &&
      VALID_TOPS_SUBCATEGORY_SET.has(piece.topSubcategory)
    ) {
      basePayload.topSubcategory = piece.topSubcategory;
    }
    if (
      piece.coatSubcategory &&
      VALID_COAT_SUBCATEGORY_SET.has(piece.coatSubcategory)
    ) {
      basePayload.coatSubcategory = piece.coatSubcategory;
    }
    if (piece.season && VALID_SEASON_SET.has(piece.season)) {
      basePayload.season = piece.season;
    }
    if (piece.occasion && VALID_OCCASION_SET.has(piece.occasion)) {
      basePayload.occasion = piece.occasion;
    }
    if (piece.atelierPlate === 'belgravia' || piece.atelierPlate === 'solace') {
      basePayload.atelierPlate = piece.atelierPlate;
    }

    const productRef = doc(db, productsPath, docId);
    if (existingIds.has(docId)) {
      batch.update(productRef, basePayload);
    } else {
      batch.set(productRef, {
        id: docId,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
  });

  for (const staleId of existingIds) {
    if (!incomingIds.has(staleId)) {
      batch.update(doc(db, productsPath, staleId), {
        isActive: false,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
  }

  const metaRef = doc(db, 'storeMeta', 'catalogSync');
  const metaPayload: Record<string, unknown> = {
    sheetUrl: clampStr(meta.sheetUrl, 'https://docs.google.com/spreadsheets', 500),
    sheetTitle: clampStr(meta.sheetTitle, 'Catalog', 160),
    productCount: cappedPieces.length,
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };
  if (meta.spreadsheetId && meta.spreadsheetId.trim()) {
    metaPayload.spreadsheetId = meta.spreadsheetId.trim().slice(0, 128);
  }
  batch.set(metaRef, metaPayload, { merge: true });

  try {
    await batch.commit();
    return cappedPieces.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, productsPath);
  }
}

export interface BatchCatalogMigrationResult {
  count: number;
  createdCount: number;
  updatedCount: number;
}

export async function migrateAllCatalogProductsToFirestore(
  pieces: CapsulePiece[]
): Promise<BatchCatalogMigrationResult> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified Google account required to migrate products to Firebase Firestore.');
  }

  const admin = await isStoreAdmin(user);
  if (!admin) {
    throw new Error('Only the verified store administrator account can migrate products to Firebase.');
  }

  await ensureSuperAdminRecords(user).catch(() => false);

  const productsPath = 'products';
  const existingIds = new Set<string>();
  const staleOrDirtyDocIds = new Set<string>();
  try {
    const existingSnap = await getDocs(query(collection(db, productsPath), limit(300)));
    existingSnap.forEach((docSnap) => {
      existingIds.add(docSnap.id);
      const data = docSnap.data();
      const rawCode = typeof data.code === 'string' ? data.code : '';
      const rawName = `${typeof data.arabicName === 'string' ? data.arabicName : ''} ${typeof data.name === 'string' ? data.name : ''}`;
      if (hasArabicCharacters(rawCode) || isNonProductInventoryRow(rawCode, rawName)) {
        staleOrDirtyDocIds.add(docSnap.id);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, productsPath);
  }

  // Deduplicate by sanitized docId and standardized SKU, and exclude non-product or Arabic-SKU rows
  const dedupedPieces: { docId: string; piece: CapsulePiece }[] = [];
  const seenDocIds = new Set<string>();
  const seenSkus = new Set<string>();
  pieces.forEach((rawPiece, idx) => {
    if (
      hasArabicCharacters(rawPiece.code) ||
      isNonProductInventoryRow(
        rawPiece.code,
        `${rawPiece.arabicName ?? ''} ${rawPiece.name ?? ''}`
      )
    ) {
      return;
    }
    const standardizedCode = standardizeLegacyOrCustomSku(rawPiece.code, {
      id: rawPiece.id,
      categoryEn: `${rawPiece.category} ${rawPiece.name}`,
    });
    const docId = sanitizeDocId(rawPiece.id, 'piece', idx);
    if (seenDocIds.has(docId) || seenSkus.has(standardizedCode)) return;
    seenDocIds.add(docId);
    seenSkus.add(standardizedCode);
    dedupedPieces.push({
      docId,
      piece: {
        ...rawPiece,
        code: standardizedCode,
      },
    });
  });

  const cappedEntries = dedupedPieces.slice(0, 250);
  let createdCount = 0;
  let updatedCount = 0;

  // Chunk writes into batches of 400 operations (strictly under Firestore's 500-op batch ceiling)
  const CHUNK_SIZE = 400;
  let currentBatch = writeBatch(db);
  let opsInBatch = 0;

  const commitBatchIfNeeded = async (force = false) => {
    if (opsInBatch === 0) return;
    if (force || opsInBatch >= CHUNK_SIZE) {
      try {
        await currentBatch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, productsPath);
      }
      currentBatch = writeBatch(db);
      opsInBatch = 0;
    }
  };

  for (const dirtyDocId of staleOrDirtyDocIds) {
    if (!seenDocIds.has(dirtyDocId)) {
      currentBatch.delete(doc(db, productsPath, dirtyDocId));
      opsInBatch += 1;
      await commitBatchIfNeeded(false);
    }
  }

  for (let idx = 0; idx < cappedEntries.length; idx += 1) {
    const { docId, piece } = cappedEntries[idx];
    const availableColors = Array.from(
      new Set(
        piece.availableColors
          .filter((c) => VALID_COLOR_RE.test(c))
          .map((c) => c.slice(0, 40))
      )
    ).slice(0, 16);
    if (availableColors.length === 0) {
      availableColors.push('pastel-lavender');
    }

    const defaultColor = VALID_COLOR_RE.test(piece.defaultColor)
      ? piece.defaultColor.slice(0, 40)
      : availableColors[0];

    const basePayload: Record<string, unknown> = {
      code: clampStr(piece.code, `LF-WL-OVC-NY-01-M`, 32),
      name: clampStr(piece.name, docId, 160),
      arabicName: clampStr(piece.arabicName, piece.name || docId, 160),
      price: Number.isFinite(piece.price) && piece.price > 0 ? Math.min(piece.price, 100000) : 10,
      category: resolveCategory(piece.category, `${piece.name} ${piece.arabicName}`),
      fabricType: resolveFabric(piece.fabricType),
      tagline: clampStr(piece.tagline, piece.name || docId, 400),
      arabicTagline: clampStr(piece.arabicTagline, piece.arabicName || docId, 400),
      imageAlt: clampStr(piece.imageAlt, piece.name || docId, 300),
      arabicImageAlt: clampStr(piece.arabicImageAlt, piece.arabicName || docId, 300),
      defaultColor,
      availableColors,
      specs: sanitizeSpecs(piece.specs),
      arabicSpecs: sanitizeSpecs(piece.arabicSpecs),
      source: 'capsule',
      isActive: true,
      sortOrder: Math.min(idx, 1000),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    const trimmedImg = piece.image?.trim() ?? '';
    if (
      trimmedImg.length > 0 &&
      !trimmedImg.startsWith('data:') &&
      !trimmedImg.startsWith('blob:') &&
      trimmedImg.length <= 1000
    ) {
      basePayload.image = trimmedImg;
    }
    if (piece.denimSubcategory === 'jeans' || piece.denimSubcategory === 'denim-skirts') {
      basePayload.denimSubcategory = piece.denimSubcategory;
    }
    if (piece.denimCut && VALID_DENIM_CUT_SET.has(piece.denimCut)) {
      basePayload.denimCut = piece.denimCut;
    }
    if (
      piece.fabricTrouserType &&
      VALID_FABRIC_TROUSER_SET.has(piece.fabricTrouserType)
    ) {
      basePayload.fabricTrouserType = piece.fabricTrouserType;
    }
    if (
      piece.topSubcategory &&
      VALID_TOPS_SUBCATEGORY_SET.has(piece.topSubcategory)
    ) {
      basePayload.topSubcategory = piece.topSubcategory;
    }
    if (
      piece.coatSubcategory &&
      VALID_COAT_SUBCATEGORY_SET.has(piece.coatSubcategory)
    ) {
      basePayload.coatSubcategory = piece.coatSubcategory;
    }
    if (piece.season && VALID_SEASON_SET.has(piece.season)) {
      basePayload.season = piece.season;
    }
    if (piece.occasion && VALID_OCCASION_SET.has(piece.occasion)) {
      basePayload.occasion = piece.occasion;
    }
    if (piece.atelierPlate === 'belgravia' || piece.atelierPlate === 'solace') {
      basePayload.atelierPlate = piece.atelierPlate;
    }

    const productRef = doc(db, productsPath, docId);
    if (existingIds.has(docId)) {
      currentBatch.update(productRef, basePayload);
      updatedCount += 1;
    } else {
      currentBatch.set(productRef, {
        id: docId,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
      createdCount += 1;
    }
    opsInBatch += 1;
    await commitBatchIfNeeded(false);
  }

  const metaRef = doc(db, 'storeMeta', 'catalogSync');
  currentBatch.set(
    metaRef,
    {
      sheetUrl: 'firestore://products',
      sheetTitle: 'Lavender Fields Cloud Catalog',
      productCount: cappedEntries.length,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  opsInBatch += 1;

  await commitBatchIfNeeded(true);

  return {
    count: cappedEntries.length,
    createdCount,
    updatedCount,
  };
}

export async function upsertSingleProductInFirestore(
  piece: CapsulePiece,
  sortOrder = 0
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(piece.id, 'piece', sortOrder);
  const availableColors = Array.from(
    new Set(
      piece.availableColors
        .filter((c) => VALID_COLOR_RE.test(c))
        .map((c) => c.slice(0, 40))
    )
  ).slice(0, 16);
  if (availableColors.length === 0) {
    availableColors.push('pastel-lavender');
  }
  const defaultColor = VALID_COLOR_RE.test(piece.defaultColor)
    ? piece.defaultColor.slice(0, 40)
    : availableColors[0];

  const standardizedCode = standardizeLegacyOrCustomSku(piece.code, {
    id: piece.id,
    categoryEn: `${piece.category} ${piece.name}`,
  });

  const basePayload: Record<string, unknown> = {
    code: clampStr(standardizedCode, `LF-WL-OVC-NY-01-M`, 32),
    name: clampStr(piece.name, docId, 160),
    arabicName: clampStr(piece.arabicName, piece.name || docId, 160),
    price: Number.isFinite(piece.price) && piece.price > 0 ? Math.min(piece.price, 100000) : 10,
    category: resolveCategory(piece.category, `${piece.name} ${piece.arabicName}`),
    fabricType: resolveFabric(piece.fabricType),
    tagline: clampStr(piece.tagline, piece.name || docId, 400),
    arabicTagline: clampStr(piece.arabicTagline, piece.arabicName || docId, 400),
    imageAlt: clampStr(piece.imageAlt, piece.name || docId, 300),
    arabicImageAlt: clampStr(piece.arabicImageAlt, piece.arabicName || docId, 300),
    defaultColor,
    availableColors,
    specs: sanitizeSpecs(piece.specs),
    arabicSpecs: sanitizeSpecs(piece.arabicSpecs),
    source: 'capsule',
    isActive: true,
    sortOrder: Math.max(0, Math.min(sortOrder, 1000)),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };

  if (
    piece.image &&
    piece.image.trim().length > 0 &&
    !piece.image.trim().startsWith('data:') &&
    piece.image.trim().length <= 1000
  ) {
    basePayload.image = piece.image.trim();
  }
  if (piece.denimSubcategory === 'jeans' || piece.denimSubcategory === 'denim-skirts') {
    basePayload.denimSubcategory = piece.denimSubcategory;
  }
  if (piece.denimCut && VALID_DENIM_CUT_SET.has(piece.denimCut)) {
    basePayload.denimCut = piece.denimCut;
  }
  if (
    piece.fabricTrouserType &&
    VALID_FABRIC_TROUSER_SET.has(piece.fabricTrouserType)
  ) {
    basePayload.fabricTrouserType = piece.fabricTrouserType;
  }
  if (
    piece.topSubcategory &&
    VALID_TOPS_SUBCATEGORY_SET.has(piece.topSubcategory)
  ) {
    basePayload.topSubcategory = piece.topSubcategory;
  }
  if (
    piece.coatSubcategory &&
    VALID_COAT_SUBCATEGORY_SET.has(piece.coatSubcategory)
  ) {
    basePayload.coatSubcategory = piece.coatSubcategory;
  }
  if (piece.season && VALID_SEASON_SET.has(piece.season)) {
    basePayload.season = piece.season;
  }
  if (piece.occasion && VALID_OCCASION_SET.has(piece.occasion)) {
    basePayload.occasion = piece.occasion;
  }

  const ref = doc(db, 'products', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        id: docId,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    // Clear any deleted tombstone in storefrontMedia if this product was previously deleted
    const mediaRef = doc(db, 'storefrontMedia', docId);
    const mediaSnap = await getDoc(mediaRef).catch(() => null);
    if (mediaSnap && mediaSnap.exists() && mediaSnap.data().kind === 'product') {
      await deleteDoc(mediaRef).catch(() => {});
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${docId}`);
  }
}

export async function deleteProductFromFirestore(pieceId: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(pieceId, 'piece');
  const ref = doc(db, 'products', docId);
  try {
    await deleteDoc(ref).catch(() => {});
    await markStorefrontProductDeleted(docId, true);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${docId}`);
  }
}

export async function loadStorefrontMediaOverrides(): Promise<{
  lookPhotos: Record<string, string>;
  deletedIds: string[];
}> {
  const path = 'storefrontMedia';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const lookPhotos: Record<string, string> = {};
    const deletedIds: string[] = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const targetId = typeof data.id === 'string' ? data.id : docSnap.id;
      if (
        data.kind === 'look' &&
        data.isDeleted === false &&
        typeof data.imageUrl === 'string' &&
        data.imageUrl.trim().length > 0
      ) {
        lookPhotos[targetId] = data.imageUrl.trim();
      } else if (data.kind === 'product' && data.isDeleted === true) {
        deletedIds.push(targetId);
      }
    });

    return { lookPhotos, deletedIds };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStorefrontLookPhoto(
  lookId: string,
  imageUrl: string
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(lookId, 'look');
  const cleanUrl = imageUrl.trim();
  if (!cleanUrl || cleanUrl.startsWith('data:') || cleanUrl.length > 1000) {
    return false;
  }

  const ref = doc(db, 'storefrontMedia', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        imageUrl: cleanUrl,
        isDeleted: false,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        kind: 'look',
        imageUrl: cleanUrl,
        isDeleted: false,
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `storefrontMedia/${docId}`);
  }
}

export async function markStorefrontProductDeleted(
  pieceId: string,
  isDeleted: boolean
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(pieceId, 'piece');
  const ref = doc(db, 'storefrontMedia', docId);
  try {
    if (!isDeleted) {
      await deleteDoc(ref).catch(() => {});
      return true;
    }
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        isDeleted: true,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        kind: 'product',
        isDeleted: true,
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `storefrontMedia/${docId}`);
  }
}

export async function loadUserWishlist(uid: string): Promise<string[] | null> {
  if (!VALID_ID_RE.test(uid)) return null;
  const path = `users/${uid}/wishlists/default`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'wishlists', 'default'));
    if (!snap.exists()) return null;
    const raw = snap.data().pieceIds;
    if (!Array.isArray(raw)) return [];
    return raw.filter((id): id is string => typeof id === 'string').slice(0, 40);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserWishlist(
  uid: string,
  pieceIds: string[]
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return;
  }
  if (!VALID_ID_RE.test(uid)) return;

  const sanitizedIds = Array.from(
    new Set(
      pieceIds
        .filter((id) => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 128))
    )
  ).slice(0, 40);

  const path = `users/${uid}/wishlists/default`;
  const ref = doc(db, 'users', uid, 'wishlists', 'default');

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        pieceIds: sanitizedIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        pieceIds: sanitizedIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveOrderToFirestore(
  input: CreateOrderInput
): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) {
    return null;
  }
  if (input.items.length === 0) return null;

  const orderId = sanitizeDocId(
    `${input.orderNumber}-${Date.now().toString(36)}`,
    'order'
  );
  const orderRef = doc(db, 'orders', orderId);
  const batch = writeBatch(db);

  batch.set(orderRef, {
    orderNumber: sanitizeDocId(input.orderNumber, 'LF').slice(0, 40),
    userId: user.uid,
    customerEmail: user.email.slice(0, 160),
    status: 'submitted',
    ...(input.governorateId ? { governorateId: input.governorateId.slice(0, 48) } : {}),
    ...(input.governorateName ? { governorateName: input.governorateName.slice(0, 80) } : {}),
    itemCount: Math.min(Math.max(1, input.itemCount), 100),
    subtotal: Math.max(0, input.subtotal),
    discountAmount: Math.max(0, input.discountAmount),
    shippingCost: Math.max(0, input.shippingCost),
    finalTotal: Math.max(0, input.finalTotal),
    whatsappSummary: clampStr(input.whatsappSummary, input.orderNumber, 2000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  input.items.slice(0, 50).forEach((item, idx) => {
    const itemId = sanitizeDocId(`item-${idx + 1}-${item.pieceId}`, 'item', idx);
    const itemRef = doc(db, 'orders', orderId, 'items', itemId);
    batch.set(itemRef, {
      pieceId: sanitizeDocId(item.pieceId, 'piece', idx),
      pieceName: clampStr(item.pieceName, item.pieceId, 160),
      arabicPieceName: clampStr(item.arabicPieceName, item.pieceName, 160),
      colorId: VALID_COLOR_RE.test(item.colorId)
        ? item.colorId.slice(0, 40)
        : 'pastel-lavender',
      size: item.size,
      qty: Math.min(Math.max(1, item.qty), 50),
      unitPrice: Math.max(0.01, item.unitPrice),
    });
  });

  try {
    await batch.commit();
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function loadUserOrders(uid: string): Promise<SavedOrderSummary[]> {
  if (!VALID_ID_RE.test(uid)) return [];
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          orderNumber:
            typeof data.orderNumber === 'string' ? data.orderNumber : d.id,
          status: typeof data.status === 'string' ? data.status : 'submitted',
          itemCount: typeof data.itemCount === 'number' ? data.itemCount : 1,
          finalTotal: typeof data.finalTotal === 'number' ? data.finalTotal : 0,
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

const LEGACY_PLACEHOLDER_DESIGNER_IDS = new Set([
  'designer-layla-almansour',
  'designer-nour-alshihabi',
  'designer-sara-alhusseini',
]);

export async function loadFirestoreDesigners(): Promise<DesignerProfile[] | null> {
  const path = 'designers';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const mapped = snap.docs
      .filter((docSnap) => !LEGACY_PLACEHOLDER_DESIGNER_IDS.has(docSnap.id))
      .map((docSnap, idx) => {
        const data = docSnap.data();
        const fallback = DEFAULT_DESIGNERS.find((d) => d.id === docSnap.id);
        const linkedCodes = Array.isArray(data.linkedCodes)
          ? data.linkedCodes
              .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
              .map(normalizeSkuCode)
              .slice(0, 40)
          : (fallback?.linkedCodes ?? []);

        return {
          id: typeof data.id === 'string' ? data.id : docSnap.id,
          name: typeof data.name === 'string' ? data.name : docSnap.id,
          arabicName:
            typeof data.arabicName === 'string' ? data.arabicName : docSnap.id,
          specialty:
            typeof data.specialty === 'string' ? data.specialty : '',
          arabicSpecialty:
            typeof data.arabicSpecialty === 'string' ? data.arabicSpecialty : '',
          bio: typeof data.bio === 'string' ? data.bio : '',
          arabicBio:
            typeof data.arabicBio === 'string' ? data.arabicBio : '',
          monogram:
            typeof data.monogram === 'string' ? data.monogram : 'L·F',
          image:
            typeof data.image === 'string' && data.image.trim().length > 0
              ? data.image.trim()
              : fallback?.image,
          linkedCodes,
          isActive: Boolean(data.isActive),
          sortOrder:
            typeof data.sortOrder === 'number' ? data.sortOrder : idx,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return mapped.length > 0 ? mapped : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertDesignerInFirestore(
  designer: DesignerProfile
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(designer.id, 'designer');
  const linkedCodes = Array.from(
    new Set(
      designer.linkedCodes
        .map(normalizeSkuCode)
        .filter((c) => c.length >= 1 && c.length <= 32)
    )
  ).slice(0, 40);

  const payload: Record<string, unknown> = {
    name: clampStr(designer.name, docId, 160),
    arabicName: clampStr(designer.arabicName, designer.name || docId, 160),
    specialty: clampStr(designer.specialty, 'Atelier Couturier', 160),
    arabicSpecialty: clampStr(
      designer.arabicSpecialty,
      designer.specialty || 'مصممة أزياء',
      160
    ),
    bio: clampStr(designer.bio, designer.specialty || docId, 600),
    arabicBio: clampStr(designer.arabicBio, designer.arabicSpecialty || docId, 600),
    monogram: clampStr(designer.monogram, 'L·F', 16),
    linkedCodes,
    isActive: designer.isActive !== false,
    sortOrder: Math.max(0, Math.min(Math.round(designer.sortOrder || 0), 500)),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };

  if (
    designer.image &&
    designer.image.trim().length > 0 &&
    !designer.image.trim().startsWith('data:') &&
    designer.image.trim().length <= 500
  ) {
    payload.image = designer.image.trim();
  }

  const ref = doc(db, 'designers', docId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: docId,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `designers/${docId}`);
  }
}

export async function deleteDesignerFromFirestore(
  designerId: string
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const docId = sanitizeDocId(designerId, 'designer');
  const ref = doc(db, 'designers', docId);
  try {
    await deleteDoc(ref);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `designers/${docId}`);
  }
}

function sanitizeErpLine(line: ErpLineSummary): ErpLineSummary {
  const lineId: ErpLineId = resolvePrimaryErpLineId(line.lineId);
  const meters = Math.max(0, Math.round(Number(line.meters) || 0));
  const directCostUsd = Math.max(
    0,
    Math.round((Number(line.directCostUsd) || 0) * 100) / 100
  );
  const pricePerMeterUsd =
    typeof line.pricePerMeterUsd === 'number' &&
    Number.isFinite(line.pricePerMeterUsd) &&
    line.pricePerMeterUsd >= 0
      ? Math.min(100000, Math.round(line.pricePerMeterUsd * 100) / 100)
      : meters > 0 && directCostUsd > 0
        ? Math.round((directCostUsd / meters) * 100) / 100
        : 0;
  return {
    lineId,
    rolls: Math.max(0, Math.round(Number(line.rolls) || 0)),
    meters,
    pricePerMeterUsd,
    producedUnits: Math.max(0, Math.round(Number(line.producedUnits) || 0)),
    directCostUsd,
    fixedOverheadUsd: Math.max(
      0,
      Math.round((Number(line.fixedOverheadUsd) || 0) * 100) / 100
    ),
    soldUnits: Math.max(0, Math.round(Number(line.soldUnits) || 0)),
    realizedSalesUsd: Math.max(
      0,
      Math.round((Number(line.realizedSalesUsd) || 0) * 100) / 100
    ),
    uncollectedUsd: Math.max(
      0,
      Math.round((Number(line.uncollectedUsd) || 0) * 100) / 100
    ),
    remainingStockValueUsd: Math.max(
      0,
      Math.round((Number(line.remainingStockValueUsd) || 0) * 100) / 100
    ),
    targetWholesaleProfitUsd: Math.max(
      0,
      Math.round((Number(line.targetWholesaleProfitUsd) || 0) * 100) / 100
    ),
    targetRetailProfitUsd: Math.max(
      0,
      Math.round((Number(line.targetRetailProfitUsd) || 0) * 100) / 100
    ),
  };
}

export const MONTHLY_CYCLES_COLLECTION = 'monthly_cycles';
export const LEGACY_PRODUCTION_CYCLES_COLLECTION = 'production_cycles';
export const PRODUCTION_CYCLES_COLLECTION = MONTHLY_CYCLES_COLLECTION;

function sanitizeErpModelItem(item: ErpModelStockItem): ErpModelStockItem {
  const validLineIds: ReadonlySet<string> = new Set([
    'jeans',
    'wool',
    'velvet',
    'tops',
    'coats',
  ]);
  const lineId: ErpLineId = validLineIds.has(item.lineId)
    ? item.lineId
    : 'wool';
  const rawSku = String(item.sku ?? '').trim();
  const resolvedSku = hasArabicCharacters(rawSku)
    ? rawSku
    : standardizeLegacyOrCustomSku(rawSku, {
        lineId,
        categoryEn: `${item.categoryEn ?? ''} ${item.nameEn ?? ''}`,
      });

  const cleaned: ErpModelStockItem = {
    sku: clampStr(resolvedSku, 'LF-WL-OVC-NY-01-M', 32),
    nameAr: clampStr(item.nameAr, resolvedSku, 160),
    nameEn: clampStr(item.nameEn, resolvedSku, 160),
    lineId,
    categoryEn: clampStr(item.categoryEn, 'Atelier', 80),
    fabricEn: clampStr(item.fabricEn, 'Winter Blend', 120),
    fabricAr: clampStr(item.fabricAr, 'قماش شتوي', 120),
    sizeSummary: clampStr(item.sizeSummary, 'S-XL', 40),
    producedUnits: Math.max(0, Math.round(Number(item.producedUnits) || 0)),
    soldUnits: Math.max(0, Math.round(Number(item.soldUnits) || 0)),
    unitCostSyp: Math.max(0, Number(item.unitCostSyp) || 0),
    wholesalePriceSyp: Math.max(0, Number(item.wholesalePriceSyp) || 0),
    retailPriceSyp: Math.max(0, Number(item.retailPriceSyp) || 0),
    uncollectedUsd: Math.max(0, Number(item.uncollectedUsd) || 0),
  };
  const shippingPkgUsd =
    typeof item.shippingPackagingUsd === 'number' &&
    Number.isFinite(item.shippingPackagingUsd) &&
    item.shippingPackagingUsd >= 0
      ? Math.min(10000, Math.round(item.shippingPackagingUsd * 100) / 100)
      : 0;
  cleaned.shippingPackagingUsd = shippingPkgUsd;

  if (typeof item.saleDate === 'string' && item.saleDate.trim()) {
    cleaned.saleDate = item.saleDate.trim().slice(0, 64);
  }
  const exRateFallback = EXCHANGE_RATE_OLD_SYP;
  cleaned.unitPriceUsd =
    typeof item.unitPriceUsd === 'number' &&
    Number.isFinite(item.unitPriceUsd) &&
    item.unitPriceUsd >= 0
      ? Math.round(item.unitPriceUsd * 100) / 100
      : Math.round((cleaned.retailPriceSyp / exRateFallback) * 100) / 100;
  cleaned.unitCostUsd =
    typeof item.unitCostUsd === 'number' &&
    Number.isFinite(item.unitCostUsd) &&
    item.unitCostUsd >= 0
      ? Math.round(item.unitCostUsd * 100) / 100
      : Math.round((cleaned.unitCostSyp / exRateFallback) * 100) / 100;
  cleaned.soldAmountUsd =
    typeof item.soldAmountUsd === 'number' &&
    Number.isFinite(item.soldAmountUsd) &&
    item.soldAmountUsd >= 0
      ? Math.round(item.soldAmountUsd * 100) / 100
      : Math.round(cleaned.unitPriceUsd * cleaned.soldUnits * 100) / 100;
  cleaned.netProfitUsd =
    typeof item.netProfitUsd === 'number' && Number.isFinite(item.netProfitUsd)
      ? Math.round(item.netProfitUsd * 100) / 100
      : Math.round(
          (cleaned.unitPriceUsd - cleaned.unitCostUsd - shippingPkgUsd) *
            cleaned.soldUnits *
            100
        ) / 100;
  return cleaned;
}

function sanitizeOverheadItem(item: OverheadCategory, idx: number): OverheadCategory {
  return {
    id: clampStr(item.id, `exp-${idx + 1}`, 40),
    labelAr: clampStr(item.labelAr, 'مصروف', 120),
    labelEn: clampStr(item.labelEn, 'Expense', 120),
    amountUsd: Math.max(0, Math.round((Number(item.amountUsd) || 0) * 100) / 100),
    percentage: Math.max(0, Math.min(100, Math.round((Number(item.percentage) || 0) * 10) / 10)),
    colorHex: clampStr(item.colorHex, '#4A3945', 24),
  };
}

function sanitizeSalesModelSlice(slice: SalesModelSlice): SalesModelSlice {
  const rawSku = String(slice.sku ?? '').trim();
  const resolvedSku = hasArabicCharacters(rawSku)
    ? rawSku
    : standardizeLegacyOrCustomSku(rawSku, {
        categoryEn: `${slice.nameEn ?? ''} ${slice.nameAr ?? ''}`,
      });
  return {
    sku: clampStr(resolvedSku, 'LF-WL-OVC-NY-01-M', 32),
    nameAr: clampStr(slice.nameAr, resolvedSku, 160),
    nameEn: clampStr(slice.nameEn, resolvedSku, 160),
    soldUnits: Math.max(0, Math.round(Number(slice.soldUnits) || 0)),
    totalSalesUsd: Math.max(0, Math.round((Number(slice.totalSalesUsd) || 0) * 100) / 100),
    netProfitUsd: Math.round((Number(slice.netProfitUsd) || 0) * 100) / 100,
    colorHex: clampStr(slice.colorHex, '#4A3945', 24),
  };
}

function mapDocToProductionCycle(
  docId: string,
  d: Record<string, unknown>
): ErpMonthCycle {
  const rawMonthKey =
    typeof d.monthKey === 'string' && d.monthKey.trim()
      ? d.monthKey
      : docId;
  const { monthKey, year, monthIndex } = parseMonthKeyParts(rawMonthKey);
  const zeroBase =
    monthKey === '2026-12'
      ? createDecember2026CleanCycle()
      : createEmptyZeroErpCycle(monthKey);
  const linesRaw = Array.isArray(d.linesSummary) ? d.linesSummary : [];
  const modelsRaw = Array.isArray(d.modelsInventory) ? d.modelsInventory : [];
  const overheadRaw = Array.isArray(d.overheadBreakdown) ? d.overheadBreakdown : [];
  const slicesRaw = Array.isArray(d.salesByModelBreakdown) ? d.salesByModelBreakdown : [];

  const sanitizedModels = sanitizeModelsInventoryList(
    modelsRaw.slice(0, 80).map((m) => sanitizeErpModelItem(m as ErpModelStockItem))
  );
  const wasSheetPolluted =
    typeof d.syncedSourceLabel === 'string' &&
    d.syncedSourceLabel.toLowerCase().includes('google sheets');

  if (monthKey === '2026-12' && (wasSheetPolluted || sanitizedModels.length === 0)) {
    return createDecember2026CleanCycle();
  }

  const cleanedSlices = sanitizeSalesBreakdownList(
    slicesRaw.slice(0, 60).map((s) => sanitizeSalesModelSlice(s as SalesModelSlice))
  );

  const cycle: ErpMonthCycle = {
    ...zeroBase,
    id: monthKey,
    monthKey,
    monthIndex,
    year,
    isActiveCycle: Boolean(d.isActiveCycle),
    exchangeRateSyp:
      typeof d.exchangeRateSyp === 'number' && d.exchangeRateSyp > 0
        ? d.exchangeRateSyp
        : EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct:
      typeof d.wholesaleMarginPct === 'number' && d.wholesaleMarginPct >= 0
        ? d.wholesaleMarginPct
        : 0,
    retailMarginPct:
      typeof d.retailMarginPct === 'number' && d.retailMarginPct >= 0
        ? d.retailMarginPct
        : 0,
    fixedOverheadTotalUsd:
      typeof d.fixedOverheadTotalUsd === 'number' && d.fixedOverheadTotalUsd >= 0
        ? d.fixedOverheadTotalUsd
        : 0,
    employeeCount:
      typeof d.employeeCount === 'number' && d.employeeCount >= 0
        ? Math.round(d.employeeCount)
        : 0,
    overheadBreakdown: overheadRaw
      .slice(0, 20)
      .map((o, idx) => sanitizeOverheadItem(o as OverheadCategory, idx)),
    salesByModelBreakdown: cleanedSlices,
    linesSummary:
      linesRaw.length > 0
        ? normalizeToFourLinesSummary(
            linesRaw.slice(0, 12).map((l) => sanitizeErpLine(l as ErpLineSummary))
          )
        : createZeroLineSummaries(),
    modelsInventory: sanitizedModels,
  };

  if (typeof d.monthlySummarySourceMonth === 'string') {
    cycle.monthlySummarySourceMonth = d.monthlySummarySourceMonth;
  }
  if (typeof d.monthlySummarySalesUsd === 'number' && Number.isFinite(d.monthlySummarySalesUsd)) {
    cycle.monthlySummarySalesUsd = d.monthlySummarySalesUsd;
  }
  if (typeof d.monthlySummaryProfitUsd === 'number' && Number.isFinite(d.monthlySummaryProfitUsd)) {
    cycle.monthlySummaryProfitUsd = d.monthlySummaryProfitUsd;
  }
  if (typeof d.monthlySummaryVisitors === 'number' && Number.isFinite(d.monthlySummaryVisitors)) {
    cycle.monthlySummaryVisitors = Math.max(0, Math.round(d.monthlySummaryVisitors));
  }
  if (typeof d.monthlySummaryOrders === 'number' && Number.isFinite(d.monthlySummaryOrders)) {
    cycle.monthlySummaryOrders = Math.max(0, Math.round(d.monthlySummaryOrders));
  }
  if (typeof d.monthlySummaryRepeatCustomers === 'number' && Number.isFinite(d.monthlySummaryRepeatCustomers)) {
    cycle.monthlySummaryRepeatCustomers = Math.max(0, Math.round(d.monthlySummaryRepeatCustomers));
  }
  if (typeof d.monthlySyncedSoldUnits === 'number' && Number.isFinite(d.monthlySyncedSoldUnits)) {
    cycle.monthlySyncedSoldUnits = Math.max(0, Math.round(d.monthlySyncedSoldUnits));
  }
  if (typeof d.syncedSourceLabel === 'string') {
    cycle.syncedSourceLabel = d.syncedSourceLabel;
  }
  if (typeof d.lastSyncedAt === 'string') {
    cycle.lastSyncedAt = d.lastSyncedAt;
  }

  return cycle;
}

function buildProductionCycleMutablePayload(
  cycle: ErpMonthCycle,
  userUid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    isActiveCycle: Boolean(cycle.isActiveCycle),
    exchangeRateSyp:
      cycle.exchangeRateSyp > 0
        ? Math.min(cycle.exchangeRateSyp, 1000000)
        : EXCHANGE_RATE_OLD_SYP,
    wholesaleMarginPct: Math.min(
      200,
      Math.max(0, Number(cycle.wholesaleMarginPct) || 0)
    ),
    retailMarginPct: Math.min(
      300,
      Math.max(0, Number(cycle.retailMarginPct) || 0)
    ),
    fixedOverheadTotalUsd: Math.min(
      100000,
      Math.max(0, Number(cycle.fixedOverheadTotalUsd) || 0)
    ),
    linesSummary: normalizeToFourLinesSummary(
      cycle.linesSummary.length > 0
        ? cycle.linesSummary
        : createZeroLineSummaries()
    )
      .slice(0, 12)
      .map(sanitizeErpLine),
    modelsInventory: sanitizeModelsInventoryList(cycle.modelsInventory)
      .slice(0, 80)
      .map(sanitizeErpModelItem),
    updatedBy: userUid,
    updatedAt: serverTimestamp(),
  };

  if (typeof cycle.employeeCount === 'number' && Number.isFinite(cycle.employeeCount)) {
    payload.employeeCount = Math.min(5000, Math.max(0, Math.round(cycle.employeeCount)));
  }
  if (Array.isArray(cycle.overheadBreakdown)) {
    payload.overheadBreakdown = cycle.overheadBreakdown
      .slice(0, 20)
      .map((o, idx) => sanitizeOverheadItem(o, idx));
  }
  if (typeof cycle.monthlySummarySourceMonth === 'string' && cycle.monthlySummarySourceMonth.trim()) {
    payload.monthlySummarySourceMonth = cycle.monthlySummarySourceMonth.trim().slice(0, 64);
  }
  if (typeof cycle.monthlySummarySalesUsd === 'number' && Number.isFinite(cycle.monthlySummarySalesUsd)) {
    payload.monthlySummarySalesUsd = Math.min(10000000, Math.max(0, Math.round(cycle.monthlySummarySalesUsd * 100) / 100));
  }
  if (typeof cycle.monthlySummaryProfitUsd === 'number' && Number.isFinite(cycle.monthlySummaryProfitUsd)) {
    payload.monthlySummaryProfitUsd = Math.min(
      10000000,
      Math.max(-1000000, Math.round(cycle.monthlySummaryProfitUsd * 100) / 100)
    );
  }
  if (typeof cycle.monthlySummaryVisitors === 'number' && Number.isFinite(cycle.monthlySummaryVisitors)) {
    payload.monthlySummaryVisitors = Math.min(10000000, Math.max(0, Math.round(cycle.monthlySummaryVisitors)));
  }
  if (typeof cycle.monthlySummaryOrders === 'number' && Number.isFinite(cycle.monthlySummaryOrders)) {
    payload.monthlySummaryOrders = Math.min(10000000, Math.max(0, Math.round(cycle.monthlySummaryOrders)));
  }
  if (typeof cycle.monthlySummaryRepeatCustomers === 'number' && Number.isFinite(cycle.monthlySummaryRepeatCustomers)) {
    payload.monthlySummaryRepeatCustomers = Math.min(
      10000000,
      Math.max(0, Math.round(cycle.monthlySummaryRepeatCustomers))
    );
  }
  if (typeof cycle.monthlySyncedSoldUnits === 'number' && Number.isFinite(cycle.monthlySyncedSoldUnits)) {
    payload.monthlySyncedSoldUnits = Math.min(10000000, Math.max(0, Math.round(cycle.monthlySyncedSoldUnits)));
  }
  if (Array.isArray(cycle.salesByModelBreakdown)) {
    payload.salesByModelBreakdown = cycle.salesByModelBreakdown
      .filter((s) => !isNonProductInventoryRow(s.sku, `${s.nameAr} ${s.nameEn}`))
      .slice(0, 60)
      .map(sanitizeSalesModelSlice);
  }
  if (typeof cycle.syncedSourceLabel === 'string' && cycle.syncedSourceLabel.trim()) {
    payload.syncedSourceLabel = cycle.syncedSourceLabel.trim().slice(0, 160);
  }
  if (typeof cycle.lastSyncedAt === 'string' && cycle.lastSyncedAt.trim()) {
    payload.lastSyncedAt = cycle.lastSyncedAt.trim().slice(0, 64);
  }

  return payload;
}

/**
 * Loads strictly ONE month document from `monthly_cycles/{year_month}` (with fallback to legacy `production_cycles/{year_month}`).
 * Returns null if that month has never been saved to Firestore (never falls back to other months).
 */
export async function loadSingleProductionCycleFromFirestore(
  monthKeyInput: string
): Promise<ErpMonthCycle | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const admin = await isStoreAdmin(user);
  if (!admin) return null;

  const { monthKey } = parseMonthKeyParts(monthKeyInput);
  const path = `${MONTHLY_CYCLES_COLLECTION}/${monthKey}`;
  try {
    const snap = await getDoc(doc(db, MONTHLY_CYCLES_COLLECTION, monthKey));
    if (snap.exists()) {
      return mapDocToProductionCycle(snap.id, snap.data() as Record<string, unknown>);
    }
    const legacySnap = await getDoc(
      doc(db, LEGACY_PRODUCTION_CYCLES_COLLECTION, monthKey)
    );
    if (!legacySnap.exists()) return null;
    return mapDocToProductionCycle(
      legacySnap.id,
      legacySnap.data() as Record<string, unknown>
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadProductionCyclesFromFirestore(): Promise<
  ErpMonthCycle[] | null
> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const admin = await isStoreAdmin(user);
  if (!admin) return null;

  try {
    const [primarySnap, legacySnap] = await Promise.all([
      getDocs(query(collection(db, MONTHLY_CYCLES_COLLECTION), limit(36))),
      getDocs(query(collection(db, LEGACY_PRODUCTION_CYCLES_COLLECTION), limit(36))),
    ]);

    const byMonth = new Map<string, ErpMonthCycle>();
    legacySnap.docs.forEach((docSnap) => {
      const mapped = mapDocToProductionCycle(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      byMonth.set(mapped.monthKey, mapped);
    });
    primarySnap.docs.forEach((docSnap) => {
      const mapped = mapDocToProductionCycle(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      byMonth.set(mapped.monthKey, mapped);
    });

    const list = Array.from(byMonth.values()).sort(
      (a, b) => a.year - b.year || a.monthIndex - b.monthIndex
    );

    return list.length > 0 ? list : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MONTHLY_CYCLES_COLLECTION);
  }
}

export const loadErpCyclesFromFirestore = loadProductionCyclesFromFirestore;

/**
 * Saves/overwrites strictly ONE active month's document in `monthly_cycles/{year_month}`
 * without touching or duplicating any other months.
 */
export async function saveSingleProductionCycleToFirestore(
  cycle: ErpMonthCycle
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error(
      'Verified Admin Google account required to save monthly cycle to Firebase.'
    );
  }

  const admin = await isStoreAdmin(user);
  if (!admin) {
    throw new Error(
      'Only the store administrator account can save confidential ERP monthly cycles.'
    );
  }

  const { monthKey, year, monthIndex } = parseMonthKeyParts(
    cycle.monthKey || cycle.id
  );
  const exRate = cycle.exchangeRateSyp > 0 ? cycle.exchangeRateSyp : EXCHANGE_RATE_OLD_SYP;
  const enrichedCycle: ErpMonthCycle = {
    ...cycle,
    modelsInventory: cycle.modelsInventory.map((m) => {
      const unitCostUsd =
        typeof m.unitCostUsd === 'number' && m.unitCostUsd >= 0
          ? m.unitCostUsd
          : Math.round((m.unitCostSyp / exRate) * 100) / 100;
      const unitPriceUsd =
        typeof m.unitPriceUsd === 'number' && m.unitPriceUsd >= 0
          ? m.unitPriceUsd
          : Math.round((m.retailPriceSyp / exRate) * 100) / 100;
      const shippingPackagingUsd =
        typeof m.shippingPackagingUsd === 'number' && m.shippingPackagingUsd >= 0
          ? Math.round(m.shippingPackagingUsd * 100) / 100
          : 0;
      return {
        ...m,
        unitCostUsd,
        unitPriceUsd,
        shippingPackagingUsd,
        soldAmountUsd:
          typeof m.soldAmountUsd === 'number' && m.soldAmountUsd >= 0
            ? Math.round(m.soldAmountUsd * 100) / 100
            : Math.round(unitPriceUsd * m.soldUnits * 100) / 100,
        netProfitUsd:
          Math.round(
            (unitPriceUsd - unitCostUsd - shippingPackagingUsd) * m.soldUnits * 100
          ) / 100,
      };
    }),
  };

  const mutablePayload = buildProductionCycleMutablePayload(enrichedCycle, user.uid);
  const ref = doc(db, MONTHLY_CYCLES_COLLECTION, monthKey);
  const path = `${MONTHLY_CYCLES_COLLECTION}/${monthKey}`;

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, mutablePayload);
    } else {
      await setDoc(ref, {
        id: monthKey,
        monthKey,
        monthIndex,
        year,
        ...mutablePayload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const saveErpCycleToFirestore = saveSingleProductionCycleToFirestore;

export interface CloudSkuCleanupResult {
  cleanedCycles: number;
  removedDirtyRows: number;
  deletedDuplicateProducts: number;
  upgradedProducts: number;
}

/**
 * Purges duplicate / Arabic-SKU records (and SYP-leaked qty >= 2000 rows) across
 * Cloud Firestore `monthly_cycles`, `production_cycles`, and `products`, and
 * standardizes all remaining SKUs to LF-{FABRIC}-{STYLE}-{COLOR}-{01..10}-{SIZE}.
 */
export async function cleanupAndStandardizeFirestoreCyclesAndProducts(
  canonicalPieces: CapsulePiece[]
): Promise<CloudSkuCleanupResult> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified Admin Google account required to clean Firestore records.');
  }

  const admin = await isStoreAdmin(user);
  if (!admin) {
    throw new Error('Only the store administrator account can clean Firestore records.');
  }

  let cleanedCycles = 0;
  let removedDirtyRows = 0;
  let deletedDuplicateProducts = 0;
  let upgradedProducts = 0;

  // 1) Clean & standardize monthly_cycles and legacy production_cycles
  for (const colName of [MONTHLY_CYCLES_COLLECTION, LEGACY_PRODUCTION_CYCLES_COLLECTION]) {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(50)));
      for (const docSnap of snap.docs) {
        const d = docSnap.data() as Record<string, unknown>;
        const rawModels = Array.isArray(d.modelsInventory)
          ? (d.modelsInventory as ErpModelStockItem[])
          : [];
        const rawSlices = Array.isArray(d.salesByModelBreakdown)
          ? (d.salesByModelBreakdown as SalesModelSlice[])
          : [];

        const cleanedModels = sanitizeModelsInventoryList(rawModels);
        const cleanedSlices = sanitizeSalesBreakdownList(rawSlices);

        const dirtyModelCount = Math.max(0, rawModels.length - cleanedModels.length);
        const hadLegacyModelSku = rawModels.some(
          (m) => m && (!isValidStandardizedSku(m.sku) || hasArabicCharacters(m.sku))
        );
        const dirtySliceCount = Math.max(0, rawSlices.length - cleanedSlices.length);
        const hadLegacySliceSku = rawSlices.some(
          (s) => s && (!isValidStandardizedSku(s.sku) || hasArabicCharacters(s.sku))
        );

        if (dirtyModelCount > 0 || hadLegacyModelSku || dirtySliceCount > 0 || hadLegacySliceSku) {
          removedDirtyRows += dirtyModelCount + dirtySliceCount;
          const mappedCycle = mapDocToProductionCycle(docSnap.id, d);
          const payload = buildProductionCycleMutablePayload(
            {
              ...mappedCycle,
              modelsInventory: cleanedModels,
              salesByModelBreakdown: cleanedSlices,
            },
            user.uid
          );
          await updateDoc(doc(db, colName, docSnap.id), payload);
          cleanedCycles += 1;
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, colName);
    }
  }

  // 2) Clean duplicate / Arabic-SKU docs in `products` and upgrade legacy codes
  try {
    const productsSnap = await getDocs(query(collection(db, 'products'), limit(300)));
    const canonicalCodeById = new Map<string, string>();
    for (const p of canonicalPieces) {
      canonicalCodeById.set(
        p.id,
        standardizeLegacyOrCustomSku(p.code, {
          id: p.id,
          categoryEn: `${p.category} ${p.name}`,
        })
      );
    }

    const seenSkus = new Set<string>();
    const batch = writeBatch(db);
    let batchOps = 0;

    for (const docSnap of productsSnap.docs) {
      const data = docSnap.data();
      const rawCode = typeof data.code === 'string' ? data.code.trim() : '';
      const rawName = `${typeof data.arabicName === 'string' ? data.arabicName : ''} ${typeof data.name === 'string' ? data.name : ''}`;

      if (hasArabicCharacters(rawCode) || isNonProductInventoryRow(rawCode, rawName)) {
        batch.delete(doc(db, 'products', docSnap.id));
        deletedDuplicateProducts += 1;
        batchOps += 1;
        continue;
      }

      const categoryHint = typeof data.category === 'string' ? data.category : '';
      const standardizedCode =
        canonicalCodeById.get(docSnap.id) ??
        standardizeLegacyOrCustomSku(rawCode, {
          id: docSnap.id,
          categoryEn: `${categoryHint} ${rawName}`,
        });

      if (seenSkus.has(standardizedCode)) {
        batch.delete(doc(db, 'products', docSnap.id));
        deletedDuplicateProducts += 1;
        batchOps += 1;
        continue;
      }
      seenSkus.add(standardizedCode);

      if (rawCode !== standardizedCode || !isValidStandardizedSku(rawCode)) {
        batch.update(doc(db, 'products', docSnap.id), {
          code: standardizedCode,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        upgradedProducts += 1;
        batchOps += 1;
      }
    }

    if (batchOps > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }

  return {
    cleanedCycles,
    removedDirtyRows,
    deletedDuplicateProducts,
    upgradedProducts,
  };
}

export async function loadErpConnectorConfig(): Promise<ErpConnectorConfig | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const admin = await isStoreAdmin(user);
  if (!admin) return null;

  const path = 'erpConfig/default';
  try {
    const snap = await getDoc(doc(db, 'erpConfig', 'default'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: 'default',
      githubUrl:
        typeof d.githubUrl === 'string'
          ? d.githubUrl
          : DEFAULT_CONNECTORS_CONFIG.githubUrl,
      lookerStudioUrl:
        typeof d.lookerStudioUrl === 'string' ? d.lookerStudioUrl : '',
      lastExportFormat:
        typeof d.lastExportFormat === 'string' ? d.lastExportFormat : 'CSV',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveErpConnectorConfig(
  config: ErpConnectorConfig
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const ref = doc(db, 'erpConfig', 'default');
  const payload = {
    githubUrl: (config.githubUrl ?? '').trim().slice(0, 500),
    lookerStudioUrl: (config.lookerStudioUrl ?? '').trim().slice(0, 500),
    lastExportFormat: clampStr(config.lastExportFormat, 'CSV', 40),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: 'default',
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'erpConfig/default');
  }
}

// =====================================================================
// RBAC, Community Directory, Sub-Team Staff, Shipping Rates & Fulfillment
// =====================================================================

const VALID_ROLES_SET: ReadonlySet<string> = new Set([
  'super_admin',
  'workshop_manager',
  'fabric_merchant',
  'designer',
  'artisan',
  'shipping_partner',
]);

const VALID_PUBLIC_ROLES_SET: ReadonlySet<string> = new Set([
  'workshop_manager',
  'fabric_merchant',
  'designer',
  'artisan',
  'shipping_partner',
]);

function clampLatLng(lat: number, lng: number): { lat: number; lng: number } {
  const safeLat = Number.isFinite(lat) ? Math.min(38, Math.max(31, lat)) : 35.5317;
  const safeLng = Number.isFinite(lng) ? Math.min(43, Math.max(35, lng)) : 35.7915;
  return { lat: safeLat, lng: safeLng };
}

function mapDocToCommunityUser(uid: string, d: Record<string, unknown>, docId?: string): CommunityUserProfile {
  const roleRaw = typeof d.role === 'string' && VALID_ROLES_SET.has(d.role)
    ? (d.role as UserRole)
    : 'artisan';
  const rawStatus = d.verificationStatus ?? d.status;
  const statusRaw =
    rawStatus === 'verified' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending';
  const govId = typeof d.governorate === 'string' ? d.governorate : 'latakia';
  const gov = GOVERNORATE_BY_ID[govId];
  const { lat, lng } = clampLatLng(
    typeof d.lat === 'number' ? d.lat : (gov?.lat ?? 35.5317),
    typeof d.lng === 'number' ? d.lng : (gov?.lng ?? 35.7915)
  );
  const createdTs = d.createdAt as Timestamp | undefined;
  const updatedTs = d.updatedAt as Timestamp | undefined;

  return {
    uid: typeof d.uid === 'string' ? d.uid : uid,
    memberId: typeof d.id === 'string' ? d.id : docId,
    email: typeof d.email === 'string' ? d.email : '',
    fullName: typeof d.fullName === 'string' ? d.fullName : uid,
    facilityName: typeof d.facilityName === 'string' ? d.facilityName : undefined,
    birthDate: typeof d.birthDate === 'string' ? d.birthDate : undefined,
    phone: typeof d.phone === 'string' ? d.phone : '',
    role: roleRaw,
    verificationStatus: statusRaw,
    verified: typeof d.verified === 'boolean' ? d.verified : statusRaw === 'verified',
    governorate: govId,
    district: typeof d.district === 'string' ? d.district : undefined,
    lat,
    lng,
    specialty: typeof d.specialty === 'string' ? d.specialty : '',
    fabricFocus: typeof d.fabricFocus === 'string' ? d.fabricFocus : undefined,
    portfolioUrl: typeof d.portfolioUrl === 'string' ? d.portfolioUrl : undefined,
    weeklyCapacityUnits:
      typeof d.weeklyCapacityUnits === 'number' ? d.weeklyCapacityUnits : undefined,
    workerCount:
      typeof d.workerCount === 'number' ? d.workerCount : undefined,
    availableFabricTypes: Array.isArray(d.availableFabricTypes)
      ? d.availableFabricTypes.filter((x): x is string => typeof x === 'string').slice(0, 12)
      : undefined,
    minOrderQuantity:
      typeof d.minOrderQuantity === 'string' ? d.minOrderQuantity : undefined,
    yearsOfExperience:
      typeof d.yearsOfExperience === 'number' ? d.yearsOfExperience : undefined,
    coveredGovernorates: Array.isArray(d.coveredGovernorates)
      ? d.coveredGovernorates.filter((x): x is string => typeof x === 'string').slice(0, 14)
      : undefined,
    avgDeliveryFeeUsd:
      typeof d.avgDeliveryFeeUsd === 'number' ? d.avgDeliveryFeeUsd : undefined,
    capacityUnitsPerMonth:
      typeof d.capacityUnitsPerMonth === 'number'
        ? d.capacityUnitsPerMonth
        : typeof d.weeklyCapacityUnits === 'number'
          ? d.weeklyCapacityUnits * 4
          : undefined,
    availableStockUnits:
      typeof d.availableStockUnits === 'number' ? d.availableStockUnits : undefined,
    capacityNotes: typeof d.capacityNotes === 'string' ? d.capacityNotes : undefined,
    verifiedBy: typeof d.verifiedBy === 'string' ? d.verifiedBy : undefined,
    createdAtMs: createdTs?.toMillis ? createdTs.toMillis() : undefined,
    updatedAtMs: updatedTs?.toMillis ? updatedTs.toMillis() : undefined,
  };
}

export async function loadMyCommunityProfile(
  uid: string
): Promise<CommunityUserProfile | null> {
  if (!VALID_ID_RE.test(uid)) return null;
  const userPath = `users/${uid}`;
  try {
    const [userSnap, memberSnap, partnersSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)).catch(() => null),
      getDoc(doc(db, 'community_members', uid)).catch(() => null),
      getDocs(query(collection(db, 'partners'), where('uid', '==', uid), limit(5))).catch(
        () => null
      ),
    ]);

    const partnerDoc = partnersSnap?.docs?.[0];
    if (partnerDoc && partnerDoc.exists()) {
      const partnerProfile = mapDocToCommunityUser(
        uid,
        partnerDoc.data() as Record<string, unknown>,
        partnerDoc.id
      );
      if (userSnap && userSnap.exists()) {
        const uProfile = mapDocToCommunityUser(
          uid,
          userSnap.data() as Record<string, unknown>
        );
        if (uProfile.role === 'super_admin') {
          return uProfile;
        }
        return {
          ...partnerProfile,
          ...uProfile,
          memberId: partnerDoc.id,
          verificationStatus: partnerProfile.verificationStatus,
          verified: partnerProfile.verified,
        };
      }
      return partnerProfile;
    }

    if (memberSnap && memberSnap.exists()) {
      const memberProfile = mapDocToCommunityUser(
        uid,
        memberSnap.data() as Record<string, unknown>,
        memberSnap.id
      );
      if (userSnap && userSnap.exists()) {
        const uProfile = mapDocToCommunityUser(
          uid,
          userSnap.data() as Record<string, unknown>
        );
        return {
          ...memberProfile,
          ...uProfile,
          memberId: memberSnap.id,
          weeklyCapacityUnits: memberProfile.weeklyCapacityUnits,
          workerCount: memberProfile.workerCount,
          availableFabricTypes: memberProfile.availableFabricTypes,
          minOrderQuantity: memberProfile.minOrderQuantity,
          yearsOfExperience: memberProfile.yearsOfExperience,
          coveredGovernorates: memberProfile.coveredGovernorates,
          avgDeliveryFeeUsd: memberProfile.avgDeliveryFeeUsd,
        };
      }
      return memberProfile;
    }

    if (userSnap && userSnap.exists()) {
      return mapDocToCommunityUser(uid, userSnap.data() as Record<string, unknown>);
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export interface RegisterPartnerInput {
  fullName: string;
  email?: string;
  facilityName?: string;
  birthDate: string;
  phone: string;
  role: PublicPartnerRole;
  governorate: string;
  district: string;
  lat: number;
  lng: number;
  specialty: string;
  fabricFocus?: string;
  portfolioUrl?: string;
  weeklyCapacityUnits?: number;
  workerCount?: number;
  availableFabricTypes?: string[];
  minOrderQuantity?: string;
  yearsOfExperience?: number;
  coveredGovernorates?: string[];
  avgDeliveryFeeUsd?: number;
}

export async function registerPartnerInFirestore(
  input: RegisterPartnerInput
): Promise<CommunityUserProfile> {
  const user = auth.currentUser;
  const safeRole: PublicPartnerRole = VALID_PUBLIC_ROLES_SET.has(input.role)
    ? input.role
    : 'artisan';

  if (!user && safeRole !== 'artisan') {
    throw new Error(
      'Authentication (Google or Email/Password) is required for partner workspaces.'
    );
  }

  const isAdmUser = user ? await isStoreAdmin(user).catch(() => false) : false;
  const randSuffix = Math.random().toString(36).slice(2, 6);
  const uniquePartnerId = sanitizeDocId(
    `partner-${Date.now().toString(36)}-${randSuffix}`,
    'partner'
  );
  const partnerId = user
    ? isAdmUser
      ? uniquePartnerId
      : sanitizeDocId(user.uid, 'partner')
    : sanitizeDocId(`artisan-${Date.now().toString(36)}-${randSuffix}`, 'artisan');
  const uid = user ? user.uid : partnerId;
  const { lat, lng } = clampLatLng(input.lat, input.lng);

  const sanitizedEmail = (input.email?.trim() || user?.email?.trim() || '').slice(0, 160);
  const fullName = clampStr(input.fullName, user?.displayName || 'Lavender Partner', 160);
  const birthDate = clampStr(input.birthDate, '1995-01-01', 32);
  const phone = clampStr(input.phone, '0900000000', 40);
  const governorate = clampStr(input.governorate, 'latakia', 64);
  const district = clampStr(input.district, 'Center', 120);
  const specialty = clampStr(input.specialty, 'Atelier & Supply Chain', 160);

  const memberCore: Record<string, unknown> = {
    fullName,
    birthDate,
    phone,
    governorate,
    district,
    lat,
    lng,
    specialty,
    updatedAt: serverTimestamp(),
  };

  if (sanitizedEmail) memberCore.email = sanitizedEmail;
  if (input.facilityName?.trim()) {
    memberCore.facilityName = input.facilityName.trim().slice(0, 160);
  }
  if (input.fabricFocus?.trim()) {
    memberCore.fabricFocus = input.fabricFocus.trim().slice(0, 160);
  }
  if (input.portfolioUrl?.trim()) {
    memberCore.portfolioUrl = input.portfolioUrl.trim().slice(0, 500);
  }

  if (typeof input.weeklyCapacityUnits === 'number' && Number.isFinite(input.weeklyCapacityUnits)) {
    memberCore.weeklyCapacityUnits = Math.max(
      0,
      Math.min(100000, Math.round(input.weeklyCapacityUnits))
    );
  }
  if (typeof input.workerCount === 'number' && Number.isFinite(input.workerCount)) {
    memberCore.workerCount = Math.max(0, Math.min(5000, Math.round(input.workerCount)));
  }
  if (Array.isArray(input.availableFabricTypes) && input.availableFabricTypes.length > 0) {
    memberCore.availableFabricTypes = Array.from(
      new Set(input.availableFabricTypes.map((f) => f.trim().slice(0, 80)).filter(Boolean))
    ).slice(0, 12);
  }
  if (input.minOrderQuantity?.trim()) {
    memberCore.minOrderQuantity = input.minOrderQuantity.trim().slice(0, 80);
  }
  if (typeof input.yearsOfExperience === 'number' && Number.isFinite(input.yearsOfExperience)) {
    memberCore.yearsOfExperience = Math.max(
      0,
      Math.min(80, Math.round(input.yearsOfExperience))
    );
  }
  if (Array.isArray(input.coveredGovernorates) && input.coveredGovernorates.length > 0) {
    memberCore.coveredGovernorates = Array.from(
      new Set(input.coveredGovernorates.map((g) => g.trim().slice(0, 64)).filter(Boolean))
    ).slice(0, 14);
  }
  if (typeof input.avgDeliveryFeeUsd === 'number' && Number.isFinite(input.avgDeliveryFeeUsd)) {
    memberCore.avgDeliveryFeeUsd = Math.max(
      0,
      Math.min(500, Math.round(input.avgDeliveryFeeUsd * 100) / 100)
    );
  }

  const partnerRef = doc(db, 'partners', partnerId);
  const memberRef = doc(db, 'community_members', partnerId);
  const notifId = sanitizeDocId(
    `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    'notif'
  );
  const notifRef = doc(db, 'notifications', notifId);
  const govLabel = GOVERNORATE_BY_ID[governorate]?.nameAr ?? governorate;
  const senderDisplay =
    (typeof memberCore.facilityName === 'string' && memberCore.facilityName) || fullName;

  try {
    let existingPartner = false;
    if (user && !isAdmUser) {
      const snap = await getDoc(partnerRef).catch(() => null);
      existingPartner = Boolean(snap && snap.exists());
    }

    if (existingPartner) {
      await updateDoc(partnerRef, memberCore);
      const legacySnap = await getDoc(memberRef).catch(() => null);
      if (legacySnap && legacySnap.exists()) {
        await updateDoc(memberRef, memberCore).catch(() => {});
      }
    } else {
      const newDocPayload = {
        id: partnerId,
        uid,
        role: safeRole,
        status: 'pending' as VerificationStatus,
        verified: false,
        ...memberCore,
        createdAt: serverTimestamp(),
      };
      const batch = writeBatch(db);
      batch.set(partnerRef, newDocPayload);
      batch.set(memberRef, newDocPayload);
      batch.set(notifRef, {
        id: notifId,
        type: 'new_partner' as NotificationType,
        title: clampStr(`طلب انضمام شريك جديد: ${senderDisplay}`, 'New Partner Request', 160),
        body: clampStr(
          `${fullName} (${govLabel}) — ${specialty}`,
          'New partner registration awaiting verification',
          400
        ),
        relatedId: partnerId,
        senderName: clampStr(senderDisplay, 'Lavender Partner', 160),
        senderUid: uid,
        targetRole: 'super_admin',
        read: false,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }

    // Mirror verified non-admin email accounts into users/{uid} so RBAC sub-collections work seamlessly
    if (user && !isAdmUser && user.emailVerified && user.email) {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef).catch(() => null);
      const userCore: Record<string, unknown> = {
        fullName,
        birthDate,
        phone,
        governorate,
        district,
        lat,
        lng,
        specialty,
        updatedAt: serverTimestamp(),
      };
      if (memberCore.facilityName) userCore.facilityName = memberCore.facilityName;
      if (memberCore.fabricFocus) userCore.fabricFocus = memberCore.fabricFocus;
      if (memberCore.portfolioUrl) userCore.portfolioUrl = memberCore.portfolioUrl;
      if (typeof memberCore.weeklyCapacityUnits === 'number') {
        userCore.capacityUnitsPerMonth = Number(memberCore.weeklyCapacityUnits) * 4;
      }

      if (userSnap && userSnap.exists()) {
        await updateDoc(userRef, userCore);
      } else {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email.slice(0, 160),
          role: safeRole,
          verificationStatus: 'pending' as VerificationStatus,
          ...userCore,
          createdAt: serverTimestamp(),
        });
      }
    }

    return {
      uid,
      memberId: partnerId,
      email: sanitizedEmail,
      fullName,
      facilityName: memberCore.facilityName as string | undefined,
      birthDate,
      phone,
      role: safeRole,
      verificationStatus: 'pending',
      verified: false,
      governorate,
      district,
      lat,
      lng,
      specialty,
      fabricFocus: memberCore.fabricFocus as string | undefined,
      portfolioUrl: memberCore.portfolioUrl as string | undefined,
      weeklyCapacityUnits: memberCore.weeklyCapacityUnits as number | undefined,
      workerCount: memberCore.workerCount as number | undefined,
      availableFabricTypes: memberCore.availableFabricTypes as string[] | undefined,
      minOrderQuantity: memberCore.minOrderQuantity as string | undefined,
      yearsOfExperience: memberCore.yearsOfExperience as number | undefined,
      coveredGovernorates: memberCore.coveredGovernorates as string[] | undefined,
      avgDeliveryFeeUsd: memberCore.avgDeliveryFeeUsd as number | undefined,
      capacityUnitsPerMonth:
        typeof memberCore.weeklyCapacityUnits === 'number'
          ? Number(memberCore.weeklyCapacityUnits) * 4
          : undefined,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `partners/${partnerId}`);
  }
}

export const registerCommunityMemberInFirestore = registerPartnerInFirestore;
export const registerCommunityPartnerInFirestore = registerPartnerInFirestore;

export async function updateMyPartnerWorkspaceInFirestore(
  patch: Partial<
    Pick<
      CommunityUserProfile,
      | 'facilityName'
      | 'specialty'
      | 'fabricFocus'
      | 'portfolioUrl'
      | 'capacityUnitsPerMonth'
      | 'availableStockUnits'
      | 'capacityNotes'
      | 'governorate'
      | 'district'
      | 'lat'
      | 'lng'
    >
  >
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return false;
    const current = snap.data() as Record<string, unknown>;
    const updatePayload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (patch.facilityName !== undefined) {
      updatePayload.facilityName = patch.facilityName.trim().slice(0, 160);
    }
    if (patch.specialty !== undefined && patch.specialty.trim()) {
      updatePayload.specialty = patch.specialty.trim().slice(0, 160);
    }
    if (patch.fabricFocus !== undefined) {
      updatePayload.fabricFocus = patch.fabricFocus.trim().slice(0, 160);
    }
    if (patch.portfolioUrl !== undefined) {
      updatePayload.portfolioUrl = patch.portfolioUrl.trim().slice(0, 500);
    }
    if (patch.capacityUnitsPerMonth !== undefined) {
      updatePayload.capacityUnitsPerMonth = Math.max(
        0,
        Math.min(1000000, Math.round(Number(patch.capacityUnitsPerMonth) || 0))
      );
    }
    if (patch.availableStockUnits !== undefined) {
      updatePayload.availableStockUnits = Math.max(
        0,
        Math.min(1000000, Math.round(Number(patch.availableStockUnits) || 0))
      );
    }
    if (patch.capacityNotes !== undefined) {
      updatePayload.capacityNotes = patch.capacityNotes.trim().slice(0, 400);
    }
    if (patch.governorate !== undefined && patch.governorate.trim()) {
      updatePayload.governorate = patch.governorate.trim().slice(0, 64);
    }
    if (patch.district !== undefined) {
      updatePayload.district = patch.district.trim().slice(0, 120);
    }
    if (patch.lat !== undefined && patch.lng !== undefined) {
      const safe = clampLatLng(patch.lat, patch.lng);
      updatePayload.lat = safe.lat;
      updatePayload.lng = safe.lng;
    }

    await updateDoc(userRef, updatePayload);

    // If partner is already verified, also mirror safe public metrics to communityDirectory/{uid}
    if (
      current.verificationStatus === 'verified' &&
      typeof current.role === 'string' &&
      VALID_PUBLIC_ROLES_SET.has(current.role)
    ) {
      const dirRef = doc(db, 'communityDirectory', uid);
      const dirSnap = await getDoc(dirRef);
      if (dirSnap.exists()) {
        const publicPatch: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updatePayload.facilityName) {
          publicPatch.displayName = updatePayload.facilityName;
          publicPatch.arabicDisplayName = updatePayload.facilityName;
        }
        if (updatePayload.specialty) publicPatch.specialty = updatePayload.specialty;
        if (updatePayload.fabricFocus !== undefined) {
          publicPatch.fabricFocus = updatePayload.fabricFocus;
        }
        if (updatePayload.portfolioUrl !== undefined) {
          publicPatch.portfolioUrl = updatePayload.portfolioUrl;
        }
        if (updatePayload.capacityUnitsPerMonth !== undefined) {
          publicPatch.capacityUnitsPerMonth = updatePayload.capacityUnitsPerMonth;
        }
        if (updatePayload.availableStockUnits !== undefined) {
          publicPatch.availableStockUnits = updatePayload.availableStockUnits;
        }
        if (updatePayload.capacityNotes !== undefined) {
          publicPatch.capacityNotes = updatePayload.capacityNotes;
        }
        if (updatePayload.governorate) publicPatch.governorate = updatePayload.governorate;
        if (updatePayload.district !== undefined) publicPatch.district = updatePayload.district;
        if (updatePayload.lat !== undefined) publicPatch.lat = updatePayload.lat;
        if (updatePayload.lng !== undefined) publicPatch.lng = updatePayload.lng;
        await updateDoc(dirRef, publicPatch);
      }
    }

    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function loadAllCommunityUsersForAdmin(): Promise<CommunityUserProfile[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const admin = await isStoreAdmin(user);
  if (!admin) return [];

  try {
    const [usersSnap, membersSnap, partnersSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'community_members'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'partners'), limit(100))).catch(() => null),
    ]);

    const merged = new Map<string, CommunityUserProfile>();
    usersSnap?.docs.forEach((d) => {
      const mapped = mapDocToCommunityUser(d.id, d.data() as Record<string, unknown>);
      if (mapped.role !== 'super_admin') {
        merged.set(mapped.memberId || mapped.uid, mapped);
      }
    });
    membersSnap?.docs.forEach((d) => {
      const mapped = mapDocToCommunityUser(d.id, d.data() as Record<string, unknown>, d.id);
      const key = mapped.memberId || d.id;
      const existing = merged.get(key);
      merged.set(key, existing ? { ...existing, ...mapped, memberId: d.id } : mapped);
    });
    partnersSnap?.docs.forEach((d) => {
      const mapped = mapDocToCommunityUser(d.id, d.data() as Record<string, unknown>, d.id);
      const key = mapped.memberId || d.id;
      const existing = merged.get(key);
      merged.set(key, existing ? { ...existing, ...mapped, memberId: d.id } : mapped);
    });

    return Array.from(merged.values()).sort(
      (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'partners');
  }
}

export async function verifyOrRejectPartnerInFirestore(
  partner: CommunityUserProfile,
  nextStatus: VerificationStatus,
  overrideRole?: UserRole
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const targetUid = sanitizeDocId(partner.uid, 'user');
  const targetDocId = sanitizeDocId(partner.memberId || partner.uid, 'partner');
  const nextRole: UserRole =
    overrideRole && VALID_ROLES_SET.has(overrideRole) ? overrideRole : partner.role;

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', targetUid);
  const memberRef = doc(db, 'community_members', targetDocId);
  const partnerRef = doc(db, 'partners', targetDocId);

  const [existingUserSnap, existingMemberSnap, existingPartnerSnap, relatedNotifsSnap] =
    await Promise.all([
      targetUid !== user.uid ? getDoc(userRef).catch(() => null) : Promise.resolve(null),
      getDoc(memberRef).catch(() => null),
      getDoc(partnerRef).catch(() => null),
      getDocs(
        query(
          collection(db, 'notifications'),
          where('relatedId', '==', targetDocId),
          limit(10)
        )
      ).catch(() => null),
    ]);

  if (existingUserSnap && existingUserSnap.exists() && targetUid !== user.uid) {
    batch.update(userRef, {
      verificationStatus: nextStatus,
      role: nextRole,
      verifiedBy: user.uid,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (existingMemberSnap && existingMemberSnap.exists() && nextRole !== 'super_admin') {
    batch.update(memberRef, {
      status: nextStatus,
      verified: nextStatus === 'verified',
      role: nextRole,
      verifiedBy: user.uid,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (existingPartnerSnap && existingPartnerSnap.exists() && nextRole !== 'super_admin') {
    batch.update(partnerRef, {
      status: nextStatus,
      verified: nextStatus === 'verified',
      role: nextRole,
      verifiedBy: user.uid,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  relatedNotifsSnap?.docs.forEach((nDoc) => {
    if (nDoc.data()?.read === false) {
      batch.update(nDoc.ref, { read: true });
    }
  });

  const dirRef = doc(db, 'communityDirectory', targetDocId);
  if (nextStatus === 'verified' && VALID_PUBLIC_ROLES_SET.has(nextRole)) {
    const existingDir = await getDoc(dirRef);
    const displayName = clampStr(
      partner.facilityName || partner.fullName,
      partner.fullName,
      160
    );
    const safeCoords = clampLatLng(partner.lat, partner.lng);
    const dirPayload: Record<string, unknown> = {
      id: targetDocId,
      uid: targetUid,
      displayName,
      arabicDisplayName: displayName,
      role: nextRole as PublicPartnerRole,
      isVerified: true,
      governorate: clampStr(partner.governorate, 'latakia', 64),
      lat: safeCoords.lat,
      lng: safeCoords.lng,
      specialty: clampStr(partner.specialty, 'Atelier Partner', 160),
      updatedAt: serverTimestamp(),
    };
    if (partner.district?.trim()) dirPayload.district = partner.district.trim().slice(0, 120);
    if (partner.fabricFocus?.trim()) {
      dirPayload.fabricFocus = partner.fabricFocus.trim().slice(0, 160);
    }
    if (partner.portfolioUrl?.trim()) {
      dirPayload.portfolioUrl = partner.portfolioUrl.trim().slice(0, 500);
    }
    const capUnits =
      typeof partner.capacityUnitsPerMonth === 'number'
        ? partner.capacityUnitsPerMonth
        : typeof partner.weeklyCapacityUnits === 'number'
          ? partner.weeklyCapacityUnits * 4
          : undefined;
    if (typeof capUnits === 'number') {
      dirPayload.capacityUnitsPerMonth = Math.max(0, Math.round(capUnits));
    }
    if (typeof partner.availableStockUnits === 'number') {
      dirPayload.availableStockUnits = Math.max(0, Math.round(partner.availableStockUnits));
    }
    if (partner.capacityNotes?.trim()) {
      dirPayload.capacityNotes = partner.capacityNotes.trim().slice(0, 400);
    }

    if (existingDir.exists()) {
      batch.update(dirRef, dirPayload);
    } else {
      batch.set(dirRef, {
        ...dirPayload,
        createdAt: serverTimestamp(),
      });
    }
  } else {
    const existingDir = await getDoc(dirRef);
    if (existingDir.exists()) {
      batch.delete(dirRef);
    }
  }

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `partners/${targetDocId}`);
  }
}

export async function loadPartnerStaffFromFirestore(
  ownerUid: string
): Promise<TeamStaffMember[]> {
  if (!VALID_ID_RE.test(ownerUid)) return [];
  const path = `users/${ownerUid}/staff`;
  try {
    const snap = await getDocs(query(collection(db, 'users', ownerUid, 'staff'), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : ownerUid,
          fullName: typeof data.fullName === 'string' ? data.fullName : d.id,
          birthDate: typeof data.birthDate === 'string' ? data.birthDate : undefined,
          specialty: typeof data.specialty === 'string' ? data.specialty : '',
          phone: typeof data.phone === 'string' ? data.phone : '',
          createdAtMs: ts?.toMillis ? ts.toMillis() : undefined,
        };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePartnerStaffMemberToFirestore(
  ownerUid: string,
  member: TeamStaffMember
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !VALID_ID_RE.test(ownerUid)) return false;

  const memberId = sanitizeDocId(member.id || `staff-${Date.now().toString(36)}`, 'staff');
  const ref = doc(db, 'users', ownerUid, 'staff', memberId);
  const basePayload: Record<string, unknown> = {
    fullName: clampStr(member.fullName, 'Staff Member', 160),
    specialty: clampStr(member.specialty, 'Tailor', 160),
    phone: clampStr(member.phone, '0900000000', 40),
    updatedAt: serverTimestamp(),
  };
  if (member.birthDate?.trim()) {
    basePayload.birthDate = member.birthDate.trim().slice(0, 32);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        id: memberId,
        ownerUid,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${ownerUid}/staff/${memberId}`);
  }
}

export async function deletePartnerStaffMemberFromFirestore(
  ownerUid: string,
  memberId: string
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !VALID_ID_RE.test(ownerUid)) return false;

  const safeId = sanitizeDocId(memberId, 'staff');
  try {
    await deleteDoc(doc(db, 'users', ownerUid, 'staff', safeId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${ownerUid}/staff/${safeId}`);
  }
}

function mapDocToPublicDirectoryPin(
  id: string,
  data: Record<string, unknown>
): PublicPartnerPin {
  const roleRaw =
    typeof data.role === 'string' && VALID_PUBLIC_ROLES_SET.has(data.role)
      ? (data.role as PublicPartnerRole)
      : 'artisan';
  const safeCoords = clampLatLng(
    typeof data.lat === 'number' ? data.lat : 35.5317,
    typeof data.lng === 'number' ? data.lng : 35.7915
  );
  return {
    id: typeof data.id === 'string' ? data.id : id,
    uid: typeof data.uid === 'string' ? data.uid : id,
    displayName: typeof data.displayName === 'string' ? data.displayName : id,
    arabicDisplayName:
      typeof data.arabicDisplayName === 'string'
        ? data.arabicDisplayName
        : typeof data.displayName === 'string'
          ? data.displayName
          : id,
    role: roleRaw,
    isVerified: Boolean(data.isVerified),
    governorate: typeof data.governorate === 'string' ? data.governorate : 'latakia',
    district: typeof data.district === 'string' ? data.district : undefined,
    lat: safeCoords.lat,
    lng: safeCoords.lng,
    specialty: typeof data.specialty === 'string' ? data.specialty : '',
    fabricFocus: typeof data.fabricFocus === 'string' ? data.fabricFocus : undefined,
    portfolioUrl: typeof data.portfolioUrl === 'string' ? data.portfolioUrl : undefined,
    capacityUnitsPerMonth:
      typeof data.capacityUnitsPerMonth === 'number'
        ? data.capacityUnitsPerMonth
        : undefined,
    availableStockUnits:
      typeof data.availableStockUnits === 'number'
        ? data.availableStockUnits
        : undefined,
    capacityNotes: typeof data.capacityNotes === 'string' ? data.capacityNotes : undefined,
  };
}

export async function loadVerifiedPublicDirectory(): Promise<PublicPartnerPin[]> {
  const path = 'communityDirectory';
  try {
    const q = query(
      collection(db, path),
      where('isVerified', '==', true),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      mapDocToPublicDirectoryPin(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeVerifiedPublicDirectory(
  onUpdate: (pins: PublicPartnerPin[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'communityDirectory';
  const q = query(collection(db, path), where('isVerified', '==', true), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) =>
          mapDocToPublicDirectoryPin(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

function mapShippingRateDocs(
  docs: Array<{ id: string; data: () => Record<string, unknown> }>
): GovernorateShippingRate[] {
  return docs.map((d) => {
    const data = d.data();
    return {
      id: typeof data.id === 'string' ? data.id : d.id,
      governorateNameAr:
        typeof data.governorateNameAr === 'string' ? data.governorateNameAr : d.id,
      governorateNameEn:
        typeof data.governorateNameEn === 'string' ? data.governorateNameEn : d.id,
      feeUsd: typeof data.feeUsd === 'number' ? data.feeUsd : 3.5,
      estimatedDays:
        typeof data.estimatedDays === 'string' ? data.estimatedDays : undefined,
      carrierName:
        typeof data.carrierName === 'string' ? data.carrierName : undefined,
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
    };
  });
}

export async function loadShippingRatesFromFirestore(): Promise<GovernorateShippingRate[]> {
  const path = 'shipping_rates';
  try {
    const snap = await getDocs(query(collection(db, path), limit(30)));
    if (!snap.empty) {
      return mapShippingRateDocs(snap.docs);
    }
    const legacySnap = await getDocs(query(collection(db, 'shippingRates'), limit(30)));
    return mapShippingRateDocs(legacySnap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeShippingRatesFromFirestore(
  onRates: (rates: GovernorateShippingRate[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'shipping_rates';
  const q = query(collection(db, path), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      if (!snap.empty) {
        onRates(mapShippingRateDocs(snap.docs));
      }
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function saveShippingRateToFirestore(
  rate: GovernorateShippingRate
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const docId = sanitizeDocId(rate.id, 'gov');
  const ref = doc(db, 'shipping_rates', docId);
  const payload: Record<string, unknown> = {
    governorateNameAr: clampStr(rate.governorateNameAr, docId, 64),
    governorateNameEn: clampStr(rate.governorateNameEn, docId, 64),
    feeUsd: Math.max(0, Math.min(500, Math.round((Number(rate.feeUsd) || 0) * 100) / 100)),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };
  if (rate.estimatedDays?.trim()) {
    payload.estimatedDays = rate.estimatedDays.trim().slice(0, 40);
  }
  if (rate.carrierName?.trim()) {
    payload.carrierName = rate.carrierName.trim().slice(0, 120);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: docId,
        ...payload,
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shipping_rates/${docId}`);
  }
}

export async function seedShippingRatesBatchToFirestore(
  rates: GovernorateShippingRate[]
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || rates.length === 0) return false;

  const batch = writeBatch(db);
  rates.slice(0, 30).forEach((rate) => {
    const docId = sanitizeDocId(rate.id, 'gov');
    const payload: Record<string, unknown> = {
      id: docId,
      governorateNameAr: clampStr(rate.governorateNameAr, docId, 64),
      governorateNameEn: clampStr(rate.governorateNameEn, docId, 64),
      feeUsd: Math.max(0, Math.min(500, Math.round((Number(rate.feeUsd) || 0) * 100) / 100)),
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (rate.estimatedDays?.trim()) {
      payload.estimatedDays = rate.estimatedDays.trim().slice(0, 40);
    }
    if (rate.carrierName?.trim()) {
      payload.carrierName = rate.carrierName.trim().slice(0, 120);
    }
    batch.set(doc(db, 'shipping_rates', docId), payload);
  });

  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'shipping_rates');
  }
}

export async function loadOrdersForFulfillment(): Promise<OrderFulfillmentRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(60)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          orderNumber:
            typeof data.orderNumber === 'string' ? data.orderNumber : d.id,
          customerEmail:
            typeof data.customerEmail === 'string' ? data.customerEmail : '',
          status:
            typeof data.status === 'string'
              ? (data.status as ShipmentStatus)
              : 'submitted',
          governorateId:
            typeof data.governorateId === 'string' ? data.governorateId : undefined,
          governorateName:
            typeof data.governorateName === 'string'
              ? data.governorateName
              : undefined,
          itemCount: typeof data.itemCount === 'number' ? data.itemCount : 1,
          shippingCost:
            typeof data.shippingCost === 'number' ? data.shippingCost : 0,
          finalTotal: typeof data.finalTotal === 'number' ? data.finalTotal : 0,
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderFulfillmentStatus(
  orderId: string,
  status: Extract<ShipmentStatus, 'preparing' | 'in_transit' | 'delivered'>
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(orderId, 'order');
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeId}`);
  }
}

// =====================================================================
// Competitive Talent Challenges, Speed Leaderboard, Google Meet & Chat
// =====================================================================

export async function loadChallengeSubmissionsFromFirestore(
  isAdminMode = false
): Promise<ChallengeSubmission[]> {
  const path = 'challengeSubmissions';
  try {
    const q = isAdminMode
      ? query(collection(db, path), limit(80))
      : query(collection(db, path), where('isApproved', '==', true), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          cycleMonth: typeof data.cycleMonth === 'string' ? data.cycleMonth : '2026-12',
          designerUid: typeof data.designerUid === 'string' ? data.designerUid : '',
          designerName: typeof data.designerName === 'string' ? data.designerName : 'Designer',
          titleAr: typeof data.titleAr === 'string' ? data.titleAr : '',
          titleEn: typeof data.titleEn === 'string' ? data.titleEn : '',
          conceptAr: typeof data.conceptAr === 'string' ? data.conceptAr : '',
          conceptEn: typeof data.conceptEn === 'string' ? data.conceptEn : '',
          fabricSpec: typeof data.fabricSpec === 'string' ? data.fabricSpec : '',
          sketchUrl: typeof data.sketchUrl === 'string' ? data.sketchUrl : undefined,
          votesCount: typeof data.votesCount === 'number' ? data.votesCount : 0,
          isApproved: Boolean(data.isApproved),
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.votesCount - a.votesCount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitDesignChallengeEntry(
  entry: Omit<ChallengeSubmission, 'votesCount' | 'createdAtMs'>
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const docId = sanitizeDocId(entry.id || `chal-${Date.now().toString(36)}`, 'chal');
  const ref = doc(db, 'challengeSubmissions', docId);
  const payload: Record<string, unknown> = {
    id: docId,
    cycleMonth: clampStr(entry.cycleMonth, '2026-12', 32),
    designerUid: user.uid,
    designerName: clampStr(entry.designerName, user.displayName || 'Verified Designer', 160),
    titleAr: clampStr(entry.titleAr, entry.titleEn || 'تصميم كبسولة', 160),
    titleEn: clampStr(entry.titleEn, entry.titleAr || 'Capsule Design', 160),
    conceptAr: clampStr(entry.conceptAr, entry.conceptEn || 'تفصيل حصري للكبسولة', 600),
    conceptEn: clampStr(entry.conceptEn, entry.conceptAr || 'Exclusive capsule concept', 600),
    fabricSpec: clampStr(entry.fabricSpec, 'Atelier Fabric', 160),
    votesCount: 0,
    isApproved: Boolean(entry.isApproved),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (entry.sketchUrl?.trim()) {
    payload.sketchUrl = entry.sketchUrl.trim().slice(0, 500);
  }

  try {
    await setDoc(ref, payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `challengeSubmissions/${docId}`);
  }
}

export async function voteForChallengeInFirestore(
  submissionId: string
): Promise<'voted' | 'already_voted' | 'unauthenticated'> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return 'unauthenticated';

  const safeSubId = sanitizeDocId(submissionId, 'chal');
  const subRef = doc(db, 'challengeSubmissions', safeSubId);
  const voteRef = doc(db, 'challengeSubmissions', safeSubId, 'votes', user.uid);

  try {
    const existingVote = await getDoc(voteRef);
    if (existingVote.exists()) return 'already_voted';

    const subSnap = await getDoc(subRef);
    if (!subSnap.exists()) return 'already_voted';
    const currentVotes =
      typeof subSnap.data().votesCount === 'number' ? subSnap.data().votesCount : 0;

    const batch = writeBatch(db);
    batch.set(voteRef, {
      voterUid: user.uid,
      submissionId: safeSubId,
      createdAt: serverTimestamp(),
    });
    batch.update(subRef, {
      votesCount: currentVotes + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return 'voted';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `challengeSubmissions/${safeSubId}/votes/${user.uid}`);
  }
}

export async function loadWorkshopRatingsFromFirestore(): Promise<WorkshopSpeedRating[]> {
  const path = 'workshopRatings';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.updatedAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          workshopNameAr:
            typeof data.workshopNameAr === 'string' ? data.workshopNameAr : d.id,
          workshopNameEn:
            typeof data.workshopNameEn === 'string' ? data.workshopNameEn : d.id,
          governorate:
            typeof data.governorate === 'string' ? data.governorate : 'latakia',
          avgCompletionDays:
            typeof data.avgCompletionDays === 'number' ? data.avgCompletionDays : 5,
          onTimeRatePct:
            typeof data.onTimeRatePct === 'number' ? data.onTimeRatePct : 95,
          completedBatches:
            typeof data.completedBatches === 'number' ? data.completedBatches : 10,
          speedScore: typeof data.speedScore === 'number' ? data.speedScore : 90,
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
          updatedAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => b.speedScore - a.speedScore);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveWorkshopRatingToFirestore(
  rating: WorkshopSpeedRating
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const docId = sanitizeDocId(rating.id || `ws-${Date.now().toString(36)}`, 'ws');
  const ref = doc(db, 'workshopRatings', docId);
  const days = Math.max(1, Math.min(60, Math.round((Number(rating.avgCompletionDays) || 5) * 10) / 10));
  const onTime = Math.max(0, Math.min(100, Math.round((Number(rating.onTimeRatePct) || 95) * 10) / 10));
  const batches = Math.max(0, Math.min(10000, Math.round(Number(rating.completedBatches) || 0)));
  const speedScore =
    typeof rating.speedScore === 'number' && rating.speedScore > 0
      ? Math.max(0, Math.min(100, Math.round(rating.speedScore)))
      : computeWorkshopSpeedScore(days, onTime);

  try {
    await setDoc(ref, {
      id: docId,
      workshopNameAr: clampStr(rating.workshopNameAr, rating.workshopNameEn || 'مشغل لافندر', 160),
      workshopNameEn: clampStr(rating.workshopNameEn, rating.workshopNameAr || 'Lavender Workshop', 160),
      governorate: clampStr(rating.governorate, 'latakia', 64),
      avgCompletionDays: days,
      onTimeRatePct: onTime,
      completedBatches: batches,
      speedScore,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workshopRatings/${docId}`);
  }
}

export async function loadLiveMeetingsFromFirestore(
  isAdminMode: boolean,
  partnerUid?: string
): Promise<LiveMeetingSession[]> {
  const path = 'liveMeetings';
  try {
    const mapDocs = (docs: Awaited<ReturnType<typeof getDocs>>['docs']): LiveMeetingSession[] =>
      docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          title: typeof data.title === 'string' ? data.title : 'Atelier Live Meeting',
          scheduledAt: typeof data.scheduledAt === 'string' ? data.scheduledAt : '',
          meetUrl: typeof data.meetUrl === 'string' ? data.meetUrl : 'https://meet.google.com/',
          targetUid: typeof data.targetUid === 'string' ? data.targetUid : 'all',
          targetRole:
            typeof data.targetRole === 'string'
              ? (data.targetRole as LiveMeetingSession['targetRole'])
              : 'all',
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          isActive: data.isActive !== false,
          createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      });

    if (isAdminMode) {
      const snap = await getDocs(query(collection(db, path), limit(40)));
      return mapDocs(snap.docs).sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
    }

    if (!partnerUid || !VALID_ID_RE.test(partnerUid)) return [];
    const [targetedSnap, createdSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('targetUid', 'in', ['all', partnerUid]), limit(30))),
      getDocs(query(collection(db, path), where('createdBy', '==', partnerUid), limit(20))),
    ]);
    const merged = new Map<string, LiveMeetingSession>();
    for (const item of [...mapDocs(targetedSnap.docs), ...mapDocs(createdSnap.docs)]) {
      merged.set(item.id, item);
    }
    return Array.from(merged.values()).sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLiveMeetingToFirestore(
  meeting: LiveMeetingSession
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const normalizedUrl = normalizeGoogleMeetUrl(meeting.meetUrl);
  if (!isValidGoogleMeetUrl(normalizedUrl)) {
    throw new Error('Google Meet URL must start with https://meet.google.com/');
  }

  const docId = sanitizeDocId(meeting.id || `meet-${Date.now().toString(36)}`, 'meet');
  const ref = doc(db, 'liveMeetings', docId);
  const payload: Record<string, unknown> = {
    title: clampStr(meeting.title, 'استشارة إنتاجية مباشرة', 160),
    scheduledAt: clampStr(meeting.scheduledAt, '2026-12-12 18:00', 64),
    meetUrl: normalizedUrl.slice(0, 300),
    targetUid: clampStr(meeting.targetUid, 'all', 128),
    isActive: meeting.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  if (meeting.targetRole) {
    payload.targetRole = meeting.targetRole.slice(0, 40);
  }
  if (meeting.notes?.trim()) {
    payload.notes = meeting.notes.trim().slice(0, 400);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        id: docId,
        createdBy: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `liveMeetings/${docId}`);
  }
}

export async function deleteLiveMeetingFromFirestore(meetingId: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(meetingId, 'meet');
  try {
    await deleteDoc(doc(db, 'liveMeetings', safeId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `liveMeetings/${safeId}`);
  }
}

export async function loadFabricSupplyOffersFromFirestore(): Promise<FabricSupplyOffer[]> {
  const path = 'fabricSupplyOffers';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          merchantUid: typeof data.merchantUid === 'string' ? data.merchantUid : '',
          merchantName: typeof data.merchantName === 'string' ? data.merchantName : 'Fabric Merchant',
          governorate: typeof data.governorate === 'string' ? data.governorate : 'latakia',
          fabricType: typeof data.fabricType === 'string' ? data.fabricType : '',
          colorSummary: typeof data.colorSummary === 'string' ? data.colorSummary : undefined,
          availableMeters: typeof data.availableMeters === 'number' ? data.availableMeters : 0,
          rollsCount: typeof data.rollsCount === 'number' ? data.rollsCount : 0,
          pricePerMeterUsd: typeof data.pricePerMeterUsd === 'number' ? data.pricePerMeterUsd : 0,
          status:
            typeof data.status === 'string'
              ? (data.status as FabricOfferStatus)
              : 'available',
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          createdAtMs: ts?.toMillis ? ts.toMillis() : 0,
        };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveFabricSupplyOfferToFirestore(
  offer: FabricSupplyOffer
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;

  const docId = sanitizeDocId(offer.id || `offer-${Date.now().toString(36)}`, 'offer');
  const ref = doc(db, 'fabricSupplyOffers', docId);
  const basePayload: Record<string, unknown> = {
    merchantName: clampStr(offer.merchantName, user.displayName || 'تاجر أقمشة', 160),
    governorate: clampStr(offer.governorate, 'latakia', 64),
    fabricType: clampStr(offer.fabricType, 'جوخ / قماش', 120),
    availableMeters: Math.max(0, Math.min(1000000, Number(offer.availableMeters) || 0)),
    rollsCount: Math.max(0, Math.min(50000, Math.round(Number(offer.rollsCount) || 0))),
    pricePerMeterUsd: Math.max(0, Math.min(1000, Math.round((Number(offer.pricePerMeterUsd) || 0) * 100) / 100)),
    status: offer.status || 'available',
    updatedAt: serverTimestamp(),
  };
  if (offer.colorSummary?.trim()) {
    basePayload.colorSummary = offer.colorSummary.trim().slice(0, 160);
  }
  if (offer.notes?.trim()) {
    basePayload.notes = offer.notes.trim().slice(0, 400);
  }

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        id: docId,
        merchantUid: user.uid,
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `fabricSupplyOffers/${docId}`);
  }
}

export async function updateFabricOfferStatusInFirestore(
  offerId: string,
  status: FabricOfferStatus
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(offerId, 'offer');
  try {
    await updateDoc(doc(db, 'fabricSupplyOffers', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `fabricSupplyOffers/${safeId}`);
  }
}

export function subscribePartnersForAdmin(
  onUpdate: (
    partners: CommunityUserProfile[],
    newlyAddedPending: CommunityUserProfile[]
  ) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'partners';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  let isInitialSnapshot = true;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        mapDocToCommunityUser(d.id, d.data() as Record<string, unknown>, d.id)
      );
      const newlyAddedPending: CommunityUserProfile[] = [];
      list.forEach((item) => {
        const key = item.memberId || item.uid;
        if (!isInitialSnapshot && !seenIds.has(key) && item.verificationStatus === 'pending') {
          newlyAddedPending.push(item);
        }
        seenIds.add(key);
      });
      isInitialSnapshot = false;
      onUpdate(list, newlyAddedPending);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export function subscribeMyPartnerApplications(
  uid: string,
  onUpdate: (profiles: CommunityUserProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!VALID_ID_RE.test(uid)) {
    return () => {};
  }
  const path = 'partners';
  const q = query(collection(db, path), where('uid', '==', uid), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      const profiles = snap.docs
        .map((d) => mapDocToCommunityUser(uid, d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onUpdate(profiles);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export function subscribeNotificationsForAdmin(
  onUpdate: (
    notifications: AdminNotification[],
    newlyArrivedUnread: AdminNotification[]
  ) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'notifications';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
  let isInitialSnapshot = true;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snap) => {
      const items: AdminNotification[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const typeRaw = data.type as NotificationType;
        const validType: NotificationType =
          typeRaw === 'new_partner' ||
          typeRaw === 'new_message' ||
          typeRaw === 'partner_verified' ||
          typeRaw === 'client_care' ||
          typeRaw === 'new_order'
            ? typeRaw
            : 'system';
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          type: validType,
          title: typeof data.title === 'string' ? data.title : 'Notification',
          body: typeof data.body === 'string' ? data.body : '',
          relatedId: typeof data.relatedId === 'string' ? data.relatedId : d.id,
          senderName: typeof data.senderName === 'string' ? data.senderName : 'Partner',
          senderUid: typeof data.senderUid === 'string' ? data.senderUid : '',
          targetRole: 'super_admin',
          read: Boolean(data.read),
          createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
        };
      });

      const newlyArrivedUnread: AdminNotification[] = [];
      items.forEach((item) => {
        if (!isInitialSnapshot && !seenIds.has(item.id) && !item.read) {
          newlyArrivedUnread.push(item);
        }
        seenIds.add(item.id);
      });
      isInitialSnapshot = false;
      onUpdate(items, newlyArrivedUnread);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function markNotificationReadInFirestore(
  notificationId: string
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(notificationId, 'notif');
  try {
    await updateDoc(doc(db, 'notifications', safeId), { read: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${safeId}`);
  }
}

export async function markAllNotificationsReadInFirestore(
  notificationIds: string[]
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || notificationIds.length === 0) return false;
  const capped = notificationIds.slice(0, 40);
  const batch = writeBatch(db);
  capped.forEach((id) => {
    const safeId = sanitizeDocId(id, 'notif');
    batch.update(doc(db, 'notifications', safeId), { read: true });
  });
  try {
    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export function subscribeMessagesRealtime(
  onUpdate: (
    messages: SupplyChatMessage[],
    newlyArrived: SupplyChatMessage[]
  ) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'messages';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(SUPPLY_CHAT_MAX_MESSAGES)
  );
  let isInitialSnapshot = true;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snap) => {
      const items: SupplyChatMessage[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: typeof data.id === 'string' ? data.id : d.id,
          channelId: typeof data.channelId === 'string' ? data.channelId : 'supply-general',
          senderUid: typeof data.senderUid === 'string' ? data.senderUid : '',
          senderName: typeof data.senderName === 'string' ? data.senderName : 'Partner',
          senderRole:
            typeof data.senderRole === 'string' ? data.senderRole : 'workshop_manager',
          messageText: typeof data.messageText === 'string' ? data.messageText : '',
          createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
        };
      });

      const newlyArrived: SupplyChatMessage[] = [];
      items.forEach((m) => {
        if (!isInitialSnapshot && !seenIds.has(m.id)) {
          newlyArrived.push(m);
        }
        seenIds.add(m.id);
      });
      isInitialSnapshot = false;
      onUpdate(capChatMessagesTo50(items), newlyArrived);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export const subscribeSupplyChatMessages = subscribeMessagesRealtime;

export async function sendMessageToFirestore(input: {
  senderName: string;
  senderRole: string;
  messageText: string;
  channelId?: string;
}): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google or Email to send real-time messages.');
  }

  const cleanMsg = input.messageText.trim().slice(0, 500);
  if (!cleanMsg) return false;

  const rand = Math.random().toString(36).slice(2, 6);
  const msgId = sanitizeDocId(`msg-${Date.now().toString(36)}-${rand}`, 'msg');
  const msgRef = doc(db, 'messages', msgId);
  const senderDisplay = clampStr(
    input.senderName,
    user.displayName || 'Lavender Partner',
    160
  );
  const senderRoleSafe = clampStr(input.senderRole, 'workshop_manager', 40);

  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgId,
      channelId: clampStr(input.channelId, 'supply-general', 64),
      senderUid: user.uid,
      senderName: senderDisplay,
      senderRole: senderRoleSafe,
      messageText: cleanMsg,
      createdAt: serverTimestamp(),
    });

    const isAdmUser = await isStoreAdmin(user).catch(() => false);
    if (senderRoleSafe !== 'super_admin' || !isAdmUser) {
      const notifId = sanitizeDocId(`notif-${Date.now().toString(36)}-${rand}`, 'notif');
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        type: 'new_message' as NotificationType,
        title: clampStr(`رسالة جديدة من ${senderDisplay}`, 'New Partner Message', 160),
        body: clampStr(cleanMsg, 'New message in internal messenger', 400),
        relatedId: msgId,
        senderName: senderDisplay,
        senderUid: user.uid,
        targetRole: 'super_admin',
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    // Best-effort cap pruning of older messages beyond 50 (only allowed for own/admin docs)
    const allSnap = await getDocs(
      query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(80))
    ).catch(() => null);
    if (allSnap && allSnap.docs.length > SUPPLY_CHAT_MAX_MESSAGES) {
      const overflowDocs = allSnap.docs
        .slice(SUPPLY_CHAT_MAX_MESSAGES)
        .filter((d) => isAdmUser || d.data()?.senderUid === user.uid);
      if (overflowDocs.length > 0) {
        const pruneBatch = writeBatch(db);
        for (const oldDoc of overflowDocs) {
          pruneBatch.delete(oldDoc.ref);
        }
        await pruneBatch.commit().catch(() => {});
      }
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `messages/${msgId}`);
  }
}

export const sendSupplyChatMessageToFirestore = sendMessageToFirestore;

function mapDocToClientCareMessage(
  docId: string,
  data: Record<string, unknown>
): ClientCareMessage {
  const ts = data.createdAt as Timestamp | undefined;
  const senderRaw = data.senderType;
  const statusRaw = data.status;
  const senderType: ClientCareSenderType =
    senderRaw === 'admin' ? 'admin' : 'customer';
  const status: ClientCareStatus =
    statusRaw === 'replied' || statusRaw === 'resolved' ? statusRaw : 'open';
  return {
    id: typeof data.id === 'string' ? data.id : docId,
    threadId: typeof data.threadId === 'string' ? data.threadId : docId,
    customerUid: typeof data.customerUid === 'string' ? data.customerUid : docId,
    customerName:
      typeof data.customerName === 'string' ? data.customerName : 'Customer',
    customerPhone:
      typeof data.customerPhone === 'string' ? data.customerPhone : '',
    customerTag:
      typeof data.customerTag === 'string' ? data.customerTag : '[زبون]',
    senderType,
    messageText:
      typeof data.messageText === 'string' ? data.messageText : '',
    status,
    createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
  };
}

export async function sendClientCareMessageToFirestore(input: {
  threadId: string;
  customerName: string;
  customerPhone: string;
  messageText: string;
  customerTag?: string;
}): Promise<ClientCareMessage> {
  const cleanName = input.customerName.trim().slice(0, 160);
  const cleanPhone = input.customerPhone.trim().slice(0, 40);
  const cleanMsg = input.messageText.trim().slice(0, 500);
  const cleanTag = clampStr(input.customerTag, '[زبون]', 32);
  if (cleanName.length < 2) {
    throw new Error('Customer full name is required (min 2 chars).');
  }
  if (cleanPhone.length < 6) {
    throw new Error('Customer WhatsApp phone is required.');
  }
  if (!cleanMsg) {
    throw new Error('Message cannot be empty.');
  }

  const user = auth.currentUser;
  const rand = Math.random().toString(36).slice(2, 7);
  const msgId = sanitizeDocId(`cc-${Date.now().toString(36)}-${rand}`, 'cc');
  const rawThread = sanitizeDocId(input.threadId || `thr-${Date.now().toString(36)}`, 'thr').slice(0, 64);
  const threadIdSafe = rawThread.length >= 4 ? rawThread : `thr-${rawThread}`;
  const customerUid =
    user?.uid && VALID_ID_RE.test(user.uid) ? user.uid : msgId;
  const notifId = sanitizeDocId(`notif-${Date.now().toString(36)}-${rand}`, 'notif');

  const msgRef = doc(db, 'client_care_messages', msgId);
  const notifRef = doc(db, 'notifications', notifId);

  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      id: msgId,
      threadId: threadIdSafe,
      customerUid,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerTag: cleanTag,
      senderType: 'customer' as ClientCareSenderType,
      messageText: cleanMsg,
      status: 'open' as ClientCareStatus,
      createdAt: serverTimestamp(),
    });

    batch.set(notifRef, {
      id: notifId,
      type: 'client_care' as NotificationType,
      title: clampStr(`${cleanTag} خدمة العملاء · ${cleanName}`, `${cleanTag} Client Care`, 160),
      body: clampStr(`${cleanPhone} — ${cleanMsg}`, cleanMsg, 400),
      relatedId: msgId,
      senderName: cleanName,
      senderUid: customerUid,
      targetRole: 'super_admin',
      read: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return {
      id: msgId,
      threadId: threadIdSafe,
      customerUid,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerTag: cleanTag,
      senderType: 'customer',
      messageText: cleanMsg,
      status: 'open',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `client_care_messages/${msgId}`);
  }
}

export function subscribeClientCareMessagesForAdmin(
  onUpdate: (
    messages: ClientCareMessage[],
    newlyArrivedCustomerMsgs: ClientCareMessage[]
  ) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'client_care_messages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(120));
  let isInitialSnapshot = true;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToClientCareMessage(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.createdAtMs - b.createdAtMs);

      const newlyArrivedCustomerMsgs: ClientCareMessage[] = [];
      items.forEach((m) => {
        if (!isInitialSnapshot && !seenIds.has(m.id) && m.senderType === 'customer') {
          newlyArrivedCustomerMsgs.push(m);
        }
        seenIds.add(m.id);
      });
      isInitialSnapshot = false;
      onUpdate(items, newlyArrivedCustomerMsgs);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export function subscribeMyClientCareMessages(
  uid: string,
  onUpdate: (messages: ClientCareMessage[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!VALID_ID_RE.test(uid)) {
    return () => {};
  }
  const path = 'client_care_messages';
  const q = query(
    collection(db, path),
    where('customerUid', '==', uid),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToClientCareMessage(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function replyClientCareFromAdminInFirestore(input: {
  threadId: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  messageText: string;
}): Promise<ClientCareMessage | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const cleanMsg = input.messageText.trim().slice(0, 500);
  if (!cleanMsg) return null;

  const rand = Math.random().toString(36).slice(2, 7);
  const msgId = sanitizeDocId(`cc-adm-${Date.now().toString(36)}-${rand}`, 'cc-adm');
  const threadIdSafe = sanitizeDocId(input.threadId, 'thr').slice(0, 64);
  const customerUidSafe = sanitizeDocId(input.customerUid, msgId);
  const customerNameSafe = clampStr(input.customerName, 'Customer', 160);
  const customerPhoneSafe = clampStr(input.customerPhone, '000000', 40);

  try {
    await setDoc(doc(db, 'client_care_messages', msgId), {
      id: msgId,
      threadId: threadIdSafe.length >= 4 ? threadIdSafe : `thr-${threadIdSafe}`,
      customerUid: customerUidSafe,
      customerName: customerNameSafe,
      customerPhone: customerPhoneSafe,
      customerTag: '[زبون]',
      senderType: 'admin' as ClientCareSenderType,
      messageText: cleanMsg,
      status: 'replied' as ClientCareStatus,
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      threadId: threadIdSafe.length >= 4 ? threadIdSafe : `thr-${threadIdSafe}`,
      customerUid: customerUidSafe,
      customerName: customerNameSafe,
      customerPhone: customerPhoneSafe,
      customerTag: '[زبون]',
      senderType: 'admin',
      messageText: cleanMsg,
      status: 'replied',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `client_care_messages/${msgId}`);
  }
}

export async function updateClientCareStatusInFirestore(
  msgId: string,
  status: ClientCareStatus
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(msgId, 'cc');
  try {
    await updateDoc(doc(db, 'client_care_messages', safeId), { status });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `client_care_messages/${safeId}`);
  }
}

export async function loadStoreContactPhoneFromFirestore(): Promise<string | null> {
  const docPath = 'storeSettings/public';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return typeof data.contactPhone === 'string' ? data.contactPhone.trim().slice(0, 40) : '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveStoreContactPhoneToFirestore(contactPhone: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const cleanPhone = contactPhone.trim().slice(0, 40);
  const docPath = 'storeSettings/public';
  try {
    const existingSnap = await getDoc(doc(db, 'storeSettings', 'public'));
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as Record<string, unknown>)
      : null;
    const payload: Record<string, unknown> = {
      id: 'public',
      contactPhone: cleanPhone,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (existingData && Array.isArray(existingData.capsulePieceIds)) {
      payload.capsulePieceIds = existingData.capsulePieceIds
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 40);
    }
    await setDoc(doc(db, 'storeSettings', 'public'), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function loadCapsulePieceIdsFromFirestore(): Promise<string[] | null> {
  const docPath = 'storeSettings/public';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    if (!Array.isArray(data.capsulePieceIds)) return null;
    return data.capsulePieceIds
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, 40);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveCapsulePieceIdsToFirestore(pieceIds: string[]): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const admin = await isStoreAdmin(user);
  if (!admin) return false;

  const cleanIds = Array.from(
    new Set(
      pieceIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0)
    )
  ).slice(0, 40);
  const docPath = 'storeSettings/public';
  try {
    const existingSnap = await getDoc(doc(db, 'storeSettings', 'public'));
    const existingPhone =
      existingSnap.exists() && typeof existingSnap.data()?.contactPhone === 'string'
        ? (existingSnap.data().contactPhone as string).trim().slice(0, 40)
        : '';
    await setDoc(doc(db, 'storeSettings', 'public'), {
      id: 'public',
      contactPhone: existingPhone,
      capsulePieceIds: cleanIds,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

function mapDocToCustomerOrder(
  docId: string,
  data: Record<string, unknown>
): CustomerOrderRecord {
  const tsCreated = data.createdAt as Timestamp | undefined;
  const tsUpdated = data.updatedAt as Timestamp | undefined;
  const rawStatus = data.status;
  const status: CustomerOrderStatus =
    rawStatus === 'processing' ||
    rawStatus === 'shipped' ||
    rawStatus === 'delivered' ||
    rawStatus === 'cancelled' ||
    rawStatus === 'returned' ||
    rawStatus === 'exchanged'
      ? rawStatus
      : 'pending';

  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: CustomerOrderLineItem[] = rawItems
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      pieceId: typeof entry.pieceId === 'string' ? entry.pieceId : '',
      code: typeof entry.code === 'string' ? entry.code : '',
      name: typeof entry.name === 'string' ? entry.name : '',
      arabicName: typeof entry.arabicName === 'string' ? entry.arabicName : '',
      colorId: typeof entry.colorId === 'string' ? entry.colorId : '',
      size: typeof entry.size === 'string' ? entry.size : '',
      qty: typeof entry.qty === 'number' ? entry.qty : 1,
      unitPrice: typeof entry.unitPrice === 'number' ? entry.unitPrice : 0,
      lineTotal: typeof entry.lineTotal === 'number' ? entry.lineTotal : 0,
    }));

  return {
    id: typeof data.id === 'string' ? data.id : docId,
    orderNumber: typeof data.orderNumber === 'string' ? data.orderNumber : docId,
    customerName: typeof data.customerName === 'string' ? data.customerName : '',
    customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '',
    customerAddress: typeof data.customerAddress === 'string' ? data.customerAddress : '',
    governorateId: typeof data.governorateId === 'string' ? data.governorateId : '',
    governorateNameAr:
      typeof data.governorateNameAr === 'string' ? data.governorateNameAr : '',
    governorateNameEn:
      typeof data.governorateNameEn === 'string' ? data.governorateNameEn : '',
    items,
    itemCount: typeof data.itemCount === 'number' ? data.itemCount : items.length,
    subtotalUsd: typeof data.subtotalUsd === 'number' ? data.subtotalUsd : 0,
    discountUsd: typeof data.discountUsd === 'number' ? data.discountUsd : 0,
    shippingFeeUsd: typeof data.shippingFeeUsd === 'number' ? data.shippingFeeUsd : 0,
    totalUsd: typeof data.totalUsd === 'number' ? data.totalUsd : 0,
    status,
    inventoryDeducted: Boolean(data.inventoryDeducted),
    deductedMonthKey:
      typeof data.deductedMonthKey === 'string' ? data.deductedMonthKey : undefined,
    customerUid: typeof data.customerUid === 'string' ? data.customerUid : undefined,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    createdAtMs: tsCreated?.toMillis ? tsCreated.toMillis() : Date.now(),
    updatedAtMs: tsUpdated?.toMillis ? tsUpdated.toMillis() : undefined,
  };
}

export async function createCustomerOrderInFirestore(input: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  governorateId: string;
  governorateNameAr: string;
  governorateNameEn: string;
  items: CustomerOrderLineItem[];
  itemCount: number;
  subtotalUsd: number;
  discountUsd: number;
  shippingFeeUsd: number;
  totalUsd: number;
  notes?: string;
}): Promise<CustomerOrderRecord> {
  const cleanName = input.customerName.trim().slice(0, 160);
  const cleanPhone = input.customerPhone.trim().slice(0, 40);
  const cleanAddress = input.customerAddress.trim().slice(0, 300);
  if (cleanName.length < 2) {
    throw new Error('Customer full name is required (min 2 characters).');
  }
  if (cleanPhone.length < 6) {
    throw new Error('Valid customer phone / WhatsApp is required.');
  }
  if (cleanAddress.length < 4) {
    throw new Error('Detailed delivery address is required.');
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Shopping cart is empty.');
  }

  const rand = Math.random().toString(36).slice(2, 7);
  const orderId = sanitizeDocId(`ord-${Date.now().toString(36)}-${rand}`, 'ord');
  const orderNumberSafe = clampStr(
    input.orderNumber.replace(/[^a-zA-Z0-9_-]/g, ''),
    orderId,
    40
  );
  const govIdSafe = sanitizeDocId(input.governorateId, 'latakia').slice(0, 48);
  const govArSafe = clampStr(input.governorateNameAr, govIdSafe, 64);
  const govEnSafe = clampStr(input.governorateNameEn, govIdSafe, 64);

  const sanitizedItems: CustomerOrderLineItem[] = input.items.slice(0, 40).map((item) => ({
    pieceId: clampStr(item.pieceId, 'piece', 120),
    code: clampStr(item.code, 'LF', 40),
    name: clampStr(item.name, 'Capsule Piece', 160),
    arabicName: clampStr(item.arabicName, 'قطعة', 160),
    colorId: clampStr(item.colorId, 'pastel-lavender', 40),
    size: clampStr(item.size, 'M', 24),
    qty: Math.max(1, Math.min(50, Math.round(Number(item.qty) || 1))),
    unitPrice: Math.max(0, Math.round((Number(item.unitPrice) || 0) * 100) / 100),
    lineTotal: Math.max(0, Math.round((Number(item.lineTotal) || 0) * 100) / 100),
  }));

  const safeItemCount = Math.max(1, Math.min(100, Math.round(Number(input.itemCount) || 1)));
  const safeSubtotal = Math.max(0, Math.min(500000, Math.round((Number(input.subtotalUsd) || 0) * 100) / 100));
  const safeDiscount = Math.max(0, Math.min(500000, Math.round((Number(input.discountUsd) || 0) * 100) / 100));
  const safeShipping = Math.max(0, Math.min(500, Math.round((Number(input.shippingFeeUsd) || 0) * 100) / 100));
  const safeTotal = Math.max(0, Math.min(500500, Math.round((Number(input.totalUsd) || 0) * 100) / 100));

  const user = auth.currentUser;
  const hasValidAuthUid = Boolean(user?.uid && VALID_ID_RE.test(user.uid));
  const customerUidVal = hasValidAuthUid ? user!.uid : undefined;

  const orderDoc: Record<string, unknown> = {
    id: orderId,
    orderNumber: orderNumberSafe.length >= 3 ? orderNumberSafe : orderId,
    customerName: cleanName,
    customerPhone: cleanPhone,
    customerAddress: cleanAddress,
    governorateId: govIdSafe.length >= 2 ? govIdSafe : 'latakia',
    governorateNameAr: govArSafe.length >= 2 ? govArSafe : 'اللاذقية',
    governorateNameEn: govEnSafe.length >= 2 ? govEnSafe : 'Latakia',
    items: sanitizedItems,
    itemCount: safeItemCount,
    subtotalUsd: safeSubtotal,
    discountUsd: safeDiscount,
    shippingFeeUsd: safeShipping,
    totalUsd: safeTotal,
    status: 'pending' as CustomerOrderStatus,
    inventoryDeducted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (customerUidVal) {
    orderDoc.customerUid = customerUidVal;
  }
  const cleanNotes = input.notes?.trim().slice(0, 300);
  if (cleanNotes) {
    orderDoc.notes = cleanNotes;
  }

  const notifId = sanitizeDocId(`notif-${Date.now().toString(36)}-${rand}`, 'notif');
  const notifDoc: Record<string, unknown> = {
    id: notifId,
    type: 'new_order' as NotificationType,
    title: clampStr(`طلب جديد #${orderDoc.orderNumber} · ${cleanName}`, 'New Storefront Order', 160),
    body: clampStr(
      `${govArSafe} · ${safeItemCount} قطع · الإجمالي $${safeTotal.toFixed(2)} — ${cleanPhone}`,
      `New order $${safeTotal.toFixed(2)}`,
      400
    ),
    relatedId: orderId,
    senderName: cleanName,
    senderUid: customerUidVal ?? orderId,
    targetRole: 'super_admin',
    read: false,
    createdAt: serverTimestamp(),
  };

  const docPath = `customer_orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'customer_orders', orderId), orderDoc);
    batch.set(doc(db, 'notifications', notifId), notifDoc);
    await batch.commit();

    return {
      id: orderId,
      orderNumber: orderDoc.orderNumber as string,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerAddress: cleanAddress,
      governorateId: orderDoc.governorateId as string,
      governorateNameAr: orderDoc.governorateNameAr as string,
      governorateNameEn: orderDoc.governorateNameEn as string,
      items: sanitizedItems,
      itemCount: safeItemCount,
      subtotalUsd: safeSubtotal,
      discountUsd: safeDiscount,
      shippingFeeUsd: safeShipping,
      totalUsd: safeTotal,
      status: 'pending',
      inventoryDeducted: false,
      customerUid: customerUidVal,
      notes: cleanNotes,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export function subscribeCustomerOrdersForAdmin(
  onUpdate: (
    orders: CustomerOrderRecord[],
    newlyArrivedPending: CustomerOrderRecord[]
  ) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'customer_orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
  let isInitialSnapshot = true;
  const seenIds = new Set<string>();

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) =>
        mapDocToCustomerOrder(d.id, d.data() as Record<string, unknown>)
      );
      const newlyArrivedPending: CustomerOrderRecord[] = [];
      items.forEach((order) => {
        if (!isInitialSnapshot && !seenIds.has(order.id) && order.status === 'pending') {
          newlyArrivedPending.push(order);
        }
        seenIds.add(order.id);
      });
      isInitialSnapshot = false;
      onUpdate(items, newlyArrivedPending);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function updateCustomerOrderInFirestore(
  orderId: string,
  patch: {
    status?: CustomerOrderStatus;
    inventoryDeducted?: boolean;
    deductedMonthKey?: string;
    notes?: string;
  }
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const safeId = sanitizeDocId(orderId, 'ord');
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status) {
    payload.status = patch.status;
  }
  if (typeof patch.inventoryDeducted === 'boolean') {
    payload.inventoryDeducted = patch.inventoryDeducted;
  }
  if (patch.deductedMonthKey?.trim()) {
    payload.deductedMonthKey = patch.deductedMonthKey.trim().slice(0, 32);
  }
  if (typeof patch.notes === 'string') {
    payload.notes = patch.notes.trim().slice(0, 300);
  }

  try {
    await updateDoc(doc(db, 'customer_orders', safeId), payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `customer_orders/${safeId}`);
  }
}



