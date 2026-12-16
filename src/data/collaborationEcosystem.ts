import sketchKensingtonImg from '../assets/images/sketch_kensington_coat_1796646364249.jpg';
import sketchLumiereImg from '../assets/images/sketch_lumiere_silk_1796646364175.jpg';
import sketchElanImg from '../assets/images/sketch_elan_pleated_1796646364327.jpg';
import emeraldVelvetImg from '../assets/images/emerald_velvet_evening_look_1796032456737.jpg';
import { UserRole } from './communitySupplyChain';

export const LF_CHALLENGES_KEY = 'lf_challenge_submissions_v1';
export const LF_CHALLENGE_VOTES_KEY = 'lf_challenge_voted_ids_v1';
export const LF_WORKSHOP_RATINGS_KEY = 'lf_workshop_ratings_v1';
export const LF_MEETINGS_KEY = 'lf_live_meetings_v1';
export const LF_FABRIC_OFFERS_KEY = 'lf_fabric_supply_offers_v1';
export const LF_SUPPLY_CHAT_KEY = 'lf_supply_chat_messages_v1';
export const LF_CLIENT_CARE_SESSION_KEY = 'lf_client_care_session_v1';
export const SUPPLY_CHAT_MAX_MESSAGES = 50;

export interface ChallengeSubmission {
  id: string;
  cycleMonth: string;
  designerUid: string;
  designerName: string;
  titleAr: string;
  titleEn: string;
  conceptAr: string;
  conceptEn: string;
  fabricSpec: string;
  sketchUrl?: string;
  votesCount: number;
  isApproved: boolean;
  createdAtMs?: number;
}

export interface WorkshopSpeedRating {
  id: string;
  workshopNameAr: string;
  workshopNameEn: string;
  governorate: string;
  avgCompletionDays: number;
  onTimeRatePct: number;
  completedBatches: number;
  speedScore: number;
  updatedBy?: string;
  updatedAtMs?: number;
}

export interface LiveMeetingSession {
  id: string;
  title: string;
  scheduledAt: string;
  meetUrl: string;
  targetUid: string;
  targetRole?: UserRole | 'all';
  notes?: string;
  isActive: boolean;
  createdBy: string;
  createdAtMs?: number;
}

export type FabricOfferStatus = 'available' | 'reserved' | 'fulfilled';

export interface FabricSupplyOffer {
  id: string;
  merchantUid: string;
  merchantName: string;
  governorate: string;
  fabricType: string;
  colorSummary?: string;
  availableMeters: number;
  rollsCount: number;
  pricePerMeterUsd: number;
  status: FabricOfferStatus;
  notes?: string;
  createdAtMs?: number;
}

export interface SupplyChatMessage {
  id: string;
  channelId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole | string;
  messageText: string;
  createdAtMs: number;
}

export type ClientCareStatus = 'open' | 'replied' | 'resolved';
export type ClientCareSenderType = 'customer' | 'admin';

export interface ClientCareIdentity {
  fullName: string;
  whatsappPhone: string;
  threadId: string;
}

export interface ClientCareMessage {
  id: string;
  threadId: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  customerTag?: string;
  senderType: ClientCareSenderType;
  messageText: string;
  status: ClientCareStatus;
  createdAtMs: number;
}

export type NotificationType =
  | 'new_partner'
  | 'new_message'
  | 'partner_verified'
  | 'client_care'
  | 'new_order'
  | 'system';

export interface AdminNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  relatedId: string;
  senderName: string;
  senderUid: string;
  targetRole: 'super_admin';
  read: boolean;
  createdAtMs: number;
}

export const ACTIVE_CHALLENGE_CYCLE = {
  cycleMonth: '2026-12',
  titleAr: 'كبسولة شتاء 2026 — تحدي الدانتيل والجوخ الدمشقي',
  titleEn: 'Winter 2026 Capsule — Levantine Wool & Drape Challenge',
  subtitleAr:
    'ترفع المصممات المعتمدات تصاميمهن المقترحة للكبسولة الشهرية القادمة، ويصوّت جمهور لافندر لاختيار القطعة التي تدخل خطوط الإنتاج فوراً.',
  subtitleEn:
    'Verified house and guest designers submit capsule prototypes for next month’s limited drop while the community votes to greenlight production.',
};

