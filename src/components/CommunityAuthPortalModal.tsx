import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  User,
} from 'firebase/auth';
import L from 'leaflet';
import { Language } from '../data/capsule';
import {
  buildPinSvgHtml,
  CommunityUserProfile,
  FABRIC_TYPE_OPTIONS,
  getGovernorateLabel,
  GOVERNORATE_BY_ID,
  GovernorateShippingRate,
  isValidSyrianOrIntlPhone,
  OrderFulfillmentRecord,
  PUBLIC_PARTNER_ROLES,
  PublicPartnerRole,
  ROLE_METADATA,
  SHIPMENT_STATUS_LABELS,
  SYRIAN_GOVERNORATES,
  TeamStaffMember,
  UserRole,
  WORKSHOP_SPECIALTY_OPTIONS,
} from '../data/communitySupplyChain';
import {
  ClientCareMessage,
  ClientCareStatus,
  FabricOfferStatus,
  FabricSupplyOffer,
  isValidGoogleMeetUrl,
  LiveMeetingSession,
  normalizeGoogleMeetUrl,
  SUPPLY_CHAT_MAX_MESSAGES,
  SupplyChatMessage,
} from '../data/collaborationEcosystem';
import { ADMIN_EMAIL, auth, subscribeFirebaseAuth } from '../firebase/client';
import {
  deletePartnerStaffMemberFromFirestore,
  loadAllCommunityUsersForAdmin,
  loadOrdersForFulfillment,
  loadPartnerStaffFromFirestore,
  registerPartnerInFirestore,
  savePartnerStaffMemberToFirestore,
  saveShippingRateToFirestore,
  updateMyPartnerWorkspaceInFirestore,
  updateOrderFulfillmentStatus,
  verifyOrRejectPartnerInFirestore,
} from '../firebase/firestoreStore';
import { logout } from '../firebase/googleWorkspace';
import {
  loadAdminSoundEnabled,
  playAdminNotificationChime,
  saveAdminSoundEnabled,
} from '../utils/adminSound';

export type PortalModalTab = 'join' | 'workspace';

interface CommunityAuthPortalModalProps {
  open: boolean;
  initialTab?: PortalModalTab;
  focusMessengerSignal?: number;
  focusClientCareSignal?: number;
  gatewayPrefill?: {
    roles: PublicPartnerRole[];
    defaultRole: PublicPartnerRole;
    step: 1 | 2;
    fullName: string;
    phone: string;
    nonce: number;
  } | null;
  quickAdminActive?: boolean;
  lang: Language;
  shippingRates: GovernorateShippingRate[];
  myProfile: CommunityUserProfile | null;
  localUsers: CommunityUserProfile[];
  onClose: () => void;
  onProfileSaved: (profile: CommunityUserProfile) => void;
  onAdminApproveOrReject: (
    partner: CommunityUserProfile,
    nextStatus: 'verified' | 'rejected',
    overrideRole?: UserRole
  ) => Promise<void>;
  onUpdateShippingRate: (rate: GovernorateShippingRate) => Promise<void>;
  onOpenAdminErpHub: () => void;
  liveMeetings: LiveMeetingSession[];
  fabricOffers: FabricSupplyOffer[];
  chatMessages: SupplyChatMessage[];
  clientCareMessages?: ClientCareMessage[];
  onSaveMeeting: (meeting: LiveMeetingSession) => Promise<boolean>;
  onDeleteMeeting: (meetingId: string) => Promise<boolean>;
  onSaveFabricOffer: (offer: FabricSupplyOffer) => Promise<boolean>;
  onUpdateFabricOfferStatus: (offerId: string, status: FabricOfferStatus) => Promise<boolean>;
  onSendChatMessage: (text: string, senderName: string, senderRole: string) => Promise<boolean>;
  onReplyClientCare?: (input: {
    threadId: string;
    customerUid: string;
    customerName: string;
    customerPhone: string;
    messageText: string;
  }) => Promise<boolean>;
  onUpdateClientCareStatus?: (msgId: string, status: ClientCareStatus) => Promise<void>;
  adminSoundEnabled?: boolean;
  onToggleAdminSound?: () => void;
}

