import kensingtonWoolCoatImg from '../assets/images/kensington_wool_coat_1795958848194.jpg';
import provenceTailoredBlazerImg from '../assets/images/provence_tailored_blazer_1795958847965.jpg';
import mayfairWideTrousersImg from '../assets/images/mayfair_wide_trousers_1795958848543.jpg';
import elanPleatedSkirtImg from '../assets/images/elan_pleated_skirt_1795958849670.jpg';
import lumiereSilkBlouseImg from '../assets/images/lumiere_silk_blouse_1795958849778.jpg';
import look03SkyblueBlazerImg from '../assets/images/look_03_skyblue_blazer_1795959638968.jpg';
import coatCroppedWool85Img from '../assets/images/coat_cropped_wool_85_1797581201807.jpg';
import topLeopardBlouseImg from '../assets/images/top_leopard_blouse_1797581175222.jpg';
import lavenderEditorialBoutiqueImg from '../assets/images/lavender_editorial_boutique_1796032099161.jpg';
import winterSportLoungeSetImg from '../assets/images/winter_sport_lounge_set_1796571988666.jpg';
import {
  CAPSULE_PIECES,
  CapsulePiece,
  CategoryFilter,
  COLOR_MAP,
  ColorId,
  DenimCutId,
  DenimSubcategory,
  FabricSpecs,
  FabricType,
  HOUSE_COLORS,
} from './capsule';
import {
  ALL_CANONICAL_CATALOG_PIECES,
  isImageValidForPiece,
  reconcileCanonicalPiece,
} from './catalogSanitizer';
import { DENIM_CATALOG_PIECES } from './denimCatalog';
import { isNonProductInventoryRow } from './erpSystem';
import { FABRIC_TROUSERS_CATALOG } from './fabricsCatalog';
import { standardizeLegacyOrCustomSku } from './skuArchitecture';
import { TOPS_BLOUSES_CATALOG } from './topsCatalog';
import { COATS_JACKETS_CATALOG } from './coatsCatalog';

const ALL_FALLBACK_PIECES: CapsulePiece[] = ALL_CANONICAL_CATALOG_PIECES;

export const ACTIVE_SHEET_URL_STORAGE_KEY = 'lf_active_sheet_url_v1';

// Disconnected hardcoded Google Sheets auto-sync: empty unless explicitly configured via env var or manual admin action
export const GOOGLE_SHEETS_URL =
  import.meta.env.VITE_GOOGLE_SHEETS_CSV_URL?.trim() || '';

// Connected November 2026 8-Model Warehouse & Pricing Calculator spreadsheet
const NOVEMBER_SHEET_ID = '1cz6Tic4xbFcUErMZPcqcGOQCRl-tGXtmQJ9Y7Te7oFk';
const NOVEMBER_WAREHOUSE_GID = '1005664687'; // المخزن وحاسبة التسعير

// Previously connected 7-Model Winter Fabric ERP spreadsheet (still supported)
const WINTER_ERP_SHEET_ID = '178XYzeCCWGcVCf4YDYz-QNLZrBZq-uzZ_eYvGv3Q_7o';
const WINTER_ERP_COSTS_GID = '1683183041'; // تكاليف وأرباح القماش
const WINTER_ERP_INVENTORY_GID = '202993969'; // جرد المخزون والمبيعات الفعلية للقطع السبع

// Previously connected Denim Workshop spreadsheet (still supported if selected/pasted)
const CONNECTED_SHEET_ID = '1__QKk3ysVU6YAFuqMKkwvwaw5M9P26rrCxqbFe2D6tY';
const INVENTORY_TAB_GID = '983885077'; // جرد المخزون والمقاسات
const PRICING_TAB_GID = '28866531'; // كانون الثاني (Retail pricing & fabric specs)

const FALLBACK_COLORS: ColorId[] = [
  'medium-blue',
  'icy-sky-blue',
  'midnight-navy',
  'obsidian-black',
  'dove-gray',
];

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const ARABIC_COLOR_ALIASES: Record<string, ColorId> = {
  'أزرق متوسط': 'medium-blue',
  'ازرق متوسط': 'medium-blue',
  'أزرق ثلجي': 'icy-sky-blue',
  'ازرق ثلجي': 'icy-sky-blue',
  'ثلجي': 'icy-sky-blue',
  'سماوي': 'icy-sky-blue',
  'كحلي': 'midnight-navy',
  'أزرق كحلي': 'midnight-navy',
  'أزرق غامق': 'deep-indigo',
  'ازرق غامق': 'deep-indigo',
  'أسود': 'obsidian-black',
  'اسود': 'obsidian-black',
  'رمادي فحمي': 'charcoal-gray',
  'فحمي': 'charcoal-gray',
  'رمادي': 'dove-gray',
  'لافندر': 'pastel-lavender',
  'عنابي': 'pomegranate-burgundy',
  'كريمي': 'warm-cream',
  'بيج': 'warm-beige',
  'زيتوني': 'olive',
  'بني': 'chocolate-brown',
  'فضي': 'pearl-silver',
};

function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (ch) => {
    const idx = ARABIC_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function normalizeHeader(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function extractSheetInfo(rawUrl: string): {
  sheetId?: string;
  gid?: string;
} {
  try {
    const parsed = new URL(rawUrl.trim());
    const idMatch = parsed.pathname.match(/\/spreadsheets\/d\/([^/]+)/);
    const hashGidMatch = parsed.hash.match(/gid=(\d+)/);
    const gid = parsed.searchParams.get('gid') ?? hashGidMatch?.[1];
    return {
      sheetId: idMatch?.[1],
      gid: gid ?? undefined,
    };
  } catch {
    return {};
  }
}

export function extractSpreadsheetId(rawUrlOrId: string): string | null {
  const trimmed = rawUrlOrId.trim();
  if (!trimmed) return null;

  // Accept raw Google Spreadsheet ID directly
  if (/^[a-zA-Z0-9_-]{25,80}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'docs.google.com') return null;
    if (parsed.pathname.includes('/spreadsheets/d/e/')) {
      return null;
    }
    const idMatch = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,})/);
    return idMatch?.[1] ?? null;
  } catch {
    return null;
  }
}

export function isValidGoogleSheetsInput(rawUrlOrId: string): boolean {
  const trimmed = rawUrlOrId.trim();
  if (!trimmed) return false;
  if (extractSpreadsheetId(trimmed) !== null) return true;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.hostname.toLowerCase() === 'docs.google.com' &&
      parsed.pathname.includes('/spreadsheets/d/e/')
    );
  } catch {
    return false;
  }
}

/**
 * Converts a Google Sheets sharing, view, published, or export URL into a public CSV URL.
 * Returns null if the input is empty, a placeholder, or not a valid Google Sheets URL.
 */
export function toGoogleSheetsCsvUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.includes('[') ||
    trimmed.includes('ضع رابط') ||
    trimmed === 'YOUR_GOOGLE_SHEETS_URL'
  ) {
    return null;
  }

  // Raw ID support
  if (/^[a-zA-Z0-9_-]{25,80}$/.test(trimmed)) {
    return `https://docs.google.com/spreadsheets/d/${trimmed}/export?format=csv`;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  if (host === 'docs.google.com' && path.includes('/spreadsheets/')) {
    // Published to web format: /spreadsheets/d/e/2PACX-.../pubhtml or /pub
    const pubMatch = path.match(/\/spreadsheets\/d\/e\/([^/]+)/);
    if (pubMatch) {
      const pubUrl = new URL(
        `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub`
      );
      const gid = parsed.searchParams.get('gid');
      if (gid) pubUrl.searchParams.set('gid', gid);
      pubUrl.searchParams.set('single', 'true');
      pubUrl.searchParams.set('output', 'csv');
      return pubUrl.toString();
    }

    // Standard sheet URL: /spreadsheets/d/{SHEET_ID}/edit#gid=0
    const idMatch = path.match(/\/spreadsheets\/d\/([^/]+)/);
    if (idMatch) {
      const sheetId = idMatch[1];
      if (path.endsWith('/gviz/tq')) {
        parsed.searchParams.set('tqx', 'out:csv');
        return parsed.toString();
      }

      const exportUrl = new URL(
        `https://docs.google.com/spreadsheets/d/${sheetId}/export`
      );
      exportUrl.searchParams.set('format', 'csv');

      const hashGidMatch = parsed.hash.match(/gid=(\d+)/);
      const gid = parsed.searchParams.get('gid') ?? hashGidMatch?.[1];
      if (gid) {
        exportUrl.searchParams.set('gid', gid);
      }
      return exportUrl.toString();
    }
  }

  if (
    path.toLowerCase().endsWith('.csv') ||
    parsed.searchParams.get('output') === 'csv' ||
    parsed.searchParams.get('format') === 'csv'
  ) {
    return parsed.toString();
  }

  return null;
}

/**
 * RFC 4180 compliant CSV parser supporting quoted commas, newlines inside quotes, and escaped double quotes.
 */