export const INITIAL_CHALLENGE_SUBMISSIONS: ChallengeSubmission[] = [
  {
    id: 'chal-2026-12-levantine-coat',
    cycleMonth: '2026-12',
    designerUid: 'designer-ruba-ashi',
    designerName: 'ربا عشي · Ruba Ashi',
    titleAr: 'معطف أوغاريت المزدوج بحزام خصر منحوت',
    titleEn: 'Ugarit Double-Faced Sculpted Trench Coat',
    conceptAr:
      'قصة معمارية مستوحاة من أعمدة الساحل السوري بأكتاف دقيقة وياقة شال عالية من الجوخ الأسترالي الصافي.',
    conceptEn:
      'Architectural silhouette inspired by Levantine limestone arches, with precision raglan shoulders and tall shawl lapel.',
    fabricSpec: 'جوخ أسترالي دبل فيس 540 غ · Double Wool 540 gsm',
    sketchUrl: sketchKensingtonImg,
    votesCount: 148,
    isApproved: true,
    createdAtMs: 1796550000000,
  },
  {
    id: 'chal-2026-12-silk-blouse',
    cycleMonth: '2026-12',
    designerUid: 'designer-rawan-qaddour',
    designerName: 'روان قدور · Rawan Qaddour',
    titleAr: 'بلوزة ليالِ الحريرية بأكمام منفوخة وأزرار صدف',
    titleEn: 'Layali Mulberry Silk Blouse with Pearl Cuffs',
    conceptAr:
      'توازن أنثوي بين انسيابية الحرير الطبيعي وتفاصيل الثنيات الناعمة على الأكتاف لإطلالات المساء والعمل.',
    conceptEn:
      'Fluid evening drape crafted in pure mulberry silk with micro-gathered cuffs and natural mother-of-pearl buttons.',
    fabricSpec: 'حرير توت طبيعي 22 موميه · Pure Mulberry Silk',
    sketchUrl: sketchLumiereImg,
    votesCount: 132,
    isApproved: true,
    createdAtMs: 1796560000000,
  },
  {
    id: 'chal-2026-12-pleated-skirt',
    cycleMonth: '2026-12',
    designerUid: 'seed-designer-maya-damascus',
    designerName: 'دار الياسمين للتصميم · Maya Damascus Atelier',
    titleAr: 'تنورة بردى ذات الكسرات الشمسية والخصر العالي',
    titleEn: 'Barada Sunburst Pleated Midi Skirt',
    conceptAr:
      'كسرات رفيعة مضبوطة حرارياً تتحرك بخفة مع كل خطوة، مع بطانة شتوية خفيفة ومخفي سحاب جانبي.',
    conceptEn:
      'Precision heat-set knife pleats tailored from heavy winter crepe for fluid movement without bulk.',
    fabricSpec: 'كريب شتوي ثقيل 360 غ · Heavy Winter Crepe',
    sketchUrl: sketchElanImg,
    votesCount: 94,
    isApproved: true,
    createdAtMs: 1796570000000,
  },
  {
    id: 'chal-2026-12-emerald-velvet',
    cycleMonth: '2026-12',
    designerUid: 'seed-designer-aleppo-guest',
    designerName: 'ليان حلب للأزياء · Lian Aleppo Couture',
    titleAr: 'طقم زمرد المخمل الملكي بتفاصيل التطريز اليدوي',
    titleEn: 'Emerald Royal Velvet Set with Hand-Finished Trim',
    conceptAr:
      'إطلالة سهرة شتوية محتشمة من المخمل الحلبي الكثيف مع غرزة حريرية دقيقة على الياقة والأطراف.',
    conceptEn:
      'Modest evening two-piece cut from plush Aleppo velvet with subtle silk hand-stitching along lapels and hem.',
    fabricSpec: 'مخمل حريري فاخر · Silk Blend Plush Velvet',
    sketchUrl: emeraldVelvetImg,
    votesCount: 117,
    isApproved: true,
    createdAtMs: 1796580000000,
  },
];

