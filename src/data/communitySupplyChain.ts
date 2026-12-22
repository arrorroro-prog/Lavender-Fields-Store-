import { Language } from './capsule';

export type UserRole =
  | 'super_admin'
  | 'workshop_manager'
  | 'fabric_merchant'
  | 'designer'
  | 'artisan'
  | 'shipping_partner';

export type PublicPartnerRole = Exclude<UserRole, 'super_admin'>;

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type ShipmentStatus =
  | 'submitted'
  | 'confirmed'
  | 'preparing'
  | 'in_transit'
  | 'delivered'
  | 'fulfilled'
  | 'cancelled';

export interface SyrianGovernorate {
  id: string;
  nameAr: string;
  nameEn: string;
  lat: number;
  lng: number;
  defaultShippingFeeUsd: number;
  defaultDaysAr: string;
  defaultDaysEn: string;
  sampleDistrictsAr: string[];
  sampleDistrictsEn: string[];
}

export const SYRIAN_GOVERNORATES: SyrianGovernorate[] = [
  {
    id: 'latakia',
    nameAr: 'اللاذقية',
    nameEn: 'Latakia',
    lat: 35.5317,
    lng: 35.7915,
    defaultShippingFeeUsd: 2.0,
    defaultDaysAr: 'خلال 24 ساعة (المقر الرئيسي)',
    defaultDaysEn: 'Within 24h (Atelier Hub)',
    sampleDistrictsAr: ['الزراعة', 'الأمريكان', 'المشروع السابع', 'الصليبة', 'الكورنيش الغربي'],
    sampleDistrictsEn: ['Al-Ziraa', 'Al-Amerikan', 'Project 7', 'Al-Saliba', 'Western Corniche'],
  },
  {
    id: 'damascus',
    nameAr: 'دمشق',
    nameEn: 'Damascus',
    lat: 33.5138,
    lng: 36.2765,
    defaultShippingFeeUsd: 3.5,
    defaultDaysAr: '1 - 2 يوم عمل',
    defaultDaysEn: '1 - 2 Business Days',
    sampleDistrictsAr: ['أبو رمانة', 'المالكي', 'الشعلان', 'المزة', 'الحميدية', 'باب توما'],
    sampleDistrictsEn: ['Abu Rummaneh', 'Al-Malki', 'Al-Shaalan', 'Mezzeh', 'Al-Hamidiyah', 'Bab Touma'],
  },
  {
    id: 'rif-dimashq',
    nameAr: 'ريف دمشق',
    nameEn: 'Rif Dimashq',
    lat: 33.55,
    lng: 36.38,
    defaultShippingFeeUsd: 3.5,
    defaultDaysAr: '2 - 3 أيام عمل',
    defaultDaysEn: '2 - 3 Business Days',
    sampleDistrictsAr: ['جرمانا', 'صحنايا', 'قدسيا', 'التل', 'دوما'],
    sampleDistrictsEn: ['Jaramana', 'Sahnaya', 'Qudsaya', 'Al-Tall', 'Douma'],
  },
  {
    id: 'aleppo',
    nameAr: 'حلب',
    nameEn: 'Aleppo',
    lat: 36.2021,
    lng: 37.1343,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '2 - 3 أيام عمل',
    defaultDaysEn: '2 - 3 Business Days',
    sampleDistrictsAr: ['الفرقان', 'الموكامبو', 'العزيزية', 'الحمدانية', 'الجميلية'],
    sampleDistrictsEn: ['Al-Furqan', 'Al-Mokambo', 'Al-Aziziyah', 'Al-Hamdaniya', 'Al-Jamiliyah'],
  },
  {
    id: 'homs',
    nameAr: 'حمص',
    nameEn: 'Homs',
    lat: 34.7324,
    lng: 36.7137,
    defaultShippingFeeUsd: 3.5,
    defaultDaysAr: '1 - 2 يوم عمل',
    defaultDaysEn: '1 - 2 Business Days',
    sampleDistrictsAr: ['الإنشاءات', 'الحمرا', 'الوعر', 'الغوطة', 'عكرمة'],
    sampleDistrictsEn: ['Al-Inshaat', 'Al-Hamra', 'Al-Waer', 'Al-Ghouta', 'Akrama'],
  },
  {
    id: 'hama',
    nameAr: 'حماة',
    nameEn: 'Hama',
    lat: 35.1318,
    lng: 36.7578,
    defaultShippingFeeUsd: 3.5,
    defaultDaysAr: '1 - 2 يوم عمل',
    defaultDaysEn: '1 - 2 Business Days',
    sampleDistrictsAr: ['العليليات', 'القصور', 'الحاضر', 'المرابط', 'طريق حلب'],
    sampleDistrictsEn: ['Al-Olayliyat', 'Al-Qusour', 'Al-Hader', 'Al-Murabit', 'Aleppo Road'],
  },
  {
    id: 'tartous',
    nameAr: 'طرطوس',
    nameEn: 'Tartous',
    lat: 34.889,
    lng: 35.8866,
    defaultShippingFeeUsd: 3.5,
    defaultDaysAr: '24 - 48 ساعة',
    defaultDaysEn: '24 - 48 Hours',
    sampleDistrictsAr: ['الكورنيش البحري', 'الثورة', 'الإنشاءات', 'المشبكة', 'صافيتا'],
    sampleDistrictsEn: ['Sea Corniche', 'Al-Thawra', 'Al-Inshaat', 'Al-Mushabaka', 'Safita'],
  },
  {
    id: 'idlib',
    nameAr: 'إدلب',
    nameEn: 'Idlib',
    lat: 35.9306,
    lng: 36.6339,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '2 - 4 أيام عمل',
    defaultDaysEn: '2 - 4 Business Days',
    sampleDistrictsAr: ['وسط المدينة', 'الحي الغربي', 'الثورة', 'معرة مصرين'],
    sampleDistrictsEn: ['City Center', 'Western Quarter', 'Al-Thawra', 'Maarrat Misrin'],
  },
  {
    id: 'daraa',
    nameAr: 'درعا',
    nameEn: 'Daraa',
    lat: 32.6189,
    lng: 36.1021,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '2 - 4 أيام عمل',
    defaultDaysEn: '2 - 4 Business Days',
    sampleDistrictsAr: ['المحطة', 'السبيل', 'الكاشف', 'إزرع'],
    sampleDistrictsEn: ['Al-Mahatta', 'Al-Sabil', 'Al-Kashef', 'Izraa'],
  },
  {
    id: 'suwayda',
    nameAr: 'السويداء',
    nameEn: 'As-Suwayda',
    lat: 32.7089,
    lng: 36.5695,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '2 - 4 أيام عمل',
    defaultDaysEn: '2 - 4 Business Days',
    sampleDistrictsAr: ['طريق قنوات', 'المشروع', 'شهبا', 'صلخد'],
    sampleDistrictsEn: ['Qanawat Road', 'Al-Mashrou', 'Shahba', 'Salkhad'],
  },
  {
    id: 'deir-ez-zor',
    nameAr: 'دير الزور',
    nameEn: 'Deir ez-Zor',
    lat: 35.3359,
    lng: 40.1408,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '3 - 5 أيام عمل',
    defaultDaysEn: '3 - 5 Business Days',
    sampleDistrictsAr: ['الجورة', 'القصور', 'الميادين', 'البوكمال'],
    sampleDistrictsEn: ['Al-Joura', 'Al-Qusour', 'Al-Mayadin', 'Al-Bukamal'],
  },
  {
    id: 'raqqa',
    nameAr: 'الرقة',
    nameEn: 'Raqqa',
    lat: 35.95,
    lng: 39.01,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '3 - 5 أيام عمل',
    defaultDaysEn: '3 - 5 Business Days',
    sampleDistrictsAr: ['الرشيد', 'المشلب', 'الثكنة', 'الطبقة'],
    sampleDistrictsEn: ['Al-Rashid', 'Al-Mashlab', 'Al-Thakna', 'Al-Tabqa'],
  },
  {
    id: 'hasakah',
    nameAr: 'الحسكة',
    nameEn: 'Al-Hasakah',
    lat: 36.5071,
    lng: 40.7485,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '4 - 6 أيام عمل',
    defaultDaysEn: '4 - 6 Business Days',
    sampleDistrictsAr: ['العزيزية', 'المفتي', 'القامشلي', 'رأس العين'],
    sampleDistrictsEn: ['Al-Aziziyah', 'Al-Mufti', 'Qamishli', 'Ras al-Ayn'],
  },
  {
    id: 'quneitra',
    nameAr: 'القنيطرة',
    nameEn: 'Quneitra',
    lat: 33.1257,
    lng: 35.8235,
    defaultShippingFeeUsd: 4.5,
    defaultDaysAr: '2 - 4 أيام عمل',
    defaultDaysEn: '2 - 4 Business Days',
    sampleDistrictsAr: ['خان أرنبة', 'مدينة البعث', 'حضر'],
    sampleDistrictsEn: ['Khan Arnabah', 'Madinat al-Baath', 'Hader'],
  },
];