export function parseCsvRows(csvText: string): string[][] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && cleanText[i + 1] === '\n') {
        i += 1;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

const KNOWN_HEADER_TOKENS = new Set([
  'id',
  'code',
  'sku',
  'name',
  'name_en',
  'name_ar',
  'arabic_name',
  'title',
  'price',
  'description',
  'description_en',
  'description_ar',
  'tagline',
  'image',
  'image_url',
  'category',
  'fabric',
  'colors',
  'كود',
  'كود_المنتج',
  'كود_الموديل',
  'الكود',
  'رمز_المنتج',
  'اسم_الموديل',
  'اسم_المنتج',
  'م',
  'الموديل',
  'نوع_القماش',
  'الكمية_(قطعة/طقم)',
  'استهلاك_القطعة_(م)',
  'سعر_المفرق_المقترح_(ل.جديدة)',
  'سعر_الجملة_المقترح_(ل.جديدة)',
  'الكمية_المنتجة',
  'الرصيد_المتبقي_بالمستودع',
  'الاسم',
  'الاسم_بالعربية',
  'الاسم_بالانجليزية',
  'السعر',
  'سعر',
  'سعر_البيع',
  'سعر_المفرق',
  'سعر_البيع_($)',
  'السعر_($)',
  'retail_price',
  'selling_price',
  'price_usd',
  'سعر_المفرق_المقترح_($)',
  'التكلفة_التقديرية_للقطعة_($)',
  'ملاحظات_الألوان_/_الغسيل',
  'الرصيد_المتبقي_الحالي',
  'وصف_المنتج',
  'وصف_المنتج_/_الخدمة',
  'عدد_القطع',
  'سعر_مبيع_المفرق_(+30%)',
  'سعر_مبيع_الجملة_(+15%)',
  'التكلفة_الشاملة_للقطعة',
]);

function findHeaderRowIndex(rows: string[][]): number {
  const maxScan = Math.min(rows.length, 15);
  let bestIdx = 0;
  let bestScore = -1;

  for (let i = 0; i < maxScan; i += 1) {
    const normalized = rows[i].map(normalizeHeader);
    let score = 0;
    for (const cell of normalized) {
      if (KNOWN_HEADER_TOKENS.has(cell)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return bestScore >= 2 ? bestIdx : 0;
}

function getField(
  record: Record<string, string>,
  aliases: string[]
): string | undefined {
  for (const key of aliases) {
    const val = record[key];
    if (val !== undefined && val.trim() !== '') {
      return val.trim();
    }
  }
  return undefined;
}

function parsePrice(raw: string | undefined): number | null {
  if (!raw) return null;
  const normalized = normalizeDigits(raw).replace(/,/g, '');
  if (normalized.trim().startsWith('-')) return null;
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function splitCombinedBilingualName(raw: string): {
  ar?: string;
  en?: string;
} {
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (!match) return {};
  const left = match[1].trim();
  const inside = match[2].trim();
  const hasArabicLeft = /[\u0600-\u06FF]/.test(left);
  const hasLatinInside = /[A-Za-z]/.test(inside);
  if (hasArabicLeft && hasLatinInside) {
    return { ar: left, en: inside };
  }
  return {};
}

function sanitizeImageUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }

    if (parsed.hostname === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId = fileMatch?.[1] ?? idParam;
      if (fileId) {
        return `https://drive.google.com/uc?export=view&id=${fileId}`;
      }
    }

    return parsed.toString();
  } catch {
    return undefined;
  }
}

function resolveCategory(
  raw: string | undefined,
  modelHint: string,
  fallback?: Exclude<CategoryFilter, 'All'>
): Exclude<CategoryFilter, 'All'> {
  if (!raw && fallback) {
    return fallback;
  }
  const combined = `${raw ?? ''} ${modelHint}`.toLowerCase();

  if (
    combined.includes('capsule') ||
    combined.includes('كبسول') ||
    combined.includes('knit') ||
    combined.includes('كنز') ||
    combined.includes('تريكو')
  ) {
    return 'Capsule Editions';
  }
  if (
    combined.includes('pajama') ||
    combined.includes('lounge') ||
    combined.includes('بيجاما') ||
    combined.includes('ميلتون') ||
    combined.includes('فليس') ||
    combined.includes('منزلي')
  ) {
    return 'Pajamas & Loungewear';
  }
  if (
    combined.includes('dress') ||
    combined.includes('فستان') ||
    combined.includes('فساتين')
  ) {
    return 'Dresses';
  }
  if (
    combined.includes("women's set") ||
    combined.includes('suit set') ||
    combined.includes('طقم') ||
    combined.includes('أطقم') ||
    combined.includes('اطقم')
  ) {
    return "Women's Sets";
  }
  if (
    combined.includes('skirt') ||
    combined.includes('تنور') ||
    combined.includes('تنانير')
  ) {
    return 'Skirts';
  }
  if (
    combined.includes('shirt') ||
    combined.includes('blouse') ||
    combined.includes('silk') ||
    combined.includes('قميص') ||
    combined.includes('قمصان') ||
    combined.includes('بلوز') ||
    combined.includes('حرير')
  ) {
    return 'Shirts & Blouses';
  }
  if (
    combined.includes('denim') ||
    combined.includes('jean') ||
    combined.includes('جينز') ||
    combined.includes('دنيم') ||
    combined.includes('straight') ||
    combined.includes('slim') ||
    combined.includes('mom') ||
    combined.includes('skinny') ||
    combined.includes('baggy') ||
    combined.includes('boyfriend') ||
    combined.includes('cargo') ||
    combined.includes('flare')
  ) {
    return 'Denim';
  }
  if (
    combined.includes('coat') ||
    combined.includes('jacket') ||
    combined.includes('blazer') ||
    combined.includes('outerwear') ||
    combined.includes('معطف') ||
    combined.includes('معاطف') ||
    combined.includes('جاكيت') ||
    combined.includes('كبوت') ||
    combined.includes('بليزر')
  ) {
    return 'Coats & Jackets';
  }
  if (
    combined.includes('trouser') ||
    combined.includes('pant') ||
    combined.includes('بنطلون') ||
    combined.includes('بنطال') ||
    combined.includes('بناطيل')
  ) {
    return 'Fabric Trousers';
  }
  return fallback ?? 'Capsule Editions';
}

function resolveFabricType(
  raw: string | undefined,
  fallback?: Exclude<FabricType, 'all'>
): Exclude<FabricType, 'all'> {
  if (!raw) return fallback ?? 'virgin-wool';
  const v = raw.toLowerCase();
  if (
    v.includes('silk') ||
    v.includes('حرير') ||
    v.includes('ساتان') ||
    v.includes('جلد النمر')
  ) {
    return 'silk';
  }
  if (
    v.includes('virgin') ||
    v.includes('wool') ||
    v.includes('denim') ||
    v.includes('cotton') ||
    v.includes('جوخ') ||
    v.includes('صوف') ||
    v.includes('جينز') ||
    v.includes('دنيم')
  ) {
    return 'virgin-wool';
  }
  if (
    v.includes('merino') ||
    v.includes('ميرينو') ||
    v.includes('مخمل') ||
    v.includes('شاموا') ||
    v.includes('سكوبا') ||
    v.includes('قماش شتوي')
  ) {
    return 'merino';
  }
  return fallback ?? 'virgin-wool';
}

function matchColorId(token: string): ColorId | null {
  const cleaned = token.trim();
  const normalized = cleaned.toLowerCase();
  if (!normalized) return null;

  if (normalized in COLOR_MAP) {
    return normalized as ColorId;
  }

  for (const [alias, colorId] of Object.entries(ARABIC_COLOR_ALIASES)) {
    if (cleaned === alias || cleaned.includes(alias)) {
      return colorId;
    }
  }

  const found = HOUSE_COLORS.find(
    (c) =>
      c.id === normalized ||
      c.name.toLowerCase() === normalized ||
      c.arabicName === cleaned
  );
  return found ? found.id : null;
}

function resolveColors(
  rawColors: string | undefined,
  rawDefaultColor: string | undefined,
  fallbackPiece?: CapsulePiece
): { defaultColor: ColorId; availableColors: ColorId[] } {
  const parsedList = rawColors
    ? rawColors
        .split(/[,|،/]+/)
        .map(matchColorId)
        .filter((c): c is ColorId => c !== null)
    : [];

  const availableColors =
    parsedList.length > 0
      ? Array.from(new Set(parsedList))
      : (fallbackPiece?.availableColors ?? FALLBACK_COLORS);

  const matchedDefault = rawDefaultColor
    ? matchColorId(rawDefaultColor)
    : null;

  const defaultColor =
    matchedDefault ??
    (fallbackPiece && availableColors.includes(fallbackPiece.defaultColor)
      ? fallbackPiece.defaultColor
      : availableColors[0]);

  if (!availableColors.includes(defaultColor)) {
    availableColors.unshift(defaultColor);
  }

  return { defaultColor, availableColors };
}

function defaultSpecsForFabric(
  fabricType: Exclude<FabricType, 'all'>,
  isWorkshopRow: boolean
): { specs: FabricSpecs; arabicSpecs: FabricSpecs } {
  if (isWorkshopRow) {
    return {
      specs: {
        composition: 'Premium Washed Atelier Denim',
        weight: 'Structured all-season weave',
        origin: 'Lavender Fields Atelier Production',
        construction: 'Tailored silhouette · Series sizes 28–36 (XS–XL)',
        care: 'Cold gentle wash inside out · Line dry in shade',
      },
      arabicSpecs: {
        composition: 'قماش أتيليه عالي الجودة مع غسيل متقن',
        weight: 'نسيج متماسك مناسب لجميع الفصول',
        origin: 'إنتاج مشغل لافندر فيلدز',
        construction: 'تفصيل متقن · يتوفر بالسيريه 28–36 (XS–XL)',
        care: 'غسل بارد مقلوب بلطف · تجفيف في الظل',
      },
    };
  }

  if (fabricType === 'silk') {
    return {
      specs: {
        composition: '100% 6A Grade Mulberry Silk',
        weight: '19 momme · Fluid drape',
        origin: 'Woven in Como, Italy',
        construction: 'Single-needle French seams',
        care: 'Cold hand wash or gentle dry clean',
      },
      arabicSpecs: {
        composition: '100% حرير التوت الطبيعي درجة 6A',
        weight: '19 موم · انسيابية ناعمة',
        origin: 'منسوج في كومو، إيطاليا',
        construction: 'درزات فرنسية متقنة بإبرة واحدة',
        care: 'غسل يدوي بارد أو تنظيف جاف لطيف',
      },
    };
  }

  if (fabricType === 'merino') {
    return {
      specs: {
        composition: '100% Australian Merino Wool',
        weight: 'Fine-gauge brushed finish',
        origin: 'Milled in Italy',
        construction: 'Hand-finished tailoring & seams',
        care: 'Specialist dry clean or cool wool wash',
      },
      arabicSpecs: {
        composition: '100% صوف ميرينو أسترالي فاخر',
        weight: 'حياكة ناعمة فائقة الجودة',
        origin: 'منسوج في إيطاليا',
        construction: 'تفصيل متقن وتشطيب يدوي للدرزات',
        care: 'تنظيف جاف متخصص أو غسيل بارد للصوف',
      },
    };
  }

  return {
    specs: {
      composition: '100% Italian Virgin Wool',
      weight: '290 gsm · All-season tailoring weave',
      origin: 'Woven in Italy',
      construction: 'Structured atelier tailoring',
      care: 'Dry clean · Gentle steam between wears',
    },
    arabicSpecs: {
      composition: '100% صوف بكر إيطالي',
      weight: '290 جم/م² · نسيج مناسب لجميع الفصول',
      origin: 'منسوج في إيطاليا',
      construction: 'تفصيل أتيليه متقن',
      care: 'تنظيف جاف · كي بالبخار اللطيف',
    },
  };
}

function slugifyId(text: string, idx: number): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `sheet-piece-${idx + 1}`;
}

export interface SheetPricingMeta {
  retailPrice?: number;
  fabricMeters?: string;
  stockQty?: string;
  fabricName?: string;
}

interface WinterModelPreset {
  id: string;
  code: string;
  matchKeywords: string[];
  enName: string;
  enTagline: string;
  arTagline: string;
  category: Exclude<CategoryFilter, 'All'>;
  coatSubcategory?: CapsulePiece['coatSubcategory'];
  topSubcategory?: CapsulePiece['topSubcategory'];
  fabricTrouserType?: CapsulePiece['fabricTrouserType'];
  fabricType: Exclude<FabricType, 'all'>;
  image: string;
  defaultColor: ColorId;
  availableColors: ColorId[];
}

const WINTER_ERP_MODEL_PRESETS: WinterModelPreset[] = [
  {
    id: 'lf-short-jacket-85',
    code: 'LF-WL-CRP-GR-01-M',
    matchKeywords: ['جاكيت قصير', 'جاكيت جوخ قصير'],
    enName: 'Cropped Wool Jacket (85 cm)',
    enTagline:
      'Tailored 85 cm cropped silhouette in first-grade winter broadcloth wool with full interior lining.',
    arTagline:
      'جاكيت جوخ قصير بطول 85 سم من الجوخ الشتوي الفاخر مع بطانة داخلية متكاملة وتشطيب راقٍ.',
    category: 'Coats & Jackets',
    coatSubcategory: 'tailored-blazers',
    fabricType: 'virgin-wool',
    image: coatCroppedWool85Img,
    defaultColor: 'dove-gray',
    availableColors: [
      'dove-gray',
      'pastel-lavender',
      'midnight-navy',
      'warm-cream',
      'chocolate-brown',
      'obsidian-black',
    ],
  },
  {
    id: 'lf-long-coat-125',
    code: 'LF-WL-OVC-NY-02-M',
    matchKeywords: ['كبوت طويل', 'كبوت جوخ طويل'],
    enName: 'Full-Length Wool Overcoat (125 cm)',
    enTagline:
      'Architectural 125 cm winter overcoat crafted from Grade-A wool broadcloth with satin lining.',
    arTagline:
      'كبوت جوخ طويل بطول 125 سم بتفصيل معماري من الجوخ الشتوي الفاخر مع بطانة كاملة فاخرة.',
    category: 'Coats & Jackets',
    coatSubcategory: 'wool-overcoats',
    fabricType: 'virgin-wool',
    image: kensingtonWoolCoatImg,
    defaultColor: 'midnight-navy',
    availableColors: [
      'midnight-navy',
      'pastel-lavender',
      'pomegranate-burgundy',
      'warm-beige',
      'chocolate-brown',
      'obsidian-black',
    ],
  },
  {
    id: 'lf-navy-velvet-set',
    code: 'LF-SET-VEL-NY-01-M',
    matchKeywords: ['طقم قطعتين', 'طقم مخمل'],
    enName: 'Midnight Velvet Suit Set',
    enTagline:
      'Coordinated tailored jacket and trousers ensemble in deep midnight-navy velvet with lined blazer.',
    arTagline:
      'طقم مخمل كحلي فاخر (جاكيت مبطن وبنطال متناسق) بقصة أنيقة لإطلالة متكاملة.',
    category: "Women's Sets",
    fabricType: 'merino',
    image: look03SkyblueBlazerImg,
    defaultColor: 'midnight-navy',
    availableColors: [
      'midnight-navy',
      'pomegranate-burgundy',
      'pastel-lavender',
      'obsidian-black',
      'olive',
    ],
  },
  {
    id: 'lf-pleated-wide-skirt',
    code: 'LF-SKT-PLT-LV-02-M',
    matchKeywords: ['تنورة مكسرة'],
    enName: 'Wide Pleated Winter Skirt',
    enTagline:
      'Fluid sunburst-pleated winter maxi-midi skirt cut generously for graceful drape and movement.',
    arTagline:
      'تنورة شتوية مكسرة واسعة بقصة انسيابية غنية تمنحكِ حركة رشيقة وأناقة خالدة طوال اليوم.',
    category: 'Skirts',
    fabricType: 'merino',
    image: elanPleatedSkirtImg,
    defaultColor: 'pastel-lavender',
    availableColors: [
      'pastel-lavender',
      'pearl-silver',
      'midnight-navy',
      'warm-cream',
      'pomegranate-burgundy',
      'obsidian-black',
    ],
  },
  {
    id: 'lf-leopard-blouse',
    code: 'LF-TP-SAT-BG-01-M',
    matchKeywords: ['بلوزة نسائية', 'جلد النمر'],
    enName: 'Leopard Silk-Touch Blouse',
    enTagline:
      'Statement women’s blouse in supple patterned satin-touch fabric for effortless day-to-evening layering.',
    arTagline:
      'بلوزة نسائية أنيقة بقماش جلد النمر الناعم وتفصيل متقن يجمع بين الجرأة الهادئة والفخامة.',
    category: 'Shirts & Blouses',
    topSubcategory: 'satin-silk-blouses',
    fabricType: 'silk',
    image: topLeopardBlouseImg,
    defaultColor: 'warm-beige',
    availableColors: [
      'warm-beige',
      'chocolate-brown',
      'warm-cream',
      'obsidian-black',
      'pastel-lavender',
    ],
  },
  {
    id: 'lf-wide-trousers',
    code: 'LF-FB-WD-BR-03-M',
    matchKeywords: ['بنطلون واسع'],
    enName: 'Wide-Leg Winter Trousers',
    enTagline:
      'High-waisted wide-leg trouser tailored in structured winter weave and heavy atelier fabric.',
    arTagline:
      'بنطلون واسع الساق بخصر أنيق من القماش الشتوي المتماسك لإطلالة عصرية مريحة.',
    category: 'Fabric Trousers',
    fabricTrouserType: 'heavy-gabardine',
    fabricType: 'virgin-wool',
    image: mayfairWideTrousersImg,
    defaultColor: 'chocolate-brown',
    availableColors: [
      'chocolate-brown',
      'midnight-navy',
      'charcoal-gray',
      'obsidian-black',
      'warm-beige',
    ],
  },
  {
    id: 'lf-winter-suede-dress',
    code: 'LF-DRS-SWD-LV-01-M',
    matchKeywords: ['فستان شتوي'],
    enName: 'Scuba Suede Winter Dress',
    enTagline:
      'Sculpted winter dress fashioned in velvety scuba-suede fabric with a warm, structured fall.',
    arTagline:
      'فستان شتوي أنيق من قماش الشاموا (سكوبا سويد) المخملي الدافئ بقصة أنثوية راقية.',
    category: 'Dresses',
    fabricType: 'merino',
    image: lavenderEditorialBoutiqueImg,
    defaultColor: 'pastel-lavender',
    availableColors: [
      'pastel-lavender',
      'pomegranate-burgundy',
      'olive',
      'chocolate-brown',
      'warm-cream',
      'obsidian-black',
    ],
  },
  {
    id: 'lf-winter-sport-pajama',
    code: 'LF-PJ-SPR-CR-01-M',
    matchKeywords: ['بيجاما شتوية', 'ميلتون/فليس'],
    enName: 'Winter Sport Lounge Set (Milton Fleece)',
    enTagline:
      'Plush winter sport loungewear set crafted in soft brushed cotton milton fleece for refined comfort.',
    arTagline:
      'بيجاما شتوية سبور فاخرة من قماش الميلتون والفليس الدافئ بتصميم مريح وأنيق.',
    category: 'Pajamas & Loungewear',
    fabricType: 'merino',
    image: winterSportLoungeSetImg,
    defaultColor: 'warm-cream',
    availableColors: [
      'warm-cream',
      'warm-beige',
      'dove-gray',
      'midnight-navy',
      'obsidian-black',
    ],
  },
];

function extractExchangeRate(rows: string[][]): number | null {
  const maxScan = Math.min(rows.length, 6);
  for (let r = 0; r < maxScan; r += 1) {
    const row = rows[r];
    for (let c = 0; c < row.length; c += 1) {
      const cell = row[c] ?? '';
      if (
        cell.includes('سعر الصرف') ||
        cell.includes('سعر صرف الدولار') ||
        cell.toLowerCase().includes('exchange')
      ) {
        for (let k = c + 1; k < Math.min(row.length, c + 4); k += 1) {
          const parsed = parsePrice(row[k]);
          if (parsed && parsed > 1) {
            return parsed;
          }
        }
      }
    }
  }
  return null;
}

export function extractPricingMetaByCode(
  rows: string[][]
): Record<string, SheetPricingMeta> {
  if (rows.length < 2) return {};
  const headerIdx = findHeaderRowIndex(rows);
  const headers = rows[headerIdx].map(normalizeHeader);
  const pricingMap: Record<string, SheetPricingMeta> = {};

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) record[h] = (cells[idx] ?? '').trim();
    });

    const code = getField(record, ['كود_الموديل', 'code', 'sku', 'الكود', 'م']);
    const modelName = getField(record, ['الموديل', 'اسم_الموديل']);

    if (
      isNonProductInventoryRow(code ?? modelName, modelName) ||
      (modelName && modelName.startsWith('المعادل'))
    ) {
      continue;
    }

    const retailPrice = parsePrice(
      getField(record, [
        'سعر_المفرق_المقترح_($)',
        'سعر_المفرق_($)',
        'retail_price',
        'price',
      ])
    );
    const fabricMeters = getField(record, [
      'استهلاك_القماش_(متر)',
      'استهلاك_القطعة_(م)',
      'fabric_consumption',
    ]);
    const stockQty = getField(record, [
      'الرصيد_المتبقي_بالمستودع',
      'الرصيد_المتبقي_الحالي',
      'الكمية_(قطعة/طقم)',
      'stock',
    ]);

    const key = modelName
      ? modelName.trim()
      : code
        ? code.toUpperCase()
        : undefined;
    if (!key) continue;

    pricingMap[key] = {
      retailPrice: retailPrice ?? undefined,
      fabricMeters,
      stockQty,
    };
  }

  return pricingMap;
}

