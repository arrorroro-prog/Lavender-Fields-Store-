import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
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
import { fetchGoogleSheetsCatalog } from './data/sheetsCatalog';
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
import { AddModelModal } from './components/AddModelModal';
import { DesignersAtelierSection } from './components/DesignersAtelierSection';
import {
  createInitialErpCycles,
  DEFAULT_CONNECTORS_CONFIG,
  ERP_CONNECTORS_STORAGE_KEY,
  ERP_CYCLES_STORAGE_KEY,
  ErpConnectorConfig,
  ErpMonthCycle,
} from './data/erpSystem';
import {
  AdminModalTab,
  GoogleSheetsCatalogModal,
} from './components/GoogleSheetsCatalogModal';
import { LavenderStoriesSection } from './components/LavenderStoriesSection';
import { CommunityMapSection } from './components/CommunityMapSection';
import { CapsuleChallengeSection } from './components/CapsuleChallengeSection';
import {
  CommunityAuthPortalModal,
  PortalModalTab,
} from './components/CommunityAuthPortalModal';
import {
  capChatMessagesTo50,
  ChallengeSubmission,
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
  DEFAULT_SHIPPING_RATES,
  getGovernorateLabel,
  GOVERNORATE_BY_ID,
  GovernorateShippingRate,
  LF_COMMUNITY_DIR_KEY,
  LF_COMMUNITY_USERS_KEY,
  LF_SELECTED_GOV_KEY,
  LF_SHIPPING_RATES_KEY,
  PublicPartnerPin,
  PublicPartnerRole,
  SEED_PUBLIC_PARTNER_PINS,
  SYRIAN_GOVERNORATES,
  UserRole,
} from './data/communitySupplyChain';
import { subscribeFirebaseAuth } from './firebase/client';
import {
  deleteLiveMeetingFromFirestore,
  deleteProductFromFirestore,
  isStoreAdmin,
  loadChallengeSubmissionsFromFirestore,
  loadErpConnectorConfig,
  loadErpCyclesFromFirestore,
  loadFabricSupplyOffersFromFirestore,
  loadFirestoreCatalog,
  loadFirestoreDesigners,
  loadFirestoreStoreMeta,
  loadLiveMeetingsFromFirestore,
  loadMyCommunityProfile,
  loadShippingRatesFromFirestore,
  loadUserWishlist,
  loadVerifiedPublicDirectory,
  loadWorkshopRatingsFromFirestore,
  saveErpConnectorConfig,
  saveErpCycleToFirestore,
  saveFabricSupplyOfferToFirestore,
  saveLiveMeetingToFirestore,
  saveOrderToFirestore,
  saveUserWishlist,
  saveWorkshopRatingToFirestore,
  sendSupplyChatMessageToFirestore,
  submitDesignChallengeEntry,
  subscribeSupplyChatMessages,
  updateFabricOfferStatusInFirestore,
  upsertSingleProductInFirestore,
  voteForChallengeInFirestore,
} from './firebase/firestoreStore';

