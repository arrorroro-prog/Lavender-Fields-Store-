import boutiqueStorefrontImg from '../assets/images/lavender_boutique_storefront_lf_1796571390034.jpg';
import luxuryPackagingImg from '../assets/images/lavender_luxury_packaging_lf_1796571390190.jpg';
import kensingtonWoolCoatImg from '../assets/images/kensington_wool_coat_1795958848194.jpg';
import provenceTailoredBlazerImg from '../assets/images/provence_tailored_blazer_1795958847965.jpg';
import mayfairWideTrousersImg from '../assets/images/mayfair_wide_trousers_1795958848543.jpg';
import elanPleatedSkirtImg from '../assets/images/elan_pleated_skirt_1795958849670.jpg';
import lumiereSilkBlouseImg from '../assets/images/lumiere_silk_blouse_1795958849778.jpg';
import look01NavySilverImg from '../assets/images/look_01_navy_silver_1795959638193.jpg';
import look02BurgundyBeigeImg from '../assets/images/look_02_burgundy_beige_1795959638806.jpg';
import look03SkyblueBlazerImg from '../assets/images/look_03_skyblue_blazer_1795959638968.jpg';
import look04OliveChocolateImg from '../assets/images/look_04_olive_chocolate_1795959639634.jpg';
import occasionWorkImg from '../assets/images/occasion_work_university_1796644539279.jpg';
import occasionEveningImg from '../assets/images/occasion_evening_party_1796644538595.jpg';
import occasionCasualImg from '../assets/images/occasion_casual_everyday_1796644538956.jpg';
import occasionRamadanEidImg from '../assets/images/occasion_ramadan_eid_1796644540038.jpg';
import fabricGabardineCrepeImg from '../assets/images/fabric_gabardine_crepe_trousers_1796639709312.jpg';
import topCashmereCrewneckImg from '../assets/images/top_cashmere_crewneck_1797928773489.jpg';

export type Language = 'en' | 'ar';

export type ColorId =
  | 'midnight-navy'
  | 'pearl-silver'
  | 'pastel-lavender'
  | 'pomegranate-burgundy'
  | 'warm-cream'
  | 'warm-beige'
  | 'icy-sky-blue'
  | 'olive'
  | 'chocolate-brown'
  | 'dove-gray'
  | 'medium-blue'
  | 'obsidian-black'
  | 'deep-indigo'
  | 'charcoal-gray';

export type SizeLabel = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'One Size';

export type CategoryFilter =
  | 'All'
  | 'Coats & Jackets'
  | 'Dresses'
  | "Women's Sets"
  | 'Denim'
  | 'Fabric Trousers'
  | 'Shirts & Blouses'
  | 'Skirts'
  | 'Pajamas & Loungewear'
  | 'Capsule Editions';

export const CATEGORY_FILTERS: CategoryFilter[] = [
  'All',
  'Coats & Jackets',
  'Dresses',
  "Women's Sets",
  'Denim',
  'Fabric Trousers',
  'Shirts & Blouses',
  'Skirts',
  'Pajamas & Loungewear',
  'Capsule Editions',
];

export const CATEGORY_LABELS: Record<CategoryFilter, { en: string; ar: string }> = {
  All: { en: 'All', ar: 'الكل' },
  'Coats & Jackets': { en: 'Coats & Jackets', ar: 'المعاطف والجاكيتات' },
  Dresses: { en: 'Dresses', ar: 'فساتين' },
  "Women's Sets": { en: "Women's Sets", ar: 'أطقم نسائية' },
  Denim: { en: 'Denim', ar: 'جينز' },
  'Fabric Trousers': { en: 'Fabric Trousers', ar: 'بناطيل قماش' },
  'Shirts & Blouses': { en: 'Tops & Blouses', ar: 'البلوز والكنزات' },
  Skirts: { en: 'Skirts', ar: 'تنانير' },
  'Pajamas & Loungewear': { en: 'Pajamas & Loungewear', ar: 'بيجامات' },
  'Capsule Editions': { en: 'Capsule Editions', ar: 'إصدارات الكبسولة' },
};

export type FabricType = 'all' | 'merino' | 'virgin-wool' | 'silk';

export const FABRIC_LABELS: Record<FabricType, { en: string; ar: string }> = {
  all: { en: 'All Fabrics', ar: 'جميع الأقمشة' },
  merino: { en: 'Australian Merino Wool', ar: 'صوف الميرينو الأسترالي' },
  'virgin-wool': { en: 'Italian Virgin Wool', ar: 'الصوف الإيطالي البكر' },
  silk: { en: 'Mulberry Silk', ar: 'حرير التوت الطبيعي' },
};

export interface SizeGuideRow {
  size: SizeLabel;
  chestCm: string;
  waistCm: string;
  lengthCm: string;
}

const OUTERWEAR_SIZE_GUIDE: SizeGuideRow[] = [
  { size: 'XS', chestCm: '82–86', waistCm: '64–68', lengthCm: '85 / 125' },
  { size: 'S', chestCm: '87–91', waistCm: '69–73', lengthCm: '86 / 126' },
  { size: 'M', chestCm: '92–96', waistCm: '74–78', lengthCm: '88 / 128' },
  { size: 'L', chestCm: '97–102', waistCm: '79–84', lengthCm: '90 / 130' },
  { size: 'XL', chestCm: '103–108', waistCm: '85–90', lengthCm: '92 / 132' },
  { size: 'XXL', chestCm: '109–114', waistCm: '91–96', lengthCm: '93 / 134' },
];

const BOTTOMS_SIZE_GUIDE: SizeGuideRow[] = [
  { size: 'XS', chestCm: '82–86', waistCm: '62–66', lengthCm: '102 / 82' },
  { size: 'S', chestCm: '87–91', waistCm: '67–71', lengthCm: '104 / 84' },
  { size: 'M', chestCm: '92–96', waistCm: '72–76', lengthCm: '105 / 86' },
  { size: 'L', chestCm: '97–102', waistCm: '77–82', lengthCm: '106 / 88' },
  { size: 'XL', chestCm: '103–108', waistCm: '83–88', lengthCm: '108 / 90' },
  { size: 'XXL', chestCm: '109–114', waistCm: '89–94', lengthCm: '109 / 91' },
];

const TOPS_AND_DRESSES_SIZE_GUIDE: SizeGuideRow[] = [
  { size: 'XS', chestCm: '82–86', waistCm: '64–68', lengthCm: '62 / 118' },
  { size: 'S', chestCm: '87–91', waistCm: '69–73', lengthCm: '64 / 120' },
  { size: 'M', chestCm: '92–96', waistCm: '74–78', lengthCm: '66 / 122' },
  { size: 'L', chestCm: '97–102', waistCm: '79–84', lengthCm: '68 / 124' },
  { size: 'XL', chestCm: '103–108', waistCm: '85–90', lengthCm: '70 / 126' },
  { size: 'XXL', chestCm: '109–114', waistCm: '91–96', lengthCm: '72 / 128' },
  { size: 'One Size', chestCm: '87–108', waistCm: '69–90', lengthCm: '86 / 124' },
];

export const SIZE_GUIDE_BY_CATEGORY: Record<
  Exclude<CategoryFilter, 'All'>,
  SizeGuideRow[]
> = {
  'Coats & Jackets': OUTERWEAR_SIZE_GUIDE,
  Dresses: TOPS_AND_DRESSES_SIZE_GUIDE,
  "Women's Sets": OUTERWEAR_SIZE_GUIDE,
  Denim: BOTTOMS_SIZE_GUIDE,
  'Fabric Trousers': BOTTOMS_SIZE_GUIDE,
  'Shirts & Blouses': TOPS_AND_DRESSES_SIZE_GUIDE,
  Skirts: BOTTOMS_SIZE_GUIDE,
  'Pajamas & Loungewear': TOPS_AND_DRESSES_SIZE_GUIDE,
  'Capsule Editions': TOPS_AND_DRESSES_SIZE_GUIDE,
};

