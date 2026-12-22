import React, { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CapsulePiece,
  COLOR_MAP,
  ColorId,
  Language,
  SIZES,
  SizeLabel,
} from '../data/capsule';
import { isImageValidForPiece } from '../data/catalogSanitizer';
import { AtelierGarmentPlate } from './AtelierGarmentPlate';

export interface StackedProductDeckProps {
  pieces: CapsulePiece[];
  lang: Language;
  deckAriaLabel: string;
  getPieceSelection: (piece: CapsulePiece) => {
    colorId: ColorId;
    size: SizeLabel;
  };
  onUpdateSelection: (
    pieceId: string,
    patch: Partial<{ colorId: ColorId; size: SizeLabel }>
  ) => void;
  wishlist: string[];
  onToggleWishlist: (pieceId: string) => void;
  onSharePiece: (piece: CapsulePiece) => void;
  onOpenQuickView: (pieceId: string) => void;
  onAddToBag: (piece: CapsulePiece, colorId: ColorId, size: SizeLabel) => void;
  buildWhatsappHref: (
    piece: CapsulePiece,
    sel: { colorId: ColorId; size: SizeLabel }
  ) => string | null;
  onRequestPieceInquiry?: (
    piece: CapsulePiece,
    sel: { colorId: ColorId; size: SizeLabel }
  ) => void;
  customPhotos: Record<string, string>;
  brokenImages: Record<string, boolean>;
  onImageError: (pieceId: string) => void;
  onUploadCustomPhoto: (
    pieceId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => void;
  adminMode: boolean;
  renderCardAdminControls: (piece: CapsulePiece) => React.ReactNode;
  renderCardPriceBlock: (piece: CapsulePiece) => React.ReactNode;
  getSectionLabel: (piece: CapsulePiece) => string;
  emptyContent?: React.ReactNode;
}

export const StackedProductDeck: React.FC<StackedProductDeckProps> = ({
  pieces,
  lang,
  deckAriaLabel,
  getPieceSelection,
  onUpdateSelection,
  wishlist,
  onToggleWishlist,
  onSharePiece,
  onOpenQuickView,
  onAddToBag,
  buildWhatsappHref,
  onRequestPieceInquiry,
  customPhotos,
  brokenImages,
  onImageError,
  onUploadCustomPhoto,
  adminMode,
  renderCardAdminControls,
  renderCardPriceBlock,
  getSectionLabel,
  emptyContent,
}) => {
  const isAr = lang === 'ar';
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const addedTimerRef = useRef<number | null>(null);

  const uniquePieces = useMemo(() => {
    const seen = new Set<string>();
    const list: CapsulePiece[] = [];
    for (const item of pieces) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
    }
    return list;
  }, [pieces]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  if (uniquePieces.length === 0) {
    return (
      <div className="deck-empty-shell">
        {emptyContent ?? (
          <div className="gallery-empty-state">
            <p>
              {isAr
                ? 'لا توجد قطع مطابقة لخيارات التصفية الحالية.'
                : 'No pieces match the current filter selection.'}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="deck-showcase-root"
      role="region"
      aria-label={deckAriaLabel}
    >
      <div className="deck-products-grid">
        {uniquePieces.map((piece) => {
          const defaultColorObj =
            COLOR_MAP[piece.defaultColor] ?? COLOR_MAP['pastel-lavender'];
          const currentSelection = getPieceSelection(piece);
          const activeColorObj =
            COLOR_MAP[currentSelection.colorId] ?? defaultColorObj;
          const pieceSpecs =
            (isAr ? piece.arabicSpecs : piece.specs) ?? {
              composition: '',
              weight: '',
              origin: '',
              construction: '',
              care: '',
            };
          const isWishlisted = wishlist.includes(piece.id);
          const pieceTitle = isAr ? piece.arabicName : piece.name;
          const pieceSizes = piece.availableSizes ?? SIZES;
          const sectionLabel = getSectionLabel(piece);

          return (
            <article
              key={piece.id}
              className="deck-glass-card is-grid-item"
              onClick={() => onOpenQuickView(piece.id)}
            >
              {/* Top Editorial Meta Strip (Wishlist, Share & Active Shade) */}
              <div
                className="deck-card-top-meta"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="deck-visual-actions">
                  <button
                    type="button"
                    className={`deck-icon-btn${isWishlisted ? ' is-wishlisted' : ''}`}
                    aria-pressed={isWishlisted}
                    aria-label={
                      isAr
                        ? isWishlisted
                          ? `إزالة ${pieceTitle} من المفضلة`
                          : `إضافة ${pieceTitle} إلى المفضلة`
                        : isWishlisted
                          ? `Remove ${pieceTitle} from wishlist`
                          : `Add ${pieceTitle} to wishlist`
                    }
                    onClick={() => onToggleWishlist(piece.id)}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill={isWishlisted ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    >
                      <path
                        d="M12 20.5s-7.5-4.8-9.4-9.3C1.2 7.8 3.3 4.5 6.8 4.5c2 0 3.6 1 5.2 2.9 1.6-1.9 3.2-2.9 5.2-2.9 3.5 0 5.6 3.3 4.2 6.7-1.9 4.5-9.4 9.3-9.4 9.3Z"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="deck-icon-btn"
                    aria-label={
                      isAr ? `مشاركة ${pieceTitle}` : `Share ${pieceTitle}`
                    }
                    title={isAr ? 'مشاركة الموديل' : 'Share Model'}
                    onClick={() => onSharePiece(piece)}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                      <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="1.8" />
                      <path
                        d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>

                <div className="deck-color-badge">
                  <span
                    className="deck-color-badge-dot"
                    style={{ backgroundColor: activeColorObj.hex }}
                    aria-hidden="true"
                  />
                  <span>
                    {isAr ? activeColorObj.arabicName : activeColorObj.name}
                  </span>
                </div>
              </div>

              {/* Clean Strict-Bound Garment Imagery */}
              <div className="deck-card-visual">
                {(() => {
                  const customUrl = customPhotos[piece.id];
                  const validCustomUrl =
                    customUrl &&
                    isImageValidForPiece(piece, customUrl) &&
                    !failedImageUrls[`${piece.id}::${customUrl}`]
                      ? customUrl
                      : undefined;
                  const validCanonicalUrl =
                    piece.image &&
                    isImageValidForPiece(piece, piece.image) &&
                    !failedImageUrls[`${piece.id}::${piece.image}`]
                      ? piece.image
                      : undefined;
                  const resolvedImageUrl = validCustomUrl ?? validCanonicalUrl;
                  const isCanonicalFallback =
                    !validCustomUrl && Boolean(validCanonicalUrl);
                  const showImage =
                    Boolean(resolvedImageUrl) &&
                    (!brokenImages[piece.id] || isCanonicalFallback);

                  if (showImage && resolvedImageUrl) {
                    return (
                      <img
                        key={`${piece.id}::${resolvedImageUrl}`}
                        src={resolvedImageUrl}
                        alt={isAr ? piece.arabicImageAlt : piece.imageAlt}
                        className="deck-card-img"
                        draggable={false}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => {
                          setFailedImageUrls((prev) => ({
                            ...prev,
                            [`${piece.id}::${resolvedImageUrl}`]: true,
                          }));
                          if (!validCustomUrl || !validCanonicalUrl) {
                            onImageError(piece.id);
                          }
                        }}
                      />
                    );
                  }

                  const isBottomCategory =
                    piece.category === 'Denim' ||
                    piece.category === 'Fabric Trousers' ||
                    piece.category === 'Skirts';

                  return (
                    <AtelierGarmentPlate
                      variant={
                        piece.atelierPlate ??
                        (isBottomCategory ? 'belgravia' : 'solace')
                      }
                      colorId={currentSelection.colorId}
                      code={piece.code}
                      title={pieceTitle}
                      weightLabel={pieceSpecs.weight.split('·')[0].trim()}
                      lang={lang}
                    />
                  );
                })()}

                {adminMode && (
                  <label
                    className="upload-photo-trigger deck-upload-trigger"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only-file"
                      aria-label={
                        isAr
                          ? `رفع صورة مخصصة لـ ${piece.arabicName}`
                          : `Upload custom photo for ${piece.name}`
                      }
                      onChange={(e) => onUploadCustomPhoto(piece.id, e)}
                    />
                    <span>{isAr ? 'تغيير الصورة' : 'Photo'}</span>
                  </label>
                )}

                {renderCardAdminControls(piece)}
              </div>

              {/* Structured Specs & Purchase Controls */}
              <div
                className="deck-card-body"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="deck-sku-price-row">
                  <div className="deck-sku-meta">
                    <span className="gallery-sku tabular-nums">
                      {`SKU: ${piece.code}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="deck-section-label">{sectionLabel}</span>
                  </div>
                  <div className="deck-price-wrap">
                    {renderCardPriceBlock(piece)}
                  </div>
                </div>

                <div className="deck-title-colors-row">
                  <button
                    type="button"
                    className="deck-title-trigger"
                    onClick={() => onOpenQuickView(piece.id)}
                  >
                    {pieceTitle}
                  </button>

                  <div
                    className="deck-color-circles"
                    role="radiogroup"
                    aria-label={
                      isAr
                        ? `اختاري اللون لـ ${piece.arabicName}`
                        : `Select shade for ${piece.name}`
                    }
                  >
                    {(Array.isArray(piece.availableColors) &&
                    piece.availableColors.length > 0
                      ? piece.availableColors
                      : [defaultColorObj.id]
                    ).map((cid) => {
                      const c = COLOR_MAP[cid];
                      if (!c) return null;
                      const isSelected = currentSelection.colorId === cid;
                      const cLabel = isAr ? c.arabicName : c.name;
                      return (
                        <button
                          key={cid}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          aria-label={cLabel}
                          title={cLabel}
                          className={`deck-color-dot-btn${
                            isSelected ? ' is-active' : ''
                          }${cid === defaultColorObj.id ? ' is-default' : ''}`}
                          onClick={() =>
                            onUpdateSelection(piece.id, { colorId: cid })
                          }
                        >
                          <span
                            className="deck-color-dot-fill"
                            style={{ backgroundColor: c.hex }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={`deck-sizes-row ${
                    pieceSizes.length === 1
                      ? 'is-one'
                      : pieceSizes.length === 2
                        ? 'is-two'
                        : pieceSizes.length === 3
                          ? 'is-three'
                          : pieceSizes.length === 4
                            ? 'is-four'
                            : pieceSizes.length === 5
                              ? 'is-five'
                              : pieceSizes.length === 6
                                ? 'is-six'
                                : 'is-seven'
                  }`}
                  role="radiogroup"
                  aria-label={
                    isAr
                      ? `اختاري المقاس لـ ${piece.arabicName}`
                      : `Select size for ${piece.name}`
                  }
                >
                  {pieceSizes.map((sz) => {
                    const isSelected = currentSelection.size === sz;
                    const displaySize =
                      sz === 'One Size' && isAr ? 'مقاس موحد' : sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`deck-size-chip${isSelected ? ' is-active' : ''}`}
                        onClick={() => onUpdateSelection(piece.id, { size: sz })}
                      >
                        {displaySize}
                      </button>
                    );
                  })}
                </div>

                <div className="deck-actions-row">
                  <button
                    type="button"
                    className={`deck-add-bag-btn${justAddedId === piece.id ? ' is-added' : ''}`}
                    onClick={() => {
                      onAddToBag(
                        piece,
                        currentSelection.colorId,
                        currentSelection.size
                      );
                      setJustAddedId(piece.id);
                      if (addedTimerRef.current) {
                        window.clearTimeout(addedTimerRef.current);
                      }
                      addedTimerRef.current = window.setTimeout(() => {
                        setJustAddedId(null);
                      }, 1100);
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M6 7h12l1.2 13H4.8L6 7Z"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M9 7V5.5a3 3 0 0 1 6 0V7"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span>
                      {justAddedId === piece.id
                        ? isAr
                          ? '✓ أُضيف'
                          : '✓ Added'
                        : isAr
                          ? 'أضف للسلة'
                          : 'Add to Cart'}
                    </span>
                  </button>

                  {(() => {
                    const waHref = buildWhatsappHref(piece, currentSelection);
                    if (waHref) {
                      return (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="deck-whatsapp-btn"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path
                              d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                        </a>
                      );
                    }
                    return (
                      <button
                        type="button"
                        className="deck-whatsapp-btn"
                        onClick={() =>
                          onRequestPieceInquiry?.(piece, currentSelection)
                        }
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>{isAr ? 'استفسار' : 'Inquire'}</span>
                      </button>
                    );
                  })()}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
