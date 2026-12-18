import fabricWoolFlannelImg from '../assets/images/fabric_wool_flannel_trousers_1796639706854.jpg';
import fabricCorduroyImg from '../assets/images/fabric_corduroy_trousers_1796639707333.jpg';
import fabricVelvetImg from '../assets/images/fabric_velvet_trousers_1796639707333.jpg';
import fabricLeatherImg from '../assets/images/fabric_leather_trousers_1796639708241.jpg';
import fabricTweedCashmereImg from '../assets/images/fabric_tweed_cashmere_trousers_1796639707806.jpg';
import fabricGabardineCrepeImg from '../assets/images/fabric_gabardine_crepe_trousers_1796639709312.jpg';
import brushedDenimImg from '../assets/images/denim_straight_wide_jeans_1796638316662.jpg';
import mayfairWideTrousersImg from '../assets/images/mayfair_wide_trousers_1795958848543.jpg';
import { CapsulePiece, ColorId, FabricSpecs } from './capsule';

const WINTER_TAILORING_SHADES: ColorId[] = [
  'chocolate-brown',
  'charcoal-gray',
  'obsidian-black',
  'warm-beige',
  'warm-cream',
  'midnight-navy',
];

const VELVET_SHADES: ColorId[] = [
  'pomegranate-burgundy',
  'midnight-navy',
  'obsidian-black',
  'chocolate-brown',
  'olive',
];

const DENIM_WINTER_SHADES: ColorId[] = [
  'deep-indigo',
  'midnight-navy',
  'obsidian-black',
  'charcoal-gray',
  'medium-blue',
];

function buildFabricSpecs(
  enComp: string,
  arComp: string,
  enWeight: string,
  arWeight: string,
  enDetail: string,
  arDetail: string,
  enCare = 'Dry clean or cold gentle wash inside out',
  arCare = 'تنظيف جاف أو غسيل بارد مقلوب بلطف'
): { specs: FabricSpecs; arabicSpecs: FabricSpecs } {
  return {
    specs: {
      composition: enComp,
      weight: enWeight,
      origin: 'Lavender Fields Winter Tailoring Atelier',
      construction: enDetail,
      care: enCare,
    },
    arabicSpecs: {
      composition: arComp,
      weight: arWeight,
      origin: 'أتيليه لافندر فيلدز للأقمشة الشتوية',
      construction: arDetail,
      care: arCare,
    },
  };
}

