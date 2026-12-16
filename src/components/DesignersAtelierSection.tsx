import { useState } from 'react';
import { Language } from '../data/capsule';
import {
  ATELIER_MOTTO,
  DesignerProfile,
  EXCLUSIVE_SKETCHES,
  ExclusiveSketchItem,
} from '../data/designersAtelier';

interface DesignersAtelierSectionProps {
  lang: Language;
  designers: DesignerProfile[];
  activeDesignerId: string | null;
  whatsappE164?: string;
  onViewDesignerDesigns: (designer: DesignerProfile) => void;
  onOrderSketchDesign: (skuCode: string) => void;
}

function buildCustomTailoringWhatsAppUrl(
  lang: Language,
  item: ExclusiveSketchItem,
  designerName: string,
  whatsappE164: string
): string {
  const cleanDigits = whatsappE164.replace(/\D/g, '');
  if (!cleanDigits) return '';
  const text =
    lang === 'ar'
      ? `مرحباً لافندر فيلدز،\nأرغب في طلب تفصيل خاص بمقاسي من قسم "من الرسمة إلى الواقع":\n• اسم التصميم: ${item.titleAr}\n• كود الموديل (SKU): ${item.code}\n• المصممة: ${designerName}\n• نوع القماش: ${item.fabricAr}\nيرجى تزويدي بخطوات أخذ المقاسات وموعد التسليم.`
      : `Hello Lavender Fields,\nI would like to request custom-fit atelier tailoring from "From Sketch to Reality":\n• Design: ${item.titleEn}\n• SKU Code: ${item.code}\n• Designer: ${designerName}\n• Fabric: ${item.fabricEn}\nPlease share sizing measurement steps and lead time.`;

  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(text)}`;
}

export function DesignersAtelierSection({
  lang,
  designers,
  activeDesignerId,
  whatsappE164 = '',
  onViewDesignerDesigns,
  onOrderSketchDesign,
}: DesignersAtelierSectionProps) {
  const isAr = lang === 'ar';
  const motto = ATELIER_MOTTO[lang];
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const activeDesigners = designers.filter((d) => d.isActive);

  return (
    <section
      id="designers-atelier"
      className="atelier-section"
      aria-labelledby="atelier-heading"
    >
      <div className="container">
        {/* 1) Atelier Manifesto Intro */}
        <header className="atelier-header">
          <span className="atelier-eyebrow">{motto.eyebrow}</span>
          <h2 id="atelier-heading" className="atelier-title">
            {isAr ? 'المصممين والتصاميم' : 'Designers & Atelier'}
          </h2>
          <p className="atelier-motto-quote">{motto.title}</p>
          <p className="atelier-subtitle">{motto.subtitle}</p>
        </header>

        {/* 2) Designer Profiles Grid */}
        <div className="atelier-subhead-row">
          <div>
            <h3 className="atelier-subhead-title">
              {isAr ? 'ملفات مصممي الدار' : 'House Designer Profiles'}
            </h3>
            <p className="atelier-subhead-desc">
              {isAr
                ? 'اختاري أي مصممة لاستعراض مجموعتها المربوطة بأكواد التشكيلة مباشرة.'
                : 'Select any house couturier to explore her curated SKU creations inside the collection.'}
            </p>
          </div>
          <span className="atelier-count-label">
            {isAr
              ? `${activeDesigners.length} مصممين في أتيليه لافندر`
              : `${activeDesigners.length} Atelier Designers`}
          </span>
        </div>

        <div className="designers-grid">
          {activeDesigners.map((designer) => {
            const displayName = isAr ? designer.arabicName : designer.name;
            const displaySpecialty = isAr
              ? designer.arabicSpecialty
              : designer.specialty;
            const displayBio = isAr ? designer.arabicBio : designer.bio;
            const showPortrait =
              Boolean(designer.image) && !brokenImages[designer.id];
            const isSelected = activeDesignerId === designer.id;

            return (
              <article
                key={designer.id}
                className={`designer-card${isSelected ? ' is-selected' : ''}`}
              >
                <div className="designer-media-wrap">
                  {showPortrait ? (
                    <img
                      src={designer.image}
                      alt={displayName}
                      className="designer-portrait-img"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [designer.id]: true,
                        }))
                      }
                    />
                  ) : (
                    <div
                      className="designer-monogram-crest"
                      aria-hidden="true"
                    >
                      <span className="designer-monogram-letters">
                        {designer.monogram || 'L·F'}
                      </span>
                      <span className="designer-monogram-caption">
                        LAVENDER ATELIER
                      </span>
                    </div>
                  )}
                </div>

                <div className="designer-card-body">
                  <div className="designer-meta-line">
                    <span className="designer-monogram-inline">
                      {designer.monogram}
                    </span>
                    <span className="atelier-meta-sep" aria-hidden="true">
                      ·
                    </span>
                    <span className="designer-specialty-text">
                      {displaySpecialty}
                    </span>
                  </div>

                  <h4 className="designer-name">{displayName}</h4>
                  <p className="designer-bio">{displayBio}</p>

                  <div className="designer-sku-summary">
                    {isAr
                      ? `${designer.linkedCodes.length} تصاميم مرتبطة`
                      : `${designer.linkedCodes.length} Linked Designs`}
                    {designer.linkedCodes.length > 0 && (
                      <span className="designer-sku-preview" dir="ltr">
                        {' · '}
                        {designer.linkedCodes.slice(0, 3).join(', ')}
                        {designer.linkedCodes.length > 3 ? '…' : ''}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn ${
                      isSelected ? 'btn-primary' : 'btn-gold-outline'
                    } designer-view-btn`}
                    onClick={() => onViewDesignerDesigns(designer)}
                  >
                    <span>
                      {isAr ? 'استعرض تصاميمه' : 'View Designs'}
                    </span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d={isAr ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'}
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* 3) From Sketch to Reality Showcase */}
        <div className="atelier-sketch-showcase">
          <div className="atelier-subhead-row">
            <div>
              <span className="atelier-eyebrow">
                {isAr
                  ? 'حصرية أتيليه لافندر · SKETCH TO REALITY'
                  : 'ATELIER CRAFT · SKETCH TO REALITY'}
              </span>
              <h3 className="atelier-subhead-title">
                {isAr ? 'من الرسمة إلى الواقع' : 'From Sketch to Reality'}
              </h3>
              <p className="atelier-subhead-desc">
                {isAr
                  ? 'مقارنة بصرية بين المسودة الأولية المرسومة يدوياً والقطعة المنفذة بأجود الأقمشة الطبيعية، مع إمكانية تفصيل كل تصميم بمقاسكِ الخاص.'
                  : 'Compare each hand-drawn atelier croquis with its finished tailored silhouette, with bespoke custom-fit ordering available directly via WhatsApp.'}
              </p>
            </div>
          </div>

          <div className="sketch-reality-grid">
            {EXCLUSIVE_SKETCHES.map((item) => {
              const linkedDesigner = designers.find(
                (d) => d.id === item.designerId
              );
              const designerDisplayName = linkedDesigner
                ? isAr
                  ? linkedDesigner.arabicName
                  : linkedDesigner.name
                : isAr
                  ? 'دار لافندر'
                  : 'Lavender House';
              const titleText = isAr ? item.titleAr : item.titleEn;
              const fabricText = isAr ? item.fabricAr : item.fabricEn;
              const noteText = isAr ? item.atelierNoteAr : item.atelierNoteEn;

              return (
                <article key={item.id} className="sketch-card">
                  <div className="sketch-dual-frame">
                    <figure className="sketch-plate">
                      <img
                        src={item.sketchImage}
                        alt={
                          isAr
                            ? `مسودة ${item.titleAr}`
                            : `${item.titleEn} hand-drawn croquis sketch`
                        }
                        className="sketch-plate-img"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <figcaption className="sketch-plate-caption">
                        {isAr ? 'المسودة الأولية · Sketch' : 'Initial Sketch'}
                      </figcaption>
                    </figure>

                    <figure className="sketch-plate">
                      <img
                        src={item.realityImage}
                        alt={
                          isAr
                            ? `التنفيذ الواقعي ${item.titleAr}`
                            : `${item.titleEn} finished garment`
                        }
                        className="sketch-plate-img"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                      <figcaption className="sketch-plate-caption is-reality">
                        {isAr ? 'القطعة المنفذة · Reality' : 'Finished Garment'}
                      </figcaption>
                    </figure>
                  </div>

                  <div className="sketch-card-body">
                    <div className="sketch-meta-row">
                      <span className="sku-meta-text" dir="ltr">
                        {item.code}
                      </span>
                      <span className="atelier-meta-sep" aria-hidden="true">
                        ·
                      </span>
                      <span className="sketch-designer-attr">
                        {isAr
                          ? `المصممة: ${designerDisplayName}`
                          : `By ${designerDisplayName}`}
                      </span>
                    </div>

                    <h4 className="sketch-card-title">{titleText}</h4>
                    <p className="sketch-fabric-line">
                      <strong>
                        {isAr ? 'نوع القماش: ' : 'Fabric: '}
                      </strong>
                      {fabricText}
                    </p>
                    <p className="sketch-atelier-note">{noteText}</p>

                    <div className="sketch-card-actions">
                      <button
                        type="button"
                        className="btn btn-primary sketch-action-btn"
                        onClick={() => onOrderSketchDesign(item.code)}
                      >
                        {isAr ? 'اطلب التصميم' : 'Order Design'}
                      </button>

                      {(() => {
                        const waUrl = buildCustomTailoringWhatsAppUrl(
                          lang,
                          item,
                          designerDisplayName,
                          whatsappE164
                        );
                        if (!waUrl) return null;
                        return (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-gold-outline sketch-action-btn"
                          >
                            <svg
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>
                              {isAr
                                ? 'اطلب تفصيلاً خاصاً بمقاسكِ عبر واتساب'
                                : 'Custom-Fit Tailoring via WhatsApp'}
                            </span>
                          </a>
                        );
                      })()}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
