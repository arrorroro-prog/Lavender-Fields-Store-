import { OccasionId } from './capsule';
import storyUniversityImg from '../assets/images/story_university_chapter_1796645476679.jpg';
import storyAmbitionImg from '../assets/images/story_ambition_chapter_1796645476537.jpg';
import storyMotherhoodImg from '../assets/images/story_motherhood_chapter_1796645476655.jpg';
import storyTravelImg from '../assets/images/story_travel_chapter_1796645478488.jpg';
import occasionWorkImg from '../assets/images/occasion_work_university_1796644539279.jpg';
import occasionEveningImg from '../assets/images/occasion_evening_party_1796644538595.jpg';
import occasionCasualImg from '../assets/images/occasion_casual_everyday_1796644538956.jpg';
import occasionRamadanEidImg from '../assets/images/occasion_ramadan_eid_1796644540038.jpg';

export const BRAND_TAGLINE = {
  ar: 'لافندر.. يرافقكِ في كل حكاية',
  en: 'Lavender.. With You in Every Story',
  combined: 'لافندر.. يرافقكِ في كل حكاية | Lavender.. With You in Every Story',
};

export const VIDEO_OUTRO_SIGNATURE = {
  ar: 'لافندر.. حيث يتجسد الرداء في كل حكاية',
  en: 'Lavender.. Where the Garment Embodies Every Story',
};

export const SHARE_LEAD_TEXT =
  'اكتشفي إطلالتكِ من لافندر.. يرافقكِ في كل حكاية';

export const BRAND_PHILOSOPHY = {
  kickerAr: 'فلسفة الدار · الهوية الفكرية',
  kickerEn: 'Brand Manifesto · Our Philosophy',
  titleAr: 'فلسفة لافندر',
  titleEn: 'Our Philosophy',
  bodyAr:
    'في لافندر، نؤمن أن الأزياء ليست مجرد أقمشة تُرتدى، بل هي رفيقة دربكِ في كل محطة من محطات حياتكِ؛ من خطواتكِ الأولى في الجامعة، إلى نجاحاتكِ في العمل، ودفء أمومتكِ، ولحظات السفر واللقاء. نصمم لكل امرأة رداءً يجسد أنوثتها، رقيّها، وحكايتها الخاصة.',
  bodyEn:
    'At Lavender, we believe fashion is never merely fabric—it is your quiet companion at every milestone of your life: from your first steps at university to your achievements at work, the warmth of motherhood, and cherished moments of travel and gathering. For every woman, we design a garment that embodies her femininity, poise, and her very own story.',
  milestones: [
    {
      id: 'university',
      ar: 'حكاية جامعة',
      en: 'University Steps',
      storyId: 'story-university',
    },
    {
      id: 'ambition',
      ar: 'حكاية طموح وعمل',
      en: 'Career & Ambition',
      storyId: 'story-ambition',
    },
    {
      id: 'motherhood',
      ar: 'حكاية أمومة دافئة',
      en: 'Warmth of Motherhood',
      storyId: 'story-motherhood',
    },
    {
      id: 'travel',
      ar: 'حكاية سفر ولقاء',
      en: 'Travel & Gatherings',
      storyId: 'story-travel',
    },
  ],
};

export interface LavenderStoryChapter {
  id: string;
  chapterNameAr: string;
  chapterNameEn: string;
  titleAr: string;
  titleEn: string;
  narrativeAr: string;
  narrativeEn: string;
  durationSec: number;
  posterImage: string;
  secondaryImage: string;
  posterAltAr: string;
  posterAltEn: string;
  linkedOccasion: OccasionId;
}