export interface ColorOption {
  id: ColorId;
  name: string;
  arabicName: string;
  hex: string;
  isLight: boolean;
}

export interface FabricSpecs {
  composition: string;
  weight: string;
  origin: string;
  construction: string;
  care: string;
}

export type DenimSubcategory = 'jeans' | 'denim-skirts';

export type DenimCutId =
  | 'straight-leg'
  | 'skinny'
  | 'wide-leg'
  | 'mom-jeans'
  | 'boyfriend'
  | 'bootcut'
  | 'flare'
  | 'baggy'
  | 'cropped'
  | 'high-waisted';

export type FabricTrouserType =
  | 'wool'
  | 'corduroy'
  | 'velvet'
  | 'faux-leather'
  | 'tweed'
  | 'cashmere-blend'
  | 'heavy-gabardine'
  | 'brushed-denim'
  | 'heavy-crepe'
  | 'flannel';

export interface FabricTrouserMeta {
  id: FabricTrouserType;
  en: string;
  ar: string;
  enDesc: string;
  arDesc: string;
  defaultSkuPrefix: string;
}

export const FABRIC_TROUSER_TYPES: FabricTrouserMeta[] = [
  {
    id: 'wool',
    en: 'Wool',
    ar: 'الجوخ الشتوي (Wool)',
    enDesc: 'Warm, luxurious, and tailored for formal winter trousers.',
    arDesc: 'دافئ، فخم، ومثالي للبناطيل الرسمية الشتوية.',
    defaultSkuPrefix: 'FAB-WL',
  },
  {
    id: 'corduroy',
    en: 'Corduroy',
    ar: 'المخمل المضلع (Corduroy)',
    enDesc: 'Classic winter textile with distinctive vertical ribbed wales.',
    arDesc: 'قماش شتوي كلاسيكي بخطوط طولية بارزة.',
    defaultSkuPrefix: 'FAB-CR',
  },
  {
    id: 'velvet',
    en: 'Velvet',
    ar: 'المخمل الناعم (Velvet)',
    enDesc: 'Silky luxurious handfeel tailored for winter evenings and occasions.',
    arDesc: 'ملمس حريري فاخر يناسب السهرات والمناسبات الشتوية.',
    defaultSkuPrefix: 'FAB-VL',
  },
  {
    id: 'faux-leather',
    en: 'Faux Leather',
    ar: 'الجلد الفاخر (Faux Leather)',
    enDesc: 'Modern, windproof and cold-resistant for a bold winter look.',
    arDesc: 'عصري، مقاوم للرياح والبرد، لإطلالة جريئة.',
    defaultSkuPrefix: 'FAB-FL',
  },
  {
    id: 'tweed',
    en: 'Tweed',
    ar: 'التويد (Tweed)',
    enDesc: 'Heritage woven wool fabric crafted in a refined classic style.',
    arDesc: 'نسيج صوفي محبوك بأسلوب كلاسيكي راقٍ.',
    defaultSkuPrefix: 'FAB-TW',
  },
  {
    id: 'cashmere-blend',
    en: 'Cashmere Blend',
    ar: 'الكشمير المخلوط (Cashmere Blend)',
    enDesc: 'Exceptionally soft and lightweight with superior thermal warmth.',
    arDesc: 'ناعم جداً وخفيف مع تدفئة عالية.',
    defaultSkuPrefix: 'FAB-CSH',
  },
  {
    id: 'heavy-gabardine',
    en: 'Heavy Gabardine',
    ar: 'الجبردين السميك (Heavy Gabardine)',
    enDesc: 'Durable, practical weave that holds a sharp straight trouser silhouette.',
    arDesc: 'متين، عملي، ويحافظ على قصة البنطلون المستقيمة.',
    defaultSkuPrefix: 'FAB-GB',
  },
  {
    id: 'brushed-denim',
    en: 'Heavyweight / Brushed Denim',
    ar: 'الدنيم الشتوي المبطن (Brushed Denim)',
    enDesc: 'Thick cold-weather brushed denim engineered for winter warmth.',
    arDesc: 'جينز سميك مخصص لأجواء الشتاء.',
    defaultSkuPrefix: 'FAB-BDN',
  },
  {
    id: 'heavy-crepe',
    en: 'Heavy Crepe',
    ar: 'الكريب الشتوي الثقيل (Heavy Crepe)',
    enDesc: 'Fluid, crease-resistant, and polished for work and evening wear.',
    arDesc: 'انسيابي، مقاوم للتجعد، وأنيق للعمل والمناسبات.',
    defaultSkuPrefix: 'FAB-CRP',
  },
  {
    id: 'flannel',
    en: 'Flannel',
    ar: 'الفلانيل الصوفي (Flannel)',
    enDesc: 'Velvety-soft brushed wool comfort made for cozy everyday wear.',
    arDesc: 'ناعم الملمس ومريح جداً للاستخدام اليومي الدافئ.',
    defaultSkuPrefix: 'FAB-FLN',
  },
];

export type TopsSubcategory =
  | 'knit-sweaters'
  | 'turtleneck-tops'
  | 'cardigans'
  | 'button-down-shirts'
  | 'satin-silk-blouses'
  | 'cashmere-pullovers'
  | 'puff-sleeve-blouses'
  | 'oversized-sweaters'
  | 'winter-bodysuits'
  | 'sweatshirts-hoodies';

export interface TopsSubcategoryMeta {
  id: TopsSubcategory;
  en: string;
  ar: string;
  enDesc: string;
  arDesc: string;
  defaultSkuPrefix: string;
}

