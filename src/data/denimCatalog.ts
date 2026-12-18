import denimStraightWideImg from '../assets/images/denim_straight_wide_jeans_1796638316662.jpg';
import denimMomBoyfriendImg from '../assets/images/denim_mom_boyfriend_jeans_1796638316729.jpg';
import denimBootcutFlareImg from '../assets/images/denim_bootcut_flare_jeans_1796638317434.jpg';
import denimBaggyCroppedImg from '../assets/images/denim_baggy_cropped_jeans_1796638317253.jpg';
import denimMidiSkirtImg from '../assets/images/denim_midi_skirt_1796638317783.jpg';
import denimFlaredMaxiSkirtImg from '../assets/images/denim_flared_maxi_skirt_1796638318197.jpg';
import { CapsulePiece, ColorId, FabricSpecs } from './capsule';

const DENIM_SHADES_6: ColorId[] = [
  'deep-indigo',
  'medium-blue',
  'icy-sky-blue',
  'midnight-navy',
  'obsidian-black',
  'charcoal-gray',
];

function denimSpecs(
  enCutDetail: string,
  arCutDetail: string,
  weight = '12.5 oz · Turkish Organic Cotton Denim'
): { specs: FabricSpecs; arabicSpecs: FabricSpecs } {
  return {
    specs: {
      composition: '98% Combed Cotton Denim, 2% Comfort Elastane',
      weight,
      origin: 'Lavender Fields Denim Atelier',
      construction: `${enCutDetail} · Antique bronze-gold rivets & double topstitch`,
      care: 'Wash cold inside out · Line dry away from direct heat',
    },
    arabicSpecs: {
      composition: '98% قطن دنيم ممشط فاخر، 2% إيلاستان مريح',
      weight: '12.5 أونصة · دنيم قطني متماسك لجميع الفصول',
      origin: 'مشغل الدنيم في لافندر فيلدز',
      construction: `${arCutDetail} · أزرار برونزية عتيقة ودرزات مزدوجة متقنة`,
      care: 'غسيل بارد مقلوب بلطف · يُجفف في الظل',
    },
  };
}

