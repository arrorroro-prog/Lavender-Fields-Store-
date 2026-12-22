import coatWoolBeltedImg from '../assets/images/coat_wool_belted_1796642769554.jpg';
import coatClassicTrenchImg from '../assets/images/coat_classic_trench_1796642769770.jpg';
import coatWinterBlazerImg from '../assets/images/coat_winter_blazer_1796642770562.jpg';
import coatHighPufferImg from '../assets/images/coat_high_puffer_1796642770742.jpg';
import coatLeatherMotoImg from '../assets/images/coat_leather_moto_1796642771044.jpg';
import coatTeddyPlushImg from '../assets/images/coat_teddy_plush_1796642771441.jpg';
import coatCroppedWool85Img from '../assets/images/coat_cropped_wool_85_1797581201807.jpg';
import coatSherpaDenimImg from '../assets/images/coat_sherpa_denim_1797928772919.jpg';
import coatQuiltedOliveImg from '../assets/images/coat_quilted_olive_1797928772283.jpg';
import coatCashmereCapeImg from '../assets/images/coat_cashmere_cape_1797928773400.jpg';
import coatWoolBomberImg from '../assets/images/coat_wool_bomber_1797928773474.jpg';
import { CapsulePiece, ColorId, FabricSpecs } from './capsule';

const COAT_NEUTRAL_SHADES: ColorId[] = [
  'warm-beige',
  'chocolate-brown',
  'midnight-navy',
  'obsidian-black',
  'warm-cream',
  'pomegranate-burgundy',
];

function buildCoatSpecs(
  enComp: string,
  arComp: string,
  enWeight: string,
  arWeight: string,
  enDetail: string,
  arDetail: string,
  enCare = 'Specialist dry clean · Store on wide cedar coat hanger',
  arCare = 'تنظيف جاف متخصص · يُحفظ على علاقة معاطف عريضة'
): { specs: FabricSpecs; arabicSpecs: FabricSpecs } {
  return {
    specs: {
      composition: enComp,
      weight: enWeight,
      origin: 'Lavender Fields Winter Outerwear Atelier',
      construction: enDetail,
      care: enCare,
    },
    arabicSpecs: {
      composition: arComp,
      weight: arWeight,
      origin: 'أتيليه لافندر فيلدز للمعاطف والجاكيتات الشتوية',
      construction: arDetail,
      care: arCare,
    },
  };
}