export const TOPS_SUBCATEGORIES: TopsSubcategoryMeta[] = [
  {
    id: 'knit-sweaters',
    en: 'Knit Sweaters',
    ar: 'كنزات صوف محبوكة (Knit Sweaters)',
    enDesc: 'Cable and ribbed merino wool knits crafted for refined winter warmth.',
    arDesc: 'كنزات صوف محبوكة بنقشات كلاسيكية ودافئة تناسب الجينز وبناطيل الجوخ.',
    defaultSkuPrefix: 'TOP-KN',
  },
  {
    id: 'turtleneck-tops',
    en: 'Turtleneck / High-Neck Tops',
    ar: 'بلوز بياقة عالية / هاينك (Turtleneck Tops)',
    enDesc: 'Stretch-ribbed high-neck essentials tailored for effortless layering.',
    arDesc: 'بلوز هاينك مضلعة مرنة وناعمة مثالية للارتداء وحدها أو تحت البليزر والمعاطف.',
    defaultSkuPrefix: 'TOP-TN',
  },
  {
    id: 'cardigans',
    en: 'Cardigans',
    ar: 'كارديغان شتوي مفتوح (Cardigans)',
    enDesc: 'Cozy longline button-front cardigans designed for polished daily layering.',
    arDesc: 'كارديغان شتوي مفتوح بأزرار أنيقة وقصة مريحة تضفي دفئاً عصرياً.',
    defaultSkuPrefix: 'TOP-CD',
  },
  {
    id: 'button-down-shirts',
    en: 'Button-Down Shirts',
    ar: 'قمصان رسمية وكلاسيكية (Button-Down Shirts)',
    enDesc: 'Heavyweight cotton poplin and tailored collared shirts built for crisp polish.',
    arDesc: 'قمصان رسمية وكلاسيكية بياقة مرتبة وقماش متين للعمل والجامعة.',
    defaultSkuPrefix: 'TOP-SH',
  },
  {
    id: 'satin-silk-blouses',
    en: 'Satin & Silk Blouses',
    ar: 'بلوز ساتان وحرير للسهرات (Satin & Silk Blouses)',
    enDesc: 'Fluid, lustrous silk and satin blouses draped gracefully for winter evenings.',
    arDesc: 'بلوز ساتان وحرير لامع بياقات منسدلة تناسب السهرات والمناسبات.',
    defaultSkuPrefix: 'TOP-ST',
  },
  {
    id: 'cashmere-pullovers',
    en: 'Cashmere Pullovers',
    ar: 'كنزات كشمير ناعمة (Cashmere Pullovers)',
    enDesc: 'Featherlight combed cashmere pullovers offering supreme insulation.',
    arDesc: 'كنزات كشمير فائقة النعومة والخفة مع تدفئة شتوية راقية.',
    defaultSkuPrefix: 'TOP-CS',
  },
  {
    id: 'puff-sleeve-blouses',
    en: 'Puff-Sleeve Blouses',
    ar: 'بلوز بأكمام منفوخة (Puff-Sleeve Blouses)',
    enDesc: 'Sculpted romantic sleeves tailored in winter-weight woven blends.',
    arDesc: 'بلوز أنثوية بأكمام منفوخة بارزة وقصات متقنة للإطلالات الراقية.',
    defaultSkuPrefix: 'TOP-PF',
  },
  {
    id: 'oversized-sweaters',
    en: 'Oversized Sweaters',
    ar: 'كنزات واسعة (Oversized Sweaters)',
    enDesc: 'Relaxed drop-shoulder silhouettes woven in cloud-soft winter yarns.',
    arDesc: 'كنزات واسعة بكتف منسدل وقصة عصرية تمنحكِ حرية الحركة والدفء.',
    defaultSkuPrefix: 'TOP-OV',
  },
  {
    id: 'winter-bodysuits',
    en: 'Winter Bodysuits',
    ar: 'بودي سوت شتوي (Winter Bodysuits)',
    enDesc: 'Smooth thermal-knit bodysuits that stay seamlessly tucked into high-waisted trousers.',
    arDesc: 'بودي سوت شتوي ناعم ودافئ يثبت بانسيابية مع البناطيل والتنانير.',
    defaultSkuPrefix: 'TOP-BD',
  },
  {
    id: 'sweatshirts-hoodies',
    en: 'Sweatshirts & Hoodies',
    ar: 'سويت شيرت وهوديز كاجوال (Sweatshirts & Hoodies)',
    enDesc: 'Elevated heavyweight brushed-fleece lounge and weekend essentials.',
    arDesc: 'سويت شيرت وهوديز كاجوال مبطنة من الداخل لإطلالات يومية دافئة.',
    defaultSkuPrefix: 'TOP-SW',
  },
];

export type CoatSubcategory =
  | 'wool-overcoats'
  | 'trench-coats'
  | 'tailored-blazers'
  | 'puffer-jackets'
  | 'leather-moto-jackets'
  | 'faux-fur-teddy-coats'
  | 'sherpa-denim-jackets'
  | 'quilted-jackets'
  | 'capes-ponchos'
  | 'bomber-jackets';

export interface CoatSubcategoryMeta {
  id: CoatSubcategory;
  en: string;
  ar: string;
  enDesc: string;
  arDesc: string;
  defaultSkuPrefix: string;
}

export const COAT_SUBCATEGORIES: CoatSubcategoryMeta[] = [
  {
    id: 'wool-overcoats',
    en: 'Wool Overcoats',
    ar: 'معاطف الجوخ الطويلة (Wool Overcoats)',
    enDesc: 'Architectural longline wool blend overcoats belted cleanly at the waist.',
    arDesc: 'معاطف جوخ فاخرة بقصات طويلة وأحزمة تحدد الخصر وتمنحكِ دفئاً وحضوراً راقياً.',
    defaultSkuPrefix: 'COT-WL',
  },
  {
    id: 'trench-coats',
    en: 'Trench Coats',
    ar: 'معاطف الترنش المقاومة للمطر (Trench Coats)',
    enDesc: 'Windproof, water-resistant double-breasted gabardine coats built for coastal rain.',
    arDesc: 'معاطف ترنش كلاسيكية مقاومة للرياح والأمطار بقصة مزدوجة الأزرار.',
    defaultSkuPrefix: 'COT-TR',
  },
  {
    id: 'tailored-blazers',
    en: 'Tailored Blazers',
    ar: 'جاكيتات البليزر الرسمية (Tailored Blazers)',
    enDesc: 'Structured lined winter wool-blend blazers designed for office and evening poise.',
    arDesc: 'جاكيتات بليزر شتوية مبطنة بقصات رسمية محددة للأكتاف لإطلالات العمل والمناسبات.',
    defaultSkuPrefix: 'COT-BZ',
  },
  {
    id: 'puffer-jackets',
    en: 'Puffer Jackets',
    ar: 'الجاكيتات المنفوخة / البافر (Puffer Jackets)',
    enDesc: 'Featherlight thermal high-neck puffer jackets engineered against freezing winds.',
    arDesc: 'جاكيتات بافر منفوخة خفيفة الوزن وعالية التدفئة بياقة مرتفعة للحماية من البرد القارس.',
    defaultSkuPrefix: 'COT-PF',
  },
  {
    id: 'leather-moto-jackets',
    en: 'Leather & Moto Jackets',
    ar: 'جاكيتات الجلد (Leather & Moto Jackets)',
    enDesc: 'Wind-blocking textured faux leather moto jackets with metallic zip hardware.',
    arDesc: 'جاكيتات جلد عصرية بسحّابات جانبية ومقاومة للرياح لإطلالة جريئة ومميزة.',
    defaultSkuPrefix: 'COT-LT',
  },
  {
    id: 'faux-fur-teddy-coats',
    en: 'Faux Fur & Teddy Coats',
    ar: 'معاطف الفرو الناعم / تيدي (Faux Fur & Teddy Coats)',
    enDesc: 'Cloud-soft shearling teddy and plush faux-fur coats with sumptuous warmth.',
    arDesc: 'معاطف تيدي وفرو ناعم فائقة الدفء بملمس مخملي مريح وأنيق.',
    defaultSkuPrefix: 'COT-TD',
  },
  {
    id: 'sherpa-denim-jackets',
    en: 'Sherpa Denim Jackets',
    ar: 'جاكيتات الدنيم المبطنة (Sherpa Denim Jackets)',
    enDesc: 'Heavy indigo denim jackets insulated inside collar and body with plush fleece.',
    arDesc: 'جاكيتات جينز شتوية مبطنة بصوف الشيربا الدافئ للجمع بين الكاجوال والدفء.',
    defaultSkuPrefix: 'COT-DN',
  },
  {
    id: 'quilted-jackets',
    en: 'Quilted Jackets',
    ar: 'جاكيتات الكويلت المبطنة (Quilted Jackets)',
    enDesc: 'Diamond-quilted midweight outerwear tailored for sleek cold-weather layering.',
    arDesc: 'جاكيتات كويلت مضلعة بخياطة ماسية خفيفة وأنيقة للتنسيق اليومي.',
    defaultSkuPrefix: 'COT-QT',
  },
  {
    id: 'capes-ponchos',
    en: 'Capes & Ponchos',
    ar: 'الكاب والعباءات الشتوية (Capes & Ponchos)',
    enDesc: 'Fluid draped wool-cashmere winter capes crafted for effortless sophistication.',
    arDesc: 'كاب وعباءات شتوية منسدلة من الصوف الفاخر لحضور راقٍ ودافئ.',
    defaultSkuPrefix: 'COT-CP',
  },
  {
    id: 'bomber-jackets',
    en: 'Bomber Jackets',
    ar: 'جاكيتات البومبر العصرية (Bomber Jackets)',
    enDesc: 'Cropped ribbed-hem satin and wool bomber jackets balancing utility and polish.',
    arDesc: 'جاكيتات بومبر عصرية بقصة عملية وأكمام مريحة لإطلالات شتوية شبابية.',
    defaultSkuPrefix: 'COT-BM',
  },
];

