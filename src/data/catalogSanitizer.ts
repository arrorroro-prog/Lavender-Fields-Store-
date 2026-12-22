import kensingtonWoolCoatImg from '../assets/images/kensington_wool_coat_1795958848194.jpg';
import provenceTailoredBlazerImg from '../assets/images/provence_tailored_blazer_1795958847965.jpg';
import mayfairWideTrousersImg from '../assets/images/mayfair_wide_trousers_1795958848543.jpg';
import elanPleatedSkirtImg from '../assets/images/elan_pleated_skirt_1795958849670.jpg';
import lumiereSilkBlouseImg from '../assets/images/lumiere_silk_blouse_1795958849778.jpg';
import look01NavySilverImg from '../assets/images/look_01_navy_silver_1795959638193.jpg';
import look02BurgundyBeigeImg from '../assets/images/look_02_burgundy_beige_1795959638806.jpg';
import look03SkyblueBlazerImg from '../assets/images/look_03_skyblue_blazer_1795959638968.jpg';
import look04OliveChocolateImg from '../assets/images/look_04_olive_chocolate_1795959639634.jpg';
import coatWoolBeltedImg from '../assets/images/coat_wool_belted_1796642769554.jpg';
import coatClassicTrenchImg from '../assets/images/coat_classic_trench_1796642769770.jpg';
import coatWinterBlazerImg from '../assets/images/coat_winter_blazer_1796642770562.jpg';
import coatHighPufferImg from '../assets/images/coat_high_puffer_1796642770742.jpg';
import coatLeatherMotoImg from '../assets/images/coat_leather_moto_1796642771044.jpg';
import coatTeddyPlushImg from '../assets/images/coat_teddy_plush_1796642771441.jpg';
import coatCroppedWool85Img from '../assets/images/coat_cropped_wool_85_1797581201807.jpg';
import topCableKnitImg from '../assets/images/top_cable_knit_sweater_1796641925653.jpg';
import topRibbedTurtleneckImg from '../assets/images/top_ribbed_turtleneck_1796641926039.jpg';
import topKnitCardiganImg from '../assets/images/top_knit_cardigan_1796641927432.jpg';
import topSatinEveningBlouseImg from '../assets/images/top_satin_evening_blouse_1796641926962.jpg';
import topPoplinShirtImg from '../assets/images/top_poplin_shirt_1796641927233.jpg';
import topOversizedPulloverImg from '../assets/images/top_oversized_pullover_1796641927751.jpg';
import topLeopardBlouseImg from '../assets/images/top_leopard_blouse_1797581175222.jpg';
import denimStraightWideImg from '../assets/images/denim_straight_wide_jeans_1796638316662.jpg';
import denimMomBoyfriendImg from '../assets/images/denim_mom_boyfriend_jeans_1796638316729.jpg';
import denimBootcutFlareImg from '../assets/images/denim_bootcut_flare_jeans_1796638317434.jpg';
import denimBaggyCroppedImg from '../assets/images/denim_baggy_cropped_jeans_1796638317253.jpg';
import denimMidiSkirtImg from '../assets/images/denim_midi_skirt_1796638317783.jpg';
import denimFlaredMaxiSkirtImg from '../assets/images/denim_flared_maxi_skirt_1796638318197.jpg';
import fabricWoolFlannelImg from '../assets/images/fabric_wool_flannel_trousers_1796639706854.jpg';
import fabricCorduroyImg from '../assets/images/fabric_corduroy_trousers_1796639707333.jpg';
import fabricVelvetImg from '../assets/images/fabric_velvet_trousers_1796639707333.jpg';
import fabricLeatherImg from '../assets/images/fabric_leather_trousers_1796639708241.jpg';
import fabricTweedCashmereImg from '../assets/images/fabric_tweed_cashmere_trousers_1796639707806.jpg';
import fabricGabardineCrepeImg from '../assets/images/fabric_gabardine_crepe_trousers_1796639709312.jpg';
import lavenderEditorialBoutiqueImg from '../assets/images/lavender_editorial_boutique_1796032099161.jpg';
import winterSportLoungeSetImg from '../assets/images/winter_sport_lounge_set_1796571988666.jpg';
import coatSherpaDenimImg from '../assets/images/coat_sherpa_denim_1797928772919.jpg';
import coatQuiltedOliveImg from '../assets/images/coat_quilted_olive_1797928772283.jpg';
import coatCashmereCapeImg from '../assets/images/coat_cashmere_cape_1797928773400.jpg';
import coatWoolBomberImg from '../assets/images/coat_wool_bomber_1797928773474.jpg';
import topCashmereCrewneckImg from '../assets/images/top_cashmere_crewneck_1797928773489.jpg';
import topPuffBlouseImg from '../assets/images/top_puff_blouse_1797928773654.jpg';
import {
  CAPSULE_PIECES,
  CapsulePiece,
  CategoryFilter,
} from './capsule';
import { COATS_JACKETS_CATALOG } from './coatsCatalog';
import { DENIM_CATALOG_PIECES } from './denimCatalog';
import { normalizeSkuCode } from './designersAtelier';
import { FABRIC_TROUSERS_CATALOG } from './fabricsCatalog';
import { standardizeLegacyOrCustomSku } from './skuArchitecture';
import { TOPS_BLOUSES_CATALOG } from './topsCatalog';

