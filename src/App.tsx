import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { User } from 'firebase/auth';
import { initHeroCanvas } from './webgl/heroCanvas';
import {
  CAPSULE_PIECES,
  CapsulePiece,
  CATEGORY_FILTERS,
  CATEGORY_LABELS,
  CategoryFilter,
  COLOR_MAP,
  ColorId,
  CURATED_LOOKS,
  CuratedLook,
  DENIM_CUTS,
  DENIM_SUBCATEGORY_LABELS,
  DenimCutId,
  DenimSubcategory,
  FABRIC_LABELS,
  FABRIC_TROUSER_TYPES,
  FabricTrouserType,
  FabricType,
  FREE_SHIPPING_THRESHOLD,
  getBundleDiscountRate,
  HERO_STOREFRONT_IMAGE,
  HOUSE_COLORS,
  Language,
  LUXURY_PACKAGING_IMAGE,
  SIZE_GUIDE_BY_CATEGORY,
  SIZES,
  SizeLabel,
  STANDARD_SHIPPING_FEE,
  TOPS_SUBCATEGORIES,
  TopsSubcategory,
  COAT_SUBCATEGORIES,
  CoatSubcategory,
  SEASON_OPTIONS,
  SeasonId,
  SEASON_LABEL_MAP,
  OCCASION_OPTIONS,
  OccasionId,
  OCCASION_LABEL_MAP,
  getPieceSeasonTags,
  getPieceOccasionTags,
  getPiecePrimarySeason,
  getPiecePrimaryOccasion,
} from './data/capsule';
import { DENIM_CATALOG_PIECES } from './data/denimCatalog';
import { FABRIC_TROUSERS_CATALOG } from './data/fabricsCatalog';
import { TOPS_BLOUSES_CATALOG } from './data/topsCatalog';
import { COATS_JACKETS_CATALOG } from './data/coatsCatalog';
import {
  ALL_CANONICAL_CATALOG_PIECES,
  isImageValidForPiece,
  isLivePriceConsistentWithPiece,
  reconcileCanonicalPiece,
  sanitizeCustomPhotoMap,
} from './data/catalogSanitizer';
import {
  ACTIVE_SHEET_URL_STORAGE_KEY,
  extractSpreadsheetId,
  isValidGoogleSheetsInput,
  StorefrontLivePriceEntry,
} from './data/sheetsCatalog';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  LavenderStoryChapter,
  SHARE_LEAD_TEXT,
} from './data/brandStories';
import {
  CUSTOM_DESIGNERS_STORAGE_KEY,
  DEFAULT_DESIGNERS,
  DesignerProfile,
  findDesignerBySku,
  normalizeSkuCode,
} from './data/designersAtelier';
import { AtelierGarmentPlate } from './components/AtelierGarmentPlate';
import { StackedProductDeck } from './components/StackedProductDeck';
import { AddModelModal } from './components/AddModelModal';
import { DesignersAtelierSection } from './components/DesignersAtelierSection';
import {
  createInitialErpCycles,
  DEFAULT_CONNECTORS_CONFIG,
  ERP_CONNECTORS_STORAGE_KEY,
  ErpConnectorConfig,
  ErpModelStockItem,
  ErpMonthCycle,
  isNonProductInventoryRow,
  resetErpCyclesToOfficialNovember,
  resolveSingleMonthCycle,
  sanitizeModelsInventoryList,
  sanitizeSalesBreakdownList,
  saveSingleMonthCycleToLocalStorage,
} from './data/erpSystem';
import {
  hasArabicCharacters,
  standardizeLegacyOrCustomSku,
} from './data/skuArchitecture';
import {
  computeStorefrontStockIndex,
  getBaseModelKeyFromSku,
  getPieceStockSummary,
  rebuildCycleDerivedFinancials,
} from './data/skuStoreBridge';
import {
  AdminModalTab,
  GoogleSheetsCatalogModal,
} from './components/GoogleSheetsCatalogModal';
import {
  FullWorkbookSyncResult,
  getAccessToken,
  LIVE_PRICES_STORAGE_KEY,
  syncFullWorkbookPublic,
  syncFullWorkbookWithToken,
} from './firebase/googleWorkspace';
import { LavenderStoriesSection } from './components/LavenderStoriesSection';
import { CommunityMapSection } from './components/CommunityMapSection';
import { CapsuleChallengeSection } from './components/CapsuleChallengeSection';
import {
  CommunityAuthPortalModal,
  PortalModalTab,
} from './components/CommunityAuthPortalModal';
import {
  ClientCareModal,
  GatewayPartnerRouteRequest,
} from './components/ClientCareModal';
import {
  AdminNotification,
  capChatMessagesTo50,
  ChallengeSubmission,
  ClientCareMessage,
  ClientCareStatus,
  FabricOfferStatus,
  FabricSupplyOffer,
  INITIAL_CHALLENGE_SUBMISSIONS,
  INITIAL_FABRIC_OFFERS,
  INITIAL_LIVE_MEETINGS,
  INITIAL_SUPPLY_CHAT_MESSAGES,
  INITIAL_WORKSHOP_RATINGS,
  LF_CHALLENGES_KEY,
  LF_CHALLENGE_VOTES_KEY,
  LF_FABRIC_OFFERS_KEY,
  LF_MEETINGS_KEY,
  LF_SUPPLY_CHAT_KEY,
  LF_WORKSHOP_RATINGS_KEY,
  LiveMeetingSession,
  loadLocalJson,
  saveLocalJson,
  SupplyChatMessage,
  WorkshopSpeedRating,
} from './data/collaborationEcosystem';
import {
  CommunityUserProfile,
  CustomerOrderRecord,
  CustomerOrderStatus,
  DEFAULT_SHIPPING_RATES,
  getGovernorateLabel,
  GOVERNORATE_BY_ID,
  GovernorateShippingRate,
  isValidSyrianOrIntlPhone,
  LF_COMMUNITY_DIR_KEY,
  LF_COMMUNITY_USERS_KEY,
  LF_CUSTOMER_ORDERS_KEY,
  LF_SELECTED_GOV_KEY,
  LF_SHIPPING_RATES_KEY,
  PublicPartnerPin,
  PublicPartnerRole,
  ROLE_METADATA,
  SEED_PUBLIC_PARTNER_PINS,
  SYRIAN_GOVERNORATES,
  UserRole,
} from './data/communitySupplyChain';
import {
  ADMIN_EMAIL,
  auth,
  isBootstrapAdminEmail,
  signInAdminWithGoogle,
  subscribeFirebaseAuth,
  uploadImageToFirebaseStorage,
} from './firebase/client';
import {
  cleanupAndStandardizeFirestoreCyclesAndProducts,
  createCustomerOrderInFirestore,
  deleteLiveMeetingFromFirestore,
  deleteProductFromFirestore,
  ensureSuperAdminRecords,
  isStoreAdmin,
  loadChallengeSubmissionsFromFirestore,
  loadErpConnectorConfig,
  loadErpCyclesFromFirestore,
  loadFabricSupplyOffersFromFirestore,
  loadFirestoreCatalog,
  loadFirestoreDesigners,
  loadLiveMeetingsFromFirestore,
  loadMyCommunityProfile,
  loadSingleProductionCycleFromFirestore,
  loadShippingRatesFromFirestore,
  loadCapsulePieceIdsFromFirestore,
  loadStoreContactPhoneFromFirestore,
  loadStorefrontMediaOverrides,
  loadUserWishlist,
  loadVerifiedPublicDirectory,
  loadWorkshopRatingsFromFirestore,
  markAllNotificationsReadInFirestore,
  markNotificationReadInFirestore,
  markStorefrontProductDeleted,
  migrateAllCatalogProductsToFirestore,
  replyClientCareFromAdminInFirestore,
  saveErpConnectorConfig,
  saveErpCycleToFirestore,
  saveFabricSupplyOfferToFirestore,
  saveLiveMeetingToFirestore,
  saveOrderToFirestore,
  saveShippingRateToFirestore,
  saveCapsulePieceIdsToFirestore,
  saveStoreContactPhoneToFirestore,
  saveStorefrontLookPhoto,
  saveUserWishlist,
  saveWorkshopRatingToFirestore,
  seedShippingRatesBatchToFirestore,
  sendClientCareMessageToFirestore,
  sendMessageToFirestore,
  submitDesignChallengeEntry,
  subscribeClientCareMessagesForAdmin,
  subscribeCustomerOrdersForAdmin,
  subscribeMessagesRealtime,
  subscribeMyClientCareMessages,
  subscribeMyPartnerApplications,
  subscribeNotificationsForAdmin,
  subscribePartnersForAdmin,
  subscribeShippingRatesFromFirestore,
  subscribeVerifiedPublicDirectory,
  updateClientCareStatusInFirestore,
  updateCustomerOrderInFirestore,
  updateFabricOfferStatusInFirestore,
  upsertSingleProductInFirestore,
  voteForChallengeInFirestore,
} from './firebase/firestoreStore';
import {
  loadAdminSoundEnabled,
  playAdminNotificationChime,
  saveAdminSoundEnabled,
} from './utils/adminSound';

// Official Lavender Fields Admin & Dynamic Contact Settings
const STORE_CONTACT_PHONE_STORAGE_KEY = 'lf_store_contact_phone_v1';
const STORE_INQUIRIES_STORAGE_KEY = 'lf_store_inquiries_v1';
const DEFAULT_ADMIN_PIN = 'LF2026';
const ACCEPTED_ADMIN_PINS = new Set(['LF2026', '2026', '1234']);
const ADMIN_CUSTOM_PIN_STORAGE_KEY = 'lf_admin_custom_pin_v1';

interface StorePhoneInfo {
  hasPhone: boolean;
  display: string;
  e164: string;
  tel: string;
}

function normalizeStorePhone(raw: string): StorePhoneInfo {
  const display = raw.trim().slice(0, 40);
  const digitsOnly = display.replace(/\D/g, '');
  if (digitsOnly.length < 6) {
    return { hasPhone: false, display: '', e164: '', tel: '' };
  }
  let e164 = digitsOnly;
  if (e164.startsWith('00')) {
    e164 = e164.slice(2);
  } else if (e164.startsWith('09') && e164.length === 10) {
    // Normalize Syrian 10-digit mobile (09xxxxxxxx -> 9639xxxxxxxx) for reliable wa.me routing
    e164 = `963${e164.slice(1)}`;
  }
  const tel = display.startsWith('+') ? `+${digitsOnly}` : `+${e164}`;
  return { hasPhone: true, display, e164, tel };
}

interface BagItem {
  pieceId: string;
  colorId: ColorId;
  size: SizeLabel;
  qty: number;
}

interface PieceSelection {
  colorId: ColorId;
  size: SizeLabel;
}

interface OrderReceipt {
  orderNumber: string;
  itemCount: number;
  totalPaid: number;
  savedAmount: number;
  whatsappHref: string;
  messageText: string;
  savedToFirebase?: boolean;
  customerName?: string;
  governorateName?: string;
  shippingFee?: number;
  isConfirmedStoreOrder?: boolean;
}

function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

function getSizeRowCountClass(count: number): string {
  if (count === 1) return 'is-one';
  if (count === 2) return 'is-two';
  if (count === 3) return 'is-three';
  if (count === 4) return 'is-four';
  if (count === 5) return 'is-five';
  if (count === 6) return 'is-six';
  if (count >= 7) return 'is-seven';
  return '';
}

const LEGACY_CATEGORY_ALIASES: Record<string, Exclude<CategoryFilter, 'All'>> = {
  'Outerwear & Tailoring': 'Coats & Jackets',
  'Trousers & Skirts': 'Fabric Trousers',
  'Silk & Knitwear': 'Shirts & Blouses',
};

function resolveSafeCategory(rawCat: unknown): Exclude<CategoryFilter, 'All'> {
  if (typeof rawCat === 'string') {
    if (rawCat !== 'All' && rawCat in CATEGORY_LABELS) {
      return rawCat as Exclude<CategoryFilter, 'All'>;
    }
    if (rawCat in LEGACY_CATEGORY_ALIASES) {
      return LEGACY_CATEGORY_ALIASES[rawCat];
    }
  }
  return 'Capsule Editions';
}