export type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn';

export type OccasionId =
  | 'work'
  | 'evening'
  | 'casual'
  | 'ramadan-eid'
  | 'back-to-campus';

export interface SeasonMeta {
  id: SeasonId;
  en: string;
  ar: string;
  enSubtitle: string;
  arSubtitle: string;
  isActiveNow?: boolean;
  enBadge?: string;
  arBadge?: string;
}

export const SEASON_OPTIONS: SeasonMeta[] = [
  {
    id: 'winter',
    en: 'Winter Collection',
    ar: 'تشكيلة الشتاء (Winter Collection)',
    enSubtitle: 'Fine wool broadcloth, cashmere knits, velvet & cold-weather tailoring.',
    arSubtitle: 'جوخ شتوي دافئ، كشمير، مخمل ومعاطف فاخرة مصممة للأيام الباردة.',
    isActiveNow: true,
    enBadge: 'Active & Featured',
    arBadge: 'نشطة ومميزة حالياً',
  },
  {
    id: 'spring',
    en: 'Spring Collection',
    ar: 'تشكيلة الربيع (Spring Collection)',
    enSubtitle: 'Light silk satin blouses, breathable poplin shirts & pastel layering.',
    arSubtitle: 'بلوزات حريرية خفيفة، قمصان بوبلين وقطع باستيل ربيعية منعشة.',
  },
  {
    id: 'summer',
    en: 'Summer Collection',
    ar: 'تشكيلة الصيف (Summer Collection)',
    enSubtitle: 'Airy fluid silhouettes, fine silk skirts & breezy cotton edits.',
    arSubtitle: 'تنانير خفيفة، بلوزات ناعمة وأقمشة مريحة لأيام الصيف المشمسة.',
  },
  {
    id: 'autumn',
    en: 'Autumn Collection',
    ar: 'تشكيلة الخريف (Autumn Collection)',
    enSubtitle: 'Transitional trenches, tailored blazers, brushed denim & soft knits.',
    arSubtitle: 'معاطف ترنش، بليزرات، جينز وكنزات خريفية مثالية للتنسيق الطبقي.',
  },
];

export interface OccasionMeta {
  id: OccasionId;
  en: string;
  ar: string;
  enShort: string;
  arShort: string;
  enDesc: string;
  arDesc: string;
  image?: string;
  imageAlt?: string;
  arImageAlt?: string;
  showInBanner?: boolean;
}

export const OCCASION_OPTIONS: OccasionMeta[] = [
  {
    id: 'work',
    en: 'Work & University',
    ar: 'إطلالات العمل والجامعة (Work & University)',
    enShort: 'Work & University',
    arShort: 'العمل والجامعة',
    enDesc:
      'Structured wool blazers, tailored broadcloth trousers, and crisp poplin shirts built for confident daily poise.',
    arDesc:
      'بليزرات رسمية، بناطيل جوخ وجبردين وقمصان كلاسيكية تمنحكِ حضوراً أنيقاً في العمل والجامعة.',
    image: occasionWorkImg,
    imageAlt: 'Tailored midnight navy winter blazer, ivory silk blouse and wool trousers in boutique salon',
    arImageAlt: 'إطلالات العمل والجامعة ببليزر كحلي رسمي وقميص حرير وبنطال جوخ',
    showInBanner: true,
  },
  {
    id: 'evening',
    en: 'Evening & Party',
    ar: 'السهرات والمناسبات (Evening & Party)',
    enShort: 'Evening & Party',
    arShort: 'السهرات والمناسبات',
    enDesc:
      'Lustrous satin blouses, silk-pile velvet palazzo trousers, and sculptural coats made for winter soirées.',
    arDesc:
      'المخمل الحريري الناعم وبلوزات الساتان الفاخرة ومعاطف السهرة لإطلالة لافتة في المناسبات.',
    image: occasionEveningImg,
    imageAlt: 'Ivory satin cowl blouse paired with deep burgundy velvet palazzo trousers under golden lighting',
    arImageAlt: 'إطلالات السهرات والمناسبات ببلوزة ساتان عاجية وبنطال مخمل عنابي',
    showInBanner: true,
  },
  {
    id: 'casual',
    en: 'Casual & Everyday',
    ar: 'الإطلالات اليومية الكاجوال (Casual & Everyday)',
    enShort: 'Casual & Everyday',
    arShort: 'الإطلالات اليومية',
    enDesc:
      'Signature denim cuts, cable-knit merino sweaters, corduroy trousers, and cozy winter jackets for effortless days.',
    arDesc:
      'تشكيلة الجينز المتنوعة والكنزات المحبوكة والمخمل المضلع وجاكيتات البافر لراحة وأناقة يومية.',
    image: occasionCasualImg,
    imageAlt: 'Cream cable-knit sweater paired with indigo straight-leg denim and suede ankle boots',
    arImageAlt: 'إطلالة يومية كاجوال بكنزة صوف كريمية وبنطال جينز أزرق دافئ',
    showInBanner: true,
  },
  {
    id: 'ramadan-eid',
    en: 'Ramadan & Eid Edit',
    ar: 'تشكيلة رمضان والأعياد (Ramadan & Eid Edit)',
    enShort: 'Ramadan & Eid',
    arShort: 'رمضان والأعياد',
    enDesc:
      'Modest draped capes, pleated silk midi skirts, cashmere trousers, and warm jewel-toned silhouettes for festive gatherings.',
    arDesc:
      'كابات صوف وكشمير منسدلة، تنانير حريرية، وقطع محتشمة فاخرة لسهرات رمضان وزيارات الأعياد.',
    image: occasionRamadanEidImg,
    imageAlt: 'Draped cashmere cape coat and pastel lavender pleated silk skirt in travertine courtyard',
    arImageAlt: 'إطلالة رمضان والأعياد بكاب شتوي منسدل وتنورة حريرية بكسرات لافندر',
    showInBanner: true,
  },
  {
    id: 'back-to-campus',
    en: 'Back to Campus',
    ar: 'العودة إلى الدراسة / الخريف (Back to Campus)',
    enShort: 'Back to Campus',
    arShort: 'العودة للدراسة',
    enDesc:
      'Versatile trench coats, button-down shirts, ribbed turtlenecks, and classic denim styled for campus warmth.',
    arDesc:
      'معاطف الترنش، قمصان البوبلين، بلوز الهاينك والكنزات الواسعة لإطلالات الجامعة الخريفية والشتوية.',
    showInBanner: false,
  },
];

export const SEASON_LABEL_MAP: Record<SeasonId, SeasonMeta> = SEASON_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SeasonId, SeasonMeta>
);

export const OCCASION_LABEL_MAP: Record<OccasionId, OccasionMeta> =
  OCCASION_OPTIONS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<OccasionId, OccasionMeta>
  );

export const DENIM_SUBCATEGORY_LABELS: Record<
  DenimSubcategory,
  { en: string; ar: string }