export const GOVERNORATE_BY_ID: Record<string, SyrianGovernorate> = Object.fromEntries(
  SYRIAN_GOVERNORATES.map((g) => [g.id, g])
);

export interface RoleMetadata {
  role: UserRole;
  labelAr: string;
  labelEn: string;
  shortAr: string;
  shortEn: string;
  descAr: string;
  descEn: string;
  markerColor: string;
  badgeBg: string;
}

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  super_admin: {
    role: 'super_admin',
    labelAr: 'الإدارة العليا (Super Admin)',
    labelEn: 'Super Admin',
    shortAr: 'الإدارة العليا',
    shortEn: 'Super Admin',
    descAr: 'صلاحية كاملة لإدارة المنظومة والـ ERP وتوثيق الشركاء الجدد.',
    descEn: 'Full executive access to ERP, analytics & partner verification.',
    markerColor: '#4A2B7B',
    badgeBg: 'rgba(74, 43, 123, 0.12)',
  },
  workshop_manager: {
    role: 'workshop_manager',
    labelAr: 'مدير ورشة / مشغل خياطة',
    labelEn: 'Workshop Manager',
    shortAr: 'ورشات ومشاغل',
    shortEn: 'Workshops',
    descAr: 'إدارة خط الإنتاج، الطاقم الفرعي، والطاقة الإنتاجية الشهرية.',
    descEn: 'Manage atelier floor, sub-team staff & monthly production capacity.',
    markerColor: '#7C3AED',
    badgeBg: 'rgba(124, 58, 237, 0.12)',
  },
  fabric_merchant: {
    role: 'fabric_merchant',
    labelAr: 'تاجر أقمشة ورولات',
    labelEn: 'Fabric Merchant',
    shortAr: 'تجار الأقمشة',
    shortEn: 'Fabric Merchants',
    descAr: 'إدارة مخزون الجوخ والمخمل والجينز والحرير وفريق التوريد.',
    descEn: 'Update wool, velvet, denim & silk fabric rolls inventory and team.',
    markerColor: '#B47B2B',
    badgeBg: 'rgba(180, 123, 43, 0.14)',
  },
  designer: {
    role: 'designer',
    labelAr: 'مصمم أزياء وباترون',
    labelEn: 'Fashion Designer',
    shortAr: 'المصممون',
    shortEn: 'Designers',
    descAr: 'ملف إبداعي موثق يربط التصاميم والاسكتشات بدار لافندر.',
    descEn: 'Verified creative profile linking bespoke sketches and house SKUs.',
    markerColor: '#9D174D',
    badgeBg: 'rgba(157, 23, 77, 0.12)',
  },
  artisan: {
    role: 'artisan',
    labelAr: 'حرفي / خبير تفصيل وتطريز',
    labelEn: 'Atelier Artisan',
    shortAr: 'الحرفيون والخبراء',
    shortEn: 'Artisans',
    descAr: 'خبراء الخياطة اليدوية، التطريز الدمشقي، والتشطيب الفاخر.',
    descEn: 'Master tailoring, couture embroidery & hand-finished craftsmanship.',
    markerColor: '#0F766E',
    badgeBg: 'rgba(15, 118, 110, 0.12)',
  },
  shipping_partner: {
    role: 'shipping_partner',
    labelAr: 'شركة شحن وتوصيل',
    labelEn: 'Shipping Partner',
    shortAr: 'شركات الشحن',
    shortEn: 'Shipping Partners',
    descAr: 'تحديد أجور التوصيل لكل محافظة سورية وتحديث مسار الشحنات.',
    descEn: 'Configure Syrian governorate delivery rates & update shipment statuses.',
    markerColor: '#1D4ED8',
    badgeBg: 'rgba(29, 78, 216, 0.12)',
  },
};

