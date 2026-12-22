import topCableKnitImg from '../assets/images/top_cable_knit_sweater_1796641925653.jpg';
import topRibbedTurtleneckImg from '../assets/images/top_ribbed_turtleneck_1796641926039.jpg';
import topKnitCardiganImg from '../assets/images/top_knit_cardigan_1796641927432.jpg';
import topSatinEveningBlouseImg from '../assets/images/top_satin_evening_blouse_1796641926962.jpg';
import topPoplinShirtImg from '../assets/images/top_poplin_shirt_1796641927233.jpg';
import topOversizedPulloverImg from '../assets/images/top_oversized_pullover_1796641927751.jpg';
import topLeopardBlouseImg from '../assets/images/top_leopard_blouse_1797581175222.jpg';
import topCashmereCrewneckImg from '../assets/images/top_cashmere_crewneck_1797928773489.jpg';
import topPuffBlouseImg from '../assets/images/top_puff_blouse_1797928773654.jpg';
import { CapsulePiece, ColorId, FabricSpecs } from './capsule';

const KNITWEAR_SHADES: ColorId[] = [
  'warm-cream',
  'warm-beige',
  'pastel-lavender',
  'chocolate-brown',
  'midnight-navy',
  'olive',
];

const BLOUSE_SHADES: ColorId[] = [
  'warm-cream',
  'pearl-silver',
  'pastel-lavender',
  'pomegranate-burgundy',
  'obsidian-black',
  'midnight-navy',
];

function buildTopSpecs(
  enComp: string,
  arComp: string,
  enWeight: string,
  arWeight: string,
  enDetail: string,
  arDetail: string,
  enCare = 'Gentle cold wash or specialist dry clean; dry flat',
  arCare = 'غسل لطيف بماء بارد أو تنظيف جاف وتجفيف أفقي'
): { specs: FabricSpecs; arabicSpecs: FabricSpecs } {
  return {
    specs: {
      composition: enComp,
      weight: enWeight,
      origin: 'Lavender Fields Winter Knit & Silk Atelier',
      construction: enDetail,
      care: enCare,
    },
    arabicSpecs: {
      composition: arComp,
      weight: arWeight,
      origin: 'أتيليه لافندر فيلدز للكنزات والبلوزات الشتوية',
      construction: arDetail,
      care: arCare,
    },
  };
}