> = {
  jeans: { en: 'Jeans / Trousers', ar: 'بناطيل جينز' },
  'denim-skirts': { en: 'Denim Skirts', ar: 'تنانير جينز' },
};

export const DENIM_CUTS: {
  id: DenimCutId;
  en: string;
  ar: string;
}[] = [
  { id: 'straight-leg', en: 'Straight-Leg', ar: 'Straight-Leg · مستقيم' },
  { id: 'skinny', en: 'Skinny', ar: 'Skinny · سكيني' },
  { id: 'wide-leg', en: 'Wide-Leg', ar: 'Wide-Leg · واسع' },
  { id: 'mom-jeans', en: 'Mom Jeans', ar: 'Mom Jeans · مام جينز' },
  { id: 'boyfriend', en: 'Boyfriend', ar: 'Boyfriend · بوي فريند' },
  { id: 'bootcut', en: 'Bootcut', ar: 'Bootcut · بوت كت' },
  { id: 'flare', en: 'Flare', ar: 'Flare · فلير' },
  { id: 'baggy', en: 'Baggy', ar: 'Baggy · باغي' },
  { id: 'cropped', en: 'Cropped', ar: 'Cropped · كروبد' },
  { id: 'high-waisted', en: 'High-Waisted', ar: 'High-Waisted · خصر عالٍ' },
];

export interface CapsulePiece {
  id: string;
  code: string;
  name: string;
  arabicName: string;
  price: number;
  category: Exclude<CategoryFilter, 'All'>;
  fabricType: Exclude<FabricType, 'all'>;
  denimSubcategory?: DenimSubcategory;
  denimCut?: DenimCutId;
  fabricTrouserType?: FabricTrouserType;
  topSubcategory?: TopsSubcategory;
  coatSubcategory?: CoatSubcategory;
  season?: SeasonId;
  occasion?: OccasionId;
  availableSizes?: SizeLabel[];
  sizeQuantities?: Partial<Record<SizeLabel, number>>;
  totalProducedUnits?: number;
  tagline: string;
  arabicTagline: string;
  image?: string;
  imageAlt: string;
  arabicImageAlt: string;
  atelierPlate?: 'belgravia' | 'solace';
  defaultColor: ColorId;
  availableColors: ColorId[];
  specs: FabricSpecs;
  arabicSpecs: FabricSpecs;
}

export function getPieceSeasonTags(piece: CapsulePiece): SeasonId[] {
  if (piece.season) {
    return [piece.season];
  }
  const tags: SeasonId[] = ['winter'];
  if (
    piece.category === 'Denim' ||
    piece.coatSubcategory === 'trench-coats' ||
    piece.coatSubcategory === 'tailored-blazers' ||
    piece.coatSubcategory === 'leather-moto-jackets' ||
    piece.coatSubcategory === 'bomber-jackets' ||
    piece.topSubcategory === 'button-down-shirts' ||
    piece.topSubcategory === 'cardigans' ||
    piece.topSubcategory === 'turtleneck-tops' ||
    piece.fabricTrouserType === 'heavy-gabardine' ||
    piece.fabricTrouserType === 'heavy-crepe' ||
    piece.id === 'provence-tailored-blazer' ||
    piece.id === 'mayfair-wide-trousers' ||
    piece.id === 'belgravia-bootcut-trousers'
  ) {
    tags.push('autumn');
  }
  if (
    piece.category === 'Skirts' ||
    piece.topSubcategory === 'satin-silk-blouses' ||
    piece.topSubcategory === 'button-down-shirts' ||
    piece.topSubcategory === 'puff-sleeve-blouses' ||
    piece.coatSubcategory === 'trench-coats' ||
    piece.id === 'lumiere-silk-blouse' ||
    piece.id === 'elan-pleated-skirt' ||
    piece.denimSubcategory === 'denim-skirts'
  ) {
    tags.push('spring');
  }
  if (
    piece.category === 'Skirts' ||
    piece.topSubcategory === 'satin-silk-blouses' ||
    piece.id === 'lumiere-silk-blouse' ||
    piece.id === 'elan-pleated-skirt'
  ) {
    tags.push('summer');
  }
  return tags;
}

export function getPieceOccasionTags(piece: CapsulePiece): OccasionId[] {
  if (piece.occasion) {
    return [piece.occasion];
  }

  const tags = new Set<OccasionId>();

  if (
    piece.fabricTrouserType === 'velvet' ||
    piece.topSubcategory === 'satin-silk-blouses' ||
    piece.topSubcategory === 'puff-sleeve-blouses' ||
    piece.coatSubcategory === 'leather-moto-jackets' ||
    piece.coatSubcategory === 'faux-fur-teddy-coats' ||
    piece.category === 'Dresses' ||
    piece.category === 'Skirts' ||
    piece.id === 'lumiere-silk-blouse' ||
    piece.id === 'elan-pleated-skirt'
  ) {
    tags.add('evening');
  }

  if (
    piece.coatSubcategory === 'wool-overcoats' ||
    piece.coatSubcategory === 'trench-coats' ||
    piece.coatSubcategory === 'tailored-blazers' ||
    piece.fabricTrouserType === 'wool' ||
    piece.fabricTrouserType === 'tweed' ||
    piece.fabricTrouserType === 'heavy-gabardine' ||
    piece.fabricTrouserType === 'heavy-crepe' ||
    piece.topSubcategory === 'button-down-shirts' ||
    piece.topSubcategory === 'turtleneck-tops' ||
    piece.topSubcategory === 'cashmere-pullovers' ||
    piece.id === 'kensington-wool-coat' ||
    piece.id === 'provence-tailored-blazer' ||
    piece.id === 'mayfair-wide-trousers' ||
    piece.id === 'belgravia-bootcut-trousers' ||
    piece.id === 'lumiere-silk-blouse' ||
    piece.denimCut === 'straight-leg' ||
    piece.denimCut === 'high-waisted' ||
    piece.id === 'denim-skirt-pleated-indigo'
  ) {
    tags.add('work');
  }

  if (
    piece.category === 'Denim' ||
    piece.category === 'Pajamas & Loungewear' ||
    piece.fabricTrouserType === 'corduroy' ||
    piece.fabricTrouserType === 'brushed-denim' ||
    piece.fabricTrouserType === 'flannel' ||
    piece.fabricTrouserType === 'faux-leather' ||
    piece.topSubcategory === 'knit-sweaters' ||
    piece.topSubcategory === 'cardigans' ||
    piece.topSubcategory === 'oversized-sweaters' ||
    piece.topSubcategory === 'winter-bodysuits' ||
    piece.topSubcategory === 'sweatshirts-hoodies' ||
    piece.coatSubcategory === 'puffer-jackets' ||
    piece.coatSubcategory === 'sherpa-denim-jackets' ||
    piece.coatSubcategory === 'quilted-jackets' ||
    piece.coatSubcategory === 'bomber-jackets' ||
    piece.id === 'solace-merino-knitwear'
  ) {
    tags.add('casual');
  }

  if (
    piece.coatSubcategory === 'capes-ponchos' ||
    piece.coatSubcategory === 'wool-overcoats' ||
    piece.fabricTrouserType === 'velvet' ||
    piece.fabricTrouserType === 'cashmere-blend' ||
    piece.topSubcategory === 'satin-silk-blouses' ||
    piece.topSubcategory === 'puff-sleeve-blouses' ||
    piece.category === 'Skirts' ||
    piece.category === 'Dresses' ||
    piece.category === "Women's Sets" ||
    piece.denimSubcategory === 'denim-skirts' ||
    piece.id === 'kensington-wool-coat' ||
    piece.id === 'mayfair-wide-trousers' ||
    piece.id === 'lumiere-silk-blouse' ||
    piece.id === 'elan-pleated-skirt'
  ) {
    tags.add('ramadan-eid');
  }

  if (
    (piece.category === 'Denim' && piece.denimSubcategory === 'jeans') ||
    piece.topSubcategory === 'button-down-shirts' ||
    piece.topSubcategory === 'turtleneck-tops' ||
    piece.topSubcategory === 'cardigans' ||
    piece.topSubcategory === 'oversized-sweaters' ||
    piece.topSubcategory === 'knit-sweaters' ||
    piece.topSubcategory === 'sweatshirts-hoodies' ||
    piece.coatSubcategory === 'trench-coats' ||
    piece.coatSubcategory === 'tailored-blazers' ||
    piece.coatSubcategory === 'sherpa-denim-jackets' ||
    piece.coatSubcategory === 'bomber-jackets' ||
    piece.fabricTrouserType === 'heavy-gabardine' ||
    piece.fabricTrouserType === 'brushed-denim' ||
    piece.id === 'provence-tailored-blazer'
  ) {
    tags.add('back-to-campus');
  }

  if (tags.size === 0) {
    tags.add('casual');
  }
  return Array.from(tags);
}

