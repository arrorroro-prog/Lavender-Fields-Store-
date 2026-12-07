import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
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
  DEFAULT_DESIGNERS,
  DesignerProfile,
  normalizeSkuCode,
} from '../data/designersAtelier';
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
  if (user.email?.toLowerCase() === ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function loadFirestoreCatalog(): Promise<CapsulePiece[] | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(50)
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
      const fallback = CAPSULE_PIECES.find((p) => p.id === id);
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

      return {
        id: typeof data.id === 'string' ? data.id : id,
        code: typeof data.code === 'string' ? data.code : 'LF-01',
        name: typeof data.name === 'string' ? data.name : id,
        arabicName:
          typeof data.arabicName === 'string' ? data.arabicName : id,
        price:
          typeof data.price === 'number' && data.price > 0
            ? data.price
            : (fallback?.price ?? 95),
        category: resolveCategory(
          String(data.category ?? ''),
          `${String(data.name ?? '')} ${String(data.arabicName ?? '')}`
        ),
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
        tagline: typeof data.tagline === 'string' ? data.tagline : '',
        arabicTagline:
          typeof data.arabicTagline === 'string' ? data.arabicTagline : '',
        image:
          typeof data.image === 'string' && data.image.trim() !== ''
            ? data.image
            : fallback?.image,
        imageAlt:
          typeof data.imageAlt === 'string' ? data.imageAlt : String(data.name ?? id),
        arabicImageAlt:
          typeof data.arabicImageAlt === 'string'
            ? data.arabicImageAlt
            : String(data.arabicName ?? id),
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
      };
    });

    return pieces.length > 0 ? pieces : null;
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

    const basePayload: Record<string, unknown> = {
      code: clampStr(piece.code, `LF-${idx + 1}`, 32),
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
      piece.image.trim().length <= 500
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

  const basePayload: Record<string, unknown> = {
    code: clampStr(piece.code, `LF-${sortOrder + 1}`, 32),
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
    piece.image.trim().length <= 500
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
    await deleteDoc(ref);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${docId}`);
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

    return snap.docs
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