const LIVE_BUNDLED_ASSET_URLS = new Set<string>(
  [
    kensingtonWoolCoatImg,
    provenceTailoredBlazerImg,
    mayfairWideTrousersImg,
    elanPleatedSkirtImg,
    lumiereSilkBlouseImg,
    look01NavySilverImg,
    look02BurgundyBeigeImg,
    look03SkyblueBlazerImg,
    look04OliveChocolateImg,
    coatWoolBeltedImg,
    coatClassicTrenchImg,
    coatWinterBlazerImg,
    coatHighPufferImg,
    coatLeatherMotoImg,
    coatTeddyPlushImg,
    coatCroppedWool85Img,
    topCableKnitImg,
    topRibbedTurtleneckImg,
    topKnitCardiganImg,
    topSatinEveningBlouseImg,
    topPoplinShirtImg,
    topOversizedPulloverImg,
    topLeopardBlouseImg,
    denimStraightWideImg,
    denimMomBoyfriendImg,
    denimBootcutFlareImg,
    denimBaggyCroppedImg,
    denimMidiSkirtImg,
    denimFlaredMaxiSkirtImg,
    fabricWoolFlannelImg,
    fabricCorduroyImg,
    fabricVelvetImg,
    fabricLeatherImg,
    fabricTweedCashmereImg,
    fabricGabardineCrepeImg,
    lavenderEditorialBoutiqueImg,
    winterSportLoungeSetImg,
    coatSherpaDenimImg,
    coatQuiltedOliveImg,
    coatCashmereCapeImg,
    coatWoolBomberImg,
    topCashmereCrewneckImg,
    topPuffBlouseImg,
  ].filter(Boolean)
);