export const LAVENDER_STORY_CHAPTERS: LavenderStoryChapter[] = [
  {
    id: 'story-university',
    chapterNameAr: 'حكاية جامعة',
    chapterNameEn: 'University Story',
    titleAr: 'خطواتكِ الأولى نحو المستقبل بثقة وأناقة',
    titleEn: 'First Steps on Campus in Quiet Poise',
    narrativeAr:
      'معاطف الترنش الكلاسيكية، القمصان القطنية المتقنة، وقصّات الدنيم المريحة تمنحكِ إطلالة صباحية متوازنة في أروقة الجامعة.',
    narrativeEn:
      'Tailored trench coats, crisp cotton-poplin shirts, and structured denim cuts crafted for effortless morning confidence across campus.',
    durationSec: 15,
    posterImage: storyUniversityImg,
    secondaryImage: occasionCasualImg,
    posterAltAr:
      'حكاية جامعة: طالبة أنيقة ترتدي معطف ترنش جملي وقميصاً عاجياً وجينز مستقيم في ساحة الجامعة',
    posterAltEn:
      'University Story film still: tailored camel trench coat over ivory silk shirt and straight denim in golden sunlit courtyard',
    linkedOccasion: 'back-to-campus',
  },
  {
    id: 'story-ambition',
    chapterNameAr: 'حكاية طموح',
    chapterNameEn: 'Ambition Story',
    titleAr: 'حضورٌ واثق في اجتماعاتكِ وإنجازاتكِ اليومية',
    titleEn: 'Commanding Grace in Work & Leadership',
    narrativeAr:
      'تفصيل الجوخ الفاخر، جاكيتات البليزر المحددة، وبناطيل الجبردين السميك صُممت لترافق طموحكِ العملي برقيّ هادئ.',
    narrativeEn:
      'Double-faced wool overcoats, structured blazers, and crisp gabardine trousers sculpted to reflect clarity and authority at work.',
    durationSec: 15,
    posterImage: storyAmbitionImg,
    secondaryImage: occasionWorkImg,
    posterAltAr:
      'حكاية طموح: سيدة أعمال واثقة ترتدي بليزر ومعطف جوخ كحلي في رواق معماري مضاء',
    posterAltEn:
      'Ambition Story film still: confident woman in tailored midnight navy wool blazer and overcoat in limestone gallery',
    linkedOccasion: 'work',
  },
  {
    id: 'story-motherhood',
    chapterNameAr: 'حكاية أمومة',
    chapterNameEn: 'Motherhood Story',
    titleAr: 'دفءٌ حنون يجمع بين النعومة والأناقة الخالدة',
    titleEn: 'Gentle Warmth & Effortless Grace at Home',
    narrativeAr:
      'كارديغانات الكشمير المخلوط، الكنزات الصوفية الناعمة، والألوان الكريمية الدافئة تمنحكِ راحة احتضانية تليق بلحظاتكِ العائلية.',
    narrativeEn:
      'Whisper-soft cashmere cardigans, brushed merino knits, and warm cream tailoring offering serene comfort for cherished family moments.',
    durationSec: 15,
    posterImage: storyMotherhoodImg,
    secondaryImage: occasionCasualImg,
    posterAltAr:
      'حكاية أمومة: أم أنيقة تستمتع بلحظة هادئة في المنزل الدافئ بكنزة كشمير كريمية وبنطال صوف ناعم',
    posterAltEn:
      'Motherhood Story film still: serene woman wearing cream cashmere knit cardigan and pleated wool trousers in sunlit limestone room',
    linkedOccasion: 'casual',
  },
  {
    id: 'story-travel',
    chapterNameAr: 'حكاية سفر ولقاء',
    chapterNameEn: 'Travel & Gathering Story',
    titleAr: 'ذكريات السفر وأمسيات اللقاءات الساحرة',
    titleEn: 'Moments of Travel & Luminous Gatherings',
    narrativeAr:
      'كابات الصوف المنسدلة، بلوزات الساتان الحريرية، والتنانير المكسّرة تروي معكِ فصول السفر والسهرات والأعياد بأبهى تفاصيلها.',
    narrativeEn:
      'Draped wool capes, lustrous mulberry silk blouses, and knife-pleated skirts woven for unforgettable journeys and evening celebrations.',
    durationSec: 15,
    posterImage: storyTravelImg,
    secondaryImage: occasionRamadanEidImg || occasionEveningImg,
    posterAltAr:
      'حكاية سفر ولقاء: إطلالة سفر ومساء بكاب شتوي وتنورة حرير بكسرات بلون لافندر أمام الأقواس الحجرية عند الغروب',
    posterAltEn:
      'Travel & Gathering Story film still: wool cape coat and pastel lavender pleated silk skirt overlooking golden-hour stone arches',
    linkedOccasion: 'ramadan-eid',
  },
];