export function mapTableRowsToCapsulePieces(
  rows: string[][],
  pricingOverrides?: Record<string, SheetPricingMeta>
): CapsulePiece[] {
  if (rows.length < 2) return [];

  const firstLine = rows[0].join(',').trim().toLowerCase();
  if (firstLine.startsWith('<!doctype') || firstLine.startsWith('<html')) {
    return [];
  }

  const exchangeRate = extractExchangeRate(rows);
  const headerIdx = findHeaderRowIndex(rows);
  const headers = rows[headerIdx].map(normalizeHeader);
  const pieces: CapsulePiece[] = [];

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) {
        record[h] = (cells[idx] ?? '').trim();
      }
    });

    const activeFlag = getField(record, [
      'active',
      'enabled',
      'visible',
      'in_stock',
      'نشط',
      'متاح',
    ]);
    if (
      activeFlag &&
      ['false', '0', 'no', 'off', 'لا', 'مخفي'].includes(
        activeFlag.toLowerCase()
      )
    ) {
      continue;
    }

    const rawId = getField(record, ['id', 'slug', 'product_id', 'معرف']);
    const rawIndexCol = getField(record, ['م']);
    const rawCode =
      getField(record, [
        'code',
        'sku',
        'كود_الموديل',
        'كود_المنتج',
        'رمز_المنتج',
        'كود',
        'الكود',
        'الرمز',
      ]) ??
      (rawIndexCol && /^\d+$/.test(normalizeDigits(rawIndexCol))
        ? `LF-${normalizeDigits(rawIndexCol).padStart(2, '0')}`
        : undefined);

    if (
      (rawCode &&
        ['الإجمالي', 'المجموع', 'total', '—', '-'].includes(
          rawCode.toLowerCase()
        )) ||
      rawIndexCol === '—'
    ) {
      continue;
    }

    const rawModelTitle = getField(record, [
      'اسم_الموديل',
      'الموديل',
      'اسم_المنتج',
      'وصف_المنتج',
      'وصف_المنتج_/_الخدمة',
    ]);
    if (
      rawModelTitle &&
      (rawModelTitle.startsWith('إجمالي') ||
        rawModelTitle.startsWith('مجموع') ||
        rawModelTitle.startsWith('الإجمالي') ||
        rawModelTitle.startsWith('المجموع') ||
        rawModelTitle.startsWith('المعادل') ||
        rawModelTitle.startsWith('تفصيل هيكل') ||
        rawModelTitle === 'البند الثابت')
    ) {
      if (pieces.length > 0) {
        break;
      }
      continue;
    }

    const splitModel = rawModelTitle
      ? splitCombinedBilingualName(rawModelTitle)
      : {};

    const winterPreset = rawModelTitle
      ? WINTER_ERP_MODEL_PRESETS.find((preset) =>
          preset.matchKeywords.some((kw) => rawModelTitle.includes(kw))
        )
      : undefined;

    const rawNameEn =
      getField(record, [
        'name',
        'name_en',
        'title',
        'title_en',
        'product_name',
        'product_name_en',
        'الاسم_بالانجليزية',
        'الاسم_بالإنجليزية',
      ]) ??
      splitModel.en ??
      winterPreset?.enName;

    const rawNameAr =
      getField(record, [
        'arabic_name',
        'arabicname',
        'name_ar',
        'title_ar',
        'product_name_ar',
        'الاسم',
        'الاسم_بالعربية',
        'اسم_المنتج',
      ]) ??
      splitModel.ar ??
      rawModelTitle;

    if (
      rawNameAr &&
      (rawNameAr.startsWith('إجمالي') ||
        rawNameAr.startsWith('مجموع') ||
        rawNameAr.startsWith('الإجمالي') ||
        rawNameAr.startsWith('المجموع') ||
        rawNameAr.startsWith('المعادل'))
    ) {
      if (pieces.length > 0) {
        break;
      }
      continue;
    }

    if (
      isNonProductInventoryRow(
        rawCode ?? rawNameAr ?? rawNameEn ?? rawModelTitle,
        `${rawModelTitle ?? ''} ${rawNameAr ?? ''} ${rawNameEn ?? ''}`
      )
    ) {
      continue;
    }

    const tentativeCategory = resolveCategory(
      getField(record, ['category', 'الفئة', 'التصنيف']),
      `${rawNameEn ?? ''} ${rawNameAr ?? ''} ${rawModelTitle ?? ''}`,
      winterPreset?.category
    );

    const fallbackPiece = ALL_FALLBACK_PIECES.find((p) => {
      if (rawId && p.id.toLowerCase() === rawId.toLowerCase()) {
        return p.category === tentativeCategory || !getField(record, ['category', 'الفئة', 'التصنيف']);
      }
      if (rawNameEn && p.name.toLowerCase() === rawNameEn.toLowerCase()) return true;
      if (rawNameAr && p.arabicName === rawNameAr) return true;
      // Only match by SKU code when categories match, preventing a Denim row #1 (LF-01) from matching Kensington/Outerwear
      if (rawCode && p.code.toLowerCase() === rawCode.toLowerCase()) {
        return p.category === tentativeCategory;
      }
      return false;
    });

    const name = rawNameEn ?? fallbackPiece?.name ?? rawNameAr;
    const arabicName = rawNameAr ?? fallbackPiece?.arabicName ?? rawNameEn;
    if (!name || !arabicName) continue;
    if (isNonProductInventoryRow(rawCode, `${name} ${arabicName}`)) continue;

    const pricingMeta =
      (rawModelTitle ? pricingOverrides?.[rawModelTitle.trim()] : undefined) ??
      (rawCode ? pricingOverrides?.[rawCode.toUpperCase()] : undefined);

    const parsedUsdPrice = parsePrice(
      getField(record, [
        'price',
        'price_usd',
        'usd',
        'retail_price',
        'selling_price',
        'سعر_المفرق_المقترح_($)',
        'سعر_بيع_القطعة_($)',
        'سعر_البيع_($)',
        'السعر_($)',
        'سعر_البيع',
        'سعر_المفرق',
        'السعر',
        'سعر',
        'التكلفة_التقديرية_للقطعة_($)',
      ])
    );

    const parsedSypRetail = parsePrice(
      getField(record, [
        'سعر_مبيع_المفرق_(+30%)',
        'سعر_المفرق_المقترح_(ل.جديدة)',
        'سعر_مبيع_الجملة_(+15%)',
        'سعر_الجملة_المقترح_(ل.جديدة)',
      ])
    );

    const convertedUsdFromSyp =
      parsedSypRetail && exchangeRate && exchangeRate > 1
        ? Math.round((parsedSypRetail / exchangeRate) * 100) / 100
        : null;

    const price =
      pricingMeta?.retailPrice ??
      parsedUsdPrice ??
      convertedUsdFromSyp ??
      fallbackPiece?.price;
    if (price === null || price === undefined) continue;

    const rawColorNotes = getField(record, [
      'colors',
      'available_colors',
      'ملاحظات_الألوان_/_الغسيل',
      'الألوان',
    ]);
    const stockRemaining =
      pricingMeta?.stockQty ??
      getField(record, [
        'عدد_القطع',
        'الرصيد_المتبقي_بالمستودع',
        'الرصيد_المتبقي_الحالي',
        'الكمية_(قطعة/طقم)',
        'stock',
      ]);
    const fabricNotes = getField(record, ['نوع_القماش', 'fabric', 'fabric_type']);
    const fabricMeters =
      pricingMeta?.fabricMeters ?? getField(record, ['استهلاك_القطعة_(م)']);
    const isWorkshopRow = Boolean(rawModelTitle);

    const presetColors = winterPreset
      ? {
          defaultColor: winterPreset.defaultColor,
          availableColors: winterPreset.availableColors,
        }
      : resolveColors(
          rawColorNotes ?? fabricNotes,
          getField(record, ['default_color', 'color', 'اللون']),
          fallbackPiece
        );

    const { defaultColor, availableColors } = rawColorNotes
      ? resolveColors(
          rawColorNotes,
          getField(record, ['default_color', 'color', 'اللون']),
          fallbackPiece
        )
      : presetColors;

    const colorNamesEn = availableColors
      .map((cid) => COLOR_MAP[cid]?.name)
      .filter(Boolean)
      .join(', ');
    const colorNamesAr = rawColorNotes
      ? rawColorNotes
      : availableColors
          .map((cid) => COLOR_MAP[cid]?.arabicName)
          .filter(Boolean)
          .join('، ');

    const defaultEnDesc =
      winterPreset?.enTagline ??
      (isWorkshopRow
        ? `Tailored ${name} silhouette in ${colorNamesEn}${stockRemaining ? ` · ${stockRemaining} in stock` : ''}.`
        : name);
    const defaultArDesc =
      winterPreset?.arTagline ??
      (isWorkshopRow
        ? `تصميم ${arabicName} متقن بألوان ${colorNamesAr}${stockRemaining ? ` · المتوفر ${stockRemaining} قطعة` : ''}.`
        : arabicName);

    const tagline =
      getField(record, [
        'description',
        'description_en',
        'tagline',
        'tagline_en',
        'desc_en',
        'الوصف_بالانجليزية',
        'الوصف_بالإنجليزية',
      ]) ??
      fallbackPiece?.tagline ??
      defaultEnDesc;

    const arabicTagline =
      getField(record, [
        'arabic_description',
        'arabic_tagline',
        'description_ar',
        'tagline_ar',
        'desc_ar',
        'الوصف',
        'الوصف_بالعربية',
        'وصف_المنتج',
      ]) ??
      fallbackPiece?.arabicTagline ??
      defaultArDesc;

    const category = resolveCategory(
      getField(record, ['category', 'الفئة', 'التصنيف']),
      `${name} ${arabicName}`,
      winterPreset?.category ?? fallbackPiece?.category
    );

    const rawCandidateImage = sanitizeImageUrl(
      getField(record, [
        'image',
        'image_url',
        'photo',
        'photo_url',
        'img',
        'img_url',
        'الصورة',
        'رابط_الصورة',
      ])
    );

    const image =
      (rawCandidateImage && isImageValidForPiece({ category }, rawCandidateImage)
        ? rawCandidateImage
        : undefined) ??
      winterPreset?.image ??
      fallbackPiece?.image;

    const fabricType = resolveFabricType(
      fabricNotes,
      winterPreset?.fabricType ?? fallbackPiece?.fabricType
    );

    const baseSpecs = fallbackPiece
      ? { specs: fallbackPiece.specs, arabicSpecs: fallbackPiece.arabicSpecs }
      : defaultSpecsForFabric(fabricType, isWorkshopRow);

    const specs: FabricSpecs = {
      composition:
        getField(record, ['composition', 'composition_en', 'الخامة']) ??
        baseSpecs.specs.composition,
      weight:
        getField(record, ['weight', 'weight_en', 'الوزن']) ??
        (fabricMeters
          ? `${fabricMeters} m cut per garment`
          : baseSpecs.specs.weight),
      origin:
        getField(record, ['origin', 'origin_en', 'المنشأ']) ??
        baseSpecs.specs.origin,
      construction:
        getField(record, ['construction', 'construction_en', 'التفصيل']) ??
        (stockRemaining
          ? `${stockRemaining} pieces in atelier stock`
          : baseSpecs.specs.construction),
      care:
        getField(record, ['care', 'care_en', 'العناية']) ??
        baseSpecs.specs.care,
    };

    const arabicSpecs: FabricSpecs = {
      composition:
        getField(record, ['arabic_composition', 'composition_ar', 'الخامة']) ??
        (fabricNotes || baseSpecs.arabicSpecs.composition),
      weight:
        getField(record, ['arabic_weight', 'weight_ar', 'الوزن']) ??
        (fabricMeters
          ? `استهلاك القماش ${fabricMeters} متر للقطعة`
          : baseSpecs.arabicSpecs.weight),
      origin:
        getField(record, ['arabic_origin', 'origin_ar', 'المنشأ']) ??
        baseSpecs.arabicSpecs.origin,
      construction:
        getField(record, [
          'arabic_construction',
          'construction_ar',
          'التفصيل',
        ]) ??
        (stockRemaining
          ? `المتوفر بالمستودع: ${stockRemaining} قطعة`
          : baseSpecs.arabicSpecs.construction),
      care:
        getField(record, ['arabic_care', 'care_ar', 'العناية']) ??
        baseSpecs.arabicSpecs.care,
    };

    const id =
      rawId ??
      winterPreset?.id ??
      fallbackPiece?.id ??
      (rawCode && category !== 'Denim'
        ? rawCode.toLowerCase()
        : slugifyId(`${category}-${name}`, pieces.length));
    const sanitizedRawCode =
      rawCode && !/[\u0600-\u06FF]/.test(rawCode) ? rawCode.trim() : undefined;
    const code =
      winterPreset?.code ??
      fallbackPiece?.code ??
      standardizeLegacyOrCustomSku(sanitizedRawCode, {
        id: rawId,
        categoryEn: `${category} ${name}`,
      });

    let denimSubcategory: DenimSubcategory | undefined;
    let denimCut: DenimCutId | undefined;
    if (category === 'Denim') {
      const hint = `${name} ${arabicName} ${tagline}`.toLowerCase();
      if (hint.includes('skirt') || hint.includes('تنور')) {
        denimSubcategory = 'denim-skirts';
      } else {
        denimSubcategory = 'jeans';
        if (hint.includes('straight') || hint.includes('ستريت') || hint.includes('مستقيم')) {
          denimCut = 'straight-leg';
        } else if (hint.includes('skinny') || hint.includes('سكيني')) {
          denimCut = 'skinny';
        } else if (hint.includes('wide') || hint.includes('وايد') || hint.includes('واسع')) {
          denimCut = 'wide-leg';
        } else if (hint.includes('mom') || hint.includes('مام')) {
          denimCut = 'mom-jeans';
        } else if (hint.includes('boyfriend') || hint.includes('بوي فريند')) {
          denimCut = 'boyfriend';
        } else if (hint.includes('bootcut') || hint.includes('بوت كت')) {
          denimCut = 'bootcut';
        } else if (hint.includes('flare') || hint.includes('فلير') || hint.includes('كلوش')) {
          denimCut = 'flare';
        } else if (hint.includes('baggy') || hint.includes('باغي') || hint.includes('فضفاض')) {
          denimCut = 'baggy';
        } else if (hint.includes('cropped') || hint.includes('كروبد') || hint.includes('قصير')) {
          denimCut = 'cropped';
        } else if (hint.includes('high') || hint.includes('هاي ويست') || hint.includes('خصر عال')) {
          denimCut = 'high-waisted';
        }
      }
    }

    const isBottomCategory =
      category === 'Denim' ||
      category === 'Fabric Trousers' ||
      category === 'Skirts';

    pieces.push(
      reconcileCanonicalPiece({
        id,
        code,
        name,
        arabicName,
        price,
        category,
        fabricType,
        ...(winterPreset?.coatSubcategory
          ? { coatSubcategory: winterPreset.coatSubcategory }
          : {}),
        ...(winterPreset?.topSubcategory
          ? { topSubcategory: winterPreset.topSubcategory }
          : {}),
        ...(winterPreset?.fabricTrouserType
          ? { fabricTrouserType: winterPreset.fabricTrouserType }
          : {}),
        ...(denimSubcategory ? { denimSubcategory } : {}),
        ...(denimCut ? { denimCut } : {}),
        tagline,
        arabicTagline,
        image,
        imageAlt: fallbackPiece?.imageAlt ?? name,
        arabicImageAlt: fallbackPiece?.arabicImageAlt ?? arabicName,
        atelierPlate:
          fallbackPiece?.atelierPlate ??
          (image ? undefined : isBottomCategory ? 'belgravia' : 'solace'),
        defaultColor,
        availableColors,
        specs,
        arabicSpecs,
      })
    );
  }

  return pieces;
}