export const PUBLIC_PARTNER_ROLES: PublicPartnerRole[] = [
  'workshop_manager',
  'fabric_merchant',
  'designer',
  'artisan',
  'shipping_partner',
];

export const SPECIALTY_PRESETS = [
  { id: 'all', ar: 'جميع التخصصات والأقمشة', en: 'All Specialties & Fabrics' },
  { id: 'جوخ', ar: 'أقمشة الجوخ والمعاطف الشتوية', en: 'Winter Wool & Overcoats' },
  { id: 'جينز', ar: 'الدنيم والجينز (Denim)', en: 'Denim & Jeans Tailoring' },
  { id: 'مخمل', ar: 'المخمل والحرير والسهرة', en: 'Velvet, Silk & Eveningwear' },
  { id: 'باترون', ar: 'تصميم الأزياء والباترون', en: 'Fashion Design & Patternmaking' },
  { id: 'تطريز', ar: 'التطريز اليدوي والتشطيب', en: 'Couture Embroidery & Finishing' },
  { id: 'شحن', ar: 'الشحن والتوصيل اللوجستي', en: 'Logistics & Governorate Delivery' },
] as const;

export const WORKSHOP_SPECIALTY_OPTIONS = [
  { id: 'denim', ar: 'جينز (Denim)', en: 'Denim' },
  { id: 'fabrics', ar: 'أقمشة شتوية وجوخ', en: 'Winter Fabrics & Wool' },
  { id: 'knitwear', ar: 'تريكو', en: 'Knitwear' },
  { id: 'embroidery', ar: 'تطريز وتشطيب', en: 'Embroidery' },
] as const;