export const INITIAL_WORKSHOP_RATINGS: WorkshopSpeedRating[] = [
  {
    id: 'ws-rating-latakia-hq',
    workshopNameAr: 'مشغل لافندر المركزي — اللاذقية',
    workshopNameEn: 'Lavender Fields Atelier HQ — Latakia',
    governorate: 'latakia',
    avgCompletionDays: 4.2,
    onTimeRatePct: 98.5,
    completedBatches: 46,
    speedScore: 98,
    updatedAtMs: 1796600000000,
  },
  {
    id: 'ws-rating-aleppo-denim',
    workshopNameAr: 'معمل حلب للغسيل الأنزيمي والقص — حلب',
    workshopNameEn: 'Aleppo Denim Finishing Mill — Aleppo',
    governorate: 'aleppo',
    avgCompletionDays: 5.1,
    onTimeRatePct: 96.0,
    completedBatches: 38,
    speedScore: 95,
    updatedAtMs: 1796590000000,
  },
  {
    id: 'ws-rating-homs-couture',
    workshopNameAr: 'تجمّع الخياطات الحمصيات — حمص',
    workshopNameEn: 'Homs Couture Seamstresses Collective — Homs',
    governorate: 'homs',
    avgCompletionDays: 5.8,
    onTimeRatePct: 94.2,
    completedBatches: 29,
    speedScore: 92,
    updatedAtMs: 1796580000000,
  },
  {
    id: 'ws-rating-damascus-silk',
    workshopNameAr: 'دار دمشق للتفصيل الدقيق — دمشق',
    workshopNameEn: 'Damascus Precision Tailoring Studio — Damascus',
    governorate: 'damascus',
    avgCompletionDays: 6.3,
    onTimeRatePct: 92.8,
    completedBatches: 31,
    speedScore: 90,
    updatedAtMs: 1796570000000,
  },
];

export const INITIAL_LIVE_MEETINGS: LiveMeetingSession[] = [
  {
    id: 'meet-dec-capsule-review',
    title: 'استشارة ومراجعة عينات الكبسولة الشتوية مع المشاغل',
    scheduledAt: '2026-12-10 18:00',
    meetUrl: 'https://meet.google.com/lavender-capsule-review',
    targetUid: 'all',
    targetRole: 'all',
    notes: 'مراجعة قياسات الجوخ وتثبيت تسعيرة التوصيل قبل الإطلاق.',
    isActive: true,
    createdBy: 'super-admin',
    createdAtMs: 1796600000000,
  },
  {
    id: 'meet-fabric-lot-check',
    title: 'تأكيد مواصفات رولات الجوخ والمخمل للدفعة 12',
    scheduledAt: '2026-12-11 15:30',
    meetUrl: 'https://meet.google.com/lavender-fabric-desk',
    targetUid: 'all',
    targetRole: 'fabric_merchant',
    notes: 'فحص عينات الألوان واعتماد شحن الرولات إلى اللاذقية.',
    isActive: true,
    createdBy: 'super-admin',
    createdAtMs: 1796590000000,
  },
];