export function mapCsvToCapsulePieces(
  csvText: string,
  pricingOverrides?: Record<string, SheetPricingMeta>
): CapsulePiece[] {
  const rows = parseCsvRows(csvText);
  return mapTableRowsToCapsulePieces(rows, pricingOverrides);
}

export function capsulePiecesToSheetRows(pieces: CapsulePiece[]): string[][] {
  const header = [
    'id',
    'code',
    'name',
    'arabic_name',
    'price',
    'category',
    'fabric_type',
    'description',
    'arabic_description',
    'image',
    'default_color',
    'colors',
    'active',
  ];

  const rows = pieces.map((piece) => [
    piece.id,
    piece.code,
    piece.name,
    piece.arabicName,
    String(piece.price),
    piece.category,
    piece.fabricType,
    piece.tagline,
    piece.arabicTagline,
    piece.image ?? '',
    piece.defaultColor,
    piece.availableColors.join(', '),
    'true',
  ]);

  return [header, ...rows];
}

export function resolveConfiguredSheetUrl(overrideUrl?: string): string | null {
  if (overrideUrl) {
    const converted = toGoogleSheetsCsvUrl(overrideUrl);
    if (converted) return converted;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const querySheet = params.get('sheet');
    if (querySheet) {
      const converted = toGoogleSheetsCsvUrl(querySheet);
      if (converted) return converted;
    }
    const saved = window.localStorage.getItem(ACTIVE_SHEET_URL_STORAGE_KEY);
    if (saved) {
      const converted = toGoogleSheetsCsvUrl(saved);
      if (converted) return converted;
    }
  } catch {
    // Ignore URL/storage parsing errors
  }

  return toGoogleSheetsCsvUrl(GOOGLE_SHEETS_URL);
}