const WINTER_ERP_CANONICAL_FALLBACKS: Array<{
  id: string;
  code: string;
  name: string;
  arabicName: string;
  price: number;
  category: Exclude<CategoryFilter, 'All'>;
  image: string;
  coatSubcategory?: CapsulePiece['coatSubcategory'];
  topSubcategory?: CapsulePiece['topSubcategory'];
  fabricTrouserType?: CapsulePiece['fabricTrouserType'];
}> = [
  {
    id: 'lf-short-jacket-85',
    code: 'LF-WL-CRP-GR-01-M',
    name: 'Cropped Wool Jacket (85 cm)',
    arabicName: 'جاكيت جوخ قصير 85 سم',
    price: 30.5,
    category: 'Coats & Jackets',
    coatSubcategory: 'tailored-blazers',
    image: coatCroppedWool85Img,
  },
  {
    id: 'lf-long-coat-125',
    code: 'LF-WL-OVC-NY-02-M',
    name: 'Full-Length Wool Overcoat (125 cm)',
    arabicName: 'كبوت جوخ طويل (125 سم)',
    price: 42,
    category: 'Coats & Jackets',
    coatSubcategory: 'wool-overcoats',
    image: kensingtonWoolCoatImg,
  },
  {
    id: 'lf-navy-velvet-set',
    code: 'LF-SET-VEL-NY-01-M',
    name: 'Midnight Velvet Suit Set',
    arabicName: 'طقم مخمل كحلي (جاكيت وبنطال)',
    price: 48,
    category: "Women's Sets",
    image: look03SkyblueBlazerImg,
  },
  {
    id: 'lf-pleated-wide-skirt',
    code: 'LF-SKT-PLT-LV-02-M',
    name: 'Wide Pleated Winter Skirt',
    arabicName: 'تنورة مكسرة واسعة',
    price: 36,
    category: 'Skirts',
    image: elanPleatedSkirtImg,
  },
  {
    id: 'lf-leopard-blouse',
    code: 'LF-TP-SAT-BG-01-M',
    name: 'Leopard Silk-Touch Blouse',
    arabicName: 'بلوزة نسائية قماش جلد النمر',
    price: 25,
    category: 'Shirts & Blouses',
    topSubcategory: 'satin-silk-blouses',
    image: topLeopardBlouseImg,
  },
  {
    id: 'lf-wide-trousers',
    code: 'LF-FB-WD-BR-03-M',
    name: 'Wide-Leg Winter Trousers',
    arabicName: 'بنطلون واسع (6$ للمتر)',
    price: 34,
    category: 'Fabric Trousers',
    fabricTrouserType: 'heavy-gabardine',
    image: mayfairWideTrousersImg,
  },
  {
    id: 'lf-winter-suede-dress',
    code: 'LF-DRS-SWD-LV-01-M',
    name: 'Scuba Suede Winter Dress',
    arabicName: 'فستان شتوي (شاموا سكوبا سويد)',
    price: 39,
    category: 'Dresses',
    image: lavenderEditorialBoutiqueImg,
  },
  {
    id: 'lf-winter-sport-pajama',
    code: 'LF-PJ-SPR-CR-01-M',
    name: 'Winter Sport Lounge Set (Milton Fleece)',
    arabicName: 'بيجاما شتوية سبور (ميلتون/فليس)',
    price: 29,
    category: 'Pajamas & Loungewear',
    image: winterSportLoungeSetImg,
  },
];

export const ALL_CANONICAL_CATALOG_PIECES: CapsulePiece[] = [
  ...CAPSULE_PIECES,
  ...COATS_JACKETS_CATALOG,
  ...TOPS_BLOUSES_CATALOG,
  ...DENIM_CATALOG_PIECES,
  ...FABRIC_TROUSERS_CATALOG,
];

function normText(value: string | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');
}