export const INITIAL_FABRIC_OFFERS: FabricSupplyOffer[] = [
  {
    id: 'offer-wool-kashmir-latakia',
    merchantUid: 'seed-fabric-tartous',
    merchantName: 'مستودع أقمشة الساحل الفاخرة',
    governorate: 'tartous',
    fabricType: 'جوخ كشميري دبل فيس (540 غ)',
    colorSummary: 'لافندر داكن، كحلي ليلي، بيج رملي، فحمي',
    availableMeters: 420,
    rollsCount: 14,
    pricePerMeterUsd: 9.8,
    status: 'available',
    notes: 'جاهز للشحن الفوري لمشاغل اللاذقية ودمشق خلال 24 ساعة.',
    createdAtMs: 1796600000000,
  },
  {
    id: 'offer-velvet-damascus',
    merchantUid: 'seed-fabric-aleppo-silk',
    merchantName: 'بيت النسيج الحلبي والدمشقي',
    governorate: 'aleppo',
    fabricType: 'مخمل حريري مطاطي ثقيل (سهرة)',
    colorSummary: 'زمردي غامق، عنابي بورغندي، أسود ماسي',
    availableMeters: 280,
    rollsCount: 10,
    pricePerMeterUsd: 7.4,
    status: 'available',
    notes: 'معالجة مقاومة للتجعّد وثبات لوني ممتاز للغسيل الجاف.',
    createdAtMs: 1796590000000,
  },
  {
    id: 'offer-denim-indigo',
    merchantUid: 'seed-fabric-hama',
    merchantName: 'مؤسسة الفرات للأقمشة القطنية',
    governorate: 'hama',
    fabricType: 'دنيم قطن 100% وزن 12.5 أونصة',
    colorSummary: 'نيلي أصيل، أزرق متوسط، أسود فحمي',
    availableMeters: 650,
    rollsCount: 22,
    pricePerMeterUsd: 5.2,
    status: 'reserved',
    notes: 'محجوز جزئياً لدفعة بناطيل الوايد ليغ في حلب واللاذقية.',
    createdAtMs: 1796580000000,
  },
];

export const INITIAL_SUPPLY_CHAT_MESSAGES: SupplyChatMessage[] = [
  {
    id: 'chat-init-1',
    channelId: 'supply-general',
    senderUid: 'super-admin',
    senderName: 'إدارة لافندر العليا (Admin)',
    senderRole: 'super_admin',
    messageText: 'مرحباً بالمشاغل والشركاء: تم تثبيت مواصفات دفعة كانون الأول — يرجى تأكيد الجاهزية للقص.',
    createdAtMs: 1796580000000,
  },
  {
    id: 'chat-init-2',
    channelId: 'supply-general',
    senderUid: 'seed-workshop-latakia',
    senderName: 'مشغل لافندر المركزي — اللاذقية',
    senderRole: 'workshop_manager',
    messageText: 'استلمنا أول 8 رولات جوخ، خط الماكينات يعمل بكامل طاقته والتسليم خلال 4 أيام.',
    createdAtMs: 1796585000000,
  },
  {
    id: 'chat-init-3',
    channelId: 'supply-general',
    senderUid: 'seed-artisan-homs',
    senderName: 'سلمى — حرفية تطريز وتشطيب',
    senderRole: 'artisan',
    messageText: 'أنهينا فحص وتشطيب 45 معطفاً بالأزرار الصدفية وجاهزة للتغليف والباركود.',
    createdAtMs: 1796590000000,
  },
];

export function capChatMessagesTo50(messages: SupplyChatMessage[]): SupplyChatMessage[] {
  const sorted = [...messages].sort((a, b) => a.createdAtMs - b.createdAtMs);
  if (sorted.length <= SUPPLY_CHAT_MAX_MESSAGES) return sorted;
  return sorted.slice(sorted.length - SUPPLY_CHAT_MAX_MESSAGES);
}

export function computeWorkshopSpeedScore(avgCompletionDays: number, onTimeRatePct: number): number {
  const speedPart = Math.max(0, Math.min(100, 115 - avgCompletionDays * 6));
  const combined = onTimeRatePct * 0.65 + speedPart * 0.35;
  return Math.max(0, Math.min(100, Math.round(combined)));
}

export function normalizeGoogleMeetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://meet.google.com/')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://meet.google.com/')) {
    return trimmed.replace('http://', 'https://');
  }
  if (trimmed.startsWith('meet.google.com/')) {
    return `https://${trimmed}`;
  }
  const codeOnly = trimmed.replace(/^\/+/, '');
  if (/^[a-z0-9-]+$/i.test(codeOnly)) {
    return `https://meet.google.com/${codeOnly}`;
  }
  return trimmed;
}

export function isValidGoogleMeetUrl(url: string): boolean {
  return /^https:\/\/meet\.google\.com\/.+$/.test(url.trim());
}

export function loadLocalJson<T>(storageKey: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveLocalJson<T>(storageKey: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}