export const FABRIC_TYPE_OPTIONS = [
  { id: 'wool', ar: 'جوخ', en: 'Wool / Melton' },
  { id: 'velvet', ar: 'مخمل', en: 'Velvet' },
  { id: 'denim', ar: 'جينز', en: 'Denim' },
  { id: 'silk', ar: 'حرير', en: 'Silk' },
  { id: 'cashmere', ar: 'كشمير', en: 'Cashmere' },
  { id: 'crepe', ar: 'كريب', en: 'Heavy Crepe' },
  { id: 'knit', ar: 'تريكو', en: 'Knitwear' },
  { id: 'cotton', ar: 'قطن وكتان', en: 'Cotton & Linen' },
] as const;

export function isValidSyrianOrIntlPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (!/^\+?\d{8,15}$/.test(cleaned)) return false;
  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  // Accept Syrian local 09XXXXXXXX (10 digits), 963XXXXXXXXX (11-12 digits), or standard 8-15 digit international phone
  if (digits.startsWith('09') && digits.length !== 10) return false;
  return digits.length >= 8 && digits.length <= 15;
}

export interface CommunityUserProfile {
  uid: string;
  memberId?: string;
  email: string;
  fullName: string;
  facilityName?: string;
  birthDate?: string;
  phone: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  verified?: boolean;
  governorate: string;
  district?: string;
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
  capacityUnitsPerMonth?: number;
  availableStockUnits?: number;
  capacityNotes?: string;
  verifiedBy?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface TeamStaffMember {
  id: string;
  ownerUid: string;
  fullName: string;
  birthDate?: string;
  specialty: string;
  phone: string;
  createdAtMs?: number;
}

export interface PublicPartnerPin {
  id: string;
  uid: string;
  displayName: string;
  arabicDisplayName?: string;
  role: PublicPartnerRole;
  isVerified: boolean;
  governorate: string;
  district?: string;
  lat: number;
  lng: number;
  specialty: string;
  fabricFocus?: string;
  portfolioUrl?: string;
  capacityUnitsPerMonth?: number;
  availableStockUnits?: number;
  capacityNotes?: string;
}

export interface GovernorateShippingRate {
  id: string;
  governorateNameAr: string;
  governorateNameEn: string;
  feeUsd: number;
  estimatedDays?: string;
  carrierName?: string;
  updatedBy?: string;
}

export interface OrderFulfillmentRecord {
  id: string;
  orderNumber: string;
  customerEmail: string;
  status: ShipmentStatus;
  governorateId?: string;
  governorateName?: string;
  itemCount: number;
  shippingCost: number;
  finalTotal: number;
  createdAtMs: number;
}

export type CustomerOrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'exchanged';

export interface CustomerOrderLineItem {
  pieceId: string;
  code: string;
  name: string;
  arabicName: string;
  colorId: string;
  size: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomerOrderRecord {
  id: string;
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
  status: CustomerOrderStatus;
  inventoryDeducted: boolean;
  deductedMonthKey?: string;
  customerUid?: string;
  notes?: string;
  createdAtMs: number;
  updatedAtMs?: number;
}

export const CUSTOMER_ORDER_STATUS_META: Record<
  CustomerOrderStatus,
  { ar: string; en: string; tone: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'exchanged' }
> = {
  pending: { ar: 'قيد الانتظار', en: 'Pending', tone: 'pending' },
  processing: { ar: 'قيد التجهيز', en: 'Processing', tone: 'processing' },
  shipped: { ar: 'تم الشحن', en: 'Shipped', tone: 'shipped' },
  delivered: { ar: 'تم التسليم', en: 'Delivered', tone: 'delivered' },
  cancelled: { ar: 'ملغى', en: 'Cancelled', tone: 'cancelled' },
  returned: { ar: 'مرتجع', en: 'Returned', tone: 'returned' },
  exchanged: { ar: 'استبدال', en: 'Exchanged', tone: 'exchanged' },
};

export const SHIPMENT_STATUS_LABELS: Record<
  ShipmentStatus,
  { ar: string; en: string; stepIndex: number }
> = {
  submitted: { ar: 'بانتظار التأكيد', en: 'Submitted', stepIndex: 0 },
  confirmed: { ar: 'مؤكد', en: 'Confirmed', stepIndex: 1 },
  preparing: { ar: 'قيد التحضير', en: 'Preparing', stepIndex: 2 },
  in_transit: { ar: 'في الطريق', en: 'In Transit', stepIndex: 3 },
  delivered: { ar: 'تم التسليم', en: 'Delivered', stepIndex: 4 },
  fulfilled: { ar: 'مكتمل', en: 'Fulfilled', stepIndex: 4 },
  cancelled: { ar: 'ملغى', en: 'Cancelled', stepIndex: -1 },
};

export const SEED_PUBLIC_PARTNER_PINS: PublicPartnerPin[] = [
  {
    id: 'seed-latakia-atelier-hq',
    uid: 'seed-latakia-atelier-hq',
    displayName: 'Lavender Fields Main Atelier (Latakia)',
    arabicDisplayName: 'مشغل لافندر فيلدز الرئيسي — اللاذقية',
    role: 'workshop_manager',
    isVerified: true,
    governorate: 'latakia',
    district: 'الزراعة — مشروع السابع',
    lat: 35.5342,
    lng: 35.7888,
    specialty: 'تصميم وتفصيل المعاطف الشتوية والجوخ والبلوز',
    fabricFocus: 'جوخ شتوي · مخمل · كريب فاخر',
    capacityUnitsPerMonth: 280,
    availableStockUnits: 145,
    capacityNotes: 'خط إنتاج شتوي نشط بـ 5 اختصاصيين (جوخ، مخمل، بلوز).',
  },
  {
    id: 'seed-damascus-hamidiyah-silk',
    uid: 'seed-damascus-hamidiyah-silk',
    displayName: 'Al-Shihabi Heritage Textiles (Damascus)',
    arabicDisplayName: 'دار الشهابي لتجارة الأقمشة الفاخرة',
    role: 'fabric_merchant',
    isVerified: true,
    governorate: 'damascus',
    district: 'سوق الحميدية — الحريقة',
    lat: 33.5112,
    lng: 36.3036,
    specialty: 'توريد رولات الجوخ الإيطالي والمخمل والحرير الدمشقي',
    fabricFocus: 'جوخ · مخمل سهرة · حرير طبيعي',
    capacityUnitsPerMonth: 1200,
    availableStockUnits: 94,
    capacityNotes: 'توريد رولات 50م و 35م فوري لكافة الورشات في سوريا.',
  },
  {
    id: 'seed-aleppo-denim-mill',
    uid: 'seed-aleppo-denim-mill',
    displayName: 'Aleppo Indigo Denim Workshop',
    arabicDisplayName: 'معمل حلب للدنيم والجينز المودرن',
    role: 'workshop_manager',
    isVerified: true,
    governorate: 'aleppo',
    district: 'العزيزية — المنطقة الحرفية',
    lat: 36.2078,
    lng: 37.1455,
    specialty: 'غسيل وتفصيل بناطيل الجينز وتنانير الدنيم بـ 10 قصات',
    fabricFocus: 'جينز قطن سترتش · دنيم شتوي مبطن',
    capacityUnitsPerMonth: 450,
    availableStockUnits: 210,
    capacityNotes: 'مكابس غسيل إنزيمي وتشطيب عالي الجودة لخط الدنيم.',
  },
  {
    id: 'seed-latakia-designer-ruba',
    uid: 'seed-latakia-designer-ruba',
    displayName: 'Atelier Ruba Ashi Couture',
    arabicDisplayName: 'استوديو المصممة ربى عشي',
    role: 'designer',
    isVerified: true,
    governorate: 'latakia',
    district: 'الأمريكان — شارع الأندلس',
    lat: 35.5245,
    lng: 35.7768,
    specialty: 'تصميم الأزياء الكلاسيكية والمعاطف الشتوية المبتكرة وباترون السهرة',
    fabricFocus: 'جوخ مبطن · حرير ميرينو · تطريز يدوي',
    portfolioUrl: '#designers-atelier',
    capacityUnitsPerMonth: 45,
    capacityNotes: 'مصممة معتمدة لمجموعة شتاء 2026 في دار لافندر.',
  },
  {
    id: 'seed-damascus-designer-rawan',
    uid: 'seed-damascus-designer-rawan',
    displayName: 'Rawan Qaddour Atelier Studio',
    arabicDisplayName: 'أستوديو المصممة روان قدور',
    role: 'designer',
    isVerified: true,
    governorate: 'damascus',
    district: 'أبو رمانة',
    lat: 33.5186,
    lng: 36.2839,
    specialty: 'الأطقم الرسمية والفساتين العصرية والتفصيل الهندسي الدقيق',
    fabricFocus: 'كريب فرنسي · مخمل · صوف خالص',
    portfolioUrl: '#designers-atelier',
    capacityUnitsPerMonth: 40,
    capacityNotes: 'مصممة خطوط العمل والأطقم النسائية الفاخرة.',
  },
  {
    id: 'seed-homs-embroidery-artisan',
    uid: 'seed-homs-embroidery-artisan',
    displayName: 'Al-Nour Couture Embroidery Guild (Homs)',
    arabicDisplayName: 'ورشة النور للحرفية والتطريز اليدوي',
    role: 'artisan',
    isVerified: true,
    governorate: 'homs',
    district: 'الإنشاءات',
    lat: 34.7254,
    lng: 36.7012,
    specialty: 'تطريز السهرة اليدوي وتركيب البطانات والشك الفاخر',
    fabricFocus: 'تطريز · حرير · مخمل',
    portfolioUrl: '#designers-atelier',
    capacityUnitsPerMonth: 160,
    capacityNotes: 'تشطيب يدوي لفساتين السهرة وياقات المعاطف الشتوية.',
  },
  {
    id: 'seed-tartous-coastal-logistics',
    uid: 'seed-tartous-coastal-logistics',
    displayName: 'Lavender Express Syria Logistics',
    arabicDisplayName: 'شركة لافندر إكسبرس للشحن السريع',
    role: 'shipping_partner',
    isVerified: true,
    governorate: 'tartous',
    district: 'الطريق الدولي — الكورنيش',
    lat: 34.8921,
    lng: 35.8935,
    specialty: 'توصيل الطلبات المغلفة بين الساحل ودمشق وحلب وحمص وكافة المحافظات',
    fabricFocus: 'شحن مبرد ومغلف للطرود الفاخرة',
    capacityUnitsPerMonth: 1500,
    capacityNotes: 'تغطية شاملة لجميع المحافظات السورية الـ 14 بتتبع فوري.',
  },
  {
    id: 'seed-hama-wool-merchant',
    uid: 'seed-hama-wool-merchant',
    displayName: 'Orontes Fine Wool & Cashmere Supply',
    arabicDisplayName: 'مؤسسة العاصي لأقمشة الصوف والكشمير',
    role: 'fabric_merchant',
    isVerified: true,
    governorate: 'hama',
    district: 'العليليات — السوق التجاري',
    lat: 35.138,
    lng: 36.749,
    specialty: 'توريد أقمشة الكشمير والغاباردين والتويد وبناطيل القماش الشتوية',
    fabricFocus: 'جوخ · كشمير · تويد · كوردروي',
    capacityUnitsPerMonth: 900,
    availableStockUnits: 62,
    capacityNotes: 'تشكيلة كاملة من 10 أقمشة لبناطيل الشتاء النسائية.',
  },
];

export const DEFAULT_SHIPPING_RATES: GovernorateShippingRate[] = SYRIAN_GOVERNORATES.map(
  (gov) => ({
    id: gov.id,
    governorateNameAr: gov.nameAr,
    governorateNameEn: gov.nameEn,
    feeUsd: gov.defaultShippingFeeUsd,
    estimatedDays: gov.defaultDaysAr,
    carrierName: 'لافندر إكسبرس | Lavender Express',
  })
);

export const LF_COMMUNITY_USERS_KEY = 'lf_rbac_community_users_v1';
export const LF_COMMUNITY_DIR_KEY = 'lf_rbac_public_directory_v1';
export const LF_SHIPPING_RATES_KEY = 'lf_rbac_shipping_rates_v2';
export const LF_STAFF_LOCAL_KEY = 'lf_rbac_partner_staff_v1';
export const LF_SHIPMENTS_LOCAL_KEY = 'lf_rbac_shipments_v1';
export const LF_CUSTOMER_ORDERS_KEY = 'lf_customer_orders_v1';
export const LF_SELECTED_GOV_KEY = 'lf_bag_selected_governorate_v2';
export const LF_MOCK_PARTNER_REQUESTS_KEY = 'lf_mock_partner_requests_v1';
export const LF_PARTNER_MOCK_MODE_KEY = 'lf_partner_mock_mode_v1';

export function buildPinSvgHtml(color: string, isHighlighted = false): string {
  const size = isHighlighted ? 38 : 30;
  return `
    <div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 8px rgba(27,20,40,0.34));transition:transform 150ms ease;">
      <svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 3C11.373 3 6 8.373 6 15C6 23.625 18 33 18 33C18 33 30 23.625 30 15C30 8.373 24.627 3 18 3Z" fill="${color}" stroke="#FFFFFF" stroke-width="2.4"/>
        <circle cx="18" cy="14.5" r="4.8" fill="#FFFFFF"/>
      </svg>
    </div>
  `;
}

export function getGovernorateLabel(govId: string, lang: Language): string {
  const gov = GOVERNORATE_BY_ID[govId];
  if (!gov) return govId;
  return lang === 'ar' ? gov.nameAr : gov.nameEn;
}