export function isStaleBundledAssetUrl(url: string | undefined): boolean {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return true;
  if (LIVE_BUNDLED_ASSET_URLS.has(trimmed)) return false;
  return (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('assets/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('src/assets/') ||
    trimmed.startsWith('./assets/') ||
    trimmed.startsWith('blob:')
  );
}

export function isCrossCategoryImageForPiece(
  category: CategoryFilter,
  imageUrl: string | undefined,
  fabricTrouserType?: string
): boolean {
  const lower = (imageUrl ?? '').trim().toLowerCase();
  if (!lower) return false;

  const isDenimAsset = lower.includes('denim_') && !lower.includes('coat_');
  const isCoatAsset =
    lower.includes('coat_') ||
    lower.includes('kensington_wool_coat') ||
    lower.includes('provence_tailored_blazer') ||
    lower.includes('parisian_camel_trench');
  const isTopAsset =
    lower.includes('top_') || lower.includes('lumiere_silk_blouse');
  const isFabricTrouserAsset =
    lower.includes('fabric_') || lower.includes('mayfair_wide_trousers');
  const isSkirtAsset =
    lower.includes('elan_pleated_skirt') || lower.includes('denim_midi_skirt') || lower.includes('denim_flared_maxi_skirt');

  switch (category) {
    case 'Coats & Jackets':
      return isDenimAsset || isTopAsset || isFabricTrouserAsset || isSkirtAsset;
    case 'Shirts & Blouses':
      return isDenimAsset || isCoatAsset || isFabricTrouserAsset || isSkirtAsset;
    case 'Denim':
      return isCoatAsset || isTopAsset;
    case 'Fabric Trousers':
      if (fabricTrouserType === 'brushed-denim') {
        return isCoatAsset || isTopAsset;
      }
      return (isDenimAsset && !lower.includes('denim_straight_wide_jeans')) || isCoatAsset || isTopAsset || isSkirtAsset;
    case 'Skirts':
      return isCoatAsset || isTopAsset || isFabricTrouserAsset;
    case 'Dresses':
    case "Women's Sets":
    case 'Pajamas & Loungewear':
      return isDenimAsset;
    default:
      return false;
  }
}

export function isImageValidForPiece(
  piece: Pick<CapsulePiece, 'category' | 'fabricTrouserType'>,
  imageUrl: string | undefined
): boolean {
  const trimmed = (imageUrl ?? '').trim();
  if (!trimmed) return false;
  if (isStaleBundledAssetUrl(trimmed)) return false;
  if (
    isCrossCategoryImageForPiece(
      piece.category,
      trimmed,
      piece.fabricTrouserType
    )
  ) {
    return false;
  }
  return true;
}

export function getFallbackImageForPiece(
  piece: Pick<CapsulePiece, 'category' | 'fabricTrouserType' | 'denimSubcategory'>
): string {
  switch (piece.category) {
    case 'Coats & Jackets':
      return kensingtonWoolCoatImg;
    case 'Denim':
      return piece.denimSubcategory === 'denim-skirts'
        ? denimMidiSkirtImg
        : denimStraightWideImg;
    case 'Fabric Trousers':
      return mayfairWideTrousersImg;
    case 'Skirts':
      return elanPleatedSkirtImg;
    case 'Shirts & Blouses':
      return lumiereSilkBlouseImg;
    case 'Dresses':
      return lavenderEditorialBoutiqueImg;
    case "Women's Sets":
      return look03SkyblueBlazerImg;
    case 'Pajamas & Loungewear':
      return winterSportLoungeSetImg;
    default:
      return look01NavySilverImg;
  }
}

export function sanitizeCustomPhotoMap(
  rawMap: Record<string, string>,
  allPieces: CapsulePiece[] = ALL_CANONICAL_CATALOG_PIECES
): Record<string, string> {
  const pieceById = new Map<string, CapsulePiece>();
  for (const p of allPieces) {
    pieceById.set(p.id, p);
  }
  const clean: Record<string, string> = {};
  for (const [targetId, url] of Object.entries(rawMap)) {
    const trimmed = typeof url === 'string' ? url.trim() : '';
    if (!trimmed || isStaleBundledAssetUrl(trimmed)) continue;
    const matchedPiece = pieceById.get(targetId);
    if (
      matchedPiece &&
      isCrossCategoryImageForPiece(
        matchedPiece.category,
        trimmed,
        matchedPiece.fabricTrouserType
      )
    ) {
      continue;
    }
    clean[targetId] = trimmed;
  }
  return clean;
}

function isKensingtonHint(piece: Partial<CapsulePiece>): boolean {
  const ar = normText(piece.arabicName);
  const en = normText(piece.name);
  const sku = normalizeSkuCode(piece.code ?? '');
  return (
    sku === 'LF-LUX-01' ||
    sku === 'LF-WL-OVC-NY-01-M' ||
    ar.includes('كينسينغتون') ||
    ar.includes('كنسينغتون') ||
    en.includes('kensington')
  );
}

function isShortWoolJacketHint(piece: Partial<CapsulePiece>): boolean {
  const ar = normText(piece.arabicName);
  const en = normText(piece.name);
  return (
    ar.includes('جاكيت جوخ قصير') ||
    ar.includes('جاكيت قصير') ||
    en.includes('cropped wool jacket') ||
    en.includes('85 cm') ||
    en.includes('85cm')
  );
}

function isLeopardBlouseHint(piece: Partial<CapsulePiece>): boolean {
  const ar = normText(piece.arabicName);
  const en = normText(piece.name);
  return (
    piece.id === 'lf-leopard-blouse' ||
    ar.includes('جلد النمر') ||
    en.includes('leopard')
  );
}

export function findCanonicalCatalogPiece(
  piece: Partial<CapsulePiece>
): CapsulePiece | undefined {
  if (isKensingtonHint(piece)) {
    return ALL_CANONICAL_CATALOG_PIECES.find(
      (p) => p.id === 'kensington-wool-coat'
    );
  }
  if (isShortWoolJacketHint(piece)) {
    return ALL_CANONICAL_CATALOG_PIECES.find(
      (p) => p.id === 'lf-short-jacket-85'
    );
  }
  if (isLeopardBlouseHint(piece)) {
    return ALL_CANONICAL_CATALOG_PIECES.find(
      (p) => p.id === 'lf-leopard-blouse'
    );
  }

  if (piece.id) {
    const byId = ALL_CANONICAL_CATALOG_PIECES.find((p) => p.id === piece.id);
    if (byId) {
      // Only return byId if category does not blatantly conflict (e.g. a Denim record accidentally saved with a Coat ID)
      if (!piece.category || byId.category === piece.category) {
        return byId;
      }
    }
  }

  const arName = normText(piece.arabicName);
  const enName = normText(piece.name);
  if (arName || enName) {
    const byName = ALL_CANONICAL_CATALOG_PIECES.find(
      (p) =>
        (arName && normText(p.arabicName) === arName) ||
        (enName && normText(p.name) === enName)
    );
    if (byName) return byName;
  }

  const sku = normalizeSkuCode(piece.code ?? '');
  if (sku) {
    const bySku = ALL_CANONICAL_CATALOG_PIECES.find(
      (p) =>
        normalizeSkuCode(p.code) === sku &&
        (!piece.category || p.category === piece.category)
    );
    if (bySku) return bySku;
  }

  return undefined;
}

export function reconcileCanonicalPiece(raw: CapsulePiece): CapsulePiece {
  const piece: CapsulePiece = { ...raw };

  // 1) Strict Kensington Wool Coat binding: LF-WL-OVC-NY-01-M, $185, Coats & Jackets, kensingtonWoolCoatImg
  if (
    isKensingtonHint(piece) ||
    (piece.id === 'kensington-wool-coat' && !isShortWoolJacketHint(piece))
  ) {
    const canonical =
      ALL_CANONICAL_CATALOG_PIECES.find(
        (p) => p.id === 'kensington-wool-coat'
      ) ?? piece;
    const isCorruptedPrice =
      !Number.isFinite(piece.price) ||
      piece.price <= 0 ||
      Math.abs(piece.price - 29.84) < 0.1 ||
      Math.abs(piece.price - 30.5) < 0.1 ||
      piece.price < 50;
    const validImage = isImageValidForPiece(
      { category: 'Coats & Jackets' },
      piece.image
    )
      ? piece.image
      : canonical.image ?? kensingtonWoolCoatImg;

    return {
      ...canonical,
      ...piece,
      id: 'kensington-wool-coat',
      code: 'LF-WL-OVC-NY-01-M',
      name: canonical.name,
      arabicName: canonical.arabicName,
      category: 'Coats & Jackets',
      coatSubcategory: 'wool-overcoats',
      price: isCorruptedPrice ? 185 : piece.price,
      image: validImage,
      atelierPlate: undefined,
    };
  }

  // 2) Strict Cropped Wool Jacket (85 cm) binding: LF-WL-CRP-GR-01-M, $30.50, Coats & Jackets, coatCroppedWool85Img
  if (
    isShortWoolJacketHint(piece) ||
    ((normalizeSkuCode(piece.code) === 'LF-01' ||
      normalizeSkuCode(piece.code) === 'LF-WL-CRP-GR-01-M') &&
      piece.category === 'Coats & Jackets')
  ) {
    const canonical =
      ALL_CANONICAL_CATALOG_PIECES.find(
        (p) => p.id === 'lf-short-jacket-85'
      ) ?? piece;
    const isCorruptedPrice =
      !Number.isFinite(piece.price) ||
      piece.price <= 0 ||
      Math.abs(piece.price - 29.84) < 0.1 ||
      Math.abs(piece.price - 185) < 0.1;
    const validImage = isImageValidForPiece(
      { category: 'Coats & Jackets' },
      piece.image
    )
      ? piece.image
      : canonical.image ?? coatCroppedWool85Img;

    return {
      ...canonical,
      ...piece,
      id: 'lf-short-jacket-85',
      code: 'LF-WL-CRP-GR-01-M',
      name: canonical.name || 'Cropped Wool Jacket (85 cm)',
      arabicName: canonical.arabicName || 'جاكيت جوخ قصير 85 سم',
      category: 'Coats & Jackets',
      coatSubcategory: 'tailored-blazers',
      price: isCorruptedPrice ? 30.5 : piece.price,
      image: validImage,
      atelierPlate: undefined,
    };
  }

  // 3) Strict Leopard Blouse ("بلوزة نسائية قماش جلد النمر") binding: LF-TP-SAT-BG-01-M, clean top photo
  if (isLeopardBlouseHint(piece)) {
    const canonical =
      ALL_CANONICAL_CATALOG_PIECES.find((p) => p.id === 'lf-leopard-blouse') ??
      piece;
    const validImage = isImageValidForPiece(
      { category: 'Shirts & Blouses' },
      piece.image
    )
      ? piece.image
      : canonical.image ?? topLeopardBlouseImg;

    return {
      ...canonical,
      ...piece,
      id: 'lf-leopard-blouse',
      code: 'LF-TP-SAT-BG-01-M',
      category: 'Shirts & Blouses',
      topSubcategory: piece.topSubcategory ?? 'satin-silk-blouses',
      image: validImage,
      atelierPlate: undefined,
    };
  }

  // 4) General canonical lookup for all catalog + Winter ERP preset models
  const matchedCanonical = findCanonicalCatalogPiece(piece);
  const presetFallback = WINTER_ERP_CANONICAL_FALLBACKS.find(
    (p) =>
      p.id === piece.id ||
      normText(p.arabicName) === normText(piece.arabicName) ||
      normText(p.name) === normText(piece.name)
  );

  const fallbackImage =
    matchedCanonical?.image ?? presetFallback?.image;

  const resolvedCategory: Exclude<CategoryFilter, 'All'> =
    matchedCanonical?.category ??
    presetFallback?.category ??
    piece.category;

  const safeImage = isImageValidForPiece(
    {
      category: resolvedCategory,
      fabricTrouserType:
        piece.fabricTrouserType ?? matchedCanonical?.fabricTrouserType,
    },
    piece.image
  )
    ? piece.image
    : fallbackImage;

  const resolvedAtelierPlate =
    resolvedCategory === 'Coats & Jackets' ||
    resolvedCategory === 'Shirts & Blouses' ||
    resolvedCategory === 'Dresses' ||
    resolvedCategory === "Women's Sets" ||
    resolvedCategory === 'Pajamas & Loungewear'
      ? piece.atelierPlate === 'belgravia'
        ? 'solace'
        : piece.atelierPlate
      : piece.atelierPlate;

  const standardizedCode =
    matchedCanonical?.code ??
    presetFallback?.code ??
    standardizeLegacyOrCustomSku(piece.code, {
      id: piece.id,
      categoryEn: `${resolvedCategory} ${piece.name ?? ''}`,
    });

  return {
    ...piece,
    code: standardizedCode,
    category: resolvedCategory,
    ...(matchedCanonical?.coatSubcategory && !piece.coatSubcategory
      ? { coatSubcategory: matchedCanonical.coatSubcategory }
      : {}),
    ...(matchedCanonical?.topSubcategory && !piece.topSubcategory
      ? { topSubcategory: matchedCanonical.topSubcategory }
      : {}),
    ...(matchedCanonical?.denimSubcategory && !piece.denimSubcategory
      ? { denimSubcategory: matchedCanonical.denimSubcategory }
      : {}),
    ...(matchedCanonical?.denimCut && !piece.denimCut
      ? { denimCut: matchedCanonical.denimCut }
      : {}),
    ...(matchedCanonical?.fabricTrouserType && !piece.fabricTrouserType
      ? { fabricTrouserType: matchedCanonical.fabricTrouserType }
      : {}),
    image: safeImage,
    atelierPlate: safeImage ? undefined : resolvedAtelierPlate,
  };
}

export function isLivePriceConsistentWithPiece(
  piece: CapsulePiece,
  liveEntry: { nameAr?: string; nameEn?: string; category?: string }
): boolean {
  const entryTitle = normText(`${liveEntry.nameAr ?? ''} ${liveEntry.nameEn ?? ''}`);
  if (!entryTitle) return true;

  // Never apply a Denim/Trouser/Blouse price to a Coat & Jacket or vice versa
  const isEntryDenim =
    entryTitle.includes('جينز') ||
    entryTitle.includes('دنيم') ||
    entryTitle.includes('jeans') ||
    entryTitle.includes('denim');
  if (isEntryDenim && piece.category !== 'Denim' && piece.fabricTrouserType !== 'brushed-denim') {
    return false;
  }

  if (isKensingtonHint(piece) && !entryTitle.includes('kensington') && !entryTitle.includes('كينسينغتون') && !entryTitle.includes('كنسينغتون')) {
    return false;
  }

  return true;
}