function sanitizeStoredCapsulePiece(raw: unknown): CapsulePiece | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Partial<CapsulePiece>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (
    (typeof item.code === 'string' && hasArabicCharacters(item.code)) ||
    isNonProductInventoryRow(
      typeof item.code === 'string' ? item.code : item.id,
      `${typeof item.arabicName === 'string' ? item.arabicName : ''} ${typeof item.name === 'string' ? item.name : ''}`
    )
  ) {
    return null;
  }

  const validColors = Array.isArray(item.availableColors)
    ? item.availableColors.filter((c): c is ColorId => typeof c === 'string' && c in COLOR_MAP)
    : [];
  const defaultColor: ColorId =
    typeof item.defaultColor === 'string' && item.defaultColor in COLOR_MAP
      ? (item.defaultColor as ColorId)
      : validColors[0] ?? 'pastel-lavender';
  const availableColors: ColorId[] =
    validColors.length > 0
      ? validColors.includes(defaultColor)
        ? validColors
        : [defaultColor, ...validColors]
      : [defaultColor];

  const defaultSpecs = {
    composition: 'Atelier Fabric',
    weight: 'All-season weight',
    origin: 'Lavender Fields Atelier',
    construction: 'Tailored finish',
    care: 'Specialist care',
  };

  return reconcileCanonicalPiece({
    ...(item as CapsulePiece),
    id: item.id,
    code: typeof item.code === 'string' && item.code ? item.code : item.id.toUpperCase(),
    name: typeof item.name === 'string' && item.name ? item.name : (item.arabicName ?? item.id),
    arabicName:
      typeof item.arabicName === 'string' && item.arabicName
        ? item.arabicName
        : (item.name ?? item.id),
    price:
      typeof item.price === 'number' && Number.isFinite(item.price) && item.price > 0
        ? item.price
        : 0,
    category: resolveSafeCategory(item.category),
    fabricType:
      item.fabricType === 'merino' ||
      item.fabricType === 'virgin-wool' ||
      item.fabricType === 'silk'
        ? item.fabricType
        : 'virgin-wool',
    tagline: typeof item.tagline === 'string' ? item.tagline : '',
    arabicTagline: typeof item.arabicTagline === 'string' ? item.arabicTagline : '',
    defaultColor,
    availableColors,
    specs:
      item.specs && typeof item.specs === 'object'
        ? { ...defaultSpecs, ...item.specs }
        : defaultSpecs,
    arabicSpecs:
      item.arabicSpecs && typeof item.arabicSpecs === 'object'
        ? { ...defaultSpecs, ...item.arabicSpecs }
        : defaultSpecs,
  });
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('lf_lang_v1');
      return saved === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('lf_theme_v1');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const isAr = lang === 'ar';
  const isDark = theme === 'dark';
  const [catalogPieces, setCatalogPieces] = useState<CapsulePiece[]>(() =>
    CAPSULE_PIECES.map(reconcileCanonicalPiece)
  );
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('All');
  const [seasonFilter, setSeasonFilter] = useState<'all' | SeasonId>('all');
  const [occasionFilter, setOccasionFilter] = useState<'all' | OccasionId>('all');
  const [designerFilterId, setDesignerFilterId] = useState<string | null>(null);
  const [designers, setDesigners] = useState<DesignerProfile[]>(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOM_DESIGNERS_STORAGE_KEY);
      if (!saved) return DEFAULT_DESIGNERS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_DESIGNERS;
      const cleaned = parsed
        .filter((d): d is DesignerProfile => Boolean(d && typeof d === 'object' && d.id))
        .map((d) => ({
          ...d,
          linkedCodes: Array.isArray(d.linkedCodes)
            ? Array.from(
                new Set(
                  d.linkedCodes
                    .map((c) => String(c ?? '').trim())
                    .filter((c) => Boolean(c) && !hasArabicCharacters(c))
                    .map((c) => standardizeLegacyOrCustomSku(c))
                )
              )
            : [],
        }));
      return cleaned.length > 0 ? cleaned : DEFAULT_DESIGNERS;
    } catch {
      return DEFAULT_DESIGNERS;
    }
  });
  const [priceSort, setPriceSort] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [colorFilter, setColorFilter] = useState<'all' | ColorId>('all');
  const [fabricFilter, setFabricFilter] = useState<FabricType>('all');
  const [showWishlistOnly, setShowWishlistOnly] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('lf_wishlist_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const wishlistRef = useRef<string[]>(wishlist);
  wishlistRef.current = wishlist;

  // Per-look size selection for the 2x2 Curated Outfit Lookbook
  const [lookSizes, setLookSizes] = useState<Record<string, SizeLabel>>(() =>
    CURATED_LOOKS.reduce(
      (acc, look) => {
        acc[look.id] = 'M';
        return acc;
      },
      {} as Record<string, SizeLabel>
    )
  );

  // Custom owner-added models & admin edits persisted locally (and synced to Firestore when signed in)
  const [customModels, setCustomModels] = useState<CapsulePiece[]>(() => {
    try {
      const saved = window.localStorage.getItem('lf_custom_models_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((item) => sanitizeStoredCapsulePiece(item))
        .filter((item): item is CapsulePiece => item !== null);
    } catch {
      return [];
    }
  });
  const [editedModels, setEditedModels] = useState<Record<string, CapsulePiece>>(() => {
    try {
      const saved = window.localStorage.getItem('lf_edited_models_v1');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {};
      }
      const next: Record<string, CapsulePiece> = {};
      for (const [k, val] of Object.entries(parsed as Record<string, unknown>)) {
        const sanitized = sanitizeStoredCapsulePiece(val);
        if (sanitized) next[k] = sanitized;
      }
      return next;
    } catch {
      return {};
    }
  });

  // Per-piece configuration used in Quick-View Modal & Product Cards
  const [selections, setSelections] = useState<Record<string, PieceSelection>>(
    () =>
      [
        ...CAPSULE_PIECES,
        ...DENIM_CATALOG_PIECES,
        ...FABRIC_TROUSERS_CATALOG,
        ...TOPS_BLOUSES_CATALOG,
        ...COATS_JACKETS_CATALOG,
      ].reduce(
        (acc, piece) => {
          const allowed = piece.availableSizes ?? SIZES;
          acc[piece.id] = {
            colorId: piece.defaultColor,
            size: allowed.includes('M') ? 'M' : (allowed[0] ?? 'M'),
          };
          return acc;
        },
        {} as Record<string, PieceSelection>
      )
  );

  // Quick-View, Denim & Fabrics Dropdowns, Mobile Navigation, Add/Edit Model, Admin Mode & Google Sheets Modal state
  const [quickViewPieceId, setQuickViewPieceId] = useState<string | null>(null);
  const [qvShowAtelierPlate, setQvShowAtelierPlate] = useState<boolean>(false);
  const [qvZoomed, setQvZoomed] = useState<boolean>(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState<boolean>(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState<boolean>(false);
  const [adminModalTab, setAdminModalTab] = useState<AdminModalTab>('erp-bi');
  const [adminMode, setAdminMode] = useState<boolean>(false);
  const adminModeRef = useRef<boolean>(adminMode);
  adminModeRef.current = adminMode;
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [adminGoogleAuthBusy, setAdminGoogleAuthBusy] = useState<boolean>(false);
  const [remoteDeletedIds, setRemoteDeletedIds] = useState<string[]>([]);
  const firestoreProductsRef = useRef<Map<string, CapsulePiece>>(new Map());
  const [adminStatusNote, setAdminStatusNote] = useState<string | null>(null);
  const [adminPinModalOpen, setAdminPinModalOpen] = useState<boolean>(false);
  const [adminPinInput, setAdminPinInput] = useState<string>('');
  const [adminPinShow, setAdminPinShow] = useState<boolean>(false);
  const [adminPinError, setAdminPinError] = useState<string | null>(null);
  const [adminPinSuccess, setAdminPinSuccess] = useState<string | null>(null);
  const adminPinCloseTimerRef = useRef<number | null>(null);
  const adminPinInputRef = useRef<HTMLInputElement | null>(null);

  // Dynamic Storefront Business Contact Phone (empty = private / show Inquiry Form)
  const [storeContactPhone, setStoreContactPhone] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORE_CONTACT_PHONE_STORAGE_KEY)?.trim() ?? '';
    } catch {
      return '';
    }
  });
  const storePhoneInfo = useMemo(
    () => normalizeStorePhone(storeContactPhone),
    [storeContactPhone]
  );

  // Admin-only Capsule Suite piece IDs (persisted in localStorage + Firestore storeSettings/public)
  const CAPSULE_PIECE_IDS_STORAGE_KEY = 'lavender-fields-capsule-piece-ids-v1';
  const [capsulePieceIds, setCapsulePieceIds] = useState<string[] | null>(() => {
    try {
      const raw = window.localStorage.getItem(CAPSULE_PIECE_IDS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : null;
    } catch {
      return null;
    }
  });
  const [capsuleAddPieceId, setCapsuleAddPieceId] = useState<string>('');
  const [isSavingCapsule, setIsSavingCapsule] = useState<boolean>(false);
  const [capsuleSaveNotice, setCapsuleSaveNotice] = useState<string | null>(null);

  // Public "Request Contact / Send Inquiry" form state (used when storePhoneInfo.hasPhone is false)
  const [inquiryName, setInquiryName] = useState<string>('');
  const [inquiryContact, setInquiryContact] = useState<string>('');
  const [inquiryMessage, setInquiryMessage] = useState<string>('');
  const [inquirySubmitting, setInquirySubmitting] = useState<boolean>(false);
  const [inquiryFeedback, setInquiryFeedback] = useState<string | null>(null);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const contactSectionInputRef = useRef<HTMLInputElement | null>(null);

  // RBAC Community Portal, Standalone Client Care Modal, Real-Time Notifications Bell, Verified Map Directory & Shipping Rates
  const [communityPortalOpen, setCommunityPortalOpen] = useState<boolean>(false);
  const [communityPortalTab, setCommunityPortalTab] = useState<PortalModalTab>('join');
  const [communityFocusMessenger, setCommunityFocusMessenger] = useState<number>(0);
  const [communityFocusClientCare, setCommunityFocusClientCare] = useState<number>(0);
  const [clientCareModalOpen, setClientCareModalOpen] = useState<boolean>(false);
  const [clientCareMessages, setClientCareMessages] = useState<ClientCareMessage[]>([]);
  const [gatewayPartnerPrefill, setGatewayPartnerPrefill] = useState<
    (GatewayPartnerRouteRequest & { nonce: number }) | null
  >(null);
  const adminQuickBarRef = useRef<HTMLElement | null>(null);
  const [myCommunityProfile, setMyCommunityProfile] =
    useState<CommunityUserProfile | null>(null);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [adminSoundEnabled, setAdminSoundEnabled] = useState<boolean>(() =>
    loadAdminSoundEnabled()
  );
  const adminSoundEnabledRef = useRef<boolean>(adminSoundEnabled);
  adminSoundEnabledRef.current = adminSoundEnabled;
  const [bellMenuOpen, setBellMenuOpen] = useState<boolean>(false);
  const bellDropdownRef = useRef<HTMLDivElement | null>(null);

  const [localCommunityUsers, setLocalCommunityUsers] = useState<
    CommunityUserProfile[]
  >(() => {
    try {
      const merged = new Map<string, CommunityUserProfile>();
      const savedUsers = window.localStorage.getItem(LF_COMMUNITY_USERS_KEY);
      if (savedUsers) {
        const parsed = JSON.parse(savedUsers);
        if (Array.isArray(parsed)) {
          (parsed as CommunityUserProfile[]).forEach((u) => {
            if (
              u &&
              typeof u === 'object' &&
              u.uid &&
              !u.uid.startsWith('mock-') &&
              ROLE_METADATA[u.role]
            ) {
              merged.set(u.memberId || u.uid, u);
            }
          });
        }
      }
      return Array.from(merged.values());
    } catch {
      return [];
    }
  });
  const [communityPins, setCommunityPins] = useState<PublicPartnerPin[]>(() => {
    try {
      const saved = window.localStorage.getItem(LF_COMMUNITY_DIR_KEY);
      if (!saved) return SEED_PUBLIC_PARTNER_PINS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return SEED_PUBLIC_PARTNER_PINS;
      }
      const map = new Map<string, PublicPartnerPin>();
      SEED_PUBLIC_PARTNER_PINS.forEach((p) => map.set(p.id, p));
      (parsed as PublicPartnerPin[])
        .filter(
          (p) =>
            Boolean(
              p &&
                typeof p === 'object' &&
                p.id &&
                p.isVerified &&
                ROLE_METADATA[p.role] &&
                Number.isFinite(Number(p.lat)) &&
                Number.isFinite(Number(p.lng))
            )
        )
        .forEach((p) => map.set(p.id, p));
      return Array.from(map.values());
    } catch {
      return SEED_PUBLIC_PARTNER_PINS;
    }
  });
  const [shippingRates, setShippingRates] = useState<GovernorateShippingRate[]>(() => {
    try {
      const saved = window.localStorage.getItem(LF_SHIPPING_RATES_KEY);
      if (!saved) return DEFAULT_SHIPPING_RATES;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return DEFAULT_SHIPPING_RATES;
      }
      const map = new Map<string, GovernorateShippingRate>();
      DEFAULT_SHIPPING_RATES.forEach((r) => map.set(r.id, r));
      (parsed as GovernorateShippingRate[]).forEach((r) => {
        if (r && r.id) map.set(r.id, r);
      });
      return Array.from(map.values());
    } catch {
      return DEFAULT_SHIPPING_RATES;
    }
  });
  const [selectedGovernorateId, setSelectedGovernorateId] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(LF_SELECTED_GOV_KEY);
      return saved && GOVERNORATE_BY_ID[saved] ? saved : '';
    } catch {
      return '';
    }
  });
  const [customerOrders, setCustomerOrders] = useState<CustomerOrderRecord[]>(() =>
    loadLocalJson<CustomerOrderRecord[]>(LF_CUSTOMER_ORDERS_KEY, [])
  );

  // Monthly Capsule Challenge, Speed Leaderboard, Google Meet, Instant Fabric Supply & 50-msg Chat
  const [challengeSubmissions, setChallengeSubmissions] = useState<ChallengeSubmission[]>(() =>
    loadLocalJson<ChallengeSubmission[]>(LF_CHALLENGES_KEY, INITIAL_CHALLENGE_SUBMISSIONS)
  );
  const [votedChallengeIds, setVotedChallengeIds] = useState<string[]>(() =>
    loadLocalJson<string[]>(LF_CHALLENGE_VOTES_KEY, [])
  );
  const [workshopRatings, setWorkshopRatings] = useState<WorkshopSpeedRating[]>(() =>
    loadLocalJson<WorkshopSpeedRating[]>(LF_WORKSHOP_RATINGS_KEY, INITIAL_WORKSHOP_RATINGS)
  );
  const [liveMeetings, setLiveMeetings] = useState<LiveMeetingSession[]>(() =>
    loadLocalJson<LiveMeetingSession[]>(LF_MEETINGS_KEY, INITIAL_LIVE_MEETINGS)
  );
  const [fabricOffers, setFabricOffers] = useState<FabricSupplyOffer[]>(() =>
    loadLocalJson<FabricSupplyOffer[]>(LF_FABRIC_OFFERS_KEY, INITIAL_FABRIC_OFFERS)
  );
  const [supplyChatMessages, setSupplyChatMessages] = useState<SupplyChatMessage[]>(() =>
    capChatMessagesTo50(
      loadLocalJson<SupplyChatMessage[]>(LF_SUPPLY_CHAT_KEY, INITIAL_SUPPLY_CHAT_MESSAGES)
    )
  );
  const [activeErpMonthKey, setActiveErpMonthKey] = useState<string>('2026-12');
  const activeErpMonthKeyRef = useRef<string>(activeErpMonthKey);
  activeErpMonthKeyRef.current = activeErpMonthKey;

  const [erpCycles, setErpCycles] = useState<ErpMonthCycle[]>(() =>
    createInitialErpCycles()
  );
  const erpCyclesRef = useRef<ErpMonthCycle[]>(erpCycles);
  erpCyclesRef.current = erpCycles;

  const [explicitZeroStockSkus, setExplicitZeroStockSkus] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('lf_explicit_zero_stock_skus_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'lf_explicit_zero_stock_skus_v1',
        JSON.stringify(explicitZeroStockSkus)
      );
    } catch {
      // Ignore storage restrictions
    }
  }, [explicitZeroStockSkus]);

  const explicitZeroStockSet = useMemo(
    () => new Set(explicitZeroStockSkus.map((s) => s.trim().toUpperCase())),
    [explicitZeroStockSkus]
  );

  const storefrontStockIndex = useMemo(
    () =>
      computeStorefrontStockIndex(erpCycles, activeErpMonthKey, explicitZeroStockSet),
    [erpCycles, activeErpMonthKey, explicitZeroStockSet]
  );

  const getStockSummaryForPiece = (piece: CapsulePiece) =>
    getPieceStockSummary(storefrontStockIndex, piece);

  const handleMarkExplicitZeroStockSku = (sku: string, isZero: boolean) => {
    const clean = sku.trim().toUpperCase();
    if (!clean) return;
    setExplicitZeroStockSkus((prev) => {
      const exists = prev.includes(clean);
      if (isZero && !exists) return [...prev, clean];
      if (!isZero && exists) return prev.filter((s) => s !== clean);
      return prev;
    });
  };

  const [connectorConfig, setConnectorConfig] = useState<ErpConnectorConfig>(() => {
    try {
      const saved = window.localStorage.getItem(ERP_CONNECTORS_STORAGE_KEY);
      if (!saved) return DEFAULT_CONNECTORS_CONFIG;
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...DEFAULT_CONNECTORS_CONFIG, ...parsed } as ErpConnectorConfig;
        if (
          typeof merged.liveSheetUrl === 'string' &&
          merged.liveSheetUrl.includes('1cz6Tic4xbFcUErMZPcqcGOQCRl-tGXtmQJ9Y7Te7oFk')
        ) {
          merged.liveSheetUrl = '';
        }
        return merged;
      }
      return DEFAULT_CONNECTORS_CONFIG;
    } catch {
      return DEFAULT_CONNECTORS_CONFIG;
    }
  });
  const connectorConfigRef = useRef<ErpConnectorConfig>(connectorConfig);
  connectorConfigRef.current = connectorConfig;

  const [livePricesByCode, setLivePricesByCode] = useState<
    Record<string, StorefrontLivePriceEntry>
  >(() => {
    try {
      const saved = window.localStorage.getItem(LIVE_PRICES_STORAGE_KEY);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {};
      }
      const cleaned: Record<string, StorefrontLivePriceEntry> = {};
      for (const [k, val] of Object.entries(
        parsed as Record<string, StorefrontLivePriceEntry>
      )) {
        if (
          val &&
          !isNonProductInventoryRow(k, `${val.nameAr ?? ''} ${val.nameEn ?? ''}`)
        ) {
          cleaned[k] = val;
        }
      }
      return cleaned;
    } catch {
      return {};
    }
  });
  const [isSyncingSheet, setIsSyncingSheet] = useState<boolean>(false);
  const [lastSheetSyncAt, setLastSheetSyncAt] = useState<string | undefined>(
    () => connectorConfig.lastSyncedAt
  );
  const [deletedModelIds, setDeletedModelIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('lf_deleted_models_v1');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [quickPriceId, setQuickPriceId] = useState<string | null>(null);
  const [quickPriceDraft, setQuickPriceDraft] = useState<string>('');
  const [editingPiece, setEditingPiece] = useState<CapsulePiece | null>(null);
  const [addModelOpen, setAddModelOpen] = useState<boolean>(false);
  const [addModelSeed, setAddModelSeed] = useState<{
    category: Exclude<CategoryFilter, 'All'>;
    denimSub: DenimSubcategory;
    denimCut: DenimCutId;
    fabricTrouserType: FabricTrouserType;
    topSubcategory: TopsSubcategory;
    coatSubcategory: CoatSubcategory;
    season: SeasonId;
    occasion: OccasionId;
  }>({
    category: 'Coats & Jackets',
    denimSub: 'jeans',
    denimCut: 'straight-leg',
    fabricTrouserType: 'wool',
    topSubcategory: 'knit-sweaters',
    coatSubcategory: 'wool-overcoats',
    season: 'winter',
    occasion: 'work',
  });
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [mobileSeasonsOpen, setMobileSeasonsOpen] = useState<boolean>(false);
  const [mobileDenimOpen, setMobileDenimOpen] = useState<boolean>(false);
  const [mobileFabricsOpen, setMobileFabricsOpen] = useState<boolean>(false);
  const [mobileTopsOpen, setMobileTopsOpen] = useState<boolean>(false);
  const [mobileCoatsOpen, setMobileCoatsOpen] = useState<boolean>(false);
  const [seasonsDropdownOpen, setSeasonsDropdownOpen] = useState<boolean>(false);
  const [denimDropdownOpen, setDenimDropdownOpen] = useState<boolean>(false);
  const [fabricsDropdownOpen, setFabricsDropdownOpen] = useState<boolean>(false);
  const [topsDropdownOpen, setTopsDropdownOpen] = useState<boolean>(false);
  const [coatsDropdownOpen, setCoatsDropdownOpen] = useState<boolean>(false);
  const [activeDenimSub, setActiveDenimSub] = useState<'all' | DenimSubcategory>('all');
  const [activeDenimCut, setActiveDenimCut] = useState<'all' | DenimCutId>('all');
  const [activeFabricTrouser, setActiveFabricTrouser] = useState<'all' | FabricTrouserType>('all');
  const [activeTopSubcategory, setActiveTopSubcategory] = useState<'all' | TopsSubcategory>('all');
  const [activeCoatSubcategory, setActiveCoatSubcategory] = useState<'all' | CoatSubcategory>('all');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterPopoverOpen, setFilterPopoverOpen] = useState<boolean>(false);
  const [featuredLookId, setFeaturedLookId] = useState<string>('look-4');
  const seasonsDropdownRef = useRef<HTMLDivElement | null>(null);
  const denimDropdownRef = useRef<HTMLDivElement | null>(null);
  const fabricsDropdownRef = useRef<HTMLDivElement | null>(null);
  const topsDropdownRef = useRef<HTMLDivElement | null>(null);
  const coatsDropdownRef = useRef<HTMLDivElement | null>(null);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Story chapter spotlight & share confirmation toast
  const [focusedStoryId, setFocusedStoryId] = useState<string | null>(null);
  const [shareToastMsg, setShareToastMsg] = useState<string | null>(null);

  // Broken-image resilient fallback tracker
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Custom uploaded high-resolution photos keyed by look.id or piece.id
  const [customPhotos, setCustomPhotos] = useState<Record<string, string>>(
    () => {
      try {
        const saved = window.localStorage.getItem('lf_custom_photos_v1');
        if (!saved) return {};
        const parsed = JSON.parse(saved);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? sanitizeCustomPhotoMap(parsed as Record<string, string>)
          : {};
      } catch {
        return {};
      }
    }
  );

  const handleCustomPhotoUpload = async (
    targetId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previewObjectUrl = URL.createObjectURL(file);
    setBrokenImages((prev) => ({ ...prev, [targetId]: false }));
    setCustomPhotos((prev) => ({ ...prev, [targetId]: previewObjectUrl }));
    setAdminStatusNote(
      isAr
        ? 'جاري رفع الصورة إلى Firebase Storage...'
        : 'Uploading photo to Firebase Storage...'
    );

    const matchedPiece = [
      ...customModels,
      ...catalogPieces,
      ...DENIM_CATALOG_PIECES,
      ...FABRIC_TROUSERS_CATALOG,
      ...TOPS_BLOUSES_CATALOG,
      ...COATS_JACKETS_CATALOG,
      ...CAPSULE_PIECES,
    ].find((item) => item.id === targetId);

    try {
      const downloadUrl = await uploadImageToFirebaseStorage(
        file,
        targetId,
        matchedPiece ? 'products' : 'looks'
      );

      setBrokenImages((prev) => ({ ...prev, [targetId]: false }));
      setCustomPhotos((prev) => {
        const next = { ...prev, [targetId]: downloadUrl };
        try {
          window.localStorage.setItem(
            'lf_custom_photos_v1',
            JSON.stringify(next)
          );
        } catch {
          // Exceeded localStorage quota; keep in-memory
        }
        return next;
      });

      if (matchedPiece) {
        const updatedPiece: CapsulePiece = {
          ...matchedPiece,
          image: downloadUrl,
        };
        firestoreProductsRef.current.set(updatedPiece.id, updatedPiece);
        setEditedModels((prev) => ({
          ...prev,
          [updatedPiece.id]: updatedPiece,
        }));
        setCustomModels((prev) =>
          prev.map((item) => (item.id === updatedPiece.id ? updatedPiece : item))
        );
        setCatalogPieces((prev) => {
          const exists = prev.some((p) => p.id === updatedPiece.id);
          return exists
            ? prev.map((p) => (p.id === updatedPiece.id ? updatedPiece : p))
            : [updatedPiece, ...prev];
        });

        const saved = await upsertSingleProductInFirestore(updatedPiece).catch(
          () => false
        );
        setAdminStatusNote(
          saved
            ? isAr
              ? `تم رفع الصورة إلى Firebase Storage وحفظها في Firestore (${updatedPiece.code})`
              : `Photo uploaded to Firebase Storage & saved to Firestore (${updatedPiece.code})`
            : isAr
              ? 'تم رفع الصورة إلى Storage — سجلي الدخول بحساب Google الإدارة لحفظها في Firestore لجميع الزوار'
              : 'Uploaded to Storage — sign in with Admin Google account to persist to Firestore'
        );
      } else {
        const saved = await saveStorefrontLookPhoto(targetId, downloadUrl).catch(
          () => false
        );
        setAdminStatusNote(
          saved
            ? isAr
              ? 'تم رفع صورة الإطلالة إلى Firebase Storage وحفظها لجميع الزوار'
              : 'Look photo uploaded to Firebase Storage & saved for all visitors'
            : isAr
              ? 'تم رفع الصورة إلى Storage — سجلي الدخول بحساب Google الإدارة لحفظها في Firestore'
              : 'Uploaded to Storage — sign in with Admin Google account to persist to Firestore'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setAdminStatusNote(
        isAr
          ? `تعذر رفع الصورة إلى Firebase Storage${msg ? `: ${msg}` : '.'}`
          : `Photo upload failed${msg ? `: ${msg}` : '.'}`
      );
    } finally {
      URL.revokeObjectURL(previewObjectUrl);
    }
  };

  // Shopping Bag & Checkout state
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [orderReceipt, setOrderReceipt] = useState<OrderReceipt | null>(null);
  const [copiedMessage, setCopiedMessage] = useState<boolean>(false);
  const [checkoutName, setCheckoutName] = useState<string>('');
  const [checkoutPhone, setCheckoutPhone] = useState<string>('');
  const [checkoutAddress, setCheckoutAddress] = useState<string>('');
  const [checkoutNotes, setCheckoutNotes] = useState<string>('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let rafId = 0;

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.0,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    return () => {
      cancelAnimationFrame(rafId);
      lenis?.destroy();
      cleanupHeroGl();
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = isAr ? 'ar' : 'en';
    html.dir = isAr ? 'rtl' : 'ltr';
    document.title = isAr
      ? 'لافندر فيلدز — أناقة في كل تفصيل'
      : 'LAVENDER FIELDS — Elegance in Every Detail';
    try {
      window.localStorage.setItem('lf_lang_v1', lang);
    } catch {
      // Ignore storage restrictions
    }
  }, [isAr, lang]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('lf_theme_v1', theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem('lf_wishlist_v1', JSON.stringify(wishlist));
    } catch {
      // Ignore storage restrictions
    }
  }, [wishlist]);

  useEffect(() => {
    const unsubscribe = subscribeFirebaseAuth(({ authReady: ready, user }) => {
      setAuthReady(ready);
      setFirebaseUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    let active = true;
    loadUserWishlist(firebaseUser.uid)
      .then((remoteIds) => {
        if (!active || !remoteIds) return;
        const localIds = wishlistRef.current;
        const merged = Array.from(new Set([...remoteIds, ...localIds])).slice(0, 40);
        setWishlist(merged);
        if (merged.length > remoteIds.length) {
          saveUserWishlist(firebaseUser.uid, merged).catch(() => {});
        }
      })
      .catch(() => {
        // Keep localStorage wishlist when offline or unavailable
      });
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  const isBootstrapFirebaseAdmin = useMemo(
    () =>
      Boolean(
        firebaseUser?.emailVerified &&
          isBootstrapAdminEmail(firebaseUser?.email)
      ),
    [firebaseUser]
  );

  useEffect(() => {
    const unsubscribeDir = subscribeVerifiedPublicDirectory(
      (remotePins) => {
        setCommunityPins(() => {
          const map = new Map<string, PublicPartnerPin>();
          SEED_PUBLIC_PARTNER_PINS.forEach((p) => map.set(p.id, p));
          remotePins.forEach((p) => {
            if (p.isVerified) map.set(p.id, p);
          });
          return Array.from(map.values());
        });
      },
      () => {
        // Keep cached/seed map pins if offline or unavailable
      }
    );
    return () => unsubscribeDir();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) {
      if (!adminModeRef.current) {
        setIsAdminUser(false);
      }
      setAdminNotifications([]);
      setClientCareMessages([]);
      return;
    }
    let active = true;
    let unsubChat: (() => void) | undefined;
    let unsubPartners: (() => void) | undefined;
    let unsubNotifs: (() => void) | undefined;
    let unsubMyPartner: (() => void) | undefined;
    let unsubClientCare: (() => void) | undefined;
    let unsubMyClientCare: (() => void) | undefined;
    let unsubCustomerOrders: (() => void) | undefined;

    if (isBootstrapFirebaseAdmin) {
      setIsAdminUser(true);
      ensureSuperAdminRecords(firebaseUser).catch(() => {});
    }

    // Live real-time listener on /messages (available to any authenticated user)
    unsubChat = subscribeMessagesRealtime(
      (remoteMsgs, newlyArrived) => {
        if (!active) return;
        if (remoteMsgs.length > 0) {
          setSupplyChatMessages(capChatMessagesTo50(remoteMsgs));
        }
        const hasIncomingFromOther = newlyArrived.some(
          (m) => m.senderUid !== firebaseUser.uid
        );
        if (hasIncomingFromOther && adminSoundEnabledRef.current) {
          playAdminNotificationChime();
        }
      },
      () => {}
    );

    if (firebaseUser.emailVerified) {
      loadMyCommunityProfile(firebaseUser.uid)
        .then((prof) => {
          if (active && prof) {
            setMyCommunityProfile(prof);
          }
        })
        .catch(() => {});
    }

    isStoreAdmin(firebaseUser)
      .then((isAdm) => {
        if (!active) return;
        setIsAdminUser(isAdm || adminModeRef.current);
        if (isAdm) {
          ensureSuperAdminRecords(firebaseUser).catch(() => {});
          loadErpCyclesFromFirestore()
            .then((remoteCycles) => {
              if (!active || !remoteCycles || remoteCycles.length === 0) return;
              remoteCycles.forEach((rc) => saveSingleMonthCycleToLocalStorage(rc));
              setErpCycles((prev) => {
                const byKey = new Map(prev.map((c) => [c.monthKey, c]));
                remoteCycles.forEach((rc) => byKey.set(rc.monthKey, rc));
                return Array.from(byKey.values()).sort(
                  (a, b) => a.year - b.year || a.monthIndex - b.monthIndex
                );
              });
            })
            .catch(() => {});
          loadErpConnectorConfig()
            .then((remoteCfg) => {
              if (active && remoteCfg) {
                setConnectorConfig(remoteCfg);
              }
            })
            .catch(() => {});

          unsubPartners = subscribePartnersForAdmin(
            (remotePartners, newlyAddedPending) => {
              if (!active) return;
              setLocalCommunityUsers((prev) => {
                const map = new Map<string, CommunityUserProfile>();
                prev.forEach((u) => {
                  if (u && u.uid && !u.uid.startsWith('mock-')) {
                    map.set(u.memberId || u.uid, u);
                  }
                });
                remotePartners.forEach((u) => {
                  map.set(u.memberId || u.uid, u);
                });
                return Array.from(map.values()).sort(
                  (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
                );
              });
              if (newlyAddedPending.length > 0 && adminSoundEnabledRef.current) {
                playAdminNotificationChime();
              }
            },
            () => {}
          );

          unsubNotifs = subscribeNotificationsForAdmin(
            (remoteNotifs, newlyArrivedUnread) => {
              if (!active) return;
              setAdminNotifications(remoteNotifs);
              if (newlyArrivedUnread.length > 0 && adminSoundEnabledRef.current) {
                playAdminNotificationChime();
              }
            },
            () => {}
          );

          unsubClientCare = subscribeClientCareMessagesForAdmin(
            (msgs, newlyArrived) => {
              if (!active) return;
              setClientCareMessages(msgs);
              if (newlyArrived.length > 0 && adminSoundEnabledRef.current) {
                playAdminNotificationChime();
              }
            },
            () => {}
          );

          unsubCustomerOrders = subscribeCustomerOrdersForAdmin(
            (remoteOrders, newlyArrivedPending) => {
              if (!active) return;
              setCustomerOrders((prev) => {
                const map = new Map<string, CustomerOrderRecord>();
                remoteOrders.forEach((o) => map.set(o.id, o));
                prev.forEach((o) => {
                  if (!map.has(o.id) && o.id.startsWith('local-')) {
                    map.set(o.id, o);
                  }
                });
                return Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);
              });
              if (newlyArrivedPending.length > 0 && adminSoundEnabledRef.current) {
                playAdminNotificationChime();
              }
            },
            () => {}
          );
        } else {
          unsubMyPartner = subscribeMyPartnerApplications(
            firebaseUser.uid,
            (profiles) => {
              if (active && profiles[0]) {
                setMyCommunityProfile(profiles[0]);
              }
            },
            () => {}
          );

          unsubMyClientCare = subscribeMyClientCareMessages(
            firebaseUser.uid,
            (msgs) => {
              if (active) {
                setClientCareMessages(msgs);
              }
            },
            () => {}
          );
        }

        if (firebaseUser.emailVerified) {
          const canAccessSupplyCollab =
            isAdm || myCommunityProfile?.verificationStatus === 'verified';
          if (canAccessSupplyCollab) {
            loadLiveMeetingsFromFirestore(isAdm, firebaseUser.uid)
              .then((remoteMeets) => {
                if (active && remoteMeets.length > 0) {
                  setLiveMeetings(remoteMeets);
                }
              })
              .catch(() => {});

            loadFabricSupplyOffersFromFirestore()
              .then((remoteOffers) => {
                if (active && remoteOffers.length > 0) {
                  setFabricOffers(remoteOffers);
                }
              })
              .catch(() => {});
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (unsubChat) unsubChat();
      if (unsubPartners) unsubPartners();
      if (unsubNotifs) unsubNotifs();
      if (unsubMyPartner) unsubMyPartner();
      if (unsubClientCare) unsubClientCare();
      if (unsubMyClientCare) unsubMyClientCare();
      if (unsubCustomerOrders) unsubCustomerOrders();
    };
  }, [authReady, firebaseUser, myCommunityProfile?.verificationStatus]);

  useEffect(() => {
    let disposed = false;

    try {
      const legacySheetUrl = window.localStorage.getItem(ACTIVE_SHEET_URL_STORAGE_KEY);
      if (
        legacySheetUrl &&
        legacySheetUrl.includes('1cz6Tic4xbFcUErMZPcqcGOQCRl-tGXtmQJ9Y7Te7oFk')
      ) {
        window.localStorage.removeItem(ACTIVE_SHEET_URL_STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }

    const mergeWithFirestoreProducts = (incomingPieces: CapsulePiece[]): CapsulePiece[] => {
      const cleanIncoming = incomingPieces
        .filter(
          (piece) =>
            !isNonProductInventoryRow(
              piece.code,
              `${piece.arabicName ?? ''} ${piece.name ?? ''}`
            )
        )
        .map(reconcileCanonicalPiece);
      const firestoreMap = firestoreProductsRef.current;
      if (firestoreMap.size === 0) return cleanIncoming;
      const seen = new Set<string>();
      const merged: CapsulePiece[] = [];
      for (const rawFsPiece of firestoreMap.values()) {
        const piece = reconcileCanonicalPiece(rawFsPiece);
        if (
          !seen.has(piece.id) &&
          !isNonProductInventoryRow(
            piece.code,
            `${piece.arabicName ?? ''} ${piece.name ?? ''}`
          )
        ) {
          seen.add(piece.id);
          merged.push(piece);
        }
      }
      for (const piece of cleanIncoming) {
        if (!seen.has(piece.id)) {
          seen.add(piece.id);
          merged.push(piece);
        }
      }
      return merged;
    };

    loadFirestoreCatalog()
      .then((cachedPieces) => {
        const cleanPieces = (cachedPieces ?? [])
          .filter(
            (piece) =>
              !isNonProductInventoryRow(
                piece.code,
                `${piece.arabicName ?? ''} ${piece.name ?? ''}`
              )
          )
          .map(reconcileCanonicalPiece);
        if (!disposed && cleanPieces.length > 0) {
          const map = new Map<string, CapsulePiece>();
          cleanPieces.forEach((p) => map.set(p.id, p));
          firestoreProductsRef.current = map;
          setCatalogPieces((prev) => mergeWithFirestoreProducts(prev));
          setSelections((prev) => {
            const next = { ...prev };
            for (const piece of cleanPieces) {
              const existing = next[piece.id];
              if (!existing) {
                next[piece.id] = { colorId: piece.defaultColor, size: 'M' };
              } else if (!piece.availableColors.includes(existing.colorId)) {
                next[piece.id] = { ...existing, colorId: piece.defaultColor };
              }
            }
            return next;
          });
        }
      })
      .catch(() => {});

    loadStorefrontMediaOverrides()
      .then((overrides) => {
        if (disposed) return;
        if (overrides.deletedIds.length > 0) {
          setRemoteDeletedIds(overrides.deletedIds);
        }
        if (Object.keys(overrides.lookPhotos).length > 0) {
          const safeRemotePhotos = sanitizeCustomPhotoMap(overrides.lookPhotos);
          setCustomPhotos((prev) => {
            const next = { ...prev };
            for (const [k, url] of Object.entries(safeRemotePhotos)) {
              if (!next[k] || next[k].startsWith('data:') || next[k].startsWith('blob:')) {
                next[k] = url;
              }
            }
            return next;
          });
        }
      })
      .catch(() => {});

    loadStoreContactPhoneFromFirestore()
      .then((remotePhone) => {
        if (disposed || remotePhone === null) return;
        setStoreContactPhone(remotePhone);
        try {
          window.localStorage.setItem(STORE_CONTACT_PHONE_STORAGE_KEY, remotePhone);
        } catch {
          // Ignore storage restrictions
        }
      })
      .catch(() => {});

    loadCapsulePieceIdsFromFirestore()
      .then((remoteIds) => {
        if (disposed || remoteIds === null) return;
        setCapsulePieceIds(remoteIds);
        try {
          window.localStorage.setItem(CAPSULE_PIECE_IDS_STORAGE_KEY, JSON.stringify(remoteIds));
        } catch {
          // Ignore storage restrictions
        }
      })
      .catch(() => {});

    loadFirestoreDesigners()
      .then((cloudDesigners) => {
        if (!disposed && cloudDesigners && cloudDesigners.length > 0) {
          setDesigners(cloudDesigners);
        }
      })
      .catch(() => {});

    loadVerifiedPublicDirectory()
      .then((remotePins) => {
        if (disposed || remotePins.length === 0) return;
        setCommunityPins((prev) => {
          const map = new Map<string, PublicPartnerPin>();
          prev.forEach((p) => map.set(p.id, p));
          remotePins
            .filter((p) => p.isVerified)
            .forEach((p) => map.set(p.id, p));
          return Array.from(map.values());
        });
      })
      .catch(() => {});

    loadShippingRatesFromFirestore()
      .then((remoteRates) => {
        if (disposed || remoteRates.length === 0) return;
        setShippingRates((prev) => {
          const map = new Map<string, GovernorateShippingRate>();
          prev.forEach((r) => map.set(r.id, r));
          remoteRates.forEach((r) => map.set(r.id, r));
          return Array.from(map.values());
        });
      })
      .catch(() => {});

    loadChallengeSubmissionsFromFirestore(false)
      .then((remoteChallenges) => {
        if (disposed || remoteChallenges.length === 0) return;
        setChallengeSubmissions((prev) => {
          const map = new Map<string, ChallengeSubmission>();
          prev.forEach((c) => map.set(c.id, c));
          remoteChallenges.forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
      })
      .catch(() => {});

    loadWorkshopRatingsFromFirestore()
      .then((remoteRatings) => {
        if (disposed || remoteRatings.length === 0) return;
        setWorkshopRatings((prev) => {
          const map = new Map<string, WorkshopSpeedRating>();
          prev.forEach((w) => map.set(w.id, w));
          remoteRatings.forEach((w) => map.set(w.id, w));
          return Array.from(map.values());
        });
      })
      .catch(() => {});

    const unsubShippingRates = subscribeShippingRatesFromFirestore(
      (remoteRates) => {
        if (disposed || remoteRates.length === 0) return;
        setShippingRates((prev) => {
          const map = new Map<string, GovernorateShippingRate>();
          prev.forEach((r) => map.set(r.id, r));
          remoteRates.forEach((r) => map.set(r.id, r));
          return Array.from(map.values());
        });
      },
      () => {
        // Fallback to initial loadShippingRatesFromFirestore / defaults on offline errors
      }
    );

    return () => {
      disposed = true;
      unsubShippingRates();
    };
  }, []);

  const applyCatalogPieces = (pieces: CapsulePiece[]) => {
    const clean = pieces.map(reconcileCanonicalPiece);
    setCatalogPieces(clean);
    setSelections((prev) => {
      const next = { ...prev };
      for (const piece of clean) {
        const existing = next[piece.id];
        if (!existing) {
          next[piece.id] = { colorId: piece.defaultColor, size: 'M' };
        } else if (!piece.availableColors.includes(existing.colorId)) {
          next[piece.id] = { ...existing, colorId: piece.defaultColor };
        }
      }
      return next;
    });
  };

  const resetCatalogPieces = () => {
    setCatalogPieces(CAPSULE_PIECES.map(reconcileCanonicalPiece));
  };

  useEffect(() => {
    try {
      window.localStorage.setItem('lf_custom_models_v1', JSON.stringify(customModels));
    } catch {
      // Exceeded storage quota; keep in-memory
    }
  }, [customModels]);

  useEffect(() => {
    try {
      window.localStorage.setItem('lf_edited_models_v1', JSON.stringify(editedModels));
    } catch {
      // Exceeded storage quota; keep in-memory
    }
  }, [editedModels]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'lf_deleted_models_v1',
        JSON.stringify(deletedModelIds)
      );
    } catch {
      // Exceeded storage quota; keep in-memory
    }
  }, [deletedModelIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOM_DESIGNERS_STORAGE_KEY,
        JSON.stringify(designers)
      );
    } catch {
      // Exceeded storage quota; keep in-memory
    }
  }, [designers]);

  // Per-month isolation: individual cycles are persisted via saveSingleMonthCycleToLocalStorage(cycle)
  // at mutation/sync time so no month ever copies or overwrites another month.

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ERP_CONNECTORS_STORAGE_KEY,
        JSON.stringify(connectorConfig)
      );
    } catch {
      // Ignore storage quota
    }
  }, [connectorConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LIVE_PRICES_STORAGE_KEY,
        JSON.stringify(livePricesByCode)
      );
    } catch {
      // Ignore storage quota
    }
  }, [livePricesByCode]);

  const applyFullWorkbookSyncResult = (
    result: FullWorkbookSyncResult,
    validSheetUrl?: string
  ) => {
    if (Object.keys(result.livePricesByCode).length > 0) {
      setLivePricesByCode((prev) => ({
        ...prev,
        ...result.livePricesByCode,
      }));
      // Sync live sheet prices into any matching editedModels so sheet edits reflect immediately
      setEditedModels((prev) => {
        let changed = false;
        const next: Record<string, CapsulePiece> = { ...prev };
        for (const [id, piece] of Object.entries(prev)) {
          const codeKey = normalizeSkuCode(piece.code);
          const liveEntry = codeKey ? result.livePricesByCode[codeKey] : undefined;
          if (
            liveEntry &&
            liveEntry.price > 0 &&
            liveEntry.price !== piece.price &&
            isLivePriceConsistentWithPiece(piece, liveEntry)
          ) {
            next[id] = reconcileCanonicalPiece({ ...piece, price: liveEntry.price });
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }

    if (result.storefrontPieces.length > 0) {
      applyCatalogPieces(result.storefrontPieces);
    }

    if (result.cycleMutated) {
      saveSingleMonthCycleToLocalStorage(result.updatedCycle);
      setErpCycles((prev) => {
        const exists = prev.some(
          (c) => c.monthKey === result.updatedCycle.monthKey
        );
        return exists
          ? prev.map((c) =>
              c.monthKey === result.updatedCycle.monthKey
                ? result.updatedCycle
                : c
            )
          : [...prev, result.updatedCycle];
      });
    }
    setLastSheetSyncAt(result.syncedAt);

    const nextConfig: ErpConnectorConfig = {
      ...connectorConfigRef.current,
      id: 'default',
      liveSheetUrl:
        validSheetUrl && isValidGoogleSheetsInput(validSheetUrl)
          ? validSheetUrl
          : connectorConfigRef.current.liveSheetUrl,
      lastSyncedAt: result.syncedAt,
      syncedEmployeeCount:
        result.overheadResult?.employeeCount ??
        connectorConfigRef.current.syncedEmployeeCount,
    };
    setConnectorConfig(nextConfig);
    if (firebaseUser?.emailVerified) {
      saveErpConnectorConfig(nextConfig).catch(() => false);
    }
  };

  const handleSelectErpMonthKey = (monthKey: string) => {
    setActiveErpMonthKey(monthKey);
    const localMonthCycle = resolveSingleMonthCycle(monthKey);
    setErpCycles((prev) => {
      const exists = prev.some((c) => c.monthKey === monthKey);
      return exists
        ? prev.map((c) => (c.monthKey === monthKey ? localMonthCycle : c))
        : [...prev, localMonthCycle];
    });

    if (firebaseUser?.emailVerified) {
      loadSingleProductionCycleFromFirestore(monthKey)
        .then((remoteCycle) => {
          if (!remoteCycle) return;
          saveSingleMonthCycleToLocalStorage(remoteCycle);
          setErpCycles((prev) => {
            const exists = prev.some((c) => c.monthKey === remoteCycle.monthKey);
            return exists
              ? prev.map((c) =>
                  c.monthKey === remoteCycle.monthKey ? remoteCycle : c
                )
              : [...prev, remoteCycle];
          });
        })
        .catch(() => {});
    }
  };

  const handleSyncNowFromSheets = async (
    overrideUrl?: string,
    targetMonthKey?: string
  ): Promise<{ ok: boolean; messageAr: string; messageEn: string }> => {
    const rawOverride = overrideUrl?.trim();
    if (rawOverride && !isValidGoogleSheetsInput(rawOverride)) {
      return {
        ok: false,
        messageAr:
          'الرابط المدخل ليس رابط Google Sheets صالحاً (مثال: https://docs.google.com/spreadsheets/d/...). يرجى لصق رابط جدول Google Sheets الفعلي أو تسجيل الدخول بحساب Google.',
        messageEn:
          'The entered URL is not a valid Google Sheets URL (e.g. https://docs.google.com/spreadsheets/d/...). Please paste the actual Google Sheets URL or sign in with Google.',
      };
    }

    let storedUrl = '';
    try {
      storedUrl = window.localStorage.getItem(ACTIVE_SHEET_URL_STORAGE_KEY)?.trim() ?? '';
    } catch {
      storedUrl = '';
    }

    const targetInput =
      rawOverride ||
      (connectorConfigRef.current.liveSheetUrl &&
      isValidGoogleSheetsInput(connectorConfigRef.current.liveSheetUrl)
        ? connectorConfigRef.current.liveSheetUrl.trim()
        : '') ||
      (storedUrl &&
      isValidGoogleSheetsInput(storedUrl) &&
      !storedUrl.includes('1cz6Tic4xbFcUErMZPcqcGOQCRl-tGXtmQJ9Y7Te7oFk')
        ? storedUrl
        : '');

    if (!targetInput) {
      return {
        ok: false,
        messageAr:
          'تم فصل المزامنة التلقائية مع Google Sheets لتكون Cloud Firestore قاعدة البيانات النظيفة الوحيدة. الصقي رابط جدول يدوياً فقط عند الرغبة بالاستيراد.',
        messageEn:
          'Automatic Google Sheets background sync is disconnected so Cloud Firestore serves as the sole clean database. Paste a Sheet URL explicitly if you need a one-off manual import.',
      };
    }

    const targetSheetId = extractSpreadsheetId(targetInput);
    if (!targetSheetId) {
      return {
        ok: false,
        messageAr:
          'تعذر استخراج معرّف جدول Google Sheets. يرجى إدخال رابط جدول صالح بصيغة docs.google.com/spreadsheets/d/...',
        messageEn:
          'Could not extract a valid Google Sheets spreadsheet ID. Please provide a docs.google.com/spreadsheets/d/... URL.',
      };
    }

    const effectiveMonthKey = targetMonthKey || activeErpMonthKeyRef.current || '2026-12';
    const targetCycle =
      erpCyclesRef.current.find((c) => c.monthKey === effectiveMonthKey) ??
      resolveSingleMonthCycle(effectiveMonthKey);

    setIsSyncingSheet(true);
    try {
      let result: FullWorkbookSyncResult | null = null;
      const accessToken = await getAccessToken().catch(() => null);

      if (accessToken) {
        try {
          result = await syncFullWorkbookWithToken(
            accessToken,
            targetSheetId,
            targetCycle,
            { isManualSync: true }
          );
        } catch {
          result = null;
        }
      }

      if (!result && isValidGoogleSheetsInput(targetInput)) {
        result = await syncFullWorkbookPublic(targetInput, targetCycle, undefined, {
          isManualSync: true,
        });
      }

      if (!result) {
        return {
          ok: false,
          messageAr:
            'تعذر قراءة أوراق الجدول (واجهة المتجر / حساب المبيعات / المصاريف). تأكدي من تفعيل المشاركة العامة «أي شخص لديه الرابط» أو تسجيل الدخول عبر Google في تبويب «ربط Sheets و Firebase».',
          messageEn:
            'Unable to read the workbook tabs (Storefront / Sales / Expenses). Ensure public link sharing is enabled or sign in with Google in the Sheets & Firebase tab.',
        };
      }

      const validHttpUrl = targetInput.startsWith('http') ? targetInput : undefined;
      if (validHttpUrl) {
        try {
          window.localStorage.setItem(ACTIVE_SHEET_URL_STORAGE_KEY, validHttpUrl);
        } catch {
          // Ignore storage restrictions
        }
      }

      applyFullWorkbookSyncResult(result, validHttpUrl);

      const priceCount = Object.keys(result.livePricesByCode).length;
      const empCount =
        result.overheadResult?.employeeCount ??
        result.updatedCycle.employeeCount ??
        0;

      return {
        ok: true,
        messageAr: `تمت المزامنة الحية لشهر (${effectiveMonthKey}) فقط: ${priceCount} سعر موديل · ${result.updatedModelsCount} موديل مبيعات · ${result.overheadResult ? `${result.overheadResult.overheadBreakdown.length} بنود مصاريف (${empCount} موظفين)` : `عدد الموظفين: ${empCount}`}.`,
        messageEn: `Live sync complete strictly for (${effectiveMonthKey}): ${priceCount} SKU prices · ${result.updatedModelsCount} sales SKUs · ${result.overheadResult ? `${result.overheadResult.overheadBreakdown.length} overhead items (${empCount} staff)` : `${empCount} staff`}.`,
      };
    } catch {
      return {
        ok: false,
        messageAr:
          'حدث خطأ أثناء الاتصال بملف Google Sheets. يرجى التحقق من الرابط وصلاحيات الوصول والمحاولة مجدداً.',
        messageEn:
          'An error occurred while syncing from Google Sheets. Please check the URL and permissions and try again.',
      };
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const [isMigratingCatalogToCloud, setIsMigratingCatalogToCloud] =
    useState<boolean>(false);

  const handleMigrateAllProductsToCloud = async (): Promise<{
    ok: boolean;
    count: number;
    messageAr: string;
    messageEn: string;
  }> => {
    setIsMigratingCatalogToCloud(true);
    try {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        try {
          activeUser = await signInAdminWithGoogle();
        } catch {
          return {
            ok: false,
            count: 0,
            messageAr:
              'يرجى تسجيل الدخول بحساب الإدارة عبر Google لإتمام ترحيل المنتجات إلى قاعدة بيانات Firestore.',
            messageEn:
              'Please sign in with the verified Admin Google account to migrate products to Firestore.',
          };
        }
      }

      const isBootstrap =
        activeUser.emailVerified && isBootstrapAdminEmail(activeUser.email);
      const allowed = isBootstrap || (await isStoreAdmin(activeUser));
      if (!allowed) {
        return {
          ok: false,
          count: 0,
          messageAr: `الترحيل للسحابة متاح فقط لحساب الإدارة (${ADMIN_EMAIL}).`,
          messageEn: `Cloud migration is restricted to the administrator account (${ADMIN_EMAIL}).`,
        };
      }

      await ensureSuperAdminRecords(activeUser).catch(() => false);
      setFirebaseUser(activeUser);
      setIsAdminUser(true);

      const combinedMap = new Map<string, CapsulePiece>();
      for (const candidate of [...allPiecesForLookup, ...ALL_CANONICAL_CATALOG_PIECES]) {
        const clean = reconcileCanonicalPiece(candidate);
        if (
          !deletedIdSet.has(clean.id) &&
          !isNonProductInventoryRow(clean.code, `${clean.arabicName} ${clean.name}`) &&
          !combinedMap.has(clean.id)
        ) {
          combinedMap.set(clean.id, clean);
        }
      }

      const payloadList = Array.from(combinedMap.values());
      if (payloadList.length === 0) {
        return {
          ok: false,
          count: 0,
          messageAr: 'لا توجد منتجات صالحة للترحيل حالياً.',
          messageEn: 'No valid catalog products available to migrate.',
        };
      }

      const res = await migrateAllCatalogProductsToFirestore(payloadList);
      const fsMap = new Map<string, CapsulePiece>();
      payloadList.forEach((p) => fsMap.set(p.id, p));
      firestoreProductsRef.current = fsMap;

      const msgAr = `تم ترحيل ${res.count} منتجاً إلى قاعدة بيانات Firebase Firestore دفعة واحدة بنجاح (${res.createdCount} جديد · ${res.updatedCount} محدّث).`;
      const msgEn = `Migrated ${res.count} products to Firebase Firestore in one batch (${res.createdCount} created · ${res.updatedCount} updated).`;

      setAdminStatusNote(isAr ? msgAr : msgEn);
      setShareToastMsg(isAr ? msgAr : msgEn);

      return {
        ok: true,
        count: res.count,
        messageAr: msgAr,
        messageEn: msgEn,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isQuota = msg.toLowerCase().includes('quota');
      return {
        ok: false,
        count: 0,
        messageAr: isQuota
          ? 'تم تجاوز الحصة اليومية لقاعدة بيانات Firebase Firestore. يرجى المحاولة لاحقاً.'
          : 'تعذر ترحيل المنتجات للسحابة. يرجى التحقق من اتصال الإنترنت وصلاحيات حساب الإدارة.',
        messageEn: isQuota
          ? 'Firebase Firestore daily quota exceeded. Please try again later.'
          : 'Unable to migrate products to Firestore. Please check connectivity and admin permissions.',
      };
    } finally {
      setIsMigratingCatalogToCloud(false);
    }
  };

  const [isCleaningDuplicates, setIsCleaningDuplicates] =
    useState<boolean>(false);

  const handleCleanupDuplicateSkus = async (): Promise<{
    ok: boolean;
    messageAr: string;
    messageEn: string;
  }> => {
    setIsCleaningDuplicates(true);
    try {
      let localRemovedCount = 0;
      let localStandardizedCount = 0;

      const cleanedCycles = erpCyclesRef.current.map((cycle) => {
        const beforeModels = cycle.modelsInventory ?? [];
        const beforeBreakdown = cycle.salesByModelBreakdown ?? [];
        const cleanModels = sanitizeModelsInventoryList(beforeModels);
        const cleanBreakdown = sanitizeSalesBreakdownList(beforeBreakdown);

        localRemovedCount += Math.max(0, beforeModels.length - cleanModels.length);
        localRemovedCount += Math.max(0, beforeBreakdown.length - cleanBreakdown.length);

        for (const item of cleanModels) {
          const orig = beforeModels.find(
            (m) => m.sku === item.sku || standardizeLegacyOrCustomSku(m.sku, m) === item.sku
          );
          if (orig && orig.sku.trim().toUpperCase() !== item.sku) {
            localStandardizedCount += 1;
          }
        }

        const nextCycle: ErpMonthCycle = {
          ...cycle,
          modelsInventory: cleanModels,
          salesByModelBreakdown: cleanBreakdown,
        };
        saveSingleMonthCycleToLocalStorage(nextCycle);
        return nextCycle;
      });

      setErpCycles(cleanedCycles);

      const seenPieceKeys = new Set<string>();
      const cleanCustom: CapsulePiece[] = [];
      for (const piece of customModels) {
        if (
          hasArabicCharacters(piece.code) ||
          isNonProductInventoryRow(piece.code, `${piece.arabicName} ${piece.name}`)
        ) {
          localRemovedCount += 1;
          continue;
        }
        const reconciled = reconcileCanonicalPiece(piece);
        if (reconciled.code !== piece.code) {
          localStandardizedCount += 1;
        }
        const dedupKey = `${reconciled.code}::${reconciled.arabicName.trim()}`;
        if (seenPieceKeys.has(dedupKey)) {
          localRemovedCount += 1;
          continue;
        }
        seenPieceKeys.add(dedupKey);
        cleanCustom.push(reconciled);
      }
      setCustomModels(cleanCustom);

      setEditedModels((prev) => {
        const next: Record<string, CapsulePiece> = {};
        for (const [k, piece] of Object.entries(prev)) {
          if (
            hasArabicCharacters(piece.code) ||
            isNonProductInventoryRow(piece.code, `${piece.arabicName} ${piece.name}`)
          ) {
            localRemovedCount += 1;
            continue;
          }
          const reconciled = reconcileCanonicalPiece(piece);
          if (reconciled.code !== piece.code) {
            localStandardizedCount += 1;
          }
          next[k] = reconciled;
        }
        return next;
      });

      setDesigners((prev) =>
        prev.map((d) => ({
          ...d,
          linkedCodes: Array.from(
            new Set(
              d.linkedCodes
                .filter((c) => Boolean(c.trim()) && !hasArabicCharacters(c))
                .map((c) => standardizeLegacyOrCustomSku(c))
            )
          ),
        }))
      );

      const canonicalPayloadMap = new Map<string, CapsulePiece>();
      const canonicalSeenSkus = new Set<string>();
      for (const candidate of [...allPiecesForLookup, ...ALL_CANONICAL_CATALOG_PIECES]) {
        if (
          hasArabicCharacters(candidate.code) ||
          isNonProductInventoryRow(candidate.code, `${candidate.arabicName} ${candidate.name}`)
        ) {
          continue;
        }
        const clean = reconcileCanonicalPiece(candidate);
        const skuKey = standardizeLegacyOrCustomSku(clean.code, {
          id: clean.id,
          categoryEn: `${clean.category} ${clean.name}`,
        });
        if (
          !deletedIdSet.has(clean.id) &&
          !canonicalPayloadMap.has(clean.id) &&
          !canonicalSeenSkus.has(skuKey)
        ) {
          canonicalPayloadMap.set(clean.id, { ...clean, code: skuKey });
          canonicalSeenSkus.add(skuKey);
        }
      }
      const canonicalPayload = Array.from(canonicalPayloadMap.values());

      setCatalogPieces((prev) => {
        const nextSeenIds = new Set<string>();
        const nextSeenSkus = new Set<string>();
        const nextList: CapsulePiece[] = [];
        for (const p of prev) {
          if (
            hasArabicCharacters(p.code) ||
            isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
          ) {
            continue;
          }
          const clean = reconcileCanonicalPiece(p);
          const skuKey = normalizeSkuCode(clean.code);
          if (!nextSeenIds.has(clean.id) && !nextSeenSkus.has(skuKey)) {
            nextSeenIds.add(clean.id);
            nextSeenSkus.add(skuKey);
            nextList.push(clean);
          }
        }
        return nextList;
      });

      const refreshedFsMap = new Map<string, CapsulePiece>();
      for (const p of firestoreProductsRef.current.values()) {
        if (!hasArabicCharacters(p.code) && !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)) {
          const clean = reconcileCanonicalPiece(p);
          refreshedFsMap.set(clean.id, clean);
        }
      }
      firestoreProductsRef.current = refreshedFsMap;

      let cloudNoteAr = '';
      let cloudNoteEn = '';
      const activeUser = auth.currentUser;
      const canRunCloudCleanup =
        Boolean(activeUser?.emailVerified) &&
        (isBootstrapAdminEmail(activeUser?.email) ||
          (activeUser ? await isStoreAdmin(activeUser).catch(() => false) : false));

      if (canRunCloudCleanup) {
        const cloudRes = await cleanupAndStandardizeFirestoreCyclesAndProducts(
          canonicalPayload
        );
        cloudNoteAr = ` وفي السحابة: حذف ${cloudRes.removedDirtyRows + cloudRes.deletedDuplicateProducts} سجل مكرر/عربي وتوحيد ${cloudRes.upgradedProducts} منتج عبر ${cloudRes.cleanedCycles} دورة شهرية.`;
        cloudNoteEn = ` Cloud Firestore: removed ${cloudRes.removedDirtyRows + cloudRes.deletedDuplicateProducts} duplicate/Arabic rows and standardized ${cloudRes.upgradedProducts} product SKUs across ${cloudRes.cleanedCycles} cycle doc(s).`;
      } else {
        cloudNoteAr = ' (تم التنظيف محلياً بالكامل؛ سجّلي الدخول بحساب Google الإدارة لتطبيق التنظيف السحابي في Firestore أيضاً).';
        cloudNoteEn = ' (Local state cleaned; sign in with verified Admin Google account to also clean Cloud Firestore).';
      }

      const msgAr = `تم حذف ${localRemovedCount} سجل مكرر/تالف وتوحيد ${localStandardizedCount} كود SKU وفق الصيغة المعيارية LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE].${cloudNoteAr}`;
      const msgEn = `Purged ${localRemovedCount} duplicate/corrupted rows and standardized ${localStandardizedCount} SKUs to LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE].${cloudNoteEn}`;

      setAdminStatusNote(isAr ? msgAr : msgEn);
      setShareToastMsg(isAr ? msgAr : msgEn);

      return {
        ok: true,
        messageAr: msgAr,
        messageEn: msgEn,
      };
    } catch {
      return {
        ok: false,
        messageAr: 'تعذر إكمال تنظيف السجلات بالكامل. يرجى التحقق من الاتصال والمحاولة مجدداً.',
        messageEn: 'Could not complete full SKU cleanup. Please check connectivity and try again.',
      };
    } finally {
      setIsCleaningDuplicates(false);
    }
  };

  const handleUpdateErpCycle = (updated: ErpMonthCycle) => {
    const cleanUpdated: ErpMonthCycle = {
      ...updated,
      modelsInventory: sanitizeModelsInventoryList(updated.modelsInventory),
      salesByModelBreakdown: sanitizeSalesBreakdownList(updated.salesByModelBreakdown),
    };
    saveSingleMonthCycleToLocalStorage(cleanUpdated);
    setErpCycles((prev) => {
      const exists = prev.some((c) => c.monthKey === cleanUpdated.monthKey);
      if (exists) {
        return prev.map((c) => (c.monthKey === cleanUpdated.monthKey ? cleanUpdated : c));
      }
      return [...prev, cleanUpdated];
    });
    if (firebaseUser?.emailVerified) {
      saveErpCycleToFirestore(cleanUpdated).catch(() => {});
    }
  };

  const handleCreateStorefrontProductFromSku = (
    newPiece: CapsulePiece,
    stockItem: ErpModelStockItem,
    monthKey: string
  ) => {
    const newBaseKey = getBaseModelKeyFromSku(newPiece.code);
    const existingMatch = allPiecesForLookup.find(
      (p) =>
        p.id === newPiece.id ||
        getBaseModelKeyFromSku(p.code) === newBaseKey
    );

    const savedPiece: CapsulePiece = existingMatch
      ? {
          ...existingMatch,
          price: newPiece.price > 0 ? newPiece.price : existingMatch.price,
          availableColors: Array.from(
            new Set([...(existingMatch.availableColors ?? []), ...newPiece.availableColors])
          ),
          availableSizes: Array.from(
            new Set([
              ...(existingMatch.availableSizes ?? ['XS', 'S', 'M', 'L', 'XL', 'XXL']),
              ...(newPiece.availableSizes ?? []),
            ])
          ),
        }
      : newPiece;

    firestoreProductsRef.current.set(savedPiece.id, savedPiece);
    setCatalogPieces((prev) => {
      const exists = prev.some((item) => item.id === savedPiece.id);
      return exists
        ? prev.map((item) => (item.id === savedPiece.id ? savedPiece : item))
        : [savedPiece, ...prev];
    });
    setCustomModels((prev) => {
      const exists = prev.some((item) => item.id === savedPiece.id);
      return exists
        ? prev.map((item) => (item.id === savedPiece.id ? savedPiece : item))
        : [savedPiece, ...prev];
    });
    if (existingMatch) {
      setEditedModels((prev) => ({ ...prev, [savedPiece.id]: savedPiece }));
    }
    setRemoteDeletedIds((prev) => prev.filter((id) => id !== savedPiece.id));
    setDeletedModelIds((prev) => prev.filter((id) => id !== savedPiece.id));
    setSelections((prev) => ({
      ...prev,
      [savedPiece.id]: {
        colorId: savedPiece.defaultColor,
        size: savedPiece.availableSizes?.includes(
          stockItem.sizeSummary as SizeLabel
        )
          ? (stockItem.sizeSummary as SizeLabel)
          : savedPiece.availableSizes?.[0] ?? 'M',
      },
    }));
    setBrokenImages((prev) => ({ ...prev, [savedPiece.id]: false }));

    if (stockItem.producedUnits <= 0) {
      handleMarkExplicitZeroStockSku(stockItem.sku, true);
    } else {
      handleMarkExplicitZeroStockSku(stockItem.sku, false);
    }

    upsertSingleProductInFirestore(savedPiece)
      .then((ok) => {
        if (ok) {
          setAdminStatusNote(
            isAr
              ? `تم نشر (${savedPiece.code}) في واجهة المتجر وقاعدة بيانات Firestore (${monthKey}).`
              : `Published (${savedPiece.code}) to Public Storefront & Firestore (${monthKey}).`
          );
        }
      })
      .catch(() => {
        // Keep immediate local storefront state even when offline
      });
  };

  const handleResetErpCycles = () => {
    setErpCycles(resetErpCyclesToOfficialNovember());
    setActiveErpMonthKey('2026-12');
  };

  const handleSaveConnectorConfig = async (next: ErpConnectorConfig) => {
    setConnectorConfig(next);
    if (next.liveSheetUrl && isValidGoogleSheetsInput(next.liveSheetUrl)) {
      try {
        window.localStorage.setItem(
          ACTIVE_SHEET_URL_STORAGE_KEY,
          next.liveSheetUrl.trim()
        );
      } catch {
        // Ignore storage restrictions
      }
    }
    if (firebaseUser?.emailVerified) {
      await saveErpConnectorConfig(next).catch(() => false);
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LF_COMMUNITY_USERS_KEY,
        JSON.stringify(localCommunityUsers)
      );
    } catch {
      // Ignore storage quota
    }
  }, [localCommunityUsers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LF_COMMUNITY_DIR_KEY,
        JSON.stringify(communityPins)
      );
    } catch {
      // Ignore storage quota
    }
  }, [communityPins]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LF_SHIPPING_RATES_KEY,
        JSON.stringify(shippingRates)
      );
    } catch {
      // Ignore storage quota
    }
  }, [shippingRates]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LF_SELECTED_GOV_KEY, selectedGovernorateId);
    } catch {
      // Ignore storage quota
    }
  }, [selectedGovernorateId]);

  const handleCommunityProfileSaved = (profile: CommunityUserProfile) => {
    const key = profile.memberId || profile.uid;
    if (!isBootstrapFirebaseAdmin) {
      setMyCommunityProfile(profile);
    }
    setLocalCommunityUsers((prev) => {
      const exists = prev.some((u) => (u.memberId || u.uid) === key);
      if (exists) {
        return prev.map((u) => ((u.memberId || u.uid) === key ? profile : u));
      }
      return [profile, ...prev];
    });
    if (profile.verificationStatus === 'verified' && profile.role !== 'super_admin') {
      setCommunityPins((prev) => {
        const pin: PublicPartnerPin = {
          id: key,
          uid: profile.uid,
          displayName: profile.facilityName || profile.fullName,
          arabicDisplayName: profile.facilityName || profile.fullName,
          role: profile.role as PublicPartnerRole,
          isVerified: true,
          governorate: profile.governorate,
          district: profile.district,
          lat: profile.lat,
          lng: profile.lng,
          specialty: profile.specialty,
          fabricFocus: profile.fabricFocus,
          portfolioUrl: profile.portfolioUrl,
          capacityUnitsPerMonth: profile.capacityUnitsPerMonth,
          availableStockUnits: profile.availableStockUnits,
          capacityNotes: profile.capacityNotes,
        };
        const exists = prev.some((p) => p.id === pin.id);
        return exists ? prev.map((p) => (p.id === pin.id ? pin : p)) : [pin, ...prev];
      });
    }
  };

  const handleAdminApproveOrReject = async (
    partner: CommunityUserProfile,
    nextStatus: 'verified' | 'rejected',
    overrideRole?: UserRole
  ) => {
    const resolvedRole = overrideRole ?? partner.role;
    const key = partner.memberId || partner.uid;
    const updatedPartner: CommunityUserProfile = {
      ...partner,
      role: resolvedRole,
      verificationStatus: nextStatus,
      verified: nextStatus === 'verified',
    };

    setLocalCommunityUsers((prev) => {
      const exists = prev.some((u) => (u.memberId || u.uid) === key);
      if (exists) {
        return prev.map((u) => ((u.memberId || u.uid) === key ? updatedPartner : u));
      }
      return [updatedPartner, ...prev];
    });

    if (
      myCommunityProfile &&
      (myCommunityProfile.memberId || myCommunityProfile.uid) === key
    ) {
      setMyCommunityProfile(updatedPartner);
    }

    if (nextStatus === 'verified' && resolvedRole !== 'super_admin') {
      const newPin: PublicPartnerPin = {
        id: key,
        uid: partner.uid,
        displayName: partner.facilityName || partner.fullName,
        arabicDisplayName: partner.facilityName || partner.fullName,
        role: resolvedRole as PublicPartnerRole,
        isVerified: true,
        governorate: partner.governorate,
        district: partner.district,
        lat: partner.lat,
        lng: partner.lng,
        specialty: partner.specialty,
        fabricFocus: partner.fabricFocus,
        portfolioUrl: partner.portfolioUrl,
        capacityUnitsPerMonth: partner.capacityUnitsPerMonth,
        availableStockUnits: partner.availableStockUnits,
        capacityNotes: partner.capacityNotes,
      };
      setCommunityPins((prev) => {
        const exists = prev.some((p) => p.id === newPin.id);
        return exists
          ? prev.map((p) => (p.id === newPin.id ? newPin : p))
          : [newPin, ...prev];
      });
    } else {
      setCommunityPins((prev) => prev.filter((p) => p.id !== key && p.id !== partner.uid));
    }
  };

  const handleToggleAdminSound = () => {
    setAdminSoundEnabled((prev) => {
      const next = !prev;
      saveAdminSoundEnabled(next);
      if (next) {
        playAdminNotificationChime();
      }
      return next;
    });
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    setAdminNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
    );
    await markNotificationReadInFirestore(notifId).catch(() => false);
  };

  const handleMarkAllNotificationsRead = async () => {
    const unreadIds = adminNotifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setAdminNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await markAllNotificationsReadInFirestore(unreadIds).catch(() => false);
  };

  const handleUpdateShippingRate = async (
    updatedRate: GovernorateShippingRate
  ): Promise<{ ok: boolean; syncedToFirestore: boolean }> => {
    setShippingRates((prev) =>
      prev.map((r) => (r.id === updatedRate.id ? updatedRate : r))
    );
    let syncedToFirestore = false;
    if (firebaseUser?.emailVerified) {
      syncedToFirestore = await saveShippingRateToFirestore(updatedRate).catch(() => false);
    }
    return { ok: true, syncedToFirestore };
  };

  const handleSeedShippingRatesToFirestore = async (): Promise<{
    ok: boolean;
    syncedToFirestore: boolean;
  }> => {
    let syncedToFirestore = false;
    if (firebaseUser?.emailVerified) {
      syncedToFirestore = await seedShippingRatesBatchToFirestore(shippingRates).catch(
        () => false
      );
    }
    return { ok: true, syncedToFirestore };
  };

  const handleSaveAllShippingRates = async (
    nextRates: GovernorateShippingRate[]
  ): Promise<{ ok: boolean; syncedToFirestore: boolean }> => {
    const normalized = nextRates.map((r) => ({
      ...r,
      feeUsd: Math.min(500, Math.max(0, Math.round((Number(r.feeUsd) || 0) * 100) / 100)),
    }));
    setShippingRates(normalized);
    let syncedToFirestore = false;
    if (firebaseUser?.emailVerified) {
      syncedToFirestore = await seedShippingRatesBatchToFirestore(normalized).catch(
        () => false
      );
    }
    return { ok: true, syncedToFirestore };
  };

  const handleAdminUpdateCustomerOrderStatus = async (
    orderId: string,
    status: CustomerOrderStatus
  ) => {
    setCustomerOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, updatedAtMs: Date.now() } : o
      )
    );
    if (firebaseUser?.emailVerified && !orderId.startsWith('local-')) {
      await updateCustomerOrderInFirestore(orderId, { status }).catch(() => false);
    }
  };

  const handleAdminDeductOrderInventory = async (
    order: CustomerOrderRecord,
    targetMonthKey: string
  ): Promise<{ ok: boolean; matchedSkus: number; syncedToFirestore: boolean }> => {
    if (order.inventoryDeducted) {
      return { ok: true, matchedSkus: 0, syncedToFirestore: false };
    }

    const baseCycle =
      erpCycles.find((c) => c.monthKey === targetMonthKey) ??
      resolveSingleMonthCycle(targetMonthKey);

    let matchedSkus = 0;

    const nextModelsInventory = baseCycle.modelsInventory.map((model) => {
      const normModelSku = normalizeSkuCode(model.sku);
      const stdModelSku = standardizeLegacyOrCustomSku(normModelSku, model);
      const modelBaseKey = getBaseModelKeyFromSku(stdModelSku);
      const matchingItems = order.items.filter((item) => {
        const itemSku = normalizeSkuCode(item.code);
        const stdItemSku = standardizeLegacyOrCustomSku(itemSku);
        const itemBaseKey = getBaseModelKeyFromSku(stdItemSku);
        return (
          itemSku === normModelSku ||
          stdItemSku === stdModelSku ||
          (modelBaseKey && itemBaseKey === modelBaseKey) ||
          item.pieceId === model.sku ||
          item.pieceId === normModelSku ||
          item.pieceId === stdModelSku
        );
      });
      if (matchingItems.length === 0) return model;

      matchedSkus += 1;
      const addedQty = matchingItems.reduce((sum, it) => sum + Math.max(1, it.qty), 0);
      const nextSoldUnits = Math.min(
        Math.max(model.producedUnits, (model.soldUnits || 0) + addedQty),
        (model.soldUnits || 0) + addedQty
      );
      if (Math.max(0, model.producedUnits - nextSoldUnits) <= 0) {
        handleMarkExplicitZeroStockSku(model.sku, true);
      }
      return {
        ...model,
        soldUnits: nextSoldUnits,
      };
    });

    const nextCycle = rebuildCycleDerivedFinancials(baseCycle, nextModelsInventory);
    nextCycle.monthlySummaryOrders = (baseCycle.monthlySummaryOrders || 0) + 1;

    handleUpdateErpCycle(nextCycle);

    const nextStatus: CustomerOrderStatus =
      order.status === 'pending' ? 'processing' : order.status;

    setCustomerOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              inventoryDeducted: true,
              deductedMonthKey: targetMonthKey,
              status: nextStatus,
              updatedAtMs: Date.now(),
            }
          : o
      )
    );

    let syncedToFirestore = false;
    if (firebaseUser?.emailVerified && !order.id.startsWith('local-')) {
      syncedToFirestore = await updateCustomerOrderInFirestore(order.id, {
        inventoryDeducted: true,
        deductedMonthKey: targetMonthKey,
        status: nextStatus,
      }).catch(() => false);
    }

    return { ok: true, matchedSkus, syncedToFirestore };
  };

  const handleAdminRecordOrderReturn = async (
    order: CustomerOrderRecord,
    returnType: 'returned' | 'exchanged',
    targetMonthKey: string
  ): Promise<{ ok: boolean; matchedSkus: number; syncedToFirestore: boolean }> => {
    if (order.status === 'returned' || order.status === 'exchanged') {
      return { ok: true, matchedSkus: 0, syncedToFirestore: false };
    }

    const baseCycle =
      erpCycles.find((c) => c.monthKey === targetMonthKey) ??
      resolveSingleMonthCycle(targetMonthKey);

    let matchedSkus = 0;

    const nextModelsInventory = baseCycle.modelsInventory.map((model) => {
      const normModelSku = normalizeSkuCode(model.sku);
      const stdModelSku = standardizeLegacyOrCustomSku(normModelSku, model);
      const modelBaseKey = getBaseModelKeyFromSku(stdModelSku);
      const matchingItems = order.items.filter((item) => {
        const itemSku = normalizeSkuCode(item.code);
        const stdItemSku = standardizeLegacyOrCustomSku(itemSku);
        const itemBaseKey = getBaseModelKeyFromSku(stdItemSku);
        return (
          itemSku === normModelSku ||
          stdItemSku === stdModelSku ||
          (modelBaseKey && itemBaseKey === modelBaseKey) ||
          item.pieceId === model.sku ||
          item.pieceId === normModelSku ||
          item.pieceId === stdModelSku
        );
      });
      if (matchingItems.length === 0) return model;

      matchedSkus += 1;
      const qtyReturned = matchingItems.reduce((sum, it) => sum + Math.max(1, it.qty), 0);
      const nextSoldUnits =
        order.inventoryDeducted && returnType === 'returned'
          ? Math.max(0, (model.soldUnits || 0) - qtyReturned)
          : model.soldUnits || 0;
      const nextReturnedUnits = (model.returnedUnits || 0) + qtyReturned;

      if (
        order.inventoryDeducted &&
        returnType === 'returned' &&
        Math.max(0, model.producedUnits - nextSoldUnits) > 0
      ) {
        handleMarkExplicitZeroStockSku(model.sku, false);
      }

      return {
        ...model,
        soldUnits: nextSoldUnits,
        returnedUnits: nextReturnedUnits,
      };
    });

    const nextCycle = rebuildCycleDerivedFinancials(baseCycle, nextModelsInventory);
    handleUpdateErpCycle(nextCycle);

    setCustomerOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: returnType, updatedAtMs: Date.now() } : o
      )
    );

    let syncedToFirestore = false;
    if (firebaseUser?.emailVerified && !order.id.startsWith('local-')) {
      syncedToFirestore = await updateCustomerOrderInFirestore(order.id, {
        status: returnType,
      }).catch(() => false);
      await saveErpCycleToFirestore(nextCycle).catch(() => false);
    }

    return { ok: true, matchedSkus, syncedToFirestore };
  };

  useEffect(() => {
    saveLocalJson(LF_CUSTOMER_ORDERS_KEY, customerOrders.slice(0, 80));
  }, [customerOrders]);

  // Persist Competitive Challenges, Votes, Ratings, Meet Sessions, Fabric Offers & Capped Chat locally
  useEffect(() => {
    saveLocalJson(LF_CHALLENGES_KEY, challengeSubmissions);
  }, [challengeSubmissions]);
  useEffect(() => {
    saveLocalJson(LF_CHALLENGE_VOTES_KEY, votedChallengeIds);
  }, [votedChallengeIds]);
  useEffect(() => {
    saveLocalJson(LF_WORKSHOP_RATINGS_KEY, workshopRatings);
  }, [workshopRatings]);
  useEffect(() => {
    saveLocalJson(LF_MEETINGS_KEY, liveMeetings);
  }, [liveMeetings]);
  useEffect(() => {
    saveLocalJson(LF_FABRIC_OFFERS_KEY, fabricOffers);
  }, [fabricOffers]);
  useEffect(() => {
    saveLocalJson(LF_SUPPLY_CHAT_KEY, capChatMessagesTo50(supplyChatMessages));
  }, [supplyChatMessages]);

  const handleVoteChallenge = async (submissionId: string) => {
    if (votedChallengeIds.includes(submissionId)) return;
    setVotedChallengeIds((prev) => [...prev, submissionId]);
    setChallengeSubmissions((prev) =>
      prev.map((item) =>
        item.id === submissionId ? { ...item, votesCount: item.votesCount + 1 } : item
      )
    );
    if (firebaseUser?.emailVerified) {
      await voteForChallengeInFirestore(submissionId).catch(() => {});
    }
  };

  const handleSubmitChallengeEntry = async (entry: {
    titleAr: string;
    titleEn: string;
    conceptAr: string;
    conceptEn: string;
    fabricSpec: string;
    sketchUrl?: string;
  }): Promise<boolean> => {
    const newEntry: ChallengeSubmission = {
      id: `chal-${Date.now().toString(36)}`,
      cycleMonth: '2026-12',
      designerUid: firebaseUser?.uid ?? myCommunityProfile?.uid ?? 'local-designer',
      designerName:
        myCommunityProfile?.facilityName ||
        myCommunityProfile?.fullName ||
        firebaseUser?.displayName ||
        (isAr ? 'مصممة معتمدة — لافندر' : 'Verified Lavender Designer'),
      titleAr: entry.titleAr,
      titleEn: entry.titleEn,
      conceptAr: entry.conceptAr,
      conceptEn: entry.conceptEn,
      fabricSpec: entry.fabricSpec,
      sketchUrl: entry.sketchUrl,
      votesCount: 0,
      isApproved: true,
      createdAtMs: Date.now(),
    };
    setChallengeSubmissions((prev) => [newEntry, ...prev]);
    if (firebaseUser?.emailVerified) {
      await submitDesignChallengeEntry(newEntry).catch(() => {});
    }
    return true;
  };

  const handleSaveWorkshopRating = async (rating: WorkshopSpeedRating): Promise<boolean> => {
    setWorkshopRatings((prev) => {
      const exists = prev.some((w) => w.id === rating.id);
      return exists ? prev.map((w) => (w.id === rating.id ? rating : w)) : [rating, ...prev];
    });
    if (firebaseUser?.emailVerified) {
      await saveWorkshopRatingToFirestore(rating).catch(() => {});
    }
    return true;
  };

  const handleSaveLiveMeeting = async (meeting: LiveMeetingSession): Promise<boolean> => {
    setLiveMeetings((prev) => {
      const exists = prev.some((m) => m.id === meeting.id);
      return exists ? prev.map((m) => (m.id === meeting.id ? meeting : m)) : [meeting, ...prev];
    });
    if (firebaseUser?.emailVerified) {
      await saveLiveMeetingToFirestore(meeting).catch(() => {});
    }
    return true;
  };

  const handleDeleteLiveMeeting = async (meetingId: string): Promise<boolean> => {
    setLiveMeetings((prev) => prev.filter((m) => m.id !== meetingId));
    if (firebaseUser?.emailVerified) {
      await deleteLiveMeetingFromFirestore(meetingId).catch(() => {});
    }
    return true;
  };

  const handleSaveFabricOffer = async (offer: FabricSupplyOffer): Promise<boolean> => {
    setFabricOffers((prev) => {
      const exists = prev.some((o) => o.id === offer.id);
      return exists ? prev.map((o) => (o.id === offer.id ? offer : o)) : [offer, ...prev];
    });
    if (firebaseUser?.emailVerified) {
      await saveFabricSupplyOfferToFirestore(offer).catch(() => {});
    }
    return true;
  };

  const handleUpdateFabricOfferStatus = async (
    offerId: string,
    status: FabricOfferStatus
  ): Promise<boolean> => {
    setFabricOffers((prev) =>
      prev.map((o) => (o.id === offerId ? { ...o, status } : o))
    );
    if (firebaseUser?.emailVerified) {
      await updateFabricOfferStatusInFirestore(offerId, status).catch(() => {});
    }
    return true;
  };

  const handleSendSupplyChatMessage = async (
    messageText: string,
    senderName: string,
    senderRole: string
  ): Promise<boolean> => {
    if (!firebaseUser) {
      return false;
    }
    const newMsg: SupplyChatMessage = {
      id: `msg-${Date.now().toString(36)}`,
      channelId: 'supply-general',
      senderUid: firebaseUser.uid,
      senderName,
      senderRole,
      messageText: messageText.trim().slice(0, 500),
      createdAtMs: Date.now(),
    };
    setSupplyChatMessages((prev) => capChatMessagesTo50([...prev, newMsg]));
    await sendMessageToFirestore({
      senderName,
      senderRole,
      messageText,
    });
    return true;
  };

  const handleSendClientCareMessage = async (input: {
    threadId: string;
    customerName: string;
    customerPhone: string;
    messageText: string;
    customerTag?: string;
  }): Promise<ClientCareMessage> => {
    const saved = await sendClientCareMessageToFirestore(input);
    setClientCareMessages((prev) => [...prev.filter((m) => m.id !== saved.id), saved]);
    return saved;
  };

  const handleReplyClientCareFromAdmin = async (input: {
    threadId: string;
    customerUid: string;
    customerName: string;
    customerPhone: string;
    messageText: string;
  }): Promise<boolean> => {
    const saved = await replyClientCareFromAdminInFirestore(input);
    if (!saved) return false;
    setClientCareMessages((prev) => [...prev.filter((m) => m.id !== saved.id), saved]);
    return true;
  };

  const handleUpdateClientCareStatus = async (
    msgId: string,
    status: ClientCareStatus
  ): Promise<void> => {
    setClientCareMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, status } : m))
    );
    await updateClientCareStatusInFirestore(msgId, status).catch(() => {});
  };

  const getExpectedAdminPin = (): string => {
    try {
      const customPin = window.localStorage.getItem(ADMIN_CUSTOM_PIN_STORAGE_KEY)?.trim();
      if (customPin) return customPin;
    } catch {
      // Ignore storage read errors
    }
    const envPin = (import.meta.env?.VITE_ADMIN_PIN as string | undefined)?.trim();
    return envPin || DEFAULT_ADMIN_PIN;
  };

  const clearAdminPinCloseTimer = () => {
    if (adminPinCloseTimerRef.current !== null) {
      window.clearTimeout(adminPinCloseTimerRef.current);
      adminPinCloseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAdminPinCloseTimer();
    };
  }, []);

  const handleExitAdminMode = () => {
    clearAdminPinCloseTimer();
    setAdminMode(false);
    setIsAdminUser(Boolean(isBootstrapFirebaseAdmin));
    setAdminPinSuccess(null);
    setAdminStatusNote(null);
    setPendingDeleteId(null);
    setQuickPriceId(null);
  };

  const handleAdminGateClick = () => {
    if (adminMode) {
      handleExitAdminMode();
      return;
    }
    clearAdminPinCloseTimer();
    setAdminPinInput('');
    setAdminPinError(null);
    setAdminPinSuccess(null);
    setAdminPinShow(false);
    setAdminPinModalOpen(true);
    window.setTimeout(() => {
      adminPinInputRef.current?.focus();
    }, 60);
  };

  const handleAdminGoogleLogin = async () => {
    clearAdminPinCloseTimer();
    setAdminGoogleAuthBusy(true);
    setAdminPinError(null);
    setAdminPinSuccess(null);
    try {
      const signedInUser = await signInAdminWithGoogle();
      const isBootstrap =
        signedInUser.emailVerified && isBootstrapAdminEmail(signedInUser.email);
      const allowed = isBootstrap || (await isStoreAdmin(signedInUser));

      if (!allowed) {
        if (!adminModeRef.current) {
          setIsAdminUser(false);
          setAdminMode(false);
        }
        setAdminPinError(
          isAr
            ? `الحساب (${signedInUser.email ?? ''}) غير مخوّل للإدارة. يمكنك إدخال الرمز (LF2026) لفتح وضع الإدارة فوراً أو تسجيل الدخول بحساب ${ADMIN_EMAIL}.`
            : `Account (${signedInUser.email ?? ''}) is not authorized for cloud admin sync. Enter PIN (LF2026) or sign in with ${ADMIN_EMAIL}.`
        );
        return;
      }

      await ensureSuperAdminRecords(signedInUser).catch(() => false);
      setFirebaseUser(signedInUser);
      setIsAdminUser(true);
      setAdminMode(true);
      setAdminPinError(null);
      setAdminPinSuccess(
        isAr
          ? 'تم تفعيل وضع الإدارة بنجاح'
          : 'Admin Mode activated successfully'
      );
      setAdminStatusNote(
        isAr
          ? 'تم تفعيل وضع الإدارة وربط حساب Super Admin مع Firestore و Storage بنجاح'
          : 'Admin Mode active — Super Admin synced with Firestore & Storage'
      );
      adminPinCloseTimerRef.current = window.setTimeout(() => {
        setAdminPinModalOpen(false);
        setAdminPinInput('');
        setAdminPinError(null);
        setAdminPinSuccess(null);
        setAdminPinShow(false);
        adminPinCloseTimerRef.current = null;
      }, 550);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isPopupBlocked =
        msg.includes('popup') ||
        msg.includes('cancelled') ||
        msg.includes('cross-origin');
      setAdminPinError(
        isPopupBlocked
          ? isAr
            ? 'تعذر فتح نافذة Google داخل المعاينة. أدخلي الرمز (LF2026) بالأعلى للدخول فوراً دون نافذة منبثقة.'
            : 'Google popup is blocked in Preview. Enter PIN (LF2026) above to unlock Admin Mode immediately.'
          : isAr
            ? `تعذر تسجيل الدخول بـ Google الآن${msg ? `: ${msg}` : '.'} يمكنك استخدام الرمز (LF2026) للدخول فوراً.`
            : `Google sign-in unavailable${msg ? `: ${msg}` : '.'} Use PIN (LF2026) to unlock immediately.`
      );
    } finally {
      setAdminGoogleAuthBusy(false);
    }
  };

  const handleAdminPinSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearAdminPinCloseTimer();
    const entered = adminPinInput.trim();
    if (!entered) {
      setAdminPinSuccess(null);
      setAdminPinError(
        isAr ? 'يرجى إدخال رمز الدخول للإدارة.' : 'Please enter the Admin PIN.'
      );
      adminPinInputRef.current?.focus();
      return;
    }
    const expectedPin = getExpectedAdminPin();
    const isValidPin =
      entered === expectedPin ||
      entered.toUpperCase() === expectedPin.toUpperCase() ||
      ACCEPTED_ADMIN_PINS.has(entered) ||
      ACCEPTED_ADMIN_PINS.has(entered.toUpperCase());
    if (isValidPin) {
      setAdminPinError(null);
      setAdminPinSuccess(
        isAr ? 'تم تفعيل وضع الإدارة بنجاح' : 'Admin Mode activated successfully'
      );
      setAdminMode(true);
      setIsAdminUser(true);
      if (firebaseUser && isBootstrapFirebaseAdmin) {
        ensureSuperAdminRecords(firebaseUser).catch(() => {});
        setAdminStatusNote(
          isAr
            ? 'تم تفعيل وضع الإدارة بنجاح والمزامنة السحابية مع Firestore'
            : 'Admin Mode active with Firestore cloud sync'
        );
      } else {
        setAdminStatusNote(
          isAr
            ? 'تم تفعيل وضع الإدارة بنجاح — جميع أدوات التعديل والصور والأسعار متاحة الآن'
            : 'Admin Mode activated — Supply Network, Settings & Inventory unlocked'
        );
      }
      adminPinCloseTimerRef.current = window.setTimeout(() => {
        setAdminPinModalOpen(false);
        setAdminPinInput('');
        setAdminPinError(null);
        setAdminPinSuccess(null);
        setAdminPinShow(false);
        adminPinCloseTimerRef.current = null;
      }, 550);
      return;
    }
    setAdminPinSuccess(null);
    setAdminPinError(
      isAr
        ? 'رمز الدخول غير صحيح، يرجى إدخال الرمز الصحيح (LF2026).'
        : 'Incorrect Admin PIN. Default passcode is LF2026.'
    );
    adminPinInputRef.current?.focus();
    adminPinInputRef.current?.select();
  };

  const handleSaveStoreContactPhone = async (
    nextPhone: string
  ): Promise<{ ok: boolean; syncedToFirestore: boolean }> => {
    const cleanPhone = nextPhone.trim().slice(0, 40);
    setStoreContactPhone(cleanPhone);
    try {
      window.localStorage.setItem(STORE_CONTACT_PHONE_STORAGE_KEY, cleanPhone);
    } catch {
      // Ignore storage restrictions
    }
    let syncedToFirestore = false;
    try {
      syncedToFirestore = await saveStoreContactPhoneToFirestore(cleanPhone);
    } catch {
      syncedToFirestore = false;
    }
    setAdminStatusNote(
      cleanPhone
        ? isAr
          ? `تم تحديث رقم التواصل الرسمي (${cleanPhone})`
          : `Store contact phone updated (${cleanPhone})`
        : isAr
          ? 'تم إخفاء رقم الهاتف من الواجهة العامة وتفعيل نموذج الاستفسار'
          : 'Store phone cleared — public storefront now shows Inquiry Form'
    );
    return { ok: true, syncedToFirestore };
  };

  const handleRequestPieceInquiry = (
    piece: CapsulePiece,
    sel: PieceSelection
  ) => {
    const color = COLOR_MAP[sel.colorId] ?? COLOR_MAP[piece.defaultColor];
    const prefill = isAr
      ? `استفسار وطلب قطعة: ${piece.arabicName} (${piece.code}) · اللون: ${color?.arabicName ?? sel.colorId} · المقاس: ${sel.size} · السعر: ${formatMoney(piece.price)}`
      : `Product Inquiry / Order: ${piece.name} (${piece.code}) · Color: ${color?.name ?? sel.colorId} · Size: ${sel.size} · Price: ${formatMoney(piece.price)}`;
    setInquiryMessage(prefill);
    setInquiryError(null);
    setInquiryFeedback(null);
    setQuickViewPieceId(null);
    document
      .getElementById('contact')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      contactSectionInputRef.current?.focus();
    }, 350);
  };

  const handleSubmitContactInquiry = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    const cleanName = inquiryName.trim();
    const cleanContact = inquiryContact.trim();
    const cleanMsg = inquiryMessage.trim();

    if (cleanName.length < 2) {
      setInquiryError(
        isAr
          ? 'يرجى إدخال اسمكِ الكامل (حرفان على الأقل).'
          : 'Please enter your full name (at least 2 characters).'
      );
      return;
    }
    if (cleanContact.length < 6) {
      setInquiryError(
        isAr
          ? 'يرجى إدخال وسيلة تواصل صحيحة (رقم هاتف أو بريد إلكتروني، 6 خانات على الأقل).'
          : 'Please enter a valid contact method (phone number or email, at least 6 characters).'
      );
      return;
    }
    if (cleanMsg.length < 3) {
      setInquiryError(
        isAr
          ? 'يرجى كتابة تفاصيل طلبكِ أو استفساركِ.'
          : 'Please enter your inquiry or order message.'
      );
      return;
    }

    setInquirySubmitting(true);
    setInquiryError(null);
    setInquiryFeedback(null);
    const threadId = `inq-${Date.now().toString(36)}`;
    try {
      await handleSendClientCareMessage({
        threadId,
        customerName: cleanName.slice(0, 120),
        customerPhone: cleanContact.slice(0, 40),
        messageText: cleanMsg.slice(0, 500),
        customerTag: '[استفسار]',
      });
    } catch {
      try {
        const existingRaw = window.localStorage.getItem(STORE_INQUIRIES_STORAGE_KEY);
        const existingArr = existingRaw ? JSON.parse(existingRaw) : [];
        const nextArr = [
          ...(Array.isArray(existingArr) ? existingArr : []).slice(-30),
          {
            id: threadId,
            name: cleanName,
            contact: cleanContact,
            message: cleanMsg,
            createdAt: new Date().toISOString(),
          },
        ];
        window.localStorage.setItem(
          STORE_INQUIRIES_STORAGE_KEY,
          JSON.stringify(nextArr)
        );
      } catch {
        // Ignore localStorage failures
      }
    } finally {
      setInquirySubmitting(false);
    }

    setInquiryFeedback(
      isAr
        ? 'تم إرسال استفساركِ بنجاح! سيتواصل معكِ فريق لافندر فيلدز عبر وسيلة التواصل التي أدخلتها قريباً.'
        : 'Your inquiry has been received! Our boutique concierge team will reach out via your provided contact shortly.'
    );
    setInquiryName('');
    setInquiryContact('');
    setInquiryMessage('');
  };

  useEffect(() => {
    if (!adminMode) {
      setPendingDeleteId(null);
      setQuickPriceId(null);
      return;
    }
    requestAnimationFrame(() => {
      adminQuickBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }, [adminMode]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (seasonsDropdownRef.current && !seasonsDropdownRef.current.contains(target)) {
        setSeasonsDropdownOpen(false);
      }
      if (denimDropdownRef.current && !denimDropdownRef.current.contains(target)) {
        setDenimDropdownOpen(false);
      }
      if (fabricsDropdownRef.current && !fabricsDropdownRef.current.contains(target)) {
        setFabricsDropdownOpen(false);
      }
      if (topsDropdownRef.current && !topsDropdownRef.current.contains(target)) {
        setTopsDropdownOpen(false);
      }
      if (coatsDropdownRef.current && !coatsDropdownRef.current.contains(target)) {
        setCoatsDropdownOpen(false);
      }
      if (bellDropdownRef.current && !bellDropdownRef.current.contains(target)) {
        setBellMenuOpen(false);
      }
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(target)) {
        setFilterPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (adminMode) {
          handleExitAdminMode();
        } else {
          clearAdminPinCloseTimer();
          setAdminPinInput('');
          setAdminPinError(null);
          setAdminPinSuccess(null);
          setAdminPinShow(false);
          setAdminPinModalOpen(true);
          window.setTimeout(() => {
            adminPinInputRef.current?.focus();
          }, 60);
        }
        return;
      }
      if (e.key === 'Escape') {
        if (adminPinModalOpen) {
          setAdminPinModalOpen(false);
          setAdminPinError(null);
        } else if (bellMenuOpen) {
          setBellMenuOpen(false);
        } else if (filterPopoverOpen) {
          setFilterPopoverOpen(false);
        } else if (searchOpen) {
          setSearchOpen(false);
        } else if (clientCareModalOpen) {
          setClientCareModalOpen(false);
        } else if (communityPortalOpen) {
          setCommunityPortalOpen(false);
        } else if (addModelOpen) {
          setAddModelOpen(false);
          setEditingPiece(null);
        } else if (sheetsModalOpen) {
          setSheetsModalOpen(false);
        } else if (quickViewPieceId) {
          setQuickViewPieceId(null);
          setSizeGuideOpen(false);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        } else if (seasonsDropdownOpen) {
          setSeasonsDropdownOpen(false);
        } else if (denimDropdownOpen) {
          setDenimDropdownOpen(false);
        } else if (fabricsDropdownOpen) {
          setFabricsDropdownOpen(false);
        } else if (topsDropdownOpen) {
          setTopsDropdownOpen(false);
        } else if (coatsDropdownOpen) {
          setCoatsDropdownOpen(false);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    addModelOpen,
    adminMode,
    adminPinModalOpen,
    bellMenuOpen,
    clientCareModalOpen,
    coatsDropdownOpen,
    communityPortalOpen,
    denimDropdownOpen,
    drawerOpen,
    fabricsDropdownOpen,
    filterPopoverOpen,
    quickViewPieceId,
    searchOpen,
    seasonsDropdownOpen,
    sheetsModalOpen,
    topsDropdownOpen,
  ]);

  const openQuickView = (pieceId: string) => {
    setQuickViewPieceId(pieceId);
    setQvShowAtelierPlate(false);
    setQvZoomed(false);
    setSizeGuideOpen(false);
  };

  const toggleWishlist = (pieceId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(pieceId)
        ? prev.filter((id) => id !== pieceId)
        : [...prev, pieceId];
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        saveUserWishlist(firebaseUser.uid, next).catch(() => {});
      }
      return next;
    });
  };

  useEffect(() => {
    if (!shareToastMsg) return;
    const timer = window.setTimeout(() => setShareToastMsg(null), 4200);
    return () => window.clearTimeout(timer);
  }, [shareToastMsg]);

  const navigateToStoryChapter = (storyId: string) => {
    setFocusedStoryId(storyId);
    document
      .getElementById(storyId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const triggerBrandedShare = async (
    itemTitle: string,
    shareUrl: string
  ) => {
    const shareText = `${SHARE_LEAD_TEXT} — ${itemTitle}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: 'LAVENDER FIELDS · لافندر فيلدز',
          text: shareText,
          url: shareUrl,
        });
        setShareToastMsg(
          isAr
            ? `تمت مشاركة "${itemTitle}" بشعار لافندر الرسمي.`
            : `Shared "${itemTitle}" with the official Lavender Fields tagline.`
        );
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setShareToastMsg(
        isAr
          ? `تم نسخ نص المشاركة والرابط: "${SHARE_LEAD_TEXT}"`
          : `Copied share message & link starting with "${SHARE_LEAD_TEXT}"`
      );
    } catch {
      setShareToastMsg(`${shareText} — ${shareUrl}`);
    }
  };

  const handleSharePiece = (piece: CapsulePiece) => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    const deepLink = `${baseUrl}?model=${encodeURIComponent(piece.code)}#collection`;
    const label = isAr
      ? `${piece.arabicName} (${piece.code})`
      : `${piece.name} (${piece.code})`;
    void triggerBrandedShare(label, deepLink);
  };

  const handleShareStory = (chapter: LavenderStoryChapter) => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    const deepLink = `${baseUrl}?story=${encodeURIComponent(chapter.id)}#${chapter.id}`;
    const label = isAr ? chapter.chapterNameAr : chapter.chapterNameEn;
    void triggerBrandedShare(label, deepLink);
  };

  const resetGalleryFilters = () => {
    setActiveFilter('All');
    setSeasonFilter('all');
    setOccasionFilter('all');
    setDesignerFilterId(null);
    setPriceSort('featured');
    setColorFilter('all');
    setFabricFilter('all');
    setShowWishlistOnly(false);
    setSearchQuery('');
  };

  const handleSaveDesigner = (saved: DesignerProfile) => {
    setDesigners((prev) => {
      const idx = prev.findIndex((d) => d.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [...prev, saved];
    });
  };

  const handleDeleteDesigner = (designerId: string) => {
    setDesigners((prev) => prev.filter((d) => d.id !== designerId));
    setDesignerFilterId((prev) => (prev === designerId ? null : prev));
  };

  const handleResetDesigners = () => {
    setDesigners(DEFAULT_DESIGNERS);
    setDesignerFilterId(null);
  };

  const handleViewDesignerDesigns = (designer: DesignerProfile) => {
    setActiveFilter('All');
    setSeasonFilter('all');
    setOccasionFilter('all');
    setPriceSort('featured');
    setColorFilter('all');
    setFabricFilter('all');
    setShowWishlistOnly(false);
    setDesignerFilterId(designer.id);
    document
      .getElementById('collection')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getPieceSelection = (piece: CapsulePiece): PieceSelection => {
    const allowedSizes = piece.availableSizes ?? SIZES;
    const availColors = Array.isArray(piece.availableColors)
      ? piece.availableColors
      : [];
    const safeDefaultColor: ColorId =
      piece.defaultColor in COLOR_MAP
        ? piece.defaultColor
        : availColors.find((c) => c in COLOR_MAP) ?? 'pastel-lavender';
    const saved = selections[piece.id];
    const defaultSize: SizeLabel = allowedSizes.includes('M')
      ? 'M'
      : allowedSizes[0] ?? 'M';
    if (!saved) {
      return { colorId: safeDefaultColor, size: defaultSize };
    }
    return {
      colorId:
        saved.colorId in COLOR_MAP && availColors.includes(saved.colorId)
          ? saved.colorId
          : safeDefaultColor,
      size: allowedSizes.includes(saved.size) ? saved.size : defaultSize,
    };
  };

  const openAddModelModal = (
    cat?: Exclude<CategoryFilter, 'All'>,
    sub: DenimSubcategory = 'jeans',
    cut: DenimCutId = 'straight-leg',
    fabTrouser: FabricTrouserType = 'wool',
    topSub: TopsSubcategory = 'knit-sweaters',
    coatSub: CoatSubcategory = 'wool-overcoats',
    seedSeason?: SeasonId,
    seedOccasion?: OccasionId
  ) => {
    const resolvedCat =
      cat ?? (activeFilter !== 'All' ? activeFilter : 'Coats & Jackets');
    setEditingPiece(null);
    setAddModelSeed({
      category: resolvedCat,
      denimSub: sub,
      denimCut: cut,
      fabricTrouserType: fabTrouser,
      topSubcategory: topSub,
      coatSubcategory: coatSub,
      season: seedSeason ?? (seasonFilter !== 'all' ? seasonFilter : 'winter'),
      occasion:
        seedOccasion ?? (occasionFilter !== 'all' ? occasionFilter : 'work'),
    });
    setAddModelOpen(true);
  };

  const openEditModelModal = (piece: CapsulePiece) => {
    setEditingPiece(piece);
    setAddModelSeed({
      category: piece.category,
      denimSub: piece.denimSubcategory ?? 'jeans',
      denimCut: piece.denimCut ?? 'straight-leg',
      fabricTrouserType: piece.fabricTrouserType ?? 'wool',
      topSubcategory: piece.topSubcategory ?? 'knit-sweaters',
      coatSubcategory: piece.coatSubcategory ?? 'wool-overcoats',
      season: getPiecePrimarySeason(piece),
      occasion: getPiecePrimaryOccasion(piece),
    });
    setAddModelOpen(true);
  };

  const handleAddCustomPiece = (savedPiece: CapsulePiece) => {
    const isUpdate = Boolean(editingPiece);
    firestoreProductsRef.current.set(savedPiece.id, savedPiece);
    setCatalogPieces((prev) => {
      const exists = prev.some((item) => item.id === savedPiece.id);
      return exists
        ? prev.map((item) => (item.id === savedPiece.id ? savedPiece : item))
        : [savedPiece, ...prev];
    });
    setRemoteDeletedIds((prev) => prev.filter((id) => id !== savedPiece.id));
    setDeletedModelIds((prev) => prev.filter((id) => id !== savedPiece.id));

    if (isUpdate) {
      setEditedModels((prev) => ({
        ...prev,
        [savedPiece.id]: savedPiece,
      }));
      setCustomModels((prev) =>
        prev.map((item) => (item.id === savedPiece.id ? savedPiece : item))
      );
      setAdminStatusNote(
        isAr
          ? `تم تحديث الموديل (${savedPiece.code}) بنجاح`
          : `Updated model (${savedPiece.code})`
      );
    } else {
      setCustomModels((prev) => [savedPiece, ...prev]);
      setAdminStatusNote(
        isAr
          ? `تمت إضافة الموديل (${savedPiece.code}) بنجاح`
          : `Added new model (${savedPiece.code})`
      );
    }

    setSelections((prev) => ({
      ...prev,
      [savedPiece.id]: {
        colorId: savedPiece.defaultColor,
        size: savedPiece.availableSizes?.includes('M')
          ? 'M'
          : savedPiece.availableSizes?.[0] ?? 'M',
      },
    }));
    setBrokenImages((prev) => ({ ...prev, [savedPiece.id]: false }));
    setEditingPiece(null);

    upsertSingleProductInFirestore(savedPiece)
      .then((saved) => {
        if (saved) {
          setAdminStatusNote(
            isAr
              ? `تم حفظ الموديل (${savedPiece.code}) في Firestore لجميع الزوار`
              : `Saved (${savedPiece.code}) directly to Firestore for all visitors`
          );
        }
      })
      .catch(() => {
        // Keep local persistence immediately even when offline or guest
      });

    if (savedPiece.category === 'Denim') {
      setActiveDenimSub(savedPiece.denimSubcategory ?? 'all');
      setActiveDenimCut(
        savedPiece.denimSubcategory === 'jeans' && savedPiece.denimCut
          ? savedPiece.denimCut
          : 'all'
      );
      if (!isUpdate) {
        setTimeout(() => {
          document
            .getElementById('denim-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else if (savedPiece.category === 'Fabric Trousers' && savedPiece.fabricTrouserType) {
      setActiveFabricTrouser(savedPiece.fabricTrouserType);
      if (!isUpdate) {
        setTimeout(() => {
          document
            .getElementById('fabrics-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else if (savedPiece.category === 'Shirts & Blouses' && savedPiece.topSubcategory) {
      setActiveTopSubcategory(savedPiece.topSubcategory);
      if (!isUpdate) {
        setTimeout(() => {
          document
            .getElementById('tops-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else if (savedPiece.category === 'Coats & Jackets' && savedPiece.coatSubcategory) {
      setActiveCoatSubcategory(savedPiece.coatSubcategory);
      if (!isUpdate) {
        setTimeout(() => {
          document
            .getElementById('coats-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else if (!isUpdate) {
      setActiveFilter(savedPiece.category);
    }
  };

  const handleQuickPriceSave = (piece: CapsulePiece) => {
    const parsedPrice = Number(quickPriceDraft.trim());
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setAdminStatusNote(
        isAr ? 'أدخلي سعراً صحيحاً أكبر من 0' : 'Please enter a valid price > 0'
      );
      return;
    }
    const normalizedPrice = Math.round(parsedPrice * 100) / 100;
    const updatedPiece: CapsulePiece = {
      ...piece,
      price: normalizedPrice,
    };

    firestoreProductsRef.current.set(piece.id, updatedPiece);
    setCatalogPieces((prev) =>
      prev.map((item) => (item.id === piece.id ? updatedPiece : item))
    );
    setEditedModels((prev) => ({
      ...prev,
      [piece.id]: updatedPiece,
    }));
    setCustomModels((prev) =>
      prev.map((item) => (item.id === piece.id ? updatedPiece : item))
    );
    setQuickPriceId(null);
    setPendingDeleteId(null);
    setAdminStatusNote(
      isAr
        ? `تم تحديث سعر (${piece.code}) إلى ${formatMoney(normalizedPrice)}`
        : `Updated price for (${piece.code}) to ${formatMoney(normalizedPrice)}`
    );

    upsertSingleProductInFirestore(updatedPiece)
      .then((saved) => {
        if (saved) {
          setAdminStatusNote(
            isAr
              ? `تم حفظ سعر (${piece.code}) الجديد (${formatMoney(normalizedPrice)}) في Firestore`
              : `Saved price for (${piece.code}) (${formatMoney(normalizedPrice)}) in Firestore`
          );
        }
      })
      .catch(() => {
        // Local edit persists immediately when offline or guest
      });
  };

  const handleDeletePiece = (pieceId: string) => {
    const targetPiece = [
      ...customModels,
      ...catalogPieces,
      ...DENIM_CATALOG_PIECES,
      ...FABRIC_TROUSERS_CATALOG,
      ...TOPS_BLOUSES_CATALOG,
      ...COATS_JACKETS_CATALOG,
      ...CAPSULE_PIECES,
    ].find((item) => item.id === pieceId);

    firestoreProductsRef.current.delete(pieceId);
    setCatalogPieces((prev) => prev.filter((item) => item.id !== pieceId));
    setRemoteDeletedIds((prev) =>
      prev.includes(pieceId) ? prev : [...prev, pieceId]
    );
    setDeletedModelIds((prev) =>
      prev.includes(pieceId) ? prev : [...prev, pieceId]
    );
    setCustomModels((prev) => prev.filter((item) => item.id !== pieceId));
    setEditedModels((prev) => {
      if (!(pieceId in prev)) return prev;
      const next = { ...prev };
      delete next[pieceId];
      return next;
    });
    setBag((prev) => prev.filter((item) => item.pieceId !== pieceId));
    setWishlist((prev) => prev.filter((id) => id !== pieceId));

    if (quickViewPieceId === pieceId) {
      setQuickViewPieceId(null);
      setSizeGuideOpen(false);
    }
    if (editingPiece?.id === pieceId) {
      setAddModelOpen(false);
      setEditingPiece(null);
    }
    setPendingDeleteId(null);
    setQuickPriceId(null);
    setAdminStatusNote(
      isAr
        ? `تم حذف المنتج (${targetPiece?.code ?? pieceId})`
        : `Deleted product (${targetPiece?.code ?? pieceId})`
    );

    deleteProductFromFirestore(pieceId)
      .then((deleted) => {
        if (deleted) {
          setAdminStatusNote(
            isAr
              ? `تم حذف (${targetPiece?.code ?? pieceId}) وحفظ التغيير في Firestore`
              : `Deleted (${targetPiece?.code ?? pieceId}) in Firestore`
          );
        }
      })
      .catch(() => {
        // Local deletion remains persistent cleanly
      });
  };

  const handleRestoreDeletedModels = () => {
    const toRestore = Array.from(new Set([...deletedModelIds, ...remoteDeletedIds]));
    setDeletedModelIds([]);
    setRemoteDeletedIds([]);
    setPendingDeleteId(null);
    setAdminStatusNote(
      isAr ? 'تمت استعادة المنتجات المحذوفة' : 'Restored deleted catalog products'
    );
    for (const id of toRestore) {
      markStorefrontProductDeleted(id, false).catch(() => {});
    }
  };

  const renderCardAdminControls = (piece: CapsulePiece) => {
    if (!adminMode) return null;
    const isConfirmingDelete = pendingDeleteId === piece.id;

    return (
      <div
        className="card-admin-bar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="card-admin-edit-btn"
          onClick={() => {
            setPendingDeleteId(null);
            setQuickPriceId(null);
            openEditModelModal(piece);
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{isAr ? 'تعديل' : 'Edit'}</span>
        </button>

        <button
          type="button"
          className="card-admin-price-btn"
          onClick={() => {
            setPendingDeleteId(null);
            setQuickPriceId(piece.id);
            setQuickPriceDraft(String(piece.price));
          }}
        >
          <span>{isAr ? 'السعر' : 'Price'}</span>
        </button>

        <button
          type="button"
          className={`card-admin-delete-btn${
            isConfirmingDelete ? ' is-confirming' : ''
          }`}
          onClick={() => {
            if (isConfirmingDelete) {
              handleDeletePiece(piece.id);
            } else {
              setQuickPriceId(null);
              setPendingDeleteId(piece.id);
            }
          }}
        >
          <span>
            {isConfirmingDelete
              ? isAr
                ? 'تأكيد؟'
                : 'Confirm?'
              : isAr
                ? 'حذف'
                : 'Delete'}
          </span>
        </button>
      </div>
    );
  };

  const renderCardPriceBlock = (piece: CapsulePiece) => {
    if (adminMode && quickPriceId === piece.id) {
      return (
        <form
          className="admin-inline-price-form"
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            handleQuickPriceSave(piece);
          }}
        >
          <input
            type="number"
            min="1"
            step="0.01"
            className="admin-inline-price-input"
            value={quickPriceDraft}
            aria-label={isAr ? `تعديل سعر ${piece.arabicName}` : `Edit price for ${piece.name}`}
            autoFocus
            onChange={(e) => setQuickPriceDraft(e.target.value)}
          />
          <button
            type="submit"
            className="admin-inline-price-save"
            aria-label={isAr ? 'حفظ السعر' : 'Save price'}
          >
            ✓
          </button>
          <button
            type="button"
            className="admin-inline-price-cancel"
            aria-label={isAr ? 'إلغاء' : 'Cancel'}
            onClick={() => setQuickPriceId(null)}
          >
            ✕
          </button>
        </form>
      );
    }

    if (adminMode) {
      return (
        <button
          type="button"
          className="gallery-price-admin-btn tabular-nums"
          title={isAr ? 'اضغطي لتعديل السعر مباشرة' : 'Click to edit price directly'}
          onClick={(e) => {
            e.stopPropagation();
            setPendingDeleteId(null);
            setQuickPriceId(piece.id);
            setQuickPriceDraft(String(piece.price));
          }}
        >
          <span>{formatMoney(piece.price)}</span>
        </button>
      );
    }

    return <span className="gallery-price tabular-nums">{formatMoney(piece.price)}</span>;
  };

  const closeAllNavigationMenus = () => {
    setSeasonsDropdownOpen(false);
    setDenimDropdownOpen(false);
    setFabricsDropdownOpen(false);
    setTopsDropdownOpen(false);
    setCoatsDropdownOpen(false);
    setMobileNavOpen(false);
    setMobileSeasonsOpen(false);
    setMobileDenimOpen(false);
    setMobileFabricsOpen(false);
    setMobileTopsOpen(false);
    setMobileCoatsOpen(false);
  };

  const navigateToSeason = (seasonId: 'all' | SeasonId) => {
    setSeasonFilter(seasonId);
    setOccasionFilter('all');
    setActiveFilter('All');
    closeAllNavigationMenus();
    document
      .getElementById('collection')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToOccasion = (occasionId: 'all' | OccasionId) => {
    setOccasionFilter(occasionId);
    setActiveFilter('All');
    closeAllNavigationMenus();
    document
      .getElementById('collection')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToDenim = (
    sub: 'all' | DenimSubcategory,
    cut: 'all' | DenimCutId = 'all'
  ) => {
    setActiveDenimSub(sub);
    setActiveDenimCut(cut);
    closeAllNavigationMenus();
    document
      .getElementById('denim-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToFabric = (fabricId: 'all' | FabricTrouserType) => {
    setActiveFabricTrouser(fabricId);
    closeAllNavigationMenus();
    document
      .getElementById('fabrics-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToTop = (topSubId: 'all' | TopsSubcategory) => {
    setActiveTopSubcategory(topSubId);
    closeAllNavigationMenus();
    document
      .getElementById('tops-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navigateToCoat = (coatSubId: 'all' | CoatSubcategory) => {
    setActiveCoatSubcategory(coatSubId);
    closeAllNavigationMenus();
    document
      .getElementById('coats-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const deletedIdSet = useMemo(
    () => new Set([...deletedModelIds, ...remoteDeletedIds]),
    [deletedModelIds, remoteDeletedIds]
  );

  const liveSheetByCode = useMemo(() => {
    const map = new Map<string, CapsulePiece>();
    for (const p of catalogPieces) {
      const codeKey = normalizeSkuCode(p.code);
      if (codeKey) map.set(codeKey, p);
    }
    return map;
  }, [catalogPieces]);

  const resolveEffectivePiece = (raw: CapsulePiece): CapsulePiece => {
    const edited = editedModels[raw.id];
    const base = reconcileCanonicalPiece(edited ?? raw);
    const codeKey = normalizeSkuCode(base.code);
    const livePriceEntry = codeKey ? livePricesByCode[codeKey] : undefined;
    if (
      livePriceEntry &&
      livePriceEntry.price > 0 &&
      isLivePriceConsistentWithPiece(base, livePriceEntry)
    ) {
      return livePriceEntry.price !== base.price
        ? reconcileCanonicalPiece({ ...base, price: livePriceEntry.price })
        : base;
    }
    const liveMatch = codeKey ? liveSheetByCode.get(codeKey) : undefined;
    if (
      !edited &&
      liveMatch &&
      liveMatch.id === base.id &&
      liveMatch.category === base.category &&
      liveMatch.price > 0 &&
      liveMatch.price !== base.price
    ) {
      return reconcileCanonicalPiece({ ...base, price: liveMatch.price });
    }
    return base;
  };

  const storeCollectionPieces = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [...customModels, ...catalogPieces]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  const denimCatalogCombined = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels.filter((item) => item.category === 'Denim'),
      ...catalogPieces.filter((item) => item.category === 'Denim'),
      ...DENIM_CATALOG_PIECES,
    ]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  const fabricsCatalogCombined = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels.filter(
        (item) => item.category === 'Fabric Trousers' || Boolean(item.fabricTrouserType)
      ),
      ...catalogPieces.filter(
        (item) => item.category === 'Fabric Trousers' || Boolean(item.fabricTrouserType)
      ),
      ...FABRIC_TROUSERS_CATALOG,
    ]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  const topsCatalogCombined = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels.filter(
        (item) => item.category === 'Shirts & Blouses' || Boolean(item.topSubcategory)
      ),
      ...catalogPieces.filter(
        (item) => item.category === 'Shirts & Blouses' || Boolean(item.topSubcategory)
      ),
      ...TOPS_BLOUSES_CATALOG,
    ]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  const coatsCatalogCombined = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels.filter(
        (item) => item.category === 'Coats & Jackets' || Boolean(item.coatSubcategory)
      ),
      ...catalogPieces.filter(
        (item) => item.category === 'Coats & Jackets' || Boolean(item.coatSubcategory)
      ),
      ...COATS_JACKETS_CATALOG,
    ]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  const allPiecesForLookup = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSkus = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels,
      ...catalogPieces,
      ...DENIM_CATALOG_PIECES,
      ...FABRIC_TROUSERS_CATALOG,
      ...TOPS_BLOUSES_CATALOG,
      ...COATS_JACKETS_CATALOG,
      ...CAPSULE_PIECES,
    ]) {
      const p = resolveEffectivePiece(raw);
      const skuKey = normalizeSkuCode(p.code);
      if (
        !deletedIdSet.has(p.id) &&
        !seenIds.has(p.id) &&
        !seenSkus.has(skuKey) &&
        !hasArabicCharacters(p.code) &&
        !isNonProductInventoryRow(p.code, `${p.arabicName} ${p.name}`)
      ) {
        seenIds.add(p.id);
        if (skuKey) seenSkus.add(skuKey);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, livePricesByCode, liveSheetByCode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedModelCode = params.get('model');
    const sharedStory = params.get('story');
    if (sharedStory) {
      setFocusedStoryId(sharedStory);
      setTimeout(() => {
        document
          .getElementById(sharedStory)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 240);
    } else if (sharedModelCode) {
      const matched = allPiecesForLookup.find(
        (p) => p.code.toLowerCase() === sharedModelCode.toLowerCase()
      );
      if (matched) {
        setQuickViewPieceId(matched.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const coatsFilteredPieces = useMemo(() => {
    return coatsCatalogCombined.filter((piece) => {
      if (
        activeCoatSubcategory !== 'all' &&
        piece.coatSubcategory !== activeCoatSubcategory
      ) {
        return false;
      }
      return true;
    });
  }, [activeCoatSubcategory, coatsCatalogCombined]);

  const topsFilteredPieces = useMemo(() => {
    return topsCatalogCombined.filter((piece) => {
      if (
        activeTopSubcategory !== 'all' &&
        piece.topSubcategory !== activeTopSubcategory
      ) {
        return false;
      }
      return true;
    });
  }, [activeTopSubcategory, topsCatalogCombined]);

  const denimFilteredPieces = useMemo(() => {
    return denimCatalogCombined.filter((piece) => {
      if (
        activeDenimSub !== 'all' &&
        piece.denimSubcategory !== activeDenimSub
      ) {
        return false;
      }
      if (activeDenimCut !== 'all' && piece.denimCut !== activeDenimCut) {
        return false;
      }
      return true;
    });
  }, [activeDenimCut, activeDenimSub, denimCatalogCombined]);

  const fabricsFilteredPieces = useMemo(() => {
    return fabricsCatalogCombined.filter((piece) => {
      if (
        activeFabricTrouser !== 'all' &&
        piece.fabricTrouserType !== activeFabricTrouser
      ) {
        return false;
      }
      return true;
    });
  }, [activeFabricTrouser, fabricsCatalogCombined]);

  const updatePieceSelection = (
    pieceId: string,
    patch: Partial<PieceSelection>
  ) => {
    setSelections((prev) => {
      const fallbackPiece = allPiecesForLookup.find((p) => p.id === pieceId);
      const current = prev[pieceId] ?? {
        colorId: fallbackPiece?.defaultColor ?? 'pastel-lavender',
        size: 'M' as SizeLabel,
      };
      return {
        ...prev,
        [pieceId]: { ...current, ...patch },
      };
    });
  };

  const addItemsToBag = (
    itemsToAdd: { pieceId: string; colorId: ColorId; size: SizeLabel }[],
    openDrawer = false
  ) => {
    const validItems = itemsToAdd.filter((entry) => {
      const piece = allPiecesForLookup.find((p) => p.id === entry.pieceId);
      if (!piece) return false;
      const stock = getStockSummaryForPiece(piece);
      const sizeStatus = stock.bySize[entry.size];
      if (stock.isOutOfStock || sizeStatus?.isOutOfStock) {
        setShareToastMsg(
          isAr
            ? `نفدت الكمية للمقاس ${entry.size} من "${piece.arabicName}".`
            : `Size ${entry.size} of "${piece.name}" is currently out of stock.`
        );
        return false;
      }
      return true;
    });

    if (validItems.length === 0) return;

    setOrderReceipt(null);
    setCheckoutError(null);
    setBag((prev) => {
      const next = [...prev];
      for (const entry of validItems) {
        const existingIdx = next.findIndex(
          (item) =>
            item.pieceId === entry.pieceId &&
            item.colorId === entry.colorId &&
            item.size === entry.size
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            qty: next[existingIdx].qty + 1,
          };
        } else {
          next.push({
            pieceId: entry.pieceId,
            colorId: entry.colorId,
            size: entry.size,
            qty: 1,
          });
        }
      }
      return next;
    });
    if (openDrawer) {
      setDrawerOpen(true);
    } else {
      setShareToastMsg(
        isAr
          ? 'تمت إضافة القطعة إلى سلة المشتريات 🛍️'
          : 'Added to Shopping Cart 🛍️'
      );
    }
  };

  const handleShopLook = (look: CuratedLook) => {
    const size = lookSizes[look.id] ?? 'M';
    addItemsToBag(
      look.items.map((it) => ({
        pieceId: it.pieceId,
        colorId: it.colorId,
        size,
      })),
      true
    );
  };

  const handleAddFromQuickView = (pieceId: string) => {
    const piece = allPiecesForLookup.find((p) => p.id === pieceId);
    if (!piece) return;
    const cfg = selections[pieceId] ?? {
      colorId: piece.defaultColor ?? 'pastel-lavender',
      size: 'M' as SizeLabel,
    };
    const stock = getStockSummaryForPiece(piece);
    const sizeStatus = stock.bySize[cfg.size];
    if (stock.isOutOfStock || sizeStatus?.isOutOfStock) {
      setShareToastMsg(
        isAr
          ? `نفدت الكمية للمقاس ${cfg.size}. اختاري مقاساً آخر متوفراً.`
          : `Size ${cfg.size} is out of stock. Please pick another available size.`
      );
      return;
    }
    setQuickViewPieceId(null);
    setSizeGuideOpen(false);
    addItemsToBag([{ pieceId, colorId: cfg.colorId, size: cfg.size }], true);
  };

  const handleAddCompleteCapsule = () => {
    addItemsToBag(
      capsuleBundlePieces.map((piece) => {
        const cfg = getPieceSelection(piece);
        return {
          pieceId: piece.id,
          colorId: cfg.colorId,
          size: cfg.size,
        };
      }),
      true
    );
  };

  const handleSaveCapsuleToFirestore = async () => {
    setIsSavingCapsule(true);
    setCapsuleSaveNotice(null);
    const idsToSave = capsuleBundlePieces.map((p) => p.id);
    setCapsulePieceIds(idsToSave);
    try {
      window.localStorage.setItem(CAPSULE_PIECE_IDS_STORAGE_KEY, JSON.stringify(idsToSave));
    } catch {
      // Ignore storage limits
    }
    try {
      const ok = await saveCapsulePieceIdsToFirestore(idsToSave);
      setCapsuleSaveNotice(
        ok
          ? isAr
            ? `تم حفظ مجموعة الكبسولة (${idsToSave.length} قطع) في قاعدة بيانات Firestore.`
            : `Saved capsule bundle (${idsToSave.length} pieces) to Firestore.`
          : isAr
            ? 'تم حفظ الكبسولة محلياً. سجّلي الدخول بحساب الإدارة الموثّق للمزامنة مع Firestore.'
            : 'Saved locally. Sign in with verified admin account to sync to Firestore.'
      );
    } catch {
      setCapsuleSaveNotice(
        isAr
          ? 'تم حفظ الكبسولة محلياً وتعذّر رفعها لـ Firestore حالياً.'
          : 'Saved locally; could not sync to Firestore right now.'
      );
    } finally {
      setIsSavingCapsule(false);
    }
  };

  const updateBagQty = (idx: number, delta: number) => {
    setOrderReceipt(null);
    setBag((prev) => {
      const next = [...prev];
      const target = next[idx];
      if (!target) return prev;
      const newQty = target.qty + delta;
      if (newQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...target, qty: newQty };
      }
      return next;
    });
  };

  const removeBagItem = (idx: number) => {
    setOrderReceipt(null);
    setBag((prev) => prev.filter((_, i) => i !== idx));
  };

  const activeDesignerFilter = useMemo(
    () =>
      designerFilterId
        ? designers.find((d) => d.id === designerFilterId) ?? null
        : null,
    [designerFilterId, designers]
  );

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  // Filtered & sorted capsule pieces for gallery
  const hasActiveFilters =
    activeFilter !== 'All' ||
    seasonFilter !== 'all' ||
    occasionFilter !== 'all' ||
    designerFilterId !== null ||
    priceSort !== 'featured' ||
    colorFilter !== 'all' ||
    fabricFilter !== 'all' ||
    showWishlistOnly ||
    normalizedSearchQuery.length > 0;

  const activeAdvancedFilterCount =
    (seasonFilter !== 'all' ? 1 : 0) +
    (occasionFilter !== 'all' ? 1 : 0) +
    (priceSort !== 'featured' ? 1 : 0) +
    (fabricFilter !== 'all' ? 1 : 0) +
    (colorFilter !== 'all' ? 1 : 0) +
    (showWishlistOnly ? 1 : 0) +
    (normalizedSearchQuery.length > 0 ? 1 : 0);

  const isSmartCrossCatalogActive =
    activeFilter === 'All' &&
    (seasonFilter !== 'all' ||
      occasionFilter !== 'all' ||
      designerFilterId !== null ||
      normalizedSearchQuery.length > 0);

  const matchesBoutiqueCategory = (piece: CapsulePiece, tab: CategoryFilter): boolean => {
    if (tab === 'All') return true;
    if (tab === 'Skirts') {
      return piece.category === 'Skirts' || piece.denimSubcategory === 'denim-skirts';
    }
    return piece.category === tab;
  };

  const BOUTIQUE_PRIMARY_TABS: Array<{
    id: CategoryFilter;
    ar: string;
    en: string;
  }> = [
    { id: 'All', ar: 'الكل', en: 'All' },
    { id: 'Coats & Jackets', ar: 'المعاطف والجاكيتات', en: 'Coats & Jackets' },
    { id: 'Denim', ar: 'الجينز', en: 'Denim' },
    { id: 'Fabric Trousers', ar: 'بناطيل القماش', en: 'Fabric Trousers' },
    { id: 'Skirts', ar: 'التنانير', en: 'Skirts' },
    { id: 'Dresses', ar: 'الفساتين', en: 'Dresses' },
    { id: 'Shirts & Blouses', ar: 'البلوز والقمصان', en: 'Shirts & Blouses' },
    { id: 'Pajamas & Loungewear', ar: 'قسم البيجامات', en: 'Pajamas & Loungewear' },
  ];

  const categoryTabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tab of BOUTIQUE_PRIMARY_TABS) {
      counts[tab.id] = allPiecesForLookup.filter((p) =>
        matchesBoutiqueCategory(p, tab.id)
      ).length;
    }
    return counts;
  }, [allPiecesForLookup]);

  const sourceCatalogCount = allPiecesForLookup.length;

  const visiblePieces = useMemo(() => {
    const filtered = allPiecesForLookup.filter((piece) => {
      if (!matchesBoutiqueCategory(piece, activeFilter)) {
        return false;
      }
      if (activeDesignerFilter) {
        const pieceSku = normalizeSkuCode(piece.code);
        const matchesDesigner = activeDesignerFilter.linkedCodes.some(
          (code) => normalizeSkuCode(code) === pieceSku
        );
        if (!matchesDesigner) {
          return false;
        }
      }
      if (
        seasonFilter !== 'all' &&
        !getPieceSeasonTags(piece).includes(seasonFilter)
      ) {
        return false;
      }
      if (
        occasionFilter !== 'all' &&
        !getPieceOccasionTags(piece).includes(occasionFilter)
      ) {
        return false;
      }
      if (fabricFilter !== 'all' && piece.fabricType !== fabricFilter) {
        return false;
      }
      if (
        colorFilter !== 'all' &&
        !piece.availableColors.includes(colorFilter)
      ) {
        return false;
      }
      if (showWishlistOnly && !wishlist.includes(piece.id)) {
        return false;
      }
      if (normalizedSearchQuery) {
        const haystack = [
          piece.name,
          piece.arabicName,
          piece.code,
          piece.category,
          CATEGORY_LABELS[piece.category]?.ar ?? '',
          piece.tagline,
          piece.arabicTagline,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(normalizedSearchQuery)) {
          return false;
        }
      }
      return true;
    });

    if (priceSort === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (priceSort === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [
    activeDesignerFilter,
    activeFilter,
    allPiecesForLookup,
    coatsCatalogCombined,
    colorFilter,
    denimCatalogCombined,
    fabricFilter,
    fabricsCatalogCombined,
    isSmartCrossCatalogActive,
    normalizedSearchQuery,
    occasionFilter,
    priceSort,
    seasonFilter,
    showWishlistOnly,
    storeCollectionPieces,
    topsCatalogCombined,
    wishlist,
  ]);

  const availableFilterColors = useMemo(() => {
    const present = new Set<ColorId>();
    for (const piece of allPiecesForLookup) {
      for (const cid of piece.availableColors ?? []) {
        present.add(cid);
      }
    }
    return HOUSE_COLORS.filter((c) => present.has(c.id));
  }, [allPiecesForLookup]);

  const selectedShippingRate = useMemo(() => {
    if (!selectedGovernorateId) return null;
    return (
      shippingRates.find((r) => r.id === selectedGovernorateId) ??
      DEFAULT_SHIPPING_RATES.find((r) => r.id === selectedGovernorateId) ??
      null
    );
  }, [selectedGovernorateId, shippingRates]);

  // Bag totals & automatic bundle + mandatory governorate shipping math
  const bagSummary = useMemo(() => {
    const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = bag.reduce((sum, item) => {
      const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
      return sum + (piece?.price ?? 0) * item.qty;
    }, 0);

    const discountRate = getBundleDiscountRate(totalQty);
    const discountAmount = Math.round(subtotal * discountRate * 100) / 100;
    const discountedSubtotal =
      Math.round((subtotal - discountAmount) * 100) / 100;
    const hasSelectedGovernorate = Boolean(selectedShippingRate);
    const governorateShippingFee = selectedShippingRate?.feeUsd ?? 0;
    const shippingCost =
      totalQty === 0 || !hasSelectedGovernorate ? 0 : governorateShippingFee;
    const finalTotal = Math.round((discountedSubtotal + shippingCost) * 100) / 100;
    const qualifiesFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
    const amountToFreeShipping = Math.max(
      0,
      Math.round((FREE_SHIPPING_THRESHOLD - discountedSubtotal) * 100) / 100
    );

    return {
      totalQty,
      subtotal,
      discountRate,
      discountAmount,
      discountedSubtotal,
      hasSelectedGovernorate,
      qualifiesFreeShipping,
      shippingCost,
      governorateShippingFee,
      finalTotal,
      amountToFreeShipping,
    };
  }, [allPiecesForLookup, bag, selectedShippingRate]);

  const whatsappOrderMessage = useMemo(() => {
    if (bag.length === 0) return '';

    const itemLinesEn = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId] ?? COLOR_MAP[piece.defaultColor];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}x ${piece.name} (${color?.name ?? item.colorId}, Size ${item.size}) — ${formatMoney(lineTotal)}`;
      })
      .filter(Boolean)
      .join('\n');

    const itemLinesAr = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId] ?? COLOR_MAP[piece.defaultColor];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}× ${piece.name} / ${piece.arabicName} (اللون: ${color?.arabicName ?? item.colorId}، المقاس: ${item.size}) — ${formatMoney(lineTotal)}`;
      })
      .filter(Boolean)
      .join('\n');

    const discountPct = Math.round(bagSummary.discountRate * 100);
    const discountLineEn =
      bagSummary.discountRate > 0
        ? `Bundle Discount (${discountPct}% off): -${formatMoney(bagSummary.discountAmount)}`
        : 'Bundle Discount: None';

    const discountLineAr =
      bagSummary.discountRate > 0
        ? `خصم المجموعة (${discountPct}%): -${formatMoney(bagSummary.discountAmount)}`
        : 'خصم المجموعة: لا يوجد';

    const govNameEn = selectedShippingRate?.governorateNameEn ?? 'Pending selection';
    const govNameAr = selectedShippingRate?.governorateNameAr ?? 'يرجى تحديد المحافظة';

    const shippingLineEn = selectedShippingRate
      ? `Delivery to ${govNameEn}: ${formatMoney(bagSummary.shippingCost)}`
      : 'Delivery: Pending governorate selection';

    const shippingLineAr = selectedShippingRate
      ? `التوصيل إلى ${govNameAr}: ${formatMoney(bagSummary.shippingCost)}`
      : 'التوصيل: بانتظار اختيار المحافظة';

    const customerBlockEn =
      checkoutName.trim() || checkoutPhone.trim() || checkoutAddress.trim()
        ? [
            checkoutName.trim() ? `Customer: ${checkoutName.trim()}` : '',
            checkoutPhone.trim() ? `Phone/WhatsApp: ${checkoutPhone.trim()}` : '',
            checkoutAddress.trim() ? `Address: ${checkoutAddress.trim()}` : '',
            '',
          ].filter(Boolean)
        : [];

    const customerBlockAr =
      checkoutName.trim() || checkoutPhone.trim() || checkoutAddress.trim()
        ? [
            checkoutName.trim() ? `الاسم: ${checkoutName.trim()}` : '',
            checkoutPhone.trim() ? `الهاتف / واتساب: ${checkoutPhone.trim()}` : '',
            checkoutAddress.trim() ? `العنوان: ${checkoutAddress.trim()}` : '',
            '',
          ].filter(Boolean)
        : [];

    return [
      'LAVENDER FIELDS — Capsule Order',
      'Hello, I would like to complete my order:',
      '',
      ...customerBlockEn,
      itemLinesEn,
      '',
      `Subtotal (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'piece' : 'pieces'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineEn,
      shippingLineEn,
      `Final Total: ${formatMoney(bagSummary.finalTotal)}`,
      '',
      '---',
      '',
      'لافندر فيلدز — طلب سلة المشتريات',
      'مرحباً، أود تأكيد طلبي التالي:',
      '',
      ...customerBlockAr,
      itemLinesAr,
      '',
      `المجموع الفرعي (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'قطعة' : 'قطع'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineAr,
      shippingLineAr,
      `الإجمالي النهائي: ${formatMoney(bagSummary.finalTotal)}`,
    ].join('\n');
  }, [allPiecesForLookup, bag, bagSummary, checkoutAddress, checkoutName, checkoutPhone, selectedShippingRate]);

  const whatsappHref = useMemo(() => {
    if (!storePhoneInfo.hasPhone) return '';
    return `https://wa.me/${storePhoneInfo.e164}?text=${encodeURIComponent(whatsappOrderMessage)}`;
  }, [storePhoneInfo, whatsappOrderMessage]);

  const handleConfirmCartOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (bag.length === 0 || isSubmittingOrder) return;

    if (!selectedShippingRate) {
      setCheckoutError(
        isAr
          ? 'يرجى اختيار المحافظة أولاً لحساب أجرة التوصيل والإجمالي النهائي.'
          : 'Please select a governorate to calculate delivery fees and final total.'
      );
      return;
    }

    const cleanName = checkoutName.trim();
    const cleanPhone = checkoutPhone.trim();
    const cleanAddress = checkoutAddress.trim();

    if (cleanName.length < 2) {
      setCheckoutError(
        isAr ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' : 'Please enter your full name.'
      );
      return;
    }
    if (!isValidSyrianOrIntlPhone(cleanPhone) && cleanPhone.replace(/\D/g, '').length < 6) {
      setCheckoutError(
        isAr
          ? 'يرجى إدخال رقم هاتف أو واتساب صحيح للتواصل وتأكيد التوصيل.'
          : 'Please enter a valid phone or WhatsApp number.'
      );
      return;
    }
    if (cleanAddress.length < 4) {
      setCheckoutError(
        isAr
          ? 'يرجى إدخال العنوان التفصيلي لتسليم الطلب بدقة.'
          : 'Please enter your detailed delivery address.'
      );
      return;
    }

    setCheckoutError(null);
    setCopiedMessage(false);
    setIsSubmittingOrder(true);

    const orderNumber = `LF-${Date.now().toString(36).toUpperCase().slice(-4)}${Math.floor(
      10 + Math.random() * 89
    )}`;
    const snapshotItems = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return null;
        return {
          pieceId: piece.id,
          code: piece.code,
          name: piece.name,
          arabicName: piece.arabicName,
          colorId: item.colorId,
          size: item.size,
          qty: item.qty,
          unitPrice: piece.price,
          lineTotal: Math.round(piece.price * item.qty * 100) / 100,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const messageSnapshot = whatsappOrderMessage;
    const itemCountSnapshot = bagSummary.totalQty;
    const totalPaidSnapshot = bagSummary.finalTotal;
    const savedAmountSnapshot = bagSummary.discountAmount;
    const shippingSnapshot = bagSummary.shippingCost;
    const govDisplay = isAr
      ? selectedShippingRate.governorateNameAr
      : selectedShippingRate.governorateNameEn;
    const waHrefSnapshot = storePhoneInfo.hasPhone
      ? `https://wa.me/${storePhoneInfo.e164}?text=${encodeURIComponent(messageSnapshot)}`
      : '';

    let savedToFirebase = false;
    try {
      const created = await createCustomerOrderInFirestore({
        orderNumber,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerAddress: cleanAddress,
        governorateId: selectedShippingRate.id,
        governorateNameAr: selectedShippingRate.governorateNameAr,
        governorateNameEn: selectedShippingRate.governorateNameEn,
        items: snapshotItems,
        itemCount: itemCountSnapshot,
        subtotalUsd: bagSummary.subtotal,
        discountUsd: savedAmountSnapshot,
        shippingFeeUsd: shippingSnapshot,
        totalUsd: totalPaidSnapshot,
        notes: checkoutNotes.trim() || undefined,
      });
      savedToFirebase = true;
      setCustomerOrders((prev) => [created, ...prev.filter((o) => o.id !== created.id)]);
    } catch {
      const localFallbackOrder: CustomerOrderRecord = {
        id: `local-${Date.now().toString(36)}`,
        orderNumber,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerAddress: cleanAddress,
        governorateId: selectedShippingRate.id,
        governorateNameAr: selectedShippingRate.governorateNameAr,
        governorateNameEn: selectedShippingRate.governorateNameEn,
        items: snapshotItems,
        itemCount: itemCountSnapshot,
        subtotalUsd: bagSummary.subtotal,
        discountUsd: savedAmountSnapshot,
        shippingFeeUsd: shippingSnapshot,
        totalUsd: totalPaidSnapshot,
        status: 'pending',
        inventoryDeducted: false,
        notes: checkoutNotes.trim() || undefined,
        createdAtMs: Date.now(),
      };
      setCustomerOrders((prev) => [localFallbackOrder, ...prev]);
    } finally {
      setIsSubmittingOrder(false);
    }

    setOrderReceipt({
      orderNumber,
      itemCount: itemCountSnapshot,
      totalPaid: totalPaidSnapshot,
      savedAmount: savedAmountSnapshot,
      whatsappHref: waHrefSnapshot,
      messageText: messageSnapshot,
      savedToFirebase,
      customerName: cleanName,
      governorateName: govDisplay,
      shippingFee: shippingSnapshot,
      isConfirmedStoreOrder: true,
    });
    setBag([]);
  };

  const handleWhatsAppOrder = () => {
    if (bag.length === 0) return;
    setCopiedMessage(false);
    const orderNumber = `LF-${Math.floor(4100 + Math.random() * 800)}`;
    const snapshotItems = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return null;
        return {
          pieceId: piece.id,
          pieceName: piece.name,
          arabicPieceName: piece.arabicName,
          colorId: item.colorId,
          size: item.size,
          qty: item.qty,
          unitPrice: piece.price,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    setOrderReceipt({
      orderNumber,
      itemCount: bagSummary.totalQty,
      totalPaid: bagSummary.finalTotal,
      savedAmount: bagSummary.discountAmount,
      whatsappHref,
      messageText: whatsappOrderMessage,
      savedToFirebase: false,
    });

    if (firebaseUser?.uid && firebaseUser.emailVerified && snapshotItems.length > 0 && selectedGovernorateId) {
      saveOrderToFirestore({
        orderNumber,
        governorateId: selectedGovernorateId,
        governorateName: getGovernorateLabel(selectedGovernorateId, lang),
        itemCount: bagSummary.totalQty,
        subtotal: bagSummary.subtotal,
        discountAmount: bagSummary.discountAmount,
        shippingCost: bagSummary.shippingCost,
        finalTotal: bagSummary.finalTotal,
        whatsappSummary: whatsappOrderMessage,
        items: snapshotItems,
      })
        .then((savedId) => {
          if (!savedId) return;
          setOrderReceipt((prev) =>
            prev && prev.orderNumber === orderNumber
              ? { ...prev, savedToFirebase: true }
              : prev
          );
        })
        .catch(() => {});
    }

    setBag([]);
  };

  const copyReceiptMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessage(true);
    } catch {
      setCopiedMessage(false);
    }
  };

  const quickViewPiece = useMemo(
    () => allPiecesForLookup.find((p) => p.id === quickViewPieceId) ?? null,
    [allPiecesForLookup, quickViewPieceId]
  );

  const pendingPartnersCount = useMemo(
    () =>
      localCommunityUsers.filter((u) => u.verificationStatus === 'pending')
        .length,
    [localCommunityUsers]
  );

  const unreadBellCount = useMemo(() => {
    const unreadNotifs = adminNotifications.filter((n) => !n.read).length;
    if (adminNotifications.length > 0) return unreadNotifs;
    return isBootstrapFirebaseAdmin || adminMode ? pendingPartnersCount : 0;
  }, [adminNotifications, isBootstrapFirebaseAdmin, adminMode, pendingPartnersCount]);

  const bentoPlatformStats = useMemo(() => {
    const verifiedPins = communityPins.filter((p) => p.isVerified);
    const verifiedWorkshopsCount = verifiedPins.filter(
      (p) => p.role === 'workshop_manager'
    ).length;
    const verifiedMerchantsCount = verifiedPins.filter(
      (p) => p.role === 'fabric_merchant'
    ).length;
    const sortedChallenges = [...challengeSubmissions].sort(
      (a, b) => b.votesCount - a.votesCount
    );
    const topChallenge = sortedChallenges[0] ?? null;
    const totalChallengeVotes = challengeSubmissions.reduce(
      (sum, item) => sum + item.votesCount,
      0
    );
    const sortedWorkshops = [...workshopRatings].sort(
      (a, b) => b.speedScore - a.speedScore
    );
    const fastestWorkshop = sortedWorkshops[0] ?? null;
    return {
      verifiedPartnersTotal: verifiedPins.length,
      verifiedWorkshopsCount,
      verifiedMerchantsCount,
      totalChallengeVotes,
      topChallengeTitle: topChallenge
        ? isAr
          ? topChallenge.titleAr
          : topChallenge.titleEn
        : isAr
          ? 'تحدي الكبسولة'
          : 'Capsule Challenge',
      topChallengeVotes: topChallenge?.votesCount ?? 0,
      fastestWorkshopName: fastestWorkshop
        ? isAr
          ? fastestWorkshop.workshopNameAr
          : fastestWorkshop.workshopNameEn
        : isAr
          ? 'مشغل اللاذقية'
          : 'Latakia Atelier',
      fastestWorkshopDays: fastestWorkshop?.avgCompletionDays ?? 3.5,
      totalCatalogCount: allPiecesForLookup.length,
    };
  }, [allPiecesForLookup.length, challengeSubmissions, communityPins, isAr, workshopRatings]);

  const capsuleBundlePieces = useMemo(() => {
    if (capsulePieceIds === null) return catalogPieces;
    const byId = new Map(catalogPieces.map((p) => [p.id, p]));
    return capsulePieceIds
      .map((id) => byId.get(id))
      .filter((p): p is CapsulePiece => Boolean(p));
  }, [capsulePieceIds, catalogPieces]);

  const fullCapsuleBaseTotal = capsuleBundlePieces.reduce(
    (sum, p) => sum + p.price,
    0
  );
  const fullCapsuleDiscountedTotal = Math.round(fullCapsuleBaseTotal * 0.8);
  const bundleProgressPct = Math.min(100, (bagSummary.totalQty / 4) * 100);

  const buildPieceWhatsappHref = (
    piece: CapsulePiece,
    sel: PieceSelection
  ): string | null => {
    if (!storePhoneInfo.hasPhone) return null;
    const color = COLOR_MAP[sel.colorId] ?? COLOR_MAP[piece.defaultColor];
    const message = isAr
      ? [
          'مرحباً بوتيك لافندر فيلدز (Lavender Fields)، أود طلب الموديل التالي:',
          `• كود الموديل (SKU): ${piece.code}`,
          `• اسم الموديل: ${piece.arabicName}`,
          `• اللون المختار: ${color?.arabicName ?? color?.name ?? ''}`,
          `• المقاس المختار: ${sel.size}`,
          `• السعر: ${formatMoney(piece.price)}`,
        ].join('\n')
      : [
          'Hello Lavender Fields Boutique, I would like to order:',
          `• SKU: ${piece.code}`,
          `• Model: ${piece.name}`,
          `• Selected Color: ${color?.name ?? ''}`,
          `• Selected Size: ${sel.size}`,
          `• Price: ${formatMoney(piece.price)}`,
        ].join('\n');
    return `https://wa.me/${storePhoneInfo.e164}?text=${encodeURIComponent(message)}`;
  };

  const directWhatsappInquiryHref = useMemo(() => {
    if (!storePhoneInfo.hasPhone) return '';
    const text = isAr
      ? 'مرحباً بوتيك لافندر فيلدز (Lavender Fields)، أرغب بالاستفسار عن التشكيلة الشتوية.'
      : 'Hello Lavender Fields Boutique, I would like to inquire about the Winter Collection.';
    return `https://wa.me/${storePhoneInfo.e164}?text=${encodeURIComponent(text)}`;
  }, [isAr, storePhoneInfo]);

  const pieceWord = (count: number) =>
    isAr
      ? count === 1
        ? 'قطعة'
        : count >= 2 && count <= 10
          ? 'قطع'
          : 'قطعة'
      : count === 1
        ? 'piece'
        : 'pieces';

  return (
    <>
      {/* TOP ANNOUNCEMENT BAR: Bundle Discounts & Free Shipping */}
      <div className="top-announcement-bar">
        <div className="container top-announcement-inner">
          <div className="top-announcement-offers tabular-nums">
            <span>{isAr ? '2 قطع: خصم 10%' : '2 Pieces: 10% Off'}</span>
            <span className="announcement-sep" aria-hidden="true">·</span>
            <span>{isAr ? '3 قطع: خصم 15%' : '3 Pieces: 15% Off'}</span>
            <span className="announcement-sep" aria-hidden="true">·</span>
            <span>{isAr ? '4+ قطع: خصم 20%' : '4+ Pieces: 20% Off'}</span>
            <span className="announcement-sep" aria-hidden="true">·</span>
            <span className="announcement-shipping">
              {isAr ? 'شحن مجاني للطلبات فوق $150' : 'Complimentary shipping $150+'}
            </span>
          </div>
          {bagSummary.totalQty > 0 && (
            <button
              type="button"
              className="announcement-bag-link tabular-nums"
              onClick={() => setDrawerOpen(true)}
            >
              {isAr
                ? `سلة المشتريات: ${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)}${
                    bagSummary.discountRate > 0
                      ? ` (خصم ${Math.round(bagSummary.discountRate * 100)}%)`
                      : ''
                  }`
                : `Shopping Cart: ${bagSummary.totalQty}${
                    bagSummary.discountRate > 0
                      ? ` (${Math.round(bagSummary.discountRate * 100)}% off)`
                      : ''
                  }`}
            </button>
          )}
        </div>
      </div>

      {/* MINIMALIST LUXURY STICKY HEADER (64px) */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup">
            <span className="lf-monogram" aria-hidden="true">
              LF
            </span>
            <span className="brand-wordmark">
              {isAr ? 'لافندر فيلدز' : 'LAVENDER FIELDS'}
            </span>
          </a>

          <nav
            className="header-nav"
            aria-label={isAr ? 'القائمة الرئيسية' : 'Primary navigation'}
          >
            <a href="#collection" className="nav-link">
              {isAr ? 'التشكيلة الشتوية' : 'Winter Collection'}
            </a>
            <a href="#lookbook" className="nav-link">
              {isAr ? 'إطلالات مختارة' : 'Lookbook'}
            </a>
            {adminMode && (
              <>
                <a href="#designers-atelier" className="nav-link">
                  {isAr ? 'المصممين' : 'Designers'}
                </a>
                <a href="#community-map" className="nav-link">
                  {isAr ? 'خريطة التوريد' : 'Supply Map'}
                </a>
              </>
            )}
            <a href="#contact" className="nav-link">
              {isAr ? 'تواصل معنا' : 'Contact Us'}
            </a>
            <button
              type="button"
              className="nav-link nav-text-btn"
              onClick={() => {
                setBellMenuOpen(false);
                setCommunityPortalOpen(false);
                setClientCareModalOpen(true);
              }}
            >
              {isAr ? 'خدمة العملاء' : 'Client Care'}
            </button>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`header-line-btn${searchOpen ? ' is-active' : ''}`}
              aria-expanded={searchOpen}
              aria-label={isAr ? 'البحث في التشكيلة' : 'Search collection'}
              title={isAr ? 'بحث' : 'Search'}
              onClick={() => {
                setSearchOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    window.setTimeout(() => searchInputRef.current?.focus(), 60);
                  }
                  return next;
                });
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="6.5"
                  stroke="currentColor"
                  strokeWidth="1.45"
                />
                <path
                  d="m16 16 4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <button
              type="button"
              className="lang-toggle-btn"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
              aria-label={
                isAr
                  ? 'تبديل اللغة إلى الإنجليزية'
                  : 'Switch language to Arabic'
              }
            >
              <span className={`lang-toggle-option${isAr ? ' is-active' : ''}`}>
                عربي
              </span>
              <span className="lang-toggle-sep" aria-hidden="true">
                /
              </span>
              <span className={`lang-toggle-option${!isAr ? ' is-active' : ''}`}>
                EN
              </span>
            </button>

            <button
              type="button"
              className="header-line-btn"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={
                isDark
                  ? isAr
                    ? 'التبديل إلى الوضع النهاري'
                    : 'Switch to Day Mode'
                  : isAr
                    ? 'التبديل إلى الوضع الليلي'
                    : 'Switch to Dark Mode'
              }
              title={
                isDark
                  ? isAr
                    ? 'الوضع النهاري'
                    : 'Day Mode'
                  : isAr
                    ? 'الوضع الليلي'
                    : 'Dark Mode'
              }
            >
              {isDark ? (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="4"
                    stroke="currentColor"
                    strokeWidth="1.45"
                  />
                  <path
                    d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>

            {adminMode && (
              <div className="header-bell-wrap" ref={bellDropdownRef}>
                <button
                  type="button"
                  className={`header-line-btn header-bell-btn${bellMenuOpen ? ' is-open' : ''}${
                    unreadBellCount > 0 ? ' has-alerts' : ''
                  }`}
                  aria-expanded={bellMenuOpen}
                  aria-haspopup="menu"
                  aria-label={
                    isAr
                      ? `جرس الإشعارات الفورية، ${unreadBellCount} تنبيهات غير مقروءة`
                      : `Live Notifications, ${unreadBellCount} unread alerts`
                  }
                  title={isAr ? 'إشعارات الشركاء والماسنجر' : 'Notifications'}
                  onClick={() => setBellMenuOpen((prev) => !prev)}
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M15 17H5.5a1.5 1.5 0 0 1-1.2-2.4l1.2-1.6V10a6.5 6.5 0 1 1 13 0v3l1.2 1.6A1.5 1.5 0 0 1 18.5 17H15Z"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9.5 17a2.5 2.5 0 0 0 5 0"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinecap="round"
                    />
                  </svg>
                  {unreadBellCount > 0 && (
                    <span className="header-bell-badge tabular-nums">
                      {unreadBellCount > 99 ? '99+' : unreadBellCount}
                    </span>
                  )}
                </button>

                {bellMenuOpen && (
                  <div
                    className="header-bell-popover"
                    role="menu"
                    dir={isAr ? 'rtl' : 'ltr'}
                  >
                    <div className="header-bell-head">
                      <div>
                        <strong>
                          {isAr ? 'إشعارات لافندر الفورية 🔔' : 'Live Notifications 🔔'}
                        </strong>
                        <span>
                          {isAr
                            ? 'مزامنة لحظية من Firebase Firestore'
                            : 'Real-time Firebase Firestore feed'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`header-bell-sound-pill${adminSoundEnabled ? ' is-on' : ''}`}
                        onClick={handleToggleAdminSound}
                        aria-pressed={adminSoundEnabled}
                      >
                        {adminSoundEnabled
                          ? isAr
                            ? '🔊 الصوت'
                            : '🔊 Sound'
                          : isAr
                            ? '🔇 مكتوم'
                            : '🔇 Muted'}
                      </button>
                    </div>

                    {isBootstrapFirebaseAdmin || isAdminUser || adminMode ? (
                      <>
                        {adminNotifications.some((n) => !n.read) && (
                          <div className="header-bell-toolbar">
                            <button
                              type="button"
                              className="header-bell-markall"
                              onClick={() => {
                                void handleMarkAllNotificationsRead();
                              }}
                            >
                              {isAr ? 'تحديد الكل كمقروء ✓' : 'Mark all as read ✓'}
                            </button>
                          </div>
                        )}

                        <div className="header-bell-list">
                          {adminNotifications.length > 0 ? (
                            adminNotifications.slice(0, 12).map((notif) => (
                              <button
                                key={notif.id}
                                type="button"
                                role="menuitem"
                                className={`header-bell-item${notif.read ? ' is-read' : ' is-unread'}`}
                                onClick={() => {
                                  if (!notif.read) {
                                    void handleMarkNotificationRead(notif.id);
                                  }
                                  setBellMenuOpen(false);
                                  if (notif.type === 'new_order') {
                                    setAdminModalTab('orders');
                                    setSheetsModalOpen(true);
                                    return;
                                  }
                                  setCommunityPortalTab('workspace');
                                  if (notif.type === 'client_care') {
                                    setCommunityFocusClientCare((n) => n + 1);
                                  } else if (notif.type === 'new_message') {
                                    setCommunityFocusMessenger((n) => n + 1);
                                  }
                                  setCommunityPortalOpen(true);
                                }}
                              >
                                <div className="header-bell-item-top">
                                  <span className="header-bell-item-tag">
                                    {notif.type === 'new_order'
                                      ? isAr
                                        ? 'طلب شراء جديد'
                                        : 'New Order'
                                      : notif.type === 'new_partner'
                                        ? isAr
                                          ? 'طلب شريك'
                                          : 'Partner'
                                        : notif.type === 'client_care'
                                          ? isAr
                                            ? 'خدمة العملاء'
                                            : 'Client Care'
                                          : notif.type === 'new_message'
                                            ? isAr
                                              ? 'رسالة جديدة'
                                              : 'Message'
                                            : isAr
                                              ? 'إشعار'
                                              : 'Alert'}
                                  </span>
                                  <span className="header-bell-item-time tabular-nums">
                                    {new Date(notif.createdAtMs || Date.now()).toLocaleTimeString(
                                      isAr ? 'ar-SY' : 'en-US',
                                      { hour: '2-digit', minute: '2-digit' }
                                    )}
                                  </span>
                                </div>
                                <strong>{notif.title}</strong>
                                <p>{notif.body}</p>
                              </button>
                            ))
                          ) : pendingPartnersCount > 0 ? (
                            localCommunityUsers
                              .filter((u) => u.verificationStatus === 'pending')
                              .slice(0, 8)
                              .map((partner) => (
                                <button
                                  key={partner.memberId || partner.uid}
                                  type="button"
                                  role="menuitem"
                                  className="header-bell-item is-unread"
                                  onClick={() => {
                                    setBellMenuOpen(false);
                                    setCommunityPortalTab('workspace');
                                    setCommunityPortalOpen(true);
                                  }}
                                >
                                  <div className="header-bell-item-top">
                                    <span className="header-bell-item-tag">
                                      {isAr ? 'قيد الانتظار' : 'Pending'}
                                    </span>
                                    <span className="header-bell-item-time">
                                      {isAr
                                        ? (ROLE_METADATA[partner.role] ?? ROLE_METADATA.artisan).shortAr
                                        : (ROLE_METADATA[partner.role] ?? ROLE_METADATA.artisan).shortEn}
                                    </span>
                                  </div>
                                  <strong>{partner.facilityName || partner.fullName}</strong>
                                  <p>
                                    {getGovernorateLabel(partner.governorate, lang)} ·{' '}
                                    {partner.specialty}
                                  </p>
                                </button>
                              ))
                          ) : (
                            <div className="header-bell-empty">
                              {isAr
                                ? 'لا توجد إشعارات جديدة — الجرس يستمع مباشرة لتنبيهات الشركاء والماسنجر ✓'
                                : 'No new alerts — live Firestore listener active ✓'}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="header-bell-empty">
                        {isAr
                          ? 'إشعارات الطلبات الفورية وجرس الماسنجر تتحدث مباشرة لحساب الإدارة العليا (Super Admin) أو عند الانضمام كشريك.'
                          : 'Live partner & messenger bell alerts sync directly for Super Admin and registered partners.'}
                      </div>
                    )}

                    <div className="header-bell-foot">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          setBellMenuOpen(false);
                          setCommunityPortalTab(
                            isBootstrapFirebaseAdmin || isAdminUser || adminMode
                              ? 'workspace'
                              : 'join'
                          );
                          setCommunityPortalOpen(true);
                        }}
                      >
                        {isBootstrapFirebaseAdmin || isAdminUser || adminMode
                          ? isAr
                            ? 'فتح لوحة التوثيق والماسنجر'
                            : 'Open RBAC & Messenger'
                          : isAr
                            ? 'بوابة الشركاء والماسنجر'
                            : 'Partner & Messenger Portal'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className={`header-line-btn header-admin-lock-btn${adminMode ? ' is-active' : ''}`}
              onClick={handleAdminGateClick}
              aria-pressed={adminMode}
              aria-label={
                adminMode
                  ? isAr
                    ? 'خروج من وضع الإدارة'
                    : 'Exit Admin Mode'
                  : isAr
                    ? 'باب دخول الإدارة'
                    : 'Admin Mode Login'
              }
              title={
                adminMode
                  ? isAr
                    ? 'وضع الإدارة مفعل — اضغطي للخروج'
                    : 'Admin Mode Active — Click to Exit'
                  : isAr
                    ? 'دخول الإدارة'
                    : 'Admin Access'
              }
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                {adminMode ? (
                  <path
                    d="M7 11V7a5 5 0 0 1 9.7-1.7M6 11h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm6 4v2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2Zm10-10V7a4 4 0 1 0-8 0v4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </svg>
            </button>

            <button
              type="button"
              className="bag-cta-btn"
              onClick={() => {
                setCheckoutError(null);
                setDrawerOpen(true);
              }}
              aria-label={
                isAr
                  ? `فتح سلة المشتريات، ${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)}`
                  : `Open shopping cart, ${bagSummary.totalQty} items`
              }
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 7h12l1.2 13H4.8L6 7Z"
                  stroke="currentColor"
                  strokeWidth="1.45"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 7V5.5a3 3 0 0 1 6 0V7"
                  stroke="currentColor"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bag-cta-text">
                {isAr ? 'سلة المشتريات 🛍️' : 'Shopping Cart 🛍️'}
              </span>
              <span
                className={`cart-count-badge tabular-nums${
                  bagSummary.totalQty > 0 ? ' has-items' : ''
                }`}
              >
                {bagSummary.totalQty}
              </span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={mobileNavOpen}
              aria-label={isAr ? 'فتح قائمة الأقسام' : 'Open boutique directory'}
              title={isAr ? 'القائمة والأقسام' : 'Menu'}
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d={mobileNavOpen ? 'M18 6L6 18M6 6l12 12' : 'M4 8h16M4 16h16'}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="header-search-bar">
            <div className="container header-search-inner">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="6.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="m16 16 4.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                className="header-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    document
                      .getElementById('collection')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                placeholder={
                  isAr
                    ? 'ابحثي عن معطف، طقم، فستان، جينز أو كود (مثال: LF-WL-CRP-GR-01-M)...'
                    : 'Search coats, sets, dresses, denim or SKU (e.g. LF-WL-CRP-GR-01-M)...'
                }
                aria-label={isAr ? 'البحث في المنتجات' : 'Search products'}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="header-search-clear"
                  onClick={() => setSearchQuery('')}
                >
                  {isAr ? 'مسح' : 'Clear'}
                </button>
              )}
              <button
                type="button"
                className="header-search-go"
                onClick={() => {
                  document
                    .getElementById('collection')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                {isAr
                  ? `عرض النتائج (${visiblePieces.length})`
                  : `View (${visiblePieces.length})`}
              </button>
              <button
                type="button"
                className="header-line-btn"
                aria-label={isAr ? 'إغلاق البحث' : 'Close search'}
                onClick={() => setSearchOpen(false)}
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {mobileNavOpen && (
          <nav
            className="mobile-nav-drawer"
            aria-label={isAr ? 'التنقل السريع' : 'Mobile navigation'}
          >
            <a
              href="#hero"
              className="nav-link"
              onClick={() => setMobileNavOpen(false)}
            >
              {isAr ? 'الرئيسية' : 'Home'}
            </a>
            <a
              href="#collection"
              className="nav-link"
              onClick={() => setMobileNavOpen(false)}
            >
              {isAr ? 'التشكيلة الشتوية' : 'Winter Collection'}
            </a>

            <div className="mobile-nav-denim-group">
              <button
                type="button"
                className="mobile-denim-toggle"
                aria-expanded={mobileSeasonsOpen}
                onClick={() => setMobileSeasonsOpen((prev) => !prev)}
              >
                <span>
                  {isAr
                    ? 'المواسم والمناسبات (Seasons & Occasions)'
                    : 'Seasons & Occasions (المواسم والمناسبات)'}
                </span>
                <span>{mobileSeasonsOpen ? '−' : '+'}</span>
              </button>

              {mobileSeasonsOpen && (
                <div className="mobile-nav-submenu">
                  <span className="mobile-subhead-btn">
                    {isAr ? 'المواسم الأربعة' : 'Four Seasons'}
                  </span>
                  <div className="mobile-cuts-wrap">
                    {SEASON_OPTIONS.map((seasonItem) => (
                      <button
                        key={seasonItem.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToSeason(seasonItem.id)}
                      >
                        {isAr
                          ? seasonItem.ar
                          : seasonItem.isActiveNow
                            ? `${seasonItem.en} · Active`
                            : seasonItem.en}
                      </button>
                    ))}
                  </div>
                  <span className="mobile-subhead-btn">
                    {isAr ? 'المناسبات الخاصة' : 'Special Occasions'}
                  </span>
                  <div className="mobile-cuts-wrap">
                    {OCCASION_OPTIONS.map((occ) => (
                      <button
                        key={occ.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToOccasion(occ.id)}
                      >
                        {isAr ? occ.arShort : occ.enShort}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mobile-nav-denim-group">
              <button
                type="button"
                className="mobile-denim-toggle"
                aria-expanded={mobileDenimOpen}
                onClick={() => setMobileDenimOpen((prev) => !prev)}
              >
                <span>{isAr ? 'الجينز (Denim)' : 'Denim (الجينز)'}</span>
                <span>{mobileDenimOpen ? '−' : '+'}</span>
              </button>

              {mobileDenimOpen && (
                <div className="mobile-nav-submenu">
                  <button
                    type="button"
                    className="mobile-subhead-btn"
                    onClick={() => navigateToDenim('jeans', 'all')}
                  >
                    {DENIM_SUBCATEGORY_LABELS.jeans[lang]}
                  </button>
                  <div className="mobile-cuts-wrap">
                    {DENIM_CUTS.map((cut) => (
                      <button
                        key={cut.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToDenim('jeans', cut.id)}
                      >
                        {isAr ? cut.ar : cut.en}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="mobile-subhead-btn"
                    onClick={() => navigateToDenim('denim-skirts', 'all')}
                  >
                    {DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang]}
                  </button>
                </div>
              )}
            </div>

            <div className="mobile-nav-denim-group">
              <button
                type="button"
                className="mobile-denim-toggle"
                aria-expanded={mobileFabricsOpen}
                onClick={() => setMobileFabricsOpen((prev) => !prev)}
              >
                <span>{isAr ? 'الأقمشة (Fabrics)' : 'Fabrics (الأقمشة)'}</span>
                <span>{mobileFabricsOpen ? '−' : '+'}</span>
              </button>

              {mobileFabricsOpen && (
                <div className="mobile-nav-submenu">
                  <button
                    type="button"
                    className="mobile-subhead-btn"
                    onClick={() => navigateToFabric('all')}
                  >
                    {isAr
                      ? 'بناطيل حسب نوع القماش (الكل)'
                      : 'Trousers by Fabric (All)'}
                  </button>
                  <div className="mobile-cuts-wrap">
                    {FABRIC_TROUSER_TYPES.map((fab) => (
                      <button
                        key={fab.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToFabric(fab.id)}
                      >
                        {isAr ? fab.ar : fab.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mobile-nav-denim-group">
              <button
                type="button"
                className="mobile-denim-toggle"
                aria-expanded={mobileTopsOpen}
                onClick={() => setMobileTopsOpen((prev) => !prev)}
              >
                <span>
                  {isAr
                    ? 'البلوز والكنزات (Tops & Blouses)'
                    : 'Tops & Blouses (البلوز والكنزات)'}
                </span>
                <span>{mobileTopsOpen ? '−' : '+'}</span>
              </button>

              {mobileTopsOpen && (
                <div className="mobile-nav-submenu">
                  <button
                    type="button"
                    className="mobile-subhead-btn"
                    onClick={() => navigateToTop('all')}
                  >
                    {isAr
                      ? 'جميع البلوز والكنزات (الكل)'
                      : 'All Tops & Blouses'}
                  </button>
                  <div className="mobile-cuts-wrap">
                    {TOPS_SUBCATEGORIES.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToTop(sub.id)}
                      >
                        {isAr ? sub.ar : sub.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mobile-nav-denim-group">
              <button
                type="button"
                className="mobile-denim-toggle"
                aria-expanded={mobileCoatsOpen}
                onClick={() => setMobileCoatsOpen((prev) => !prev)}
              >
                <span>
                  {isAr
                    ? 'المعاطف والجاكيتات (Coats & Jackets)'
                    : 'Coats & Jackets (المعاطف والجاكيتات)'}
                </span>
                <span>{mobileCoatsOpen ? '−' : '+'}</span>
              </button>

              {mobileCoatsOpen && (
                <div className="mobile-nav-submenu">
                  <button
                    type="button"
                    className="mobile-subhead-btn"
                    onClick={() => navigateToCoat('all')}
                  >
                    {isAr
                      ? 'جميع المعاطف والجاكيتات (الكل)'
                      : 'All Coats & Jackets'}
                  </button>
                  <div className="mobile-cuts-wrap">
                    {COAT_SUBCATEGORIES.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className="nav-cut-btn"
                        onClick={() => navigateToCoat(sub.id)}
                      >
                        {isAr ? sub.ar : sub.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {adminMode && (
              <>
                <a
                  href="#designers-atelier"
                  className="nav-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  {isAr ? 'المصممين والتصاميم' : 'Designers & Atelier'}
                </a>
                <a
                  href="#capsule-challenge"
                  className="nav-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  {isAr ? 'تحدي الكبسولة والتصويت' : 'Monthly Capsule Challenge'}
                </a>
                <a
                  href="#community-map"
                  className="nav-link"
                  onClick={() => setMobileNavOpen(false)}
                >
                  {isAr ? 'خريطة المجتمع وسلسلة التوريد' : 'Community & Supply Map'}
                </a>
                <button
                  type="button"
                  className="nav-link"
                  style={{ textAlign: isAr ? 'right' : 'left', background: 'none', border: 0 }}
                  onClick={() => {
                    setMobileNavOpen(false);
                    setCommunityPortalTab('join');
                    setCommunityPortalOpen(true);
                  }}
                >
                  {isAr ? 'بوابة الشركاء والمصانع' : 'Partner & Supply Portal'}
                </button>
              </>
            )}
            <button
              type="button"
              className="nav-link"
              style={{ textAlign: isAr ? 'right' : 'left', background: 'none', border: 0 }}
              onClick={() => {
                setMobileNavOpen(false);
                setCommunityPortalOpen(false);
                setClientCareModalOpen(true);
              }}
            >
              {isAr ? 'خدمة عملاء لافندر فيلدز' : 'Lavender Fields Client Care'}
            </button>
            <a
              href="#boutique-story"
              className="nav-link"
              onClick={() => setMobileNavOpen(false)}
            >
              {isAr ? 'قصة البوتيك' : 'Boutique Story'}
            </a>
            <a
              href="#contact"
              className="nav-link"
              onClick={() => setMobileNavOpen(false)}
            >
              {isAr ? 'تواصل معنا' : 'Contact Us'}
            </a>
          </nav>
        )}
      </header>

      <main>
        {/* 1) SHOP THE LOOK HERO SECTION (65/35 EDITORIAL HIERARCHY) */}
        <section id="hero" className="hero-banner">
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-editorial-shell">
            {(() => {
              const activeHeroLook =
                CURATED_LOOKS.find((l) => l.id === featuredLookId) ??
                CURATED_LOOKS[CURATED_LOOKS.length - 1];
              const selectedHeroSize = lookSizes[activeHeroLook.id] ?? 'M';
              const heroLookPieces = activeHeroLook.items
                .map((item) => {
                  const rawPiece =
                    catalogPieces.find((p) => p.id === item.pieceId) ??
                    CAPSULE_PIECES.find((p) => p.id === item.pieceId);
                  if (!rawPiece) return null;
                  const piece = resolveEffectivePiece(rawPiece);
                  return {
                    piece,
                    color:
                      COLOR_MAP[item.colorId] ??
                      COLOR_MAP[piece.defaultColor] ??
                      COLOR_MAP['pastel-lavender'],
                  };
                })
                .filter(
                  (
                    x
                  ): x is {
                    piece: (typeof CAPSULE_PIECES)[number];
                    color: (typeof COLOR_MAP)[ColorId];
                  } => x !== null
                );

              const heroBaseTotal = heroLookPieces.reduce(
                (sum, entry) => sum + entry.piece.price,
                0
              );
              const heroDiscountRate = getBundleDiscountRate(heroLookPieces.length);
              const heroFinalTotal =
                Math.round(heroBaseTotal * (1 - heroDiscountRate) * 100) / 100;
              const heroDiscountPct = Math.round(heroDiscountRate * 100);

              return (
                <div className="shop-look-hero-grid">
                  {/* 65% Width Unobstructed Frameless Editorial Model Canvas */}
                  <div className="shop-look-media-col">
                    <div className="shop-look-media">
                      {!brokenImages[activeHeroLook.id] ? (
                        <img
                          src={
                            customPhotos[activeHeroLook.id] ?? activeHeroLook.image
                          }
                          alt={
                            isAr
                              ? activeHeroLook.arabicImageAlt
                              : activeHeroLook.imageAlt
                          }
                          className="shop-look-media-img"
                          style={{
                            objectPosition: customPhotos[activeHeroLook.id]
                              ? 'center'
                              : (activeHeroLook.imagePosition ?? 'center 20%'),
                          }}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [activeHeroLook.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant="solace"
                          colorId={activeHeroLook.items[0].colorId}
                          code={
                            isAr
                              ? activeHeroLook.arabicNumber
                              : activeHeroLook.number
                          }
                          title={
                            isAr
                              ? activeHeroLook.arabicTitle
                              : activeHeroLook.title
                          }
                          weightLabel={`${heroLookPieces.length} ${pieceWord(heroLookPieces.length)}`}
                          lang={lang}
                        />
                      )}
                    </div>

                    <div
                      className="shop-look-switcher"
                      role="tablist"
                      aria-label={
                        isAr ? 'استعراض الإطلالات المختارة' : 'Switch curated looks'
                      }
                    >
                      {CURATED_LOOKS.map((lk, idx) => (
                        <button
                          key={lk.id}
                          type="button"
                          role="tab"
                          aria-selected={lk.id === activeHeroLook.id}
                          className={`shop-look-switch-btn${
                            lk.id === activeHeroLook.id ? ' is-active' : ''
                          }`}
                          onClick={() => setFeaturedLookId(lk.id)}
                        >
                          <span className="tabular-nums">
                            0{idx + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 35% Width Generously Padded Product Details Column */}
                  <div className="shop-look-details">
                    <div className="shop-look-brand-line">
                      <span className="hero-serif-logo">
                        {isAr ? 'لافندر فيلدز' : 'LAVENDER FIELDS'}
                      </span>
                      <span className="shop-look-edition">
                        {isAr ? 'تسوّقي هذه الإطلالة' : 'SHOP THE LOOK'}
                      </span>
                    </div>

                    {/* 1) Subtle Discount Badge */}
                    <span className="shop-look-discount-badge tabular-nums">
                      {isAr
                        ? `${heroLookPieces.length} ${pieceWord(heroLookPieces.length)}: خصم الباقة ${heroDiscountPct}%`
                        : `${heroLookPieces.length} pieces: ${heroDiscountPct}% bundle discount`}
                    </span>

                    {/* 2) Bold Editorial Title */}
                    <h1 className="shop-look-title">
                      {isAr ? activeHeroLook.arabicTitle : activeHeroLook.title}
                    </h1>

                    {/* 3) Prominent Price Directly Below Title */}
                    <div className="shop-look-price-row tabular-nums">
                      <span className="shop-look-price-final">
                        {formatMoney(heroFinalTotal)}
                      </span>
                      <span className="shop-look-price-strike">
                        {formatMoney(heroBaseTotal)}
                      </span>
                    </div>

                    {/* 4) Description + Included Items + Minimal Sharp Size Selectors */}
                    <p className="shop-look-desc">
                      {isAr
                        ? activeHeroLook.arabicSubtitle
                        : activeHeroLook.subtitle}
                    </p>

                    <div className="shop-look-items-list">
                      {heroLookPieces.map(({ piece, color }) => (
                        <div
                          key={`hero-${activeHeroLook.id}-${piece.id}`}
                          className="shop-look-item-row"
                        >
                          <div className="shop-look-item-info">
                            <span
                              className="look-piece-swatch"
                              style={{ backgroundColor: color.hex }}
                              aria-hidden="true"
                            />
                            <span className="shop-look-item-name">
                              {isAr ? piece.arabicName : piece.name}
                            </span>
                            <span className="shop-look-item-color">
                              · {isAr ? color.arabicName : color.name}
                            </span>
                          </div>
                          <span className="shop-look-item-price tabular-nums">
                            {formatMoney(piece.price)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="shop-look-size-section">
                      <span className="shop-look-size-label">
                        {isAr ? 'اختاري المقاس' : 'Select Size'}
                      </span>
                      <div
                        className="shop-look-size-grid"
                        role="radiogroup"
                        aria-label={
                          isAr
                            ? `اختاري المقاس لإطلالة ${activeHeroLook.arabicTitle}`
                            : `Select size for ${activeHeroLook.title}`
                        }
                      >
                        {SIZES.map((sz) => {
                          const isSelected = selectedHeroSize === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              className={`shop-look-size-btn${
                                isSelected ? ' is-active' : ''
                              }`}
                              onClick={() =>
                                setLookSizes((prev) => ({
                                  ...prev,
                                  [activeHeroLook.id]: sz,
                                }))
                              }
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 5) Full-Width Solid Charcoal Black CTA */}
                    <button
                      type="button"
                      className="btn btn-primary btn-full shop-look-cta"
                      onClick={() => handleShopLook(activeHeroLook)}
                    >
                      {isAr ? 'تسوّقي هذه الإطلالة' : 'Shop This Look'}
                    </button>

                    <div className="shop-look-secondary-links">
                      <a href="#collection" className="shop-look-text-link">
                        {isAr
                          ? 'تصفّحي التشكيلة الشتوية ←'
                          : 'Browse Winter Collection →'}
                      </a>
                      {storePhoneInfo.hasPhone ? (
                        <a
                          href={`tel:${storePhoneInfo.tel}`}
                          className="shop-look-text-link tabular-nums"
                          dir="ltr"
                        >
                          {storePhoneInfo.display}
                        </a>
                      ) : (
                        <a href="#contact" className="shop-look-text-link">
                          {isAr ? 'تواصلي معنا' : 'Contact Us'}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Understated Editorial House Strip */}
            <div className="hero-atelier-strip">
              <button
                type="button"
                className="hero-atelier-strip-item"
                onClick={() =>
                  document
                    .getElementById('collection')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <span className="hero-atelier-strip-kicker">
                  {isAr ? 'التشكيلة الكاملة' : 'ATELIER ARCHIVE'}
                </span>
                <strong className="tabular-nums">
                  {bentoPlatformStats.totalCatalogCount}{' '}
                  {isAr ? 'موديل متاح' : 'Curated Pieces'}
                </strong>
              </button>

              {adminMode ? (
                <>
                  <button
                    type="button"
                    className="hero-atelier-strip-item"
                    onClick={() =>
                      document
                        .getElementById('community-map')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    <span className="hero-atelier-strip-kicker">
                      {isAr ? 'شبكة الإنتاج والتوريد' : 'SUPPLY NETWORK'}
                    </span>
                    <strong className="tabular-nums">
                      {bentoPlatformStats.verifiedPartnersTotal}{' '}
                      {isAr ? 'شريك ومشغل موثّق' : 'Verified Partners'}
                    </strong>
                  </button>

                  <button
                    type="button"
                    className="hero-atelier-strip-item"
                    onClick={() =>
                      document
                        .getElementById('capsule-challenge')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    <span className="hero-atelier-strip-kicker">
                      {isAr ? 'تحدي المصممين' : 'DESIGNER ARENA'}
                    </span>
                    <strong className="tabular-nums">
                      {bentoPlatformStats.totalChallengeVotes}{' '}
                      {isAr ? 'صوت نشط' : 'Public Votes'}
                    </strong>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="hero-atelier-strip-item"
                    onClick={() =>
                      document
                        .getElementById('lookbook')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    <span className="hero-atelier-strip-kicker">
                      {isAr ? 'إطلالات مختارة' : 'WINTER LOOKBOOK'}
                    </span>
                    <strong>
                      {isAr ? 'أطقم منسّقة للشتاء' : 'Styled Ensembles'}
                    </strong>
                  </button>

                  <button
                    type="button"
                    className="hero-atelier-strip-item"
                    onClick={() =>
                      document
                        .getElementById('contact')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    <span className="hero-atelier-strip-kicker">
                      {isAr ? 'خدمة العميلات' : 'BOUTIQUE CONCIERGE'}
                    </span>
                    <strong>
                      {isAr ? 'استشارة وتواصل مباشر' : 'Personal Styling'}
                    </strong>
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 1A) BRAND MANIFESTO: OUR PHILOSOPHY ("فلسفة لافندر") */}
        <section
          id="our-philosophy"
          className="philosophy-section"
          aria-labelledby="our-philosophy-heading"
        >
          <div className="container">
            <div className="philosophy-card">
              <p className="editorial-kicker" style={{ marginBottom: 0 }}>
                {isAr ? BRAND_PHILOSOPHY.kickerAr : BRAND_PHILOSOPHY.kickerEn}
              </p>
              <h2 id="our-philosophy-heading" className="section-title">
                {isAr ? BRAND_PHILOSOPHY.titleAr : BRAND_PHILOSOPHY.titleEn}
              </h2>
              <p className="philosophy-manifesto-text">
                {isAr ? BRAND_PHILOSOPHY.bodyAr : BRAND_PHILOSOPHY.bodyEn}
              </p>
              <p className="philosophy-signature">
                {isAr ? BRAND_TAGLINE.ar : BRAND_TAGLINE.en}
              </p>

              <div className="philosophy-milestones">
                {BRAND_PHILOSOPHY.milestones.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="philosophy-milestone-btn"
                    onClick={() => navigateToStoryChapter(item.storyId)}
                  >
                    {isAr ? item.ar : item.en}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 1A-2) LAVENDER STORIES CINEMA SECTION ("لافندر.. يرافقكِ في كل حكاية") */}
        <LavenderStoriesSection
          lang={lang}
          focusedStoryId={focusedStoryId}
          onExploreOccasion={navigateToOccasion}
          onShareStory={handleShareStory}
        />

        {/* 1B) SEASONAL EDITORIAL BANNER: SHOP BY OCCASION */}
        <section
          id="shop-by-occasion"
          className="occasions-banner-section"
          aria-labelledby="occasions-banner-heading"
        >
          <div className="container">
            <div className="occasions-season-strip">
              <div className="occasions-season-copy">
                <span className="occasions-season-kicker">
                  {isAr
                    ? 'نشطة ومميزة حالياً · التشكيلة الموسمية المعتمدة'
                    : 'Active & Featured Season · Curated Atelier Capsule'}
                </span>
                <h2
                  id="occasions-banner-heading"
                  className="occasions-season-title"
                >
                  {isAr
                    ? 'تشكيلة الشتاء (Winter Collection) — تسوّقي حسب المناسبة'
                    : 'Winter Collection — Shop by Occasion'}
                </h2>
              </div>

              <div className="occasions-season-actions">
                <button
                  type="button"
                  className="occasions-season-btn"
                  onClick={() => navigateToSeason('winter')}
                >
                  {isAr
                    ? 'تصفّحي تشكيلة الشتاء النشطة'
                    : 'Browse Winter Collection'}
                </button>
                <button
                  type="button"
                  className="occasions-season-link"
                  onClick={() => navigateToOccasion('back-to-campus')}
                >
                  {isAr ? 'العودة للدراسة / الخريف' : 'Back to Campus Edit'}
                </button>
              </div>
            </div>

            <div className="occasions-grid">
              {OCCASION_OPTIONS.filter((item) => item.showInBanner).map((occ) => (
                <button
                  key={occ.id}
                  type="button"
                  className="occasion-card"
                  onClick={() => navigateToOccasion(occ.id)}
                >
                  <div className="occasion-card-visual">
                    {occ.image && (
                      <img
                        src={occ.image}
                        alt={isAr ? occ.arImageAlt ?? occ.arShort : occ.imageAlt ?? occ.enShort}
                        className="occasion-card-img"
                      />
                    )}
                  </div>

                  <div className="occasion-card-body">
                    <h3 className="occasion-card-overlay-title">
                      {isAr ? occ.arShort : occ.enShort}
                    </h3>
                    <p className="occasion-card-desc">
                      {isAr ? occ.arDesc : occ.enDesc}
                    </p>
                    <span className="occasion-card-cta">
                      <span>
                        {isAr ? 'تسوّقي هذه المناسبة' : 'Shop This Occasion'}
                      </span>
                      <span aria-hidden="true">{isAr ? '←' : '→'}</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2) CURATED OUTFIT LOOKBOOK SECTION: 2x2 Grid */}
        <section id="lookbook" className="lookbook-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'إصدار الخريف والشتاء · إطلالات منسّقة'
                    : 'Autumn / Winter Editorial · Styled Ensembles'}
                </p>
                <h2 className="section-title">
                  {isAr ? 'كتالوج الإطلالات المنسّقة' : 'Curated Outfit Lookbook'}
                </h2>
              </div>
              <p className="section-sub">
                {isAr
                  ? 'أربع إطلالات متكاملة بتوقيع أتيليه باريس. اختاري مقاسكِ واقتني الإطلالة كاملة بنقرة واحدة مع خصم الباقة التلقائي.'
                  : 'Four complete silhouettes styled by our Paris atelier. Select your size and acquire an entire ensemble in one click with automatic bundle savings.'}
              </p>
            </div>

            <div className="lookbook-grid">
              {CURATED_LOOKS.map((look) => {
                const selectedLookSize = lookSizes[look.id] ?? 'M';
                const lookPieces = look.items
                  .map((item) => {
                    const rawPiece =
                      catalogPieces.find((p) => p.id === item.pieceId) ??
                      CAPSULE_PIECES.find((p) => p.id === item.pieceId);
                    if (!rawPiece) return null;
                    const piece = resolveEffectivePiece(rawPiece);
                    return {
                      piece,
                      color:
                        COLOR_MAP[item.colorId] ??
                        COLOR_MAP[piece.defaultColor] ??
                        COLOR_MAP['pastel-lavender'],
                    };
                  })
                  .filter(
                    (
                      x
                    ): x is {
                      piece: (typeof CAPSULE_PIECES)[number];
                      color: (typeof COLOR_MAP)[ColorId];
                    } => x !== null
                  );

                const lookBaseTotal = lookPieces.reduce(
                  (sum, entry) => sum + entry.piece.price,
                  0
                );
                const lookDiscountRate = getBundleDiscountRate(
                  lookPieces.length
                );
                const lookFinalTotal =
                  Math.round(lookBaseTotal * (1 - lookDiscountRate) * 100) /
                  100;

                return (
                  <article key={look.id} className="look-card">
                    <div className="look-visual">
                      {!brokenImages[look.id] ? (
                        <img
                          src={customPhotos[look.id] ?? look.image}
                          alt={isAr ? look.arabicImageAlt : look.imageAlt}
                          className="look-img"
                          style={{
                            objectPosition: customPhotos[look.id]
                              ? 'center'
                              : (look.imagePosition ?? 'center'),
                          }}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [look.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant="belgravia"
                          colorId={look.items[0].colorId}
                          code={isAr ? look.arabicNumber : look.number}
                          title={isAr ? look.arabicTitle : look.title}
                          weightLabel={`${lookPieces.length} ${pieceWord(lookPieces.length)}`}
                          lang={lang}
                        />
                      )}

                      {adminMode && (
                        <label
                          className="upload-photo-trigger"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only-file"
                            aria-label={
                              isAr
                                ? `رفع صورة مخصصة لإطلالة ${look.arabicTitle}`
                                : `Upload custom photo for ${look.title}`
                            }
                            onChange={(e) => handleCustomPhotoUpload(look.id, e)}
                          />
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M12 16V4m0 0-4 4m4-4 4 4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>
                            {isAr ? 'رفع صورة مخصصة' : 'Upload Custom Photo'}
                          </span>
                        </label>
                      )}
                    </div>

                    <div className="look-body">
                      <div className="look-header">
                        <span className="look-number">
                          {isAr ? look.arabicNumber : look.number}
                        </span>
                        <span className="look-bundle-savings tabular-nums">
                          {isAr
                            ? `${lookPieces.length} ${pieceWord(lookPieces.length)} · خصم الباقة ${Math.round(lookDiscountRate * 100)}%`
                            : `${lookPieces.length} pieces · ${Math.round(lookDiscountRate * 100)}% bundle savings`}
                        </span>
                      </div>

                      <h3 className="look-title">
                        {isAr ? look.arabicTitle : look.title}
                      </h3>
                      <p className="look-subtitle">
                        {isAr ? look.arabicSubtitle : look.subtitle}
                      </p>

                      <div className="look-pieces-list">
                        {lookPieces.map(({ piece, color }) => (
                          <div
                            key={`${look.id}-${piece.id}`}
                            className="look-piece-item"
                          >
                            <div className="look-piece-left">
                              <span
                                className="look-piece-swatch"
                                style={{ backgroundColor: color.hex }}
                                title={isAr ? color.arabicName : color.name}
                              />
                              <span className="look-piece-name">
                                {isAr ? piece.arabicName : piece.name}
                              </span>
                              <span className="look-piece-color">
                                · {isAr ? color.arabicName : color.name}
                              </span>
                            </div>
                            <span className="look-piece-price tabular-nums">
                              {formatMoney(piece.price)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="look-footer">
                        <div className="look-size-group">
                          <span className="look-size-label">
                            {isAr ? 'المقاس' : 'Size'}
                          </span>
                          <div
                            className="look-size-pills"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لإطلالة ${look.arabicTitle}`
                                : `Select size for ${look.title}`
                            }
                          >
                            {SIZES.map((sz) => {
                              const isSelected = selectedLookSize === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`mini-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={() =>
                                    setLookSizes((prev) => ({
                                      ...prev,
                                      [look.id]: sz,
                                    }))
                                  }
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="look-price-cta">
                          <div className="look-total-block tabular-nums">
                            <span className="look-total-strike">
                              {formatMoney(lookBaseTotal)}
                            </span>
                            <span className="look-total-final">
                              {formatMoney(lookFinalTotal)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleShopLook(look)}
                          >
                            {isAr ? 'تسوّقي هذه الإطلالة' : 'Shop This Look'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3) CLEAN 3-COLUMN PRODUCT GALLERY + QUICK-VIEW MODAL */}
        <section id="collection" className="collection-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'إصدار شتاء لافندر فيلدز · مربوط مباشرة بجدول المنتجات'
                    : 'Lavender Fields Winter Edit · Synced Live from Google Sheets'}
                </p>
                <h2 className="section-title">
                  {isAr ? 'التشكيلة الشتوية' : 'Winter Collection'}
                </h2>
              </div>

              <p className="section-sub tabular-nums">
                {isAr
                  ? `عرض ${visiblePieces.length} من أصل ${sourceCatalogCount} موديلاً · اضغطي على أي قطعة لمعاينة المقاسات والتفاصيل الكاملة.`
                  : `Showing ${visiblePieces.length} of ${sourceCatalogCount} models · Tap any piece for Quick View, sizes & full details.`}
              </p>
            </div>

            {/* Clean 7-Category Filter Tabs with Live Counts */}
            <div className="collection-editorial-bar">
              <div
                className="category-underline-nav"
                role="tablist"
                aria-label={
                  isAr
                    ? 'أقسام بوتيك لافندر فيلدز'
                    : 'Filter collection by boutique category'
                }
              >
                {BOUTIQUE_PRIMARY_TABS.map((tab) => {
                  const isActive = activeFilter === tab.id;
                  const count = categoryTabCounts[tab.id] ?? 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`category-underline-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveFilter(tab.id)}
                    >
                      <span>{isAr ? tab.ar : tab.en}</span>
                      <span className="category-tab-count tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="collection-filter-controls">
                {normalizedSearchQuery && (
                  <button
                    type="button"
                    className="collection-search-chip"
                    onClick={() => setSearchQuery('')}
                  >
                    <span>
                      {isAr ? `بحث: "${searchQuery}"` : `Search: "${searchQuery}"`}
                    </span>
                    <span aria-hidden="true">✕</span>
                  </button>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    className="filter-reset-btn"
                    onClick={resetGalleryFilters}
                  >
                    {isAr ? 'إعادة ضبط' : 'Reset'}
                  </button>
                )}

                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() => openAddModelModal()}
                  >
                    <span>{isAr ? '+ إضافة موديل' : '+ Add Model'}</span>
                  </button>
                )}

                <div className="filter-popover-wrap" ref={filterPopoverRef}>
                  <button
                    type="button"
                    className={`editorial-filter-trigger${
                      filterPopoverOpen || activeAdvancedFilterCount > 0
                        ? ' is-active'
                        : ''
                    }`}
                    aria-expanded={filterPopoverOpen}
                    aria-haspopup="dialog"
                    onClick={() => setFilterPopoverOpen((prev) => !prev)}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 6h16M7 12h10M10 18h4"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{isAr ? 'تصفية' : 'Filter'}</span>
                    {activeAdvancedFilterCount > 0 && (
                      <span className="filter-count-num tabular-nums">
                        ({activeAdvancedFilterCount})
                      </span>
                    )}
                  </button>

                  {filterPopoverOpen && (
                    <div
                      className="filter-popover-panel"
                      role="dialog"
                      aria-label={
                        isAr ? 'خيارات التصفية والترتيب' : 'Filter & Sort Options'
                      }
                    >
                      <div className="filter-popover-head">
                        <strong>
                          {isAr ? 'تصفية التشكيلة' : 'Filter Collection'}
                        </strong>
                        <button
                          type="button"
                          className="filter-popover-close"
                          onClick={() => setFilterPopoverOpen(false)}
                          aria-label={isAr ? 'إغلاق' : 'Close'}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="filter-popover-group">
                        <label
                          htmlFor="lf-category-select"
                          className="filter-control-label"
                        >
                          {isAr ? 'جميع الأقسام' : 'All Categories'}
                        </label>
                        <select
                          id="lf-category-select"
                          className="filter-select"
                          value={activeFilter}
                          onChange={(e) =>
                            setActiveFilter(e.target.value as CategoryFilter)
                          }
                        >
                          {CATEGORY_FILTERS.map((cat) => (
                            <option key={cat} value={cat}>
                              {CATEGORY_LABELS[cat][lang]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="filter-popover-group">
                        <label
                          htmlFor="lf-season-select"
                          className="filter-control-label"
                        >
                          {isAr ? 'الموسم' : 'Season'}
                        </label>
                        <select
                          id="lf-season-select"
                          className="filter-select"
                          value={seasonFilter}
                          onChange={(e) =>
                            setSeasonFilter(e.target.value as 'all' | SeasonId)
                          }
                        >
                          <option value="all">
                            {isAr ? 'جميع المواسم' : 'All Seasons'}
                          </option>
                          {SEASON_OPTIONS.map((seasonItem) => (
                            <option key={seasonItem.id} value={seasonItem.id}>
                              {isAr
                                ? seasonItem.ar.split(' (')[0]
                                : seasonItem.en}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="filter-popover-group">
                        <label
                          htmlFor="lf-occasion-select"
                          className="filter-control-label"
                        >
                          {isAr ? 'المناسبة' : 'Occasion'}
                        </label>
                        <select
                          id="lf-occasion-select"
                          className="filter-select"
                          value={occasionFilter}
                          onChange={(e) =>
                            setOccasionFilter(
                              e.target.value as 'all' | OccasionId
                            )
                          }
                        >
                          <option value="all">
                            {isAr ? 'جميع المناسبات' : 'All Occasions'}
                          </option>
                          {OCCASION_OPTIONS.map((occ) => (
                            <option key={occ.id} value={occ.id}>
                              {isAr ? occ.arShort : occ.enShort}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="filter-popover-row-2">
                        <div className="filter-popover-group">
                          <label
                            htmlFor="lf-price-sort"
                            className="filter-control-label"
                          >
                            {isAr ? 'الترتيب حسب السعر' : 'Sort by Price'}
                          </label>
                          <select
                            id="lf-price-sort"
                            className="filter-select"
                            value={priceSort}
                            onChange={(e) =>
                              setPriceSort(
                                e.target.value as
                                  | 'featured'
                                  | 'price-asc'
                                  | 'price-desc'
                              )
                            }
                          >
                            <option value="featured">
                              {isAr ? 'المميّز' : 'Featured'}
                            </option>
                            <option value="price-asc">
                              {isAr ? 'الأقل إلى الأعلى' : 'Low to High'}
                            </option>
                            <option value="price-desc">
                              {isAr ? 'الأعلى إلى الأقل' : 'High to Low'}
                            </option>
                          </select>
                        </div>

                        <div className="filter-popover-group">
                          <label
                            htmlFor="lf-fabric-filter"
                            className="filter-control-label"
                          >
                            {isAr ? 'نوع القماش' : 'Fabric'}
                          </label>
                          <select
                            id="lf-fabric-filter"
                            className="filter-select"
                            value={fabricFilter}
                            onChange={(e) =>
                              setFabricFilter(e.target.value as FabricType)
                            }
                          >
                            {(Object.keys(FABRIC_LABELS) as FabricType[]).map(
                              (key) => (
                                <option key={key} value={key}>
                                  {FABRIC_LABELS[key][lang]}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="filter-popover-group">
                        <span className="filter-control-label">
                          {isAr ? 'اللون' : 'Color'}
                        </span>
                        <div
                          className="color-filter-swatches"
                          role="radiogroup"
                          aria-label={
                            isAr ? 'تصفية حسب اللون' : 'Filter by color'
                          }
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={colorFilter === 'all'}
                            className={`color-filter-all-btn${
                              colorFilter === 'all' ? ' is-active' : ''
                            }`}
                            onClick={() => setColorFilter('all')}
                          >
                            {isAr ? 'الكل' : 'All'}
                          </button>
                          {availableFilterColors.map((c) => {
                            const isSelected = colorFilter === c.id;
                            const cLabel = isAr ? c.arabicName : c.name;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                aria-label={cLabel}
                                title={cLabel}
                                className={`color-filter-dot-btn${
                                  isSelected ? ' is-active' : ''
                                }`}
                                onClick={() =>
                                  setColorFilter((prev) =>
                                    prev === c.id ? 'all' : c.id
                                  )
                                }
                              >
                                <span
                                  className="color-filter-dot-fill"
                                  style={{ backgroundColor: c.hex }}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="filter-popover-footer">
                        <button
                          type="button"
                          className={`wishlist-filter-btn${
                            showWishlistOnly ? ' is-active' : ''
                          }`}
                          aria-pressed={showWishlistOnly}
                          onClick={() => setShowWishlistOnly((prev) => !prev)}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill={
                              showWishlistOnly || wishlist.length > 0
                                ? 'currentColor'
                                : 'none'
                            }
                            aria-hidden="true"
                          >
                            <path
                              d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{isAr ? 'المفضلة' : 'Wishlist'}</span>
                          <span className="tabular-nums">
                            ({wishlist.length})
                          </span>
                        </button>

                        {adminMode && (
                          <button
                            type="button"
                            className="sheets-trigger-btn"
                            onClick={() => {
                              setFilterPopoverOpen(false);
                              setAdminModalTab('sheets');
                              setSheetsModalOpen(true);
                            }}
                          >
                            <span>
                              {isAr ? 'Sheets و Firebase' : 'Sheets & Firebase'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {activeDesignerFilter && (
              <div
                className="designer-filter-banner"
                role="status"
                aria-live="polite"
              >
                <div className="designer-filter-banner-info">
                  <span className="designer-monogram-inline">
                    {activeDesignerFilter.monogram}
                  </span>
                  <div>
                    <strong>
                      {isAr
                        ? `تصاميم المصممة: ${activeDesignerFilter.arabicName}`
                        : `Filtered by Designer: ${activeDesignerFilter.name}`}
                    </strong>
                    <span className="designer-filter-sub">
                      {isAr
                        ? `${activeDesignerFilter.arabicSpecialty} · ${visiblePieces.length} موديل مطابق`
                        : `${activeDesignerFilter.specialty} · ${visiblePieces.length} matching silhouettes`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary designer-filter-clear"
                  onClick={() => setDesignerFilterId(null)}
                >
                  {isAr ? 'عرض جميع التصاميم' : 'Show All Designers'}
                </button>
              </div>
            )}

            {/* Clean Boutique 4-Col Desktop / 2-Col Mobile Grid with RTL Pagination */}
            <StackedProductDeck
              pieces={visiblePieces}
              lang={lang}
              pageSize={8}
              enablePagination={true}
              gridTopRefId="collection"
              deckAriaLabel={
                isAr ? 'شبكة منتجات لافندر فيلدز' : 'Lavender Fields Boutique Product Grid'
              }
              getPieceSelection={getPieceSelection}
              onUpdateSelection={updatePieceSelection}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSharePiece={handleSharePiece}
              onOpenQuickView={openQuickView}
              onAddToBag={(piece, colorId, size) =>
                addItemsToBag([{ pieceId: piece.id, colorId, size }])
              }
              buildWhatsappHref={buildPieceWhatsappHref}
              onRequestPieceInquiry={handleRequestPieceInquiry}
              customPhotos={customPhotos}
              brokenImages={brokenImages}
              onImageError={(pieceId) =>
                setBrokenImages((prev) => ({ ...prev, [pieceId]: true }))
              }
              onUploadCustomPhoto={handleCustomPhotoUpload}
              adminMode={adminMode}
              renderCardAdminControls={renderCardAdminControls}
              renderCardPriceBlock={renderCardPriceBlock}
              getPieceStockSummary={getStockSummaryForPiece}
              getSectionLabel={(piece) => {
                const baseCat = (
                  CATEGORY_LABELS[piece.category] ??
                  CATEGORY_LABELS['Capsule Editions']
                )[lang];
                const attrDesigner = findDesignerBySku(designers, piece.code);
                return attrDesigner
                  ? `${baseCat} · ${isAr ? attrDesigner.arabicName : attrDesigner.name}`
                  : baseCat;
              }}
              emptyContent={
                <div className="gallery-empty-state">
                  <p>
                    {showWishlistOnly && wishlist.length === 0
                      ? isAr
                        ? 'قائمة المفضلة فارغة حالياً. اضغطي على أيقونة القلب لحفظ القطع التي تعجبكِ.'
                        : 'Your wishlist is currently empty. Tap the heart icon on any piece to save it.'
                      : isAr
                        ? 'لا توجد قطع مطابقة لخيارات التصفية الحالية.'
                        : 'No capsule pieces match your current filter selection.'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={resetGalleryFilters}
                  >
                    {isAr
                      ? `عرض جميع القطع (${catalogPieces.length})`
                      : `Show All ${catalogPieces.length} Pieces`}
                  </button>
                </div>
              }
            />

            {/* Complete Capsule Suite Companion Card — Strictly Locked to Admin Mode Only */}
            {adminMode && !hasActiveFilters && (
              <div className="capsule-suite-deck-wrap">
                <aside className="capsule-suite-card">
                  <div>
                    <p className="editorial-kicker">
                      {isAr
                        ? 'وضع الإدارة فقط · محمي من العرض العام'
                        : 'Admin Mode Only · Hidden from Public'}
                    </p>
                    <h3 className="suite-title">
                      {isAr
                        ? `اقتني مجموعة الكبسولة الكاملة (${capsuleBundlePieces.length} ${pieceWord(capsuleBundlePieces.length)})`
                        : `Acquire the Full ${capsuleBundlePieces.length}-Piece Capsule`}
                    </h3>
                    <p className="suite-desc">
                      {isAr
                        ? 'هذا القسم مخفي تماماً عن الزوار والجمهور ويظهر لكِ في وضع الإدارة فقط لإضافة أو إزالة القطع وحفظها في قاعدة بيانات Firestore.'
                        : 'This section is completely hidden from public visitors and visible only in Admin Mode to manage bundle pieces and save them to Firestore.'}
                    </p>
                  </div>

                  <div className="suite-breakdown tabular-nums">
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleBaseTotal)}
                      </span>
                      <span className="suite-metric-label">
                        {isAr ? 'القيمة الإفرادية للقطع' : 'Individual retail value'}
                      </span>
                    </div>
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleDiscountedTotal)}
                      </span>
                      <span className="suite-metric-label">
                        {isAr ? 'مع خصم الكبسولة 20%' : 'With 20% capsule discount'}
                      </span>
                    </div>
                    <div>
                      <span className="suite-metric-val">
                        −
                        {formatMoney(
                          fullCapsuleBaseTotal - fullCapsuleDiscountedTotal
                        )}
                      </span>
                      <span className="suite-metric-label">
                        {isAr ? 'إجمالي التوفير' : 'Total savings'}
                      </span>
                    </div>
                  </div>

                  {/* Admin Controls: Add piece from catalog */}
                  <div className="capsule-admin-add-row">
                    <select
                      className="sheets-select"
                      value={capsuleAddPieceId}
                      onChange={(e) => setCapsuleAddPieceId(e.target.value)}
                      aria-label={isAr ? 'اختر قطعة لإضافتها إلى الكبسولة' : 'Select piece to add'}
                    >
                      <option value="">
                        {isAr ? '— اختاري قطعة لإضافتها إلى الكبسولة —' : '— Select piece to add —'}
                      </option>
                      {catalogPieces
                        .filter((cp) => !capsuleBundlePieces.some((bp) => bp.id === cp.id))
                        .map((cp) => (
                          <option key={cp.id} value={cp.id}>
                            {isAr ? `${cp.arabicName} (${cp.code})` : `${cp.name} (${cp.code})`}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-gold-outline erp-btn-sm"
                      disabled={!capsuleAddPieceId}
                      onClick={() => {
                        if (!capsuleAddPieceId) return;
                        const currentIds = capsuleBundlePieces.map((p) => p.id);
                        if (!currentIds.includes(capsuleAddPieceId)) {
                          setCapsulePieceIds([...currentIds, capsuleAddPieceId]);
                          setCapsuleAddPieceId('');
                          setCapsuleSaveNotice(null);
                        }
                      }}
                    >
                      {isAr ? '+ إضافة قطعة' : '+ Add Piece'}
                    </button>
                  </div>

                  <div className="suite-piece-list tabular-nums">
                    {capsuleBundlePieces.map((p) => {
                      const sel = getPieceSelection(p);
                      const selColor =
                        COLOR_MAP[sel.colorId] ??
                        COLOR_MAP[p.defaultColor] ??
                        COLOR_MAP['pastel-lavender'];
                      return (
                        <div key={p.id} className="suite-piece-row">
                          <span>
                            {isAr
                              ? `${p.arabicName} (${selColor.arabicName}، ${sel.size})`
                              : `${p.name} (${selColor.name}, ${sel.size})`}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span>{formatMoney(p.price)}</span>
                            <button
                              type="button"
                              className="capsule-remove-piece-btn"
                              aria-label={isAr ? `إزالة ${p.arabicName}` : `Remove ${p.name}`}
                              onClick={() => {
                                const nextIds = capsuleBundlePieces
                                  .filter((item) => item.id !== p.id)
                                  .map((item) => item.id);
                                setCapsulePieceIds(nextIds);
                                setCapsuleSaveNotice(null);
                              }}
                            >
                              {isAr ? 'إزالة' : 'Remove'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {capsuleSaveNotice && (
                    <div className="sheets-notice" role="status" style={{ marginTop: '10px' }}>
                      {capsuleSaveNotice}
                    </div>
                  )}

                  <div className="suite-actions">
                    <button
                      type="button"
                      className="btn btn-primary tabular-nums"
                      disabled={isSavingCapsule}
                      onClick={handleSaveCapsuleToFirestore}
                    >
                      {isSavingCapsule
                        ? isAr
                          ? 'جارٍ الحفظ في Firestore...'
                          : 'Saving to Firestore...'
                        : isAr
                          ? `حفظ الكبسولة في Firestore (${capsuleBundlePieces.length} قطع)`
                          : `Save Capsule to Firestore (${capsuleBundlePieces.length})`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold-outline tabular-nums"
                      onClick={handleAddCompleteCapsule}
                    >
                      {isAr
                        ? `اختبار إضافة للسلة — ${formatMoney(fullCapsuleDiscountedTotal)}`
                        : `Test Add to Bag — ${formatMoney(fullCapsuleDiscountedTotal)}`}
                    </button>
                  </div>
                </aside>
              </div>
            )}
          </div>
        </section>

        {/* 3B) DEDICATED DENIM ATELIER SECTION (Jeans 10 Cuts & Denim Skirts) */}
        <section id="denim-section" className="denim-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'قسم الجينز · Denim Atelier'
                    : 'Denim Collection · Lavender Fields'}
                </p>
                <h2 className="section-title">
                  {isAr ? 'الجينز · بناطيل وتنانير دنيم' : 'Denim Atelier'}
                </h2>
              </div>

              <div className="denim-header-actions">
                <p className="section-sub tabular-nums">
                  {isAr
                    ? `استعرضي قسم بناطيل الجينز (10 قصّات متكاملة) وقسم تنانير الجينز بالصور والأسعار (${denimFilteredPieces.length} موديل).`
                    : `Explore Jeans / Trousers across 10 tailored cuts and Denim Skirts with studio imagery & prices (${denimFilteredPieces.length} styles).`}
                </p>
                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() =>
                      openAddModelModal(
                        'Denim',
                        activeDenimSub === 'denim-skirts' ? 'denim-skirts' : 'jeans',
                        activeDenimCut === 'all' ? 'straight-leg' : activeDenimCut
                      )
                    }
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      {isAr ? '+ رفع موديل جينز جديد' : '+ Add New Denim Model'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="denim-subtabs-wrap">
              <div
                className="filter-tabs"
                role="tablist"
                aria-label={isAr ? 'أقسام الجينز الفرعية' : 'Denim subsections'}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDenimSub === 'all'}
                  className={`filter-tab-btn${activeDenimSub === 'all' ? ' is-active' : ''}`}
                  onClick={() => {
                    setActiveDenimSub('all');
                    setActiveDenimCut('all');
                  }}
                >
                  {isAr ? 'كل الجينز (All Denim)' : 'All Denim'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDenimSub === 'jeans'}
                  className={`filter-tab-btn${activeDenimSub === 'jeans' ? ' is-active' : ''}`}
                  onClick={() => setActiveDenimSub('jeans')}
                >
                  {DENIM_SUBCATEGORY_LABELS.jeans[lang]}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDenimSub === 'denim-skirts'}
                  className={`filter-tab-btn${activeDenimSub === 'denim-skirts' ? ' is-active' : ''}`}
                  onClick={() => {
                    setActiveDenimSub('denim-skirts');
                    setActiveDenimCut('all');
                  }}
                >
                  {DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang]}
                </button>
              </div>

              {activeDenimSub !== 'denim-skirts' && (
                <div
                  className="denim-cuts-bar"
                  role="tablist"
                  aria-label={isAr ? 'قصّات بناطيل الجينز العشر' : '10 Denim Jeans Cuts'}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeDenimCut === 'all'}
                    className={`denim-cut-chip${activeDenimCut === 'all' ? ' is-active' : ''}`}
                    onClick={() => setActiveDenimCut('all')}
                  >
                    {isAr ? 'جميع القصّات (10)' : 'All Cuts (10)'}
                  </button>
                  {DENIM_CUTS.map((cut) => {
                    const selected = activeDenimCut === cut.id;
                    return (
                      <button
                        key={cut.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        className={`denim-cut-chip${selected ? ' is-active' : ''}`}
                        onClick={() => {
                          setActiveDenimSub('jeans');
                          setActiveDenimCut(cut.id);
                        }}
                      >
                        {isAr ? cut.ar : cut.en}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interactive Stacked Glass Card Deck (Denim Atelier) */}
            <StackedProductDeck
              pieces={denimFilteredPieces}
              lang={lang}
              deckAriaLabel={
                isAr ? 'مجموعة أوراق عرض خط الجينز' : 'Denim Atelier Interactive Card Deck'
              }
              getPieceSelection={getPieceSelection}
              onUpdateSelection={updatePieceSelection}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSharePiece={handleSharePiece}
              onOpenQuickView={openQuickView}
              onAddToBag={(piece, colorId, size) =>
                addItemsToBag([{ pieceId: piece.id, colorId, size }])
              }
              buildWhatsappHref={buildPieceWhatsappHref}
              onRequestPieceInquiry={handleRequestPieceInquiry}
              customPhotos={customPhotos}
              brokenImages={brokenImages}
              onImageError={(pieceId) =>
                setBrokenImages((prev) => ({ ...prev, [pieceId]: true }))
              }
              onUploadCustomPhoto={handleCustomPhotoUpload}
              adminMode={adminMode}
              renderCardAdminControls={renderCardAdminControls}
              renderCardPriceBlock={renderCardPriceBlock}
              getPieceStockSummary={getStockSummaryForPiece}
              getSectionLabel={(piece) => {
                if (piece.denimSubcategory === 'denim-skirts') {
                  return DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang];
                }
                const cutMeta = piece.denimCut
                  ? DENIM_CUTS.find((c) => c.id === piece.denimCut)
                  : undefined;
                return cutMeta
                  ? isAr
                    ? cutMeta.ar
                    : cutMeta.en
                  : DENIM_SUBCATEGORY_LABELS.jeans[lang];
              }}
            />
          </div>
        </section>

        {/* 3C) TROUSERS BY FABRIC SECTION (10 Signature Winter Fabrics) */}
        <section id="fabrics-section" className="fabrics-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'قسم الأقمشة · بناطيل حسب نوع القماش'
                    : 'Fabrics Atelier · Trousers by Fabric'}
                </p>
                <h2 className="section-title">
                  {isAr ? 'الأقمشة · بناطيل الشتاء الفاخرة' : 'Trousers by Fabric'}
                </h2>
              </div>

              <div className="denim-header-actions">
                <p className="section-sub tabular-nums">
                  {isAr
                    ? `استعرضي 10 أقمشة شتوية فاخرة معتمدة عالمياً بأكوادها ومقاساتها (${fabricsFilteredPieces.length} موديل).`
                    : `Browse 10 globally tailored winter trouser fabrics with SKU codes, sizes & direct bag or WhatsApp ordering (${fabricsFilteredPieces.length} styles).`}
                </p>
                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() =>
                      openAddModelModal(
                        'Fabric Trousers',
                        'jeans',
                        'straight-leg',
                        activeFabricTrouser === 'all' ? 'wool' : activeFabricTrouser
                      )
                    }
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      {isAr ? '+ إضافة بنطلون قماش جديد' : '+ Add Fabric Trouser'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="denim-subtabs-wrap">
              <div
                className="denim-cuts-bar"
                role="tablist"
                aria-label={
                  isAr
                    ? 'الأقسام الفرعية لأقمشة البناطيل الشتوية العشرة'
                    : '10 Winter Trouser Fabrics'
                }
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFabricTrouser === 'all'}
                  className={`denim-cut-chip${activeFabricTrouser === 'all' ? ' is-active' : ''}`}
                  onClick={() => setActiveFabricTrouser('all')}
                >
                  {isAr
                    ? `كل الأقمشة (${fabricsCatalogCombined.length})`
                    : `All Fabrics (${fabricsCatalogCombined.length})`}
                </button>
                {FABRIC_TROUSER_TYPES.map((fab) => {
                  const selected = activeFabricTrouser === fab.id;
                  return (
                    <button
                      key={fab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`denim-cut-chip${selected ? ' is-active' : ''}`}
                      onClick={() => setActiveFabricTrouser(fab.id)}
                    >
                      {isAr ? fab.ar : `${fab.en} (${fab.ar.split(' (')[0]})`}
                    </button>
                  );
                })}
              </div>

              {activeFabricTrouser !== 'all' &&
                (() => {
                  const selectedMeta = FABRIC_TROUSER_TYPES.find(
                    (f) => f.id === activeFabricTrouser
                  );
                  if (!selectedMeta) return null;
                  return (
                    <div className="fabric-description-banner">
                      <div>
                        <strong className="fabric-banner-title">
                          {isAr
                            ? selectedMeta.ar
                            : `${selectedMeta.en} (${selectedMeta.ar.split(' (')[0]})`}
                        </strong>
                        <p className="fabric-banner-desc">
                          {isAr ? selectedMeta.arDesc : selectedMeta.enDesc}
                        </p>
                      </div>
                      <span className="fabric-banner-code tabular-nums">
                        {selectedMeta.defaultSkuPrefix}01
                      </span>
                    </div>
                  );
                })()}
            </div>

            {/* Interactive Stacked Glass Card Deck (Fabrics & Trousers) */}
            <StackedProductDeck
              pieces={fabricsFilteredPieces}
              lang={lang}
              deckAriaLabel={
                isAr ? 'مجموعة أوراق عرض خط الأقمشة والبناطيل' : 'Fabrics & Trousers Interactive Card Deck'
              }
              getPieceSelection={getPieceSelection}
              onUpdateSelection={updatePieceSelection}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSharePiece={handleSharePiece}
              onOpenQuickView={openQuickView}
              onAddToBag={(piece, colorId, size) =>
                addItemsToBag([{ pieceId: piece.id, colorId, size }])
              }
              buildWhatsappHref={buildPieceWhatsappHref}
              onRequestPieceInquiry={handleRequestPieceInquiry}
              customPhotos={customPhotos}
              brokenImages={brokenImages}
              onImageError={(pieceId) =>
                setBrokenImages((prev) => ({ ...prev, [pieceId]: true }))
              }
              onUploadCustomPhoto={handleCustomPhotoUpload}
              adminMode={adminMode}
              renderCardAdminControls={renderCardAdminControls}
              renderCardPriceBlock={renderCardPriceBlock}
              getPieceStockSummary={getStockSummaryForPiece}
              getSectionLabel={(piece) => {
                const fabricMeta = piece.fabricTrouserType
                  ? FABRIC_TROUSER_TYPES.find((f) => f.id === piece.fabricTrouserType)
                  : undefined;
                return fabricMeta
                  ? isAr
                    ? fabricMeta.ar
                    : fabricMeta.en
                  : CATEGORY_LABELS['Fabric Trousers'][lang];
              }}
            />
          </div>
        </section>

        {/* 3D) TOPS & BLOUSES SECTION (10 Signature Winter Styles) */}
        <section id="tops-section" className="tops-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'تشكيلة الشتاء · البلوز والكنزات'
                    : 'Winter Wardrobe · Tops & Blouses'}
                </p>
                <h2 className="section-title">
                  {isAr
                    ? 'البلوز والكنزات (Tops & Blouses)'
                    : 'Tops & Blouses'}
                </h2>
              </div>

              <div className="denim-header-actions">
                <p className="section-sub tabular-nums">
                  {isAr
                    ? `استعرضي 10 أقسام شتوية معتمدة للكنزات والبلوز والقمصان بأكوادها ومقاساتها (${topsFilteredPieces.length} موديل).`
                    : `Browse 10 globally curated knitwear, shirts & blouse categories with SKU codes, sizes & direct bag or WhatsApp ordering (${topsFilteredPieces.length} styles).`}
                </p>
                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() =>
                      openAddModelModal(
                        'Shirts & Blouses',
                        'jeans',
                        'straight-leg',
                        'wool',
                        activeTopSubcategory === 'all'
                          ? 'knit-sweaters'
                          : activeTopSubcategory
                      )
                    }
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      {isAr ? '+ إضافة بلوز أو كنزة جديدة' : '+ Add Top / Blouse'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="denim-subtabs-wrap">
              <div
                className="denim-cuts-bar"
                role="tablist"
                aria-label={
                  isAr
                    ? 'الأقسام الفرعية للبلوز والكنزات العشرة'
                    : '10 Tops & Blouses Categories'
                }
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTopSubcategory === 'all'}
                  className={`denim-cut-chip${activeTopSubcategory === 'all' ? ' is-active' : ''}`}
                  onClick={() => setActiveTopSubcategory('all')}
                >
                  {isAr
                    ? `كل الموديلات (${topsCatalogCombined.length})`
                    : `All Tops & Blouses (${topsCatalogCombined.length})`}
                </button>
                {TOPS_SUBCATEGORIES.map((sub) => {
                  const selected = activeTopSubcategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`denim-cut-chip${selected ? ' is-active' : ''}`}
                      onClick={() => setActiveTopSubcategory(sub.id)}
                    >
                      {isAr ? sub.ar : `${sub.en} (${sub.ar.split(' (')[0]})`}
                    </button>
                  );
                })}
              </div>

              {activeTopSubcategory !== 'all' &&
                (() => {
                  const selectedTopMeta = TOPS_SUBCATEGORIES.find(
                    (t) => t.id === activeTopSubcategory
                  );
                  if (!selectedTopMeta) return null;
                  return (
                    <div className="fabric-description-banner">
                      <div>
                        <strong className="fabric-banner-title">
                          {isAr
                            ? selectedTopMeta.ar
                            : `${selectedTopMeta.en} (${selectedTopMeta.ar.split(' (')[0]})`}
                        </strong>
                        <p className="fabric-banner-desc">
                          {isAr ? selectedTopMeta.arDesc : selectedTopMeta.enDesc}
                        </p>
                      </div>
                      <span className="fabric-banner-code tabular-nums">
                        {selectedTopMeta.defaultSkuPrefix}01
                      </span>
                    </div>
                  );
                })()}
            </div>

            {/* Interactive Stacked Glass Card Deck (Tops & Blouses) */}
            <StackedProductDeck
              pieces={topsFilteredPieces}
              lang={lang}
              deckAriaLabel={
                isAr ? 'مجموعة أوراق عرض البلوز والكنزات' : 'Tops & Blouses Interactive Card Deck'
              }
              getPieceSelection={getPieceSelection}
              onUpdateSelection={updatePieceSelection}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSharePiece={handleSharePiece}
              onOpenQuickView={openQuickView}
              onAddToBag={(piece, colorId, size) =>
                addItemsToBag([{ pieceId: piece.id, colorId, size }])
              }
              buildWhatsappHref={buildPieceWhatsappHref}
              onRequestPieceInquiry={handleRequestPieceInquiry}
              customPhotos={customPhotos}
              brokenImages={brokenImages}
              onImageError={(pieceId) =>
                setBrokenImages((prev) => ({ ...prev, [pieceId]: true }))
              }
              onUploadCustomPhoto={handleCustomPhotoUpload}
              adminMode={adminMode}
              renderCardAdminControls={renderCardAdminControls}
              renderCardPriceBlock={renderCardPriceBlock}
              getPieceStockSummary={getStockSummaryForPiece}
              getSectionLabel={(piece) => {
                const topMeta = piece.topSubcategory
                  ? TOPS_SUBCATEGORIES.find((t) => t.id === piece.topSubcategory)
                  : undefined;
                return topMeta
                  ? isAr
                    ? topMeta.ar
                    : topMeta.en
                  : CATEGORY_LABELS['Shirts & Blouses'][lang];
              }}
            />
          </div>
        </section>

        {/* 3E) COATS & JACKETS SECTION (10 Signature Winter Outerwear Categories) */}
        <section id="coats-section" className="coats-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'تشكيلة الشتاء · المعاطف والجاكيتات'
                    : 'Winter Wardrobe · Coats & Jackets'}
                </p>
                <h2 className="section-title">
                  {isAr
                    ? 'المعاطف والجاكيتات (Coats & Jackets)'
                    : 'Coats & Jackets'}
                </h2>
              </div>

              <div className="denim-header-actions">
                <p className="section-sub tabular-nums">
                  {isAr
                    ? `استعرضي 10 أقسام شتوية معتمدة للمعاطف والجاكيتات الفاخرة بأكوادها ومقاساتها (${coatsFilteredPieces.length} موديل).`
                    : `Browse 10 globally curated winter outerwear categories with SKU codes, sizes & direct bag or WhatsApp ordering (${coatsFilteredPieces.length} styles).`}
                </p>
                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() =>
                      openAddModelModal(
                        'Coats & Jackets',
                        'jeans',
                        'straight-leg',
                        'wool',
                        'knit-sweaters',
                        activeCoatSubcategory === 'all'
                          ? 'wool-overcoats'
                          : activeCoatSubcategory
                      )
                    }
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 5v14M5 12h14"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      {isAr ? '+ إضافة معطف أو جاكيت جديد' : '+ Add Coat / Jacket'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="denim-subtabs-wrap">
              <div
                className="denim-cuts-bar"
                role="tablist"
                aria-label={
                  isAr
                    ? 'الأقسام الفرعية للمعاطف والجاكيتات العشرة'
                    : '10 Coats & Jackets Categories'
                }
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCoatSubcategory === 'all'}
                  className={`denim-cut-chip${activeCoatSubcategory === 'all' ? ' is-active' : ''}`}
                  onClick={() => setActiveCoatSubcategory('all')}
                >
                  {isAr
                    ? `كل الموديلات (${coatsCatalogCombined.length})`
                    : `All Coats & Jackets (${coatsCatalogCombined.length})`}
                </button>
                {COAT_SUBCATEGORIES.map((sub) => {
                  const selected = activeCoatSubcategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`denim-cut-chip${selected ? ' is-active' : ''}`}
                      onClick={() => setActiveCoatSubcategory(sub.id)}
                    >
                      {isAr ? sub.ar : `${sub.en} (${sub.ar.split(' (')[0]})`}
                    </button>
                  );
                })}
              </div>

              {activeCoatSubcategory !== 'all' &&
                (() => {
                  const selectedCoatMeta = COAT_SUBCATEGORIES.find(
                    (c) => c.id === activeCoatSubcategory
                  );
                  if (!selectedCoatMeta) return null;
                  return (
                    <div className="fabric-description-banner">
                      <div>
                        <strong className="fabric-banner-title">
                          {isAr
                            ? selectedCoatMeta.ar
                            : `${selectedCoatMeta.en} (${selectedCoatMeta.ar.split(' (')[0]})`}
                        </strong>
                        <p className="fabric-banner-desc">
                          {isAr ? selectedCoatMeta.arDesc : selectedCoatMeta.enDesc}
                        </p>
                      </div>
                      <span className="fabric-banner-code tabular-nums">
                        {selectedCoatMeta.defaultSkuPrefix}01
                      </span>
                    </div>
                  );
                })()}
            </div>

            {/* Interactive Stacked Glass Card Deck (Coats & Jackets) */}
            <StackedProductDeck
              pieces={coatsFilteredPieces}
              lang={lang}
              deckAriaLabel={
                isAr ? 'مجموعة أوراق عرض المعاطف والجاكيتات' : 'Coats & Jackets Interactive Card Deck'
              }
              getPieceSelection={getPieceSelection}
              onUpdateSelection={updatePieceSelection}
              wishlist={wishlist}
              onToggleWishlist={toggleWishlist}
              onSharePiece={handleSharePiece}
              onOpenQuickView={openQuickView}
              onAddToBag={(piece, colorId, size) =>
                addItemsToBag([{ pieceId: piece.id, colorId, size }])
              }
              buildWhatsappHref={buildPieceWhatsappHref}
              onRequestPieceInquiry={handleRequestPieceInquiry}
              customPhotos={customPhotos}
              brokenImages={brokenImages}
              onImageError={(pieceId) =>
                setBrokenImages((prev) => ({ ...prev, [pieceId]: true }))
              }
              onUploadCustomPhoto={handleCustomPhotoUpload}
              adminMode={adminMode}
              renderCardAdminControls={renderCardAdminControls}
              renderCardPriceBlock={renderCardPriceBlock}
              getPieceStockSummary={getStockSummaryForPiece}
              getSectionLabel={(piece) => {
                const coatMeta = piece.coatSubcategory
                  ? COAT_SUBCATEGORIES.find((c) => c.id === piece.coatSubcategory)
                  : undefined;
                return coatMeta
                  ? isAr
                    ? coatMeta.ar
                    : coatMeta.en
                  : CATEGORY_LABELS['Coats & Jackets'][lang];
              }}
            />
          </div>
        </section>

        {/* DESIGNERS & ATELIER SECTION (Admin / Internal View Only) */}
        {adminMode && (
          <DesignersAtelierSection
            lang={lang}
            designers={designers}
            activeDesignerId={designerFilterId}
            whatsappE164={storePhoneInfo.e164}
            onViewDesignerDesigns={handleViewDesignerDesigns}
            onOrderSketchDesign={(skuCode) => {
              const target = allPiecesForLookup.find(
                (p) => normalizeSkuCode(p.code) === normalizeSkuCode(skuCode)
              );
              if (target) {
                openQuickView(target.id);
              } else {
                document
                  .getElementById('collection')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          />
        )}

        {/* 4) BOUTIQUE STORY SECTION (Luxury Packaging & Elegance in Every Detail) */}
        <section id="boutique-story" className="story-section">
          <div className="container">
            <div className="story-grid">
              <div className="story-media-card">
                {!brokenImages['story-packaging'] ? (
                  <img
                    src={LUXURY_PACKAGING_IMAGE}
                    alt={
                      isAr
                        ? 'تغليف بوتيك لافندر فيلدز الفاخر بعلبة عاجية مذهبة وشريط حريري برونزي وحقيبة قماشية تحمل شعار LF'
                        : 'Lavender Fields luxury boutique packaging in warm ivory box embossed in champagne gold with bronze silk ribbon and LF monogrammed cotton garment bag'
                    }
                    className="story-media-img"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({
                        ...prev,
                        'story-packaging': true,
                      }))
                    }
                  />
                ) : (
                  <AtelierGarmentPlate
                    variant="solace"
                    colorId="warm-cream"
                    code="LF-ATELIER"
                    title={
                      isAr
                        ? 'تغليف بوتيك لافندر فيلدز الفاخر'
                        : 'Lavender Fields Signature Packaging'
                    }
                    weightLabel={
                      isAr ? 'أناقة في كل تفصيل' : 'Elegance in Every Detail'
                    }
                    lang={lang}
                  />
                )}
              </div>

              <div className="story-content">
                <div>
                  <p className="editorial-kicker">
                    {isAr
                      ? 'قصة البوتيك · Elegance in Every Detail'
                      : 'Boutique Story · Elegance in Every Detail'}
                  </p>
                  <h2 className="section-title">
                    {isAr ? 'قصة لافندر فيلدز' : 'The Story of Lavender Fields'}
                  </h2>
                </div>

                <p className="story-body-text">
                  {isAr
                    ? 'وُلِد بوتيك لافندر فيلدز من شغفٍ عميق بالتفاصيل التي تصنع حضور المرأة الراقية. من اختيار أرقى أنواع الجوخ الشتوي والمخمل والحرير، إلى القصّات المدروسة التي تمنحكِ انسيابية وثقة في كل إطلالة.'
                    : 'Lavender Fields was born from a quiet devotion to the details that shape a woman’s presence. From first-grade winter wool broadcloth, velvet, and silk to balanced tailoring that moves effortlessly from morning salon to evening reception.'}
                </p>

                <p className="story-body-text">
                  {isAr
                    ? 'وتمتد تجربتنا إلى لحظة استلام قطعتكِ؛ حيث تُجهّز كل قطعة داخل تغليفنا العاجي الفاخر المختوم بشعار LF وشريط الساتان البرونزي لتصلكِ كهديةٍ تليق بذوقكِ.'
                    : 'Every piece arrives in our signature ivory presentation box, wrapped in tissue and bronze silk ribbon with our LF monogrammed garment bag — crafted so unboxing feels just as timeless as wearing the garment.'}
                </p>

                <div className="story-pillars">
                  <div className="story-pillar">
                    <h3 className="story-pillar-title">
                      {isAr ? 'أقمشة منتقاة' : 'Curated Fabrics'}
                    </h3>
                    <p className="story-pillar-desc">
                      {isAr
                        ? 'جوخ نوع أول، مخمل، شاموا وحرير مختارة للدفء والثبات.'
                        : 'First-grade wool broadcloth, velvet, suede, and tailored silk.'}
                    </p>
                  </div>
                  <div className="story-pillar">
                    <h3 className="story-pillar-title">
                      {isAr ? 'تفصيل متقن' : 'Precision Cut'}
                    </h3>
                    <p className="story-pillar-desc">
                      {isAr
                        ? 'بطانات متكاملة وتشطيب يدوي مريح بمقاسات مدروسة.'
                        : 'Full interior linings and balanced architectural silhouettes.'}
                    </p>
                  </div>
                  <div className="story-pillar">
                    <h3 className="story-pillar-title">
                      {isAr ? 'تغليف فاخر' : 'Luxury Packaging'}
                    </h3>
                    <p className="story-pillar-desc">
                      {isAr
                        ? 'علبة عاجية مذهبة بشعار البوتيك وشريط ساتان برونزي.'
                        : 'Gold-stamped ivory presentation box with bronze satin ribbon.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MONTHLY CAPSULE DESIGN CHALLENGE & SUPPLY CHAIN MAP (Admin / Internal View Only) */}
        {adminMode && (
          <>
            <CapsuleChallengeSection
              lang={lang}
              submissions={challengeSubmissions}
              votedIds={votedChallengeIds}
              workshopRatings={workshopRatings}
              currentProfile={myCommunityProfile}
              isAdminMode={adminMode}
              onVoteSubmission={handleVoteChallenge}
              onSubmitChallengeEntry={handleSubmitChallengeEntry}
              onSaveWorkshopRating={handleSaveWorkshopRating}
              onOpenCommunityPortal={() => {
                setCommunityPortalTab('join');
                setCommunityPortalOpen(true);
              }}
            />

            <CommunityMapSection
              lang={lang}
              pins={communityPins}
              onOpenJoinModal={() => {
                setCommunityPortalTab('join');
                setCommunityPortalOpen(true);
              }}
              onOpenPortalModal={() => {
                setCommunityPortalTab('workspace');
                setCommunityPortalOpen(true);
              }}
            />
          </>
        )}

        {/* 5) CONTACT SECTION (Dynamic Phone when published, Interactive Inquiry Form when private) */}
        <section id="contact" className="contact-section">
          <div className="container">
            <div className="contact-panel">
              <div>
                <p className="editorial-kicker">
                  {isAr
                    ? 'خدمة العميلات · استشارة خاصة'
                    : 'Boutique Concierge · Personal Styling'}
                </p>
                <h2 className="section-title">
                  {isAr ? 'تواصل معنا' : 'Contact Us'}
                </h2>
                <p className="section-sub" style={{ marginTop: 14 }}>
                  {storePhoneInfo.hasPhone
                    ? isAr
                      ? 'يسعد فريق بوتيك لافندر فيلدز بمساعدتكِ في اختيار المقاس واللون المناسبين أو تجهيز طلبكِ وتغليفه الفاخر مباشرة عبر واتساب أو الهاتف.'
                      : 'Our Lavender Fields atelier team is happy to advise on fit, fabric shades, or prepare your wrapped order directly via WhatsApp or phone.'
                    : isAr
                      ? 'أرسلي طلب التواصل أو استفساركِ حول أي قطعة من التشكيلة عبر النموذج التالي، وسيتواصل معكِ فريق الخدمة بكل خصوصية وعناية.'
                      : 'Leave your contact details and inquiry below — our boutique styling team will follow up privately with sizing guidance and order assistance.'}
                </p>

                <div className="contact-meta-grid" style={{ marginTop: 24 }}>
                  {storePhoneInfo.hasPhone ? (
                    <div className="contact-info-tile">
                      <span className="contact-tile-label">
                        {isAr ? 'رقم البوتيك وواتساب' : 'Boutique Phone & WhatsApp'}
                      </span>
                      <a
                        href={`tel:${storePhoneInfo.tel}`}
                        className="contact-tile-value"
                      >
                        {storePhoneInfo.display}
                      </a>
                    </div>
                  ) : (
                    <div className="contact-info-tile">
                      <span className="contact-tile-label">
                        {isAr ? 'استشارة خاصة' : 'Private Concierge'}
                      </span>
                      <span className="contact-tile-value is-text">
                        {isAr ? 'رد مباشر عبر نموذج الاستفسار' : 'Direct Inquiry Response'}
                      </span>
                    </div>
                  )}
                  <div className="contact-info-tile">
                    <span className="contact-tile-label">
                      {isAr ? 'شعار الدار' : 'House Motto'}
                    </span>
                    <span className="contact-tile-value is-text">
                      Elegance in Every Detail
                    </span>
                  </div>
                </div>
              </div>

              {storePhoneInfo.hasPhone ? (
                <div className="contact-actions-col">
                  <a
                    href={directWhatsappInquiryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-full"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>
                      {isAr
                        ? `تواصلي عبر واتساب (${storePhoneInfo.display})`
                        : `Message on WhatsApp (${storePhoneInfo.display})`}
                    </span>
                  </a>

                  <a
                    href={`tel:${storePhoneInfo.tel}`}
                    className="btn btn-gold-outline btn-full"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>
                      {isAr
                        ? `اتصال مباشر: ${storePhoneInfo.display}`
                        : `Call Boutique: ${storePhoneInfo.display}`}
                    </span>
                  </a>

                  <a href="#collection" className="btn btn-secondary btn-full">
                    {isAr ? 'استعراض التشكيلة الشتوية' : 'Browse Winter Collection'}
                  </a>
                </div>
              ) : (
                <form
                  className="contact-inquiry-form"
                  onSubmit={handleSubmitContactInquiry}
                  noValidate
                >
                  <div className="contact-inquiry-head">
                    <strong>
                      {isAr
                        ? 'طلب تواصل / إرسال استفسار'
                        : 'Request Contact / Send Inquiry'}
                    </strong>
                  </div>

                  {inquiryError && (
                    <div className="contact-inquiry-alert is-error" role="alert">
                      {inquiryError}
                    </div>
                  )}

                  {inquiryFeedback && (
                    <div className="contact-inquiry-alert is-success" role="status">
                      {inquiryFeedback}
                    </div>
                  )}

                  <div className="contact-inquiry-field">
                    <label htmlFor="lf-inquiry-name">
                      {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                    </label>
                    <input
                      ref={contactSectionInputRef}
                      id="lf-inquiry-name"
                      type="text"
                      maxLength={120}
                      value={inquiryName}
                      onChange={(e) => {
                        setInquiryName(e.target.value);
                        if (inquiryError) setInquiryError(null);
                      }}
                      placeholder={isAr ? 'مثال: لينا الشامي' : 'e.g. Lina Al-Shami'}
                    />
                  </div>

                  <div className="contact-inquiry-field">
                    <label htmlFor="lf-inquiry-contact">
                      {isAr
                        ? 'رقم الهاتف أو البريد الإلكتروني للتواصل *'
                        : 'Your Phone or Email *'}
                    </label>
                    <input
                      id="lf-inquiry-contact"
                      type="text"
                      dir="ltr"
                      maxLength={40}
                      value={inquiryContact}
                      onChange={(e) => {
                        setInquiryContact(e.target.value);
                        if (inquiryError) setInquiryError(null);
                      }}
                      placeholder="+963 9XX XXX XXX / email@example.com"
                    />
                  </div>

                  <div className="contact-inquiry-field">
                    <label htmlFor="lf-inquiry-message">
                      {isAr
                        ? 'الرسالة أو تفاصيل القطعة المطلوبة *'
                        : 'Inquiry or Order Details *'}
                    </label>
                    <textarea
                      id="lf-inquiry-message"
                      rows={3}
                      maxLength={500}
                      value={inquiryMessage}
                      onChange={(e) => {
                        setInquiryMessage(e.target.value);
                        if (inquiryError) setInquiryError(null);
                      }}
                      placeholder={
                        isAr
                          ? 'اكتبي استفساركِ عن المقاس أو الكود أو الموديل المطلوب...'
                          : 'Share your sizing question, SKU code, or order request...'
                      }
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-full"
                    disabled={inquirySubmitting}
                  >
                    {inquirySubmitting
                      ? isAr
                        ? 'جارٍ الإرسال...'
                        : 'Sending Inquiry...'
                      : isAr
                        ? 'إرسال الاستفسار'
                        : 'Send Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-signature-row">
            <p className="footer-signature-slogan">{BRAND_TAGLINE.combined}</p>
            <span className="footer-signature-sub">
              {isAr
                ? 'لافندر فيلدز للأزياء النسائية الفاخرة — نصمم لكل امرأة رداءً يجسد حكايتها الخاصة.'
                : 'Lavender Fields Luxury Women’s Atelier — Crafting garments that embody your story.'}
            </span>
          </div>

          <div className="footer-inner">
            <span className="footer-brand">
              LF · {isAr ? 'لافندر فيلدز' : 'LAVENDER FIELDS'}
            </span>
            <span>
              {isAr
                ? '© 2026 بوتيك لافندر فيلدز. جميع الحقوق محفوظة.'
                : '© 2026 Lavender Fields Boutique. All rights reserved.'}
            </span>
            <div className="footer-end-group">
              {storePhoneInfo.hasPhone && (
                <a href={`tel:${storePhoneInfo.tel}`} style={{ direction: 'ltr' }}>
                  {storePhoneInfo.display}
                </a>
              )}
              <button
                type="button"
                className={`footer-admin-btn${adminMode ? ' is-active' : ''}`}
                onClick={handleAdminGateClick}
                title={
                  adminMode
                    ? isAr
                      ? 'خروج من وضع الإدارة (Alt+A)'
                      : 'Exit Admin Mode (Alt+A)'
                    : isAr
                      ? 'دخول الإدارة (Alt+A)'
                      : 'Admin Login (Alt+A)'
                }
                aria-label={
                  adminMode
                    ? isAr
                      ? 'خروج من وضع الإدارة'
                      : 'Exit Admin Mode'
                    : isAr
                      ? 'دخول الإدارة'
                      : 'Admin Login'
                }
                aria-pressed={adminMode}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  {adminMode ? (
                    <path
                      d="M7 11V7a5 5 0 0 1 9.7-1.7M6 11h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Zm6 4v2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d="M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2Zm10-10V7a4 4 0 1 0-8 0v4"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
                <span className="footer-admin-label">
                  {adminMode
                    ? isAr
                      ? 'خروج الإدارة'
                      : 'Exit Admin'
                    : isAr
                      ? 'دخول الإدارة'
                      : 'Admin Login'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {adminMode && (
        <button
          type="button"
          className="admin-corner-exit-btn"
          onClick={handleExitAdminMode}
          aria-label={isAr ? 'خروج من وضع الإدارة' : 'Exit Admin Mode'}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{isAr ? 'خروج من وضع الإدارة' : 'Exit Admin Mode'}</span>
        </button>
      )}

      {adminMode && (
        <aside
          ref={adminQuickBarRef}
          className="admin-quick-bar"
          role="region"
          aria-label={isAr ? 'لوحة الإدارة السريعة' : 'Quick Admin Panel'}
        >
          <div className="admin-quick-info">
            <strong className="admin-quick-title">
              {isAr ? 'وضع الإدارة السريعة مفعل' : 'Quick Admin Mode Active'}
            </strong>
            <span className="admin-quick-sub">
              {adminStatusNote ??
                (isAr
                  ? 'اضغطي على السعر لتعديله فوراً، أو افتحي إعدادات المتجر وخريطة التوريد'
                  : 'Edit prices inline, manage Store Settings, or inspect the Supply Chain Map')}
            </span>
          </div>

          <div className="admin-quick-actions">
            <button
              type="button"
              className="btn btn-primary rbac-quick-trigger"
              onClick={() => {
                setAdminModalTab('orders');
                setSheetsModalOpen(true);
              }}
            >
              <span>{isAr ? 'الطلبات الواردة' : 'Incoming Orders'}</span>
              {customerOrders.filter((o) => o.status === 'pending').length > 0 && (
                <span className="rbac-alert-badge tabular-nums">
                  {customerOrders.filter((o) => o.status === 'pending').length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('settings');
                setSheetsModalOpen(true);
              }}
            >
              {isAr ? 'إعدادات المتجر (رقم التواصل)' : 'Store Settings'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('erp-bi');
                setSheetsModalOpen(true);
              }}
            >
              {isAr ? 'لوحة الإدارة و ERP والمستثمرين' : 'Executive BI & ERP'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('data-science');
                setSheetsModalOpen(true);
              }}
            >
              {isAr ? 'منظومة البيانات و Colab' : 'Data Science & Colab'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('calculators');
                setSheetsModalOpen(true);
              }}
            >
              {isAr ? 'الحاسبات المالية والتسعير' : 'Financial Calculators'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() =>
                openAddModelModal(
                  'Coats & Jackets',
                  'jeans',
                  'straight-leg',
                  activeFabricTrouser === 'all' ? 'wool' : activeFabricTrouser
                )
              }
            >
              {isAr ? '+ إضافة منتج جديد' : '+ Add New Product'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('designers');
                setSheetsModalOpen(true);
              }}
            >
              {isAr
                ? 'إدارة المصممين'
                : 'Manage Designers'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline rbac-quick-trigger"
              onClick={() => {
                setSheetsModalOpen(false);
                setAddModelOpen(false);
                setQuickViewPieceId(null);
                setDrawerOpen(false);
                setCommunityPortalTab('workspace');
                setCommunityPortalOpen(true);
              }}
            >
              <span>
                {isAr ? 'توثيق الشركاء (RBAC)' : 'Verify Partners (RBAC)'}
              </span>
              {pendingPartnersCount > 0 && (
                <span className="rbac-alert-badge tabular-nums">
                  {pendingPartnersCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={() => {
                setAdminModalTab('sheets');
                setSheetsModalOpen(true);
              }}
            >
              {isAr
                ? 'Sheets و Firebase'
                : 'Sheets & Firebase'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isMigratingCatalogToCloud}
              onClick={async () => {
                const res = await handleMigrateAllProductsToCloud();
                setAdminStatusNote(isAr ? res.messageAr : res.messageEn);
              }}
            >
              {isMigratingCatalogToCloud
                ? isAr
                  ? 'جارٍ الترحيل للسحابة...'
                  : 'Migrating to Cloud...'
                : isAr
                  ? 'ترحيل جميع المنتجات للسحابة'
                  : 'Migrate All Products to Cloud'}
            </button>
            {deletedModelIds.length > 0 && (
              <button
                type="button"
                className="btn btn-gold-outline"
                onClick={handleRestoreDeletedModels}
              >
                {isAr
                  ? `استعادة المحذوف (${deletedModelIds.length})`
                  : `Restore Deleted (${deletedModelIds.length})`}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExitAdminMode}
            >
              {isAr ? 'خروج من وضع الإدارة' : 'Exit Admin Mode'}
            </button>
          </div>
        </aside>
      )}

      {/* QUICK-VIEW MODAL */}
      {quickViewPiece && (
        <div
          className="qv-backdrop"
          role="presentation"
          onClick={() => {
            setQuickViewPieceId(null);
            setSizeGuideOpen(false);
          }}
        >
          <div
            className="qv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qv-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="qv-close-btn"
              aria-label={isAr ? 'إغلاق المعاينة السريعة' : 'Close quick view'}
              onClick={() => {
                setQuickViewPieceId(null);
                setSizeGuideOpen(false);
              }}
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

            <div className="qv-visual-col">
              {(() => {
                const qvCustomUrl = customPhotos[quickViewPiece.id];
                const qvValidCustom =
                  qvCustomUrl && isImageValidForPiece(quickViewPiece, qvCustomUrl)
                    ? qvCustomUrl
                    : undefined;
                const qvValidImage =
                  quickViewPiece.image &&
                  isImageValidForPiece(quickViewPiece, quickViewPiece.image)
                    ? quickViewPiece.image
                    : undefined;
                const qvResolvedImg = qvValidCustom ?? qvValidImage;
                const qvHasImage =
                  Boolean(qvResolvedImg) && !brokenImages[quickViewPiece.id];
                const isBottomCategory =
                  quickViewPiece.category === 'Denim' ||
                  quickViewPiece.category === 'Fabric Trousers' ||
                  quickViewPiece.category === 'Skirts';

                return (
                  <div
                    className={`qv-media-wrap${qvZoomed ? ' is-zoomed' : ''}`}
                    onClick={() => {
                      if (qvHasImage && !qvShowAtelierPlate) {
                        setQvZoomed((prev) => !prev);
                      }
                    }}
                  >
                    {qvHasImage && qvResolvedImg && !qvShowAtelierPlate ? (
                      <img
                        src={qvResolvedImg}
                        alt={
                          isAr
                            ? quickViewPiece.arabicImageAlt
                            : quickViewPiece.imageAlt
                        }
                        className={`qv-media-img${qvZoomed ? ' is-zoomed' : ''}`}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <AtelierGarmentPlate
                        variant={
                          quickViewPiece.atelierPlate ??
                          (isBottomCategory ? 'belgravia' : 'solace')
                        }
                        colorId={getPieceSelection(quickViewPiece).colorId}
                        code={quickViewPiece.code}
                        title={
                          isAr ? quickViewPiece.arabicName : quickViewPiece.name
                        }
                        weightLabel={(isAr
                          ? quickViewPiece.arabicSpecs.weight
                          : quickViewPiece.specs.weight
                        )
                          .split('·')[0]
                          .trim()}
                        lang={lang}
                      />
                    )}

                    <div
                      className="qv-visual-toolbar"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {qvHasImage && (
                        <button
                          type="button"
                          className={`qv-visual-btn${qvShowAtelierPlate ? ' is-active' : ''}`}
                          onClick={() => {
                            setQvShowAtelierPlate((prev) => !prev);
                            setQvZoomed(false);
                          }}
                        >
                          {qvShowAtelierPlate
                            ? isAr
                              ? 'عرض صورة الأتيليه'
                              : 'Boutique Photo'
                            : isAr
                              ? 'لوحة التصميم الفنية'
                              : 'Atelier Plate'}
                        </button>
                      )}

                      {qvHasImage && !qvShowAtelierPlate && (
                        <button
                          type="button"
                          className={`qv-visual-btn${qvZoomed ? ' is-active' : ''}`}
                          onClick={() => setQvZoomed((prev) => !prev)}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <circle
                              cx="11"
                              cy="11"
                              r="7"
                              stroke="currentColor"
                              strokeWidth="1.7"
                            />
                            <path
                              d="M16.5 16.5L21 21M11 8v6M8 11h6"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span>
                            {qvZoomed
                              ? isAr
                                ? 'إلغاء التكبير'
                                : 'Reset Zoom'
                              : isAr
                                ? 'تكبير التفاصيل'
                                : 'Zoom In'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="qv-fabric-swatch-preview">
                {(() => {
                  const qvSelColor =
                    COLOR_MAP[getPieceSelection(quickViewPiece).colorId] ??
                    COLOR_MAP[quickViewPiece.defaultColor] ??
                    COLOR_MAP['pastel-lavender'];
                  const qvDefColor =
                    COLOR_MAP[quickViewPiece.defaultColor] ?? qvSelColor;
                  return (
                    <>
                      <span
                        className="qv-swatch-chip"
                        style={{ backgroundColor: qvSelColor.hex }}
                      />
                      <div className="qv-swatch-caption">
                        <strong>
                          {isAr ? 'اللون المختار:' : 'Selected Shade:'}{' '}
                          {isAr ? qvSelColor.arabicName : qvSelColor.name}
                        </strong>
                        <span>
                          {quickViewPiece.image &&
                          getPieceSelection(quickViewPiece).colorId !==
                            quickViewPiece.defaultColor
                            ? isAr
                              ? `صورة الأتيليه تعرض لون ${qvDefColor.arabicName}؛ العيّنة تعكس لون ${qvSelColor.arabicName}.`
                              : `Atelier photo displays ${qvDefColor.name}; swatch reflects ${qvSelColor.name}.`
                            : isAr
                              ? quickViewPiece.arabicSpecs.composition
                              : quickViewPiece.specs.composition}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="qv-details-col">
              <div>
                <p className="editorial-kicker" style={{ marginBottom: 6 }}>
                  {quickViewPiece.code} ·{' '}
                  {(
                    CATEGORY_LABELS[quickViewPiece.category] ??
                    CATEGORY_LABELS['Capsule Editions']
                  )[lang]}
                </p>
                <h2 id="qv-modal-title" className="qv-title">
                  {isAr ? quickViewPiece.arabicName : quickViewPiece.name}
                </h2>
                <p className="qv-price tabular-nums" style={{ marginTop: 8 }}>
                  {formatMoney(quickViewPiece.price)}
                </p>
                <p className="look-subtitle" style={{ marginTop: 10 }}>
                  {isAr ? quickViewPiece.arabicTagline : quickViewPiece.tagline}
                </p>
              </div>

              {/* Exact Color Swatch Selector */}
              <div className="qv-control-group">
                <div className="qv-control-label">
                  <span>{isAr ? 'اللون' : 'Color'}</span>
                  <strong>
                    {(() => {
                      const activeCol =
                        COLOR_MAP[getPieceSelection(quickViewPiece).colorId] ??
                        COLOR_MAP[quickViewPiece.defaultColor] ??
                        COLOR_MAP['pastel-lavender'];
                      return isAr ? activeCol.arabicName : activeCol.name;
                    })()}
                  </strong>
                </div>
                <div
                  className="qv-swatch-grid"
                  role="radiogroup"
                  aria-label={
                    isAr
                      ? `اختاري اللون لـ ${quickViewPiece.arabicName}`
                      : `Select color for ${quickViewPiece.name}`
                  }
                >
                  {(quickViewPiece.availableColors ?? []).map((cid) => {
                    const c = COLOR_MAP[cid];
                    if (!c) return null;
                    const isSelected =
                      getPieceSelection(quickViewPiece).colorId === cid;
                    const cLabel = isAr ? c.arabicName : c.name;
                    return (
                      <button
                        key={cid}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={cLabel}
                        title={cLabel}
                        className={`swatch-ring-btn${
                          isSelected ? ' is-active' : ''
                        }`}
                        onClick={() =>
                          updatePieceSelection(quickViewPiece.id, {
                            colorId: cid,
                          })
                        }
                      >
                        <span
                          className="swatch-fill"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* XS - XL Size Selector + Size Guide + Live Stock Sync */}
              {(() => {
                const qvStock = getStockSummaryForPiece(quickViewPiece);
                const qvSelectedSize = getPieceSelection(quickViewPiece).size;
                const qvSizeStock = qvStock.bySize[qvSelectedSize];
                const isSelectedOutOfStock = Boolean(
                  qvStock.isOutOfStock || qvSizeStock?.isOutOfStock
                );

                return (
                  <div className="qv-control-group">
                    <div className="qv-control-label">
                      <span>{isAr ? 'المقاس' : 'Size'}</span>
                      <div className="qv-control-label-end">
                        <button
                          type="button"
                          className="size-guide-trigger"
                          aria-expanded={sizeGuideOpen}
                          onClick={() => setSizeGuideOpen((prev) => !prev)}
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M3 7h18v10H3V7Zm4 0v4m4-4v3m4-3v4m4-4v3"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{isAr ? 'دليل المقاسات' : 'Size Guide'}</span>
                        </button>
                        <strong>{qvSelectedSize}</strong>
                        {isSelectedOutOfStock && (
                          <span className="qv-stock-badge is-out">
                            {isAr ? 'نفدت الكمية' : 'Out of Stock'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`size-row ${getSizeRowCountClass(
                        (quickViewPiece.availableSizes ?? SIZES).length
                      )}`.trim()}
                      role="radiogroup"
                      aria-label={
                        isAr
                          ? `اختاري المقاس لـ ${quickViewPiece.arabicName}`
                          : `Select size for ${quickViewPiece.name}`
                      }
                    >
                      {(quickViewPiece.availableSizes ?? SIZES).map((sz) => {
                        const isSelected = qvSelectedSize === sz;
                        const szInfo = qvStock.bySize[sz];
                        const isSzOut = Boolean(qvStock.isOutOfStock || szInfo?.isOutOfStock);
                        return (
                          <button
                            key={sz}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={isSzOut}
                            title={
                              isSzOut
                                ? isAr
                                  ? 'نفدت الكمية'
                                  : 'Out of Stock'
                                : undefined
                            }
                            className={`size-btn${isSelected ? ' is-active' : ''}${
                              isSzOut ? ' is-sold-out' : ''
                            }`}
                            onClick={() => {
                              if (isSzOut) return;
                              updatePieceSelection(quickViewPiece.id, { size: sz });
                            }}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>

                {sizeGuideOpen && (
                  <div
                    className="size-guide-panel"
                    role="region"
                    aria-label={
                      isAr
                        ? 'جدول مقاسات الصدر والخصر والطول بالسنتيمتر'
                        : 'Chest, waist, and length size measurements in centimeters'
                    }
                  >
                    <div className="size-guide-header">
                      <span className="size-guide-title">
                        {isAr
                          ? `دليل المقاسات بالسنتيمتر (سم) · ${(CATEGORY_LABELS[quickViewPiece.category] ?? CATEGORY_LABELS['Capsule Editions']).ar}`
                          : `Size Guide (cm) · ${(CATEGORY_LABELS[quickViewPiece.category] ?? CATEGORY_LABELS['Capsule Editions']).en}`}
                      </span>
                      <button
                        type="button"
                        className="size-guide-close"
                        onClick={() => setSizeGuideOpen(false)}
                      >
                        {isAr ? 'إغلاق' : 'Close'}
                      </button>
                    </div>
                    <table className="size-guide-table">
                      <thead>
                        <tr>
                          <th>{isAr ? 'المقاس' : 'Size'}</th>
                          <th>{isAr ? 'الصدر (سم)' : 'Chest (cm)'}</th>
                          <th>{isAr ? 'الخصر (سم)' : 'Waist (cm)'}</th>
                          <th>{isAr ? 'الطول (سم)' : 'Length (cm)'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(
                          SIZE_GUIDE_BY_CATEGORY[quickViewPiece.category] ??
                          SIZE_GUIDE_BY_CATEGORY['Capsule Editions']
                        ).map(
                          (row) => {
                            const isSelectedRow =
                              getPieceSelection(quickViewPiece).size ===
                              row.size;
                            return (
                              <tr
                                key={row.size}
                                className={
                                  isSelectedRow ? 'is-selected-row' : undefined
                                }
                                onClick={() =>
                                  updatePieceSelection(quickViewPiece.id, {
                                    size: row.size,
                                  })
                                }
                              >
                                <td>{row.size}</td>
                                <td>{row.chestCm}</td>
                                <td>{row.waistCm}</td>
                                <td>{row.lengthCm}</td>
                              </tr>
                            );
                          }
                        )}
                      </tbody>
                    </table>
                    <span className="size-guide-note">
                      {isAr
                        ? 'القياسات بالسنتيمتر. اضغطي على أي صف لاختيار المقاس مباشرة.'
                        : 'Measurements in centimeters. Click any row to select that size.'}
                    </span>
                  </div>
                )}
                  </div>
                );
              })()}

              {/* Fabric Specifications */}
              {(() => {
                const activeSpecs = isAr
                  ? quickViewPiece.arabicSpecs
                  : quickViewPiece.specs;
                return (
                  <div className="qv-specs-list">
                    <div className="qv-spec-row">
                      <span className="qv-spec-key">
                        {isAr ? 'الخامة والتركيب' : 'Composition'}
                      </span>
                      <span className="qv-spec-val">
                        {activeSpecs.composition}
                      </span>
                    </div>
                    <div className="qv-spec-row">
                      <span className="qv-spec-key">
                        {isAr ? 'الوزن والمنشأ' : 'Weight & Origin'}
                      </span>
                      <span className="qv-spec-val">
                        {activeSpecs.weight} · {activeSpecs.origin}
                      </span>
                    </div>
                    <div className="qv-spec-row">
                      <span className="qv-spec-key">
                        {isAr ? 'التفصيل والحياكة' : 'Construction'}
                      </span>
                      <span className="qv-spec-val">
                        {activeSpecs.construction}
                      </span>
                    </div>
                    <div className="qv-spec-row">
                      <span className="qv-spec-key">
                        {isAr ? 'العناية بالقطعة' : 'Care'}
                      </span>
                      <span className="qv-spec-val">{activeSpecs.care}</span>
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const isQuickViewWishlisted = wishlist.includes(
                  quickViewPiece.id
                );
                const qvStock = getStockSummaryForPiece(quickViewPiece);
                const qvSelSize = getPieceSelection(quickViewPiece).size;
                const qvSizeInfo = qvStock.bySize[qvSelSize];
                const isQvOutOfStock = Boolean(
                  qvStock.isOutOfStock || qvSizeInfo?.isOutOfStock
                );
                return (
                  <div className="qv-action-row">
                    <button
                      type="button"
                      className={`btn btn-primary tabular-nums${
                        isQvOutOfStock ? ' is-sold-out-btn' : ''
                      }`}
                      disabled={isQvOutOfStock}
                      onClick={() => handleAddFromQuickView(quickViewPiece.id)}
                    >
                      {isQvOutOfStock
                        ? isAr
                          ? 'نفدت الكمية'
                          : 'Out of Stock'
                        : isAr
                          ? `أضف إلى السلة — ${formatMoney(quickViewPiece.price)}`
                          : `Add to Cart — ${formatMoney(quickViewPiece.price)}`}
                    </button>
                    {(() => {
                      const qvSel = getPieceSelection(quickViewPiece);
                      const qvWa = buildPieceWhatsappHref(quickViewPiece, qvSel);
                      if (qvWa) {
                        return (
                          <a
                            href={qvWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-gold-outline"
                          >
                            {isAr ? 'اطلبي عبر واتساب' : 'Order via WhatsApp'}
                          </a>
                        );
                      }
                      return (
                        <button
                          type="button"
                          className="btn btn-gold-outline"
                          onClick={() =>
                            handleRequestPieceInquiry(quickViewPiece, qvSel)
                          }
                        >
                          {isAr ? 'استفسار / طلب' : 'Inquire / Order'}
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      className={`qv-wishlist-btn${
                        isQuickViewWishlisted ? ' is-wishlisted' : ''
                      }`}
                      aria-pressed={isQuickViewWishlisted}
                      onClick={() => toggleWishlist(quickViewPiece.id)}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill={isQuickViewWishlisted ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      >
                        <path
                          d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>
                        {isAr
                          ? isQuickViewWishlisted
                            ? 'في المفضلة'
                            : 'حفظ'
                          : isQuickViewWishlisted
                            ? 'Saved'
                            : 'Save'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="qv-wishlist-btn"
                      onClick={() => handleSharePiece(quickViewPiece)}
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="1.7" />
                        <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
                        <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="1.7" />
                        <path
                          d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{isAr ? 'مشاركة' : 'Share'}</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODEL MODAL (Direct Upload with SKU, Category, 10 Fabrics, 10 Tops, 10 Coats, Seasons & Occasions) */}
      <AddModelModal
        key={`${editingPiece?.id ?? 'new'}-${addModelSeed.category}-${addModelSeed.denimSub}-${addModelSeed.denimCut}-${addModelSeed.fabricTrouserType}-${addModelSeed.topSubcategory}-${addModelSeed.coatSubcategory}-${addModelSeed.season}-${addModelSeed.occasion}-${addModelOpen}`}
        open={addModelOpen}
        lang={lang}
        initialCategory={addModelSeed.category}
        initialDenimSub={addModelSeed.denimSub}
        initialDenimCut={addModelSeed.denimCut}
        initialFabricTrouserType={addModelSeed.fabricTrouserType}
        initialTopSubcategory={addModelSeed.topSubcategory}
        initialCoatSubcategory={addModelSeed.coatSubcategory}
        initialSeason={addModelSeed.season}
        initialOccasion={addModelSeed.occasion}
        editingPiece={editingPiece}
        existingPieces={allPiecesForLookup}
        onClose={() => {
          setAddModelOpen(false);
          setEditingPiece(null);
        }}
        onAddPiece={handleAddCustomPiece}
        onDeletePiece={handleDeletePiece}
        onSelectPieceToEdit={openEditModelModal}
      />

      {/* CONFIDENTIAL ADMIN HUB: ERP, EXECUTIVE BI, DATA SCIENCE, DESIGNERS & SHEETS */}
      <GoogleSheetsCatalogModal
        open={sheetsModalOpen}
        initialTab={adminModalTab}
        lang={lang}
        currentPieces={allPiecesForLookup}
        designers={designers}
        erpCycles={erpCycles}
        activeErpMonthKey={activeErpMonthKey}
        connectorConfig={connectorConfig}
        storeContactPhone={storeContactPhone}
        customerOrders={customerOrders}
        shippingRates={shippingRates}
        livePricesCount={Object.keys(livePricesByCode).length}
        lastSheetSyncAt={lastSheetSyncAt}
        isSyncingSheet={isSyncingSheet}
        quickAdminActive={adminMode || isAdminUser}
        onClose={() => setSheetsModalOpen(false)}
        onApplyCatalog={applyCatalogPieces}
        onResetCatalog={resetCatalogPieces}
        onSaveDesigner={handleSaveDesigner}
        onDeleteDesigner={handleDeleteDesigner}
        onResetDesigners={handleResetDesigners}
        onSelectErpMonthKey={handleSelectErpMonthKey}
        onUpdateErpCycle={handleUpdateErpCycle}
        onResetErpCycles={handleResetErpCycles}
        onSaveConnectorConfig={handleSaveConnectorConfig}
        onSaveStoreContactPhone={handleSaveStoreContactPhone}
        onUpdateCustomerOrderStatus={handleAdminUpdateCustomerOrderStatus}
        onDeductOrderInventory={handleAdminDeductOrderInventory}
        onRecordOrderReturn={handleAdminRecordOrderReturn}
        onSaveShippingRate={handleUpdateShippingRate}
        onSaveAllShippingRates={handleSaveAllShippingRates}
        onSeedShippingRatesToFirestore={handleSeedShippingRatesToFirestore}
        onSyncNow={handleSyncNowFromSheets}
        onOpenAddModel={() => openAddModelModal()}
        onMigrateAllProductsToCloud={handleMigrateAllProductsToCloud}
        isMigratingCatalogToCloud={isMigratingCatalogToCloud}
        onCleanupDuplicateSkus={handleCleanupDuplicateSkus}
        isCleaningDuplicates={isCleaningDuplicates}
        onCreateStorefrontProductFromSku={handleCreateStorefrontProductFromSku}
        onMarkExplicitZeroStockSku={handleMarkExplicitZeroStockSku}
      />

      {/* STANDALONE COMPACT CLIENT CARE MODAL */}
      <ClientCareModal
        open={clientCareModalOpen}
        lang={lang}
        whatsappDisplay={storePhoneInfo.display}
        whatsappE164={storePhoneInfo.e164}
        allowPartnerGateways={adminMode}
        remoteMessages={clientCareMessages}
        onClose={() => setClientCareModalOpen(false)}
        onSendMessage={handleSendClientCareMessage}
        onRouteToPartnerJoin={(route) => {
          setClientCareModalOpen(false);
          setGatewayPartnerPrefill({ ...route, nonce: Date.now() });
          setCommunityPortalTab('join');
          setCommunityPortalOpen(true);
        }}
      />

      {/* RBAC MULTI-ENVIRONMENT PORTAL & COMMUNITY REGISTRATION MODAL */}
      <CommunityAuthPortalModal
        open={communityPortalOpen}
        initialTab={communityPortalTab}
        focusMessengerSignal={communityFocusMessenger}
        focusClientCareSignal={communityFocusClientCare}
        gatewayPrefill={gatewayPartnerPrefill}
        quickAdminActive={adminMode}
        lang={lang}
        shippingRates={shippingRates}
        myProfile={myCommunityProfile}
        localUsers={localCommunityUsers}
        adminSoundEnabled={adminSoundEnabled}
        onToggleAdminSound={handleToggleAdminSound}
        onClose={() => setCommunityPortalOpen(false)}
        onProfileSaved={handleCommunityProfileSaved}
        onAdminApproveOrReject={handleAdminApproveOrReject}
        onUpdateShippingRate={async (rate) => {
          await handleUpdateShippingRate(rate);
        }}
        onOpenAdminErpHub={() => {
          setAdminModalTab('erp-bi');
          setSheetsModalOpen(true);
        }}
        liveMeetings={liveMeetings}
        fabricOffers={fabricOffers}
        chatMessages={supplyChatMessages}
        clientCareMessages={clientCareMessages}
        onSaveMeeting={handleSaveLiveMeeting}
        onDeleteMeeting={handleDeleteLiveMeeting}
        onSaveFabricOffer={handleSaveFabricOffer}
        onUpdateFabricOfferStatus={handleUpdateFabricOfferStatus}
        onSendChatMessage={handleSendSupplyChatMessage}
        onReplyClientCare={handleReplyClientCareFromAdmin}
        onUpdateClientCareStatus={handleUpdateClientCareStatus}
      />

      {/* SLIDE-OVER WHATSAPP SHOPPING BAG DRAWER */}
      <div
        className="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="bag-drawer-title" className="drawer-title">
            {isAr
              ? `سلة المشتريات 🛍️ (${bagSummary.totalQty})`
              : `Shopping Cart 🛍️ (${bagSummary.totalQty})`}
          </h2>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label={isAr ? 'إغلاق سلة المشتريات' : 'Close shopping cart'}
            onClick={() => setDrawerOpen(false)}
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

        {/* Live Bundle & Free Shipping Progress */}
        <div className="drawer-perks-banner tabular-nums">
          <div className="drawer-perk-text">
            {bagSummary.totalQty === 0 && (
              <span>
                {isAr ? (
                  <>
                    أضيفي قطعتين لخصم <strong>10%</strong>، أو 3 قطع لخصم{' '}
                    <strong>15%</strong>، أو 4+ قطع لخصم <strong>20%</strong>.
                  </>
                ) : (
                  <>
                    Add 2 pieces for <strong>10% off</strong>, 3 for{' '}
                    <strong>15% off</strong>, or 4+ for <strong>20% off</strong>.
                  </>
                )}
              </span>
            )}
            {bagSummary.totalQty === 1 && (
              <span>
                {isAr ? (
                  <>
                    أضيفي <strong>قطعة واحدة إضافية</strong> لتفعيل خصم الباقة{' '}
                    <strong>10%</strong>.
                  </>
                ) : (
                  <>
                    Add <strong>1 more piece</strong> to unlock your{' '}
                    <strong>10% bundle discount</strong>.
                  </>
                )}
              </span>
            )}
            {bagSummary.totalQty === 2 && (
              <span>
                {isAr ? (
                  <>
                    <strong>تم تطبيق خصم 10%.</strong> أضيفي قطعة إضافية لخصم{' '}
                    <strong>15%</strong>.
                  </>
                ) : (
                  <>
                    <strong>10% bundle applied.</strong> Add 1 more piece for{' '}
                    <strong>15% off</strong>.
                  </>
                )}
              </span>
            )}
            {bagSummary.totalQty === 3 && (
              <span>
                {isAr ? (
                  <>
                    <strong>تم تطبيق خصم 15%.</strong> أضيفي قطعة إضافية لخصم{' '}
                    <strong>20%</strong>.
                  </>
                ) : (
                  <>
                    <strong>15% bundle applied.</strong> Add 1 more piece for{' '}
                    <strong>20% off</strong>.
                  </>
                )}
              </span>
            )}
            {bagSummary.totalQty >= 4 && (
              <span>
                {isAr ? (
                  <strong>تم تطبيق الحد الأقصى لخصم الكبسولة 20%.</strong>
                ) : (
                  <strong>Maximum 20% capsule discount applied.</strong>
                )}
              </span>
            )}
          </div>

          <div className="drawer-progress-track" aria-hidden="true">
            <div
              className="drawer-progress-fill"
              style={{ width: `${bundleProgressPct}%` }}
            />
          </div>

          {bagSummary.totalQty > 0 && (
            <div className="drawer-perk-text" style={{ fontSize: 12 }}>
              {bagSummary.qualifiesFreeShipping ? (
                <span>
                  {isAr
                    ? 'تم تفعيل الشحن المجاني (للطلبات بقيمة $150 فأكثر).'
                    : 'Complimentary shipping unlocked ($150+ order).'}
                </span>
              ) : (
                <span>
                  {isAr ? (
                    <>
                      أضيفي{' '}
                      <strong>
                        {formatMoney(bagSummary.amountToFreeShipping)}
                      </strong>{' '}
                      إضافية للحصول على شحن مجاني.
                    </>
                  ) : (
                    <>
                      Add{' '}
                      <strong>
                        {formatMoney(bagSummary.amountToFreeShipping)}
                      </strong>{' '}
                      more for complimentary shipping.
                    </>
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="drawer-body">
          {orderReceipt ? (
            <div className="drawer-confirmed">
              <p className="editorial-kicker" style={{ marginBottom: 0 }}>
                {orderReceipt.isConfirmedStoreOrder
                  ? isAr
                    ? `تم تأكيد الطلب · #${orderReceipt.orderNumber}`
                    : `Order Confirmed · #${orderReceipt.orderNumber}`
                  : isAr
                    ? `ملخص الطلب · #${orderReceipt.orderNumber}`
                    : `Order Summary · #${orderReceipt.orderNumber}`}
              </p>
              <h3 className="drawer-confirmed-title">
                {orderReceipt.isConfirmedStoreOrder
                  ? isAr
                    ? 'شكراً لك! تم استلام طلبك بنجاح'
                    : 'Thank You! Order Confirmed'
                  : isAr
                    ? 'تم تجهيز الطلب'
                    : 'Order Prepared'}
              </h3>
              <p className="section-sub" style={{ marginTop: 0, fontSize: 14 }}>
                {isAr ? (
                  <>
                    {orderReceipt.customerName ? `${orderReceipt.customerName} — ` : ''}
                    {orderReceipt.itemCount} {pieceWord(orderReceipt.itemCount)}
                    {orderReceipt.governorateName
                      ? ` · التوصيل إلى ${orderReceipt.governorateName} (${formatMoney(orderReceipt.shippingFee ?? 0)})`
                      : ''}
                    . الإجمالي النهائي:{' '}
                    <strong className="tabular-nums">
                      {formatMoney(orderReceipt.totalPaid)}
                    </strong>
                    {orderReceipt.savedAmount > 0
                      ? ` (وفّرتِ ${formatMoney(orderReceipt.savedAmount)})`
                      : ''}
                    .
                  </>
                ) : (
                  <>
                    {orderReceipt.customerName ? `${orderReceipt.customerName} — ` : ''}
                    {orderReceipt.itemCount} {pieceWord(orderReceipt.itemCount)}
                    {orderReceipt.governorateName
                      ? ` · Delivery to ${orderReceipt.governorateName} (${formatMoney(orderReceipt.shippingFee ?? 0)})`
                      : ''}
                    . Grand total:{' '}
                    <strong className="tabular-nums">
                      {formatMoney(orderReceipt.totalPaid)}
                    </strong>
                    {orderReceipt.savedAmount > 0
                      ? ` (saved ${formatMoney(orderReceipt.savedAmount)})`
                      : ''}
                    .
                  </>
                )}
              </p>
              {orderReceipt.savedToFirebase && (
                <p
                  className="section-sub"
                  style={{
                    marginTop: 0,
                    fontSize: 12.5,
                    color: 'var(--gold-deep)',
                    fontWeight: 600,
                  }}
                >
                  {isAr
                    ? '✓ تم تسجيل الطلب في نظام المتجر (Cloud Firestore) وسيتم تجهيزه فوراً.'
                    : '✓ Order saved directly in Cloud Firestore for immediate processing.'}
                </p>
              )}
              {orderReceipt.whatsappHref ? (
                <a
                  href={orderReceipt.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-full"
                >
                  {isAr ? 'فتح رسالة واتساب' : 'Open WhatsApp Message'}
                </a>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    setInquiryMessage(orderReceipt.messageText.slice(0, 500));
                    setInquiryError(null);
                    setInquiryFeedback(null);
                    setOrderReceipt(null);
                    setDrawerOpen(false);
                    document
                      .getElementById('contact')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.setTimeout(() => {
                      contactSectionInputRef.current?.focus();
                    }, 350);
                  }}
                >
                  {isAr
                    ? 'إرسال تفاصيل الطلب عبر نموذج التواصل'
                    : 'Send Order via Inquiry Form'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-gold-outline btn-full"
                onClick={() => copyReceiptMessage(orderReceipt.messageText)}
              >
                {copiedMessage
                  ? isAr
                    ? 'تم نسخ ملخص الطلب'
                    : 'Order Summary Copied'
                  : isAr
                    ? 'نسخ ملخص الطلب'
                    : 'Copy Order Summary'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => {
                  setOrderReceipt(null);
                  setDrawerOpen(false);
                }}
              >
                {isAr ? 'متابعة التصفح' : 'Continue Browsing'}
              </button>
            </div>
          ) : bag.length === 0 ? (
            <div className="drawer-empty">
              <p>
                {isAr
                  ? 'حقيبة لافندر فيلدز فارغة حالياً.'
                  : 'Your Lavender Fields bag is currently empty.'}
              </p>
              <a
                href="#lookbook"
                className="btn btn-primary"
                onClick={() => setDrawerOpen(false)}
              >
                {isAr ? 'استكشفي المجموعة' : 'Explore the Collection'}
              </a>
            </div>
          ) : (
            <div>
              {bag.map((item, idx) => {
                const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
                if (!piece) return null;
                const color = COLOR_MAP[item.colorId] ?? COLOR_MAP[piece.defaultColor];
                const lineTotal = piece.price * item.qty;
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const colorTitle = isAr
                  ? (color?.arabicName ?? item.colorId)
                  : (color?.name ?? item.colorId);

                return (
                  <div
                    key={`${item.pieceId}-${item.colorId}-${item.size}`}
                    className="bag-item"
                  >
                    <div className="bag-item-thumb">
                      {(() => {
                        const bagCustom = customPhotos[piece.id];
                        const bagValidCustom =
                          bagCustom && isImageValidForPiece(piece, bagCustom)
                            ? bagCustom
                            : undefined;
                        const bagValidCanon =
                          piece.image && isImageValidForPiece(piece, piece.image)
                            ? piece.image
                            : undefined;
                        const bagThumb = bagValidCustom ?? bagValidCanon;
                        return bagThumb && !brokenImages[piece.id] ? (
                          <img
                            src={bagThumb}
                            alt={pieceTitle}
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span
                            className="bag-item-dot"
                            style={{
                              width: 28,
                              height: 28,
                              backgroundColor: color.hex,
                            }}
                          />
                        );
                      })()}
                    </div>

                    <div className="bag-item-info">
                      <div className="bag-item-top">
                        <h3 className="bag-item-name">{pieceTitle}</h3>
                        <span className="bag-item-line-price tabular-nums">
                          {formatMoney(lineTotal)}
                        </span>
                      </div>

                      <div className="bag-item-meta">
                        <span
                          className="bag-item-dot"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>
                          {isAr
                            ? `${colorTitle} · المقاس ${item.size} · ${formatMoney(piece.price)} للقطعة`
                            : `${colorTitle} · Size ${item.size} · ${formatMoney(piece.price)} each`}
                        </span>
                      </div>

                      <div className="bag-item-controls">
                        <div className="bag-qty-row">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={
                              isAr
                                ? `تقليل كمية ${pieceTitle}`
                                : `Decrease quantity of ${pieceTitle}`
                            }
                            onClick={() => updateBagQty(idx, -1)}
                          >
                            −
                          </button>
                          <span className="bag-qty tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={
                              isAr
                                ? `زيادة كمية ${pieceTitle}`
                                : `Increase quantity of ${pieceTitle}`
                            }
                            onClick={() => updateBagQty(idx, 1)}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="remove-item-btn"
                          onClick={() => removeBagItem(idx)}
                        >
                          {isAr ? 'إزالة' : 'Remove'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {bag.length > 0 && (
          <form
            className="drawer-footer tabular-nums"
            onSubmit={handleConfirmCartOrder}
            noValidate
          >
            <div className="drawer-summary-row">
              <span>
                {isAr
                  ? `المجموع الفرعي (${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)})`
                  : `Subtotal (${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)})`}
              </span>
              <span>{formatMoney(bagSummary.subtotal)}</span>
            </div>

            {bagSummary.discountRate > 0 && (
              <div className="drawer-summary-row is-discount">
                <span>
                  {isAr
                    ? `خصم باقة الكبسولة (${Math.round(bagSummary.discountRate * 100)}%)`
                    : `Capsule Bundle (${Math.round(bagSummary.discountRate * 100)}% off)`}
                </span>
                <span>−{formatMoney(bagSummary.discountAmount)}</span>
              </div>
            )}

            <div className="bag-gov-selector-row">
              <label htmlFor="bag-gov-select">
                {isAr ? 'اختر المحافظة لحساب التوصيل *' : 'Select Governorate for Delivery *'}
              </label>
              <select
                id="bag-gov-select"
                required
                value={selectedGovernorateId}
                onChange={(e) => {
                  setSelectedGovernorateId(e.target.value);
                  setCheckoutError(null);
                }}
              >
                <option value="">
                  {isAr ? '— اختر المحافظة لحساب التوصيل —' : '— Select Governorate —'}
                </option>
                {SYRIAN_GOVERNORATES.map((gov) => {
                  const rate = shippingRates.find((r) => r.id === gov.id);
                  const fee = rate?.feeUsd ?? gov.defaultShippingFeeUsd;
                  return (
                    <option key={gov.id} value={gov.id}>
                      {isAr
                        ? `${gov.nameAr} (${formatMoney(fee)})`
                        : `${gov.nameEn} (${formatMoney(fee)})`}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="drawer-summary-row">
              <span>
                {selectedShippingRate
                  ? isAr
                    ? `أجرة التوصيل (${selectedShippingRate.governorateNameAr})`
                    : `Delivery (${selectedShippingRate.governorateNameEn})`
                  : isAr
                    ? 'أجرة التوصيل'
                    : 'Delivery Fee'}
              </span>
              <span>
                {selectedShippingRate
                  ? formatMoney(bagSummary.shippingCost)
                  : isAr
                    ? 'اختر المحافظة'
                    : 'Select governorate'}
              </span>
            </div>

            <div className="drawer-total-row">
              <span>{isAr ? 'الإجمالي النهائي' : 'Grand Total'}</span>
              <span className="drawer-total-val">
                {formatMoney(bagSummary.finalTotal)}
              </span>
            </div>

            <div className="bag-checkout-form">
              <div className="bag-checkout-field">
                <label htmlFor="checkout-full-name">
                  {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                </label>
                <input
                  id="checkout-full-name"
                  type="text"
                  required
                  maxLength={160}
                  value={checkoutName}
                  onChange={(e) => {
                    setCheckoutName(e.target.value);
                    if (checkoutError) setCheckoutError(null);
                  }}
                  placeholder={isAr ? 'الاسم الثلاثي للزبون' : 'Customer full name'}
                />
              </div>

              <div className="bag-checkout-field">
                <label htmlFor="checkout-phone">
                  {isAr ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  dir="ltr"
                  required
                  maxLength={40}
                  value={checkoutPhone}
                  onChange={(e) => {
                    setCheckoutPhone(e.target.value);
                    if (checkoutError) setCheckoutError(null);
                  }}
                  placeholder="+963 9XX XXX XXX"
                />
              </div>

              <div className="bag-checkout-field">
                <label htmlFor="checkout-address">
                  {isAr ? 'العنوان التفصيلي *' : 'Detailed Address *'}
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  maxLength={300}
                  value={checkoutAddress}
                  onChange={(e) => {
                    setCheckoutAddress(e.target.value);
                    if (checkoutError) setCheckoutError(null);
                  }}
                  placeholder={
                    isAr
                      ? 'الحي، الشارع، البناء، أقرب علامة واضحة'
                      : 'District, street, building, nearest landmark'
                  }
                />
              </div>
            </div>

            {checkoutError && (
              <div className="bag-checkout-error" role="alert">
                {checkoutError}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={isSubmittingOrder}
            >
              {isSubmittingOrder
                ? isAr
                  ? 'جارٍ إرسال الطلب...'
                  : 'Confirming Order...'
                : isAr
                  ? 'تأكيد الطلب'
                  : 'Confirm Order'}
            </button>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-gold-outline btn-full"
                onClick={handleWhatsAppOrder}
              >
                {isAr ? 'إرسال الطلب عبر واتساب' : 'Send Order via WhatsApp'}
              </a>
            )}
          </form>
        )}
      </aside>

      {adminPinModalOpen && (
        <div
          className="admin-pin-backdrop"
          role="presentation"
          onClick={() => {
            clearAdminPinCloseTimer();
            setAdminPinModalOpen(false);
            setAdminPinError(null);
            setAdminPinSuccess(null);
          }}
        >
          <div
            className="admin-pin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-pin-title"
            dir={isAr ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-pin-header">
              <div className="admin-pin-heading">
                <span className="admin-pin-kicker">
                  {isAr ? 'باب دخول الإدارة · وصول خاص' : 'ADMIN GATEWAY · PRIVATE ACCESS'}
                </span>
                <h2 id="admin-pin-title" className="admin-pin-title">
                  {isAr ? 'تفعيل وضع الإدارة' : 'Admin Login'}
                </h2>
              </div>
              <button
                type="button"
                className="admin-pin-close-btn"
                aria-label={isAr ? 'إغلاق نافذة دخول الإدارة' : 'Close Admin PIN dialog'}
                onClick={() => {
                  clearAdminPinCloseTimer();
                  setAdminPinModalOpen(false);
                  setAdminPinError(null);
                  setAdminPinSuccess(null);
                }}
              >
                ✕
              </button>
            </div>

            <p className="admin-pin-desc">
              {isAr
                ? 'أدخلي رمز الدخول الافتراضي (LF2026) لفتح خريطة سلسلة التوريد، دليل الشركاء، إدارة المخزون، وإعدادات المتجر (رقم التواصل).'
                : 'Enter the Admin PIN (default: LF2026) to unlock the Supply Chain Map, partners directory, inventory controls, and Store Settings.'}
            </p>

            <form className="admin-pin-form" onSubmit={handleAdminPinSubmit}>
              <label htmlFor="lf-admin-pin-field" className="admin-pin-label">
                {isAr ? 'رمز الدخول السري (PIN)' : 'Admin PIN / Passcode'}
              </label>
              <div className="admin-pin-input-wrap">
                <input
                  ref={adminPinInputRef}
                  id="lf-admin-pin-field"
                  type={adminPinShow ? 'text' : 'password'}
                  inputMode="text"
                  autoComplete="current-password"
                  className={`admin-pin-input${adminPinError ? ' has-error' : ''}`}
                  value={adminPinInput}
                  placeholder="••••"
                  onChange={(e) => {
                    setAdminPinInput(e.target.value);
                    if (adminPinError) setAdminPinError(null);
                    if (adminPinSuccess) setAdminPinSuccess(null);
                  }}
                />
                <button
                  type="button"
                  className="admin-pin-eye-btn"
                  onClick={() => setAdminPinShow((prev) => !prev)}
                  aria-label={
                    adminPinShow
                      ? isAr
                        ? 'إخفاء الرمز'
                        : 'Hide PIN'
                      : isAr
                        ? 'إظهار الرمز'
                        : 'Show PIN'
                  }
                >
                  {adminPinShow ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'إظهار' : 'Show'}
                </button>
              </div>

              {adminPinError && (
                <p className="admin-pin-error" role="alert">
                  {adminPinError}
                </p>
              )}

              {adminPinSuccess && (
                <p className="admin-pin-success" role="status">
                  {adminPinSuccess}
                </p>
              )}

              <div className="admin-pin-actions">
                <button type="submit" className="btn btn-primary btn-full">
                  {isAr ? 'دخول وضع الإدارة' : 'Unlock Admin Mode'}
                </button>
                <button
                  type="button"
                  className="btn btn-gold-outline btn-full"
                  disabled={adminGoogleAuthBusy}
                  onClick={handleAdminGoogleLogin}
                >
                  {adminGoogleAuthBusy
                    ? isAr
                      ? 'جاري تسجيل الدخول بـ Google...'
                      : 'Signing in with Google...'
                    : isAr
                      ? 'تسجيل الدخول بـ Google (مزامنة سحابية)'
                      : 'Sign in with Google (Cloud Sync)'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => {
                    clearAdminPinCloseTimer();
                    setAdminPinModalOpen(false);
                    setAdminPinError(null);
                    setAdminPinSuccess(null);
                  }}
                >
                  {isAr ? 'البقاء في وضع الزبون' : 'Stay in Customer View'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {shareToastMsg && (
        <div className="share-toast-banner" role="status" aria-live="polite">
          <span>{shareToastMsg}</span>
          <button
            type="button"
            className="share-toast-close"
            aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss share confirmation'}
            onClick={() => setShareToastMsg(null)}
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
