import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import {
  CAPSULE_PIECES,
  CategoryFilter,
  COLOR_MAP,
  ColorId,
  CURATED_LOOKS,
  CuratedLook,
  FREE_SHIPPING_THRESHOLD,
  getBundleDiscountRate,
  HERO_LOOKBOOK_IMAGE,
  SIZES,
  SizeLabel,
  STANDARD_SHIPPING_FEE,
} from './data/capsule';
import { AtelierGarmentPlate } from './components/AtelierGarmentPlate';

// Setting: Replace with your WhatsApp business phone number
const WHATSAPP_NUMBER = "00963948 899 236";
const WHATSAPP_E164 = WHATSAPP_NUMBER.replace(/\D/g, '').replace(/^00/, '');

interface BagItem {
  pieceId: string;
  colorId: ColorId;
  size: SizeLabel;
  qty: number;
}

interface PieceSelection {
  colorId: ColorId;
  size: SizeLabel;
}

interface OrderReceipt {
  orderNumber: string;
  itemCount: number;
  totalPaid: number;
  savedAmount: number;
  whatsappHref: string;
  messageText: string;
}

const CATEGORY_FILTERS: CategoryFilter[] = [
  'All',
  'Outerwear & Tailoring',
  'Trousers & Skirts',
  'Silk & Knitwear',
];

function formatMoney(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
}

