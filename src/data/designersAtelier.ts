import designerLaylaImg from '../assets/images/atelier_designer_layla_1796646361843.jpg';
import designerNourImg from '../assets/images/atelier_designer_nour_1796646364239.jpg';
import designerSaraImg from '../assets/images/atelier_designer_sara_1796646363238.jpg';
import sketchKensingtonImg from '../assets/images/sketch_kensington_coat_1796646364249.jpg';
import sketchLumiereImg from '../assets/images/sketch_lumiere_silk_1796646364175.jpg';
import sketchElanImg from '../assets/images/sketch_elan_pleated_1796646364327.jpg';
import kensingtonCoatRealImg from '../assets/images/kensington_wool_coat_1795958848194.jpg';
import lumiereBlouseRealImg from '../assets/images/lumiere_silk_blouse_1795958849778.jpg';
import elanSkirtRealImg from '../assets/images/elan_pleated_skirt_1795958849670.jpg';
import { Language } from './capsule';

export interface DesignerProfile {
  id: string;
  name: string;
  arabicName: string;
  specialty: string;
  arabicSpecialty: string;
  bio: string;
  arabicBio: string;
  monogram: string;
  image?: string;
  linkedCodes: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface ExclusiveSketchItem {
  id: string;
  code: string;
  designerId: string;
  titleEn: string;
  titleAr: string;
  fabricEn: string;
  fabricAr: string;
  atelierNoteEn: string;
  atelierNoteAr: string;
  sketchImage: string;
  realityImage: string;
}

export const ATELIER_MOTTO: Record<Language, { eyebrow: string; title: string; subtitle: string }> = {
  ar: {
    eyebrow: 'أتيليه لافندر · LAVENDER ATELIER',
    title: 'لافندر.. حيث تتحول الفكرة إلى رداء يروي حكايتكِ',
    subtitle:
      'نخبة من المصممات يترجمن شغف القماش والخطوط الكلاسيكية من أول مسودة بالقلم الرصاص حتى آخر غرزة حريرية بمقاسكِ المثالي.',
  },
  en: {
    eyebrow: 'LAVENDER ATELIER · DESIGNERS & CRAFT',
    title: 'Lavender.. Where an Idea Becomes a Garment That Tells Your Story',
    subtitle:
      'House couturiers translating raw graphite croquis and noble natural textiles into tailored silhouettes finished for your story.',
  },
};

export const DEFAULT_DESIGNERS: DesignerProfile[] = [
  {
    id: 'designer-layla-almansour',
    name: 'Layla Al-Mansour',
    arabicName: 'ليلى المنصور',
    specialty: 'Luxury Winter Tailoring & Outerwear',
    arabicSpecialty: 'التفصيل الشتوي الفاخر وتصميم المعاطف',
    bio: 'Layla believes a structured overcoat is a woman’s quiet signature; sculpting architectural silhouettes from double-faced Merino wool and heavy gabardine to unite warmth with poised elegance.',
    arabicBio:
      'تؤمن ليلى بأن المعطف الشتوي الفاخر هو العنوان الأول لحضور المرأة؛ فتصيغ قصّات معمارية من الجوخ الأسترالي والجبردين السميك لتجمع بين الهيبة والدفء في كل خطوة.',
    monogram: 'L·M',
    image: designerLaylaImg,
    linkedCodes: [
      'LF-01',
      'LF-02',
      'LF-04',
      'COT-WL01',
      'COT-TR01',
      'COT-BZ01',
      'FAB-WL01',
      'FAB-GB01',
    ],
    isActive: true,
    sortOrder: 0,
  },
  {
    id: 'designer-nour-alshihabi',
    name: 'Nour Al-Shihabi',
    arabicName: 'نور الشهابي',
    specialty: 'Evening Couture, Mulberry Silk & Velvet',
    arabicSpecialty: 'أزياء السهرة والحرير والمخمل الفاخر',
    bio: 'Nour draws inspiration from evening light moving across mulberry silk and soft velvet; shaping sunburst pleats and fluid bias cuts crafted for refined, unforgettable occasions.',
    arabicBio:
      'تستوحي نور تصاميمها من انسيابية الضوء على الحرير والمخمل الناعم؛ فتمنح كل قطعة سهرة وبليسية لمسة أنثوية هادئة تحتفي بتفاصيل اللحظة وتفردها.',
    monogram: 'N·S',
    image: designerNourImg,
    linkedCodes: [
      'LF-05',
      'LF-06',
      'COT-CP01',
      'TOP-ST01',
      'TOP-PF01',
      'FAB-VL01',
      'FAB-CRP01',
    ],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'designer-sara-alhusseini',
    name: 'Sara Al-Husseini',
    arabicName: 'سارة الحسيني',
    specialty: 'Modern Classics, Cashmere Knitwear & Denim',
    arabicSpecialty: 'الأزياء الكلاسيكية العصرية والتريكو والدنيم',
    bio: 'Sara unites everyday ease with noble natural yarns; engineering balanced denim cuts, plush corduroy, and fine-gauge Merino knitwear made to accompany every chapter of your day.',
    arabicBio:
      'تجمع سارة بين البساطة العملية وجودة الغزل الطبيعي؛ فتبتكر قصات الدنيم المتوازنة وكنزات الصوف والكشمير التي ترافقكِ في العمل والجامعة وأمسيات الشتاء.',
    monogram: 'S·H',
    image: designerSaraImg,
    linkedCodes: [
      'LF-03',
      'LF-07',
      'LF-DNM-01',
      'LF-DNM-03',
      'LF-DNM-S01',
      'FAB-CR01',
      'TOP-KN01',
      'TOP-CD01',
      'TOP-CS01',
      'COT-PF01',
    ],
    isActive: true,
    sortOrder: 2,
  },
];

export const EXCLUSIVE_SKETCHES: ExclusiveSketchItem[] = [
  {
    id: 'sketch-lf01-kensington',
    code: 'LF-01',
    designerId: 'designer-layla-almansour',
    titleEn: 'The Kensington Wool Coat',
    titleAr: 'معطف كينسينغتون الصوفي',
    fabricEn: '100% Double-Faced Australian Merino Wool · 540 gsm',
    fabricAr: '100% صوف ميرينو أسترالي مزدوج الوجه · 540 جم/م²',
    atelierNoteEn:
      'From crisp lapel geometry sketched in charcoal to hand-felled blind seams and natural horn buttons.',
    atelierNoteAr:
      'من خطوط الياقة الهندسية المرسومة بالفحم إلى الدرزات المخفية المشغولة يدوياً وأزرار القرن الطبيعية.',
    sketchImage: sketchKensingtonImg,
    realityImage: kensingtonCoatRealImg,
  },
  {
    id: 'sketch-lf06-lumiere',
    code: 'LF-06',
    designerId: 'designer-nour-alshihabi',
    titleEn: 'The Lumière Silk-Satin Blouse',
    titleAr: 'بلوزة لوميير حرير ساتان',
    fabricEn: '100% 6A Grade Mulberry Silk Satin · 19 momme',
    fabricAr: '100% حرير التوت ساتان درجة 6A · وزن 19 موم',
    atelierNoteEn:
      'Watercolour ivory silk studies translated into liquid sleeve drape with French cuffs and mother-of-pearl closures.',
    atelierNoteAr:
      'دراسة مائية لانسيابية الأكمام تحوّلت إلى حرير ساتان ناعم بأكمام فرنسية وأزرار من عرق اللؤلؤ.',
    sketchImage: sketchLumiereImg,
    realityImage: lumiereBlouseRealImg,
  },
  {
    id: 'sketch-lf05-elan',
    code: 'LF-05',
    designerId: 'designer-nour-alshihabi',
    titleEn: 'The Élan Pleated Midi Skirt',
    titleAr: 'تنورة إيلان ميدي بكسرات',
    fabricEn: '75% Mulberry Silk Georgette, 25% Fine Merino · 165 gsm',
    fabricAr: '75% جورجيت حرير التوت، 25% صوف ميرينو ناعم',
    atelierNoteEn:
      'Sunburst radial pleat lines drafted by hand and permanently heat-set in Lyon for weightless movement.',
    atelierNoteAr:
      'خطوط كسرات شمسية رُسمت يدوياً وثُبتت حرارياً في ليون لتمنح حركة خفيفة وانسيابية دائمة.',
    sketchImage: sketchElanImg,
    realityImage: elanSkirtRealImg,
  },
];

export const CUSTOM_DESIGNERS_STORAGE_KEY = 'lf_custom_designers_v1';

export function normalizeSkuCode(code: string): string {
  return code.trim().toUpperCase();
}

export function findDesignerBySku(
  designers: DesignerProfile[],
  code: string
): DesignerProfile | undefined {
  const target = normalizeSkuCode(code);
  if (!target) return undefined;
  return designers.find(
    (d) => d.isActive && d.linkedCodes.some((c) => normalizeSkuCode(c) === target)
  );
}