export function getPiecePrimarySeason(piece: CapsulePiece): SeasonId {
  return getPieceSeasonTags(piece)[0] ?? 'winter';
}

export function getPiecePrimaryOccasion(piece: CapsulePiece): OccasionId {
  return getPieceOccasionTags(piece)[0] ?? 'casual';
}

export interface CuratedLookItem {
  pieceId: string;
  colorId: ColorId;
}

export interface CuratedLook {
  id: string;
  number: string;
  arabicNumber: string;
  title: string;
  arabicTitle: string;
  subtitle: string;
  arabicSubtitle: string;
  image: string;
  imageAlt: string;
  arabicImageAlt: string;
  imagePosition?: string;
  items: CuratedLookItem[];
}

export const HERO_STOREFRONT_IMAGE = boutiqueStorefrontImg;
export const LUXURY_PACKAGING_IMAGE = luxuryPackagingImg;
export const HERO_LOOKBOOK_IMAGE = boutiqueStorefrontImg;

export const HOUSE_COLORS: ColorOption[] = [
  {
    id: 'midnight-navy',
    name: 'Midnight Navy',
    arabicName: 'أزرق كحلي داكن',
    hex: '#1B263B',
    isLight: false,
  },
  {
    id: 'pearl-silver',
    name: 'Pearl Silver',
    arabicName: 'فضي لؤلؤي',
    hex: '#C8CCD0',
    isLight: true,
  },
  {
    id: 'pastel-lavender',
    name: 'Pastel Lavender',
    arabicName: 'لافندر باستيل',
    hex: '#C8B6E2',
    isLight: true,
  },
  {
    id: 'pomegranate-burgundy',
    name: 'Pomegranate Burgundy',
    arabicName: 'عنابي رماني',
    hex: '#6D1D32',
    isLight: false,
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    arabicName: 'كريمي دافئ',
    hex: '#F2ECE1',
    isLight: true,
  },
  {
    id: 'warm-beige',
    name: 'Warm Beige',
    arabicName: 'بيج دافئ',
    hex: '#DFD2BE',
    isLight: true,
  },
  {
    id: 'icy-sky-blue',
    name: 'Icy Sky Blue',
    arabicName: 'أزرق سماوي ثلجي',
    hex: '#B6CBE0',
    isLight: true,
  },
  {
    id: 'olive',
    name: 'Olive',
    arabicName: 'زيتوني',
    hex: '#556046',
    isLight: false,
  },
  {
    id: 'chocolate-brown',
    name: 'Chocolate Brown',
    arabicName: 'بني شوكولاتة',
    hex: '#4A352A',
    isLight: false,
  },
  {
    id: 'dove-gray',
    name: 'Dove Gray',
    arabicName: 'رمادي حمامي',
    hex: '#9EA2A5',
    isLight: true,
  },
  {
    id: 'medium-blue',
    name: 'Medium Wash Blue',
    arabicName: 'أزرق متوسط',
    hex: '#4A77A8',
    isLight: false,
  },
  {
    id: 'obsidian-black',
    name: 'Jet Black',
    arabicName: 'أسود',
    hex: '#1F2024',
    isLight: false,
  },
  {
    id: 'deep-indigo',
    name: 'Deep Indigo',
    arabicName: 'أزرق غامق',
    hex: '#223656',
    isLight: false,
  },
  {
    id: 'charcoal-gray',
    name: 'Charcoal Gray',
    arabicName: 'رمادي فحمي',
    hex: '#4B4F56',
    isLight: false,
  },
];

export const COLOR_MAP: Record<ColorId, ColorOption> = HOUSE_COLORS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<ColorId, ColorOption>
);