export const COATS_JACKETS_CATALOG: CapsulePiece[] = [
  {
    id: 'lf-short-jacket-85',
    code: 'LF-WL-CRP-GR-01-M',
    name: 'Cropped Wool Jacket (85 cm)',
    arabicName: 'جاكيت جوخ قصير 85 سم',
    price: 30.5,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'tailored-blazers',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Tailored 85 cm cropped silhouette in first-grade winter broadcloth wool with full interior satin lining.',
    arabicTagline:
      'جاكيت جوخ قصير بطول 85 سم من الجوخ الشتوي الفاخر مع بطانة داخلية متكاملة وتشطيب راقٍ.',
    image: coatCroppedWool85Img,
    imageAlt: 'Cropped Wool Jacket 85 cm in dove gray winter broadcloth wool',
    arabicImageAlt: 'جاكيت جوخ قصير 85 سم بلون رمادي حجري من الجوخ الشتوي الفاخر',
    defaultColor: 'dove-gray',
    availableColors: [
      'dove-gray',
      'pastel-lavender',
      'midnight-navy',
      'warm-cream',
      'chocolate-brown',
      'obsidian-black',
    ],
    ...buildCoatSpecs(
      '85% First-Grade Winter Broadcloth Wool, 15% Silk-Finish Twill',
      '85% جوخ صوفي شتوي درجة أولى، 15% بطانة ساتان متكاملة',
      '440 gsm · Tailored 85 cm cropped silhouette',
      '440 جم/م² · قصة قصيرة بطول 85 سم دافئة ومتماسكة',
      'Notched tailored lapels, tortoiseshell buttons, full satin interior lining',
      'ياقة كلاسيكية متقنة وأزرار عصرية مع بطانة داخلية متكاملة'
    ),
  },
  {
    id: 'coat-wool-belted-wl01',
    code: 'LF-WL-OVC-BG-02-M',
    name: 'Belted Longline Wool Blend Coat',
    arabicName: 'معطف جوخ طويل بحزام خصر',
    price: 165,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'wool-overcoats',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Unrivaled winter luxury. Tailored longline wool coat with an waist-defining belt for lasting warmth and refined poise on crisp days.',
    arabicTagline:
      'فخامة شتوية لا مثيل لها. معطف جوخ فاخر بقصة طويلة وحزام يحدد الخصر بأناقة، يمنحكِ دفئاً مثالياً وحضوراً راقياً في الأيام الباردة.',
    image: coatWoolBeltedImg,
    imageAlt: 'Belted Longline Wool Blend Coat in camel wool with gold buckle belt',
    arabicImageAlt: 'معطف جوخ طويل بحزام خصر بلون كراميل بيج دافئ',
    defaultColor: 'warm-beige',
    availableColors: COAT_NEUTRAL_SHADES,
    ...buildCoatSpecs(
      '80% First-Grade Italian Wool Broadcloth, 20% Cashmere-Soft Viscose',
      '80% جوخ صوفي إيطالي فاخر درجة أولى، 20% نسيج ناعم مبطن',
      '560 gsm · Heavyweight winter broadcloth',
      '560 جم/م² · جوخ شتوي ثقيل دافئ',
      'Matching waist tie belt with champagne buckle, full satin lining, deep pockets',
      'حزام خصر أنيق بإبزيم ذهبي، بطانة ساتان كاملة، وجيوب جانبية عميقة'
    ),
  },
  {
    id: 'coat-classic-trench-tr01',
    code: 'LF-JK-TRN-BG-03-M',
    name: 'Classic Water-Resistant Trench Coat',
    arabicName: 'معطف ترنش كلاسيكي مقاوم للمطر',
    price: 138,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'trench-coats',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Built for coastal winds and rainy winter days. Durable water-repellent gabardine in a timeless double-breasted silhouette.',
    arabicTagline:
      'الخيار الأمثل لأجواء الساحل والشتاء الممطر. قماش متين مقاوم للرياح والرطوبة بتصميم مزدوج الأزرار وقصة كلاسيكية خالدة.',
    image: coatClassicTrenchImg,
    imageAlt: 'Classic Water-Resistant Trench Coat in stone beige gabardine',
    arabicImageAlt: 'معطف ترنش كلاسيكي مقاوم للمطر بلون بيج حجري مزدوج الأزرار',
    defaultColor: 'warm-beige',
    availableColors: [
      'warm-beige',
      'midnight-navy',
      'olive',
      'obsidian-black',
      'chocolate-brown',
    ],
    ...buildCoatSpecs(
      '65% Water-Repellent Combed Cotton Gabardine, 35% Weather-Shield Twill',
      '65% غاباردين قطني مقاوم للماء والمطر، 35% تويل مانع للرياح',
      '340 gsm · Tight weatherproof storm weave',
      '340 جم/م² · نسيج متين مقاوم للرطوبة والرياح',
      'Double-breasted tortoiseshell horn buttons, storm yoke, belted cuffs',
      'أزرار مزدوجة متينة، حزام خصر، وأساور قابلة للشد لمنع تسرب الهواء'
    ),
  },
  {
    id: 'coat-winter-blazer-bz01',
    code: 'LF-WL-BLZ-NY-04-M',
    name: 'Structured Winter Wool-Blend Blazer',
    arabicName: 'بليزر شتوي مبطن بقصة رسمية',
    price: 118,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'tailored-blazers',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Sharp professional polish for office and formal gatherings. Structured shoulder tailoring and soft interior lining pair cleanly with trousers or denim.',
    arabicTagline:
      'أناقة احترافية للعمل والمناسبات. بليزر شتوي بقصة محددة للأكتاف وبطانة داخلية ناعمة، يسهل تنسيقه مع البناطيل الرسمية أو الجينز.',
    image: coatWinterBlazerImg,
    imageAlt: 'Structured Winter Wool-Blend Blazer in midnight navy',
    arabicImageAlt: 'بليزر شتوي مبطن بقصة رسمية بلون كحلي داكن',
    defaultColor: 'midnight-navy',
    availableColors: COAT_NEUTRAL_SHADES,
    ...buildCoatSpecs(
      '75% Virgin Wool Suiting, 23% Viscose, 2% Comfort Elastane',
      '75% صوف بكر فاخر، 23% فيسكوز، 2% إيلاستان مريح',
      '330 gsm · Lined winter suiting drape',
      '330 جم/م² · نسيج شتوي متماسك ببطانة كاملة',
      'Sculpted shoulder pads, single-button front, smooth satin sleeve lining',
      'قصة أكتاف محددة ومتقنة مع بطانة داخلية ناعمة وجيوب بغطاء'
    ),
  },
  {
    id: 'coat-high-puffer-pf01',
    code: 'LF-JK-PFR-CR-05-M',
    name: 'Cozy High-Neck Quilted Puffer Jacket',
    arabicName: 'جاكيت بافر دافئ بياقة عالية',
    price: 112,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'puffer-jackets',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Maximum protection against freezing chills and wind. Featherweight quilted warmth with a high funnel collar for effortless daily outings.',
    arabicTagline:
      'حماية قصوى من البرد القارس والرياح. جاكيت منفوخ خفيف الوزن وعالي التدفئة بياقة مرتفعة، عملي ومثالي للإطلالات اليومية السريعة.',
    image: coatHighPufferImg,
    imageAlt: 'Cozy High-Neck Quilted Puffer Jacket in warm ivory cream',
    arabicImageAlt: 'جاكيت بافر دافئ بياقة عالية بلون كريمي دافئ',
    defaultColor: 'warm-cream',
    availableColors: [
      'warm-cream',
      'obsidian-black',
      'olive',
      'chocolate-brown',
      'midnight-navy',
      'warm-beige',
    ],
    ...buildCoatSpecs(
      'Water-Resistant Matte Shell with High-Loft Thermal Down-Alternative Fill',
      'قماش خارجي مطفي مقاوم للماء والرياح مع حشوة حرارية خفيفة فائقة الدفء',
      '450 gsm · Windproof quilted baffle insulation',
      '450 جم/م² · عزل حراري عالٍ وخفيف الوزن',
      'Plush stand funnel collar, concealed zip placket, fleece-lined pockets',
      'ياقة عالية دافئة وسحّاب أمامي مع كبسات برونزية وجيوب مبطنة',
      'Gentle cold machine wash or wipe clean; tumble low',
      'غسل لطيف بماء بارد أو تنظيف جاف'
    ),
  },
  {
    id: 'coat-leather-moto-lt01',
    code: 'LF-JK-MTO-BK-06-M',
    name: 'Edgy Faux Leather Moto Jacket',
    arabicName: 'جاكيت جلد عصري بسحّاب جانبي',
    price: 98,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'leather-moto-jackets',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'An iconic statement that elevates any winter wardrobe. Supple windproof faux leather with metallic hardware pairs boldly over dresses or denim.',
    arabicTagline:
      'قطعة أيقونية تضفي جرأة وأناقة على خزانتكِ. جلد فاخر مقاوم للرياح بتفاصيل معدنية أنيقة، يتناغم مع الفساتين الشتوية أو بناطيل الجينز.',
    image: coatLeatherMotoImg,
    imageAlt: 'Edgy Faux Leather Moto Jacket in jet obsidian black',
    arabicImageAlt: 'جاكيت جلد عصري بسحّاب جانبي بلون أسود فاخر',
    defaultColor: 'obsidian-black',
    availableColors: [
      'obsidian-black',
      'chocolate-brown',
      'pomegranate-burgundy',
      'olive',
    ],
    ...buildCoatSpecs(
      '100% Matte Pebble-Grain Vegan Leather with Smooth Satin Lining',
      '100% جلد فاخر بملمس طبيعي مطفي مقاوم للرياح مع بطانة ساتان',
      '420 gsm · Cold-weather wind barrier',
      '420 جم/م² · حاجز متين للرياح والبرد',
      'Asymmetric antique-bronze diagonal zipper, snap lapels, zippered cuffs',
      'سحّاب جانبي مائل وتفاصيل معدنية عتيقة مع بطانة مريحة للارتداء',
      'Wipe clean with damp soft cloth; do not iron',
      'تنظيف بقطعة قماش ناعمة رطبة ويُحفظ معلقاً'
    ),
  },
  {
    id: 'coat-teddy-plush-td01',
    code: 'LF-WL-TDY-BR-07-M',
    name: 'Plush Cozy Winter Teddy Coat',
    arabicName: 'معطف تيدي ناعم فائق الدفء',
    price: 129,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'faux-fur-teddy-coats',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'Cloud-soft texture with extraordinary insulation. Relaxed winter teddy coat crafted for unmistakable warmth and cozy statement style.',
    arabicTagline:
      'ملمس ناعم كالسحاب ودفء استثنائي. معطف تيدي دافئ بقصة مريحة وعصرية، يمنحكِ إطلالة شتوية دافئة ومميزة.',
    image: coatTeddyPlushImg,
    imageAlt: 'Plush Cozy Winter Teddy Coat in rich chocolate brown',
    arabicImageAlt: 'معطف تيدي ناعم فائق الدفء بلون بني شوكولاتة',
    defaultColor: 'chocolate-brown',
    availableColors: [
      'chocolate-brown',
      'warm-beige',
      'warm-cream',
      'obsidian-black',
      'pastel-lavender',
    ],
    ...buildCoatSpecs(
      'High-Density Shearling-Touch Teddy Fleece with Wool Blend Backing',
      'فرو تيدي ناعم عالي الكثافة ببطانة داخلية دافئة',
      '580 gsm · Cloud-pile maximum thermal warmth',
      '580 جم/م² · ملمس ناعم جداً وعزل حراري فائق',
      'Wide plush notched lapels, concealed horn buttons, deep hand-warmer pockets',
      'ياقة عريضة ناعمة وأزرار أنيقة مع جيوب عميقة دافئة'
    ),
  },
  {
    id: 'coat-sherpa-denim-dn01',
    code: 'LF-JK-SHP-DI-08-M',
    name: 'Sherpa-Lined Winter Denim Jacket',
    arabicName: 'جاكيت دنيم شتوي مبطن بالشيربا الدافئ',
    price: 89,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'sherpa-denim-jackets',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Heavy rigid cotton denim lined inside the collar and torso with cozy ivory shearling fleece for casual winter warmth.',
    arabicTagline:
      'جاكيت جينز شتوي متين مبطن من الداخل والياقة بصوف الشيربا الناعم لإطلالة كاجوال دافئة.',
    atelierPlate: 'solace',
    image: coatSherpaDenimImg,
    imageAlt: 'Sherpa-Lined Winter Denim Jacket studio photography',
    arabicImageAlt: 'جاكيت دنيم شتوي مبطن بالشيربا الدافئ من أتيليه لافندر فيلدز',
    defaultColor: 'deep-indigo',
    availableColors: ['deep-indigo', 'medium-blue', 'obsidian-black', 'warm-beige'],
    ...buildCoatSpecs(
      '13.5 oz 100% Cotton Denim Shell with Ivory Sherpa Fleece Lining',
      'دنيم قطني سميك 13.5 أونصة مبطن بصوف الشيربا العاجي',
      '520 gsm · Winter-insulated trucker silhouette',
      '520 جم/م² · دنيم ثقيل مبطن للشتاء',
      'Fleece-lined chest pockets, antique brass shank buttons, quilted sleeves',
      'ياقة شيربا دافئة وأزرار معدنية عتيقة مع تبطين كامل للأكمام'
    ),
  },
  {
    id: 'coat-quilted-jacket-qt01',
    code: 'LF-JK-QLT-OL-09-M',
    name: 'Diamond-Quilted Countryside Jacket',
    arabicName: 'جاكيت كويلت مبطن بنقشة ماسية أنيقة',
    price: 96,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'quilted-jackets',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Lightweight diamond-quilted matte shell trimmed with corduroy collar piping for polished everyday winter errands.',
    arabicTagline:
      'جاكيت كويلت خفيف الوزن بخياطة ماسية أنيقة وياقة مخملية مضلعة للتنسيق العملي اليومي.',
    atelierPlate: 'solace',
    image: coatQuiltedOliveImg,
    imageAlt: 'Diamond-Quilted Countryside Jacket studio photography',
    arabicImageAlt: 'جاكيت كويلت مبطن بنقشة ماسية أنيقة من أتيليه لافندر فيلدز',
    defaultColor: 'olive',
    availableColors: ['olive', 'midnight-navy', 'chocolate-brown', 'warm-beige'],
    ...buildCoatSpecs(
      'Matte Water-Resistant Diamond-Quilted Nylon with Corduroy Collar Trim',
      'نسيج كويلت مطفي مقاوم للرذاذ مع حواف ياقة من المخمل المضلع',
      '320 gsm · Sleek low-bulk thermal insulation',
      '320 جم/م² · تدفئة مبطنة خفيفة بدون ضخامة',
      'Snap storm placket, side waist tabs, deep patch pockets',
      'أزرار كبس مخفية، تفاصيل مخمل مضلع، وجيوب أمامية عملية'
    ),
  },
  {
    id: 'coat-winter-cape-cp01',
    code: 'LF-WL-CAP-BGND-10-M',
    name: 'Draped Cashmere-Wool Winter Cape',
    arabicName: 'كاب شتوي فاخر من الصوف والكشمير',
    price: 124,
    category: 'Coats & Jackets',
    fabricType: 'merino',
    coatSubcategory: 'capes-ponchos',
    availableSizes: ['One Size'],
    tagline:
      'Sculptural draped winter cape with fringed scarf neckline crafted in warm wool-cashmere blend (One Size fits S–XL).',
    arabicTagline:
      'كاب وعباءة شتوية منسدلة من الصوف الفاخر بمقاس موحّد يمنحكِ إطلالة احتشام وفخامة استثنائية.',
    atelierPlate: 'solace',
    image: coatCashmereCapeImg,
    imageAlt: 'Draped Cashmere-Wool Winter Cape studio photography',
    arabicImageAlt: 'كاب شتوي فاخر من الصوف والكشمير من أتيليه لافندر فيلدز',
    defaultColor: 'pomegranate-burgundy',
    availableColors: [
      'pomegranate-burgundy',
      'warm-cream',
      'chocolate-brown',
      'midnight-navy',
      'obsidian-black',
    ],
    ...buildCoatSpecs(
      '85% Fine Merino Wool, 15% Winter Cashmere Wrap Weave',
      '85% صوف ميرينو ناعم، 15% كشمير شتوي دافئ',
      '460 gsm · Double-faced fluid blanket drape',
      '460 جم/م² · نسيج مزدوج ناعم وانسيابي',
      'One Size tailored poncho cut (fits S–XL) with concealed arm slits',
      'قصة كاب منسدلة بمقاس موحد يناسب S–XL مع فتحات مريحة للأيدي'
    ),
  },
  {
    id: 'coat-bomber-jacket-bm01',
    code: 'LF-JK-BMB-OL-10-M',
    name: 'Cropped Brushed-Wool Bomber Jacket',
    arabicName: 'جاكيت بومبر شتوي بقصة عصرية أنيقة',
    price: 92,
    category: 'Coats & Jackets',
    fabricType: 'virgin-wool',
    coatSubcategory: 'bomber-jackets',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Clean-lined winter bomber tailored in brushed wool-twill with ribbed knit cuffs and brushed gold zipper hardware.',
    arabicTagline:
      'جاكيت بومبر عصري من قماش الصوف الناعم بأساور مضلعة وسحّاب ذهبي هادئ يناسب الجينز والتنانير.',
    atelierPlate: 'solace',
    image: coatWoolBomberImg,
    imageAlt: 'Cropped Brushed-Wool Bomber Jacket studio photography',
    arabicImageAlt: 'جاكيت بومبر شتوي بقصة عصرية أنيقة من أتيليه لافندر فيلدز',
    defaultColor: 'olive',
    availableColors: ['olive', 'obsidian-black', 'warm-beige', 'midnight-navy'],
    ...buildCoatSpecs(
      '70% Brushed Winter Wool Twill, 30% Soft Thermal Lining',
      '70% تويل صوفي ممشط ناعم، 30% بطانة شتوية دافئة',
      '390 gsm · Structured cropped silhouette',
      '390 جم/م² · قماش متماسك مع أساور مضلعة تحفظ الحرارة',
      'Brushed champagne-gold zip, angled welt pockets, ribbed hem band',
      'سحّاب معدني ذهبي هادئ وجيوب جانبية مائلة مع حافة مضلعة'
    ),
  },
];
