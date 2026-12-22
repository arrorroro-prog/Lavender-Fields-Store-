import React, { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CapsulePiece,
  COLOR_MAP,
  ColorId,
  Language,
  SizeLabel,
} from '../data/capsule';
import {
  getFallbackImageForPiece,
  isImageValidForPiece,
} from '../data/catalogSanitizer';
import { PieceStockSummary } from '../data/skuStoreBridge';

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
  pageSize?: number;
  enablePagination?: boolean;
  gridTopRefId?: string;
  getPieceStockSummary?: (piece: CapsulePiece) => PieceStockSummary;
}

export const StackedProductDeck: React.FC<StackedProductDeckProps> = ({
  pieces,
  lang,
  deckAriaLabel,
  getPieceSelection,
  onUpdateSelection,
  wishlist,
  onToggleWishlist,
  onOpenQuickView,
  customPhotos,
  brokenImages,
  onImageError,
  onUploadCustomPhoto,
  adminMode,
  renderCardAdminControls,
  renderCardPriceBlock,
  emptyContent,
  pageSize = 8,
  enablePagination = true,
  gridTopRefId,
  getPieceStockSummary,
}) => {
  const isAr = lang === 'ar';
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [failedImageUrls, setFailedImageUrls] = useState<Record<string, boolean>>({});
  const rootRef = useRef<HTMLDivElement | null>(null);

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

  // Reset back to page 1 whenever the filtered category/search signature changes
  const piecesSignature = useMemo(
    () => uniquePieces.map((p) => p.id).join('|'),
    [uniquePieces]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [piecesSignature, pageSize]);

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

  const effectivePageSize = enablePagination && pageSize > 0 ? pageSize : uniquePieces.length;
  const totalPages = Math.max(1, Math.ceil(uniquePieces.length / effectivePageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * effectivePageSize;
  const visiblePagePieces = uniquePieces.slice(startIndex, startIndex + effectivePageSize);

  const handleSelectPage = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    const target = gridTopRefId ? document.getElementById(gridTopRefId) : rootRef.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div
      ref={rootRef}
      className="boutique-grid-root"
      role="region"
      aria-label={deckAriaLabel}
    >
      <div className="boutique-products-grid">
        {visiblePagePieces.map((piece) => {
          const defaultColorObj =
            COLOR_MAP[piece.defaultColor] ?? COLOR_MAP['pastel-lavender'];
          const currentSelection = getPieceSelection(piece);
          const isWishlisted = wishlist.includes(piece.id);
          const pieceTitle = isAr ? piece.arabicName : piece.name;

          // Resolve strictly bound photo -> canonical image -> automatic same-category fallback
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
          const autoFallbackUrl = getFallbackImageForPiece(piece);
          const primaryImageUrl = validCustomUrl ?? validCanonicalUrl;
          const showPrimary =
            Boolean(primaryImageUrl) &&
            (!brokenImages[piece.id] || Boolean(validCanonicalUrl && !validCustomUrl));
          const resolvedImageUrl = showPrimary && primaryImageUrl ? primaryImageUrl : autoFallbackUrl;
          const colorIds =
            Array.isArray(piece.availableColors) && piece.availableColors.length > 0
              ? piece.availableColors
              : [defaultColorObj.id];
          const stockSummary = getPieceStockSummary ? getPieceStockSummary(piece) : null;
          const isCardOutOfStock = Boolean(stockSummary?.isOutOfStock);

          return (
            <article
              key={piece.id}
              className={`boutique-clean-card${isCardOutOfStock ? ' is-sold-out' : ''}`}
              onClick={() => onOpenQuickView(piece.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenQuickView(piece.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={
                isAr
                  ? `عرض تفاصيل ${pieceTitle}`
                  : `Quick view ${pieceTitle}`
              }
            >
              {/* Tall Portrait Product Image Container */}
              <div className="boutique-card-media">
                <img
                  key={`${piece.id}::${resolvedImageUrl}`}
                  src={resolvedImageUrl}
                  alt={isAr ? piece.arabicImageAlt || pieceTitle : piece.imageAlt || pieceTitle}
                  className="boutique-card-img"
                  draggable={false}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const failedSrc = e.currentTarget.src;
                    if (!failedImageUrls[`${piece.id}::${resolvedImageUrl}`]) {
                      setFailedImageUrls((prev) => ({
                        ...prev,
                        [`${piece.id}::${resolvedImageUrl}`]: true,
                      }));
                    }
                    if (failedSrc !== autoFallbackUrl && resolvedImageUrl !== autoFallbackUrl) {
                      e.currentTarget.src = autoFallbackUrl;
                    } else if (!validCustomUrl || !validCanonicalUrl) {
                      onImageError(piece.id);
                    }
                  }}
                />

                {/* Minimal Top Wishlist Action */}
                <button
                  type="button"
                  className={`boutique-wishlist-btn${isWishlisted ? ' is-wishlisted' : ''}`}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleWishlist(piece.id);
                  }}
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
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                {/* Minimal Sold-Out Badge (only rendered when synced inventory reaches 0) */}
                {isCardOutOfStock && (
                  <span className="boutique-soldout-badge">
                    {isAr ? 'نفدت الكمية' : 'Out of Stock'}
                  </span>
                )}

                {/* Subtle Hover Quick View Prompt (Desktop) */}
                <span className="boutique-quickview-hint" aria-hidden="true">
                  {isAr ? 'معاينة سريعة' : 'Quick View'}
                </span>

                {/* Admin Photo Upload & Edit Controls (Hidden for Public) */}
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

              {/* Clean Minimal Exterior: Name, Price, and Color Circles ONLY */}
              <div className="boutique-card-info">
                <h3 className="boutique-card-title">{pieceTitle}</h3>

                <div className="boutique-card-price tabular-nums">
                  {renderCardPriceBlock(piece)}
                </div>

                <div
                  className="boutique-card-swatches"
                  role="radiogroup"
                  aria-label={
                    isAr
                      ? `الألوان المتوفرة لـ ${piece.arabicName}`
                      : `Available colors for ${piece.name}`
                  }
                  onClick={(e) => e.stopPropagation()}
                >
                  {colorIds.slice(0, 6).map((cid) => {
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
                        className={`boutique-color-dot${isSelected ? ' is-active' : ''}`}
                        onClick={() => onUpdateSelection(piece.id, { colorId: cid })}
                      >
                        <span
                          className="boutique-color-dot-fill"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                  {colorIds.length > 6 && (
                    <span className="boutique-swatch-more tabular-nums" aria-hidden="true">
                      +{colorIds.length - 6}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Elegant Numbered Pagination (1, 2, 3, 4...) — RTL Natural Order */}
      {enablePagination && totalPages > 1 && (
        <nav
          className="boutique-pagination"
          dir={isAr ? 'rtl' : 'ltr'}
          aria-label={isAr ? 'ترقيم صفحات المنتجات' : 'Product pages pagination'}
        >
          <button
            type="button"
            className="boutique-page-nav"
            disabled={safePage <= 1}
            onClick={() => handleSelectPage(safePage - 1)}
            aria-label={isAr ? 'الصفحة السابقة' : 'Previous page'}
          >
            {isAr ? 'السابق' : 'Prev'}
          </button>

          <div className="boutique-page-numbers">
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                className={`boutique-page-num tabular-nums${num === safePage ? ' is-active' : ''}`}
                aria-current={num === safePage ? 'page' : undefined}
                aria-label={isAr ? `صفحة ${num}` : `Page ${num}`}
                onClick={() => handleSelectPage(num)}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="boutique-page-nav"
            disabled={safePage >= totalPages}
            onClick={() => handleSelectPage(safePage + 1)}
            aria-label={isAr ? 'الصفحة التالية' : 'Next page'}
          >
            {isAr ? 'التالي' : 'Next'}
          </button>
        </nav>
      )}
    </div>
  );
};