async function fetchCsvText(
  url: string,
  signal?: AbortSignal
): Promise<string> {
  const separator = url.includes('?') ? '&' : '?';
  const freshUrl = `${url}${separator}_cb=${Date.now()}`;
  const response = await fetch(freshUrl, {
    method: 'GET',
    cache: 'no-store',
    headers: {
      Accept: 'text/csv,text/plain,*/*',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Google Sheets CSV fetch failed (${response.status})`);
  }

  return response.text();
}

async function fetchWinterErpCatalog(
  signal?: AbortSignal
): Promise<CapsulePiece[] | null> {
  const costsCsvUrl = `https://docs.google.com/spreadsheets/d/${WINTER_ERP_SHEET_ID}/export?format=csv&gid=${WINTER_ERP_COSTS_GID}`;
  const inventoryCsvUrl = `https://docs.google.com/spreadsheets/d/${WINTER_ERP_SHEET_ID}/export?format=csv&gid=${WINTER_ERP_INVENTORY_GID}`;

  const [costsCsv, inventoryCsv] = await Promise.all([
    fetchCsvText(costsCsvUrl, signal),
    fetchCsvText(inventoryCsvUrl, signal).catch(() => ''),
  ]);

  const inventoryMeta = inventoryCsv
    ? extractPricingMetaByCode(parseCsvRows(inventoryCsv))
    : undefined;

  const parsedPieces = mapCsvToCapsulePieces(costsCsv, inventoryMeta);
  return parsedPieces.length > 0 ? parsedPieces : null;
}

export async function fetchGoogleSheetsCatalog(
  signal?: AbortSignal,
  overrideUrl?: string
): Promise<CapsulePiece[] | null> {
  let savedSheetUrl = '';
  try {
    savedSheetUrl = window.localStorage.getItem(ACTIVE_SHEET_URL_STORAGE_KEY) ?? '';
  } catch {
    savedSheetUrl = '';
  }
  const rawInput = overrideUrl?.trim() || savedSheetUrl.trim() || GOOGLE_SHEETS_URL;
  const { sheetId, gid } = extractSheetInfo(rawInput);

  // Connected November 2026 8-Model Warehouse & Pricing Calculator spreadsheet
  if (
    sheetId === NOVEMBER_SHEET_ID &&
    (!gid || gid === NOVEMBER_WAREHOUSE_GID)
  ) {
    const warehouseCsvUrl = `https://docs.google.com/spreadsheets/d/${NOVEMBER_SHEET_ID}/export?format=csv&gid=${NOVEMBER_WAREHOUSE_GID}`;
    const csvText = await fetchCsvText(warehouseCsvUrl, signal);
    const parsedPieces = mapCsvToCapsulePieces(csvText);
    if (parsedPieces.length > 0) return parsedPieces;
  }

  // Connected 7-Model Winter Fabric ERP spreadsheet
  if (sheetId === WINTER_ERP_SHEET_ID && (!gid || gid === WINTER_ERP_COSTS_GID)) {
    const pieces = await fetchWinterErpCatalog(signal);
    if (pieces) return pieces;
  }

  // Legacy Denim Workshop spreadsheet (when explicitly passed via URL)
  if (sheetId === CONNECTED_SHEET_ID && !gid) {
    const inventoryCsvUrl = `https://docs.google.com/spreadsheets/d/${CONNECTED_SHEET_ID}/export?format=csv&gid=${INVENTORY_TAB_GID}`;
    const pricingCsvUrl = `https://docs.google.com/spreadsheets/d/${CONNECTED_SHEET_ID}/export?format=csv&gid=${PRICING_TAB_GID}`;

    const [inventoryCsv, pricingCsv] = await Promise.all([
      fetchCsvText(inventoryCsvUrl, signal),
      fetchCsvText(pricingCsvUrl, signal).catch(() => ''),
    ]);

    const pricingMap = pricingCsv
      ? extractPricingMetaByCode(parseCsvRows(pricingCsv))
      : undefined;

    const parsedPieces = mapCsvToCapsulePieces(inventoryCsv, pricingMap);
    return parsedPieces.length > 0 ? parsedPieces : null;
  }

  const csvUrl = resolveConfiguredSheetUrl(overrideUrl);
  if (!csvUrl) {
    return null;
  }

  const csvText = await fetchCsvText(csvUrl, signal);
  const parsedPieces = mapCsvToCapsulePieces(csvText);
  if (parsedPieces.length > 0) {
    return parsedPieces;
  }

  if (sheetId === WINTER_ERP_SHEET_ID) {
    return fetchWinterErpCatalog(signal);
  }

  // Fallback to inventory tab if default tab had no product table
  if (sheetId === CONNECTED_SHEET_ID) {
    const inventoryCsvUrl = `https://docs.google.com/spreadsheets/d/${CONNECTED_SHEET_ID}/export?format=csv&gid=${INVENTORY_TAB_GID}`;
    const pricingCsvUrl = `https://docs.google.com/spreadsheets/d/${CONNECTED_SHEET_ID}/export?format=csv&gid=${PRICING_TAB_GID}`;

    const [inventoryCsv, pricingCsv] = await Promise.all([
      fetchCsvText(inventoryCsvUrl, signal),
      fetchCsvText(pricingCsvUrl, signal).catch(() => ''),
    ]);

    const pricingMap = pricingCsv
      ? extractPricingMetaByCode(parseCsvRows(pricingCsv))
      : undefined;

    const inventoryPieces = mapCsvToCapsulePieces(inventoryCsv, pricingMap);
    return inventoryPieces.length > 0 ? inventoryPieces : null;
  }

  return null;
}

export interface StorefrontLivePriceEntry {
  code: string;
  price: number;
  nameAr?: string;
  nameEn?: string;
}

export function extractStorefrontPricesByCode(
  rows: string[][]
): Record<string, StorefrontLivePriceEntry> {
  if (rows.length < 2) return {};
  const firstLine = rows[0].join(',').trim().toLowerCase();
  if (firstLine.startsWith('<!doctype') || firstLine.startsWith('<html')) {
    return {};
  }

  const exchangeRate = extractExchangeRate(rows) ?? 15833;
  const headerIdx = findHeaderRowIndex(rows);
  const headers = rows[headerIdx].map(normalizeHeader);
  const priceMap: Record<string, StorefrontLivePriceEntry> = {};

  for (let r = headerIdx + 1; r < rows.length; r += 1) {
    const cells = rows[r];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) record[h] = (cells[idx] ?? '').trim();
    });

    const rawCode = getField(record, [
      'code',
      'sku',
      'كود_الموديل',
      'كود_المنتج',
      'رمز_المنتج',
      'كود',
      'الكود',
      'الرمز',
    ]);
    if (!rawCode) continue;

    const normalizedCode = rawCode.trim().toUpperCase();
    const rowNameAr = getField(record, [
      'name_ar',
      'arabic_name',
      'الاسم',
      'الاسم_بالعربية',
      'اسم_المنتج',
      'اسم_الموديل',
      'الموديل',
    ]);
    const rowNameEn = getField(record, [
      'name',
      'name_en',
      'title',
      'product_name',
      'الاسم_بالانجليزية',
      'الاسم_بالإنجليزية',
    ]);
    if (isNonProductInventoryRow(normalizedCode, `${rowNameAr ?? ''} ${rowNameEn ?? ''}`)) {
      continue;
    }

    const usdPrice = parsePrice(
      getField(record, [
        'price',
        'price_usd',
        'usd',
        'retail_price',
        'selling_price',
        'سعر_المفرق_المقترح_($)',
        'سعر_بيع_القطعة_($)',
        'سعر_البيع_($)',
        'السعر_($)',
        'سعر_البيع',
        'سعر_المفرق',
        'السعر',
        'سعر',
      ])
    );

    const sypPrice = parsePrice(
      getField(record, [
        'سعر_مبيع_المفرق_(+30%)',
        'سعر_المفرق_المقترح_(ل.جديدة)',
        'سعر_المفرق_(ل.س)',
      ])
    );

    let resolvedPrice = usdPrice;
    if (
      resolvedPrice !== null &&
      resolvedPrice > 5000 &&
      exchangeRate > 1
    ) {
      // Auto-convert if user put SYP price inside generic السعر column
      resolvedPrice = Math.round((resolvedPrice / exchangeRate) * 100) / 100;
    } else if (resolvedPrice === null && sypPrice !== null && exchangeRate > 1) {
      resolvedPrice = Math.round((sypPrice / exchangeRate) * 100) / 100;
    }

    if (resolvedPrice === null || resolvedPrice <= 0) continue;

    priceMap[normalizedCode] = {
      code: normalizedCode,
      price: resolvedPrice,
      nameAr: rowNameAr,
      nameEn: rowNameEn,
    };
  }

  return priceMap;
}

export async function fetchPublicSheetTabRows(
  spreadsheetId: string,
  tabName: string,
  signal?: AbortSignal
): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    spreadsheetId
  )}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}&range=A1:Z500`;
  const csvText = await fetchCsvText(url, signal);
  const trimmed = csvText.trim().toLowerCase();
  if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
    throw new Error(`Sheet tab "${tabName}" is not publicly accessible as CSV`);
  }
  return parseCsvRows(csvText);
}