export const SIZES: SizeLabel[] = ['XS', 'S', 'M', 'L', 'XL'];
export const ALL_SIZES: SizeLabel[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One Size'];

const PIECE_PALETTE_8: ColorId[] = [
  'midnight-navy',
  'pastel-lavender',
  'pomegranate-burgundy',
  'warm-cream',
  'olive',
  'chocolate-brown',
  'dove-gray',
  'icy-sky-blue',
];

export const CAPSULE_PIECES: CapsulePiece[] = [
  {
    id: 'kensington-wool-coat',
    code: 'LF-WL-OVC-NY-01-M',
    name: 'The Kensington Wool Coat',
    arabicName: 'معطف كينسينغتون الصوفي',
    price: 185,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'wool-overcoats',
    tagline:
      'Architectural double-faced overcoat with hand-finished notched lapels.',
    arabicTagline:
      'معطف طويل بتصميم معماري مزدوج الوجه مع ياقة مقطوعة مشغولة يدوياً.',
    image: kensingtonWoolCoatImg,
    imageAlt:
      'The Kensington Wool Coat in Midnight Navy tailored double-faced wool',
    arabicImageAlt:
      'معطف كينسينغتون الصوفي بلون أزرق كحلي داكن من الصوف المزدوج المفصّل',
    defaultColor: 'midnight-navy',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Double-Faced Australian Merino Wool',
      weight: '540 gsm · Brushed double-weave',
      origin: 'Woven in Biella, Italy',
      construction:
        'Hand-felled blind seams, horn buttons, Bemberg cupro sleeve lining',
      care: 'Specialist dry clean · Store on wide cedar hanger',
    },
    arabicSpecs: {
      composition: '100% صوف ميرينو أسترالي مزدوج الوجه',
      weight: '540 جم/م² · نسيج مزدوج ممشط',
      origin: 'منسوج في بييلا، إيطاليا',
      construction:
        'درزات مخفية مشغولة يدوياً، أزرار قرن طبيعية، بطانة أكمام بيمبرج كوبرو',
      care: 'تنظيف جاف متخصص · يُحفظ على علاقة أرز عريضة',
    },
  },
  {
    id: 'provence-tailored-blazer',
    code: 'LF-WL-BLZ-GR-02-M',
    name: 'The Provence Tailored Blazer',
    arabicName: 'بليزر بروفانس المفصّل',
    price: 135,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'tailored-blazers',
    tagline: 'Single-breasted waisted silhouette with softly roped shoulders.',
    arabicTagline: 'قصة محددة الخصر بصف أزرار واحد وأكتاف ناعمة الانسياب.',
    image: provenceTailoredBlazerImg,
    imageAlt:
      'The Provence Tailored Blazer in Dove Gray virgin wool gabardine',
    arabicImageAlt:
      'بليزر بروفانس المفصّل بلون رمادي حمامي من غاباردين الصوف البكر',
    defaultColor: 'dove-gray',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Super 120s Virgin Wool Gabardine',
      weight: '290 gsm · All-season twill',
      origin: 'Milled in Vicenza, Italy',
      construction:
        'Floating half-canvas chest, antique bronze-gold buttons, silk lining',
      care: 'Dry clean · Gentle steam between wears',
    },
    arabicSpecs: {
      composition: '100% صوف بكر غاباردين سوبر 120',
      weight: '290 جم/م² · نسيج تويل لجميع الفصول',
      origin: 'محاك في فيتشنزا، إيطاليا',
      construction:
        'حشوة صدر نصف كانفاس مرنة، أزرار برونزية ذهبية عتيقة، بطانة حريرية',
      care: 'تنظيف جاف · كي بالبخار اللطيف بين الارتداءات',
    },
  },
  {
    id: 'mayfair-wide-trousers',
    code: 'LF-FB-WD-BR-01-M',
    name: 'The Mayfair Wide-Leg Trousers',
    arabicName: 'بنطلون مايفير واسع الساق',
    price: 95,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    tagline: 'High-rise full-length trouser with crisp double front pleats.',
    arabicTagline: 'بنطلون بخصر عالٍ وطول كامل مع كسرات أمامية مزدوجة أنيقة.',
    image: mayfairWideTrousersImg,
    imageAlt:
      'The Mayfair Wide-Leg Trousers in Chocolate Brown tailored wool-crepe',
    arabicImageAlt:
      'بنطلون مايفير واسع الساق بلون بني شوكولاتة من كريب الصوف المفصّل',
    defaultColor: 'chocolate-brown',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '98% Virgin Wool Crepe, 2% Elastane',
      weight: '260 gsm · Fluid high-twist drape',
      origin: 'Woven in Como, Italy',
      construction:
        'Extended French bearer waistband, knee-length silk-blend twill lining',
      care: 'Dry clean or cool steam · Hang from hem clamps',
    },
    arabicSpecs: {
      composition: '98% كريب صوف بكر، 2% إيلاستان',
      weight: '260 جم/م² · انسيابية عالية الالتواء',
      origin: 'منسوج في كومو، إيطاليا',
      construction:
        'حزام خصر فرنسي ممتد، بطانة تويل حريرية حتى الركبة',
      care: 'تنظيف جاف أو بخار بارد · يُعلق من مشابك الحافة',
    },
  },
  {
    id: 'belgravia-bootcut-trousers',
    code: 'LF-FB-BTC-BG-02-M',
    name: 'The Belgravia Bootcut Trousers',
    arabicName: 'بنطلون بلغرافيا بقصة بوت كت',
    price: 95,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    tagline:
      'Elongated slim-thigh cut with a subtle architectural flare from the knee.',
    arabicTagline:
      'قصة ممشوقة عند الفخذ تتسع برقة معمارية انطلاقاً من الركبة.',
    imageAlt:
      'The Belgravia Bootcut Trousers atelier tailoring pattern and swatch',
    arabicImageAlt:
      'رسم تفصيلي وعيّنة قماش لبنطلون بلغرافيا بقصة بوت كت من الأتيليه',
    image: fabricGabardineCrepeImg,
    atelierPlate: 'belgravia',
    defaultColor: 'warm-beige',
    availableColors: [
      'warm-beige',
      'midnight-navy',
      'chocolate-brown',
      'olive',
      'pomegranate-burgundy',
      'dove-gray',
      'warm-cream',
      'icy-sky-blue',
    ],
    specs: {
      composition: '96% Italian Cavalry Twill Wool, 4% Elastane',
      weight: '310 gsm · High-recovery diagonal rib',
      origin: 'Milled in Tuscany, Italy',
      construction:
        'Contoured mid-high rise, concealed hook-and-bar closure, blind hem',
      care: 'Dry clean recommended · Low press inside out',
    },
    arabicSpecs: {
      composition: '96% صوف كافالري تويل إيطالي، 4% إيلاستان',
      weight: '310 جم/م² · نسيج قطري مرن عالي الثبات',
      origin: 'محاك في توسكانا، إيطاليا',
      construction:
        'خصر متوسط الارتفاع منحوت، إغلاق مخفي بخطاف، حاشية مخفية',
      care: 'يُنصح بالتنظيف الجاف · كي من الداخل بحرارة منخفضة',
    },
  },
  {
    id: 'elan-pleated-skirt',
    code: 'LF-SKT-PLT-LV-01-M',
    name: 'The Élan Pleated Midi Skirt',
    arabicName: 'تنورة إيلان ميدي بكسرات',
    price: 90,
    category: 'Skirts',
    fabricType: 'silk',
    tagline:
      'Sunburst knife pleats engineered to hold crisp motion from morning to dusk.',
    arabicTagline:
      'كسرات شمسية دقيقة مصممة لتحافظ على انسيابيتها من الصباح حتى المساء.',
    image: elanPleatedSkirtImg,
    imageAlt:
      'The Élan Pleated Midi Skirt in Pastel Lavender fluid knife-pleated satin-silk',
    arabicImageAlt:
      'تنورة إيلان ميدي بكسرات بلون لافندر باستيل من الحرير والساتان المنسدل',
    defaultColor: 'pastel-lavender',
    availableColors: [
      'pastel-lavender',
      'pearl-silver',
      'midnight-navy',
      'pomegranate-burgundy',
      'warm-cream',
      'olive',
      'chocolate-brown',
      'icy-sky-blue',
    ],
    specs: {
      composition: '75% Mulberry Silk Georgette, 25% Fine Merino',
      weight: '165 gsm · Permanent heat-set micro-pleat',
      origin: 'Pleated in Lyon, France',
      construction:
        'Grosgrain interior waist ribbon, invisible side zip, full crêpe lining',
      care: 'Cool dry clean · Store hanging unobstructed',
    },
    arabicSpecs: {
      composition: '75% جورجيت حرير التوت، 25% صوف ميرينو ناعم',
      weight: '165 جم/م² · كسرات دقيقة مثبّتة حرارياً',
      origin: 'مُكسّرة في ليون، فرنسا',
      construction:
        'شريط خصر داخلي من الجروغران، سحّاب جانبي مخفي، بطانة كريب كاملة',
      care: 'تنظيف جاف بارد · تُحفظ معلّقة بحرية',
    },
  },
  {
    id: 'lumiere-silk-blouse',
    code: 'LF-SH-SAT-CR-01-M',
    name: 'The Lumière Silk-Satin Blouse',
    arabicName: 'بلوزة لوميير حرير ساتان',
    price: 85,
    category: 'Shirts & Blouses',
    fabricType: 'silk',
    tagline:
      'Liquid-drape shirt with French cuffs and concealed placket detailing.',
    arabicTagline:
      'قميص حريري بانسيابية سائلة مع أكمام فرنسية وأزرار مخفية متقنة.',
    image: lumiereSilkBlouseImg,
    imageAlt:
      'The Lumière Silk-Satin Blouse in Warm Cream mulberry silk with mother-of-pearl buttons',
    arabicImageAlt:
      'بلوزة لوميير حرير ساتان بلون كريمي دافئ من حرير التوت مع أزرار عرق اللؤلؤ',
    defaultColor: 'warm-cream',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% 6A Grade Mulberry Silk Satin',
      weight: '19 momme · Double-faced matte/lustre finish',
      origin: 'Woven in Como, Italy',
      construction:
        'Single-needle French seams, Australian mother-of-pearl buttons',
      care: 'Cold hand wash with silk detergent or dry clean',
    },
    arabicSpecs: {
      composition: '100% حرير التوت ساتان درجة 6A',
      weight: '19 موم · وجهان بلمعة حريرية ونعومة مطفية',
      origin: 'منسوج في كومو، إيطاليا',
      construction:
        'درزات فرنسية بإبرة واحدة، أزرار من عرق اللؤلؤ الأسترالي',
      care: 'غسل يدوي بارد بمنظف الحرير أو تنظيف جاف',
    },
  },
  {
    id: 'solace-merino-knitwear',
    code: 'LF-TP-KNT-OL-01-M',
    name: 'The Solace Merino Knitwear',
    arabicName: 'كنزة سولاس من صوف الميرينو',
    price: 75,
    category: 'Capsule Editions',
    fabricType: 'merino',
    tagline:
      'Featherlight fine-gauge crewneck crafted for effortless layering.',
    arabicTagline:
      'كنزة فائقة الخفة بحياكة دقيقة وياقة مستديرة مثالية للتنسيق الطبقي.',
    imageAlt:
      'The Solace Merino Knitwear atelier flat-sketch and superfine knit swatch',
    arabicImageAlt:
      'رسم تفصيلي وعيّنة حياكة لكنزة سولاس من صوف الميرينو الفائق النعومة',
    image: topCashmereCrewneckImg,
    atelierPlate: 'solace',
    defaultColor: 'olive',
    availableColors: PIECE_PALETTE_8,
    specs: {
      composition: '100% Extrafine Zegna Baruffa Merino Wool',
      weight: '17.5 micron · 12-gauge jersey stitch',
      origin: 'Spun in Piedmont, Italy',
      construction:
        'Fully-fashioned saddle shoulders, hand-linked ribbed collar and cuffs',
      care: 'Cool hand wash · Reshape and dry flat on towel',
    },
    arabicSpecs: {
      composition: '100% صوف ميرينو زينيا باروفا فائق النعومة',
      weight: '17.5 ميكرون · حياكة جيرسيه عيار 12',
      origin: 'مغزول في بيدمونت، إيطاليا',
      construction:
        'أكتاف متصلة مفصّلة، ياقة وأساور مضلعة موصولة يدوياً',
      care: 'غسل يدوي بارد · تُفرد لتجف أفقياً على منشفة',
    },
  },
];

