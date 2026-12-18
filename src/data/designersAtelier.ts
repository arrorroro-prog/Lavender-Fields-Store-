import designerRubaImg from '../assets/images/atelier_designer_layla_1796646361843.jpg';
import designerRawanImg from '../assets/images/atelier_designer_nour_1796646364239.jpg';
import sketchKensingtonImg from '../assets/images/sketch_kensington_coat_1796646364249.jpg';
import sketchLumiereImg from '../assets/images/sketch_lumiere_silk_1796646364175.jpg';
import sketchElanImg from '../assets/images/sketch_elan_pleated_1796646364327.jpg';
import kensingtonCoatRealImg from '../assets/images/kensington_wool_coat_1795958848194.jpg';
import lumiereBlouseRealImg from '../assets/images/lumiere_silk_blouse_1795958849778.jpg';
import elanSkirtRealImg from '../assets/images/elan_pleated_skirt_1795958849670.jpg';
import { Language } from './capsule';
import { standardizeLegacyOrCustomSku } from './skuArchitecture';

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
    id: 'designer-ruba-ashi',
    name: 'Ruba Ashi',
    arabicName: 'ربا عشي',
    specialty: 'Luxury Winter Tailoring, Wool Coats & Outerwear',
    arabicSpecialty: 'التفصيل الشتوي الفاخر وتصميم المعاطف والجوخ',
    bio: 'Ruba believes a structured overcoat is a woman’s quiet signature; sculpting architectural silhouettes from double-faced Merino wool and heavy gabardine to unite warmth with poised elegance.',
    arabicBio:
      'تؤمن ربا عشي بأن المعطف الشتوي الفاخر هو العنوان الأول لحضور المرأة؛ فتصيغ قصّات معمارية من الجوخ الأسترالي والجبردين السميك لتجمع بين الهيبة والدفء في كل خطوة.',
    monogram: 'R·A',
    image: designerRubaImg,
    linkedCodes: [
      'LF-WL-OVC-NY-01-M',
      'LF-WL-CRP-GR-01-M',
      'LF-WL-BLZ-GR-02-M',
      'LF-FB-BTC-BG-02-M',
      'LF-WL-OVC-BG-02-M',
      'LF-JK-TRN-BG-03-M',
      'LF-WL-BLZ-NY-04-M',
      'LF-FB-STR-BG-01-M',
      'LF-FB-PLT-GR-04-M',
    ],
    isActive: true,
    sortOrder: 0,
  },
  {
    id: 'designer-rawan-qaddour',
    name: 'Rawan Qaddour',
    arabicName: 'روان قدور',
    specialty: 'Evening Couture, Mulberry Silk, Knitwear & Denim',
    arabicSpecialty: 'أزياء السهرة والحرير والمخمل والدنيم العصري',
    bio: 'Rawan draws inspiration from evening light moving across mulberry silk, plush velvet, and noble denim weaves; shaping balanced silhouettes created for both everyday presence and refined occasions.',
    arabicBio:
      'تستوحي روان قدور تصاميمها من انسيابية الضوء على الحرير والمخمل والدنيم المتوازن؛ فتمنح كل إطلالة يومية أو مسائية لمسة أنثوية هادئة تحتفي بالتفاصيل وتفرد اللحظة.',
    monogram: 'R·Q',
    image: designerRawanImg,
    linkedCodes: [
      'LF-FB-WD-BR-01-M',
      'LF-SKT-PLT-LV-01-M',
      'LF-SH-SAT-CR-01-M',
      'LF-TP-KNT-OL-01-M',
      'LF-WL-CAP-BGND-10-M',
      'LF-JK-PFR-CR-05-M',
      'LF-TP-SAT-CR-05-M',
      'LF-SH-PUF-PS-09-M',
      'LF-TP-KNT-CR-02-M',
      'LF-TP-CRD-BG-04-M',
      'LF-FB-PAL-BGND-05-M',
      'LF-FB-WD-BR-02-M',
      'LF-DN-STR-DI-01-M',
      'LF-DN-WD-DI-03-M',
      'LF-DN-MIDI-DI-01-M',
    ],
    isActive: true,
    sortOrder: 1,
  },
];

export const EXCLUSIVE_SKETCHES: ExclusiveSketchItem[] = [
  {
    id: 'sketch-lf01-kensington',
    code: 'LF-WL-OVC-NY-01-M',
    designerId: 'designer-ruba-ashi',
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
    code: 'LF-SH-SAT-CR-01-M',
    designerId: 'designer-rawan-qaddour',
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
    code: 'LF-SKT-PLT-LV-01-M',
    designerId: 'designer-rawan-qaddour',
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

export const CUSTOM_DESIGNERS_STORAGE_KEY = 'lf_custom_designers_v2';

export function normalizeSkuCode(code: string): string {
  return code.trim().toUpperCase();
}

export function findDesignerBySku(
  designers: DesignerProfile[],
  code: string
): DesignerProfile | undefined {
  const target = normalizeSkuCode(code);
  const standardizedTarget = standardizeLegacyOrCustomSku(target);
  if (!target) return undefined;
  return designers.find(
    (d) =>
      d.isActive &&
      d.linkedCodes.some((c) => {
        const normC = normalizeSkuCode(c);
        return (
          normC === target ||
          normC === standardizedTarget ||
          standardizeLegacyOrCustomSku(normC) === standardizedTarget
        );
      })
  );
}