export const TOPS_BLOUSES_CATALOG: CapsulePiece[] = [
  {
    id: 'lf-leopard-blouse',
    code: 'LF-TP-SAT-BG-01-M',
    name: 'Leopard Silk-Touch Blouse',
    arabicName: 'بلوزة نسائية قماش جلد النمر',
    price: 25,
    category: 'Shirts & Blouses',
    fabricType: 'silk',
    topSubcategory: 'satin-silk-blouses',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'Statement women’s blouse in supple leopard-print satin-touch silk blend crafted for effortless day-to-evening elegance.',
    arabicTagline:
      'بلوزة نسائية أنيقة بقماش جلد النمر الحريري الناعم وتفصيل متقن يجمع بين الجرأة الهادئة والفخامة.',
    image: topLeopardBlouseImg,
    imageAlt: 'Leopard Silk-Touch Blouse folded on ivory travertine stone plinth',
    arabicImageAlt: 'بلوزة نسائية قماش جلد النمر من الحرير الساتان الناعم بأزرار لؤلؤية',
    defaultColor: 'warm-beige',
    availableColors: [
      'warm-beige',
      'chocolate-brown',
      'warm-cream',
      'obsidian-black',
      'pastel-lavender',
    ],
    ...buildTopSpecs(
      '95% Satin-Touch Mulberry Silk Blend, 5% Comfort Elastane',
      '95% ساتان حريري مطبوع بنقشة جلد النمر، 5% إيلاستان مريح',
      '180 gsm · Fluid silk-touch drape',
      '180 جم/م² · انسيابية ناعمة وملمس حريري فاخر',
      'Tailored pointed collar with natural mother-of-pearl buttons and French cuffs',
      'ياقة كلاسيكية متقنة مع أزرار من عرق اللؤلؤ الطبيعي وأساور فرنسية'
    ),
  },
  {
    id: 'top-cable-knit-kn01',
    code: 'LF-TP-KNT-CR-02-M',
    name: 'Classic Cable-Knit Wool Sweater',
    arabicName: 'كنزة صوف ناعمة بضفائر كلاسيكية',
    price: 46,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'knit-sweaters',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Warmth and timeless elegance in one piece. Classic cable-knit wool with a skin-soft handfeel, effortless with jeans or tailored wool trousers.',
    arabicTagline:
      'دفء وأناقة في قطعة واحدة. كنزة صوف محبوكة بنقشة الضفائر الكلاسيكية، ناعمة على البشرة ومثالية للتنسيق مع بناطيل الجينز أو الجوخ.',
    image: topCableKnitImg,
    imageAlt: 'Classic Cable-Knit Wool Sweater in warm cream merino wool',
    arabicImageAlt: 'كنزة صوف ناعمة بضفائر كلاسيكية بلون كريمي دافئ',
    defaultColor: 'warm-cream',
    availableColors: KNITWEAR_SHADES,
    ...buildTopSpecs(
      '100% Soft Combed Merino Wool Cable-Knit',
      '100% صوف ميرينو ناعم محبوك بنقشة الضفائر',
      '380 gsm · Chunky warm rib trim',
      '380 جم/م² · حياكة دافئة ملمسها لطيف على البشرة',
      'Linked ribbed neckline and dimensional fisherman cable stitch',
      'ياقة مضلعة متقنة وحياكة ضفائر كلاسيكية تحافظ على الدفء'
    ),
  },
  {
    id: 'top-ribbed-turtleneck-tn01',
    code: 'LF-TP-TRL-BR-03-M',
    name: 'Ribbed Slim-Fit Turtleneck Top',
    arabicName: 'بلوز هاينك مضلع بقصة أنيقة',
    price: 34,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'turtleneck-tops',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'An indispensable winter foundation. Soft, flexible ribbed knit with a warm high-neck collar styled solo or layered under blazers and coats.',
    arabicTagline:
      'قطعة شتوية أساسية لا غنى عنها. قماش مضلع مرن وناعم بياقة عالية تمنحكِ الدفء، مثالية للارتداء وحدها أو تحت البليزر والمعاطف.',
    image: topRibbedTurtleneckImg,
    imageAlt: 'Ribbed Slim-Fit Turtleneck Top in deep chocolate brown knit',
    arabicImageAlt: 'بلوز هاينك مضلع بقصة أنيقة بياقة عالية دافئة',
    defaultColor: 'chocolate-brown',
    availableColors: [
      'chocolate-brown',
      'obsidian-black',
      'warm-cream',
      'pomegranate-burgundy',
      'midnight-navy',
      'olive',
    ],
    ...buildTopSpecs(
      '92% Fine Modal-Wool Rib Knit, 8% Elastane',
      '92% نسيج صوف ومودال مضلع ناعم، 8% إيلاستان مرن',
      '260 gsm · Sculpted 2x2 rib stretch',
      '260 جم/م² · قماش مضلع مرن ومريح',
      'Double-fold seamless high-neck collar engineered for smooth layering',
      'ياقة عالية مزدوجة بدون درزات مزعجة لتنسيق مثالي تحت المعاطف'
    ),
  },
  {
    id: 'top-button-cardigan-cd01',
    code: 'LF-TP-CRD-BG-04-M',
    name: 'Cozy Button-Front Knit Cardigan',
    arabicName: 'كارديغان شتوي طويل بأزرار أمامية',
    price: 49,
    category: 'Shirts & Blouses',
    fabricType: 'virgin-wool',
    topSubcategory: 'cardigans',
    availableSizes: ['One Size'],
    tagline:
      'Practical warmth for everyday winter dressing. A relaxed longline knit cardigan with polished front buttons (One Size fits S–XL effortlessly).',
    arabicTagline:
      'تصميم عملي ودافئ لإطلالاتكِ اليومية. كارديغان محبوك بقصة مريحة وأزرار أنيقة يضفي لمسة دافئة وعصرية على أي إطلالة (مقاس موحّد يناسب من S إلى XL).',
    image: topKnitCardiganImg,
    imageAlt: 'Cozy Button-Front Knit Cardigan in warm camel with tortoiseshell buttons',
    arabicImageAlt: 'كارديغان شتوي طويل بأزرار أمامية بلون بيج دافئ',
    defaultColor: 'warm-beige',
    availableColors: KNITWEAR_SHADES,
    ...buildTopSpecs(
      '70% Fine Merino Wool, 25% Cashmere-Feel Modal, 5% Nylon',
      '70% صوف ناعم دافئ، 25% مودال بملمس الكشمير',
      '410 gsm · Plush open-rib cardigan knit',
      '410 جم/م² · حياكة شتوية سميكة ودافئة',
      'One Size tailored drape (fits S–XL) with horn buttons and patch pockets',
      'قصة مريحة بمقاس موحد يناسب S–XL مع أزرار أمامية وجيوب عملية'
    ),
  },
  {
    id: 'top-satin-evening-blouse-st01',
    code: 'LF-TP-SAT-CR-05-M',
    name: 'Luxe Draped Satin Evening Blouse',
    arabicName: 'بلوز ساتان فاخر بياقة منسدلة',
    price: 44,
    category: 'Shirts & Blouses',
    fabricType: 'silk',
    topSubcategory: 'satin-silk-blouses',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'Lustrous satin fluidity crafted for evenings and winter celebrations. Drapes effortlessly and pairs beautifully with velvet trousers or midi skirts.',
    arabicTagline:
      'نعومة الساتان اللامع في تصميم راقٍ يناسب السهرات والمناسبات. ينسدل بنعومة فائقة ويتناغم بشكل مثالي مع بناطيل المخمل أو التنانير.',
    image: topSatinEveningBlouseImg,
    imageAlt: 'Luxe Draped Satin Evening Blouse with fluid cowl neckline',
    arabicImageAlt: 'بلوز ساتان فاخر بياقة منسدلة ولمعة حريرية راقية',
    defaultColor: 'warm-cream',
    availableColors: BLOUSE_SHADES,
    ...buildTopSpecs(
      '100% Heavyweight Lustrous Silk-Satin Weave',
      '100% ساتان حريري فاخر بلمعة هادئة انسيابية',
      '19 momme · Fluid bias drape',
      '19 موم · انسيابية ناعمة مقاومة للتجعد الخفيف',
      'Soft sculpted cowl neckline and three-button evening cuffs',
      'ياقة منسدلة بنعومة مع أساور مسائية بأزرار أنيقة'
    ),
  },
  {
    id: 'top-poplin-shirt-sh01',
    code: 'LF-SH-SHT-CR-06-M',
    name: 'Tailored Heavy Cotton Poplin Shirt',
    arabicName: 'قميص قطني سميك بقصة كلاسيكية',
    price: 36,
    category: 'Shirts & Blouses',
    fabricType: 'silk',
    topSubcategory: 'button-down-shirts',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Crisp, practical elegance for work and campus. Structured heavy cotton holds a polished silhouette all day—ideal layered beneath wool sweaters.',
    arabicTagline:
      'أناقة بسيطة وعملية للعمل والجامعة. قميص بقماش قطني متين يحافظ على ترتيبه طوال اليوم، مثالي للتنسيق مع الكنزات الصوفية.',
    image: topPoplinShirtImg,
    imageAlt: 'Tailored Heavy Cotton Poplin Shirt with crisp button-down collar',
    arabicImageAlt: 'قميص قطني سميك بقصة كلاسيكية مرتبة للعمل والجامعة',
    defaultColor: 'warm-cream',
    availableColors: [
      'warm-cream',
      'icy-sky-blue',
      'pastel-lavender',
      'midnight-navy',
      'obsidian-black',
    ],
    ...buildTopSpecs(
      '100% Compact Combed Heavy Winter Cotton Poplin',
      '100% قطن بوبلين شتوي سميك وعالي الكثافة',
      '175 gsm · Structured crisp tailoring',
      '175 جم/م² · قماش متين يحافظ على ترتيبه طوال اليوم',
      'Reinforced classic collar points, French seams, mother-of-pearl buttons',
      'ياقة كلاسيكية مقوّاة وأساور محكمة للتنسيق الأنيق مع الكنزات'
    ),
  },
  {
    id: 'top-oversized-pullover-ov01',
    code: 'LF-TP-OVR-LV-07-M',
    name: 'Relaxed Oversized Winter Pullover',
    arabicName: 'كنزة شتوية واسعة بقصة عصرية',
    price: 42,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'oversized-sweaters',
    availableSizes: ['S', 'M', 'L'],
    tagline:
      'Effortless comfort in a modern dropped-shoulder cut. Plush warm winter yarn gives relaxed ease of movement and youthful cozy style.',
    arabicTagline:
      'راحة مطلقة بأسلوب عصري دافئ. كنزة واسعة بكتف منسدل وقماش دافئ ناعم، تمنحكِ حرية الحركة وإطلالة شتوية شبابية.',
    image: topOversizedPulloverImg,
    imageAlt: 'Relaxed Oversized Winter Pullover in muted pastel lavender',
    arabicImageAlt: 'كنزة شتوية واسعة بقصة عصرية وكتف منسدل بلون لافندر ناعم',
    defaultColor: 'pastel-lavender',
    availableColors: KNITWEAR_SHADES,
    ...buildTopSpecs(
      '65% Fine Merino Wool, 30% Alpaca-Soft Acrylic, 5% Cashmere',
      '65% صوف ميرينو ناعم، 30% غزل شتوي دافئ، 5% كشمير',
      '360 gsm · Cloud-brushed lofty knit',
      '360 جم/م² · نسيج دافئ ناعم وخفيف الوزن',
      'Relaxed drop-shoulder silhouette with wide ribbed crewneck trim',
      'قصة واسعة بكتف منسدل وحواف مضلعة تمنح حرية حركة مثالية'
    ),
  },
  {
    id: 'top-cashmere-pullover-cs01',
    code: 'LF-TP-CSH-BG-08-M',
    name: 'Featherlight Pure Cashmere Crewneck',
    arabicName: 'كنزة كشمير ناعمة بياقة مستديرة',
    price: 58,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'cashmere-pullovers',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Combed Inner Mongolian cashmere offering cloud-soft comfort and concentrated warmth without bulk.',
    arabicTagline:
      'كنزة كشمير ناعمة جداً وخفيفة الوزن، توفر تدفئة شتوية عالية تحت المعاطف دون أي سماكة مزعجة.',
    atelierPlate: 'solace',
    image: topCashmereCrewneckImg,
    imageAlt: 'Featherlight Pure Cashmere Crewneck studio photography',
    arabicImageAlt: 'كنزة كشمير ناعمة بياقة مستديرة من أتيليه لافندر فيلدز',
    defaultColor: 'warm-beige',
    availableColors: KNITWEAR_SHADES,
    ...buildTopSpecs(
      '100% Grade-A Combed Winter Cashmere Blend',
      '100% كشمير شتوي ممشط عالي النعومة',
      '220 gsm · Two-ply whisper jersey knit',
      '220 جم/م² · خياطة دقيقة فائقة الخفة والدفء',
      'Fully-fashioned saddle seams and hand-linked collar ribs',
      'أكتاف مفصّلة وحواف ياقة موصولة يدوياً بانسيابية راقية'
    ),
  },
  {
    id: 'top-puff-sleeve-blouse-pf01',
    code: 'LF-SH-PUF-PS-09-M',
    name: 'Sculpted Puff-Sleeve Winter Blouse',
    arabicName: 'بلوز شتوية بأكمام منفوخة أنيقة',
    price: 39,
    category: 'Shirts & Blouses',
    fabricType: 'silk',
    topSubcategory: 'puff-sleeve-blouses',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Feminine gathered puff sleeves balanced with tailored cuffs for refined work-to-dinner pairing.',
    arabicTagline:
      'بلوز بأكمام منفوخة أنثوية وأساور مرتبة تناسب التنانير والبناطيل بخصر عالٍ.',
    atelierPlate: 'belgravia',
    image: topPuffBlouseImg,
    imageAlt: 'Sculpted Puff-Sleeve Winter Blouse studio photography',
    arabicImageAlt: 'بلوز شتوية بأكمام منفوخة أنيقة من أتيليه لافندر فيلدز',
    defaultColor: 'pearl-silver',
    availableColors: BLOUSE_SHADES,
    ...buildTopSpecs(
      '80% Brushed Cotton-Silk Blend, 20% Modal',
      '80% مزيج قطن وحرير شتوي مصقول، 20% مودال',
      '195 gsm · Crisp structured drape',
      '195 جم/م² · نسيج متماسك يبرز قصة الأكمام',
      'Pleated shoulder crown gathers and tapered pearl-button cuffs',
      'كسرات كتف دقيقة وأساور طويلة بأزرار لؤلؤية راقية'
    ),
  },
  {
    id: 'top-winter-bodysuit-bd01',
    code: 'LF-TP-BDS-BK-10-M',
    name: 'Thermal Sculpted Winter Bodysuit',
    arabicName: 'بودي سوت شتوي ناعم بياقة أنيقة',
    price: 32,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'winter-bodysuits',
    availableSizes: ['XS', 'S', 'M', 'L'],
    tagline:
      'Double-lined thermal stretch knit bodysuit engineered to stay seamlessly smooth with high-waisted denim and trousers.',
    arabicTagline:
      'بودي سوت شتوي مبطن بدفء ناعم، يثبت بأناقة تامة داخل البناطيل والتنانير دون تكتل.',
    atelierPlate: 'solace',
    image: topRibbedTurtleneckImg,
    imageAlt: 'Thermal Sculpted Winter Bodysuit studio photography',
    arabicImageAlt: 'بودي سوت شتوي ناعم بياقة أنيقة من أتيليه لافندر فيلدز',
    defaultColor: 'obsidian-black',
    availableColors: [
      'obsidian-black',
      'warm-cream',
      'chocolate-brown',
      'pomegranate-burgundy',
    ],
    ...buildTopSpecs(
      '90% Thermal Modal-Microfleece Knit, 10% Elastane',
      '90% مودال شتوي دافئ مزدوج، 10% إيلاستان مريح',
      '250 gsm · Smooth opaque winter stretch',
      '250 جم/م² · قماش حراري ناعم ومشدود برقة',
      'Concealed gusset snap closure and clean square/mock neckline',
      'إغلاق سفلي مريح مع بطانة صدر مزدوجة تمنح ثباتاً وأناقة'
    ),
  },
  {
    id: 'top-fleece-hoodie-sw01',
    code: 'LF-TP-SWT-GR-10-M',
    name: 'Heavy Brushed-Fleece Casual Sweatshirt',
    arabicName: 'سويت شيرت وهودي كاجوال شتوي مبطن',
    price: 35,
    category: 'Shirts & Blouses',
    fabricType: 'merino',
    topSubcategory: 'sweatshirts-hoodies',
    availableSizes: ['S', 'M', 'L', 'XL'],
    tagline:
      'Cozy heavyweight brushed-fleece winter sweatshirt tailored for effortless casual comfort and warmth.',
    arabicTagline:
      'سويت شيرت شتوي سميك ومبطن بالوبر الدافئ من الداخل، عملي ومريح لإطلالاتكِ الكاجوال اليومية.',
    atelierPlate: 'solace',
    image: topOversizedPulloverImg,
    imageAlt: 'Heavy Brushed-Fleece Casual Sweatshirt studio photography',
    arabicImageAlt: 'سويت شيرت وهودي كاجوال شتوي مبطن بلون هادئ',
    defaultColor: 'dove-gray',
    availableColors: [
      'dove-gray',
      'pastel-lavender',
      'warm-cream',
      'midnight-navy',
      'olive',
    ],
    ...buildTopSpecs(
      '85% Combed Organic Cotton, 15% Brushed Thermal Fleece',
      '85% قطن عضوي ممشط، 15% فليس حراري دافئ من الداخل',
      '420 gsm · Ultra-soft brushed interior',
      '420 جم/م² · مبطن بالوبر الدافئ للشتاء',
      'Double-needle reinforced seams with wide ribbed cuffs and hem',
      'درزات متينة مزدوجة وحواف مضلعة عريضة تحافظ على الدفء'
    ),
  },
];