export const CURATED_LOOKS: CuratedLook[] = [
  {
    id: 'look-1',
    number: 'Look 01',
    arabicNumber: 'الإطلالة 01',
    title: 'Midnight Navy & Pearl Silver',
    arabicTitle: 'الأزرق الكحلي والفضي اللؤلؤي',
    subtitle:
      'Structured double-faced tailoring layered over luminous ivory silk and fluid pearl-silver pleats.',
    arabicSubtitle:
      'تفصيل معماري مزدوج الوجه ينسدل فوق حرير عاجي متلألئ وتنورة بكسرات فضية لؤلؤية ناعمة.',
    image: look01NavySilverImg,
    imageAlt:
      'Look 01: Midnight Navy Kensington Wool Coat with Warm Cream silk blouse and Pearl Silver pleated midi skirt',
    arabicImageAlt:
      'الإطلالة 01: معطف كينسينغتون الصوفي بالكحلي الداكن مع بلوزة حرير كريمي وتنورة بكسرات فضي لؤلؤي',
    imagePosition: 'center 18%',
    items: [
      { pieceId: 'kensington-wool-coat', colorId: 'midnight-navy' },
      { pieceId: 'lumiere-silk-blouse', colorId: 'warm-cream' },
      { pieceId: 'elan-pleated-skirt', colorId: 'pearl-silver' },
    ],
  },
  {
    id: 'look-2',
    number: 'Look 02',
    arabicNumber: 'الإطلالة 02',
    title: 'Pomegranate Burgundy & Warm Beige Bootcut',
    arabicTitle: 'العنابي الرماني والبيج الدافئ',
    subtitle:
      'Rich jewel-toned 19-momme mulberry silk paired with architectural warm beige cavalry twill trousers.',
    arabicSubtitle:
      'حرير التوت الفاخر بوزن 19 موم بلون عنابي عميق منسّق مع بنطلون كافالري تويل بالبيج الدافئ.',
    image: look02BurgundyBeigeImg,
    imageAlt:
      'Look 02: Pomegranate Burgundy silk blouse tucked into Warm Beige Belgravia Bootcut Trousers',
    arabicImageAlt:
      'الإطلالة 02: بلوزة حرير بلون عنابي رماني مع بنطلون بلغرافيا بقصة بوت كت بلون بيج دافئ',
    imagePosition: 'center 18%',
    items: [
      { pieceId: 'lumiere-silk-blouse', colorId: 'pomegranate-burgundy' },
      { pieceId: 'belgravia-bootcut-trousers', colorId: 'warm-beige' },
    ],
  },
  {
    id: 'look-3',
    number: 'Look 03',
    arabicNumber: 'الإطلالة 03',
    title: 'Icy Sky Blue Blazer with Navy & Cream',
    arabicTitle: 'بليزر السماوي الثلجي مع الكحلي والكريمي',
    subtitle:
      'Crisp pastel tailoring balanced by warm cream silk and deep midnight navy wide-leg drape.',
    arabicSubtitle:
      'تفصيل باستيل ناعم يتوازن مع بلوزة حرير كريمي دافئ وبنطلون واسع الساق بالكحلي الداكن.',
    image: look03SkyblueBlazerImg,
    imageAlt:
      'Look 03: Icy Sky Blue Provence Tailored Blazer worn with Warm Cream silk blouse and Midnight Navy wide-leg trousers',
    arabicImageAlt:
      'الإطلالة 03: بليزر بروفانس بالسماوي الثلجي مع بلوزة حرير كريمي وبنطلون مايفير واسع الساق بالكحلي الداكن',
    imagePosition: 'left center',
    items: [
      { pieceId: 'provence-tailored-blazer', colorId: 'icy-sky-blue' },
      { pieceId: 'lumiere-silk-blouse', colorId: 'warm-cream' },
      { pieceId: 'mayfair-wide-trousers', colorId: 'midnight-navy' },
    ],
  },
  {
    id: 'look-4',
    number: 'Look 04',
    arabicNumber: 'الإطلالة 04',
    title: 'Olive Knit & Chocolate Brown',
    arabicTitle: 'التريكو الزيتوني والبني الشوكولاتة',
    subtitle:
      'Earthy tonal harmony uniting featherlight extrafine merino knitwear with espresso wool-crepe tailoring.',
    arabicSubtitle:
      'تناغم ترابي دافئ يجمع بين كنزة الميرينو الفائقة الخفة وبنطلون كريب الصوف بلون الشوكولاتة.',
    image: look04OliveChocolateImg,
    imageAlt:
      'Look 04: Olive Solace Merino Knitwear paired with Chocolate Brown Mayfair Wide-Leg Trousers',
    arabicImageAlt:
      'الإطلالة 04: كنزة سولاس الزيتونية من صوف الميرينو مع بنطلون مايفير واسع الساق بالبني الشوكولاتة',
    imagePosition: 'center 20%',
    items: [
      { pieceId: 'solace-merino-knitwear', colorId: 'olive' },
      { pieceId: 'mayfair-wide-trousers', colorId: 'chocolate-brown' },
    ],
  },
];

export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING_FEE = 12;

export function getBundleDiscountRate(totalQty: number): number {
  if (totalQty >= 4) return 0.2;
  if (totalQty === 3) return 0.15;
  if (totalQty === 2) return 0.1;
  return 0;
}