export const FABRIC_TROUSERS_CATALOG: CapsulePiece[] = [
  {
    id: 'fab-wool-straight-wl01',
    code: 'LF-FB-STR-BG-01-M',
    name: 'Classic Straight-Leg Wool Trousers',
    arabicName: 'بنطال جوخ كلاسيكي بقصة مستقيمة',
    price: 45,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    fabricTrouserType: 'wool',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Unmatched winter warmth with quiet elegance. Tailored luxury wool in a clean straight cut for lengthening grace at work and warm winter occasions.',
    arabicTagline:
      'دفء الشتاء بأناقة لا تضاهى. بنطال جوخ فاخر بقصة مستقيمة تمنحكِ طولاً وانسيابية، مثالي لإطلالات العمل والمناسبات الشتوية الدافئة.',
    image: fabricWoolFlannelImg,
    imageAlt: 'Classic Straight-Leg Wool Trousers in warm camel and charcoal wool',
    arabicImageAlt: 'بنطال جوخ كلاسيكي بقصة مستقيمة بلون دافئ وأنيق',
    defaultColor: 'warm-beige',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '100% Brushed Winter Wool Broadcloth',
      '100% جوخ شتوي فاخر نوع أول',
      '420 gsm · Warm insulated weave',
      '420 جم/م² · نسيج شتوي دافئ',
      'Full silk-blend knee lining with lengthening straight-leg drape',
      'بطانة داخلية ناعمة مع قصة مستقيمة تمنح طولاً وانسيابية'
    ),
  },
  {
    id: 'fab-corduroy-wide-cr01',
    code: 'LF-FB-WD-BR-02-M',
    name: 'High-Waisted Wide-Leg Corduroy Pants',
    arabicName: 'بنطال مخمل مضلع عريض بخصر عالٍ',
    price: 38,
    category: 'Fabric Trousers',
    fabricType: 'merino',
    fabricTrouserType: 'corduroy',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'A winter essential blending plush softness with everyday ease. Crafted from luxury wide-wale corduroy for a relaxed, modern silhouette all day.',
    arabicTagline:
      'قطعة شتوية أساسية تجمع بين النعومة والعملية. مصنوع من المخمل المضلع الفاخر بخطوط بارزة وقصة مريحة تمنحكِ إطلالة عصرية دافئة طوال اليوم.',
    image: fabricCorduroyImg,
    imageAlt: 'High-Waisted Wide-Leg Corduroy Pants with crisp vertical ribbed texture',
    arabicImageAlt: 'بنطال مخمل مضلع عريض بخصر عالٍ وخطوط طولية بارزة',
    defaultColor: 'chocolate-brown',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '98% Cotton Wide-Wale Corduroy, 2% Elastane',
      '98% قطن مخمل مضلع عريض، 2% إيلاستان',
      '390 gsm · Deep vertical wale pile',
      '390 جم/م² · تضليع طولي بارز ودافئ',
      'High-waisted wide-leg cut with soft brushed inner waistband',
      'خصر عالٍ وقصة واسعة مريحة مع حزام خصر مبطن'
    ),
  },
  {
    id: 'fab-leather-relaxed-fl01',
    code: 'LF-FB-RLX-BK-03-M',
    name: 'Luxe Relaxed-Fit Faux Leather Trousers',
    arabicName: 'بنطال جلد فاخر بقصة مريحة',
    price: 42,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    fabricTrouserType: 'faux-leather',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'A bold, wind-resistant winter statement. Butter-soft matte leather with a subtle sheen and soft lining for effortless pairing with wool knits.',
    arabicTagline:
      'لإطلالة شتوية جريئة ومقاومة للرياح. جلد ناعم بلمعة هادئة ومبطن من الداخل لراحة مثالية، يسهل تنسيقه مع الكنزات الصوفية لإطلالة مسائية أنيقة.',
    image: fabricLeatherImg,
    imageAlt: 'Luxe Relaxed-Fit Faux Leather Trousers with subtle matte sheen',
    arabicImageAlt: 'بنطال جلد فاخر بقصة مريحة مبطن من الداخل ومقاوم للرياح',
    defaultColor: 'obsidian-black',
    availableColors: [
      'obsidian-black',
      'chocolate-brown',
      'pomegranate-burgundy',
      'olive',
    ],
    ...buildFabricSpecs(
      '100% Butter-Soft Vegan Eco-Leather with Warm Lining',
      '100% جلد فاخر بلمعة هادئة ومبطن من الداخل',
      '380 gsm · Windproof fleece-backed',
      '380 جم/م² · مقاوم للرياح والبرودة',
      'Relaxed tailored fit with brushed thermal interior lining',
      'قصة مريحة مبطنة من الداخل للتدفئة وسهولة التنسيق'
    ),
  },
  {
    id: 'fab-gabardine-pleated-gb01',
    code: 'LF-FB-PLT-GR-04-M',
    name: 'Tailored Heavy Gabardine Pleated Trousers',
    arabicName: 'بنطال جبردين شتوي عملي بكسرات أمامية',
    price: 39,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    fabricTrouserType: 'heavy-gabardine',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tagline:
      'Durable heavy gabardine engineered to hold sharp tailored lines all day. Mid-rise construction with subtle front pleats for refined daily wear.',
    arabicTagline:
      'قماش جبردين سميك ومتين يحافظ على ثبات القصة وأناقتها طوال اليوم. تصميم عملي بخصر متوسط وكسرات أمامية ناعمة تناسب الاستخدام اليومي الراقي.',
    image: fabricGabardineCrepeImg,
    imageAlt: 'Tailored Heavy Gabardine Pleated Trousers in warm stone gray',
    arabicImageAlt: 'بنطال جبردين شتوي عملي بكسرات أمامية وقصة ثابتة',
    defaultColor: 'dove-gray',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '96% High-Density Cotton-Wool Gabardine, 4% Stretch',
      '96% جبردين شتوي سميك عالي الكثافة، 4% مرونة مريحة',
      '360 gsm · Compact architectural twill',
      '360 جم/م² · نسيج متين يحافظ على ثبات القصة',
      'Mid-rise tailored waist with soft front pleats and crisp drape',
      'خصر متوسط عملي مع كسرات أمامية ناعمة للاستخدام اليومي'
    ),
  },
  {
    id: 'fab-velvet-palazzo-vl01',
    code: 'LF-FB-PAL-BGND-05-M',
    name: 'Fluid Evening Velvet Palazzo Pants',
    arabicName: 'بنطال مخمل ناعم انسيابي للسهرات',
    price: 44,
    category: 'Fabric Trousers',
    fabricType: 'silk',
    fabricTrouserType: 'velvet',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Lustrous silk-touch velvet cut in a sweeping palazzo silhouette. Crafted for winter soirées and refined evening occasions with total comfort.',
    arabicTagline:
      'فخامة المخمل الحريري في تصميم واسع وانسيابي. قطعة مثالية للسهرات والمناسبات الشتوية، تمنحكِ حضوراً لافتاً وراحة تامة.',
    image: fabricVelvetImg,
    imageAlt: 'Fluid Evening Velvet Palazzo Pants with silk-soft lustrous drape',
    arabicImageAlt: 'بنطال مخمل ناعم انسيابي للسهرات بلون فاخر وملمس حريري',
    defaultColor: 'pomegranate-burgundy',
    availableColors: VELVET_SHADES,
    ...buildFabricSpecs(
      '82% Viscose, 18% Mulberry Silk Velvet',
      '82% فيسكوز، 18% حرير مخمل ناعم',
      '340 gsm · High-lustre silk pile',
      '340 جم/م² · وبر مخمل حريري فاخر',
      'Fluid palazzo wide leg with concealed side zip',
      'تصميم بالازو واسع وانسيابي للسهرات مع سحاب جانبي مخفي'
    ),
  },
  {
    id: 'fab-tweed-tailored-tw01',
    code: 'LF-FB-TWD-OL-06-M',
    name: 'Classic Tailored Winter Tweed Trousers',
    arabicName: 'بنطال تويد كلاسيكي بنقشة شتوية راقية',
    price: 46,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    fabricTrouserType: 'tweed',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'European heritage tailoring in one timeless piece. Richly woven winter tweed blending warmth and poise, tailored to pair with blazers or coats.',
    arabicTagline:
      'أناقة الكلاسيكيات الأوروبية في قطعة واحدة. نسيج تويد محبوك بعناية يجمع بين الدفء والفخامة، مثالي للتنسيق مع البليزر أو المعاطف الشتوية.',
    image: fabricTweedCashmereImg,
    imageAlt: 'Classic Tailored Winter Tweed Trousers with refined woven pattern',
    arabicImageAlt: 'بنطال تويد كلاسيكي بنقشة شتوية راقية محبوك بعناية',
    defaultColor: 'olive',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '75% Virgin Wool, 25% Heritage Bouclé Tweed',
      '75% صوف بكر، 25% خيوط تويد كلاسيكية محبوكة',
      '400 gsm · Classic winter herringbone weave',
      '400 جم/م² · نقشة تويد شتوية راقية',
      'Full silk-twill interior lining with crisp tailored finish',
      'بطانة كاملة ناعمة لتنسيق أنيق مع البليزر أو المعاطف الشتوية'
    ),
  },
  {
    id: 'fab-cashmere-blend-trouser',
    code: 'LF-FB-CSH-CR-07-M',
    name: 'Ivory Cashmere-Blend Luxe Trousers',
    arabicName: 'بنطلون كشمير مخلوط فائق النعومة',
    price: 52,
    category: 'Fabric Trousers',
    fabricType: 'merino',
    fabricTrouserType: 'cashmere-blend',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Cloud-soft lightweight cashmere-merino trousers delivering exceptional winter insulation.',
    arabicTagline:
      'ناعم جداً وخفيف مع تدفئة عالية، مصمم ليمنحكِ فخامة هادئة طوال موسم الشتاء.',
    image: fabricTweedCashmereImg,
    imageAlt: 'Soft warm cream cashmere-blend winter tailored trousers',
    arabicImageAlt: 'بنطلون كشمير مخلوط كريمي دافئ وناعم جداً',
    defaultColor: 'warm-cream',
    availableColors: [
      'warm-cream',
      'warm-beige',
      'dove-gray',
      'charcoal-gray',
      'obsidian-black',
    ],
    ...buildFabricSpecs(
      '30% Mongolian Cashmere, 70% Extra-Fine Merino Wool',
      '30% كشمير منغولي، 70% صوف ميرينو ناعم',
      '330 gsm · Featherlight thermal loft',
      '330 جم/م² · خفة فائقة وتدفئة عالية',
      'Extended French waistband with invisible horn buttons',
      'حزام خصر فرنسي انسيابي مع تشطيب يدوي مريح'
    ),
  },
  {
    id: 'fab-brushed-denim-winter-trouser',
    code: 'LF-FB-BDN-DI-08-M',
    name: 'Brushed Heavyweight Winter Denim Trousers',
    arabicName: 'بنطلون دنيم شتوي مبطن دافئ',
    price: 37,
    category: 'Fabric Trousers',
    fabricType: 'virgin-wool',
    fabricTrouserType: 'brushed-denim',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      '14 oz heavyweight winter denim with a soft thermal brushed interior for cold mornings.',
    arabicTagline:
      'جينز سميك مخصص لأجواء الشتاء ببطانة داخلية ممشطة تمنح دفئاً مثالياً.',
    image: brushedDenimImg,
    imageAlt: 'Heavyweight winter brushed indigo denim trousers',
    arabicImageAlt: 'بنطلون دنيم شتوي مبطن باللون النيلي الداكن',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_WINTER_SHADES,
    ...buildFabricSpecs(
      '98% Heavyweight Combed Denim with Thermal Brushed Interior, 2% Elastane',
      '98% دنيم شتوي ثقيل مبطن من الداخل، 2% إيلاستان مريح',
      '14.0 oz · Cold-weather fleece-brushed back',
      '14 أونصة · وجه داخلي مبطن للتدفئة الشتوية',
      'Tailored trouser pockets with bronze rivets and double topstitching',
      'درزات مزدوجة متينة مع أزرار برونزية دافئة'
    ),
  },
  {
    id: 'fab-heavy-crepe-office-trouser',
    code: 'LF-FB-CRP-BR-09-M',
    name: 'Fluid Heavy Winter Crepe Trousers',
    arabicName: 'بنطلون كريب شتوي ثقيل انسيابي',
    price: 41,
    category: 'Fabric Trousers',
    fabricType: 'silk',
    fabricTrouserType: 'heavy-crepe',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Anti-crease heavyweight winter crepe with fluid movement tailored for office and evening elegance.',
    arabicTagline:
      'انسيابي، مقاوم للتجعد، وأنيق للعمل والمناسبات بقصة راقية تدوم مرتبة طوال اليوم.',
    image: mayfairWideTrousersImg,
    imageAlt: 'Tailored heavy winter crepe trousers in chocolate brown',
    arabicImageAlt: 'بنطلون كريب شتوي ثقيل انسيابي مقاوم للتجعد',
    defaultColor: 'chocolate-brown',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '95% High-Twist Heavy Winter Crepe, 5% Elastane',
      '95% كريب شتوي ثقيل عالي الالتواء، 5% إيلاستان',
      '350 gsm · Anti-crease weighted drape',
      '350 جم/م² · انسيابية ثقيلة مقاومة للتجعد',
      'Clean flat front with hidden hook-and-bar tailored closure',
      'واجهة أمامية ملساء مع مشبك خصر مخفي'
    ),
  },
  {
    id: 'fab-flannel-daily-trouser',
    code: 'LF-FB-FLN-GR-10-M',
    name: 'Brushed Wool Flannel Comfort Trousers',
    arabicName: 'بنطلون فلانيل صوفي ناعم للاستخدام اليومي',
    price: 40,
    category: 'Fabric Trousers',
    fabricType: 'merino',
    fabricTrouserType: 'flannel',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Ultra-soft brushed wool flannel trousers designed for warm, relaxed daily winter comfort.',
    arabicTagline:
      'ناعم الملمس ومريح جداً للاستخدام اليومي الدافئ بخفة وانسيابية مريحة.',
    image: fabricWoolFlannelImg,
    imageAlt: 'Soft brushed charcoal and camel wool flannel winter trousers',
    arabicImageAlt: 'بنطلون فلانيل صوفي ناعم ودافئ للاستخدام اليومي',
    defaultColor: 'charcoal-gray',
    availableColors: WINTER_TAILORING_SHADES,
    ...buildFabricSpecs(
      '100% Double-Brushed Carded Wool Flannel',
      '100% فلانيل صوفي ناعم ممشط على الوجهين',
      '370 gsm · Velvety brushed finish',
      '370 جم/م² · ملمس ناعم ودافئ',
      'Relaxed-fit pleated waist with side seam slant pockets',
      'قصة مريحة مع جيوب جانبية عميقة وخصر ناعم'
    ),
  },
];