// Official Lavender Fields WhatsApp Business Contact
const WHATSAPP_NUMBER = '0982131554';
const WHATSAPP_E164 = '963982131554';
const TEL_E164 = '+963982131554';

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
  const [catalogPieces, setCatalogPieces] = useState<CapsulePiece[]>(CAPSULE_PIECES);
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('All');
  const [seasonFilter, setSeasonFilter] = useState<'all' | SeasonId>('all');
  const [occasionFilter, setOccasionFilter] = useState<'all' | OccasionId>('all');
  const [designerFilterId, setDesignerFilterId] = useState<string | null>(null);
  const [designers, setDesigners] = useState<DesignerProfile[]>(() => {
    try {
      const saved = window.localStorage.getItem(CUSTOM_DESIGNERS_STORAGE_KEY);
      if (!saved) return DEFAULT_DESIGNERS;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0
        ? (parsed as DesignerProfile[])
        : DEFAULT_DESIGNERS;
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
      return Array.isArray(parsed) ? (parsed as CapsulePiece[]) : [];
    } catch {
      return [];
    }
  });
  const [editedModels, setEditedModels] = useState<Record<string, CapsulePiece>>(() => {
    try {
      const saved = window.localStorage.getItem('lf_edited_models_v1');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object'
        ? (parsed as Record<string, CapsulePiece>)
        : {};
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
  const [adminStatusNote, setAdminStatusNote] = useState<string | null>(null);

  // RBAC Community Portal, Verified Map Directory & Dynamic Governorate Shipping Rates
  const [communityPortalOpen, setCommunityPortalOpen] = useState<boolean>(false);
  const [communityPortalTab, setCommunityPortalTab] = useState<PortalModalTab>('join');
  const [myCommunityProfile, setMyCommunityProfile] =
    useState<CommunityUserProfile | null>(null);
  const [localCommunityUsers, setLocalCommunityUsers] = useState<
    CommunityUserProfile[]
  >(() => {
    try {
      const saved = window.localStorage.getItem(LF_COMMUNITY_USERS_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? (parsed as CommunityUserProfile[]) : [];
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
        .filter((p) => p && p.isVerified)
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
      return saved && GOVERNORATE_BY_ID[saved] ? saved : 'latakia';
    } catch {
      return 'latakia';
    }
  });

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
  const [erpCycles, setErpCycles] = useState<ErpMonthCycle[]>(() => {
    try {
      const saved = window.localStorage.getItem(ERP_CYCLES_STORAGE_KEY);
      if (!saved) return createInitialErpCycles();
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0
        ? (parsed as ErpMonthCycle[])
        : createInitialErpCycles();
    } catch {
      return createInitialErpCycles();
    }
  });
  const [connectorConfig, setConnectorConfig] = useState<ErpConnectorConfig>(() => {
    try {
      const saved = window.localStorage.getItem(ERP_CONNECTORS_STORAGE_KEY);
      if (!saved) return DEFAULT_CONNECTORS_CONFIG;
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === 'object'
        ? ({ ...DEFAULT_CONNECTORS_CONFIG, ...parsed } as ErpConnectorConfig)
        : DEFAULT_CONNECTORS_CONFIG;
    } catch {
      return DEFAULT_CONNECTORS_CONFIG;
    }
  });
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
  const seasonsDropdownRef = useRef<HTMLDivElement | null>(null);
  const denimDropdownRef = useRef<HTMLDivElement | null>(null);
  const fabricsDropdownRef = useRef<HTMLDivElement | null>(null);
  const topsDropdownRef = useRef<HTMLDivElement | null>(null);
  const coatsDropdownRef = useRef<HTMLDivElement | null>(null);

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
        return saved ? (JSON.parse(saved) as Record<string, string>) : {};
      } catch {
        return {};
      }
    }
  );

  const handleCustomPhotoUpload = (
    targetId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      const photoUrl = result ?? URL.createObjectURL(file);
      setBrokenImages((prev) => ({ ...prev, [targetId]: false }));
      setCustomPhotos((prev) => {
        const next = { ...prev, [targetId]: photoUrl };
        try {
          window.localStorage.setItem(
            'lf_custom_photos_v1',
            JSON.stringify(next)
          );
        } catch {
          // Exceeded localStorage quota for large high-res photo; keep in-memory
        }
        return next;
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Shopping Bag state
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [orderReceipt, setOrderReceipt] = useState<OrderReceipt | null>(null);
  const [copiedMessage, setCopiedMessage] = useState<boolean>(false);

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

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) return;
    let active = true;
    isStoreAdmin(firebaseUser)
      .then((isAdm) => {
        if (!active || !isAdm) return;
        loadErpCyclesFromFirestore()
          .then((remoteCycles) => {
            if (active && remoteCycles && remoteCycles.length > 0) {
              setErpCycles(remoteCycles);
            }
          })
          .catch(() => {});
        loadErpConnectorConfig()
          .then((remoteCfg) => {
            if (active && remoteCfg) {
              setConnectorConfig(remoteCfg);
            }
          })
          .catch(() => {});
      })
      .catch(() => {});

    loadMyCommunityProfile(firebaseUser.uid)
      .then((prof) => {
        if (active && prof) {
          setMyCommunityProfile(prof);
        }
      })
      .catch(() => {});

    // Load role-gated Live Meetings, Fabric Supply Offers & Real-Time 50-Message Capped Chat
    let unsubChat: (() => void) | undefined;
    isStoreAdmin(firebaseUser)
      .then((isAdm) => {
        if (!active) return;
        const canAccessSupplyCollab = isAdm || myCommunityProfile?.verificationStatus === 'verified';
        if (!canAccessSupplyCollab) return;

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

        unsubChat = subscribeSupplyChatMessages((remoteMsgs) => {
          if (active && remoteMsgs.length > 0) {
            setSupplyChatMessages(capChatMessagesTo50(remoteMsgs));
          }
        });
      })
      .catch(() => {});

    return () => {
      active = false;
      if (unsubChat) unsubChat();
    };
  }, [authReady, firebaseUser, myCommunityProfile?.verificationStatus]);

  useEffect(() => {
    let disposed = false;
    let activeController: AbortController | null = null;
    let liveSheetApplied = false;
    let configuredSheetUrl: string | undefined;

    const applyPiecesWithSelections = (pieces: CapsulePiece[]) => {
      setCatalogPieces(pieces);
      setSelections((prev) => {
        const next = { ...prev };
        for (const piece of pieces) {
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

    const syncLiveSheet = () => {
      if (disposed) return;
      activeController?.abort();
      const ctrl = new AbortController();
      activeController = ctrl;
      fetchGoogleSheetsCatalog(ctrl.signal, configuredSheetUrl)
        .then((sheetPieces) => {
          if (disposed || !sheetPieces || sheetPieces.length === 0) return;
          liveSheetApplied = true;
          applyPiecesWithSelections(sheetPieces);
        })
        .catch(() => {
          // Keep Firestore catalog or built-in CAPSULE_PIECES seamlessly as fallback
        });
    };

    loadFirestoreCatalog()
      .then((cachedPieces) => {
        if (!disposed && !liveSheetApplied && cachedPieces && cachedPieces.length > 0) {
          applyPiecesWithSelections(cachedPieces);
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

    loadFirestoreStoreMeta()
      .then((meta) => {
        if (disposed) return;
        if (meta?.sheetUrl) {
          configuredSheetUrl = meta.sheetUrl;
        }
        syncLiveSheet();
      })
      .catch(() => {
        syncLiveSheet();
      });

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncLiveSheet();
      }
    };
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    const intervalId = window.setInterval(syncLiveSheet, 60_000);

    return () => {
      disposed = true;
      activeController?.abort();
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, []);

  const applyCatalogPieces = (pieces: CapsulePiece[]) => {
    setCatalogPieces(pieces);
    setSelections((prev) => {
      const next = { ...prev };
      for (const piece of pieces) {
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
    setCatalogPieces(CAPSULE_PIECES);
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

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ERP_CYCLES_STORAGE_KEY,
        JSON.stringify(erpCycles)
      );
    } catch {
      // Ignore storage quota
    }
  }, [erpCycles]);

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

  const handleUpdateErpCycle = (updated: ErpMonthCycle) => {
    setErpCycles((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (exists) {
        return prev.map((c) => (c.id === updated.id ? updated : c));
      }
      return [...prev, updated];
    });
    if (firebaseUser?.emailVerified) {
      saveErpCycleToFirestore(updated).catch(() => {});
    }
  };

  const handleResetErpCycles = () => {
    setErpCycles(createInitialErpCycles());
  };

  const handleSaveConnectorConfig = async (next: ErpConnectorConfig) => {
    setConnectorConfig(next);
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
    setMyCommunityProfile(profile);
    setLocalCommunityUsers((prev) => {
      const exists = prev.some((u) => u.uid === profile.uid);
      if (exists) {
        return prev.map((u) => (u.uid === profile.uid ? profile : u));
      }
      return [profile, ...prev];
    });
    if (profile.verificationStatus === 'verified' && profile.role !== 'super_admin') {
      setCommunityPins((prev) => {
        const pin: PublicPartnerPin = {
          id: profile.uid,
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
    const updatedPartner: CommunityUserProfile = {
      ...partner,
      role: resolvedRole,
      verificationStatus: nextStatus,
    };

    setLocalCommunityUsers((prev) => {
      const exists = prev.some((u) => u.uid === partner.uid);
      if (exists) {
        return prev.map((u) => (u.uid === partner.uid ? updatedPartner : u));
      }
      return [updatedPartner, ...prev];
    });

    if (myCommunityProfile?.uid === partner.uid) {
      setMyCommunityProfile(updatedPartner);
    }

    if (nextStatus === 'verified' && resolvedRole !== 'super_admin') {
      const newPin: PublicPartnerPin = {
        id: partner.uid,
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
      setCommunityPins((prev) => prev.filter((p) => p.id !== partner.uid));
    }
  };

  const handleUpdateShippingRate = async (updatedRate: GovernorateShippingRate) => {
    setShippingRates((prev) =>
      prev.map((r) => (r.id === updatedRate.id ? updatedRate : r))
    );
  };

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
    const newMsg: SupplyChatMessage = {
      id: `msg-${Date.now().toString(36)}`,
      channelId: 'supply-general',
      senderUid: firebaseUser?.uid ?? myCommunityProfile?.uid ?? 'local-user',
      senderName,
      senderRole,
      messageText: messageText.trim().slice(0, 500),
      createdAtMs: Date.now(),
    };
    setSupplyChatMessages((prev) => capChatMessagesTo50([...prev, newMsg]));
    if (firebaseUser?.emailVerified) {
      await sendSupplyChatMessageToFirestore({
        senderName,
        senderRole,
        messageText,
      }).catch(() => {});
    }
    return true;
  };

  useEffect(() => {
    if (!adminMode) {
      setPendingDeleteId(null);
      setQuickPriceId(null);
    }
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
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminMode((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        if (communityPortalOpen) {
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
    coatsDropdownOpen,
    communityPortalOpen,
    denimDropdownOpen,
    drawerOpen,
    fabricsDropdownOpen,
    quickViewPieceId,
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
    const saved = selections[piece.id];
    const defaultSize: SizeLabel = allowedSizes.includes('M')
      ? 'M'
      : allowedSizes[0] ?? 'M';
    if (!saved) {
      return { colorId: piece.defaultColor, size: defaultSize };
    }
    return {
      colorId: piece.availableColors.includes(saved.colorId)
        ? saved.colorId
        : piece.defaultColor,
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

    upsertSingleProductInFirestore(savedPiece).catch(() => {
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

    upsertSingleProductInFirestore(updatedPiece).catch(() => {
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

    deleteProductFromFirestore(pieceId).catch(() => {
      // Local deletion remains persistent cleanly
    });
  };

  const handleRestoreDeletedModels = () => {
    setDeletedModelIds([]);
    setPendingDeleteId(null);
    setAdminStatusNote(
      isAr ? 'تمت استعادة المنتجات المحذوفة' : 'Restored deleted catalog products'
    );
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

  const deletedIdSet = useMemo(() => new Set(deletedModelIds), [deletedModelIds]);

  const liveSheetByCode = useMemo(() => {
    const map = new Map<string, CapsulePiece>();
    for (const p of catalogPieces) {
      const codeKey = normalizeSkuCode(p.code);
      if (codeKey) map.set(codeKey, p);
    }
    return map;
  }, [catalogPieces]);

  const resolveEffectivePiece = (raw: CapsulePiece): CapsulePiece => {
    if (editedModels[raw.id]) return editedModels[raw.id];
    const codeKey = normalizeSkuCode(raw.code);
    const liveMatch = codeKey ? liveSheetByCode.get(codeKey) : undefined;
    if (liveMatch && liveMatch.price > 0 && liveMatch.price !== raw.price) {
      return { ...raw, price: liveMatch.price };
    }
    return raw;
  };

  const storeCollectionPieces = useMemo(() => {
    const seen = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [...customModels, ...catalogPieces]) {
      const p = resolveEffectivePiece(raw);
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

  const denimCatalogCombined = useMemo(() => {
    const seen = new Set<string>();
    const combined: CapsulePiece[] = [];
    for (const raw of [
      ...customModels.filter((item) => item.category === 'Denim'),
      ...catalogPieces.filter((item) => item.category === 'Denim'),
      ...DENIM_CATALOG_PIECES,
    ]) {
      const p = resolveEffectivePiece(raw);
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

  const fabricsCatalogCombined = useMemo(() => {
    const seen = new Set<string>();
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
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

  const topsCatalogCombined = useMemo(() => {
    const seen = new Set<string>();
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
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

  const coatsCatalogCombined = useMemo(() => {
    const seen = new Set<string>();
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
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

  const allPiecesForLookup = useMemo(() => {
    const seen = new Set<string>();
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
      if (!deletedIdSet.has(p.id) && !seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [catalogPieces, customModels, deletedIdSet, editedModels, liveSheetByCode]);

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

  const addItemsToBag = (itemsToAdd: { pieceId: string; colorId: ColorId; size: SizeLabel }[]) => {
    setOrderReceipt(null);
    setBag((prev) => {
      const next = [...prev];
      for (const entry of itemsToAdd) {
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
    setDrawerOpen(true);
  };

  const handleShopLook = (look: CuratedLook) => {
    const size = lookSizes[look.id] ?? 'M';
    addItemsToBag(
      look.items.map((it) => ({
        pieceId: it.pieceId,
        colorId: it.colorId,
        size,
      }))
    );
  };

  const handleAddFromQuickView = (pieceId: string) => {
    const piece = allPiecesForLookup.find((p) => p.id === pieceId);
    const cfg = selections[pieceId] ?? {
      colorId: piece?.defaultColor ?? 'pastel-lavender',
      size: 'M' as SizeLabel,
    };
    setQuickViewPieceId(null);
    setSizeGuideOpen(false);
    addItemsToBag([{ pieceId, colorId: cfg.colorId, size: cfg.size }]);
  };

  const handleAddCompleteCapsule = () => {
    addItemsToBag(
      catalogPieces.map((piece) => {
        const cfg = getPieceSelection(piece);
        return {
          pieceId: piece.id,
          colorId: cfg.colorId,
          size: cfg.size,
        };
      })
    );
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

  // Filtered & sorted capsule pieces for 3-column gallery
  const hasActiveFilters =
    activeFilter !== 'All' ||
    seasonFilter !== 'all' ||
    occasionFilter !== 'all' ||
    designerFilterId !== null ||
    priceSort !== 'featured' ||
    colorFilter !== 'all' ||
    fabricFilter !== 'all' ||
    showWishlistOnly;

  const isSmartCrossCatalogActive =
    activeFilter === 'All' &&
    (seasonFilter !== 'all' ||
      occasionFilter !== 'all' ||
      designerFilterId !== null);

  const sourceCatalogCount = isSmartCrossCatalogActive
    ? allPiecesForLookup.length
    : storeCollectionPieces.length;

  const visiblePieces = useMemo(() => {
    const sourceList =
      activeFilter === 'Denim'
        ? denimCatalogCombined
        : activeFilter === 'Fabric Trousers'
          ? fabricsCatalogCombined
          : activeFilter === 'Shirts & Blouses'
            ? topsCatalogCombined
            : activeFilter === 'Coats & Jackets'
              ? coatsCatalogCombined
              : isSmartCrossCatalogActive
                ? allPiecesForLookup
                : storeCollectionPieces;

    const filtered = sourceList.filter((piece) => {
      if (activeFilter !== 'All' && piece.category !== activeFilter) {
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
      for (const cid of piece.availableColors) {
        present.add(cid);
      }
    }
    return HOUSE_COLORS.filter((c) => present.has(c.id));
  }, [allPiecesForLookup]);

  const selectedShippingRate = useMemo(() => {
    return (
      shippingRates.find((r) => r.id === selectedGovernorateId) ??
      DEFAULT_SHIPPING_RATES[0]
    );
  }, [selectedGovernorateId, shippingRates]);

  // Bag totals & automatic bundle + dynamic governorate shipping math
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
    const qualifiesFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
    const governorateShippingFee =
      selectedShippingRate?.feeUsd ?? STANDARD_SHIPPING_FEE;
    const shippingCost =
      totalQty === 0 ? 0 : qualifiesFreeShipping ? 0 : governorateShippingFee;
    const finalTotal = Math.round((discountedSubtotal + shippingCost) * 100) / 100;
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
      qualifiesFreeShipping,
      shippingCost,
      governorateShippingFee,
      finalTotal,
      amountToFreeShipping,
    };
  }, [allPiecesForLookup, bag, selectedShippingRate?.feeUsd]);

  const whatsappOrderMessage = useMemo(() => {
    if (bag.length === 0) return '';

    const itemLinesEn = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}x ${piece.name} (${color.name}, Size ${item.size}) — ${formatMoney(lineTotal)}`;
      })
      .filter(Boolean)
      .join('\n');

    const itemLinesAr = bag
      .map((item) => {
        const piece = allPiecesForLookup.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}× ${piece.name} / ${piece.arabicName} (اللون: ${color.arabicName}، المقاس: ${item.size}) — ${formatMoney(lineTotal)}`;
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

    const govNameEn = selectedShippingRate?.governorateNameEn ?? 'Latakia';
    const govNameAr = selectedShippingRate?.governorateNameAr ?? 'اللاذقية';

    const shippingLineEn =
      bagSummary.shippingCost === 0
        ? `Delivery to ${govNameEn}: Complimentary (Free over $150)`
        : `Delivery to ${govNameEn}: ${formatMoney(bagSummary.shippingCost)}`;

    const shippingLineAr =
      bagSummary.shippingCost === 0
        ? `التوصيل إلى ${govNameAr}: مجاني (للطلبات فوق $150)`
        : `التوصيل إلى ${govNameAr}: ${formatMoney(bagSummary.shippingCost)}`;

    return [
      'LAVENDER FIELDS — Capsule Order',
      'Hello, I would like to complete my order:',
      '',
      itemLinesEn,
      '',
      `Subtotal (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'piece' : 'pieces'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineEn,
      shippingLineEn,
      `Final Total: ${formatMoney(bagSummary.finalTotal)}`,
      '',
      '---',
      '',
      'لافندر فيلدز — طلب مجموعة الكبسولة',
      'مرحباً، أود إتمام طلبي التالي:',
      '',
      itemLinesAr,
      '',
      `المجموع الفرعي (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'قطعة' : 'قطع'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineAr,
      shippingLineAr,
      `الإجمالي النهائي: ${formatMoney(bagSummary.finalTotal)}`,
    ].join('\n');
  }, [allPiecesForLookup, bag, bagSummary, selectedShippingRate]);

  const whatsappHref = useMemo(() => {
    return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(whatsappOrderMessage)}`;
  }, [whatsappOrderMessage]);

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

    if (firebaseUser?.uid && firebaseUser.emailVerified && snapshotItems.length > 0) {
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

  const fullCapsuleBaseTotal = catalogPieces.reduce(
    (sum, p) => sum + p.price,
    0
  );
  const fullCapsuleDiscountedTotal = Math.round(fullCapsuleBaseTotal * 0.8);
  const bundleProgressPct = Math.min(100, (bagSummary.totalQty / 4) * 100);

  const buildPieceWhatsappHref = (
    piece: CapsulePiece,
    sel: PieceSelection
  ): string => {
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
    return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(message)}`;
  };

  const directWhatsappInquiryHref = useMemo(() => {
    const text = isAr
      ? 'مرحباً بوتيك لافندر فيلدز (Lavender Fields)، أرغب بالاستفسار عن التشكيلة الشتوية.'
      : 'Hello Lavender Fields Boutique, I would like to inquire about the Winter Collection.';
    return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(text)}`;
  }, [isAr]);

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
      {/* TOP BAR CONTRACT: 3 Zones */}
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
            <a href="#hero" className="nav-link">
              {isAr ? 'الرئيسية' : 'Home'}
            </a>
            <a href="#collection" className="nav-link">
              {isAr ? 'التشكيلة الشتوية' : 'Winter Collection'}
            </a>

            <div
              ref={seasonsDropdownRef}
              className="nav-dropdown-wrap"
              onMouseEnter={() => setSeasonsDropdownOpen(true)}
              onMouseLeave={() => setSeasonsDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger${seasonsDropdownOpen ? ' is-open' : ''}`}
                aria-expanded={seasonsDropdownOpen}
                aria-haspopup="true"
                onClick={() => setSeasonsDropdownOpen((prev) => !prev)}
              >
                <span>{isAr ? 'المواسم والمناسبات' : 'Seasons & Occasions'}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {seasonsDropdownOpen && (
                <div
                  className="nav-dropdown-panel is-seasons"
                  role="menu"
                  aria-label={
                    isAr
                      ? 'المواسم الأربعة والمناسبات الخاصة'
                      : 'Seasons and Occasions navigation'
                  }
                >
                  <div className="nav-seasons-grid">
                    <div className="nav-seasons-col">
                      <span className="nav-seasons-heading">
                        {isAr ? 'أولاً: المواسم الأربعة' : 'Four Seasons'}
                      </span>
                      <div className="nav-season-list">
                        {SEASON_OPTIONS.map((seasonItem) => (
                          <button
                            key={seasonItem.id}
                            type="button"
                            className={`nav-season-btn${
                              seasonItem.isActiveNow ? ' is-featured-now' : ''
                            }`}
                            onClick={() => navigateToSeason(seasonItem.id)}
                          >
                            <div className="nav-season-title-row">
                              <strong>
                                {isAr ? seasonItem.ar : seasonItem.en}
                              </strong>
                              {seasonItem.isActiveNow && (
                                <span className="nav-season-status">
                                  {isAr
                                    ? seasonItem.arBadge
                                    : seasonItem.enBadge}
                                </span>
                              )}
                            </div>
                            <span className="nav-season-desc">
                              {isAr
                                ? seasonItem.arSubtitle
                                : seasonItem.enSubtitle}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="nav-seasons-col is-occasions">
                      <div>
                        <span className="nav-seasons-heading">
                          {isAr ? 'ثانياً: المناسبات الخاصة' : 'Special Occasions'}
                        </span>
                        <div className="nav-season-list" style={{ marginTop: 10 }}>
                          {OCCASION_OPTIONS.map((occ) => (
                            <button
                              key={occ.id}
                              type="button"
                              className="nav-season-btn"
                              onClick={() => navigateToOccasion(occ.id)}
                            >
                              <div className="nav-season-title-row">
                                <strong>{isAr ? occ.ar : occ.en}</strong>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="nav-dropdown-all-btn"
                        onClick={() => navigateToSeason('winter')}
                      >
                        {isAr
                          ? 'تسوّقي تشكيلة الشتاء النشطة الآن'
                          : 'Shop Active Winter Collection'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={denimDropdownRef}
              className="nav-dropdown-wrap"
              onMouseEnter={() => setDenimDropdownOpen(true)}
              onMouseLeave={() => setDenimDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger${denimDropdownOpen ? ' is-open' : ''}`}
                aria-expanded={denimDropdownOpen}
                aria-haspopup="true"
                onClick={() => setDenimDropdownOpen((prev) => !prev)}
              >
                <span>{isAr ? 'الجينز' : 'Denim'}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {denimDropdownOpen && (
                <div
                  className="nav-dropdown-panel"
                  role="menu"
                  aria-label={isAr ? 'أقسام الجينز' : 'Denim sub-sections'}
                >
                  <div className="nav-dropdown-cols">
                    <div className="nav-dropdown-col">
                      <button
                        type="button"
                        className="nav-dropdown-sublink"
                        onClick={() => navigateToDenim('jeans', 'all')}
                      >
                        <strong>{DENIM_SUBCATEGORY_LABELS.jeans[lang]}</strong>
                        <span>
                          {isAr ? '10 قصّات مودرن متوفرة' : '10 signature cuts'}
                        </span>
                      </button>

                      <div className="nav-cuts-grid">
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
                    </div>

                    <div className="nav-dropdown-col is-narrow">
                      <button
                        type="button"
                        className="nav-dropdown-sublink"
                        onClick={() => navigateToDenim('denim-skirts', 'all')}
                      >
                        <strong>
                          {DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang]}
                        </strong>
                        <span>
                          {isAr
                            ? 'تنانير ميدي وماكسي كلوش'
                            : 'Midi & flared maxi skirts'}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="nav-dropdown-all-btn"
                        onClick={() => navigateToDenim('all', 'all')}
                      >
                        {isAr ? 'عرض جميع موديلات الجينز' : 'View All Denim Pieces'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={fabricsDropdownRef}
              className="nav-dropdown-wrap"
              onMouseEnter={() => setFabricsDropdownOpen(true)}
              onMouseLeave={() => setFabricsDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger${fabricsDropdownOpen ? ' is-open' : ''}`}
                aria-expanded={fabricsDropdownOpen}
                aria-haspopup="true"
                onClick={() => setFabricsDropdownOpen((prev) => !prev)}
              >
                <span>{isAr ? 'الأقمشة' : 'Fabrics'}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {fabricsDropdownOpen && (
                <div
                  className="nav-dropdown-panel is-fabrics"
                  role="menu"
                  aria-label={
                    isAr
                      ? 'بناطيل حسب نوع القماش'
                      : 'Trousers by Fabric subsections'
                  }
                >
                  <div className="nav-fabrics-panel-inner">
                    <button
                      type="button"
                      className="nav-dropdown-sublink"
                      onClick={() => navigateToFabric('all')}
                    >
                      <strong>
                        {isAr
                          ? 'بناطيل حسب نوع القماش'
                          : 'Trousers by Fabric'}
                      </strong>
                      <span>
                        {isAr
                          ? '10 أقمشة شتوية فاخرة معتمدة عالمياً'
                          : '10 signature winter trouser fabrics'}
                      </span>
                    </button>

                    <div className="nav-cuts-grid">
                      {FABRIC_TROUSER_TYPES.map((fab) => (
                        <button
                          key={fab.id}
                          type="button"
                          className="nav-cut-btn"
                          onClick={() => navigateToFabric(fab.id)}
                          title={isAr ? fab.arDesc : fab.enDesc}
                        >
                          {isAr ? fab.ar : `${fab.en} (${fab.ar.split(' (')[0]})`}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="nav-dropdown-all-btn"
                      onClick={() => navigateToFabric('all')}
                    >
                      {isAr
                        ? 'عرض جميع بناطيل الأقمشة الشتوية'
                        : 'View All Fabric Trousers'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={topsDropdownRef}
              className="nav-dropdown-wrap"
              onMouseEnter={() => setTopsDropdownOpen(true)}
              onMouseLeave={() => setTopsDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger${topsDropdownOpen ? ' is-open' : ''}`}
                aria-expanded={topsDropdownOpen}
                aria-haspopup="true"
                onClick={() => setTopsDropdownOpen((prev) => !prev)}
              >
                <span>{isAr ? 'البلوز والكنزات' : 'Tops & Blouses'}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {topsDropdownOpen && (
                <div
                  className="nav-dropdown-panel is-tops"
                  role="menu"
                  aria-label={
                    isAr
                      ? 'أقسام البلوز والكنزات العشرة'
                      : 'Tops & Blouses subcategories'
                  }
                >
                  <div className="nav-fabrics-panel-inner">
                    <button
                      type="button"
                      className="nav-dropdown-sublink"
                      onClick={() => navigateToTop('all')}
                    >
                      <strong>
                        {isAr ? 'البلوز والكنزات' : 'Tops & Blouses'}
                      </strong>
                      <span>
                        {isAr
                          ? '10 تصنيفات شتوية عالمية من الكنزات والبلوزات'
                          : '10 curated knitwear, shirts & satin evening styles'}
                      </span>
                    </button>

                    <div className="nav-cuts-grid">
                      {TOPS_SUBCATEGORIES.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          className="nav-cut-btn"
                          onClick={() => navigateToTop(sub.id)}
                          title={isAr ? sub.arDesc : sub.enDesc}
                        >
                          {isAr ? sub.ar : `${sub.en} (${sub.ar.split(' (')[0]})`}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="nav-dropdown-all-btn"
                      onClick={() => navigateToTop('all')}
                    >
                      {isAr
                        ? 'عرض جميع البلوز والكنزات الشتوية'
                        : 'View All Tops & Blouses'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={coatsDropdownRef}
              className="nav-dropdown-wrap"
              onMouseEnter={() => setCoatsDropdownOpen(true)}
              onMouseLeave={() => setCoatsDropdownOpen(false)}
            >
              <button
                type="button"
                className={`nav-link nav-dropdown-trigger${coatsDropdownOpen ? ' is-open' : ''}`}
                aria-expanded={coatsDropdownOpen}
                aria-haspopup="true"
                onClick={() => setCoatsDropdownOpen((prev) => !prev)}
              >
                <span>{isAr ? 'المعاطف والجاكيتات' : 'Coats & Jackets'}</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {coatsDropdownOpen && (
                <div
                  className="nav-dropdown-panel is-coats"
                  role="menu"
                  aria-label={
                    isAr
                      ? 'أقسام المعاطف والجاكيتات العشرة'
                      : 'Coats & Jackets subcategories'
                  }
                >
                  <div className="nav-fabrics-panel-inner">
                    <button
                      type="button"
                      className="nav-dropdown-sublink"
                      onClick={() => navigateToCoat('all')}
                    >
                      <strong>
                        {isAr ? 'المعاطف والجاكيتات' : 'Coats & Jackets'}
                      </strong>
                      <span>
                        {isAr
                          ? '10 تصنيفات شتوية عالمية من المعاطف والجاكيتات'
                          : '10 signature wool overcoats, trenches, blazers & puffers'}
                      </span>
                    </button>

                    <div className="nav-cuts-grid">
                      {COAT_SUBCATEGORIES.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          className="nav-cut-btn"
                          onClick={() => navigateToCoat(sub.id)}
                          title={isAr ? sub.arDesc : sub.enDesc}
                        >
                          {isAr ? sub.ar : `${sub.en} (${sub.ar.split(' (')[0]})`}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="nav-dropdown-all-btn"
                      onClick={() => navigateToCoat('all')}
                    >
                      {isAr
                        ? 'عرض جميع المعاطف والجاكيتات الشتوية'
                        : 'View All Coats & Jackets'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <a href="#designers-atelier" className="nav-link">
              {isAr ? 'المصممين والتصاميم' : 'Designers & Atelier'}
            </a>
            <a href="#capsule-challenge" className="nav-link">
              {isAr ? 'تحدي الكبسولة' : 'Challenge'}
            </a>
            <a href="#community-map" className="nav-link">
              {isAr ? 'خريطة المجتمع' : 'Community Map'}
            </a>
            <a href="#boutique-story" className="nav-link">
              {isAr ? 'قصة البوتيك' : 'Boutique Story'}
            </a>
            <a href="#contact" className="nav-link">
              {isAr ? 'تواصل معنا' : 'Contact Us'}
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="join-community-nav-btn"
              onClick={() => {
                setCommunityPortalTab('join');
                setCommunityPortalOpen(true);
              }}
            >
              {isAr ? 'شارك معنا / انضم للمجتمع' : 'Join Community'}
            </button>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={
                isDark
                  ? isAr
                    ? 'التبديل إلى الوضع النهاري الدافئ'
                    : 'Switch to Warm Ivory Day Mode'
                  : isAr
                    ? 'التبديل إلى الوضع الليلي الفاخر'
                    : 'Switch to Luxury Obsidian Dark Mode'
              }
              title={
                isDark
                  ? isAr
                    ? 'الوضع النهاري الدافئ'
                    : 'Warm Ivory Mode'
                  : isAr
                    ? 'الوضع الليلي الفاخر'
                    : 'Luxury Dark Mode'
              }
            >
              {isDark ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="4"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span className="theme-toggle-label">
                {isDark
                  ? isAr
                    ? 'نهاري'
                    : 'Light'
                  : isAr
                    ? 'ليلي'
                    : 'Dark'}
              </span>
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
                English
              </span>
            </button>

            <button
              type="button"
              className="bag-cta-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={
                isAr
                  ? `فتح حقيبة التسوق، ${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)}`
                  : `Open shopping bag, ${bagSummary.totalQty} items`
              }
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 7h12l1.2 13H4.8L6 7Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 7V5.5a3 3 0 0 1 6 0V7"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span>{isAr ? 'الحقيبة' : 'Bag'}</span>
              <span className="bag-cta-count tabular-nums">
                ({bagSummary.totalQty})
              </span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-expanded={mobileNavOpen}
              aria-label={isAr ? 'فتح قائمة التنقل' : 'Toggle navigation menu'}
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
                  d={mobileNavOpen ? 'M18 6L6 18M6 6l12 12' : 'M4 7h16M4 12h16M4 17h16'}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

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
            {isAr ? 'شارك معنا / انضم للمجتمع' : 'Join Our Community'}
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

      <main>
        {/* 1) LUXURY EDITORIAL BENTO HERO SECTION */}
        <section id="hero" className="hero-banner">
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-bento-grid">
            {/* Primary Featured Bento Block: Seasonal Winter Capsule & Flagship Showcase */}
            <div className="hero-bento-main">
              <div className="hero-editorial-copy">
                <div className="hero-serif-logo">
                  {isAr ? 'لافندر فيلدز' : 'LAVENDER FIELDS'}
                </div>
                <p className="hero-slogan">{BRAND_TAGLINE.combined}</p>
                <h1 className="hero-title">
                  {isAr
                    ? 'بوتيك الأزياء النسائية الفاخرة'
                    : 'Luxury Women’s Winter Boutique'}
                </h1>
                <p className="hero-sub">
                  {isAr
                    ? 'تشكيلة شتوية حصرية من الجوخ الفاخر، والمخمل، والحرير بخطوط عاجية دافئة ولمسات برونزية وذهبية. تسوّقي أحدث الموديلات المصممة لترافق كل فصل من حكايتكِ.'
                    : 'An exclusive winter capsule tailored in fine wool broadcloth, velvet, and silk in warm ivory, lavender silk, bronze, and gold — designed for every chapter of your story.'}
                </p>

                <div className="hero-actions">
                  <a href="#collection" className="btn btn-primary">
                    {isAr ? 'تسوّقي التشكيلة الشتوية' : 'Shop Winter Collection'}
                  </a>
                  <a href="#our-philosophy" className="btn btn-secondary">
                    {isAr ? 'فلسفة لافندر' : 'Our Philosophy'}
                  </a>
                </div>

                <div className="hero-contact-strip">
                  <span>
                    {isAr
                      ? 'الخط المباشر للبوتيك:'
                      : 'Direct Boutique Line:'}
                  </span>
                  <a href={`tel:${TEL_E164}`} className="hero-phone-link">
                    <svg
                      width="15"
                      height="15"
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
                    <span>{WHATSAPP_NUMBER}</span>
                  </a>
                </div>
              </div>

              <div className="hero-showcase-frame">
                {!brokenImages['hero'] ? (
                  <img
                    src={HERO_STOREFRONT_IMAGE}
                    alt={
                      isAr
                        ? 'واجهة بوتيك لافندر فيلدز للأزياء النسائية الفاخرة بالحجر العاجي والبيج الكريمي مع لمسات البرونز والذهب'
                        : 'Lavender Fields luxury women’s boutique storefront in warm ivory travertine stone, creamy plaster, brushed bronze and champagne gold'
                    }
                    className="hero-showcase-img"
                    style={{ objectPosition: 'center center' }}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, hero: true }))
                    }
                  />
                ) : (
                  <AtelierGarmentPlate
                    variant="solace"
                    colorId="warm-beige"
                    code="LF-BOUTIQUE"
                    title={
                      isAr
                        ? 'بوتيك لافندر فيلدز — أناقة في كل تفصيل'
                        : 'Lavender Fields — Elegance in Every Detail'
                    }
                    weightLabel={
                      isAr ? 'أزياء نسائية فاخرة' : 'Luxury Women’s Atelier'
                    }
                    lang={lang}
                  />
                )}
                <div className="hero-frame-caption">
                  <span>
                    <strong>LAVENDER FIELDS</strong> ·{' '}
                    {isAr ? 'مجموعة شتاء 2026' : 'Winter Capsule 2026'}
                  </span>
                  <a href={`tel:${TEL_E164}`}>{WHATSAPP_NUMBER}</a>
                </div>
              </div>
            </div>

            {/* Interactive Bento Side Rail with Live Platform Stats */}
            <div className="hero-bento-rail">
              <button
                type="button"
                className="hero-bento-card"
                onClick={() =>
                  document
                    .getElementById('community-map')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <div className="hero-bento-card-head">
                  <div>
                    <span className="hero-bento-kicker">
                      {isAr ? 'شبكة الإنتاج والتوريد' : 'LIVE SUPPLY NETWORK'}
                    </span>
                    <h2 className="hero-bento-title">
                      {isAr ? 'خريطة المشاغل والتجار' : 'Workshops & Fabric Map'}
                    </h2>
                  </div>
                  <span className="hero-bento-icon" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 21s-6-5.33-6-11a6 6 0 1 1 12 0c0 5.67-6 11-6 11Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                      <circle
                        cx="12"
                        cy="10"
                        r="2.2"
                        stroke="currentColor"
                        strokeWidth="1.7"
                      />
                    </svg>
                  </span>
                </div>

                <div className="hero-bento-stats-row">
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      {bentoPlatformStats.verifiedPartnersTotal}
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'شريك ومشغل موثّق' : 'Verified Partners'}
                    </span>
                  </div>
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      {bentoPlatformStats.verifiedWorkshopsCount} /{' '}
                      {bentoPlatformStats.verifiedMerchantsCount}
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'مشاغل · تجار أقمشة' : 'Workshops · Merchants'}
                    </span>
                  </div>
                </div>

                <div className="hero-bento-foot">
                  <span className="hero-bento-meta-sub">
                    {isAr
                      ? 'تغطية 14 محافظة سورية'
                      : '14 Syrian Governorates'}
                  </span>
                  <span>{isAr ? 'استكشفي الخريطة ←' : 'Explore Map →'}</span>
                </div>
              </button>

              <button
                type="button"
                className="hero-bento-card is-accent-lavender"
                onClick={() =>
                  document
                    .getElementById('capsule-challenge')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <div className="hero-bento-card-head">
                  <div>
                    <span className="hero-bento-kicker">
                      {isAr ? 'التفاعل التنافسي والمواهب' : 'DESIGNER ARENA'}
                    </span>
                    <h2 className="hero-bento-title">
                      {isAr ? 'تحدي المصممين' : 'Capsule Challenge'}
                    </h2>
                  </div>
                  <span className="hero-bento-icon" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 3l2.4 4.86L20 8.67l-4 3.9.94 5.51L12 15.48l-4.94 2.6.94-5.51-4-3.9 5.6-.81L12 3Z"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </div>

                <div className="hero-bento-stats-row">
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      {bentoPlatformStats.totalChallengeVotes}
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'أصوات الجمهور النشطة' : 'Public Votes Cast'}
                    </span>
                  </div>
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      {bentoPlatformStats.fastestWorkshopDays}d
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'أسرع تنفيذ: ' : 'Top Speed: '}
                      {bentoPlatformStats.fastestWorkshopName}
                    </span>
                  </div>
                </div>

                <div className="hero-bento-foot">
                  <span className="hero-bento-meta-sub">
                    {isAr ? 'المتصدر: ' : 'Leading: '}
                    {bentoPlatformStats.topChallengeTitle}
                  </span>
                  <span>{isAr ? 'صوّتي الآن ←' : 'Vote Now →'}</span>
                </div>
              </button>

              <button
                type="button"
                className="hero-bento-card"
                onClick={() =>
                  document
                    .getElementById('collection')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <div className="hero-bento-card-head">
                  <div>
                    <span className="hero-bento-kicker">
                      {isAr ? 'امتيازات البوتيك والكبسولة' : 'ATELIER CAPSULE'}
                    </span>
                    <h2 className="hero-bento-title">
                      {isAr ? 'باقة التشكيلة الكاملة' : 'Curated Collection'}
                    </h2>
                  </div>
                  <span className="hero-bento-icon" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M6 7h12l1.2 13H4.8L6 7Z"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 7V5.5a3 3 0 0 1 6 0V7"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </div>

                <div className="hero-bento-stats-row">
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      {bentoPlatformStats.totalCatalogCount}
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'موديل متاح في المعرض' : 'Boutique Pieces'}
                    </span>
                  </div>
                  <div className="hero-bento-stat">
                    <span className="hero-bento-stat-val tabular-nums">
                      20%
                    </span>
                    <span className="hero-bento-stat-label">
                      {isAr ? 'خصم باقة 4+ قطع' : 'Bundle Savings (4+)'}
                    </span>
                  </div>
                </div>

                <div className="hero-bento-foot">
                  <span className="hero-bento-meta-sub">
                    {isAr
                      ? 'شحن مجاني فوق $150'
                      : 'Free shipping $150+'}
                  </span>
                  <span>{isAr ? 'تصفّحي المعرض ←' : 'Browse Gallery →'}</span>
                </div>
              </button>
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
                    <div className="occasion-card-scrim" aria-hidden="true" />
                    <h3 className="occasion-card-overlay-title">
                      {isAr ? occ.arShort : occ.enShort}
                    </h3>
                  </div>

                  <div className="occasion-card-body">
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
                    const piece =
                      catalogPieces.find((p) => p.id === item.pieceId) ??
                      CAPSULE_PIECES.find((p) => p.id === item.pieceId);
                    if (!piece) return null;
                    return {
                      piece,
                      color: COLOR_MAP[item.colorId],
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
                  ? `تصفّحي أقسام البوتيك حسب الموسم والمناسبة ونوع القطعة واختاري اللون والمقاس مباشرة على البطاقة (${visiblePieces.length} من ${sourceCatalogCount} موديلات).`
                  : `Filter simultaneously by season, occasion, and garment category, then select your shade & size directly on each card (${visiblePieces.length} of ${sourceCatalogCount} models).`}
              </p>
            </div>

            {/* Smart Simultaneous Season & Occasion Filter Matrix */}
            <div
              className="smart-filter-matrix"
              role="region"
              aria-label={
                isAr
                  ? 'فلترة ذكية حسب الموسم والمناسبة'
                  : 'Smart Season and Occasion filters'
              }
            >
              <div className="smart-filter-row">
                <span className="smart-filter-label">
                  {isAr ? 'الموسم:' : 'Season:'}
                </span>
                <div className="smart-filter-buttons" role="group">
                  <button
                    type="button"
                    aria-pressed={seasonFilter === 'all'}
                    className={`smart-filter-btn${seasonFilter === 'all' ? ' is-active' : ''}`}
                    onClick={() => setSeasonFilter('all')}
                  >
                    {isAr ? 'جميع المواسم' : 'All Seasons'}
                  </button>
                  {SEASON_OPTIONS.map((seasonItem) => {
                    const isSelected = seasonFilter === seasonItem.id;
                    return (
                      <button
                        key={seasonItem.id}
                        type="button"
                        aria-pressed={isSelected}
                        className={`smart-filter-btn${
                          seasonItem.isActiveNow ? ' is-featured-season' : ''
                        }${isSelected ? ' is-active' : ''}`}
                        onClick={() =>
                          setSeasonFilter((prev) =>
                            prev === seasonItem.id ? 'all' : seasonItem.id
                          )
                        }
                      >
                        <span>
                          {isAr
                            ? seasonItem.ar.split(' (')[0]
                            : seasonItem.en}
                        </span>
                        {seasonItem.isActiveNow && (
                          <span className="smart-filter-active-note">
                            {isAr ? '· نشطة الآن' : '· Active'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="smart-filter-row">
                <span className="smart-filter-label">
                  {isAr ? 'المناسبة:' : 'Occasion:'}
                </span>
                <div className="smart-filter-buttons" role="group">
                  <button
                    type="button"
                    aria-pressed={occasionFilter === 'all'}
                    className={`smart-filter-btn${occasionFilter === 'all' ? ' is-active' : ''}`}
                    onClick={() => setOccasionFilter('all')}
                  >
                    {isAr ? 'جميع المناسبات' : 'All Occasions'}
                  </button>
                  {OCCASION_OPTIONS.map((occ) => {
                    const isSelected = occasionFilter === occ.id;
                    return (
                      <button
                        key={occ.id}
                        type="button"
                        aria-pressed={isSelected}
                        className={`smart-filter-btn${isSelected ? ' is-active' : ''}`}
                        onClick={() =>
                          setOccasionFilter((prev) =>
                            prev === occ.id ? 'all' : occ.id
                          )
                        }
                      >
                        {isAr ? occ.arShort : occ.enShort}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="category-tabs-wrap">
              <div
                className="filter-tabs"
                role="tablist"
                aria-label={
                  isAr
                    ? 'أقسام بوتيك لافندر فيلدز'
                    : 'Filter collection by boutique category'
                }
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const isActive = activeFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`filter-tab-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveFilter(cat)}
                    >
                      {CATEGORY_LABELS[cat][lang]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bundle Tier Progress Bar */}
            <div id="bundle-offer" className="bundle-status-bar">
              <div className="bundle-tiers-list">
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 2 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  {isAr ? 'قطعتان · خصم 10%' : '2 pieces · 10% off'}
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 3 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  {isAr ? '3 قطع · خصم 15%' : '3 pieces · 15% off'}
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 4 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  {isAr ? '4+ قطع · خصم 20%' : '4+ pieces · 20% off'}
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.qualifiesFreeShipping ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  {isAr ? 'شحن مجاني +$150' : 'Free shipping $150+'}
                </span>
              </div>

              <div className="bundle-status-summary tabular-nums">
                {bagSummary.totalQty === 0 ? (
                  <span>
                    {isAr
                      ? 'اضغطي على أي قطعة لاختيار اللون والمقاس'
                      : 'Click any piece to select color & size'}
                  </span>
                ) : (
                  <span>
                    {isAr
                      ? `${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)} في الحقيبة${
                          bagSummary.discountRate > 0
                            ? ` · خصم ${Math.round(bagSummary.discountRate * 100)}%`
                            : ''
                        }`
                      : `${bagSummary.totalQty} ${pieceWord(bagSummary.totalQty)} in bag${
                          bagSummary.discountRate > 0
                            ? ` · ${Math.round(bagSummary.discountRate * 100)}% off`
                            : ''
                        }`}
                  </span>
                )}
                <button
                  type="button"
                  className="bundle-status-link"
                  onClick={() => setDrawerOpen(true)}
                >
                  {isAr ? 'عرض الحقيبة' : 'Open Bag'}
                </button>
              </div>
            </div>

            {/* Filter & Sort Bar (Price, Color, Fabric, Wishlist) */}
            <div
              className="gallery-filter-bar"
              role="region"
              aria-label={
                isAr
                  ? 'تصفية وترتيب المنتجات'
                  : 'Filter and sort collection pieces'
              }
            >
              <div className="gallery-filter-controls">
                <div className="filter-control-item">
                  <label htmlFor="lf-price-sort" className="filter-control-label">
                    {isAr ? 'الترتيب حسب السعر' : 'Sort by Price'}
                  </label>
                  <select
                    id="lf-price-sort"
                    className="filter-select"
                    value={priceSort}
                    onChange={(e) =>
                      setPriceSort(
                        e.target.value as 'featured' | 'price-asc' | 'price-desc'
                      )
                    }
                  >
                    <option value="featured">
                      {isAr ? 'الترتيب المميّز' : 'Featured'}
                    </option>
                    <option value="price-asc">
                      {isAr ? 'من الأقل إلى الأعلى' : 'Price: Low to High'}
                    </option>
                    <option value="price-desc">
                      {isAr ? 'من الأعلى إلى الأقل' : 'Price: High to Low'}
                    </option>
                  </select>
                </div>

                <div className="filter-control-item">
                  <label htmlFor="lf-fabric-filter" className="filter-control-label">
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
                    {(Object.keys(FABRIC_LABELS) as FabricType[]).map((key) => (
                      <option key={key} value={key}>
                        {FABRIC_LABELS[key][lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="filter-control-item">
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
              </div>

              <div className="gallery-filter-right">
                {adminMode && (
                  <button
                    type="button"
                    className="add-model-trigger-btn"
                    onClick={() => openAddModelModal()}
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
                    <span>{isAr ? '+ إضافة موديل جديد' : '+ Add New Model'}</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`wishlist-filter-btn${
                    showWishlistOnly ? ' is-active' : ''
                  }`}
                  aria-pressed={showWishlistOnly}
                  onClick={() => setShowWishlistOnly((prev) => !prev)}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={showWishlistOnly || wishlist.length > 0 ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  >
                    <path
                      d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{isAr ? 'المفضلة' : 'Wishlist'}</span>
                  <span className="tabular-nums">({wishlist.length})</span>
                </button>

                {adminMode && (
                  <button
                    type="button"
                    className="sheets-trigger-btn"
                    onClick={() => {
                      setAdminModalTab('sheets');
                      setSheetsModalOpen(true);
                    }}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M14 2v6h6M8 13h8M8 17h8M11 10v10"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>{isAr ? 'ربط Sheets و Firebase' : 'Sheets & Firebase'}</span>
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

            {/* Compact 3-Column Gallery */}
            <div className="gallery-grid">
              {visiblePieces.length === 0 ? (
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
              ) : (
                visiblePieces.map((piece) => {
                  const defaultColorObj = COLOR_MAP[piece.defaultColor];
                  const currentSelection = getPieceSelection(piece);
                  const activeColorObj = COLOR_MAP[currentSelection.colorId];
                  const pieceSpecs = isAr ? piece.arabicSpecs : piece.specs;
                  const isWishlisted = wishlist.includes(piece.id);
                  const pieceTitle = isAr ? piece.arabicName : piece.name;

                  return (
                    <article
                      key={piece.id}
                      className="gallery-card"
                      onClick={() => openQuickView(piece.id)}
                    >
                      <div className="gallery-visual">
                        <button
                          type="button"
                          className={`wishlist-card-btn${
                            isWishlisted ? ' is-wishlisted' : ''
                          }`}
                          aria-pressed={isWishlisted}
                          aria-label={
                            isAr
                              ? isWishlisted
                                ? `إزالة ${pieceTitle} من المفضلة`
                                : `إضافة ${pieceTitle} إلى المفضلة`
                              : isWishlisted
                                ? `Remove ${pieceTitle} from wishlist`
                                : `Add ${pieceTitle} to wishlist`
                          }
                          title={
                            isAr
                              ? isWishlisted
                                ? 'في المفضلة'
                                : 'أضيفي للمفضلة'
                              : isWishlisted
                                ? 'Saved to Wishlist'
                                : 'Save to Wishlist'
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(piece.id);
                          }}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill={isWishlisted ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          >
                            <path
                              d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>

                        <button
                          type="button"
                          className="share-card-btn"
                          aria-label={
                            isAr
                              ? `مشاركة ${pieceTitle}`
                              : `Share ${pieceTitle}`
                          }
                          title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSharePiece(piece);
                          }}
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
                        </button>

                        {(customPhotos[piece.id] || piece.image) &&
                        !brokenImages[piece.id] ? (
                          <img
                            src={customPhotos[piece.id] ?? piece.image}
                            alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                            className="gallery-img"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [piece.id]: true,
                              }))
                            }
                          />
                        ) : (
                          <AtelierGarmentPlate
                            variant={piece.atelierPlate ?? 'belgravia'}
                            colorId={currentSelection.colorId}
                            code={piece.code}
                            title={pieceTitle}
                            weightLabel={pieceSpecs.weight.split('·')[0].trim()}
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
                                  ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                                  : `Upload custom photo for ${piece.name}`
                              }
                              onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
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

                      {renderCardAdminControls(piece)}

                      <span className="gallery-quickview-pill">
                        {isAr ? 'معاينة سريعة' : 'Quick View'}
                      </span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span className="gallery-sku tabular-nums">
                          {`SKU: ${piece.code}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[piece.category][lang]}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isAr
                            ? SEASON_LABEL_MAP[getPiecePrimarySeason(piece)].ar.split(' (')[0]
                            : SEASON_LABEL_MAP[getPiecePrimarySeason(piece)].en}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isAr
                            ? OCCASION_LABEL_MAP[getPiecePrimaryOccasion(piece)].arShort
                            : OCCASION_LABEL_MAP[getPiecePrimaryOccasion(piece)].enShort}
                        </span>
                        {(() => {
                          const attrDesigner = findDesignerBySku(
                            designers,
                            piece.code
                          );
                          if (!attrDesigner) return null;
                          return (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="gallery-designer-attr">
                                {isAr
                                  ? `تصميم ${attrDesigner.arabicName}`
                                  : `By ${attrDesigner.name}`}
                              </span>
                            </>
                          );
                        })()}
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">
                          {isAr ? piece.arabicName : piece.name}
                        </h3>
                        {renderCardPriceBlock(piece)}
                      </div>

                      <div
                        className="gallery-card-options"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'اللون:' : 'Shade:'}{' '}
                            <strong>
                              {isAr
                                ? activeColorObj.arabicName
                                : activeColorObj.name}
                            </strong>
                          </span>
                          <div
                            className="gallery-color-row"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري اللون لـ ${piece.arabicName}`
                                : `Select shade for ${piece.name}`
                            }
                          >
                            {piece.availableColors.map((cid) => {
                              const c = COLOR_MAP[cid];
                              const isSelected =
                                currentSelection.colorId === cid;
                              const cLabel = isAr ? c.arabicName : c.name;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  aria-label={cLabel}
                                  title={cLabel}
                                  className={`gallery-color-btn${
                                    isSelected ? ' is-active' : ''
                                  }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      colorId: cid,
                                    });
                                  }}
                                >
                                  <span
                                    className="gallery-color-fill"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'المقاس:' : 'Size:'}{' '}
                            <strong className="tabular-nums">
                              {currentSelection.size}
                            </strong>
                          </span>
                          <div
                            className={`gallery-size-row ${getSizeRowCountClass(
                              (piece.availableSizes ?? SIZES).length
                            )}`.trim()}
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لـ ${piece.arabicName}`
                                : `Select size for ${piece.name}`
                            }
                          >
                            {(piece.availableSizes ?? SIZES).map((sz) => {
                              const isSelected = currentSelection.size === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`gallery-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      size: sz,
                                    });
                                  }}
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="gallery-card-actions">
                        <a
                          href={buildPieceWhatsappHref(piece, currentSelection)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gallery-whatsapp-btn"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg
                            width="15"
                            height="15"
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
                              ? `اطلبي عبر واتساب (${WHATSAPP_NUMBER})`
                              : `Order via WhatsApp (${WHATSAPP_NUMBER})`}
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })
              )}

              {/* Complete 7-Piece Capsule Suite Companion Card */}
              {!hasActiveFilters && (
                <aside className="capsule-suite-card">
                  <div>
                    <p className="editorial-kicker">
                      {isAr
                        ? 'خزانة متكاملة · توفير 20% على الباقة'
                        : 'Complete Wardrobe · 20% Bundle Savings'}
                    </p>
                    <h3 className="suite-title">
                      {isAr
                        ? `اقتني مجموعة الكبسولة الكاملة (${catalogPieces.length} ${pieceWord(catalogPieces.length)})`
                        : `Acquire the Full ${catalogPieces.length}-Piece Capsule`}
                    </h3>
                    <p className="suite-desc">
                      {isAr
                        ? 'اجمعي جميع القصّات بألوانكِ ومقاساتكِ المختارة. يُطبّق تلقائياً الحد الأقصى للخصم (20% لأربع قطع فأكثر) مع شحن مجاني فاخر.'
                        : 'Combine all capsule silhouettes in your chosen shades and sizes. The maximum 20% four-plus-piece discount and complimentary shipping apply automatically.'}
                    </p>
                  </div>

                  <div className="suite-breakdown tabular-nums">
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleBaseTotal)}
                      </span>
                      <span className="suite-metric-label">
                        {isAr
                          ? 'القيمة الإفرادية للقطع'
                          : 'Individual retail value'}
                      </span>
                    </div>
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleDiscountedTotal)}
                      </span>
                      <span className="suite-metric-label">
                        {isAr
                          ? 'مع خصم الكبسولة 20%'
                          : 'With 20% capsule discount'}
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
                        {isAr
                          ? 'إجمالي التوفير + شحن مجاني'
                          : 'Total savings + free shipping'}
                      </span>
                    </div>
                  </div>

                  <div className="suite-piece-list tabular-nums">
                    {catalogPieces.map((p) => {
                      const sel = getPieceSelection(p);
                      return (
                        <div key={p.id} className="suite-piece-row">
                          <span>
                            {isAr
                              ? `${p.arabicName} (${COLOR_MAP[sel.colorId].arabicName}، ${sel.size})`
                              : `${p.name} (${COLOR_MAP[sel.colorId].name}, ${sel.size})`}
                          </span>
                          <span>{formatMoney(p.price)}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="suite-actions">
                    <button
                      type="button"
                      className="btn btn-primary tabular-nums"
                      onClick={handleAddCompleteCapsule}
                    >
                      {isAr
                        ? `إضافة الكبسولة الكاملة (${catalogPieces.length} ${pieceWord(catalogPieces.length)}) — ${formatMoney(fullCapsuleDiscountedTotal)}`
                        : `Add Complete ${catalogPieces.length}-Piece Capsule — ${formatMoney(fullCapsuleDiscountedTotal)}`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold-outline"
                      onClick={() => setDrawerOpen(true)}
                    >
                      {isAr
                        ? `فتح حقيبة واتساب (${bagSummary.totalQty})`
                        : `Open WhatsApp Bag (${bagSummary.totalQty})`}
                    </button>
                  </div>
                </aside>
              )}
              </div>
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

            <div className="gallery-grid">
              {denimFilteredPieces.map((piece) => {
                const defaultColorObj = COLOR_MAP[piece.defaultColor];
                const currentSelection = getPieceSelection(piece);
                const activeColorObj = COLOR_MAP[currentSelection.colorId];
                const pieceSpecs = isAr ? piece.arabicSpecs : piece.specs;
                const isWishlisted = wishlist.includes(piece.id);
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const cutMeta = piece.denimCut
                  ? DENIM_CUTS.find((c) => c.id === piece.denimCut)
                  : undefined;

                return (
                  <article
                    key={piece.id}
                    className="gallery-card"
                    onClick={() => openQuickView(piece.id)}
                  >
                    <div className="gallery-visual">
                      <button
                        type="button"
                        className={`wishlist-card-btn${
                          isWishlisted ? ' is-wishlisted' : ''
                        }`}
                        aria-pressed={isWishlisted}
                        aria-label={
                          isAr
                            ? isWishlisted
                              ? `إزالة ${pieceTitle} من المفضلة`
                              : `إضافة ${pieceTitle} إلى المفضلة`
                            : isWishlisted
                              ? `Remove ${pieceTitle} from wishlist`
                              : `Add ${pieceTitle} to wishlist`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(piece.id);
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        >
                          <path
                            d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className="share-card-btn"
                        aria-label={
                          isAr
                            ? `مشاركة ${pieceTitle}`
                            : `Share ${pieceTitle}`
                        }
                        title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSharePiece(piece);
                        }}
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
                      </button>

                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                          className="gallery-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [piece.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant={piece.atelierPlate ?? 'belgravia'}
                          colorId={currentSelection.colorId}
                          code={piece.code}
                          title={pieceTitle}
                          weightLabel={pieceSpecs.weight.split('·')[0].trim()}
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
                                ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                                : `Upload custom photo for ${piece.name}`
                            }
                            onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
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

                      {renderCardAdminControls(piece)}

                      <span className="gallery-quickview-pill">
                        {isAr ? 'معاينة سريعة' : 'Quick View'}
                      </span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span className="gallery-sku tabular-nums">
                          {`SKU: ${piece.code}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {piece.denimSubcategory === 'denim-skirts'
                            ? DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang]
                            : cutMeta
                              ? isAr
                                ? cutMeta.ar
                                : cutMeta.en
                              : DENIM_SUBCATEGORY_LABELS.jeans[lang]}
                        </span>
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">
                          {isAr ? piece.arabicName : piece.name}
                        </h3>
                        {renderCardPriceBlock(piece)}
                      </div>

                      <div
                        className="gallery-card-options"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'اللون:' : 'Shade:'}{' '}
                            <strong>
                              {isAr
                                ? activeColorObj.arabicName
                                : activeColorObj.name}
                            </strong>
                          </span>
                          <div
                            className="gallery-color-row"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري اللون لـ ${piece.arabicName}`
                                : `Select shade for ${piece.name}`
                            }
                          >
                            {piece.availableColors.map((cid) => {
                              const c = COLOR_MAP[cid];
                              const isSelected =
                                currentSelection.colorId === cid;
                              const cLabel = isAr ? c.arabicName : c.name;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  aria-label={cLabel}
                                  title={cLabel}
                                  className={`gallery-color-btn${
                                    isSelected ? ' is-active' : ''
                                  }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      colorId: cid,
                                    });
                                  }}
                                >
                                  <span
                                    className="gallery-color-fill"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'المقاس:' : 'Size:'}{' '}
                            <strong className="tabular-nums">
                              {currentSelection.size}
                            </strong>
                          </span>
                          <div
                            className={`gallery-size-row ${getSizeRowCountClass(
                              (piece.availableSizes ?? SIZES).length
                            )}`.trim()}
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لـ ${piece.arabicName}`
                                : `Select size for ${piece.name}`
                            }
                          >
                            {(piece.availableSizes ?? SIZES).map((sz) => {
                              const isSelected = currentSelection.size === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`gallery-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      size: sz,
                                    });
                                  }}
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="gallery-card-actions">
                        <a
                          href={buildPieceWhatsappHref(piece, currentSelection)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gallery-whatsapp-btn"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg
                            width="15"
                            height="15"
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
                              ? `اطلبي عبر واتساب (${WHATSAPP_NUMBER})`
                              : `Order via WhatsApp (${WHATSAPP_NUMBER})`}
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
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

            <div className="gallery-grid">
              {fabricsFilteredPieces.map((piece) => {
                const defaultColorObj = COLOR_MAP[piece.defaultColor];
                const currentSelection = getPieceSelection(piece);
                const activeColorObj = COLOR_MAP[currentSelection.colorId];
                const pieceSpecs = isAr ? piece.arabicSpecs : piece.specs;
                const isWishlisted = wishlist.includes(piece.id);
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const fabricMeta = piece.fabricTrouserType
                  ? FABRIC_TROUSER_TYPES.find(
                      (f) => f.id === piece.fabricTrouserType
                    )
                  : undefined;
                const pieceSizes = piece.availableSizes ?? ['S', 'M', 'L', 'XL'];

                return (
                  <article
                    key={piece.id}
                    className="gallery-card"
                    onClick={() => openQuickView(piece.id)}
                  >
                    <div className="gallery-visual">
                      <button
                        type="button"
                        className={`wishlist-card-btn${
                          isWishlisted ? ' is-wishlisted' : ''
                        }`}
                        aria-pressed={isWishlisted}
                        aria-label={
                          isAr
                            ? isWishlisted
                              ? `إزالة ${pieceTitle} من المفضلة`
                              : `إضافة ${pieceTitle} إلى المفضلة`
                            : isWishlisted
                              ? `Remove ${pieceTitle} from wishlist`
                              : `Add ${pieceTitle} to wishlist`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(piece.id);
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        >
                          <path
                            d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className="share-card-btn"
                        aria-label={
                          isAr
                            ? `مشاركة ${pieceTitle}`
                            : `Share ${pieceTitle}`
                        }
                        title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSharePiece(piece);
                        }}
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
                      </button>

                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                          className="gallery-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [piece.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant={piece.atelierPlate ?? 'belgravia'}
                          colorId={currentSelection.colorId}
                          code={piece.code}
                          title={pieceTitle}
                          weightLabel={pieceSpecs.weight.split('·')[0].trim()}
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
                                ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                                : `Upload custom photo for ${piece.name}`
                            }
                            onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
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

                      {renderCardAdminControls(piece)}

                      <span className="gallery-quickview-pill">
                        {isAr ? 'معاينة سريعة' : 'Quick View'}
                      </span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span className="gallery-sku tabular-nums">
                          {`SKU: ${piece.code}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {fabricMeta
                            ? isAr
                              ? fabricMeta.ar
                              : `${fabricMeta.en} (${fabricMeta.ar.split(' (')[0]})`
                            : CATEGORY_LABELS['Fabric Trousers'][lang]}
                        </span>
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">
                          {isAr ? piece.arabicName : piece.name}
                        </h3>
                        {renderCardPriceBlock(piece)}
                      </div>

                      <p className="fabric-card-blurb">
                        {isAr ? piece.arabicTagline : piece.tagline}
                      </p>

                      <div
                        className="gallery-card-options"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'اللون:' : 'Shade:'}{' '}
                            <strong>
                              {isAr
                                ? activeColorObj.arabicName
                                : activeColorObj.name}
                            </strong>
                          </span>
                          <div
                            className="gallery-color-row"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري اللون لـ ${piece.arabicName}`
                                : `Select shade for ${piece.name}`
                            }
                          >
                            {piece.availableColors.map((cid) => {
                              const c = COLOR_MAP[cid];
                              const isSelected =
                                currentSelection.colorId === cid;
                              const cLabel = isAr ? c.arabicName : c.name;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  aria-label={cLabel}
                                  title={cLabel}
                                  className={`gallery-color-btn${
                                    isSelected ? ' is-active' : ''
                                  }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      colorId: cid,
                                    });
                                  }}
                                >
                                  <span
                                    className="gallery-color-fill"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'المقاسات المتوفرة:' : 'Available Sizes:'}{' '}
                            <strong className="tabular-nums">
                              {currentSelection.size}
                            </strong>
                          </span>
                          <div
                            className={`gallery-size-row ${getSizeRowCountClass(
                              pieceSizes.length
                            )}`.trim()}
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لـ ${piece.arabicName}`
                                : `Select size for ${piece.name}`
                            }
                          >
                            {pieceSizes.map((sz) => {
                              const isSelected = currentSelection.size === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`gallery-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      size: sz,
                                    });
                                  }}
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div
                        className="gallery-card-actions-dual"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="gallery-add-bag-btn"
                          onClick={() =>
                            addItemsToBag([
                              {
                                pieceId: piece.id,
                                colorId: currentSelection.colorId,
                                size: currentSelection.size,
                              },
                            ])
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
                              d="M6 7h12l1.2 13H4.8L6 7Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M9 7V5.5a3 3 0 0 1 6 0V7"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span>
                            {isAr ? 'أضف إلى الحقيبة' : 'Add to Bag'}
                          </span>
                        </button>

                        <a
                          href={buildPieceWhatsappHref(piece, currentSelection)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gallery-whatsapp-btn"
                        >
                          <svg
                            width="15"
                            height="15"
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
                            {isAr ? 'اطلب عبر واتساب' : 'Order via WhatsApp'}
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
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

            <div className="gallery-grid">
              {topsFilteredPieces.map((piece) => {
                const defaultColorObj = COLOR_MAP[piece.defaultColor];
                const currentSelection = getPieceSelection(piece);
                const activeColorObj = COLOR_MAP[currentSelection.colorId];
                const pieceSpecs = isAr ? piece.arabicSpecs : piece.specs;
                const isWishlisted = wishlist.includes(piece.id);
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const topMeta = piece.topSubcategory
                  ? TOPS_SUBCATEGORIES.find((t) => t.id === piece.topSubcategory)
                  : undefined;
                const pieceSizes = piece.availableSizes ?? ['S', 'M', 'L', 'XL'];

                return (
                  <article
                    key={piece.id}
                    className="gallery-card"
                    onClick={() => openQuickView(piece.id)}
                  >
                    <div className="gallery-visual">
                      <button
                        type="button"
                        className={`wishlist-card-btn${
                          isWishlisted ? ' is-wishlisted' : ''
                        }`}
                        aria-pressed={isWishlisted}
                        aria-label={
                          isAr
                            ? isWishlisted
                              ? `إزالة ${pieceTitle} من المفضلة`
                              : `إضافة ${pieceTitle} إلى المفضلة`
                            : isWishlisted
                              ? `Remove ${pieceTitle} from wishlist`
                              : `Add ${pieceTitle} to wishlist`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(piece.id);
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        >
                          <path
                            d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className="share-card-btn"
                        aria-label={
                          isAr
                            ? `مشاركة ${pieceTitle}`
                            : `Share ${pieceTitle}`
                        }
                        title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSharePiece(piece);
                        }}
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
                      </button>

                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                          className="gallery-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [piece.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant={piece.atelierPlate ?? 'solace'}
                          colorId={currentSelection.colorId}
                          code={piece.code}
                          title={pieceTitle}
                          weightLabel={pieceSpecs.weight.split('·')[0].trim()}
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
                                ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                                : `Upload custom photo for ${piece.name}`
                            }
                            onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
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

                      {renderCardAdminControls(piece)}

                      <span className="gallery-quickview-pill">
                        {isAr ? 'معاينة سريعة' : 'Quick View'}
                      </span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span className="gallery-sku tabular-nums">
                          {`SKU: ${piece.code}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {topMeta
                            ? isAr
                              ? topMeta.ar
                              : `${topMeta.en} (${topMeta.ar.split(' (')[0]})`
                            : CATEGORY_LABELS['Shirts & Blouses'][lang]}
                        </span>
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">
                          {isAr ? piece.arabicName : piece.name}
                        </h3>
                        {renderCardPriceBlock(piece)}
                      </div>

                      <p className="fabric-card-blurb">
                        {isAr ? piece.arabicTagline : piece.tagline}
                      </p>

                      <div
                        className="gallery-card-options"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'اللون:' : 'Shade:'}{' '}
                            <strong>
                              {isAr
                                ? activeColorObj.arabicName
                                : activeColorObj.name}
                            </strong>
                          </span>
                          <div
                            className="gallery-color-row"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري اللون لـ ${piece.arabicName}`
                                : `Select shade for ${piece.name}`
                            }
                          >
                            {piece.availableColors.map((cid) => {
                              const c = COLOR_MAP[cid];
                              const isSelected =
                                currentSelection.colorId === cid;
                              const cLabel = isAr ? c.arabicName : c.name;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  aria-label={cLabel}
                                  title={cLabel}
                                  className={`gallery-color-btn${
                                    isSelected ? ' is-active' : ''
                                  }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      colorId: cid,
                                    });
                                  }}
                                >
                                  <span
                                    className="gallery-color-fill"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'المقاسات المتوفرة:' : 'Available Sizes:'}{' '}
                            <strong className="tabular-nums">
                              {currentSelection.size === 'One Size' && isAr
                                ? 'One Size (يناسب S إلى XL)'
                                : currentSelection.size}
                            </strong>
                          </span>
                          <div
                            className={`gallery-size-row ${getSizeRowCountClass(
                              pieceSizes.length
                            )}`.trim()}
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لـ ${piece.arabicName}`
                                : `Select size for ${piece.name}`
                            }
                          >
                            {pieceSizes.map((sz) => {
                              const isSelected = currentSelection.size === sz;
                              const szLabel =
                                sz === 'One Size' && isAr
                                  ? 'One Size (يناسب من S إلى XL)'
                                  : sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`gallery-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      size: sz,
                                    });
                                  }}
                                >
                                  {szLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div
                        className="gallery-card-actions-dual"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="gallery-add-bag-btn"
                          onClick={() =>
                            addItemsToBag([
                              {
                                pieceId: piece.id,
                                colorId: currentSelection.colorId,
                                size: currentSelection.size,
                              },
                            ])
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
                              d="M6 7h12l1.2 13H4.8L6 7Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M9 7V5.5a3 3 0 0 1 6 0V7"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span>
                            {isAr ? 'أضف إلى الحقيبة' : 'Add to Bag'}
                          </span>
                        </button>

                        <a
                          href={buildPieceWhatsappHref(piece, currentSelection)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gallery-whatsapp-btn"
                        >
                          <svg
                            width="15"
                            height="15"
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
                            {isAr ? 'اطلب عبر واتساب' : 'Order via WhatsApp'}
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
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

            <div className="gallery-grid">
              {coatsFilteredPieces.map((piece) => {
                const defaultColorObj = COLOR_MAP[piece.defaultColor];
                const currentSelection = getPieceSelection(piece);
                const activeColorObj = COLOR_MAP[currentSelection.colorId];
                const pieceSpecs = isAr ? piece.arabicSpecs : piece.specs;
                const isWishlisted = wishlist.includes(piece.id);
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const coatMeta = piece.coatSubcategory
                  ? COAT_SUBCATEGORIES.find((c) => c.id === piece.coatSubcategory)
                  : undefined;
                const pieceSizes = piece.availableSizes ?? ['S', 'M', 'L', 'XL'];

                return (
                  <article
                    key={piece.id}
                    className="gallery-card"
                    onClick={() => openQuickView(piece.id)}
                  >
                    <div className="gallery-visual">
                      <button
                        type="button"
                        className={`wishlist-card-btn${
                          isWishlisted ? ' is-wishlisted' : ''
                        }`}
                        aria-pressed={isWishlisted}
                        aria-label={
                          isAr
                            ? isWishlisted
                              ? `إزالة ${pieceTitle} من المفضلة`
                              : `إضافة ${pieceTitle} إلى المفضلة`
                            : isWishlisted
                              ? `Remove ${pieceTitle} from wishlist`
                              : `Add ${pieceTitle} to wishlist`
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(piece.id);
                        }}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill={isWishlisted ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        >
                          <path
                            d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className="share-card-btn"
                        aria-label={
                          isAr
                            ? `مشاركة ${pieceTitle}`
                            : `Share ${pieceTitle}`
                        }
                        title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSharePiece(piece);
                        }}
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
                      </button>

                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                          className="gallery-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [piece.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant={piece.atelierPlate ?? 'belgravia'}
                          colorId={currentSelection.colorId}
                          code={piece.code}
                          title={pieceTitle}
                          weightLabel={pieceSpecs.weight.split('·')[0].trim()}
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
                                ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                                : `Upload custom photo for ${piece.name}`
                            }
                            onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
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

                      {renderCardAdminControls(piece)}

                      <span className="gallery-quickview-pill">
                        {isAr ? 'معاينة سريعة' : 'Quick View'}
                      </span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span className="gallery-sku tabular-nums">
                          {`SKU: ${piece.code}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {coatMeta
                            ? isAr
                              ? coatMeta.ar
                              : `${coatMeta.en} (${coatMeta.ar.split(' (')[0]})`
                            : CATEGORY_LABELS['Coats & Jackets'][lang]}
                        </span>
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">
                          {isAr ? piece.arabicName : piece.name}
                        </h3>
                        {renderCardPriceBlock(piece)}
                      </div>

                      <p className="fabric-card-blurb">
                        {isAr ? piece.arabicTagline : piece.tagline}
                      </p>

                      <div
                        className="gallery-card-options"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'اللون:' : 'Shade:'}{' '}
                            <strong>
                              {isAr
                                ? activeColorObj.arabicName
                                : activeColorObj.name}
                            </strong>
                          </span>
                          <div
                            className="gallery-color-row"
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري اللون لـ ${piece.arabicName}`
                                : `Select shade for ${piece.name}`
                            }
                          >
                            {piece.availableColors.map((cid) => {
                              const c = COLOR_MAP[cid];
                              const isSelected =
                                currentSelection.colorId === cid;
                              const cLabel = isAr ? c.arabicName : c.name;
                              return (
                                <button
                                  key={cid}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  aria-label={cLabel}
                                  title={cLabel}
                                  className={`gallery-color-btn${
                                    isSelected ? ' is-active' : ''
                                  }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      colorId: cid,
                                    });
                                  }}
                                >
                                  <span
                                    className="gallery-color-fill"
                                    style={{ backgroundColor: c.hex }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="gallery-option-row">
                          <span className="gallery-option-label">
                            {isAr ? 'المقاسات المتوفرة:' : 'Available Sizes:'}{' '}
                            <strong className="tabular-nums">
                              {currentSelection.size === 'One Size' && isAr
                                ? 'One Size (يناسب S إلى XL)'
                                : currentSelection.size}
                            </strong>
                          </span>
                          <div
                            className={`gallery-size-row ${getSizeRowCountClass(
                              pieceSizes.length
                            )}`.trim()}
                            role="radiogroup"
                            aria-label={
                              isAr
                                ? `اختاري المقاس لـ ${piece.arabicName}`
                                : `Select size for ${piece.name}`
                            }
                          >
                            {pieceSizes.map((sz) => {
                              const isSelected = currentSelection.size === sz;
                              const szLabel =
                                sz === 'One Size' && isAr
                                  ? 'One Size (يناسب من S إلى XL)'
                                  : sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`gallery-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updatePieceSelection(piece.id, {
                                      size: sz,
                                    });
                                  }}
                                >
                                  {szLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div
                        className="gallery-card-actions-dual"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="gallery-add-bag-btn"
                          onClick={() =>
                            addItemsToBag([
                              {
                                pieceId: piece.id,
                                colorId: currentSelection.colorId,
                                size: currentSelection.size,
                              },
                            ])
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
                              d="M6 7h12l1.2 13H4.8L6 7Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M9 7V5.5a3 3 0 0 1 6 0V7"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span>
                            {isAr ? 'أضف إلى الحقيبة' : 'Add to Bag'}
                          </span>
                        </button>

                        <a
                          href={buildPieceWhatsappHref(piece, currentSelection)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gallery-whatsapp-btn"
                        >
                          <svg
                            width="15"
                            height="15"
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
                            {isAr ? 'اطلب عبر واتساب' : 'Order via WhatsApp'}
                          </span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* DESIGNERS & ATELIER SECTION (House Couturiers + From Sketch to Reality) */}
        <DesignersAtelierSection
          lang={lang}
          designers={designers}
          activeDesignerId={designerFilterId}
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

        {/* MONTHLY CAPSULE DESIGN CHALLENGE, PUBLIC VOTING & DUAL LEADERBOARD */}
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

        {/* VERIFIED SYRIAN COMMUNITY & SUPPLY-CHAIN LEAFLET MAP */}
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

        {/* 5) CONTACT SECTION (Direct Boutique Line 0982131554 & WhatsApp Concierge) */}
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
                  {isAr
                    ? 'يسعد فريق بوتيك لافندر فيلدز بمساعدتكِ في اختيار المقاس واللون المناسبين أو تجهيز طلبكِ وتغليفه الفاخر مباشرة عبر واتساب أو الهاتف.'
                    : 'Our Lavender Fields atelier team is happy to advise on fit, fabric shades, or prepare your wrapped order directly via WhatsApp or phone.'}
                </p>

                <div className="contact-meta-grid" style={{ marginTop: 24 }}>
                  <div className="contact-info-tile">
                    <span className="contact-tile-label">
                      {isAr ? 'رقم البوتيك وواتساب' : 'Boutique Phone & WhatsApp'}
                    </span>
                    <a href={`tel:${TEL_E164}`} className="contact-tile-value">
                      {WHATSAPP_NUMBER}
                    </a>
                  </div>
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
                      ? `تواصلي عبر واتساب (${WHATSAPP_NUMBER})`
                      : `Message on WhatsApp (${WHATSAPP_NUMBER})`}
                  </span>
                </a>

                <a
                  href={`tel:${TEL_E164}`}
                  className="btn btn-gold-outline btn-full"
                >
                  {isAr
                    ? `اتصال مباشر: ${WHATSAPP_NUMBER}`
                    : `Call Boutique: ${WHATSAPP_NUMBER}`}
                </a>

                <a href="#collection" className="btn btn-secondary btn-full">
                  {isAr ? 'استعراض التشكيلة الشتوية' : 'Browse Winter Collection'}
                </a>
              </div>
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
              <a href={`tel:${TEL_E164}`} style={{ direction: 'ltr' }}>
                {WHATSAPP_NUMBER}
              </a>
            <button
              type="button"
              className={`footer-admin-btn${adminMode ? ' is-active' : ''}`}
              onClick={() => {
                setAdminMode((prev) => !prev);
                setAdminStatusNote(null);
              }}
              title={
                isAr
                  ? 'لوحة الإدارة السريعة (Alt+A)'
                  : 'Quick Admin Mode (Alt+A)'
              }
              aria-label={
                isAr ? 'تبديل وضع الإدارة السريعة' : 'Toggle Quick Admin Mode'
              }
              aria-pressed={adminMode}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 15v2m-6 4h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2Zm10-10V7a4 4 0 1 0-8 0v4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            </div>
          </div>
        </div>
      </footer>

      {adminMode && (
        <aside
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
                  ? 'اضغطي على السعر لتعديله فوراً، أو استخدمي "تعديل" و"حذف" على أي بطاقة'
                  : 'Click any price badge to edit inline, or use "Edit" and "Delete" on cards')}
            </span>
          </div>

          <div className="admin-quick-actions">
            <button
              type="button"
              className="btn btn-primary"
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
              className="btn btn-gold-outline"
              onClick={() => {
                setCommunityPortalTab('workspace');
                setCommunityPortalOpen(true);
              }}
            >
              {isAr ? 'توثيق الشركاء (RBAC)' : 'Verify Partners (RBAC)'}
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
              onClick={() => setAdminMode(false)}
            >
              {isAr ? 'إغلاق الإدارة' : 'Exit Admin'}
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
              <div
                className={`qv-media-wrap${qvZoomed ? ' is-zoomed' : ''}`}
                onClick={() => {
                  if (
                    (customPhotos[quickViewPiece.id] || quickViewPiece.image) &&
                    !brokenImages[quickViewPiece.id] &&
                    !qvShowAtelierPlate
                  ) {
                    setQvZoomed((prev) => !prev);
                  }
                }}
              >
                {(customPhotos[quickViewPiece.id] || quickViewPiece.image) &&
                !brokenImages[quickViewPiece.id] &&
                !qvShowAtelierPlate ? (
                  <img
                    src={
                      customPhotos[quickViewPiece.id] ?? quickViewPiece.image
                    }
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
                    variant={quickViewPiece.atelierPlate ?? 'belgravia'}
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
                  {(customPhotos[quickViewPiece.id] || quickViewPiece.image) &&
                    !brokenImages[quickViewPiece.id] && (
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

                  {(customPhotos[quickViewPiece.id] || quickViewPiece.image) &&
                    !brokenImages[quickViewPiece.id] &&
                    !qvShowAtelierPlate && (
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

              <div className="qv-fabric-swatch-preview">
                <span
                  className="qv-swatch-chip"
                  style={{
                    backgroundColor:
                      COLOR_MAP[getPieceSelection(quickViewPiece).colorId].hex,
                  }}
                />
                <div className="qv-swatch-caption">
                  <strong>
                    {isAr ? 'اللون المختار:' : 'Selected Shade:'}{' '}
                    {isAr
                      ? COLOR_MAP[getPieceSelection(quickViewPiece).colorId]
                          .arabicName
                      : COLOR_MAP[getPieceSelection(quickViewPiece).colorId]
                          .name}
                  </strong>
                  <span>
                    {quickViewPiece.image &&
                    getPieceSelection(quickViewPiece).colorId !==
                      quickViewPiece.defaultColor
                      ? isAr
                        ? `صورة الأتيليه تعرض لون ${COLOR_MAP[quickViewPiece.defaultColor].arabicName}؛ العيّنة تعكس لون ${COLOR_MAP[getPieceSelection(quickViewPiece).colorId].arabicName}.`
                        : `Atelier photo displays ${COLOR_MAP[quickViewPiece.defaultColor].name}; swatch reflects ${COLOR_MAP[getPieceSelection(quickViewPiece).colorId].name}.`
                      : isAr
                        ? quickViewPiece.arabicSpecs.composition
                        : quickViewPiece.specs.composition}
                  </span>
                </div>
              </div>
            </div>

            <div className="qv-details-col">
              <div>
                <p className="editorial-kicker" style={{ marginBottom: 6 }}>
                  {quickViewPiece.code} ·{' '}
                  {CATEGORY_LABELS[quickViewPiece.category][lang]}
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
                    {isAr
                      ? COLOR_MAP[getPieceSelection(quickViewPiece).colorId]
                          .arabicName
                      : COLOR_MAP[getPieceSelection(quickViewPiece).colorId]
                          .name}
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
                  {quickViewPiece.availableColors.map((cid) => {
                    const c = COLOR_MAP[cid];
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

              {/* XS - XL Size Selector + Size Guide */}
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
                    <strong>{getPieceSelection(quickViewPiece).size}</strong>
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
                    const isSelected =
                      getPieceSelection(quickViewPiece).size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`size-btn${isSelected ? ' is-active' : ''}`}
                        onClick={() =>
                          updatePieceSelection(quickViewPiece.id, { size: sz })
                        }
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
                          ? `دليل المقاسات بالسنتيمتر (سم) · ${CATEGORY_LABELS[quickViewPiece.category].ar}`
                          : `Size Guide (cm) · ${CATEGORY_LABELS[quickViewPiece.category].en}`}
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
                        {SIZE_GUIDE_BY_CATEGORY[quickViewPiece.category].map(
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
                return (
                  <div className="qv-action-row">
                    <button
                      type="button"
                      className="btn btn-primary tabular-nums"
                      onClick={() => handleAddFromQuickView(quickViewPiece.id)}
                    >
                      {isAr
                        ? `أضيفي إلى حقيبة واتساب — ${formatMoney(quickViewPiece.price)}`
                        : `Add to WhatsApp Bag — ${formatMoney(quickViewPiece.price)}`}
                    </button>
                    <a
                      href={buildPieceWhatsappHref(
                        quickViewPiece,
                        getPieceSelection(quickViewPiece)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-gold-outline"
                    >
                      {isAr ? 'اطلبي عبر واتساب' : 'Order via WhatsApp'}
                    </a>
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
        onClose={() => {
          setAddModelOpen(false);
          setEditingPiece(null);
        }}
        onAddPiece={handleAddCustomPiece}
        onDeletePiece={handleDeletePiece}
      />

      {/* CONFIDENTIAL ADMIN HUB: ERP, EXECUTIVE BI, DATA SCIENCE, DESIGNERS & SHEETS */}
      <GoogleSheetsCatalogModal
        open={sheetsModalOpen}
        initialTab={adminModalTab}
        lang={lang}
        currentPieces={allPiecesForLookup}
        designers={designers}
        erpCycles={erpCycles}
        connectorConfig={connectorConfig}
        onClose={() => setSheetsModalOpen(false)}
        onApplyCatalog={applyCatalogPieces}
        onResetCatalog={resetCatalogPieces}
        onSaveDesigner={handleSaveDesigner}
        onDeleteDesigner={handleDeleteDesigner}
        onResetDesigners={handleResetDesigners}
        onUpdateErpCycle={handleUpdateErpCycle}
        onResetErpCycles={handleResetErpCycles}
        onSaveConnectorConfig={handleSaveConnectorConfig}
        onOpenAddModel={() => openAddModelModal()}
      />

      {/* RBAC MULTI-ENVIRONMENT PORTAL & COMMUNITY REGISTRATION MODAL */}
      <CommunityAuthPortalModal
        open={communityPortalOpen}
        initialTab={communityPortalTab}
        lang={lang}
        shippingRates={shippingRates}
        myProfile={myCommunityProfile}
        localUsers={localCommunityUsers}
        onClose={() => setCommunityPortalOpen(false)}
        onProfileSaved={handleCommunityProfileSaved}
        onAdminApproveOrReject={handleAdminApproveOrReject}
        onUpdateShippingRate={handleUpdateShippingRate}
        onOpenAdminErpHub={() => {
          setAdminModalTab('erp-bi');
          setSheetsModalOpen(true);
        }}
        liveMeetings={liveMeetings}
        fabricOffers={fabricOffers}
        chatMessages={supplyChatMessages}
        onSaveMeeting={handleSaveLiveMeeting}
        onDeleteMeeting={handleDeleteLiveMeeting}
        onSaveFabricOffer={handleSaveFabricOffer}
        onUpdateFabricOfferStatus={handleUpdateFabricOfferStatus}
        onSendChatMessage={handleSendSupplyChatMessage}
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
              ? `حقيبة التسوق (${bagSummary.totalQty})`
              : `Shopping Bag (${bagSummary.totalQty})`}
          </h2>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label={isAr ? 'إغلاق حقيبة التسوق' : 'Close shopping bag'}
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
                {isAr
                  ? `طلب واتساب جاهز · ${orderReceipt.orderNumber}`
                  : `WhatsApp Order Ready · ${orderReceipt.orderNumber}`}
              </p>
              <h3 className="drawer-confirmed-title">
                {isAr ? 'تم تجهيز الطلب عبر واتساب' : 'Order Sent to WhatsApp'}
              </h3>
              <p className="section-sub" style={{ marginTop: 0, fontSize: 14 }}>
                {isAr ? (
                  <>
                    تم إعداد {orderReceipt.itemCount}{' '}
                    {pieceWord(orderReceipt.itemCount)} باللغتين العربية
                    والإنجليزية. الإجمالي النهائي:{' '}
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
                    {orderReceipt.itemCount}{' '}
                    {pieceWord(orderReceipt.itemCount)} prepared in English
                    &amp; Arabic. Final total:{' '}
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
                    ? 'تم حفظ سجل الطلب بنجاح في قاعدة بيانات Firebase.'
                    : 'Order record saved to Firebase Firestore.'}
                </p>
              )}
              <a
                href={orderReceipt.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-full"
              >
                {isAr ? 'فتح رسالة واتساب' : 'Open WhatsApp Message'}
              </a>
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
                const color = COLOR_MAP[item.colorId];
                const lineTotal = piece.price * item.qty;
                const pieceTitle = isAr ? piece.arabicName : piece.name;
                const colorTitle = isAr ? color.arabicName : color.name;

                return (
                  <div
                    key={`${item.pieceId}-${item.colorId}-${item.size}`}
                    className="bag-item"
                  >
                    <div className="bag-item-thumb">
                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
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
                      )}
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
          <div className="drawer-footer tabular-nums">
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
                {isAr ? 'المحافظة للتوصيل' : 'Syrian Governorate'}
              </label>
              <select
                id="bag-gov-select"
                value={selectedGovernorateId}
                onChange={(e) => setSelectedGovernorateId(e.target.value)}
              >
                {SYRIAN_GOVERNORATES.map((gov) => {
                  const rate = shippingRates.find((r) => r.id === gov.id);
                  const fee = rate?.feeUsd ?? gov.defaultShippingFeeUsd;
                  return (
                    <option key={gov.id} value={gov.id}>
                      {isAr
                        ? `${gov.nameAr} ($${fee})`
                        : `${gov.nameEn} ($${fee})`}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="drawer-summary-row">
              <span>
                {isAr
                  ? `التوصيل (${selectedShippingRate?.governorateNameAr ?? 'اللاذقية'})`
                  : `Shipping (${selectedShippingRate?.governorateNameEn ?? 'Latakia'})`}
              </span>
              <span>
                {bagSummary.shippingCost === 0
                  ? isAr
                    ? 'مجاني'
                    : 'Complimentary'
                  : formatMoney(bagSummary.shippingCost)}
              </span>
            </div>

            <div className="drawer-total-row">
              <span>{isAr ? 'الإجمالي التقديري' : 'Estimated Total'}</span>
              <span className="drawer-total-val">
                {formatMoney(bagSummary.finalTotal)}
              </span>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-full"
              onClick={handleWhatsAppOrder}
            >
              {isAr ? 'إتمام الطلب عبر واتساب' : 'Complete Order via WhatsApp'}
            </a>
          </div>
        )}
      </aside>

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