export function CommunityAuthPortalModal({
  open,
  initialTab = 'join',
  focusMessengerSignal = 0,
  focusClientCareSignal = 0,
  gatewayPrefill = null,
  quickAdminActive = false,
  lang,
  shippingRates,
  myProfile,
  localUsers,
  onClose,
  onProfileSaved,
  onAdminApproveOrReject,
  onUpdateShippingRate,
  onOpenAdminErpHub,
  liveMeetings,
  fabricOffers,
  chatMessages,
  clientCareMessages = [],
  onSaveMeeting,
  onDeleteMeeting,
  onSaveFabricOffer,
  onUpdateFabricOfferStatus,
  onSendChatMessage,
  onReplyClientCare,
  onUpdateClientCareStatus,
  adminSoundEnabled: externalAdminSoundEnabled,
  onToggleAdminSound,
}: CommunityAuthPortalModalProps) {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<PortalModalTab>(initialTab);
  const [fbUser, setFbUser] = useState<User | null>(auth.currentUser);
  const [internalSoundEnabled, setInternalSoundEnabled] = useState<boolean>(() =>
    loadAdminSoundEnabled()
  );
  const adminSoundEnabled =
    typeof externalAdminSoundEnabled === 'boolean'
      ? externalAdminSoundEnabled
      : internalSoundEnabled;
  const wasAdminQueueOpenRef = useRef<boolean>(false);
  const prevPendingCountRef = useRef<number>(0);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(
    null
  );

  // Multi-Step Join Form State
  const [joinStep, setJoinStep] = useState<1 | 2 | 3>(1);
  const [submittedMember, setSubmittedMember] = useState<CommunityUserProfile | null>(null);
  const [role, setRole] = useState<PublicPartnerRole>('workshop_manager');
  const [gatewayRoleFilter, setGatewayRoleFilter] = useState<PublicPartnerRole[] | null>(null);

  // Smart Auth State (Email/Password + Google)
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authHelpError, setAuthHelpError] = useState<string | null>(null);

  // Common Basic Fields
  const [fullName, setFullName] = useState<string>('');
  const [birthDate, setBirthDate] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [optionalEmail, setOptionalEmail] = useState<string>('');
  const [governorate, setGovernorate] = useState<string>('latakia');
  const [district, setDistrict] = useState<string>('');

  // Role-Specific Professional Fields + Map Coordinates
  const [facilityName, setFacilityName] = useState<string>('');
  const [specialty, setSpecialty] = useState<string>('');
  const [workshopSpecialties, setWorkshopSpecialties] = useState<string[]>(['fabrics']);
  const [weeklyCapacityUnits, setWeeklyCapacityUnits] = useState<string>('80');
  const [workerCount, setWorkerCount] = useState<string>('6');
  const [availableFabricTypes, setAvailableFabricTypes] = useState<string[]>(['wool', 'velvet']);
  const [minOrderQuantity, setMinOrderQuantity] = useState<string>('');
  const [yearsOfExperience, setYearsOfExperience] = useState<string>('4');
  const [portfolioUrl, setPortfolioUrl] = useState<string>('');
  const [coveredGovernorates, setCoveredGovernorates] = useState<string[]>(['latakia', 'damascus', 'tartous']);
  const [avgDeliveryFeeUsd, setAvgDeliveryFeeUsd] = useState<string>('6');
  const [fabricFocus, setFabricFocus] = useState<string>('');
  const [pinLat, setPinLat] = useState<number>(35.5317);
  const [pinLng, setPinLng] = useState<number>(35.7915);

  // Mini Leaflet Location Picker Refs
  const pickerMapRef = useRef<HTMLDivElement | null>(null);
  const pickerLeafletRef = useRef<L.Map | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  // Admin & Partner Workspace State
  const [adminUsersList, setAdminUsersList] = useState<CommunityUserProfile[]>([]);
  const [staffList, setStaffList] = useState<TeamStaffMember[]>([]);
  const [ordersList, setOrdersList] = useState<OrderFulfillmentRecord[]>([]);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  // Partner Inventory / Capacity Form
  const [wsCapacity, setWsCapacity] = useState<string>('250');
  const [wsStock, setWsStock] = useState<string>('90');
  const [wsNotes, setWsNotes] = useState<string>('');
  const [wsPortfolio, setWsPortfolio] = useState<string>('');

  // Sub-Team Add Member Form
  const [staffName, setStaffName] = useState<string>('');
  const [staffBirthDate, setStaffBirthDate] = useState<string>('');
  const [staffSpecialty, setStaffSpecialty] = useState<string>('');
  const [staffPhone, setStaffPhone] = useState<string>('');

  // Local Shipping Rate Edits
  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});

  // Google Meet Scheduler Form State
  const [showMeetForm, setShowMeetForm] = useState<boolean>(false);
  const [meetTitle, setMeetTitle] = useState<string>('');
  const [meetScheduledAt, setMeetScheduledAt] = useState<string>('2026-12-12 18:00');
  const [meetUrl, setMeetUrl] = useState<string>('https://meet.google.com/');
  const [meetTarget, setMeetTarget] = useState<string>('all');
  const [meetNotes, setMeetNotes] = useState<string>('');

  // Instant Fabric Supply Offer Form State
  const [showOfferForm, setShowOfferForm] = useState<boolean>(false);
  const [offerFabricType, setOfferFabricType] = useState<string>('');
  const [offerColors, setOfferColors] = useState<string>('');
  const [offerRolls, setOfferRolls] = useState<string>('12');
  const [offerMeters, setOfferMeters] = useState<string>('360');
  const [offerPriceUsd, setOfferPriceUsd] = useState<string>('8.5');
  const [offerNotes, setOfferNotes] = useState<string>('');

  // Lightweight 50-msg Chat Input & Modal Scroll Refs
  const [chatInput, setChatInput] = useState<string>('');
  const [clientCareReplyDrafts, setClientCareReplyDrafts] = useState<Record<string, string>>({});
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const modalDialogRef = useRef<HTMLDivElement | null>(null);
  const chatCardRef = useRef<HTMLDivElement | null>(null);
  const clientCareAdminCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth(({ user }) => {
      setFbUser(user);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open) {
      setJoinStep(1);
      setSubmittedMember(null);
      setAuthHelpError(null);
      setNotice(null);
      setGatewayRoleFilter(null);
      return;
    }
    setActiveTab(initialTab);
    if (initialTab === 'workspace' && quickAdminActive) {
      setPreviewRole(null);
    }
    setNotice(null);
    setAuthHelpError(null);
    if (myProfile) {
      setFullName(myProfile.fullName || '');
      setFacilityName(myProfile.facilityName || '');
      setBirthDate(myProfile.birthDate || '');
      setPhone(myProfile.phone || '');
      setOptionalEmail(myProfile.email || '');
      setGovernorate(myProfile.governorate || 'latakia');
      setDistrict(myProfile.district || '');
      if (myProfile.role !== 'super_admin') {
        setRole(myProfile.role);
      }
      setSpecialty(myProfile.specialty || '');
      setFabricFocus(myProfile.fabricFocus || '');
      setPortfolioUrl(myProfile.portfolioUrl || '');
      if (typeof myProfile.weeklyCapacityUnits === 'number') {
        setWeeklyCapacityUnits(String(myProfile.weeklyCapacityUnits));
      }
      if (typeof myProfile.workerCount === 'number') {
        setWorkerCount(String(myProfile.workerCount));
      }
      if (myProfile.availableFabricTypes?.length) {
        setAvailableFabricTypes(myProfile.availableFabricTypes);
      }
      if (myProfile.minOrderQuantity) {
        setMinOrderQuantity(myProfile.minOrderQuantity);
      }
      if (typeof myProfile.yearsOfExperience === 'number') {
        setYearsOfExperience(String(myProfile.yearsOfExperience));
      }
      if (myProfile.coveredGovernorates?.length) {
        setCoveredGovernorates(myProfile.coveredGovernorates);
      }
      if (typeof myProfile.avgDeliveryFeeUsd === 'number') {
        setAvgDeliveryFeeUsd(String(myProfile.avgDeliveryFeeUsd));
      }
      setPinLat(myProfile.lat);
      setPinLng(myProfile.lng);
      setWsCapacity(String(myProfile.capacityUnitsPerMonth ?? 250));
      setWsStock(String(myProfile.availableStockUnits ?? 90));
      setWsNotes(myProfile.capacityNotes ?? '');
      setWsPortfolio(myProfile.portfolioUrl ?? '');
    } else if (fbUser?.displayName && !fullName) {
      setFullName(fbUser.displayName);
    }
    if (fbUser?.email && !optionalEmail) {
      setOptionalEmail(fbUser.email);
    }
  }, [open, initialTab, myProfile, fbUser?.displayName, fbUser?.email]);

  // Populate shipping rate drafts
  useEffect(() => {
    const drafts: Record<string, string> = {};
    shippingRates.forEach((r) => {
      drafts[r.id] = String(r.feeUsd);
    });
    setRateDrafts(drafts);
  }, [shippingRates]);

  const isBootstrapSuperAdmin = useMemo(() => {
    return (
      Boolean(fbUser?.emailVerified) &&
      fbUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );
  }, [fbUser]);

  const hasAdminWorkspaceAccess = isBootstrapSuperAdmin || quickAdminActive;

  const effectiveRole: UserRole | null = useMemo(() => {
    if (previewRole && hasAdminWorkspaceAccess) return previewRole;
    if (isBootstrapSuperAdmin || quickAdminActive) return 'super_admin';
    if (myProfile?.role && !quickAdminActive) return myProfile.role;
    return null;
  }, [
    isBootstrapSuperAdmin,
    quickAdminActive,
    hasAdminWorkspaceAccess,
    myProfile?.role,
    previewRole,
  ]);

  // Initialize Mini Leaflet Map Picker only when Step 3 is active and form is not in confirmation view
  useEffect(() => {
    const shouldMountMap = open && activeTab === 'join' && joinStep === 3 && !submittedMember;
    if (!shouldMountMap) {
      if (pickerLeafletRef.current) {
        pickerLeafletRef.current.remove();
        pickerLeafletRef.current = null;
        pickerMarkerRef.current = null;
      }
      return;
    }

    const container = pickerMapRef.current;
    if (!container || pickerLeafletRef.current) return;

    const map = L.map(container, {
      center: [pinLat, pinLng],
      zoom: 11,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);

    const meta = ROLE_METADATA[role];
    const icon = L.divIcon({
      className: 'lf-leaflet-pin-wrap',
      html: buildPinSvgHtml(meta.markerColor, true),
      iconSize: [38, 38],
      iconAnchor: [19, 36],
    });

    const marker = L.marker([pinLat, pinLng], { icon, draggable: true }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setPinLat(Number(pos.lat.toFixed(5)));
      setPinLng(Number(pos.lng.toFixed(5)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      setPinLat(Number(e.latlng.lat.toFixed(5)));
      setPinLng(Number(e.latlng.lng.toFixed(5)));
    });

    pickerLeafletRef.current = map;
    pickerMarkerRef.current = marker;

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      pickerLeafletRef.current = null;
      pickerMarkerRef.current = null;
    };
  }, [open, activeTab, joinStep, submittedMember]);

  // Sync pin icon & coordinates on mini-map
  useEffect(() => {
    const marker = pickerMarkerRef.current;
    const map = pickerLeafletRef.current;
    if (!marker || !map) return;

    marker.setLatLng([pinLat, pinLng]);
    const meta = ROLE_METADATA[role];
    marker.setIcon(
      L.divIcon({
        className: 'lf-leaflet-pin-wrap',
        html: buildPinSvgHtml(meta.markerColor, true),
        iconSize: [38, 38],
        iconAnchor: [19, 36],
      })
    );
  }, [pinLat, pinLng, role]);

  // Load workspace-specific data (admin pending users, partner staff, or shipping orders)
  useEffect(() => {
    if (!open || activeTab !== 'workspace') return;

    const mergeUsers = (remoteList: CommunityUserProfile[] = []) => {
      const merged = new Map<string, CommunityUserProfile>();
      localUsers.forEach((u) => {
        if (u && (u.memberId || u.uid)) merged.set(u.memberId || u.uid, u);
      });
      remoteList.forEach((u) => {
        if (u && (u.memberId || u.uid)) merged.set(u.memberId || u.uid, u);
      });
      return Array.from(merged.values());
    };

    if (effectiveRole === 'super_admin') {
      if (fbUser?.emailVerified && isBootstrapSuperAdmin) {
        loadAllCommunityUsersForAdmin()
          .then((list) => {
            setAdminUsersList(mergeUsers(list));
          })
          .catch(() => setAdminUsersList(mergeUsers()));
      } else {
        setAdminUsersList(mergeUsers());
      }
    }

    if (
      (effectiveRole === 'workshop_manager' || effectiveRole === 'fabric_merchant') &&
      (fbUser?.uid || myProfile?.uid)
    ) {
      const targetUid = fbUser?.uid ?? myProfile?.uid ?? 'local-partner';
      if (fbUser?.emailVerified) {
        loadPartnerStaffFromFirestore(targetUid)
          .then(setStaffList)
          .catch(() => {});
      }
    }

    if (effectiveRole === 'shipping_partner' && fbUser?.emailVerified) {
      loadOrdersForFulfillment()
        .then(setOrdersList)
        .catch(() => {});
    }
  }, [open, activeTab, effectiveRole, fbUser, isBootstrapSuperAdmin, myProfile?.uid, localUsers]);

  const combinedAdminQueue = useMemo(() => {
    const map = new Map<string, CommunityUserProfile>();
    localUsers.forEach((u) => {
      if (u && (u.memberId || u.uid) && ROLE_METADATA[u.role]) {
        map.set(u.memberId || u.uid, u);
      }
    });
    adminUsersList.forEach((u) => {
      if (u && (u.memberId || u.uid) && ROLE_METADATA[u.role]) {
        map.set(u.memberId || u.uid, u);
      }
    });

    const priorityRank = (st: CommunityUserProfile['verificationStatus']) =>
      st === 'pending' ? 0 : st === 'verified' ? 1 : 2;

    return Array.from(map.values()).sort((a, b) => {
      const rankDiff =
        priorityRank(a.verificationStatus) - priorityRank(b.verificationStatus);
      if (rankDiff !== 0) return rankDiff;
      return (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
    });
  }, [adminUsersList, localUsers]);

  const visibleMeetings = useMemo(() => {
    if ((isBootstrapSuperAdmin || quickAdminActive) && effectiveRole === 'super_admin') {
      return liveMeetings;
    }
    const myUid = myProfile?.uid ?? fbUser?.uid ?? '';
    return liveMeetings.filter(
      (m) =>
        m.isActive &&
        (m.targetUid === 'all' ||
          m.targetUid === myUid ||
          m.targetRole === effectiveRole ||
          m.createdBy === myUid)
    );
  }, [
    liveMeetings,
    isBootstrapSuperAdmin,
    quickAdminActive,
    effectiveRole,
    myProfile?.uid,
    fbUser?.uid,
  ]);

  useEffect(() => {
    if (typeof externalAdminSoundEnabled !== 'boolean') {
      saveAdminSoundEnabled(adminSoundEnabled);
    }
  }, [adminSoundEnabled, externalAdminSoundEnabled]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, open, activeTab]);

  const pendingRequestsCount = useMemo(
    () => combinedAdminQueue.filter((u) => u.verificationStatus === 'pending').length,
    [combinedAdminQueue]
  );

  // Play gentle Web Audio chime when Super Admin enters workspace with pending requests
  // or when new pending requests arrive while viewing the Admin queue
  useEffect(() => {
    const isViewingAdminQueue =
      open && activeTab === 'workspace' && effectiveRole === 'super_admin';
    if (!isViewingAdminQueue) {
      wasAdminQueueOpenRef.current = false;
      prevPendingCountRef.current = pendingRequestsCount;
      return;
    }

    const justEntered = !wasAdminQueueOpenRef.current;
    const newPendingArrived = pendingRequestsCount > prevPendingCountRef.current;
    wasAdminQueueOpenRef.current = true;
    prevPendingCountRef.current = pendingRequestsCount;

    if (
      adminSoundEnabled &&
      pendingRequestsCount > 0 &&
      (justEntered || newPendingArrived)
    ) {
      playAdminNotificationChime();
    }
  }, [open, activeTab, effectiveRole, pendingRequestsCount, adminSoundEnabled]);

  // Ensure modal dialog & Client Care messenger are smoothly centered/scrolled into view
  useEffect(() => {
    if (!open) return;
    const rafId = requestAnimationFrame(() => {
      modalDialogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  useEffect(() => {
    if (!open || focusMessengerSignal <= 0) return;
    setActiveTab('workspace');
    const timer = window.setTimeout(() => {
      chatCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [open, focusMessengerSignal]);

  useEffect(() => {
    if (!open || focusClientCareSignal <= 0) return;
    setActiveTab('workspace');
    const timer = window.setTimeout(() => {
      clientCareAdminCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [open, focusClientCareSignal]);

  useEffect(() => {
    if (!open || !gatewayPrefill) return;
    setActiveTab('join');
    setSubmittedMember(null);
    setNotice(null);
    setRole(gatewayPrefill.defaultRole);
    if (gatewayPrefill.fullName.trim()) {
      setFullName(gatewayPrefill.fullName.trim());
    }
    if (gatewayPrefill.phone.trim()) {
      setPhone(gatewayPrefill.phone.trim());
    }
    setJoinStep(gatewayPrefill.step);
    setGatewayRoleFilter(gatewayPrefill.roles.length > 0 ? gatewayPrefill.roles : null);
  }, [open, gatewayPrefill]);

  const groupedClientCareThreads = useMemo(() => {
    const map = new Map<
      string,
      {
        threadId: string;
        customerUid: string;
        customerName: string;
        customerPhone: string;
        customerTag: string;
        latestStatus: ClientCareStatus;
        latestCreatedAtMs: number;
        messages: ClientCareMessage[];
      }
    >();
    clientCareMessages.forEach((msg) => {
      if (!msg || !msg.threadId) return;
      const existingThread = map.get(msg.threadId);
      if (!existingThread) {
        map.set(msg.threadId, {
          threadId: msg.threadId,
          customerUid: msg.customerUid,
          customerName: msg.customerName,
          customerPhone: msg.customerPhone,
          customerTag: msg.customerTag || '[زبون]',
          latestStatus: msg.status,
          latestCreatedAtMs: msg.createdAtMs,
          messages: [msg],
        });
      } else {
        existingThread.messages.push(msg);
        if (msg.createdAtMs >= existingThread.latestCreatedAtMs) {
          existingThread.latestCreatedAtMs = msg.createdAtMs;
          existingThread.latestStatus = msg.status;
          existingThread.customerName = msg.customerName || existingThread.customerName;
          existingThread.customerPhone = msg.customerPhone || existingThread.customerPhone;
          existingThread.customerTag = msg.customerTag || existingThread.customerTag;
        }
      }
    });
    return Array.from(map.values())
      .map((t) => ({
        ...t,
        messages: [...t.messages].sort((a, b) => a.createdAtMs - b.createdAtMs),
      }))
      .sort((a, b) => b.latestCreatedAtMs - a.latestCreatedAtMs);
  }, [clientCareMessages]);

  if (!open) return null;

  const handleToggleAdminSound = () => {
    if (onToggleAdminSound) {
      onToggleAdminSound();
      return;
    }
    setInternalSoundEnabled((prev) => {
      const next = !prev;
      saveAdminSoundEnabled(next);
      if (next) {
        playAdminNotificationChime();
      }
      return next;
    });
  };

  const requiresWorkspaceAuth = role !== 'artisan';
  const phoneLooksValid = phone.trim().length > 0 ? isValidSyrianOrIntlPhone(phone) : null;

  const handleGoogleSignIn = async () => {
    setIsBusy(true);
    setNotice(null);
    setAuthHelpError(null);
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      if (res.user.displayName && !fullName.trim()) {
        setFullName(res.user.displayName);
      }
      if (res.user.email) {
        setOptionalEmail(res.user.email);
      }
      setNotice({
        text: isAr
          ? 'تم ربط حساب Google بنجاح. يمكنك متابعة تعبئة بياناتك.'
          : 'Google account connected successfully. Continue filling your details.',
      });
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر تسجيل الدخول عبر Google.'
              : 'Google sign-in failed.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleEmailPasswordAuth = async () => {
    const cleanEmail = authEmail.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthHelpError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }
    if (authPassword.length < 6) {
      setAuthHelpError(
        isAr
          ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    setIsBusy(true);
    setAuthHelpError(null);
    setNotice(null);
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, authPassword);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() }).catch(() => {});
        }
        await sendEmailVerification(cred.user).catch(() => {});
        setOptionalEmail(cleanEmail);
        setNotice({
          text: isAr
            ? 'تم إنشاء حساب الشريك وربطه بنجاح (Firebase Auth UID).'
            : 'Partner account created and linked successfully.',
        });
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, authPassword);
        setOptionalEmail(cred.user.email || cleanEmail);
        if (cred.user.displayName && !fullName.trim()) {
          setFullName(cred.user.displayName);
        }
        setNotice({
          text: isAr
            ? 'تم تسجيل الدخول بالبريد الإلكتروني بنجاح.'
            : 'Signed in with email and password successfully.',
        });
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setAuthHelpError(
          isAr
            ? 'ميزة البريد وكلمة المرور غير مفعّلة بعد في وحدة تحكم Firebase (Authentication → Sign-in method → Email/Password). يمكنك تفعيلها من Firebase Console أو استخدام "الدخول السريع عبر Google" فوراً.'
            : 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Enable it there or use Continue with Google immediately.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthHelpError(
          isAr
            ? 'هذا البريد مسجل مسبقاً — يرجى التبديل إلى "تسجيل الدخول" أدناه أو استخدام Google.'
            : 'This email is already registered — switch to Sign In or use Google.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setAuthHelpError(
          isAr
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
            : 'Incorrect email or password.'
        );
      } else {
        setAuthHelpError(
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر إتمام المصادقة بالبريد الإلكتروني.'
              : 'Email authentication failed.'
        );
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleGovernorateSelect = (govId: string) => {
    setGovernorate(govId);
    const gov = GOVERNORATE_BY_ID[govId];
    if (gov) {
      setPinLat(gov.lat);
      setPinLng(gov.lng);
      pickerLeafletRef.current?.flyTo([gov.lat, gov.lng], 11, { duration: 0.45 });
    }
  };

  const toggleWorkshopSpecialty = (specId: string) => {
    setWorkshopSpecialties((prev) =>
      prev.includes(specId) ? prev.filter((x) => x !== specId) : [...prev, specId]
    );
  };

  const toggleFabricType = (fabricId: string) => {
    setAvailableFabricTypes((prev) =>
      prev.includes(fabricId) ? prev.filter((x) => x !== fabricId) : [...prev, fabricId]
    );
  };

  const toggleCoveredGov = (govId: string) => {
    setCoveredGovernorates((prev) =>
      prev.includes(govId) ? prev.filter((x) => x !== govId) : [...prev, govId]
    );
  };

  const handleFillSampleData = () => {
    const jitterLat = (Math.random() - 0.5) * 0.018;
    const jitterLng = (Math.random() - 0.5) * 0.018;
    const setGovCoords = (govId: string) => {
      setGovernorate(govId);
      const gov = GOVERNORATE_BY_ID[govId];
      if (gov) {
        const lat = Number((gov.lat + jitterLat).toFixed(5));
        const lng = Number((gov.lng + jitterLng).toFixed(5));
        setPinLat(lat);
        setPinLng(lng);
        pickerLeafletRef.current?.flyTo([lat, lng], 11, { duration: 0.4 });
      }
    };

    setSubmittedMember(null);
    setAuthHelpError(null);

    if (role === 'workshop_manager') {
      setFullName(isAr ? 'عمر الحسن' : 'Omar Al-Hassan');
      setBirthDate('1989-05-14');
      setPhone('0933482910');
      setOptionalEmail('yasmin.atelier@lavender-demo.sy');
      setAuthEmail('yasmin.atelier@lavender-demo.sy');
      setGovCoords('damascus');
      setDistrict(isAr ? 'أبو رمانة' : 'Abu Rummaneh');
      setFacilityName(
        isAr ? 'مشغل الياسمين للخياطة الفاخرة' : 'Al-Yasmin Couture Atelier'
      );
      setWorkshopSpecialties(['fabrics', 'denim']);
      setWeeklyCapacityUnits('120');
      setWorkerCount('11');
      setSpecialty(
        isAr
          ? 'معاطف جوخ مبطنة وبناطيل جينز عالية الخصر'
          : 'Lined winter wool coats & high-waist denim jeans'
      );
    } else if (role === 'fabric_merchant') {
      setFullName(isAr ? 'طارق الشهابي' : 'Tarek Al-Shihabi');
      setBirthDate('1985-11-22');
      setPhone('0944715302');
      setOptionalEmail('shihabi.fabrics@lavender-demo.sy');
      setAuthEmail('shihabi.fabrics@lavender-demo.sy');
      setGovCoords('aleppo');
      setDistrict(isAr ? 'العزيزية' : 'Al-Aziziyah');
      setFacilityName(
        isAr ? 'دار الشهابي للأقمشة والجوخ' : 'Al-Shihabi Textiles Warehouse'
      );
      setAvailableFabricTypes(['wool', 'velvet', 'cashmere']);
      setMinOrderQuantity(isAr ? 'رول واحد (35 متر)' : '1 Roll (35 Meters)');
      setSpecialty(
        isAr ? 'توريد رولات الجوخ والمخمل الشتوي' : 'Winter wool & velvet fabric rolls'
      );
    } else if (role === 'designer') {
      setFullName(isAr ? 'لينا العظم' : 'Lina Al-Azm');
      setBirthDate('1994-03-19');
      setPhone('0988124567');
      setOptionalEmail('lina.design@lavender-demo.sy');
      setAuthEmail('lina.design@lavender-demo.sy');
      setGovCoords('latakia');
      setDistrict(isAr ? 'المشروع السابع' : 'Project 7');
      setFacilityName(isAr ? 'استوديو لينا للباترون' : 'Lina Atelier Studio');
      setSpecialty(
        isAr
          ? 'تصميم المعاطف الشتوية وفساتين الكبسولة'
          : 'Winter coats & seasonal capsule design'
      );
      setYearsOfExperience('6');
      setPortfolioUrl('https://behance.net/lavender-atelier-demo');
    } else if (role === 'artisan') {
      setFullName(isAr ? 'سميرة الدمشقي' : 'Samira Al-Dimashqi');
      setBirthDate('1991-08-07');
      setPhone('0991642085');
      setOptionalEmail('');
      setGovCoords('homs');
      setDistrict(isAr ? 'الوعر' : 'Al-Waer');
      setFacilityName('');
      setSpecialty(
        isAr
          ? 'تطريز يدوي دمشقي وتشطيب معاطف الكشمير'
          : 'Damascene hand embroidery & cashmere finishing'
      );
      setYearsOfExperience('9');
    } else if (role === 'shipping_partner') {
      setFullName(isAr ? 'باسل قسومة' : 'Bassel Qassoumeh');
      setBirthDate('1988-02-28');
      setPhone('0955390144');
      setOptionalEmail('express.shipping@lavender-demo.sy');
      setAuthEmail('express.shipping@lavender-demo.sy');
      setGovCoords('tartous');
      setDistrict(isAr ? 'الكورنيش البحري' : 'Sea Corniche');
      setFacilityName(
        isAr ? 'لافندر إكسبرس للتوصيل السريع' : 'Lavender Express Logistics'
      );
      setAvgDeliveryFeeUsd('6.5');
      setCoveredGovernorates([
        'latakia',
        'tartous',
        'damascus',
        'homs',
        'hama',
        'aleppo',
      ]);
      setSpecialty(
        isAr ? 'شحن وتوصيل سريع بين المحافظات' : 'Express inter-governorate courier'
      );
    }

    if (joinStep === 1) {
      setJoinStep(2);
    }
    setNotice({
      text: isAr
        ? `تمت تعبئة جميع الحقول لبيانات (${ROLE_METADATA[role].labelAr}) التجريبية بنجاح — يمكنكِ المتابعة والإرسال فوراً.`
        : `Sample test data filled for ${ROLE_METADATA[role].labelEn} — ready to review and submit.`,
    });
  };

  const handleStep2Next = () => {
    setNotice(null);
    if (requiresWorkspaceAuth && !fbUser) {
      setNotice({
        text: isAr
          ? 'هذا الدور يتطلب ربط حسابك عبر Google أو البريد الإلكتروني وكلمة المرور أولاً لتفعيل لوحة الشركاء.'
          : 'This role requires signing in via Google or Email & Password first to activate your partner dashboard.',
        isError: true,
      });
      return;
    }
    if (fullName.trim().length < 2) {
      setNotice({
        text: isAr ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' : 'Please enter your full name.',
        isError: true,
      });
      return;
    }
    if (!birthDate.trim()) {
      setNotice({
        text: isAr ? 'يرجى تحديد تاريخ التولد.' : 'Please select your date of birth.',
        isError: true,
      });
      return;
    }
    if (!isValidSyrianOrIntlPhone(phone)) {
      setNotice({
        text: isAr
          ? 'يرجى إدخال رقم هاتف / واتساب صحيح (مثال: 09XXXXXXXX أو +9639XXXXXXXX).'
          : 'Please enter a valid phone / WhatsApp number (e.g. 09XXXXXXXX or +9639XXXXXXXX).',
        isError: true,
      });
      return;
    }
    if (!district.trim()) {
      setNotice({
        text: isAr ? 'يرجى كتابة اسم الحي أو المنطقة.' : 'Please enter your neighborhood / district.',
        isError: true,
      });
      return;
    }
    setJoinStep(3);
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (requiresWorkspaceAuth && !fbUser) {
      setJoinStep(2);
      setNotice({
        text: isAr
          ? 'يرجى إتمام تسجيل الدخول عبر Google أو البريد الإلكتروني في الخطوة الثانية.'
          : 'Please complete Google or Email authentication in Step 2.',
        isError: true,
      });
      return;
    }

    // Build validated role-specific payload
    let computedSpecialty = specialty.trim();
    let computedFabricFocus = fabricFocus.trim();
    let computedFacility = facilityName.trim();

    if (role === 'workshop_manager') {
      if (!computedFacility) {
        setNotice({
          text: isAr ? 'يرجى إدخال اسم المشغل.' : 'Please enter your workshop name.',
          isError: true,
        });
        return;
      }
      const selectedLabels = WORKSHOP_SPECIALTY_OPTIONS.filter((opt) =>
        workshopSpecialties.includes(opt.id)
      ).map((opt) => (isAr ? opt.ar : opt.en));
      if (!computedSpecialty && selectedLabels.length === 0) {
        setNotice({
          text: isAr
            ? 'يرجى اختيار تخصص المشغل (جينز، أقمشة، تريكو، تطريز).'
            : 'Please select at least one workshop specialty.',
          isError: true,
        });
        return;
      }
      if (!computedSpecialty) {
        computedSpecialty = selectedLabels.join(' · ');
      } else if (selectedLabels.length > 0) {
        computedSpecialty = `${selectedLabels.join(' · ')} — ${computedSpecialty}`;
      }
      if (!(Number(weeklyCapacityUnits) > 0) || !(Number(workerCount) > 0)) {
        setNotice({
          text: isAr
            ? 'يرجى إدخال الطاقة الإنتاجية الأسبوعية وعدد العمال.'
            : 'Please enter weekly production capacity and worker count.',
          isError: true,
        });
        return;
      }
    } else if (role === 'fabric_merchant') {
      if (!computedFacility) {
        setNotice({
          text: isAr ? 'يرجى إدخال اسم المحل أو المستودع.' : 'Please enter store or warehouse name.',
          isError: true,
        });
        return;
      }
      if (availableFabricTypes.length === 0) {
        setNotice({
          text: isAr
            ? 'يرجى اختيار نوع واحد على الأقل من الأقمشة المتوفرة.'
            : 'Please select at least one available fabric type.',
          isError: true,
        });
        return;
      }
      if (!minOrderQuantity.trim()) {
        setNotice({
          text: isAr ? 'يرجى تحديد الحد الأدنى للطلب.' : 'Please enter the minimum order quantity.',
          isError: true,
        });
        return;
      }
      const fabricLabels = FABRIC_TYPE_OPTIONS.filter((f) =>
        availableFabricTypes.includes(f.id)
      ).map((f) => (isAr ? f.ar : f.en));
      computedFabricFocus = fabricLabels.join(' · ');
      if (!computedSpecialty) {
        computedSpecialty = `${isAr ? 'توريد أقمشة:' : 'Fabric Supply:'} ${computedFabricFocus}`;
      }
    } else if (role === 'designer') {
      if (!computedSpecialty) {
        setNotice({
          text: isAr ? 'يرجى كتابة التخصص التصميمي.' : 'Please enter your design specialty.',
          isError: true,
        });
        return;
      }
      if (yearsOfExperience.trim() === '' || Number(yearsOfExperience) < 0) {
        setNotice({
          text: isAr ? 'يرجى إدخال عدد سنوات الخبرة.' : 'Please enter years of experience.',
          isError: true,
        });
        return;
      }
      if (!portfolioUrl.trim()) {
        setNotice({
          text: isAr
            ? 'يرجى إرفاق رابط الشهادات أو ملف الأعمال (Google Drive / Behance).'
            : 'Please provide your portfolio or certificates URL (Google Drive / Behance).',
          isError: true,
        });
        return;
      }
    } else if (role === 'artisan') {
      if (!computedSpecialty) {
        setNotice({
          text: isAr ? 'يرجى كتابة التخصص الحرفي.' : 'Please enter your craft specialty.',
          isError: true,
        });
        return;
      }
    } else if (role === 'shipping_partner') {
      if (!computedFacility) {
        setNotice({
          text: isAr ? 'يرجى إدخال اسم شركة الشحن أو مكتب التوصيل.' : 'Please enter shipping company name.',
          isError: true,
        });
        return;
      }
      if (coveredGovernorates.length === 0) {
        setNotice({
          text: isAr
            ? 'يرجى اختيار محافظة واحدة على الأقل ضمن نطاق التغطية.'
            : 'Please select at least one covered governorate.',
          isError: true,
        });
        return;
      }
      if (!(Number(avgDeliveryFeeUsd) >= 0) || avgDeliveryFeeUsd.trim() === '') {
        setNotice({
          text: isAr ? 'يرجى إدخال متوسط تسعيرة التوصيل.' : 'Please enter average delivery fee.',
          isError: true,
        });
        return;
      }
      if (!computedSpecialty) {
        computedSpecialty = isAr
          ? `شحن وتوصيل (${coveredGovernorates.length} محافظة)`
          : `Logistics Delivery (${coveredGovernorates.length} governorates)`;
      }
    }

    setIsBusy(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        email: (fbUser?.email || optionalEmail.trim() || authEmail.trim()) || undefined,
        facilityName: computedFacility || undefined,
        birthDate: birthDate.trim(),
        phone: phone.trim(),
        role,
        governorate,
        district: district.trim(),
        lat: pinLat,
        lng: pinLng,
        specialty: computedSpecialty.slice(0, 160),
        fabricFocus: computedFabricFocus ? computedFabricFocus.slice(0, 160) : undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        weeklyCapacityUnits:
          role === 'workshop_manager' ? Number(weeklyCapacityUnits) : undefined,
        workerCount: role === 'workshop_manager' ? Number(workerCount) : undefined,
        availableFabricTypes:
          role === 'fabric_merchant' ? availableFabricTypes : undefined,
        minOrderQuantity:
          role === 'fabric_merchant' ? minOrderQuantity.trim() : undefined,
        yearsOfExperience:
          role === 'designer' || role === 'artisan'
            ? Math.max(0, Math.round(Number(yearsOfExperience) || 0))
            : undefined,
        coveredGovernorates:
          role === 'shipping_partner' ? coveredGovernorates : undefined,
        avgDeliveryFeeUsd:
          role === 'shipping_partner' ? Number(avgDeliveryFeeUsd) : undefined,
      };

      const savedProfile = await registerPartnerInFirestore(payload);

      onProfileSaved(savedProfile);
      setAdminUsersList((prev) => [
        savedProfile,
        ...prev.filter(
          (u) => (u.memberId || u.uid) !== (savedProfile.memberId || savedProfile.uid)
        ),
      ]);
      setSubmittedMember(savedProfile);
      if (adminSoundEnabled && isBootstrapSuperAdmin) {
        playAdminNotificationChime();
      }
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر حفظ طلب التسجيل.'
              : 'Failed to submit registration.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSavePartnerWorkspace = async () => {
    if (!myProfile) return;
    setIsBusy(true);
    setNotice(null);
    const updatedProfile: CommunityUserProfile = {
      ...myProfile,
      capacityUnitsPerMonth: Math.max(0, Math.round(Number(wsCapacity) || 0)),
      availableStockUnits: Math.max(0, Math.round(Number(wsStock) || 0)),
      capacityNotes: wsNotes.trim(),
      portfolioUrl: wsPortfolio.trim() || myProfile.portfolioUrl,
    };

    try {
      if (fbUser?.emailVerified) {
        await updateMyPartnerWorkspaceInFirestore({
          capacityUnitsPerMonth: updatedProfile.capacityUnitsPerMonth,
          availableStockUnits: updatedProfile.availableStockUnits,
          capacityNotes: updatedProfile.capacityNotes,
          portfolioUrl: updatedProfile.portfolioUrl,
        });
      }
      onProfileSaved(updatedProfile);
      setNotice({
        text: isAr
          ? 'تم تحديث الطاقة الإنتاجية ومخزون المنشأة بنجاح.'
          : 'Facility capacity & inventory updated successfully.',
      });
    } catch {
      setNotice({
        text: isAr ? 'تعذر حفظ التحديثات.' : 'Could not update workspace.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim() || !staffSpecialty.trim() || !staffPhone.trim()) return;
    const ownerUid = fbUser?.uid ?? myProfile?.uid ?? 'local-partner';
    const member: TeamStaffMember = {
      id: `staff-${Date.now().toString(36)}`,
      ownerUid,
      fullName: staffName.trim(),
      birthDate: staffBirthDate.trim() || undefined,
      specialty: staffSpecialty.trim(),
      phone: staffPhone.trim(),
      createdAtMs: Date.now(),
    };

    setIsBusy(true);
    try {
      if (fbUser?.emailVerified) {
        await savePartnerStaffMemberToFirestore(ownerUid, member);
      }
      setStaffList((prev) => [member, ...prev]);
      setStaffName('');
      setStaffBirthDate('');
      setStaffSpecialty('');
      setStaffPhone('');
      setNotice({
        text: isAr
          ? `تمت إضافة "${member.fullName}" إلى فريق العمل.`
          : `Added "${member.fullName}" to your team.`,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteStaff = async (memberId: string) => {
    const ownerUid = fbUser?.uid ?? myProfile?.uid ?? 'local-partner';
    if (fbUser?.emailVerified) {
      await deletePartnerStaffMemberFromFirestore(ownerUid, memberId).catch(() => {});
    }
    setStaffList((prev) => prev.filter((m) => m.id !== memberId));
  };

  const handleSaveGovRate = async (rate: GovernorateShippingRate) => {
    const parsedFee = Math.max(
      0,
      Math.round((Number(rateDrafts[rate.id] ?? rate.feeUsd) || 0) * 100) / 100
    );
    const updatedRate: GovernorateShippingRate = {
      ...rate,
      feeUsd: parsedFee,
    };

    setIsBusy(true);
    try {
      if (fbUser?.emailVerified) {
        await saveShippingRateToFirestore(updatedRate);
      }
      await onUpdateShippingRate(updatedRate);
      setNotice({
        text: isAr
          ? `تم تحديث أجرة التوصيل لمحافظة ${rate.governorateNameAr} إلى $${parsedFee}.`
          : `Updated ${rate.governorateNameEn} delivery rate to $${parsedFee}.`,
      });
    } catch {
      setNotice({
        text: isAr
          ? 'تحديث الأسعار في Firebase يتطلب حساب شحن موثق أو الإدارة العليا.'
          : 'Updating Firebase rates requires a verified shipping partner or super admin.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: 'preparing' | 'in_transit' | 'delivered'
  ) => {
    setIsBusy(true);
    try {
      if (fbUser?.emailVerified) {
        await updateOrderFulfillmentStatus(orderId, status);
      }
      setOrdersList((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      setNotice({
        text: isAr
          ? `تم تحديث حالة الشحنة إلى "${SHIPMENT_STATUS_LABELS[status].ar}".`
          : `Shipment updated to "${SHIPMENT_STATUS_LABELS[status].en}".`,
      });
    } catch {
      setNotice({
        text: isAr
          ? 'تحديث حالة الطلبات متاح للشريك الموثق أو الإدارة العليا.'
          : 'Order status update requires verified shipping partner or admin access.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyAction = async (
    partner: CommunityUserProfile,
    nextStatus: 'verified' | 'rejected'
  ) => {
    setIsBusy(true);
    setNotice(null);
    try {
      if (fbUser?.emailVerified && isBootstrapSuperAdmin) {
        await verifyOrRejectPartnerInFirestore(partner, nextStatus);
      }
      await onAdminApproveOrReject(partner, nextStatus);

      const targetKey = partner.memberId || partner.uid;
      setAdminUsersList((prev) =>
        prev.map((u) =>
          (u.memberId || u.uid) === targetKey
            ? { ...u, verificationStatus: nextStatus, verified: nextStatus === 'verified' }
            : u
        )
      );
      setNotice({
        text:
          nextStatus === 'verified'
            ? isAr
              ? `تم توثيق "${partner.facilityName || partner.fullName}" وإدراجه على الخريطة العامة ✓`
              : `Verified "${partner.facilityName || partner.fullName}" and published to live map ✓`
            : isAr
              ? `تم رفض طلب "${partner.fullName}".`
              : `Marked "${partner.fullName}" as rejected.`,
      });
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر تحديث حالة توثيق الشريك في Firebase Firestore.'
              : 'Failed to update partner verification status in Firebase Firestore.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenNewJoinForm = () => {
    setSubmittedMember(null);
    setJoinStep(1);
    setNotice(null);
    setAuthHelpError(null);
    setActiveTab('join');
  };

  const handleScheduleMeetingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeGoogleMeetUrl(meetUrl);
    if (!meetTitle.trim() || !isValidGoogleMeetUrl(normalized)) {
      setNotice({
        text: isAr
          ? 'يرجى إدخال عنوان الاجتماع ورابط Google Meet صحيح يبدأ بـ https://meet.google.com/'
          : 'Please enter a meeting title and valid https://meet.google.com/ link.',
        isError: true,
      });
      return;
    }
    setIsBusy(true);
    setNotice(null);
    try {
      const targetIsRole = meetTarget.startsWith('role:');
      const targetRoleValue = targetIsRole
        ? (meetTarget.replace('role:', '') as UserRole)
        : meetTarget === 'all'
          ? 'all'
          : undefined;
      const targetUidValue =
        meetTarget === 'all' || targetIsRole ? 'all' : meetTarget;

      await onSaveMeeting({
        id: `meet-${Date.now().toString(36)}`,
        title: meetTitle.trim(),
        scheduledAt: meetScheduledAt.trim() || '2026-12-12 18:00',
        meetUrl: normalized,
        targetUid: targetUidValue,
        targetRole: targetRoleValue,
        notes: meetNotes.trim() || undefined,
        isActive: true,
        createdBy: fbUser?.uid ?? myProfile?.uid ?? 'admin',
        createdAtMs: Date.now(),
      });
      setMeetTitle('');
      setMeetNotes('');
      setMeetUrl('https://meet.google.com/');
      setShowMeetForm(false);
      setNotice({
        text: isAr
          ? 'تمت جدولة غرفة Google Meet وإتاحتها للشريك المعني ✓'
          : 'Google Meet session scheduled and published to partner dashboard ✓',
      });
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر جدولة الاجتماع.'
              : 'Could not schedule meeting.',
        isError: true,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handlePublishFabricOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerFabricType.trim()) return;
    setIsBusy(true);
    setNotice(null);
    try {
      const merchantName =
        myProfile?.facilityName ||
        myProfile?.fullName ||
        fbUser?.displayName ||
        (isAr ? 'مورّد أقمشة معتمد' : 'Verified Fabric Merchant');
      await onSaveFabricOffer({
        id: `offer-${Date.now().toString(36)}`,
        merchantUid: fbUser?.uid ?? myProfile?.uid ?? 'local-merchant',
        merchantName,
        governorate: myProfile?.governorate ?? 'latakia',
        fabricType: offerFabricType.trim(),
        colorSummary: offerColors.trim() || undefined,
        rollsCount: Math.max(0, Math.round(Number(offerRolls) || 0)),
        availableMeters: Math.max(0, Math.round(Number(offerMeters) || 0)),
        pricePerMeterUsd: Math.max(0, Math.round((Number(offerPriceUsd) || 0) * 100) / 100),
        status: 'available',
        notes: offerNotes.trim() || undefined,
        createdAtMs: Date.now(),
      });
      setOfferFabricType('');
      setOfferColors('');
      setOfferNotes('');
      setShowOfferForm(false);
      setNotice({
        text: isAr
          ? 'تم إرسال طلب التزويد الفوري وعرضه على الإدارة والمشاغل ✓'
          : 'Instant fabric supply offer broadcast to Admin & Workshops ✓',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    if (!fbUser) {
      setNotice({
        text: isAr
          ? 'لإرسال رسالة فورية عبر الماسنجر، يرجى تسجيل الدخول بحساب Google أو البريد أولاً.'
          : 'Please sign in with Google or Email first to send real-time Firestore messages.',
        isError: true,
      });
      return;
    }
    const senderName =
      effectiveRole === 'super_admin'
        ? isAr
          ? 'إدارة لافندر العليا (Admin)'
          : 'Lavender Super Admin'
        : myProfile?.facilityName ||
          myProfile?.fullName ||
          fbUser?.displayName ||
          (isAr ? 'شريك لافندر' : 'Lavender Partner');
    try {
      const sent = await onSendChatMessage(
        clean,
        senderName,
        effectiveRole ?? 'workshop_manager'
      );
      if (sent) {
        setChatInput('');
      } else {
        setNotice({
          text: isAr
            ? 'تعذر إرسال الرسالة إلى قاعدة البيانات حالياً.'
            : 'Could not send message to Firestore right now.',
          isError: true,
        });
      }
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر إرسال الرسالة عبر الماسنجر.'
              : 'Failed to send messenger update.',
        isError: true,
      });
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rbac-portal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalDialogRef}
        className="sheets-modal is-rbac-portal"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <div className="sheets-modal-header">
          <div>
            <span className="modal-kicker">
              {isAr
                ? 'منظومة الصلاحيات والمجتمع · RBAC'
                : 'LAVENDER COMMUNITY & RBAC PORTAL'}
            </span>
            <h2 id="rbac-portal-modal-title" className="modal-title">
              {isAr
                ? 'الانضمام للمجتمع وبوابات الشركاء الذكية'
                : 'Join Community & Smart Role Workspaces'}
            </h2>
          </div>

          <div className="admin-header-cta-group">
            {hasAdminWorkspaceAccess && (
              <button
                type="button"
                className={`rbac-sound-btn${adminSoundEnabled ? ' is-enabled' : ''}`}
                aria-pressed={adminSoundEnabled}
                onClick={handleToggleAdminSound}
                title={
                  adminSoundEnabled
                    ? isAr
                      ? 'التنبيهات الصوتية مفعّلة — انقر لكتم الصوت'
                      : 'Audio alerts active — click to mute'
                    : isAr
                      ? 'انقر لتفعيل نغمة التنبيهات الصوتية'
                      : 'Click to enable audio alerts'
                }
              >
                <span>
                  {isAr
                    ? adminSoundEnabled
                      ? 'تفعيل الصوت 🔔 (مفعّل)'
                      : 'تفعيل الصوت 🔔 (مكتوم)'
                    : adminSoundEnabled
                      ? 'Sound Alerts 🔔 (On)'
                      : 'Sound Alerts 🔔 (Muted)'}
                </span>
                {pendingRequestsCount > 0 && (
                  <span
                    className="rbac-alert-badge tabular-nums"
                    aria-label={
                      isAr
                        ? `${pendingRequestsCount} طلبات جديدة قيد الانتظار`
                        : `${pendingRequestsCount} pending requests`
                    }
                  >
                    {pendingRequestsCount}
                  </span>
                )}
              </button>
            )}

            {fbUser ? (
              <div className="rbac-user-pill">
                <span>{fbUser.email}</span>
                <button
                  type="button"
                  className="btn-inline-link"
                  onClick={() => logout()}
                >
                  {isAr ? 'خروج' : 'Sign out'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-gold-outline"
                disabled={isBusy}
                onClick={handleGoogleSignIn}
              >
                {isAr ? 'تسجيل الدخول بـ Google' : 'Sign in with Google'}
              </button>
            )}

            <button
              type="button"
              className="drawer-close-btn"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق النافذة' : 'Close dialog'}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Navigation Tabs inside Portal */}
        <div className="admin-modal-tabs">
          <button
            type="button"
            className={`admin-tab-btn${activeTab === 'join' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('join')}
          >
            {isAr
              ? 'شارك معنا / تسجيل شريك جديد'
              : 'Join Community Registration'}
          </button>
          <button
            type="button"
            className={`admin-tab-btn${activeTab === 'workspace' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('workspace')}
          >
            {isAr ? 'بوابتي الذكية (حسب الصلاحية)' : 'Smart Role Workspace'}
            {pendingRequestsCount > 0 && hasAdminWorkspaceAccess ? (
              <span className="rbac-alert-badge tabular-nums">
                {pendingRequestsCount}
              </span>
            ) : (
              myProfile &&
              myProfile.verificationStatus === 'pending' && (
                <span className="admin-tab-count">!</span>
              )
            )}
          </button>
        </div>

        {notice && (
          <div
            className={`sheets-notice${notice.isError ? ' is-error' : ''}`}
            role="status"
          >
            {notice.text}
          </div>
        )}

        <div className="sheets-modal-body">
          {/* TAB 1: SMART MULTI-STEP JOIN COMMUNITY WIZARD */}
          {activeTab === 'join' && (
            <div className="join-wizard-root">
              {isBootstrapSuperAdmin && (
                <div className="join-mock-bar">
                  <div className="join-mock-bar-info">
                    <span className="join-mock-pill-tag">
                      {isAr
                        ? 'أداة اختبار الإدارة العليا (Super Admin)'
                        : 'Super Admin Test Utility'}
                    </span>
                    <span className="join-mock-sub">
                      {isAr
                        ? 'ظاهرة للمديرة فقط — تعبئة وإرسال طلب تجريبي فوري إلى Firebase Firestore لاختبار الجرس والمراجعة.'
                        : 'Visible to Super Admin only — prefill realistic test data and submit directly to Firebase Firestore.'}
                    </span>
                  </div>

                  <div className="join-mock-actions">
                    <button
                      type="button"
                      className="btn btn-gold-outline join-autofill-btn"
                      onClick={handleFillSampleData}
                    >
                      {isAr ? 'تعبئة بيانات تجريبية' : 'Fill Sample Data'}
                    </button>
                  </div>
                </div>
              )}

              {submittedMember ? (
                <div className="join-confirmation-card" role="status">
                  <div className="join-confirm-icon" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M20 6L9 17L4 12"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  <div className="join-confirm-status-row">
                    <span className="rbac-badge-pending">
                      {isAr
                        ? 'الحالة: قيد المراجعة والتوثيق (Pending · Verified: False)'
                        : 'Status: Pending Verification (verified: false)'}
                    </span>
                    <span className="join-confirm-ref tabular-nums" dir="ltr">
                      REF: {submittedMember.memberId || submittedMember.uid}
                    </span>
                  </div>

                  <h3 className="join-confirm-title">
                    {isAr
                      ? 'تم استلام طلب الانضمام بنجاح'
                      : 'Community Application Received Successfully'}
                  </h3>

                  <div className="join-confirm-bilingual">
                    <p className="join-confirm-ar" dir="rtl">
                      تم استلام طلبك بنجاح وحفظه مباشرة في قاعدة بيانات{' '}
                      <strong>Firebase Firestore</strong>، ووصل تنبيه فوري إلى لوحة إدارة{' '}
                      <strong>Lavender Fields</strong> للمراجعة والتوثيق.
                    </p>
                    <p className="join-confirm-en" dir="ltr">
                      Your application has been saved directly to{' '}
                      <strong>Firebase Firestore</strong> and triggered a real-time alert inside the{' '}
                      <strong>Lavender Fields</strong> Admin Review Queue.
                    </p>
                  </div>

                  <div className="join-confirm-summary">
                    <div>
                      <span>{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
                      <strong>{submittedMember.fullName}</strong>
                    </div>
                    <div>
                      <span>{isAr ? 'الدور المطلوب' : 'Selected Role'}</span>
                      <strong>
                        {isAr
                          ? ROLE_METADATA[submittedMember.role].labelAr
                          : ROLE_METADATA[submittedMember.role].labelEn}
                      </strong>
                    </div>
                    <div>
                      <span>{isAr ? 'المحافظة والحي' : 'Location'}</span>
                      <strong>
                        {getGovernorateLabel(submittedMember.governorate, lang)}
                        {submittedMember.district ? ` · ${submittedMember.district}` : ''}
                      </strong>
                    </div>
                    <div>
                      <span>{isAr ? 'الإحداثيات الجغرافية' : 'Map Coordinates'}</span>
                      <strong className="tabular-nums" dir="ltr">
                        {submittedMember.lat.toFixed(4)}, {submittedMember.lng.toFixed(4)}
                      </strong>
                    </div>
                  </div>

                  <div className="join-confirm-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setPreviewRole(null);
                        setActiveTab('workspace');
                      }}
                    >
                      {isAr
                        ? 'مراجعة واعتماد الطلب في لوحة الإدارة (RBAC)'
                        : 'Open Admin Review Queue (RBAC)'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold-outline"
                      onClick={() => {
                        setSubmittedMember(null);
                        setJoinStep(1);
                      }}
                    >
                      {isAr ? 'تعديل أو إرسال طلب آخر' : 'Edit or Submit Another'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={onClose}>
                      {isAr ? 'إغلاق' : 'Close'}
                    </button>
                  </div>
                </div>
              ) : (
                <form className="rbac-join-form" onSubmit={handleSubmitRegistration}>
                  {/* 3-Step Horizontal Progress Stepper */}
                  <nav
                    className="join-stepper"
                    aria-label={isAr ? 'خطوات التسجيل' : 'Registration steps'}
                  >
                    {[
                      {
                        step: 1 as const,
                        ar: 'اختيار الدور',
                        en: 'Select Role',
                      },
                      {
                        step: 2 as const,
                        ar: 'المصادقة والبيانات الأساسية',
                        en: 'Smart Auth & Basic Info',
                      },
                      {
                        step: 3 as const,
                        ar: 'البيانات المهنية والخريطة',
                        en: 'Role Specs & Map Pin',
                      },
                    ].map((item) => {
                      const isActive = joinStep === item.step;
                      const isDone = joinStep > item.step;
                      return (
                        <button
                          key={item.step}
                          type="button"
                          className={`join-step-item${isActive ? ' is-active' : ''}${isDone ? ' is-done' : ''}`}
                          onClick={() => {
                            if (item.step < joinStep) {
                              setNotice(null);
                              setJoinStep(item.step);
                            }
                          }}
                        >
                          <span className="join-step-num tabular-nums">
                            {isDone ? '✓' : item.step}
                          </span>
                          <span className="join-step-label">
                            {isAr ? item.ar : item.en}
                          </span>
                        </button>
                      );
                    })}
                  </nav>

                  {/* STEP 1: SELECT ROLE CARDS */}
                  {joinStep === 1 && (
                    <div className="join-step-panel">
                      <div className="join-step-intro">
                        <h3>
                          {isAr
                            ? 'الخطوة الأولى — اختاري دورك في منظومة لافندر فيلدز'
                            : 'Step 1 — Choose Your Role in Lavender Fields'}
                        </h3>
                        <p>
                          {isAr
                            ? 'يتم تخصيص حقول التسجيل وبوابة الصلاحيات تلقائياً بناءً على نوع دورك.'
                            : 'Registration fields and partner workspace capabilities adapt dynamically to your chosen role.'}
                        </p>
                      </div>

                      <div className="join-role-grid">
                        {[
                          {
                            id: 'workshop_manager' as PublicPartnerRole,
                            titleAr: 'صاحب مشغل',
                            titleEn: 'Workshop Manager',
                            subAr: 'إدارة ورشة الخياطة، العمال، والطاقة الإنتاجية الأسبوعية',
                            subEn: 'Manage sewing floor, team roster & weekly production',
                            badgeAr: 'لوحة إدارة ورشة + خريطة',
                            badgeEn: 'Workshop Dashboard + Map',
                            icon: (
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M4 17V7C4 5.9 4.9 5 6 5H13L20 12V17C20 18.1 19.1 19 18 19H6C4.9 19 4 18.1 4 17Z" stroke="currentColor" strokeWidth="1.7" />
                                <path d="M8 14H16M8 10H12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                              </svg>
                            ),
                          },
                          {
                            id: 'fabric_merchant' as PublicPartnerRole,
                            titleAr: 'تاجر أقمشة',
                            titleEn: 'Fabric Merchant',
                            subAr: 'عرض رولات الجوخ والمخمل والجينز والرد على طلبات التزويد',
                            subEn: 'Supply wool, velvet, denim & silk rolls directly to ateliers',
                            badgeAr: 'لوحة توريد ومخزون + خريطة',
                            badgeEn: 'Supply & Stock Portal + Map',
                            icon: (
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <ellipse cx="12" cy="7" rx="7" ry="3" stroke="currentColor" strokeWidth="1.7" />
                                <path d="M5 7V17C5 18.66 8.13 20 12 20C15.87 20 19 18.66 19 17V7" stroke="currentColor" strokeWidth="1.7" />
                                <path d="M5 12C5 13.66 8.13 15 12 15C15.87 15 19 13.66 19 12" stroke="currentColor" strokeWidth="1.7" />
                              </svg>
                            ),
                          },
                          {
                            id: 'designer' as PublicPartnerRole,
                            titleAr: 'موهبة تصميم',
                            titleEn: 'Design Talent',
                            subAr: 'عرض أعمالك، المشاركة في تحدي الكبسولة الشهري، والحصول على توثيق الدار',
                            subEn: 'Showcase portfolio, join Monthly Capsule Challenge & get verified',
                            badgeAr: 'ملف إبداعي وتحديات',
                            badgeEn: 'Designer Portfolio & Challenges',
                            icon: (
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 3L19 10L15 21H9L5 10L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                <circle cx="12" cy="11" r="1.5" fill="currentColor" />
                                <path d="M12 3V9.5" stroke="currentColor" strokeWidth="1.7" />
                              </svg>
                            ),
                          },
                          {
                            id: 'artisan' as PublicPartnerRole,
                            titleAr: 'حرفي / خياط مستقل',
                            titleEn: 'Independent Artisan / Tailor',
                            subAr: 'انضمام ميسّر وسريع بالاسم ورقم الواتساب بدون تعقيدات أو بريد إجباري',
                            subEn: 'Quick simplified join with name & WhatsApp — email optional',
                            badgeAr: 'انضمام ميسّر بدون بريد إجباري',
                            badgeEn: 'Simplified Join · Email Optional',
                            icon: (
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <circle cx="7" cy="17" r="2.5" stroke="currentColor" strokeWidth="1.7" />
                                <circle cx="17" cy="17" r="2.5" stroke="currentColor" strokeWidth="1.7" />
                                <path d="M8.8 15.2L16 5M15.2 15.2L8 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                              </svg>
                            ),
                          },
                          {
                            id: 'shipping_partner' as PublicPartnerRole,
                            titleAr: 'شركة شحن / مكتب توصيل',
                            titleEn: 'Shipping Partner',
                            subAr: 'إدارة تسعيرة الشحن عبر المحافظات الـ 14 وتحديث حالة الطرود مباشرة',
                            subEn: 'Set delivery pricing across Syrian governorates & update shipments',
                            badgeAr: 'بوابة الشحن والتسعير',
                            badgeEn: 'Logistics & Pricing Portal',
                            icon: (
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M3 7H14V16H3V7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                <path d="M14 10H18.5L21 12.8V16H14V10Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                                <circle cx="7" cy="17.5" r="1.8" stroke="currentColor" strokeWidth="1.7" />
                                <circle cx="17.5" cy="17.5" r="1.8" stroke="currentColor" strokeWidth="1.7" />
                              </svg>
                            ),
                          },
                        ].filter(
                          (card) => !gatewayRoleFilter || gatewayRoleFilter.includes(card.id)
                        ).map((card) => {
                          const isSelected = role === card.id;
                          const roleColor = ROLE_METADATA[card.id].markerColor;
                          return (
                            <button
                              key={card.id}
                              type="button"
                              className={`join-role-card${isSelected ? ' is-selected' : ''}`}
                              onClick={() => {
                                setRole(card.id);
                                setNotice(null);
                              }}
                            >
                              <div className="join-role-card-top">
                                <span
                                  className="join-role-icon"
                                  style={{ color: roleColor }}
                                >
                                  {card.icon}
                                </span>
                                <span className="join-role-check" aria-hidden="true">
                                  {isSelected ? '✓' : ''}
                                </span>
                              </div>
                              <strong>{isAr ? card.titleAr : card.titleEn}</strong>
                              <p>{isAr ? card.subAr : card.subEn}</p>
                              <span className="join-role-path-note">
                                {isAr ? card.badgeAr : card.badgeEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {gatewayRoleFilter && (
                        <div style={{ marginTop: 10 }}>
                          <button
                            type="button"
                            className="client-care-edit-btn"
                            onClick={() => setGatewayRoleFilter(null)}
                          >
                            {isAr ? 'عرض جميع أدوار الشركاء' : 'Show All Partner Roles'}
                          </button>
                        </div>
                      )}

                      <div className="join-step-nav">
                        <span className="join-step-hint">
                          {isAr
                            ? `الدور المحدد: ${ROLE_METADATA[role].labelAr}`
                            : `Selected role: ${ROLE_METADATA[role].labelEn}`}
                        </span>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => {
                            setNotice(null);
                            setJoinStep(2);
                          }}
                        >
                          {isAr
                            ? 'التالي: البيانات الأساسية والمصادقة ←'
                            : 'Next: Smart Auth & Basic Info →'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: SMART AUTHENTICATION & COMMON BASIC INFO */}
                  {joinStep === 2 && (
                    <div className="join-step-panel">
                      <div className="join-step-intro">
                        <h3>
                          {isAr
                            ? 'الخطوة الثانية — المصادقة الذكية والبيانات الأساسية'
                            : 'Step 2 — Smart Authentication & Basic Details'}
                        </h3>
                        <p>
                          {requiresWorkspaceAuth
                            ? isAr
                              ? 'للمناصب الإدارية والتجارية، يجب ربط حسابك أولاً عبر Google أو البريد وكلمة المرور لتفعيل لوحتك المصغرة.'
                              : 'Partner dashboard roles require Google Sign-In or Email & Password authentication to bind your Firebase Auth UID.'
                            : isAr
                              ? 'مسار الحرفيين الميسّر: يمكنك التسجيل بالاسم وتاريخ التولد والواتساب فقط دون الحاجة لبريد إلكتروني إجباري.'
                              : 'Simplified Artisan path: complete your name, date of birth, and WhatsApp — email sign-in is completely optional.'}
                        </p>
                      </div>

                      {/* Smart Auth Container */}
                      {requiresWorkspaceAuth ? (
                        <div className="join-smart-auth-box">
                          {fbUser ? (
                            <div className="join-auth-connected">
                              <div>
                                <span className="join-auth-status-label">
                                  {isAr
                                    ? '✓ الحساب مرتبط بنجاح بـ Firebase Auth'
                                    : '✓ Authenticated with Firebase Auth'}
                                </span>
                                <strong>{fbUser.email || fbUser.displayName}</strong>
                                <span className="join-auth-uid tabular-nums" dir="ltr">
                                  UID: {fbUser.uid.slice(0, 14)}...
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => logout()}
                              >
                                {isAr ? 'تبديل الحساب' : 'Switch Account'}
                              </button>
                            </div>
                          ) : (
                            <div className="join-auth-methods">
                              <div className="join-auth-google-col">
                                <strong>
                                  {isAr
                                    ? 'الدخول السريع (الموصى به)'
                                    : 'Instant Partner Sign-In'}
                                </strong>
                                <p>
                                  {isAr
                                    ? 'ربط فوري عبر حساب Google لحفظ لوحة الشركاء والوصول إليها من أي جهاز.'
                                    : 'Link your Google account immediately to unlock your role dashboard across devices.'}
                                </p>
                                <button
                                  type="button"
                                  className="btn btn-primary join-google-btn"
                                  disabled={isBusy}
                                  onClick={handleGoogleSignIn}
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                                    <path
                                      fill="currentColor"
                                      d="M21.8 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.5c-.24 1.28-.96 2.36-2.04 3.09v2.57h3.3c1.93-1.78 3.04-4.4 3.04-7.52Z"
                                    />
                                    <path
                                      fill="currentColor"
                                      d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.57c-.91.61-2.08.98-3.46.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.65C4.55 19.72 8 22 12 22Z"
                                    />
                                    <path
                                      fill="currentColor"
                                      d="M6.28 13.73A6.01 6.01 0 0 1 5.96 12c0-.6.11-1.18.32-1.73V7.62H2.87A9.97 9.97 0 0 0 2 12c0 1.61.39 3.13 1.07 4.38l3.21-2.65Z"
                                    />
                                    <path
                                      fill="currentColor"
                                      d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 3 14.75 2 12 2 8 2 4.55 4.28 2.87 7.62l3.41 2.65C7.09 7.86 9.34 6.06 12 6.06Z"
                                    />
                                  </svg>
                                  <span>
                                    {isAr
                                      ? 'تسجيل الدخول السريع عبر Google'
                                      : 'Continue with Google'}
                                  </span>
                                </button>
                              </div>

                              <div className="join-auth-divider" aria-hidden="true">
                                <span>{isAr ? 'أو' : 'OR'}</span>
                              </div>

                              <div className="join-auth-email-col">
                                <div className="join-auth-mode-tabs">
                                  <button
                                    type="button"
                                    className={`join-mode-tab${authMode === 'signup' ? ' is-active' : ''}`}
                                    onClick={() => {
                                      setAuthMode('signup');
                                      setAuthHelpError(null);
                                    }}
                                  >
                                    {isAr ? 'حساب جديد بالبريد' : 'Create Email Account'}
                                  </button>
                                  <button
                                    type="button"
                                    className={`join-mode-tab${authMode === 'signin' ? ' is-active' : ''}`}
                                    onClick={() => {
                                      setAuthMode('signin');
                                      setAuthHelpError(null);
                                    }}
                                  >
                                    {isAr ? 'لدي حساب مسبق' : 'Existing Sign In'}
                                  </button>
                                </div>

                                <div className="join-auth-inputs">
                                  <input
                                    type="email"
                                    dir="ltr"
                                    value={authEmail}
                                    onChange={(e) => setAuthEmail(e.target.value)}
                                    placeholder="partner@domain.com"
                                    aria-label={isAr ? 'البريد الإلكتروني' : 'Email'}
                                  />
                                  <input
                                    type="password"
                                    dir="ltr"
                                    value={authPassword}
                                    onChange={(e) => setAuthPassword(e.target.value)}
                                    placeholder={
                                      isAr ? 'كلمة المرور (6+ أحرف)' : 'Password (6+ chars)'
                                    }
                                    aria-label={isAr ? 'كلمة المرور' : 'Password'}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-gold-outline"
                                    disabled={isBusy}
                                    onClick={handleEmailPasswordAuth}
                                  >
                                    {authMode === 'signup'
                                      ? isAr
                                        ? 'إنشاء وربط الحساب'
                                        : 'Create & Link Account'
                                      : isAr
                                        ? 'تسجيل الدخول بالبريد'
                                        : 'Sign In with Email'}
                                  </button>
                                </div>
                                {authHelpError && (
                                  <p className="join-auth-error" role="alert">
                                    {authHelpError}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="join-artisan-fast-banner">
                          <div>
                            <strong>
                              {isAr
                                ? 'مسار الحرفيين المستقلين الميسّر'
                                : 'Simplified Artisan Registration Path'}
                            </strong>
                            <span>
                              {isAr
                                ? 'البريد الإلكتروني غير مطلوب. يكفي تعبئة الاسم الكامل وتاريخ التولد ورقم الواتساب أدناه.'
                                : 'Email and password are not required—simply provide your name, birth date, and WhatsApp number below.'}
                            </span>
                          </div>
                          {!fbUser && (
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={handleGoogleSignIn}
                            >
                              {isAr ? 'ربط Google (اختياري)' : 'Optional Google Link'}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Common Fields Grid */}
                      <div className="rbac-form-grid">
                        <div className="rbac-field">
                          <label htmlFor="rbac-fullname">
                            {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                          </label>
                          <input
                            id="rbac-fullname"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder={isAr ? 'مثال: لينا الشهابي' : 'e.g. Lina Al-Shihabi'}
                          />
                        </div>

                        <div className="rbac-field">
                          <label htmlFor="rbac-birthdate">
                            {isAr ? 'تاريخ التولد *' : 'Date of Birth *'}
                          </label>
                          <input
                            id="rbac-birthdate"
                            type="date"
                            required
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                          />
                        </div>

                        <div className="rbac-field">
                          <label htmlFor="rbac-phone">
                            {isAr ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                          </label>
                          <input
                            id="rbac-phone"
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="09XXXXXXXX / +9639XXXXXXXX"
                            dir="ltr"
                          />
                          {phoneLooksValid !== null && (
                            <span
                              className={`join-field-hint${phoneLooksValid ? ' is-valid' : ' is-invalid'}`}
                            >
                              {phoneLooksValid
                                ? isAr
                                  ? '✓ رقم هاتف صالح'
                                  : '✓ Valid phone number'
                                : isAr
                                  ? 'أدخلي رقماً صحيحاً من 8 إلى 15 خانة (مثال 09XXXXXXXX)'
                                  : 'Enter a valid 8–15 digit phone number (e.g. 09XXXXXXXX)'}
                            </span>
                          )}
                        </div>

                        {role === 'artisan' && (
                          <div className="rbac-field">
                            <label htmlFor="rbac-opt-email">
                              {isAr
                                ? 'البريد الإلكتروني (اختياري تماماً)'
                                : 'Email Address (Completely Optional)'}
                            </label>
                            <input
                              id="rbac-opt-email"
                              type="email"
                              value={optionalEmail}
                              onChange={(e) => setOptionalEmail(e.target.value)}
                              placeholder="name@example.com"
                              dir="ltr"
                            />
                          </div>
                        )}

                        <div className="rbac-field">
                          <label htmlFor="rbac-gov">
                            {isAr ? 'المحافظة السورية *' : 'Syrian Governorate *'}
                          </label>
                          <select
                            id="rbac-gov"
                            value={governorate}
                            onChange={(e) => handleGovernorateSelect(e.target.value)}
                          >
                            {SYRIAN_GOVERNORATES.map((gov) => (
                              <option key={gov.id} value={gov.id}>
                                {isAr ? gov.nameAr : gov.nameEn}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="rbac-field">
                          <label htmlFor="rbac-district">
                            {isAr ? 'الحي / المنطقة التفصيلية *' : 'Neighborhood / District *'}
                          </label>
                          <input
                            id="rbac-district"
                            type="text"
                            required
                            value={district}
                            onChange={(e) => setDistrict(e.target.value)}
                            placeholder={
                              isAr
                                ? (GOVERNORATE_BY_ID[governorate]?.sampleDistrictsAr.join('، ') ?? '')
                                : (GOVERNORATE_BY_ID[governorate]?.sampleDistrictsEn.join(', ') ?? '')
                            }
                          />
                        </div>
                      </div>

                      <div className="join-step-nav">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setNotice(null);
                            setJoinStep(1);
                          }}
                        >
                          {isAr ? '→ السابق: اختيار الدور' : '← Back: Select Role'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handleStep2Next}
                        >
                          {isAr
                            ? 'التالي: البيانات المهنية والخريطة ←'
                            : 'Next: Role Details & Map Pin →'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: ROLE-SPECIFIC DATA + INTERACTIVE LEAFLET LOCATION PICKER */}
                  {joinStep === 3 && (
                    <div className="join-step-panel">
                      <div className="join-step-intro">
                        <h3>
                          {isAr
                            ? `الخطوة الثالثة — البيانات المهنية (${ROLE_METADATA[role].shortAr}) والموقع الجغرافي`
                            : `Step 3 — Professional Details (${ROLE_METADATA[role].shortEn}) & Map Pin`}
                        </h3>
                        <p>
                          {isAr
                            ? 'أدخلي تفاصيل نشاطك وحددي نقطة موقعك بدقة على الخريطة التفاعلية.'
                            : 'Provide your role-specific credentials and tap the interactive map to place your exact marker.'}
                        </p>
                      </div>

                      {/* Dynamic Role-Specific Fields */}
                      {role === 'workshop_manager' && (
                        <div className="join-role-specific-block">
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="ws-facility-name">
                                {isAr ? 'اسم المشغل *' : 'Workshop Name *'}
                              </label>
                              <input
                                id="ws-facility-name"
                                type="text"
                                required
                                value={facilityName}
                                onChange={(e) => setFacilityName(e.target.value)}
                                placeholder={
                                  isAr ? 'مثال: مشغل الياسمين للخياطة' : 'e.g. Al-Yasmin Atelier'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="ws-weekly-cap">
                                {isAr
                                  ? 'الطاقة الإنتاجية الأسبوعية (قطعة/أسبوع) *'
                                  : 'Weekly Production Capacity (Units/Week) *'}
                              </label>
                              <input
                                id="ws-weekly-cap"
                                type="number"
                                min={1}
                                required
                                value={weeklyCapacityUnits}
                                onChange={(e) => setWeeklyCapacityUnits(e.target.value)}
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="ws-workers-count">
                                {isAr ? 'عدد العمال في الورشة *' : 'Number of Workers *'}
                              </label>
                              <input
                                id="ws-workers-count"
                                type="number"
                                min={1}
                                required
                                value={workerCount}
                                onChange={(e) => setWorkerCount(e.target.value)}
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="ws-spec-extra">
                                {isAr
                                  ? 'تفاصيل التخصص الإضافية (اختياري)'
                                  : 'Additional Specialty Notes (Optional)'}
                              </label>
                              <input
                                id="ws-spec-extra"
                                type="text"
                                value={specialty}
                                onChange={(e) => setSpecialty(e.target.value)}
                                placeholder={
                                  isAr
                                    ? 'مثال: معاطف جوخ مبطنة وبناطيل جينز'
                                    : 'e.g. Lined wool coats & tailored jeans'
                                }
                              />
                            </div>
                          </div>

                          <div className="join-chips-section">
                            <label>
                              {isAr
                                ? 'تخصص المشغل (اختيار متعدد: جينز، أقمشة، تريكو، تطريز) *'
                                : 'Workshop Specialties (Multi-Select) *'}
                            </label>
                            <div className="join-chips-grid">
                              {WORKSHOP_SPECIALTY_OPTIONS.map((opt) => {
                                const active = workshopSpecialties.includes(opt.id);
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className={`join-chip-btn${active ? ' is-selected' : ''}`}
                                    onClick={() => toggleWorkshopSpecialty(opt.id)}
                                  >
                                    <span>{active ? '✓ ' : ''}</span>
                                    {isAr ? opt.ar : opt.en}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {role === 'fabric_merchant' && (
                        <div className="join-role-specific-block">
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="fm-store-name">
                                {isAr ? 'اسم المحل / المستودع *' : 'Store / Warehouse Name *'}
                              </label>
                              <input
                                id="fm-store-name"
                                type="text"
                                required
                                value={facilityName}
                                onChange={(e) => setFacilityName(e.target.value)}
                                placeholder={
                                  isAr ? 'مثال: دار الشهابي للأقمشة' : 'e.g. Al-Shihabi Textiles'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="fm-min-order">
                                {isAr ? 'الحد الأدنى للطلب *' : 'Minimum Order Quantity *'}
                              </label>
                              <input
                                id="fm-min-order"
                                type="text"
                                required
                                value={minOrderQuantity}
                                onChange={(e) => setMinOrderQuantity(e.target.value)}
                                placeholder={
                                  isAr ? 'مثال: رول واحد (35 متر)' : 'e.g. 1 Roll (35 Meters)'
                                }
                              />
                            </div>
                          </div>

                          <div className="join-chips-section">
                            <label>
                              {isAr
                                ? 'أنواع الأقمشة المتوفرة (اختيار متعدد) *'
                                : 'Available Fabric Types (Multi-Select) *'}
                            </label>
                            <div className="join-chips-grid">
                              {FABRIC_TYPE_OPTIONS.map((fab) => {
                                const active = availableFabricTypes.includes(fab.id);
                                return (
                                  <button
                                    key={fab.id}
                                    type="button"
                                    className={`join-chip-btn${active ? ' is-selected' : ''}`}
                                    onClick={() => toggleFabricType(fab.id)}
                                  >
                                    <span>{active ? '✓ ' : ''}</span>
                                    {isAr ? fab.ar : fab.en}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {role === 'designer' && (
                        <div className="join-role-specific-block">
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="des-specialty">
                                {isAr ? 'التخصص التصميمي *' : 'Design Specialty *'}
                              </label>
                              <input
                                id="des-specialty"
                                type="text"
                                required
                                value={specialty}
                                onChange={(e) => setSpecialty(e.target.value)}
                                placeholder={
                                  isAr
                                    ? 'مثال: تصميم المعاطف الشتوية وفساتين السهرة'
                                    : 'e.g. Winter wool coats & evening couture'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="des-exp">
                                {isAr ? 'سنوات الخبرة *' : 'Years of Experience *'}
                              </label>
                              <input
                                id="des-exp"
                                type="number"
                                min={0}
                                max={60}
                                required
                                value={yearsOfExperience}
                                onChange={(e) => setYearsOfExperience(e.target.value)}
                              />
                            </div>
                            <div className="rbac-field join-field-span-2">
                              <label htmlFor="des-portfolio">
                                {isAr
                                  ? 'رابط الشهادات / ملف الأعمال (Google Drive أو Behance) *'
                                  : 'Certificates / Portfolio URL (Google Drive / Behance) *'}
                              </label>
                              <input
                                id="des-portfolio"
                                type="url"
                                required
                                value={portfolioUrl}
                                onChange={(e) => setPortfolioUrl(e.target.value)}
                                placeholder="https://behance.net/... أو https://drive.google.com/..."
                                dir="ltr"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {role === 'artisan' && (
                        <div className="join-role-specific-block">
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="art-specialty">
                                {isAr ? 'التخصص الحرفي *' : 'Craft Specialty *'}
                              </label>
                              <input
                                id="art-specialty"
                                type="text"
                                required
                                value={specialty}
                                onChange={(e) => setSpecialty(e.target.value)}
                                placeholder={
                                  isAr
                                    ? 'مثال: خياطة يدوية، شك وتطريز، درزة معاطف'
                                    : 'e.g. Couture embroidery, hand-tailoring'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="art-exp">
                                {isAr ? 'سنوات الخبرة (اختياري)' : 'Years of Experience (Optional)'}
                              </label>
                              <input
                                id="art-exp"
                                type="number"
                                min={0}
                                max={70}
                                value={yearsOfExperience}
                                onChange={(e) => setYearsOfExperience(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {role === 'shipping_partner' && (
                        <div className="join-role-specific-block">
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="ship-company">
                                {isAr ? 'اسم شركة الشحن / مكتب التوصيل *' : 'Shipping Company Name *'}
                              </label>
                              <input
                                id="ship-company"
                                type="text"
                                required
                                value={facilityName}
                                onChange={(e) => setFacilityName(e.target.value)}
                                placeholder={
                                  isAr ? 'مثال: لافندر إكسبرس للتوصيل' : 'e.g. Lavender Express'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="ship-avg-fee">
                                {isAr
                                  ? 'متوسط تسعيرة التوصيل ($) *'
                                  : 'Average Delivery Fee (USD) *'}
                              </label>
                              <input
                                id="ship-avg-fee"
                                type="number"
                                min={0}
                                step="0.5"
                                required
                                value={avgDeliveryFeeUsd}
                                onChange={(e) => setAvgDeliveryFeeUsd(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="join-chips-section">
                            <div className="join-chips-head">
                              <label>
                                {isAr
                                  ? 'المحافظات السورية التي تغطيها الشركة *'
                                  : 'Covered Syrian Governorates *'}
                              </label>
                              <button
                                type="button"
                                className="btn-inline-link"
                                onClick={() =>
                                  setCoveredGovernorates(
                                    coveredGovernorates.length === SYRIAN_GOVERNORATES.length
                                      ? ['latakia', 'damascus']
                                      : SYRIAN_GOVERNORATES.map((g) => g.id)
                                  )
                                }
                              >
                                {coveredGovernorates.length === SYRIAN_GOVERNORATES.length
                                  ? isAr
                                    ? 'إلغاء تحديد الكل'
                                    : 'Clear All'
                                  : isAr
                                    ? 'تحديد كافة المحافظات (14)'
                                    : 'Select All 14 Governorates'}
                              </button>
                            </div>
                            <div className="join-chips-grid">
                              {SYRIAN_GOVERNORATES.map((gov) => {
                                const active = coveredGovernorates.includes(gov.id);
                                return (
                                  <button
                                    key={gov.id}
                                    type="button"
                                    className={`join-chip-btn${active ? ' is-selected' : ''}`}
                                    onClick={() => toggleCoveredGov(gov.id)}
                                  >
                                    <span>{active ? '✓ ' : ''}</span>
                                    {isAr ? gov.nameAr : gov.nameEn}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Interactive Mini Leaflet Location Picker */}
                      <div className="rbac-map-picker-box">
                        <div className="rbac-map-picker-head">
                          <div>
                            <strong>
                              {isAr
                                ? 'تحديد الموقع الدقيق للمشغل / المحل على الخريطة (انقر أو اسحب الدبوس)'
                                : 'Tap Map or Drag Pin to Set Exact Coordinates (lat, lng)'}
                            </strong>
                            <span className="tabular-nums" dir="ltr">
                              Lat: {pinLat.toFixed(5)} · Lng: {pinLng.toFixed(5)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleGovernorateSelect(governorate)}
                          >
                            {isAr ? 'توسيط على المحافظة' : 'Center Governorate'}
                          </button>
                        </div>
                        <div ref={pickerMapRef} className="rbac-mini-leaflet-map" />
                      </div>

                      <div className="join-step-nav">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setNotice(null);
                            setJoinStep(2);
                          }}
                        >
                          {isAr ? '→ السابق: البيانات الأساسية' : '← Back: Basic Details'}
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={isBusy}>
                          {isBusy
                            ? isAr
                              ? 'جارٍ الحفظ في Firebase...'
                              : 'Submitting to Firebase...'
                            : isAr
                              ? 'إرسال طلب الانضمام للمراجعة ✓'
                              : 'Submit Join Application ✓'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* TAB 2: SMART ROLE-BASED WORKSPACE */}
          {activeTab === 'workspace' && (
            <div className="rbac-workspace-root">
              {!effectiveRole ? (
                <div className="rbac-empty-state">
                  <h3>
                    {isAr
                      ? 'مرحباً بك في بوابات لافندر الذكية'
                      : 'Welcome to Lavender Partner Workspaces'}
                  </h3>
                  <p>
                    {isAr
                      ? 'سجّل الدخول بحسابك أو أرسل طلب انضمام عبر تبويب "شارك معنا" ليتم تفعيل بيئة عملك المخصصة تلقائياً حسب دورك.'
                      : 'Sign in or submit the Join Community form to unlock your dedicated role-based workspace.'}
                  </p>
                  <div className="rbac-empty-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setActiveTab('join')}
                    >
                      {isAr ? 'الانتقال لنموذج الانضمام' : 'Go to Registration'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold-outline"
                      onClick={handleGoogleSignIn}
                    >
                      {isAr ? 'تسجيل الدخول بـ Google' : 'Sign in with Google'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Role & Verification Status Banner */}
                  <div className="rbac-status-banner">
                    <div>
                      <span
                        className="community-role-tag"
                        style={{
                          color: ROLE_METADATA[effectiveRole].markerColor,
                          background: ROLE_METADATA[effectiveRole].badgeBg,
                        }}
                      >
                        {isAr
                          ? ROLE_METADATA[effectiveRole].labelAr
                          : ROLE_METADATA[effectiveRole].labelEn}
                      </span>
                      <p className="rbac-status-desc">
                        {isAr
                          ? ROLE_METADATA[effectiveRole].descAr
                          : ROLE_METADATA[effectiveRole].descEn}
                      </p>
                    </div>

                    <div className="rbac-status-right">
                      {hasAdminWorkspaceAccess && effectiveRole === 'super_admin' ? (
                        <span className="community-verified-badge">
                          {isBootstrapSuperAdmin
                            ? isAr
                              ? '✓ صلاحية الإدارة العليا الكاملة'
                              : '✓ Super Admin Verified'
                            : isAr
                              ? '✓ وضع الإدارة السريعة / التجربة الوهمية'
                              : '✓ Quick Admin / Mock Review Mode'}
                        </span>
                      ) : myProfile?.verificationStatus === 'verified' ? (
                        <span className="community-verified-badge">
                          {isAr ? '✓ حساب موثق (Verified)' : '✓ Verified Partner'}
                        </span>
                      ) : myProfile?.verificationStatus === 'rejected' ? (
                        <span className="rbac-badge-rejected">
                          {isAr ? 'تم رفض الطلب' : 'Rejected'}
                        </span>
                      ) : (
                        <span className="rbac-badge-pending">
                          {isAr
                            ? '⏳ قيد المراجعة — بانتظار التوثيق'
                            : '⏳ Pending Super Admin Verification'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Super Admin Role Preview Switcher (Allows Admin to inspect all 5 portals cleanly) */}
                  {hasAdminWorkspaceAccess && (
                    <div className="rbac-admin-switcher">
                      <span>
                        {isAr
                          ? 'تبديل بيئة العرض السريع للمدير:'
                          : 'Super Admin Environment Switcher:'}
                      </span>
                      <div className="rbac-switcher-pills">
                        <button
                          type="button"
                          className={`nav-cut-btn${effectiveRole === 'super_admin' ? ' is-selected' : ''}`}
                          onClick={() => setPreviewRole(null)}
                        >
                          {isAr ? 'طابور التوثيق (Super Admin)' : 'Verification Queue'}
                        </button>
                        {PUBLIC_PARTNER_ROLES.map((rKey) => (
                          <button
                            key={rKey}
                            type="button"
                            className={`nav-cut-btn${effectiveRole === rKey ? ' is-selected' : ''}`}
                            onClick={() => setPreviewRole(rKey)}
                          >
                            {isAr
                              ? ROLE_METADATA[rKey].shortAr
                              : ROLE_METADATA[rKey].shortEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ENVIRONMENT 1: SUPER ADMIN VERIFICATION QUEUE + ERP SHORTCUT */}
                  {effectiveRole === 'super_admin' && (
                    <div className="rbac-panel-stack">
                      <div className="rbac-panel-card">
                        <div className="rbac-panel-head">
                          <div>
                            <h3>
                              {isAr
                                ? 'الإدارة العليا — بوابة توثيق واعتماد الشركاء الجدد'
                                : 'Super Admin — Partner Verification & Approval Queue'}
                            </h3>
                            <p>
                              {isAr
                                ? 'الطلبات المعلقة لا تظهر للعامة على خريطة OpenStreetMap حتى تضغط على زر "توثيق واعتماد ✓".'
                                : 'Pending partners remain hidden from the public Leaflet map until approved.'}
                            </p>
                          </div>
                          <div className="rbac-head-actions">
                            <button
                              type="button"
                              className="btn btn-gold-outline"
                              onClick={handleOpenNewJoinForm}
                            >
                              {isAr ? 'فتح نموذج انضمام جديد' : 'Open New Join Form'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => {
                                onClose();
                                onOpenAdminErpHub();
                              }}
                            >
                              {isAr
                                ? 'فتح لوحة الـ ERP وذكاء الأعمال'
                                : 'Open Executive BI & ERP'}
                            </button>
                          </div>
                        </div>

                        {combinedAdminQueue.length === 0 ? (
                          <p className="section-sub" style={{ marginTop: 10 }}>
                            {isAr
                              ? 'لا توجد طلبات شركاء جديدة حالياً. اضغطي على "فتح نموذج انضمام جديد" أعلاه لتعبئة وإرسال طلب تجريبي فوراً.'
                              : 'No partner registrations yet. Click "Open New Join Form" above to test an application.'}
                          </p>
                        ) : (
                          <div className="rbac-queue-list">
                            {combinedAdminQueue.map((partner) => {
                              const roleInfo =
                                ROLE_METADATA[partner.role] ?? ROLE_METADATA.artisan;
                              return (
                                <div key={partner.memberId || partner.uid} className="rbac-queue-row">
                                  <div className="rbac-queue-info">
                                    <div className="rbac-queue-top">
                                      <strong>
                                        {partner.facilityName
                                          ? `${partner.facilityName} (${partner.fullName})`
                                          : partner.fullName}
                                      </strong>
                                      <span
                                        className="community-role-tag"
                                        style={{
                                          color: roleInfo.markerColor,
                                          background: roleInfo.badgeBg,
                                        }}
                                      >
                                        {isAr ? roleInfo.shortAr : roleInfo.shortEn}
                                      </span>
                                      {partner.verificationStatus === 'verified' ? (
                                        <span className="community-verified-badge">
                                          ✓ {isAr ? 'موثق' : 'Verified'}
                                        </span>
                                      ) : partner.verificationStatus === 'rejected' ? (
                                        <span className="rbac-badge-rejected">
                                          {isAr ? 'مرفوض' : 'Rejected'}
                                        </span>
                                      ) : (
                                        <span className="rbac-badge-pending">
                                          {isAr ? 'قيد الانتظار' : 'Pending'}
                                        </span>
                                      )}
                                    </div>
                                    <div className="rbac-queue-meta">
                                      <span>
                                        {getGovernorateLabel(partner.governorate, lang)}
                                        {partner.district ? ` · ${partner.district}` : ''}
                                      </span>
                                      <span>· {partner.phone}</span>
                                      {partner.birthDate && (
                                        <span>
                                          · {isAr ? 'التولد:' : 'DOB:'} {partner.birthDate}
                                        </span>
                                      )}
                                      <span>· {partner.specialty}</span>
                                      {typeof partner.weeklyCapacityUnits === 'number' && (
                                        <span>
                                          · {isAr ? 'طاقة أسبوعية:' : 'Weekly cap:'}{' '}
                                          {partner.weeklyCapacityUnits} ({partner.workerCount ?? 0}{' '}
                                          {isAr ? 'عمال' : 'workers'})
                                        </span>
                                      )}
                                      {partner.minOrderQuantity && (
                                        <span>
                                          · {isAr ? 'الحد الأدنى:' : 'Min order:'}{' '}
                                          {partner.minOrderQuantity}
                                        </span>
                                      )}
                                      {typeof partner.yearsOfExperience === 'number' && (
                                        <span>
                                          · {partner.yearsOfExperience}{' '}
                                          {isAr ? 'سنوات خبرة' : 'yrs exp'}
                                        </span>
                                      )}
                                      {typeof partner.avgDeliveryFeeUsd === 'number' && (
                                        <span>
                                          · {isAr ? 'متوسط الشحن:' : 'Avg fee:'} $
                                          {partner.avgDeliveryFeeUsd}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="rbac-queue-actions">
                                    {partner.verificationStatus !== 'verified' && (
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleVerifyAction(partner, 'verified')
                                        }
                                      >
                                        {isAr ? 'توثيق واعتماد ✓' : 'Verify & Approve ✓'}
                                      </button>
                                    )}
                                    {partner.verificationStatus !== 'rejected' && (
                                      <button
                                        type="button"
                                        className="btn btn-secondary"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleVerifyAction(partner, 'rejected')
                                        }
                                      >
                                        {isAr ? 'رفض' : 'Reject'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* SUPER ADMIN CLIENT CARE INQUIRIES INBOX */}
                      <div ref={clientCareAdminCardRef} className="rbac-panel-card">
                        <div className="rbac-panel-head">
                          <div>
                            <h3>
                              {isAr
                                ? 'صندوق رسائل خدمة العملاء (الزبائن)'
                                : 'Customer Client Care Inbox'}
                            </h3>
                            <p>
                              {isAr
                                ? 'رسائل الزبائن الواردة من نافذة "خدمة عملاء لافندر فيلدز" مع الاسم الكامل ورقم الواتساب الموثق.'
                                : 'Customer messages sent from the standalone Client Care modal with Full Name and WhatsApp number.'}
                            </p>
                          </div>
                          <span className="chat-cap-counter tabular-nums">
                            {groupedClientCareThreads.length}{' '}
                            {isAr ? 'محادثات' : 'threads'}
                          </span>
                        </div>

                        {groupedClientCareThreads.length === 0 ? (
                          <p className="section-sub" style={{ marginTop: 10 }}>
                            {isAr
                              ? 'لا توجد استفسارات خدمة عملاء جديدة حالياً.'
                              : 'No customer Client Care inquiries yet.'}
                          </p>
                        ) : (
                          <div className="admin-client-care-list">
                            {groupedClientCareThreads.map((thread) => {
                              const firstCustomerMsg = thread.messages.find(
                                (m) => m.senderType === 'customer'
                              );
                              const cleanWa = thread.customerPhone.replace(/[^\d]/g, '');
                              const waDirect = cleanWa
                                ? `https://wa.me/${cleanWa.startsWith('09') ? `963${cleanWa.slice(1)}` : cleanWa}`
                                : null;
                              const draftText = clientCareReplyDrafts[thread.threadId] ?? '';

                              return (
                                <div key={thread.threadId} className="admin-client-care-thread">
                                  <div className="admin-client-care-thread-head">
                                    <div>
                                      <span className="admin-cc-tag">
                                        {thread.customerTag}
                                      </span>
                                      <strong>{thread.customerName}</strong>
                                      <span dir="ltr" className="admin-cc-phone tabular-nums">
                                        {thread.customerPhone}
                                      </span>
                                    </div>
                                    <div className="admin-cc-head-actions">
                                      <span
                                        className={`rbac-badge-${thread.latestStatus === 'resolved' ? 'verified' : 'pending'}`}
                                      >
                                        {thread.latestStatus === 'resolved'
                                          ? isAr
                                            ? 'تمت المعالجة ✓'
                                            : 'Resolved ✓'
                                          : thread.latestStatus === 'replied'
                                            ? isAr
                                              ? 'تم الرد'
                                              : 'Replied'
                                            : isAr
                                              ? 'بانتظار الرد'
                                              : 'Open'}
                                      </span>
                                      {waDirect && (
                                        <a
                                          href={waDirect}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="client-care-wa-mini-link"
                                        >
                                          {isAr ? 'رد واتساب ↗' : 'WhatsApp ↗'}
                                        </a>
                                      )}
                                      {firstCustomerMsg &&
                                        thread.latestStatus !== 'resolved' &&
                                        onUpdateClientCareStatus && (
                                          <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={isBusy}
                                            onClick={() => {
                                              void onUpdateClientCareStatus(
                                                firstCustomerMsg.id,
                                                'resolved'
                                              );
                                            }}
                                          >
                                            {isAr ? 'إغلاق الاستفسار ✓' : 'Resolve ✓'}
                                          </button>
                                        )}
                                    </div>
                                  </div>

                                  <div className="admin-client-care-msgs">
                                    {thread.messages.map((m) => (
                                      <div
                                        key={m.id}
                                        className={`admin-cc-msg-line${m.senderType === 'admin' ? ' is-admin' : ''}`}
                                      >
                                        <span className="admin-cc-sender">
                                          {m.senderType === 'admin'
                                            ? isAr
                                              ? 'الإدارة:'
                                              : 'Admin:'
                                            : `${m.customerName}:`}
                                        </span>
                                        <span>{m.messageText}</span>
                                        <span className="admin-cc-time tabular-nums">
                                          {new Date(m.createdAtMs || Date.now()).toLocaleTimeString(
                                            isAr ? 'ar-SY' : 'en-US',
                                            { hour: '2-digit', minute: '2-digit' }
                                          )}
                                        </span>
                                      </div>
                                    ))}
                                  </div>

                                  {onReplyClientCare && (
                                    <form
                                      className="lightweight-chat-composer"
                                      onSubmit={async (e) => {
                                        e.preventDefault();
                                        const text = draftText.trim();
                                        if (!text) return;
                                        setIsBusy(true);
                                        const ok = await onReplyClientCare({
                                          threadId: thread.threadId,
                                          customerUid: thread.customerUid,
                                          customerName: thread.customerName,
                                          customerPhone: thread.customerPhone,
                                          messageText: text,
                                        });
                                        setIsBusy(false);
                                        if (ok) {
                                          setClientCareReplyDrafts((prev) => ({
                                            ...prev,
                                            [thread.threadId]: '',
                                          }));
                                        }
                                      }}
                                    >
                                      <input
                                        type="text"
                                        maxLength={500}
                                        value={draftText}
                                        onChange={(e) =>
                                          setClientCareReplyDrafts((prev) => ({
                                            ...prev,
                                            [thread.threadId]: e.target.value,
                                          }))
                                        }
                                        placeholder={
                                          isAr
                                            ? `إرسال رد إلى ${thread.customerName}...`
                                            : `Reply to ${thread.customerName}...`
                                        }
                                      />
                                      <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={isBusy || !draftText.trim()}
                                      >
                                        {isAr ? 'إرسال رد' : 'Reply'}
                                      </button>
                                    </form>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ENVIRONMENT 2: WORKSHOP MANAGER / FABRIC MERCHANT */}
                  {(effectiveRole === 'workshop_manager' ||
                    effectiveRole === 'fabric_merchant') && (
                    <div className="rbac-panel-stack">
                      <div className="rbac-panel-card">
                        <h3>
                          {effectiveRole === 'workshop_manager'
                            ? isAr
                              ? 'لوحة مدير الورشة — الطاقة الإنتاجية والمخزون'
                              : 'Workshop Manager — Production Capacity & Live Output'
                            : isAr
                              ? 'لوحة تاجر الأقمشة — مخزون الرولات والأمتار'
                              : 'Fabric Merchant — Rolls & Stock Availability'}
                        </h3>
                        <div className="rbac-form-grid" style={{ marginTop: 12 }}>
                          <div className="rbac-field">
                            <label htmlFor="ws-capacity-input">
                              {effectiveRole === 'workshop_manager'
                                ? isAr
                                  ? 'الطاقة الإنتاجية الشهرية (قطعة)'
                                  : 'Monthly Production Capacity (Units)'
                                : isAr
                                  ? 'الأمتار المتوفرة للتوريد الفوري'
                                  : 'Available Meters Ready to Ship'}
                            </label>
                            <input
                              id="ws-capacity-input"
                              type="number"
                              min={0}
                              value={wsCapacity}
                              onChange={(e) => setWsCapacity(e.target.value)}
                            />
                          </div>
                          <div className="rbac-field">
                            <label htmlFor="ws-stock-input">
                              {effectiveRole === 'workshop_manager'
                                ? isAr
                                  ? 'القطع الجاهزة بالمخزن حالياً'
                                  : 'Finished Stock Ready (Units)'
                                : isAr
                                  ? 'عدد الرولات المتاحة (Rolls)'
                                  : 'Available Fabric Rolls'}
                            </label>
                            <input
                              id="ws-stock-input"
                              type="number"
                              min={0}
                              value={wsStock}
                              onChange={(e) => setWsStock(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="rbac-field" style={{ marginTop: 10 }}>
                          <label htmlFor="ws-notes-input">
                            {isAr
                              ? 'ملاحظات خط الإنتاج / توفر الألوان والخامات'
                              : 'Production Line / Fabric Notes'}
                          </label>
                          <input
                            id="ws-notes-input"
                            type="text"
                            value={wsNotes}
                            onChange={(e) => setWsNotes(e.target.value)}
                            placeholder={
                              isAr
                                ? 'مثال: يتوفر جوخ خمري وأسود وبني شتوي جاهز للتفصيل'
                                : 'e.g. Burgundy wool & stretch denim rolls in stock'
                            }
                          />
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ marginTop: 12 }}
                          disabled={isBusy}
                          onClick={handleSavePartnerWorkspace}
                        >
                          {isAr
                            ? 'حفظ تحديثات المخزون والطاقة'
                            : 'Save Capacity & Inventory Update'}
                        </button>
                      </div>

                      {/* Sub-Team Staff Management */}
                      <div className="rbac-panel-card">
                        <h3>
                          {isAr
                            ? 'إدارة فريق العمل الفرعي للمنشأة (الاسم، التولد، التخصص، الهاتف)'
                            : 'Sub-Team Staff Roster (Name, Birth Date, Specialty, Phone)'}
                        </h3>
                        <form className="rbac-staff-form" onSubmit={handleAddStaffMember}>
                          <input
                            type="text"
                            required
                            placeholder={isAr ? 'اسم الموظف / الخياط' : 'Staff Full Name'}
                            value={staffName}
                            onChange={(e) => setStaffName(e.target.value)}
                          />
                          <input
                            type="date"
                            title={isAr ? 'تاريخ التولد' : 'Birth Date'}
                            value={staffBirthDate}
                            onChange={(e) => setStaffBirthDate(e.target.value)}
                          />
                          <input
                            type="text"
                            required
                            placeholder={isAr ? 'التخصص (قص، درزة، كوي...)' : 'Specialty'}
                            value={staffSpecialty}
                            onChange={(e) => setStaffSpecialty(e.target.value)}
                          />
                          <input
                            type="tel"
                            required
                            placeholder={isAr ? 'الهاتف' : 'Phone'}
                            value={staffPhone}
                            onChange={(e) => setStaffPhone(e.target.value)}
                            dir="ltr"
                          />
                          <button type="submit" className="btn btn-gold-outline" disabled={isBusy}>
                            {isAr ? '+ إضافة للفريق' : '+ Add Staff'}
                          </button>
                        </form>

                        {staffList.length === 0 ? (
                          <p className="section-sub" style={{ marginTop: 10 }}>
                            {isAr
                              ? 'لم يتم تسجيل أفراد طاقم بعد لهذه المنشأة.'
                              : 'No team staff added yet.'}
                          </p>
                        ) : (
                          <div className="rbac-staff-table-wrap">
                            <table className="erp-table">
                              <thead>
                                <tr>
                                  <th>{isAr ? 'الاسم' : 'Name'}</th>
                                  <th>{isAr ? 'تاريخ التولد' : 'Birth Date'}</th>
                                  <th>{isAr ? 'التخصص' : 'Specialty'}</th>
                                  <th>{isAr ? 'الهاتف' : 'Phone'}</th>
                                  <th></th>
                                </tr>
                              </thead>
                              <tbody>
                                {staffList.map((member) => (
                                  <tr key={member.id}>
                                    <td>{member.fullName}</td>
                                    <td dir="ltr">{member.birthDate || '—'}</td>
                                    <td>{member.specialty}</td>
                                    <td dir="ltr">{member.phone}</td>
                                    <td>
                                      <button
                                        type="button"
                                        className="remove-item-btn"
                                        onClick={() => handleDeleteStaff(member.id)}
                                      >
                                        {isAr ? 'حذف' : 'Remove'}
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ENVIRONMENT 3: DESIGNER / ARTISAN */}
                  {(effectiveRole === 'designer' || effectiveRole === 'artisan') && (
                    <div className="rbac-panel-stack">
                      <div className="rbac-panel-card">
                        <div className="rbac-panel-head">
                          <div>
                            <h3>
                              {effectiveRole === 'designer'
                                ? isAr
                                  ? 'ملف المصمم الإبداعي المعتمد'
                                  : 'Atelier Designer Verified Portfolio'
                                : isAr
                                  ? 'ملف الحرفي والخبير المعتمد'
                                  : 'Master Artisan Verified Profile'}
                            </h3>
                            <p>
                              {myProfile?.verificationStatus === 'verified'
                                ? isAr
                                  ? 'حسابكِ موثق ويظهر بشارة التوثيق (Verified ✓) في منظومة لافندر.'
                                  : 'Your profile carries the Verified ✓ seal on Lavender Fields.'
                                : isAr
                                  ? 'ملفكِ قيد المراجعة ليحصل على شارة التوثيق الرسمية.'
                                  : 'Your portfolio is awaiting official Super-Admin verification.'}
                            </p>
                          </div>
                          <span
                            className={
                              myProfile?.verificationStatus === 'verified'
                                ? 'community-verified-badge'
                                : 'rbac-badge-pending'
                            }
                          >
                            {myProfile?.verificationStatus === 'verified'
                              ? 'Verified ✓'
                              : isAr
                                ? 'قيد المراجعة'
                                : 'Pending'}
                          </span>
                        </div>

                        <div className="rbac-form-grid" style={{ marginTop: 14 }}>
                          <div className="rbac-field">
                            <label htmlFor="designer-portfolio-url">
                              {isAr
                                ? 'رابط الشهادة المهنية أو معرض الأعمال (Portfolio / Certificate URL)'
                                : 'Certificate / Portfolio Link'}
                            </label>
                            <input
                              id="designer-portfolio-url"
                              type="url"
                              value={wsPortfolio}
                              onChange={(e) => setWsPortfolio(e.target.value)}
                              placeholder="https://behance.net/..."
                              dir="ltr"
                            />
                          </div>
                          <div className="rbac-field">
                            <label htmlFor="designer-craft-note">
                              {isAr ? 'ملاحظات الأسلوب والباترون' : 'Signature Craft Notes'}
                            </label>
                            <input
                              id="designer-craft-note"
                              type="text"
                              value={wsNotes}
                              onChange={(e) => setWsNotes(e.target.value)}
                              placeholder={
                                isAr
                                  ? 'مثال: تصميم معاطف الكشمير والجوخ والفساتين الكلاسيكية'
                                  : 'e.g. Tailored wool coats and couture embroidery'
                              }
                            />
                          </div>
                        </div>

                        <div className="rbac-empty-actions" style={{ marginTop: 14 }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={isBusy}
                            onClick={handleSavePartnerWorkspace}
                          >
                            {isAr ? 'تحديث الملف والشهادة' : 'Save Portfolio & Notes'}
                          </button>
                          <a
                            href="#designers-atelier"
                            className="btn btn-gold-outline"
                            onClick={onClose}
                          >
                            {isAr
                              ? 'معرض المصممين في الدار'
                              : 'View Lavender Atelier Showcase'}
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ENVIRONMENT 4: SHIPPING PARTNER (GOVERNORATE RATES + SHIPMENT TRACKING) */}
                  {effectiveRole === 'shipping_partner' && (
                    <div className="rbac-panel-stack">
                      <div className="rbac-panel-card">
                        <h3>
                          {isAr
                            ? 'تعرفة التوصيل الديناميكية لكل محافظة سورية (تُطبق فوراً في سلة التسوق)'
                            : 'Dynamic Delivery Pricing per Syrian Governorate (Live Cart Sync)'}
                        </h3>
                        <p>
                          {isAr
                            ? 'أي تعديل على سعر التوصيل لأي محافظة يُحفظ في قاعدة البيانات وينعكس مباشرة عند اختيار الزبونة للمحافظة في حقيبة التسوق.'
                            : 'Saving any governorate fee immediately updates shipping calculation inside the shopping bag.'}
                        </p>

                        <div className="rbac-rates-grid">
                          {shippingRates.map((rate) => (
                            <div key={rate.id} className="rbac-rate-row">
                              <div className="rbac-rate-gov">
                                <strong>
                                  {isAr
                                    ? rate.governorateNameAr
                                    : rate.governorateNameEn}
                                </strong>
                                <span>{rate.estimatedDays || '1 - 3 Days'}</span>
                              </div>
                              <div className="rbac-rate-input-group">
                                <span className="tabular-nums">$</span>
                                <input
                                  type="number"
                                  min={0}
                                  step={0.5}
                                  value={rateDrafts[rate.id] ?? String(rate.feeUsd)}
                                  onChange={(e) =>
                                    setRateDrafts((prev) => ({
                                      ...prev,
                                      [rate.id]: e.target.value,
                                    }))
                                  }
                                  aria-label={rate.governorateNameEn}
                                />
                                <button
                                  type="button"
                                  className="btn btn-gold-outline"
                                  disabled={isBusy}
                                  onClick={() => handleSaveGovRate(rate)}
                                >
                                  {isAr ? 'حفظ' : 'Save'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rbac-panel-card">
                        <h3>
                          {isAr
                            ? 'تتبع وتحديث حالة الشحنات (قيد التحضير ← في الطريق ← تم التسليم)'
                            : 'Shipment Fulfillment Pipeline (Preparing → In Transit → Delivered)'}
                        </h3>
                        {ordersList.length === 0 ? (
                          <p className="section-sub" style={{ marginTop: 10 }}>
                            {isAr
                              ? 'لا توجد شحنات متاحة للتتبع حالياً أو بانتظار المزامنة.'
                              : 'No active customer orders found in the fulfillment queue.'}
                          </p>
                        ) : (
                          <div className="rbac-queue-list" style={{ marginTop: 10 }}>
                            {ordersList.map((ord) => {
                              const stInfo =
                                SHIPMENT_STATUS_LABELS[ord.status] ??
                                SHIPMENT_STATUS_LABELS.submitted;
                              return (
                                <div key={ord.id} className="rbac-queue-row">
                                  <div className="rbac-queue-info">
                                    <div className="rbac-queue-top">
                                      <strong dir="ltr">{ord.orderNumber}</strong>
                                      <span className="community-verified-badge">
                                        {isAr ? stInfo.ar : stInfo.en}
                                      </span>
                                    </div>
                                    <div className="rbac-queue-meta">
                                      <span>
                                        {ord.governorateName ||
                                          getGovernorateLabel(
                                            ord.governorateId || 'latakia',
                                            lang
                                          )}
                                      </span>
                                      <span>
                                        · {ord.itemCount}{' '}
                                        {isAr ? 'قطع' : 'pcs'}
                                      </span>
                                      <span>· ${ord.finalTotal.toFixed(2)}</span>
                                    </div>
                                  </div>
                                  <div className="rbac-queue-actions">
                                    <button
                                      type="button"
                                      className={`nav-cut-btn${ord.status === 'preparing' ? ' is-selected' : ''}`}
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleUpdateOrderStatus(ord.id, 'preparing')
                                      }
                                    >
                                      {isAr ? 'قيد التحضير' : 'Preparing'}
                                    </button>
                                    <button
                                      type="button"
                                      className={`nav-cut-btn${ord.status === 'in_transit' ? ' is-selected' : ''}`}
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleUpdateOrderStatus(ord.id, 'in_transit')
                                      }
                                    >
                                      {isAr ? 'في الطريق' : 'In Transit'}
                                    </button>
                                    <button
                                      type="button"
                                      className={`nav-cut-btn${ord.status === 'delivered' ? ' is-selected' : ''}`}
                                      disabled={isBusy}
                                      onClick={() =>
                                        handleUpdateOrderStatus(ord.id, 'delivered')
                                      }
                                    >
                                      {isAr ? 'تم التسليم' : 'Delivered'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SHARED COLLABORATION: GOOGLE MEET ROOMS (ADMIN & ALL PARTNERS) */}
                  <div className="rbac-panel-stack" style={{ marginTop: 18 }}>
                    <div className="rbac-panel-card meet-room-card">
                      <div className="rbac-panel-head">
                        <div>
                          <h3>
                            {isAr
                              ? 'غرف الاجتماعات المباشرة (Google Meet Integration)'
                              : 'Live Consultation & Google Meet Rooms'}
                          </h3>
                          <p>
                            {isAr
                              ? 'جدولة اجتماعات مباشرة مع المشاغل والمصممين والانضمام بنقرة واحدة.'
                              : 'Schedule live video consultations and join directly from your partner desk.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-gold-outline"
                          onClick={() => setShowMeetForm((prev) => !prev)}
                        >
                          {showMeetForm
                            ? isAr
                              ? 'إغلاق النموذج'
                              : 'Close Form'
                            : isAr
                              ? '+ جدولة اجتماع / استشارة مباشرة'
                              : '+ Schedule Live Meeting'}
                        </button>
                      </div>

                      {showMeetForm && (
                        <form className="meet-schedule-form" onSubmit={handleScheduleMeetingSubmit}>
                          <div className="rbac-form-grid">
                            <div className="rbac-field">
                              <label htmlFor="meet-title-input">
                                {isAr ? 'عنوان الاجتماع / الاستشارة *' : 'Meeting Title *'}
                              </label>
                              <input
                                id="meet-title-input"
                                type="text"
                                required
                                value={meetTitle}
                                onChange={(e) => setMeetTitle(e.target.value)}
                                placeholder={
                                  isAr
                                    ? 'مثال: مراجعة باترون المعطف الشتوي'
                                    : 'e.g. Winter Coat Pattern Review'
                                }
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="meet-time-input">
                                {isAr ? 'الوقت والتاريخ *' : 'Scheduled Date & Time *'}
                              </label>
                              <input
                                id="meet-time-input"
                                type="text"
                                required
                                value={meetScheduledAt}
                                onChange={(e) => setMeetScheduledAt(e.target.value)}
                                placeholder="2026-12-12 18:00"
                                dir="ltr"
                              />
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="meet-url-input">
                                {isAr ? 'رابط Google Meet *' : 'Google Meet Link *'}
                              </label>
                              <div className="meet-url-row">
                                <input
                                  id="meet-url-input"
                                  type="text"
                                  required
                                  value={meetUrl}
                                  onChange={(e) => setMeetUrl(e.target.value)}
                                  placeholder="https://meet.google.com/xxx-yyyy-zzz"
                                  dir="ltr"
                                />
                                <a
                                  href="https://meet.google.com/new"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-secondary meet-create-link"
                                >
                                  {isAr ? 'إنشاء رابط Meet' : 'New Meet'}
                                </a>
                              </div>
                            </div>
                            <div className="rbac-field">
                              <label htmlFor="meet-target-select">
                                {isAr ? 'الشريك / القسم المستهدف' : 'Target Partner / Role'}
                              </label>
                              <select
                                id="meet-target-select"
                                value={meetTarget}
                                onChange={(e) => setMeetTarget(e.target.value)}
                              >
                                <option value="all">
                                  {isAr ? 'جميع الشركاء والإدارة' : 'All Partners & Admin'}
                                </option>
                                {PUBLIC_PARTNER_ROLES.map((rKey) => (
                                  <option key={rKey} value={`role:${rKey}`}>
                                    {isAr
                                      ? ROLE_METADATA[rKey].labelAr
                                      : ROLE_METADATA[rKey].labelEn}
                                  </option>
                                ))}
                                {combinedAdminQueue
                                  .filter((u) => u.verificationStatus === 'verified')
                                  .map((u) => (
                                    <option key={u.memberId || u.uid} value={u.uid}>
                                      {u.facilityName ? `${u.facilityName} (${u.fullName})` : u.fullName}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>
                          <div className="rbac-field" style={{ marginTop: 10 }}>
                            <label htmlFor="meet-notes-input">
                              {isAr ? 'جدول الأعمال (اختياري)' : 'Agenda Notes (Optional)'}
                            </label>
                            <input
                              id="meet-notes-input"
                              type="text"
                              value={meetNotes}
                              onChange={(e) => setMeetNotes(e.target.value)}
                              placeholder={
                                isAr
                                  ? 'نقاط النقاش أو أرقام الموديلات'
                                  : 'Discussion items or SKU codes'
                              }
                            />
                          </div>
                          <div style={{ marginTop: 12 }}>
                            <button type="submit" className="btn btn-primary" disabled={isBusy}>
                              {isAr ? 'حفظ وإرسال الدعوة ✓' : 'Save & Publish Meeting ✓'}
                            </button>
                          </div>
                        </form>
                      )}

                      {visibleMeetings.length === 0 ? (
                        <p className="section-sub" style={{ marginTop: 10 }}>
                          {isAr
                            ? 'لا توجد اجتماعات مجدولة حالياً لقسمك.'
                            : 'No upcoming Google Meet sessions scheduled right now.'}
                        </p>
                      ) : (
                        <div className="meet-sessions-list">
                          {visibleMeetings.map((meet) => (
                            <div key={meet.id} className="meet-session-row">
                              <div className="meet-session-info">
                                <strong>{meet.title}</strong>
                                <div className="meet-session-meta tabular-nums">
                                  <span>{meet.scheduledAt}</span>
                                  {meet.targetRole && meet.targetRole !== 'all' && (
                                    <span>
                                      ·{' '}
                                      {isAr
                                        ? ROLE_METADATA[meet.targetRole]?.shortAr
                                        : ROLE_METADATA[meet.targetRole]?.shortEn}
                                    </span>
                                  )}
                                  {meet.notes && <span>· {meet.notes}</span>}
                                </div>
                              </div>
                              <div className="meet-session-actions">
                                <a
                                  href={meet.meetUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-primary meet-join-btn"
                                >
                                  {isAr ? 'انضم للاجتماع الآن ↗' : 'Join Meeting Now ↗'}
                                </a>
                                {(isBootstrapSuperAdmin ||
                                  meet.createdBy === (fbUser?.uid ?? myProfile?.uid)) && (
                                  <button
                                    type="button"
                                    className="remove-item-btn"
                                    onClick={() => onDeleteMeeting(meet.id)}
                                  >
                                    {isAr ? 'حذف' : 'Delete'}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* INSTANT FABRIC SUPPLY REQUESTS & BOARD (FABRIC MERCHANT, WORKSHOP, ADMIN) */}
                    {(effectiveRole === 'fabric_merchant' ||
                      effectiveRole === 'workshop_manager' ||
                      effectiveRole === 'super_admin') && (
                      <div className="rbac-panel-card fabric-supply-board-card">
                        <div className="rbac-panel-head">
                          <div>
                            <h3>
                              {isAr
                                ? 'منصة التوريد الفوري للأقمشة والرولات'
                                : 'Instant Fabric Supply Requests & Live Inventory Board'}
                            </h3>
                            <p>
                              {isAr
                                ? 'يعرض تجار الأقمشة الرولات والأسعار المتوفرة فوراً لتتمكن المشاغل والإدارة من حجزها للقص.'
                                : 'Fabric merchants broadcast real-time rolls, yardage, and USD prices for instant workshop booking.'}
                            </p>
                          </div>
                          {(effectiveRole === 'fabric_merchant' ||
                            effectiveRole === 'super_admin') && (
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => setShowOfferForm((prev) => !prev)}
                            >
                              {showOfferForm
                                ? isAr
                                  ? 'إغلاق'
                                  : 'Close'
                                : isAr
                                  ? 'طلب تزويد فوري +'
                                  : 'Instant Supply Offer +'}
                            </button>
                          )}
                        </div>

                        {showOfferForm && (
                          <form className="meet-schedule-form" onSubmit={handlePublishFabricOffer}>
                            <div className="rbac-form-grid">
                              <div className="rbac-field">
                                <label htmlFor="offer-fabric-type">
                                  {isAr ? 'نوع القماش والمواصفة *' : 'Fabric Type & Spec *'}
                                </label>
                                <input
                                  id="offer-fabric-type"
                                  type="text"
                                  required
                                  value={offerFabricType}
                                  onChange={(e) => setOfferFabricType(e.target.value)}
                                  placeholder={
                                    isAr
                                      ? 'جوخ كشميري / مخمل حريري / دنيم 12.5 أونصة'
                                      : 'Cashmere Wool / Silk Velvet / Denim'
                                  }
                                />
                              </div>
                              <div className="rbac-field">
                                <label htmlFor="offer-colors">
                                  {isAr ? 'الألوان المتوفرة' : 'Available Colors'}
                                </label>
                                <input
                                  id="offer-colors"
                                  type="text"
                                  value={offerColors}
                                  onChange={(e) => setOfferColors(e.target.value)}
                                  placeholder={isAr ? 'كحلي، خمري، بيج، لافندر' : 'Navy, Burgundy, Beige'}
                                />
                              </div>
                              <div className="rbac-field">
                                <label htmlFor="offer-rolls">
                                  {isAr ? 'عدد الرولات' : 'Rolls Count'}
                                </label>
                                <input
                                  id="offer-rolls"
                                  type="number"
                                  min={0}
                                  value={offerRolls}
                                  onChange={(e) => setOfferRolls(e.target.value)}
                                />
                              </div>
                              <div className="rbac-field">
                                <label htmlFor="offer-meters">
                                  {isAr ? 'إجمالي الأمتار المتوفرة' : 'Available Meters'}
                                </label>
                                <input
                                  id="offer-meters"
                                  type="number"
                                  min={0}
                                  value={offerMeters}
                                  onChange={(e) => setOfferMeters(e.target.value)}
                                />
                              </div>
                              <div className="rbac-field">
                                <label htmlFor="offer-price">
                                  {isAr ? 'سعر المتر ($ USD)' : 'Price per Meter ($ USD)'}
                                </label>
                                <input
                                  id="offer-price"
                                  type="number"
                                  step={0.1}
                                  min={0}
                                  value={offerPriceUsd}
                                  onChange={(e) => setOfferPriceUsd(e.target.value)}
                                />
                              </div>
                              <div className="rbac-field">
                                <label htmlFor="offer-notes">
                                  {isAr ? 'ملاحظات الشحن والتسليم' : 'Delivery / Lead-Time Notes'}
                                </label>
                                <input
                                  id="offer-notes"
                                  type="text"
                                  value={offerNotes}
                                  onChange={(e) => setOfferNotes(e.target.value)}
                                  placeholder={isAr ? 'تسليم فوري خلال 24 ساعة' : 'Ready in 24 hours'}
                                />
                              </div>
                            </div>
                            <div style={{ marginTop: 12 }}>
                              <button type="submit" className="btn btn-primary" disabled={isBusy}>
                                {isAr ? 'نشر عرض التزويد الفوري ✓' : 'Publish Supply Offer ✓'}
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="fabric-offers-grid">
                          {fabricOffers.map((offer) => (
                            <div key={offer.id} className="fabric-offer-item">
                              <div className="fabric-offer-top">
                                <strong>{offer.fabricType}</strong>
                                <span
                                  className={`offer-status-label status-${offer.status}`}
                                >
                                  {offer.status === 'available'
                                    ? isAr
                                      ? 'متاح للتوريد'
                                      : 'Available'
                                    : offer.status === 'reserved'
                                      ? isAr
                                        ? 'محجوز للمشغل'
                                        : 'Reserved'
                                      : isAr
                                        ? 'تم التسليم ✓'
                                        : 'Fulfilled ✓'}
                                </span>
                              </div>
                              <div className="fabric-offer-merchant">
                                <span>{offer.merchantName}</span>
                                <span>· {getGovernorateLabel(offer.governorate, lang)}</span>
                              </div>
                              {offer.colorSummary && (
                                <p className="fabric-offer-colors">{offer.colorSummary}</p>
                              )}
                              <div className="fabric-offer-metrics tabular-nums">
                                <span>
                                  {offer.rollsCount} {isAr ? 'رول' : 'rolls'}
                                </span>
                                <span>·</span>
                                <span>
                                  {offer.availableMeters} {isAr ? 'متر' : 'm'}
                                </span>
                                <span>·</span>
                                <strong>${offer.pricePerMeterUsd.toFixed(2)} / m</strong>
                              </div>
                              {offer.notes && <p className="fabric-offer-notes">{offer.notes}</p>}

                              <div className="fabric-offer-actions">
                                {offer.status === 'available' && (
                                  <button
                                    type="button"
                                    className="btn btn-gold-outline"
                                    disabled={isBusy}
                                    onClick={() => onUpdateFabricOfferStatus(offer.id, 'reserved')}
                                  >
                                    {isAr ? 'حجز الكمية للمشغل' : 'Reserve Lot'}
                                  </button>
                                )}
                                {offer.status === 'reserved' && (
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    disabled={isBusy}
                                    onClick={() => onUpdateFabricOfferStatus(offer.id, 'fulfilled')}
                                  >
                                    {isAr ? 'تأكيد الاستلام ✓' : 'Mark Fulfilled ✓'}
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* LIGHTWEIGHT 50-MESSAGE CAPPED CHAT (ADMIN & WORKSHOPS / ARTISANS ONLY) */}
                    <div ref={chatCardRef} className="rbac-panel-card lightweight-chat-card">
                      <div className="rbac-panel-head">
                        <div>
                          <h3>
                            {isAr
                              ? 'الشات الخفيف لتنسيق الإنتاج والورشة'
                              : 'Lightweight Production & Supply Chat'}
                          </h3>
                          <p>
                            {isAr
                              ? 'قناة محادثة سريعة ومباشرة بين الإدارة والمشاغل والحرفيين — تحفظ آخر 50 رسالة تلقائياً لتخفيف استهلاك القاعدة.'
                              : 'Fast direct thread between Admin, Workshops & Artisans — auto-capped at the latest 50 messages.'}
                          </p>
                        </div>
                        <span className="chat-cap-counter tabular-nums">
                          {chatMessages.length} / {SUPPLY_CHAT_MAX_MESSAGES}
                        </span>
                      </div>

                      <div className="lightweight-chat-feed" ref={chatScrollRef}>
                        {chatMessages.length === 0 ? (
                          <p className="section-sub">
                            {isAr ? 'ابدأ المحادثة الآن...' : 'Start the coordination thread...'}
                          </p>
                        ) : (
                          chatMessages.map((msg) => {
                            const isSelf =
                              msg.senderRole === effectiveRole ||
                              (fbUser?.uid && msg.senderUid === fbUser.uid);
                            const roleMeta =
                              ROLE_METADATA[msg.senderRole as UserRole] ??
                              ROLE_METADATA.workshop_manager;
                            return (
                              <div
                                key={msg.id}
                                className={`chat-bubble-row${isSelf ? ' is-self' : ''}`}
                              >
                                <div className="chat-bubble-meta">
                                  <strong>{msg.senderName}</strong>
                                  <span>{isAr ? roleMeta.shortAr : roleMeta.shortEn}</span>
                                  <span className="tabular-nums">
                                    {new Date(msg.createdAtMs || Date.now()).toLocaleTimeString(
                                      isAr ? 'ar-SY' : 'en-US',
                                      { hour: '2-digit', minute: '2-digit' }
                                    )}
                                  </span>
                                </div>
                                <div className="chat-bubble-text">{msg.messageText}</div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {!fbUser && (
                        <div className="chat-auth-banner">
                          <span>
                            {isAr
                              ? 'للمشاركة في الماسنجر الفوري وحفظ الرسائل في Firestore، يلزم تسجيل الدخول بحساب Google أو البريد.'
                              : 'Sign in with Google or Email to send real-time messages to Firestore.'}
                          </span>
                          <button
                            type="button"
                            className="btn btn-gold-outline"
                            onClick={() => setActiveTab('join')}
                          >
                            {isAr ? 'تسجيل الدخول الآن' : 'Sign In Now'}
                          </button>
                        </div>
                      )}

                      <form className="lightweight-chat-composer" onSubmit={handleSendChat}>
                        <input
                          type="text"
                          maxLength={500}
                          value={chatInput}
                          disabled={!fbUser}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder={
                            !fbUser
                              ? isAr
                                ? 'سجّل الدخول أولاً لإرسال رسالة فورية...'
                                : 'Sign in first to send a live message...'
                              : isAr
                                ? 'اكتب رسالة سريعة للمشغل أو الإدارة (بحد أقصى 500 حرف)...'
                                : 'Type a quick coordination update (max 500 chars)...'
                          }
                        />
                        <button type="submit" className="btn btn-primary" disabled={!fbUser}>
                          {isAr ? 'إرسال' : 'Send'}
                        </button>
                      </form>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