export default function App() {
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('All');

  // Per-look size selection for the 2x2 Curated Outfit Lookbook
  const [lookSizes, setLookSizes] = useState<Record<string, SizeLabel>>(() =>
    CURATED_LOOKS.reduce(
      (acc, look) => {
        acc[look.id] = 'M';
        return acc;
      },
      {} as Record<string, SizeLabel>
    )
  );

  // Per-piece configuration used in Quick-View Modal & Complete Capsule Suite
  const [selections, setSelections] = useState<Record<string, PieceSelection>>(
    () =>
      CAPSULE_PIECES.reduce(
        (acc, piece) => {
          acc[piece.id] = { colorId: piece.defaultColor, size: 'M' };
          return acc;
        },
        {} as Record<string, PieceSelection>
      )
  );

  // Quick-View Modal state
  const [quickViewPieceId, setQuickViewPieceId] = useState<string | null>(null);
  const [qvShowAtelierPlate, setQvShowAtelierPlate] = useState<boolean>(false);

  // Broken-image resilient fallback tracker
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Custom uploaded high-resolution photos keyed by look.id or piece.id
  const [customPhotos, setCustomPhotos] = useState<Record<string, string>>(
    () => {
      try {
        const saved = window.localStorage.getItem('lf_custom_photos_v1');
        return saved ? (JSON.parse(saved) as Record<string, string>) : {};
      } catch {
        return {};
      }
    }
  );

  const handleCustomPhotoUpload = (
    targetId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      const photoUrl = result ?? URL.createObjectURL(file);
      setBrokenImages((prev) => ({ ...prev, [targetId]: false }));
      setCustomPhotos((prev) => {
        const next = { ...prev, [targetId]: photoUrl };
        try {
          window.localStorage.setItem(
            'lf_custom_photos_v1',
            JSON.stringify(next)
          );
        } catch {
          // Exceeded localStorage quota for large high-res photo; keep in-memory
        }
        return next;
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Shopping Bag state
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [orderReceipt, setOrderReceipt] = useState<OrderReceipt | null>(null);
  const [copiedMessage, setCopiedMessage] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let rafId = 0;

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.0,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    return () => {
      cancelAnimationFrame(rafId);
      lenis?.destroy();
      cleanupHeroGl();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (quickViewPieceId) {
          setQuickViewPieceId(null);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, quickViewPieceId]);

  const openQuickView = (pieceId: string) => {
    setQuickViewPieceId(pieceId);
    setQvShowAtelierPlate(false);
  };

  const updatePieceSelection = (
    pieceId: string,
    patch: Partial<PieceSelection>
  ) => {
    setSelections((prev) => ({
      ...prev,
      [pieceId]: { ...prev[pieceId], ...patch },
    }));
  };

  const addItemsToBag = (itemsToAdd: { pieceId: string; colorId: ColorId; size: SizeLabel }[]) => {
    setOrderReceipt(null);
    setBag((prev) => {
      const next = [...prev];
      for (const entry of itemsToAdd) {
        const existingIdx = next.findIndex(
          (item) =>
            item.pieceId === entry.pieceId &&
            item.colorId === entry.colorId &&
            item.size === entry.size
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            qty: next[existingIdx].qty + 1,
          };
        } else {
          next.push({
            pieceId: entry.pieceId,
            colorId: entry.colorId,
            size: entry.size,
            qty: 1,
          });
        }
      }
      return next;
    });
    setDrawerOpen(true);
  };

  const handleShopLook = (look: CuratedLook) => {
    const size = lookSizes[look.id] ?? 'M';
    addItemsToBag(
      look.items.map((it) => ({
        pieceId: it.pieceId,
        colorId: it.colorId,
        size,
      }))
    );
  };

  const handleAddFromQuickView = (pieceId: string) => {
    const cfg = selections[pieceId];
    setQuickViewPieceId(null);
    addItemsToBag([{ pieceId, colorId: cfg.colorId, size: cfg.size }]);
  };

  const handleAddCompleteCapsule = () => {
    addItemsToBag(
      CAPSULE_PIECES.map((piece) => ({
        pieceId: piece.id,
        colorId: selections[piece.id].colorId,
        size: selections[piece.id].size,
      }))
    );
  };

  const updateBagQty = (idx: number, delta: number) => {
    setOrderReceipt(null);
    setBag((prev) => {
      const next = [...prev];
      const target = next[idx];
      if (!target) return prev;
      const newQty = target.qty + delta;
      if (newQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...target, qty: newQty };
      }
      return next;
    });
  };

  const removeBagItem = (idx: number) => {
    setOrderReceipt(null);
    setBag((prev) => prev.filter((_, i) => i !== idx));
  };

  // Filtered capsule pieces for 3-column gallery
  const visiblePieces = useMemo(() => {
    if (activeFilter === 'All') return CAPSULE_PIECES;
    return CAPSULE_PIECES.filter((p) => p.category === activeFilter);
  }, [activeFilter]);

  // Bag totals & automatic bundle + free shipping math
  const bagSummary = useMemo(() => {
    const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = bag.reduce((sum, item) => {
      const piece = CAPSULE_PIECES.find((p) => p.id === item.pieceId);
      return sum + (piece?.price ?? 0) * item.qty;
    }, 0);

    const discountRate = getBundleDiscountRate(totalQty);
    const discountAmount = Math.round(subtotal * discountRate * 100) / 100;
    const discountedSubtotal =
      Math.round((subtotal - discountAmount) * 100) / 100;
    const qualifiesFreeShipping = discountedSubtotal >= FREE_SHIPPING_THRESHOLD;
    const shippingCost =
      totalQty === 0 ? 0 : qualifiesFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
    const finalTotal = Math.round((discountedSubtotal + shippingCost) * 100) / 100;
    const amountToFreeShipping = Math.max(
      0,
      Math.round((FREE_SHIPPING_THRESHOLD - discountedSubtotal) * 100) / 100
    );

    return {
      totalQty,
      subtotal,
      discountRate,
      discountAmount,
      discountedSubtotal,
      qualifiesFreeShipping,
      shippingCost,
      finalTotal,
      amountToFreeShipping,
    };
  }, [bag]);

  const whatsappOrderMessage = useMemo(() => {
    if (bag.length === 0) return '';

    const itemLinesEn = bag
      .map((item) => {
        const piece = CAPSULE_PIECES.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}x ${piece.name} (${color.name}, Size ${item.size}) — ${formatMoney(lineTotal)}`;
      })
      .filter(Boolean)
      .join('\n');

    const itemLinesAr = bag
      .map((item) => {
        const piece = CAPSULE_PIECES.find((p) => p.id === item.pieceId);
        if (!piece) return '';
        const color = COLOR_MAP[item.colorId];
        const lineTotal = piece.price * item.qty;
        return `• ${item.qty}× ${piece.name} / ${piece.arabicName} (اللون: ${color.arabicName}، المقاس: ${item.size}) — ${formatMoney(lineTotal)}`;
      })
      .filter(Boolean)
      .join('\n');

    const discountPct = Math.round(bagSummary.discountRate * 100);
    const discountLineEn =
      bagSummary.discountRate > 0
        ? `Bundle Discount (${discountPct}% off): -${formatMoney(bagSummary.discountAmount)}`
        : 'Bundle Discount: None';

    const discountLineAr =
      bagSummary.discountRate > 0
        ? `خصم المجموعة (${discountPct}%): -${formatMoney(bagSummary.discountAmount)}`
        : 'خصم المجموعة: لا يوجد';

    const shippingLineEn =
      bagSummary.shippingCost === 0
        ? 'Shipping: Complimentary (Free over $150)'
        : `Shipping: ${formatMoney(bagSummary.shippingCost)}`;

    const shippingLineAr =
      bagSummary.shippingCost === 0
        ? 'الشحن: مجاني (للطلبات فوق $150)'
        : `الشحن: ${formatMoney(bagSummary.shippingCost)}`;

    return [
      'LAVENDER FIELDS — Capsule Order',
      'Hello, I would like to complete my order:',
      '',
      itemLinesEn,
      '',
      `Subtotal (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'piece' : 'pieces'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineEn,
      shippingLineEn,
      `Final Total: ${formatMoney(bagSummary.finalTotal)}`,
      '',
      '---',
      '',
      'لافندر فيلدز — طلب مجموعة الكبسولة',
      'مرحباً، أود إتمام طلبي التالي:',
      '',
      itemLinesAr,
      '',
      `المجموع الفرعي (${bagSummary.totalQty} ${bagSummary.totalQty === 1 ? 'قطعة' : 'قطع'}): ${formatMoney(bagSummary.subtotal)}`,
      discountLineAr,
      shippingLineAr,
      `الإجمالي النهائي: ${formatMoney(bagSummary.finalTotal)}`,
    ].join('\n');
  }, [bag, bagSummary]);

  const whatsappHref = useMemo(() => {
    return `https://wa.me/${WHATSAPP_E164}?text=${encodeURIComponent(whatsappOrderMessage)}`;
  }, [whatsappOrderMessage]);

  const handleWhatsAppOrder = () => {
    if (bag.length === 0) return;
    setCopiedMessage(false);
    setOrderReceipt({
      orderNumber: `LF-${Math.floor(4100 + Math.random() * 800)}`,
      itemCount: bagSummary.totalQty,
      totalPaid: bagSummary.finalTotal,
      savedAmount: bagSummary.discountAmount,
      whatsappHref,
      messageText: whatsappOrderMessage,
    });
    setBag([]);
  };

  const copyReceiptMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessage(true);
    } catch {
      setCopiedMessage(false);
    }
  };

  const quickViewPiece = useMemo(
    () => CAPSULE_PIECES.find((p) => p.id === quickViewPieceId) ?? null,
    [quickViewPieceId]
  );

  const fullCapsuleBaseTotal = CAPSULE_PIECES.reduce(
    (sum, p) => sum + p.price,
    0
  );
  const fullCapsuleDiscountedTotal = Math.round(fullCapsuleBaseTotal * 0.8);
  const bundleProgressPct = Math.min(100, (bagSummary.totalQty / 4) * 100);

  return (
    <>
      {/* TOP BAR CONTRACT: 3 Zones */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-wordmark">
            LAVENDER FIELDS
          </a>

          <nav className="header-nav" aria-label="Primary navigation">
            <a href="#lookbook" className="nav-link">
              Lookbook
            </a>
            <a href="#collection" className="nav-link">
              Collection
            </a>
            <a href="#bundle-offer" className="nav-link">
              Bundle Offer
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="bag-cta-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open shopping bag, ${bagSummary.totalQty} items`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 7h12l1.2 13H4.8L6 7Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 7V5.5a3 3 0 0 1 6 0V7"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
              <span>Bag</span>
              <span className="bag-cta-count tabular-nums">
                ({bagSummary.totalQty})
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* 1) TOP HERO BANNER: Full-Width Warm Ivory Editorial Showcase */}
        <section id="hero" className="hero-banner">
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-banner-inner">
            <div className="hero-editorial-copy">
              <div className="hero-serif-logo">LAVENDER FIELDS</div>
              <h1 className="hero-title">The 7-Piece Capsule Wardrobe</h1>
              <p className="hero-sub">
                European quiet luxury composed in double-faced Australian merino,
                19-momme mulberry silk, and Italian virgin wool. Seven timeless
                silhouettes designed to pair effortlessly from morning salon to
                evening reception.
              </p>

              <div className="hero-actions">
                <a href="#lookbook" className="btn btn-primary">
                  Explore the Collection
                </a>
                <a href="#collection" className="btn btn-secondary">
                  View Individual Pieces
                </a>
              </div>

              <div className="hero-offer-strip">
                <strong>Capsule Bundle Privileges:</strong>
                <span>2 pieces 10% off</span>
                <span aria-hidden="true">·</span>
                <span>3 pieces 15% off</span>
                <span aria-hidden="true">·</span>
                <span>4+ pieces 20% off</span>
                <span aria-hidden="true">·</span>
                <strong>Free shipping over $150</strong>
              </div>
            </div>

            <div className="hero-showcase-frame">
              {!brokenImages['hero'] ? (
                <img
                  src={HERO_LOOKBOOK_IMAGE}
                  alt="Lavender Fields curated 7-piece capsule wardrobe displayed on a brushed bronze-gold rail against warm ivory plaster"
                  className="hero-showcase-img"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, hero: true }))
                  }
                />
              ) : (
                <AtelierGarmentPlate
                  variant="solace"
                  colorId="pastel-lavender"
                  code="LF-CAPSULE"
                  title="The 7-Piece Capsule Wardrobe"
                  weightLabel="Italian Wool & Silk"
                />
              )}
            </div>
          </div>
        </section>

        {/* 2) CURATED OUTFIT LOOKBOOK SECTION: 2x2 Grid */}
        <section id="lookbook" className="lookbook-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  Autumn / Winter Editorial · Styled Ensembles
                </p>
                <h2 className="section-title">Curated Outfit Lookbook</h2>
              </div>
              <p className="section-sub">
                Four complete silhouettes styled by our Paris atelier. Select
                your size and acquire an entire ensemble in one click with
                automatic bundle savings.
              </p>
            </div>

            <div className="lookbook-grid">
              {CURATED_LOOKS.map((look) => {
                const selectedLookSize = lookSizes[look.id] ?? 'M';
                const lookPieces = look.items
                  .map((item) => {
                    const piece = CAPSULE_PIECES.find(
                      (p) => p.id === item.pieceId
                    );
                    if (!piece) return null;
                    return {
                      piece,
                      color: COLOR_MAP[item.colorId],
                    };
                  })
                  .filter(
                    (
                      x
                    ): x is {
                      piece: (typeof CAPSULE_PIECES)[number];
                      color: (typeof COLOR_MAP)[ColorId];
                    } => x !== null
                  );

                const lookBaseTotal = lookPieces.reduce(
                  (sum, entry) => sum + entry.piece.price,
                  0
                );
                const lookDiscountRate = getBundleDiscountRate(
                  lookPieces.length
                );
                const lookFinalTotal =
                  Math.round(lookBaseTotal * (1 - lookDiscountRate) * 100) /
                  100;

                return (
                  <article key={look.id} className="look-card">
                    <div className="look-visual">
                      {!brokenImages[look.id] ? (
                        <img
                          src={customPhotos[look.id] ?? look.image}
                          alt={look.imageAlt}
                          className="look-img"
                          style={{
                            objectPosition: customPhotos[look.id]
                              ? 'center'
                              : (look.imagePosition ?? 'center'),
                          }}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [look.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant="belgravia"
                          colorId={look.items[0].colorId}
                          code={look.number}
                          title={look.title}
                          weightLabel={`${lookPieces.length} Pieces`}
                        />
                      )}

                      <label
                        className="upload-photo-trigger"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only-file"
                          aria-label={`Upload custom photo for ${look.title}`}
                          onChange={(e) => handleCustomPhotoUpload(look.id, e)}
                        />
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M12 16V4m0 0-4 4m4-4 4 4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>Upload Custom Photo</span>
                      </label>
                    </div>

                    <div className="look-body">
                      <div className="look-header">
                        <span className="look-number">{look.number}</span>
                        <span className="look-bundle-savings tabular-nums">
                          {lookPieces.length} pieces ·{' '}
                          {Math.round(lookDiscountRate * 100)}% bundle savings
                        </span>
                      </div>

                      <h3 className="look-title">{look.title}</h3>
                      <p className="look-subtitle">{look.subtitle}</p>

                      <div className="look-pieces-list">
                        {lookPieces.map(({ piece, color }) => (
                          <div
                            key={`${look.id}-${piece.id}`}
                            className="look-piece-item"
                          >
                            <div className="look-piece-left">
                              <span
                                className="look-piece-swatch"
                                style={{ backgroundColor: color.hex }}
                                title={color.name}
                              />
                              <span className="look-piece-name">
                                {piece.name}
                              </span>
                              <span className="look-piece-color">
                                · {color.name}
                              </span>
                            </div>
                            <span className="look-piece-price tabular-nums">
                              {formatMoney(piece.price)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="look-footer">
                        <div className="look-size-group">
                          <span className="look-size-label">Size</span>
                          <div
                            className="look-size-pills"
                            role="radiogroup"
                            aria-label={`Select size for ${look.title}`}
                          >
                            {SIZES.map((sz) => {
                              const isSelected = selectedLookSize === sz;
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  className={`mini-size-btn${
                                    isSelected ? ' is-active' : ''
                                  }`}
                                  onClick={() =>
                                    setLookSizes((prev) => ({
                                      ...prev,
                                      [look.id]: sz,
                                    }))
                                  }
                                >
                                  {sz}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="look-price-cta">
                          <div className="look-total-block tabular-nums">
                            <span className="look-total-strike">
                              {formatMoney(lookBaseTotal)}
                            </span>
                            <span className="look-total-final">
                              {formatMoney(lookFinalTotal)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleShopLook(look)}
                          >
                            Shop This Look
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3) CLEAN 3-COLUMN PRODUCT GALLERY + QUICK-VIEW MODAL */}
        <section id="collection" className="collection-section">
          <div className="container">
            <div className="section-header-editorial">
              <div>
                <p className="editorial-kicker">
                  Individual Pieces · Select Color & Size
                </p>
                <h2 className="section-title">The 7-Piece Gallery</h2>
              </div>

              <div
                className="filter-tabs"
                role="tablist"
                aria-label="Filter collection by category"
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const isActive = activeFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`filter-tab-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveFilter(cat)}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bundle Tier Progress Bar */}
            <div id="bundle-offer" className="bundle-status-bar">
              <div className="bundle-tiers-list">
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 2 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />2
                  pieces · 10% off
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 3 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />3
                  pieces · 15% off
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.totalQty >= 4 ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  4+ pieces · 20% off
                </span>
                <span
                  className={`bundle-tier-step${
                    bagSummary.qualifiesFreeShipping ? ' is-unlocked' : ''
                  }`}
                >
                  <span className="bundle-tier-marker" aria-hidden="true" />
                  Free shipping $150+
                </span>
              </div>

              <div className="bundle-status-summary tabular-nums">
                {bagSummary.totalQty === 0 ? (
                  <span>Click any piece to select color &amp; size</span>
                ) : (
                  <span>
                    {bagSummary.totalQty}{' '}
                    {bagSummary.totalQty === 1 ? 'piece' : 'pieces'} in bag
                    {bagSummary.discountRate > 0
                      ? ` · ${Math.round(bagSummary.discountRate * 100)}% off`
                      : ''}
                  </span>
                )}
                <button
                  type="button"
                  className="bundle-status-link"
                  onClick={() => setDrawerOpen(true)}
                >
                  Open Bag
                </button>
              </div>
            </div>

            {/* Compact 3-Column Gallery */}
            <div className="gallery-grid">
              {visiblePieces.map((piece) => {
                const defaultColorObj = COLOR_MAP[piece.defaultColor];
                const currentSelection = selections[piece.id];
                const activeColorObj = COLOR_MAP[currentSelection.colorId];

                return (
                  <article
                    key={piece.id}
                    className="gallery-card"
                    onClick={() => openQuickView(piece.id)}
                  >
                    <div className="gallery-visual">
                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={piece.imageAlt}
                          className="gallery-img"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [piece.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <AtelierGarmentPlate
                          variant={piece.atelierPlate ?? 'belgravia'}
                          colorId={currentSelection.colorId}
                          code={piece.code}
                          title={piece.name}
                          weightLabel={piece.specs.weight.split('·')[0].trim()}
                        />
                      )}

                      <label
                        className="upload-photo-trigger"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only-file"
                          aria-label={`Upload custom photo for ${piece.name}`}
                          onChange={(e) => handleCustomPhotoUpload(piece.id, e)}
                        />
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M12 16V4m0 0-4 4m4-4 4 4M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>Upload Custom Photo</span>
                      </label>

                      <span className="gallery-quickview-pill">Quick View</span>
                    </div>

                    <div className="gallery-card-body">
                      <div className="gallery-kicker">
                        <span>{piece.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{piece.category}</span>
                      </div>

                      <div className="gallery-title-row">
                        <h3 className="gallery-name">{piece.name}</h3>
                        <span className="gallery-price tabular-nums">
                          {formatMoney(piece.price)}
                        </span>
                      </div>

                      <div className="gallery-swatch-strip">
                        <div
                          className="gallery-dots"
                          aria-label={`${piece.availableColors.length} available shades`}
                        >
                          {piece.availableColors.map((cid) => {
                            const c = COLOR_MAP[cid];
                            const isDefault = cid === defaultColorObj.id;
                            return (
                              <span
                                key={cid}
                                className={`gallery-dot${
                                  isDefault ? ' is-default' : ''
                                }`}
                                style={{ backgroundColor: c.hex }}
                                title={c.name}
                              />
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          className="gallery-action-hint"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openQuickView(piece.id);
                          }}
                        >
                          {activeColorObj.name} · Quick View
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Complete 7-Piece Capsule Suite Companion Card */}
              {activeFilter === 'All' && (
                <aside className="capsule-suite-card">
                  <div>
                    <p className="editorial-kicker">
                      Complete Wardrobe · 20% Bundle Savings
                    </p>
                    <h3 className="suite-title">
                      Acquire the Full 7-Piece Capsule
                    </h3>
                    <p className="suite-desc">
                      Combine all seven silhouettes in your chosen shades and
                      sizes. The maximum 20% four-plus-piece discount and
                      complimentary shipping apply automatically.
                    </p>
                  </div>

                  <div className="suite-breakdown tabular-nums">
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleBaseTotal)}
                      </span>
                      <span className="suite-metric-label">
                        Individual retail value
                      </span>
                    </div>
                    <div>
                      <span className="suite-metric-val">
                        {formatMoney(fullCapsuleDiscountedTotal)}
                      </span>
                      <span className="suite-metric-label">
                        With 20% capsule discount
                      </span>
                    </div>
                    <div>
                      <span className="suite-metric-val">
                        −
                        {formatMoney(
                          fullCapsuleBaseTotal - fullCapsuleDiscountedTotal
                        )}
                      </span>
                      <span className="suite-metric-label">
                        Total savings + free shipping
                      </span>
                    </div>
                  </div>

                  <div className="suite-piece-list tabular-nums">
                    {CAPSULE_PIECES.map((p) => (
                      <div key={p.id} className="suite-piece-row">
                        <span>
                          {p.name} ({COLOR_MAP[selections[p.id].colorId].name},{' '}
                          {selections[p.id].size})
                        </span>
                        <span>{formatMoney(p.price)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="suite-actions">
                    <button
                      type="button"
                      className="btn btn-primary tabular-nums"
                      onClick={handleAddCompleteCapsule}
                    >
                      Add Complete 7-Piece Capsule —{' '}
                      {formatMoney(fullCapsuleDiscountedTotal)}
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold-outline"
                      onClick={() => setDrawerOpen(true)}
                    >
                      Open WhatsApp Bag ({bagSummary.totalQty})
                    </button>
                  </div>
                </aside>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">LAVENDER FIELDS</span>
          <span>Quiet Luxury Women&apos;s Capsule Boutique</span>
          <span>© 2026 Lavender Fields</span>
        </div>
      </footer>

      {/* QUICK-VIEW MODAL */}
      {quickViewPiece && (
        <div
          className="qv-backdrop"
          role="presentation"
          onClick={() => setQuickViewPieceId(null)}
        >
          <div
            className="qv-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qv-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="qv-close-btn"
              aria-label="Close quick view"
              onClick={() => setQuickViewPieceId(null)}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <div className="qv-visual-col">
              <div className="qv-media-wrap">
                {(customPhotos[quickViewPiece.id] || quickViewPiece.image) &&
                !brokenImages[quickViewPiece.id] &&
                !qvShowAtelierPlate ? (
                  <img
                    src={
                      customPhotos[quickViewPiece.id] ?? quickViewPiece.image
                    }
                    alt={quickViewPiece.imageAlt}
                    className="qv-media-img"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <AtelierGarmentPlate
                    variant={quickViewPiece.atelierPlate ?? 'belgravia'}
                    colorId={selections[quickViewPiece.id].colorId}
                    code={quickViewPiece.code}
                    title={quickViewPiece.name}
                    weightLabel={quickViewPiece.specs.weight
                      .split('·')[0]
                      .trim()}
                  />
                )}
              </div>

              <div className="qv-fabric-swatch-preview">
                <span
                  className="qv-swatch-chip"
                  style={{
                    backgroundColor:
                      COLOR_MAP[selections[quickViewPiece.id].colorId].hex,
                  }}
                />
                <div className="qv-swatch-caption">
                  <strong>
                    Selected Shade:{' '}
                    {COLOR_MAP[selections[quickViewPiece.id].colorId].name}
                  </strong>
                  <span>
                    {quickViewPiece.image &&
                    selections[quickViewPiece.id].colorId !==
                      quickViewPiece.defaultColor
                      ? `Atelier photo displays ${COLOR_MAP[quickViewPiece.defaultColor].name}; swatch reflects ${COLOR_MAP[selections[quickViewPiece.id].colorId].name}.`
                      : `${quickViewPiece.specs.composition}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="qv-details-col">
              <div>
                <p className="editorial-kicker" style={{ marginBottom: 6 }}>
                  {quickViewPiece.code} · {quickViewPiece.category}
                </p>
                <h2 id="qv-modal-title" className="qv-title">
                  {quickViewPiece.name}
                </h2>
                <p className="qv-price tabular-nums" style={{ marginTop: 8 }}>
                  {formatMoney(quickViewPiece.price)}
                </p>
                <p className="look-subtitle" style={{ marginTop: 10 }}>
                  {quickViewPiece.tagline}
                </p>
              </div>

              {/* Exact Color Swatch Selector */}
              <div className="qv-control-group">
                <div className="qv-control-label">
                  <span>Color</span>
                  <strong>
                    {COLOR_MAP[selections[quickViewPiece.id].colorId].name}
                  </strong>
                </div>
                <div
                  className="qv-swatch-grid"
                  role="radiogroup"
                  aria-label={`Select color for ${quickViewPiece.name}`}
                >
                  {quickViewPiece.availableColors.map((cid) => {
                    const c = COLOR_MAP[cid];
                    const isSelected =
                      selections[quickViewPiece.id].colorId === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={c.name}
                        title={c.name}
                        className={`swatch-ring-btn${
                          isSelected ? ' is-active' : ''
                        }`}
                        onClick={() =>
                          updatePieceSelection(quickViewPiece.id, {
                            colorId: cid,
                          })
                        }
                      >
                        <span
                          className="swatch-fill"
                          style={{ backgroundColor: c.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* XS - XL Size Selector */}
              <div className="qv-control-group">
                <div className="qv-control-label">
                  <span>Size</span>
                  <strong>{selections[quickViewPiece.id].size}</strong>
                </div>
                <div
                  className="size-row"
                  role="radiogroup"
                  aria-label={`Select size for ${quickViewPiece.name}`}
                >
                  {SIZES.map((sz) => {
                    const isSelected = selections[quickViewPiece.id].size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`size-btn${isSelected ? ' is-active' : ''}`}
                        onClick={() =>
                          updatePieceSelection(quickViewPiece.id, { size: sz })
                        }
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fabric Specifications */}
              <div className="qv-specs-list">
                <div className="qv-spec-row">
                  <span className="qv-spec-key">Composition</span>
                  <span className="qv-spec-val">
                    {quickViewPiece.specs.composition}
                  </span>
                </div>
                <div className="qv-spec-row">
                  <span className="qv-spec-key">Weight &amp; Origin</span>
                  <span className="qv-spec-val">
                    {quickViewPiece.specs.weight} ·{' '}
                    {quickViewPiece.specs.origin}
                  </span>
                </div>
                <div className="qv-spec-row">
                  <span className="qv-spec-key">Construction</span>
                  <span className="qv-spec-val">
                    {quickViewPiece.specs.construction}
                  </span>
                </div>
                <div className="qv-spec-row">
                  <span className="qv-spec-key">Care</span>
                  <span className="qv-spec-val">
                    {quickViewPiece.specs.care}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full tabular-nums"
                onClick={() => handleAddFromQuickView(quickViewPiece.id)}
              >
                Add to WhatsApp Bag — {formatMoney(quickViewPiece.price)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-OVER WHATSAPP SHOPPING BAG DRAWER */}
      <div
        className="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="bag-drawer-title" className="drawer-title">
            Shopping Bag ({bagSummary.totalQty})
          </h2>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label="Close shopping bag"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Live Bundle & Free Shipping Progress */}
        <div className="drawer-perks-banner tabular-nums">
          <div className="drawer-perk-text">
            {bagSummary.totalQty === 0 && (
              <span>
                Add 2 pieces for <strong>10% off</strong>, 3 for{' '}
                <strong>15% off</strong>, or 4+ for <strong>20% off</strong>.
              </span>
            )}
            {bagSummary.totalQty === 1 && (
              <span>
                Add <strong>1 more piece</strong> to unlock your{' '}
                <strong>10% bundle discount</strong>.
              </span>
            )}
            {bagSummary.totalQty === 2 && (
              <span>
                <strong>10% bundle applied.</strong> Add 1 more piece for{' '}
                <strong>15% off</strong>.
              </span>
            )}
            {bagSummary.totalQty === 3 && (
              <span>
                <strong>15% bundle applied.</strong> Add 1 more piece for{' '}
                <strong>20% off</strong>.
              </span>
            )}
            {bagSummary.totalQty >= 4 && (
              <span>
                <strong>Maximum 20% capsule discount applied.</strong>
              </span>
            )}
          </div>

          <div className="drawer-progress-track" aria-hidden="true">
            <div
              className="drawer-progress-fill"
              style={{ width: `${bundleProgressPct}%` }}
            />
          </div>

          {bagSummary.totalQty > 0 && (
            <div className="drawer-perk-text" style={{ fontSize: 12 }}>
              {bagSummary.qualifiesFreeShipping ? (
                <span>Complimentary shipping unlocked ($150+ order).</span>
              ) : (
                <span>
                  Add{' '}
                  <strong>{formatMoney(bagSummary.amountToFreeShipping)}</strong>{' '}
                  more for complimentary shipping.
                </span>
              )}
            </div>
          )}
        </div>

        <div className="drawer-body">
          {orderReceipt ? (
            <div className="drawer-confirmed">
              <p className="editorial-kicker" style={{ marginBottom: 0 }}>
                WhatsApp Order Ready · {orderReceipt.orderNumber}
              </p>
              <h3 className="drawer-confirmed-title">Order Sent to WhatsApp</h3>
              <p className="section-sub" style={{ marginTop: 0, fontSize: 14 }}>
                {orderReceipt.itemCount}{' '}
                {orderReceipt.itemCount === 1 ? 'piece' : 'pieces'} prepared in
                English &amp; Arabic. Final total:{' '}
                <strong className="tabular-nums">
                  {formatMoney(orderReceipt.totalPaid)}
                </strong>
                {orderReceipt.savedAmount > 0
                  ? ` (saved ${formatMoney(orderReceipt.savedAmount)})`
                  : ''}
                .
              </p>
              <a
                href={orderReceipt.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-full"
              >
                Open WhatsApp Message
              </a>
              <button
                type="button"
                className="btn btn-gold-outline btn-full"
                onClick={() => copyReceiptMessage(orderReceipt.messageText)}
              >
                {copiedMessage ? 'Order Summary Copied' : 'Copy Order Summary'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => {
                  setOrderReceipt(null);
                  setDrawerOpen(false);
                }}
              >
                Continue Browsing
              </button>
            </div>
          ) : bag.length === 0 ? (
            <div className="drawer-empty">
              <p>Your Lavender Fields bag is currently empty.</p>
              <a
                href="#lookbook"
                className="btn btn-primary"
                onClick={() => setDrawerOpen(false)}
              >
                Explore the Collection
              </a>
            </div>
          ) : (
            <div>
              {bag.map((item, idx) => {
                const piece = CAPSULE_PIECES.find((p) => p.id === item.pieceId);
                if (!piece) return null;
                const color = COLOR_MAP[item.colorId];
                const lineTotal = piece.price * item.qty;

                return (
                  <div
                    key={`${item.pieceId}-${item.colorId}-${item.size}`}
                    className="bag-item"
                  >
                    <div className="bag-item-thumb">
                      {(customPhotos[piece.id] || piece.image) &&
                      !brokenImages[piece.id] ? (
                        <img
                          src={customPhotos[piece.id] ?? piece.image}
                          alt={piece.name}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span
                          className="bag-item-dot"
                          style={{
                            width: 28,
                            height: 28,
                            backgroundColor: color.hex,
                          }}
                        />
                      )}
                    </div>

                    <div className="bag-item-info">
                      <div className="bag-item-top">
                        <h3 className="bag-item-name">{piece.name}</h3>
                        <span className="bag-item-line-price tabular-nums">
                          {formatMoney(lineTotal)}
                        </span>
                      </div>

                      <div className="bag-item-meta">
                        <span
                          className="bag-item-dot"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>
                          {color.name} · Size {item.size} ·{' '}
                          {formatMoney(piece.price)} each
                        </span>
                      </div>

                      <div className="bag-item-controls">
                        <div className="bag-qty-row">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Decrease quantity of ${piece.name}`}
                            onClick={() => updateBagQty(idx, -1)}
                          >
                            −
                          </button>
                          <span className="bag-qty tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Increase quantity of ${piece.name}`}
                            onClick={() => updateBagQty(idx, 1)}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="remove-item-btn"
                          onClick={() => removeBagItem(idx)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {bag.length > 0 && (
          <div className="drawer-footer tabular-nums">
            <div className="drawer-summary-row">
              <span>
                Subtotal ({bagSummary.totalQty}{' '}
                {bagSummary.totalQty === 1 ? 'piece' : 'pieces'})
              </span>
              <span>{formatMoney(bagSummary.subtotal)}</span>
            </div>

            {bagSummary.discountRate > 0 && (
              <div className="drawer-summary-row is-discount">
                <span>
                  Capsule Bundle ({Math.round(bagSummary.discountRate * 100)}%
                  off)
                </span>
                <span>−{formatMoney(bagSummary.discountAmount)}</span>
              </div>
            )}

            <div className="drawer-summary-row">
              <span>Shipping</span>
              <span>
                {bagSummary.shippingCost === 0
                  ? 'Complimentary'
                  : formatMoney(bagSummary.shippingCost)}
              </span>
            </div>

            <div className="drawer-total-row">
              <span>Estimated Total</span>
              <span className="drawer-total-val">
                {formatMoney(bagSummary.finalTotal)}
              </span>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-full"
              onClick={handleWhatsAppOrder}
            >
              Complete Order via WhatsApp
            </a>
          </div>
        )}
      </aside>
    </>
  );
}
