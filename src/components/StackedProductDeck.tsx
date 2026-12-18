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
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const addedTimerRef = useRef<number | null>(null);

  // Deduplicate pieces by unique ID so shifting/filtered decks never collide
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

  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
    lockedAxis: 'none' | 'x' | 'y';
  } | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  // Reset to first card when the filtered list changes
  const piecesSignature = uniquePieces.map((p) => p.id).join('|');
  useEffect(() => {
    setActiveIndex(0);
    setDragX(0);
    setIsDragging(false);
  }, [piecesSignature]);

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

  const total = uniquePieces.length;
  const safeIndex = activeIndex % total;

  const goNext = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const goPrev = () => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest(
        'button, a, input, select, label, form, [role="radio"], [role="button"]'
      )
    ) {
      return;
    }
    pointerStartRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lockedAxis: 'none',
    };
    suppressNextClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (start.lockedAxis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        start.lockedAxis = 'x';
        setIsDragging(true);
        suppressNextClickRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures on synthetic/touch pointers
        }
      } else {
        start.lockedAxis = 'y';
        return;
      }
    }

    if (start.lockedAxis === 'x') {
      const clamped = Math.max(-180, Math.min(180, dx));
      setDragX(clamped);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;

    if (start.lockedAxis === 'x') {
      const dx = e.clientX - start.x;
      if (dx <= -44) {
        goNext();
      } else if (dx >= 44) {
        goPrev();
      }
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 120);
    }

    pointerStartRef.current = null;
    setIsDragging(false);
    setDragX(0);
  };

  const maxVisibleLayers = Math.min(3, total);
  const stackOffsets: number[] = [];
  for (let offset = maxVisibleLayers - 1; offset >= 0; offset -= 1) {
    stackOffsets.push(offset);
  }

  return (
    <div
      className="deck-showcase-root"
      role="region"
      aria-roledescription="carousel"
      aria-label={deckAriaLabel}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (isAr) goPrev();
          else goNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (isAr) goNext();
          else goPrev();
        }
      }}
    >
      <div className="deck-stage-row">
        {/* Previous Arrow Button (Desktop side flank) */}
        <button
          type="button"
          className="deck-side-arrow is-prev"
          onClick={goPrev}
          disabled={total <= 1}
          aria-label={isAr ? 'البطاقة السابقة' : 'Previous card'}
          title={isAr ? 'البطاقة السابقة' : 'Previous'}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d={isAr ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Interactive Stacked Deck Viewport */}
        <div className="deck-cards-stage">
          {stackOffsets.map((offset) => {
            const cardIdx = (safeIndex + offset) % total;
            const piece = uniquePieces[cardIdx];
            const isFront = offset === 0;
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

            const dirFactor = isAr ? -1 : 1;
            const stackShiftX = offset === 1 ? 20 * dirFactor : 40 * dirFactor;
            const stackShiftY = offset === 1 ? 9 : 18;
            const stackRotate = offset === 1 ? 2.2 * dirFactor : 3.4 * dirFactor;
            const stackScale = offset === 0 ? 1 : offset === 1 ? 0.97 : 0.94;

            const dynamicStyle: React.CSSProperties = isFront
              ? {
                  transform: `translate3d(${dragX}px, 0px, 0px) rotate(${(dragX * 0.032).toFixed(2)}deg) scale(1)`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
                  zIndex: 30,
                  opacity: 1,
                }
              : {
                  transform: `translate3d(${stackShiftX}px, ${stackShiftY}px, 0px) rotate(${stackRotate}deg) scale(${stackScale})`,
                  transformOrigin: 'center 62%',
                  transition:
                    'transform 280ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
                  zIndex: offset === 1 ? 20 : 10,
                  opacity: offset === 1 ? 0.96 : 0.9,
                };

            return (
              <article
                key={piece.id}
                className={`deck-glass-card${isFront ? ' is-front' : ` is-depth-${offset}`}${
                  isDragging && isFront ? ' is-dragging' : ''
                }`}
                style={dynamicStyle}
                aria-hidden={!isFront}
                onPointerDown={isFront ? handlePointerDown : undefined}
                onPointerMove={isFront ? handlePointerMove : undefined}
                onPointerUp={isFront ? finishDrag : undefined}
                onPointerCancel={isFront ? finishDrag : undefined}
                onClick={() => {
                  if (!isFront) {
                    setActiveIndex(cardIdx);
                    return;
                  }
                  if (suppressNextClickRef.current) return;
                  onOpenQuickView(piece.id);
                }}
              >
                {!isFront && (
                  <span className="deck-back-corner-sku tabular-nums" dir="ltr">
                    {piece.code}
                  </span>
                )}

                {/* Top Editorial Meta Strip (Wishlist, Share & Active Shade) */}
                <div
                  className="deck-card-top-meta"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="deck-visual-actions">
                    <button
                      type="button"
                      className={`deck-icon-btn${isWishlisted ? ' is-wishlisted' : ''}`}
                      tabIndex={isFront ? 0 : -1}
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
                      tabIndex={isFront ? 0 : -1}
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
                        <circle
                          cx="18"
                          cy="5"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <circle
                          cx="6"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <circle
                          cx="18"
                          cy="19"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Active Color Label */}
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

                {/* Unobstructed Frameless Garment Imagery */}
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

                  {isFront && adminMode && (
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

                  {isFront && renderCardAdminControls(piece)}
                </div>

                {/* Bottom Compact Structured Specs & Purchase Controls */}
                <div
                  className="deck-card-body"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Row 1: SKU + Section Label (start) & Bold Price (end) */}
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

                  {/* Row 2: Garment Name + Interactive Color Circles */}
                  <div className="deck-title-colors-row">
                    <button
                      type="button"
                      className="deck-title-trigger"
                      tabIndex={isFront ? 0 : -1}
                      onClick={() => isFront && onOpenQuickView(piece.id)}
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
                            tabIndex={isFront ? 0 : -1}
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

                  {/* Row 3: Compact Size Buttons */}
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
                          tabIndex={isFront ? 0 : -1}
                          aria-checked={isSelected}
                          className={`deck-size-chip${isSelected ? ' is-active' : ''}`}
                          onClick={() => onUpdateSelection(piece.id, { size: sz })}
                        >
                          {displaySize}
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 4: Single Horizontal Row (Add to Cart + Order via WhatsApp) */}
                  <div className="deck-actions-row">
                    <button
                      type="button"
                      className={`deck-add-bag-btn${justAddedId === piece.id ? ' is-added' : ''}`}
                      tabIndex={isFront ? 0 : -1}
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
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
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
                            ? '✓ تمت الإضافة للسلة'
                            : '✓ Added to Cart'
                          : isAr
                            ? 'أضف إلى السلة'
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
                            tabIndex={isFront ? 0 : -1}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>
                              {isAr ? 'اطلب عبر واتساب' : 'Order WhatsApp'}
                            </span>
                          </a>
                        );
                      }
                      return (
                        <button
                          type="button"
                          className="deck-whatsapp-btn"
                          tabIndex={isFront ? 0 : -1}
                          onClick={() =>
                            onRequestPieceInquiry?.(piece, currentSelection)
                          }
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{isAr ? 'استفسار / طلب' : 'Inquire / Order'}</span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Next Arrow Button (Desktop side flank) */}
        <button
          type="button"
          className="deck-side-arrow is-next"
          onClick={goNext}
          disabled={total <= 1}
          aria-label={isAr ? 'البطاقة التالية' : 'Next card'}
          title={isAr ? 'البطاقة التالية' : 'Next'}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d={isAr ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Bottom Deck Navigation Bar (Mobile & Desktop unified controls + 1 / N Counter) */}
      <div className="deck-bottom-nav">
        <button
          type="button"
          className="deck-nav-btn"
          onClick={goPrev}
          disabled={total <= 1}
          aria-label={isAr ? 'البطاقة السابقة' : 'Previous card'}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d={isAr ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{isAr ? 'السابق' : 'Prev'}</span>
        </button>

        <div className="deck-counter-wrap">
          <span className="deck-counter-num tabular-nums" dir="ltr">
            {safeIndex + 1} / {total}
          </span>
          <span className="deck-swipe-hint">
            {isAr ? 'اسحبي يميناً أو يساراً للتقليب' : 'Swipe card to browse'}
          </span>
        </div>

        <button
          type="button"
          className="deck-nav-btn"
          onClick={goNext}
          disabled={total <= 1}
          aria-label={isAr ? 'البطاقة التالية' : 'Next card'}
        >
          <span>{isAr ? 'التالي' : 'Next'}</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d={isAr ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};