export const DENIM_CATALOG_PIECES: CapsulePiece[] = [
  {
    id: 'denim-straight-leg',
    code: 'LF-DN-STR-DI-01-M',
    name: 'Straight-Leg Heritage Jeans',
    arabicName: 'بنطلون جينز ستريت ليج (Straight-Leg)',
    price: 34,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'straight-leg',
    tagline:
      'Timeless straight-cut denim falling cleanly from hip to ankle with brushed bronze hardware.',
    arabicTagline:
      'قصة مستقيمة كلاسيكية تنسدل بأناقة من الخصر حتى الكاحل مع أزرار برونزية عتيقة.',
    image: denimStraightWideImg,
    imageAlt: 'Straight-Leg Heritage Jeans in deep indigo on ivory travertine plinth',
    arabicImageAlt: 'بنطلون جينز ستريت ليج باللون النيلي الداكن في استوديو لافندر فيلدز',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Classic straight silhouette with balanced leg opening',
      'قصة مستقيمة متوازنة الساق تمنح قواماً ممشوقاً'
    ),
  },
  {
    id: 'denim-skinny',
    code: 'LF-DN-SKN-NY-02-M',
    name: 'Sculpted Skinny Atelier Jeans',
    arabicName: 'بنطلون جينز سكيني (Skinny)',
    price: 32,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'skinny',
    tagline:
      'High-recovery sculpted skinny denim engineered to contour smoothly without losing shape.',
    arabicTagline:
      'جينز سكيني مرن بقصة محددة يحتضن القوام بنعومة مع ثبات عالٍ طوال اليوم.',
    image: denimBootcutFlareImg,
    imageAlt: 'Sculpted Skinny Atelier Jeans in midnight navy indigo wash',
    arabicImageAlt: 'بنطلون جينز سكيني ضيق باللون الأزرق الكحلي الداكن',
    defaultColor: 'midnight-navy',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Contours from waist to ankle with high-recovery stretch',
      'تفصيل ضيق متناسق بمرونة عالية تحافظ على الشكل'
    ),
  },
  {
    id: 'denim-wide-leg',
    code: 'LF-DN-WD-DI-03-M',
    name: 'Architectural Wide-Leg Jeans',
    arabicName: 'بنطلون جينز وايد ليج (Wide-Leg)',
    price: 38,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'wide-leg',
    tagline:
      'Generous full-length wide-leg silhouette crafted for fluid drape and effortless poise.',
    arabicTagline:
      'بنطلون جينز بقصة واسعة انسيابية تمنحكِ حرية حركة وحضوراً عصرياً فاخراً.',
    image: denimStraightWideImg,
    imageAlt: 'Architectural Wide-Leg Jeans in dark indigo wash',
    arabicImageAlt: 'بنطلون جينز وايد ليج واسع الساق بلون نيلي داكن',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Full-length wide leg with tailored French-seam finish',
      'أرجل واسعة انسيابية مع خياطة دقيقة عند الحافة'
    ),
  },
  {
    id: 'denim-mom-jeans',
    code: 'LF-DN-MOM-MB-04-M',
    name: 'Vintage Wash Mom Jeans',
    arabicName: 'بنطلون مام جينز (Mom Jeans)',
    price: 34,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'mom-jeans',
    tagline:
      'High-rise tapered-ankle Mom jeans in vintage medium wash for relaxed everyday elegance.',
    arabicTagline:
      'مام جينز بخصر مرتفع وقصة مريحة تتضيق برقة نحو الكاحل بغسيل أزرق كلاسيكي.',
    image: denimMomBoyfriendImg,
    imageAlt: 'Vintage Wash Mom Jeans styled with ivory knitwear in boutique',
    arabicImageAlt: 'بنطلون مام جينز بلون أزرق متوسط منسّق بإطلالة بوتيك عاجية',
    defaultColor: 'medium-blue',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'High waist with relaxed hip and softly tapered leg',
      'خصر مرتفع مع راحة عند الورك وتضييق لطيف نحو الأسفل'
    ),
  },
  {
    id: 'denim-boyfriend',
    code: 'LF-DN-BYF-MB-05-M',
    name: 'Relaxed Boyfriend Denim',
    arabicName: 'بنطلون جينز بوي فريند (Boyfriend)',
    price: 35,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'boyfriend',
    tagline:
      'Effortlessly slouchy Boyfriend cut balanced with a refined cuffable hem and bronze rivets.',
    arabicTagline:
      'قصة بوي فريند عصرية مريحة مع إمكانية ثني الحافة لإطلالة أنيقة وعملية.',
    image: denimMomBoyfriendImg,
    imageAlt: 'Relaxed Boyfriend Denim trousers styled with tailored blazer',
    arabicImageAlt: 'بنطلون جينز بوي فريند مريح منسق مع بليزر كلاسيكي',
    defaultColor: 'medium-blue',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Relaxed mid-rise silhouette designed for cuffed styling',
      'قصة مريحة عند الساقين مثالية للارتداء مع ثنية أنيقة'
    ),
  },
  {
    id: 'denim-bootcut',
    code: 'LF-DN-BTC-DI-06-M',
    name: 'Elongated Bootcut Jeans',
    arabicName: 'بنطلون جينز بوت كت (Bootcut)',
    price: 36,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'bootcut',
    tagline:
      'Fitted through the thigh with a subtle structured kick from the knee to flatter every stride.',
    arabicTagline:
      'ضيق عند الفخذين ويتسع بتوازن مدروس من الركبة لإطالة القامة وتنسيقه مع البوت.',
    image: denimBootcutFlareImg,
    imageAlt: 'Elongated Bootcut Jeans hanging on bronze garment hanger',
    arabicImageAlt: 'بنطلون جينز بوت كت بلون نيلي داكن بتفصيل يطيل القامة',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Slim knee transitioning into subtle boot-friendly flare',
      'يتسع برقة بدءاً من الركبة ليمنح توازناً أنيقاً للقامة'
    ),
  },
  {
    id: 'denim-flare',
    code: 'LF-DN-FLR-NY-07-M',
    name: 'Atelier Bell Flare Jeans',
    arabicName: 'بنطلون جينز فلير كلوش (Flare)',
    price: 38,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'flare',
    tagline:
      'Dramatic sweeping flare from the knee in deep indigo denim with stitched vertical creases.',
    arabicTagline:
      'قصة فلير أنثوية جذابة تنفتح بسلاسة من الركبة مع خط كوي أمامي بارز.',
    image: denimBootcutFlareImg,
    imageAlt: 'Atelier Bell Flare Jeans in indigo denim with bronze button',
    arabicImageAlt: 'بنطلون جينز فلير كلوش نيلي بكسرة أمامية أنيقة',
    defaultColor: 'midnight-navy',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Tailored center crease with dramatic bell flare hem',
      'قصة فلير واسعة من الأسفل مع تفصيل أمامي بارز'
    ),
  },
  {
    id: 'denim-baggy',
    code: 'LF-DN-BGY-IB-08-M',
    name: 'Icy Wash Baggy Lounge Jeans',
    arabicName: 'بنطلون جينز باغي فضفاض (Baggy)',
    price: 36,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'baggy',
    tagline:
      'Soft-washed icy sky-blue Baggy jeans offering airy volume and contemporary street luxury.',
    arabicTagline:
      'جينز باغي فضفاض بغسيل أزرق ثلجي ناعم يجمع بين الراحة المطلقة والأناقة المعاصرة.',
    image: denimBaggyCroppedImg,
    imageAlt: 'Icy Wash Baggy Jeans draped on travertine stone',
    arabicImageAlt: 'بنطلون جينز باغي فضفاض بلون أزرق سماوي ثلجي',
    defaultColor: 'icy-sky-blue',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Loose relaxed leg volume with soft enzyme stone-wash',
      'قصة فضفاضة واسعة بغسيل إنزيمي ناعم الملمس'
    ),
  },
  {
    id: 'denim-cropped',
    code: 'LF-DN-CRP-IB-09-M',
    name: 'Ankle Cropped Atelier Jeans',
    arabicName: 'بنطلون جينز كروبد قصير (Cropped)',
    price: 33,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'cropped',
    tagline:
      'Clean ankle-grazing cropped cut with subtle raw-edge hem crafted to showcase signature footwear.',
    arabicTagline:
      'قصة كروبد قصيرة تصل فوق الكاحل بحافة عصرية ناعمة تبرز أناقة الحذاء.',
    image: denimBaggyCroppedImg,
    imageAlt: 'Ankle Cropped Atelier Jeans in light icy sky blue wash',
    arabicImageAlt: 'بنطلون جينز كروبد قصير للكاحل بلون سماوي ثلجي',
    defaultColor: 'icy-sky-blue',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Ankle-cropped 27-inch inseam with reinforced hem stitching',
      'طول قصير متوازن فوق الكاحل مع تشطيب متقن للحافة'
    ),
  },
  {
    id: 'denim-high-waisted',
    code: 'LF-DN-HIW-DI-10-M',
    name: 'High-Waisted Corset-Rise Jeans',
    arabicName: 'بنطلون جينز خصر عالٍ (High-Waisted)',
    price: 37,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'jeans',
    denimCut: 'high-waisted',
    tagline:
      'Waist-cinching high-rise denim tailored to define the silhouette with warm bronze stitching.',
    arabicTagline:
      'بنطلون جينز بخصر عالٍ محدد يبرز جمال الخصر مع درزات برونزية ذهبية أنيقة.',
    image: denimStraightWideImg,
    imageAlt: 'High-Waisted Corset-Rise Jeans in deep dark indigo denim',
    arabicImageAlt: 'بنطلون جينز بخصر عالٍ باللون النيلي الداكن',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Contoured high-rise waistband for sleek tucked styling',
      'حزام خصر مرتفع منحوت يثبت الإطلالة بأناقة متكاملة'
    ),
  },
  {
    id: 'denim-skirt-midi-slit',
    code: 'LF-DN-MIDI-DI-01-M',
    name: 'Atelier Front-Slit Denim Midi Skirt',
    arabicName: 'تنورة جينز ميدي بشق أمامي',
    price: 34,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'denim-skirts',
    tagline:
      'A-line deep indigo denim midi skirt tailored with a graceful front slit and antique bronze button.',
    arabicTagline:
      'تنورة جينز ميدي بقصة A-Line متوازنة مع شق أمامي أنيق وزر برونزي فاخر.',
    image: denimMidiSkirtImg,
    imageAlt: 'Atelier Front-Slit Denim Midi Skirt in deep indigo on travertine table',
    arabicImageAlt: 'تنورة جينز ميدي نيلية بشق أمامي وتفصيل أتيليه فاخر',
    defaultColor: 'deep-indigo',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'A-line midi skirt with center walking slit and belt loops',
      'تنورة ميدي بقصة متسعة قليلاً وشق أمامي عملي وأنيق'
    ),
  },
  {
    id: 'denim-skirt-flared-maxi',
    code: 'LF-DN-MXI-MB-02-M',
    name: 'High-Waist Flared Denim Maxi Skirt',
    arabicName: 'تنورة جينز ماكسي كلوش بخصر عالٍ',
    price: 39,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'denim-skirts',
    tagline:
      'Sweeping full-length flared denim skirt in medium wash with sculptural seam panels and warm bronze stitching.',
    arabicTagline:
      'تنورة جينز طويلة واسعة (ماكسي كلوش) بخصر مرتفع وتفصيل بانيلات يمنح انسيابية راقية.',
    image: denimFlaredMaxiSkirtImg,
    imageAlt: 'High-Waist Flared Denim Maxi Skirt in medium wash blue',
    arabicImageAlt: 'تنورة جينز ماكسي كلوش بخصر عالٍ بلون أزرق متوسط',
    defaultColor: 'medium-blue',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Multi-panel maxi flare skirt with five-pocket tailored waistband',
      'تنورة ماكسي واسعة بقصة كلوش متعددة البانيلات وخصر متين'
    ),
  },
  {
    id: 'denim-skirt-pleated-indigo',
    code: 'LF-DN-SKT-NY-03-M',
    name: 'Architectural Tailored Denim Skirt',
    arabicName: 'تنورة جينز كلاسيكية بتفصيل معماري',
    price: 36,
    category: 'Denim',
    fabricType: 'virgin-wool',
    denimSubcategory: 'denim-skirts',
    tagline:
      'Structured midi-length indigo denim skirt with crisp front seam lines for refined day-to-evening pairing.',
    arabicTagline:
      'تنورة جينز نيلية بتفصيل معماري متماسك ودرزات أمامية بارزة تناسب الإطلالات اليومية والمسائية.',
    image: denimMidiSkirtImg,
    imageAlt: 'Architectural Tailored Denim Skirt in midnight indigo wash',
    arabicImageAlt: 'تنورة جينز كلاسيكية باللون النيلي الكحلي الداكن',
    defaultColor: 'midnight-navy',
    availableColors: DENIM_SHADES_6,
    ...denimSpecs(
      'Tailored structured panels with invisible side-seam pocket finishing',
      'تفصيل بانيلات متماسك مع تشطيب أنيق للجيوب والدرزات'
    ),
  },
];
