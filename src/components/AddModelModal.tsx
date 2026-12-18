import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  ALL_SIZES,
  CATEGORY_FILTERS,
  CATEGORY_LABELS,
  CapsulePiece,
  CategoryFilter,
  COAT_SUBCATEGORIES,
  CoatSubcategory,
  ColorId,
  DENIM_CUTS,
  DENIM_SUBCATEGORY_LABELS,
  DenimCutId,
  DenimSubcategory,
  FABRIC_LABELS,
  FABRIC_TROUSER_TYPES,
  FabricTrouserType,
  FabricType,
  HOUSE_COLORS,
  Language,
  OCCASION_OPTIONS,
  OccasionId,
  SEASON_OPTIONS,
  SeasonId,
  SizeLabel,
  TOPS_SUBCATEGORIES,
  TopsSubcategory,
  getPiecePrimaryOccasion,
  getPiecePrimarySeason,
} from '../data/capsule';
import {
  buildStandardizedSku,
  CAPSULE_LINE_SKU_PRESETS,
  CapsuleLineSkuPreset,
  hasArabicCharacters,
  isValidStandardizedSku,
  SKU_COLOR_OPTIONS,
  SKU_MODEL_NUMBERS,
  SKU_SIZES,
  standardizeLegacyOrCustomSku,
} from '../data/skuArchitecture';
import { uploadImageToFirebaseStorage } from '../firebase/client';

interface AddModelModalProps {
  open: boolean;
  lang: Language;
  initialCategory?: Exclude<CategoryFilter, 'All'>;
  initialDenimSub?: DenimSubcategory;
  initialDenimCut?: DenimCutId;
  initialFabricTrouserType?: FabricTrouserType;
  initialTopSubcategory?: TopsSubcategory;
  initialCoatSubcategory?: CoatSubcategory;
  initialSeason?: SeasonId;
  initialOccasion?: OccasionId;
  editingPiece?: CapsulePiece | null;
  existingPieces?: CapsulePiece[];
  onClose: () => void;
  onAddPiece: (piece: CapsulePiece) => void;
  onDeletePiece?: (pieceId: string) => void;
  onSelectPieceToEdit?: (piece: CapsulePiece) => void;
}

const PRODUCT_CATEGORIES = CATEGORY_FILTERS.filter(
  (c): c is Exclude<CategoryFilter, 'All'> => c !== 'All'
);

export function AddModelModal({
  open,
  lang,
  initialCategory = 'Coats & Jackets',
  initialDenimSub = 'jeans',
  initialDenimCut = 'straight-leg',
  initialFabricTrouserType = 'wool',
  initialTopSubcategory = 'knit-sweaters',
  initialCoatSubcategory = 'wool-overcoats',
  initialSeason = 'winter',
  initialOccasion = 'work',
  editingPiece = null,
  existingPieces = [],
  onClose,
  onAddPiece,
  onDeletePiece,
  onSelectPieceToEdit,
}: AddModelModalProps) {
  const isAr = lang === 'ar';
  const isEditing = Boolean(editingPiece);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [showCatalogDrawer, setShowCatalogDrawer] = useState<boolean>(false);
  const [catalogSearch, setCatalogSearch] = useState<string>('');

  const [code, setCode] = useState<string>(
    editingPiece?.code
      ? standardizeLegacyOrCustomSku(editingPiece.code, {
          id: editingPiece.id,
          categoryEn: editingPiece.category,
        })
      : ''
  );
  const [arabicName, setArabicName] = useState<string>(
    editingPiece?.arabicName ?? ''
  );
  const [name, setName] = useState<string>(editingPiece?.name ?? '');
  const [price, setPrice] = useState<string>(
    editingPiece ? String(editingPiece.price) : '42'
  );
  const [category, setCategory] = useState<Exclude<CategoryFilter, 'All'>>(
    editingPiece?.category ?? initialCategory
  );
  const [denimSubcategory, setDenimSubcategory] = useState<DenimSubcategory>(
    editingPiece?.denimSubcategory ?? initialDenimSub
  );
  const [denimCut, setDenimCut] = useState<DenimCutId>(
    editingPiece?.denimCut ?? initialDenimCut
  );
  const [fabricTrouserType, setFabricTrouserType] = useState<FabricTrouserType>(
    editingPiece?.fabricTrouserType ?? initialFabricTrouserType
  );
  const [topSubcategory, setTopSubcategory] = useState<TopsSubcategory>(
    editingPiece?.topSubcategory ?? initialTopSubcategory
  );
  const [coatSubcategory, setCoatSubcategory] = useState<CoatSubcategory>(
    editingPiece?.coatSubcategory ?? initialCoatSubcategory
  );
  const [season, setSeason] = useState<SeasonId>(
    editingPiece ? getPiecePrimarySeason(editingPiece) : initialSeason
  );
  const [occasion, setOccasion] = useState<OccasionId>(
    editingPiece ? getPiecePrimaryOccasion(editingPiece) : initialOccasion
  );
  const [fabricType, setFabricType] = useState<Exclude<FabricType, 'all'>>(
    editingPiece?.fabricType ?? 'virgin-wool'
  );
  const [selectedColors, setSelectedColors] = useState<ColorId[]>(
    editingPiece?.availableColors ?? [
      'chocolate-brown',
      'charcoal-gray',
      'obsidian-black',
      'warm-cream',
    ]
  );
  const [selectedSizes, setSelectedSizes] = useState<SizeLabel[]>(
    editingPiece?.availableSizes ??
      ((editingPiece?.category ?? initialCategory) === 'Fabric Trousers'
        ? ['S', 'M', 'L', 'XL']
        : ['XS', 'S', 'M', 'L', 'XL'])
  );
  const [sizeQuantities, setSizeQuantities] = useState<
    Partial<Record<SizeLabel, number>>
  >(() => editingPiece?.sizeQuantities ?? {});
  const [imagePreview, setImagePreview] = useState<string>(
    editingPiece?.image ?? ''
  );
  const [imageUrlInput, setImageUrlInput] = useState<string>(
    editingPiece?.image && !editingPiece.image.startsWith('data:')
      ? editingPiece.image
      : ''
  );
  const [arabicDesc, setArabicDesc] = useState<string>(
    editingPiece?.arabicTagline ?? ''
  );
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [skuPresetId, setSkuPresetId] = useState<CapsuleLineSkuPreset['id']>('coats-jackets');
  const [skuFabric, setSkuFabric] = useState<string>('WL');
  const [skuStyle, setSkuStyle] = useState<string>('OVC');
  const [skuColor, setSkuColor] = useState<string>('NY');
  const [skuNum, setSkuNum] = useState<string>('01');
  const [skuSize, setSkuSize] = useState<string>('M');

  const inventoryStats = useMemo(() => {
    const total = existingPieces.length;
    const denim = existingPieces.filter((p) => p.category === 'Denim').length;
    const coats = existingPieces.filter((p) => p.category === 'Coats & Jackets').length;
    const trousers = existingPieces.filter((p) => p.category === 'Fabric Trousers').length;
    const tops = existingPieces.filter((p) => p.category === 'Shirts & Blouses').length;
    return { total, denim, coats, trousers, tops };
  }, [existingPieces]);

  const filteredCatalogPieces = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return existingPieces;
    return existingPieces.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.arabicName.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (CATEGORY_LABELS[p.category] ?? CATEGORY_LABELS['Capsule Editions']).ar
          .toLowerCase()
          .includes(q)
    );
  }, [existingPieces, catalogSearch]);

  const totalProducedUnits = useMemo(
    () =>
      selectedSizes.reduce(
        (sum, sz) => sum + Math.max(0, Math.round(Number(sizeQuantities[sz] ?? 0) || 0)),
        0
      ),
    [selectedSizes, sizeQuantities]
  );

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsUploadingPhoto(true);
    const localObjectUrl = URL.createObjectURL(file);
    setImagePreview(localObjectUrl);
    setImageUrlInput('');

    const itemKey =
      editingPiece?.id ||
      code.trim() ||
      name.trim() ||
      `model-${Date.now().toString(36)}`;

    try {
      const downloadUrl = await uploadImageToFirebaseStorage(
        file,
        itemKey,
        'products'
      );
      setImagePreview(downloadUrl);
      setImageUrlInput(downloadUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(
        isAr
          ? `تعذر رفع الصورة إلى Firebase Storage${msg ? `: ${msg}` : '.'}`
          : `Could not upload image to Firebase Storage${msg ? `: ${msg}` : '.'}`
      );
    } finally {
      URL.revokeObjectURL(localObjectUrl);
      setIsUploadingPhoto(false);
    }
  };

  const toggleColor = (cid: ColorId) => {
    setSelectedColors((prev) => {
      if (prev.includes(cid)) {
        return prev.length > 1 ? prev.filter((c) => c !== cid) : prev;
      }
      return [...prev, cid];
    });
  };

  const toggleSize = (sz: SizeLabel) => {
    setSelectedSizes((prev) => {
      if (prev.includes(sz)) {
        return prev.length > 1 ? prev.filter((s) => s !== sz) : prev;
      }
      return ALL_SIZES.filter((item) => item === sz || prev.includes(item));
    });
  };

  const FABRIC_TROUSER_STYLE_CODE: Record<FabricTrouserType, string> = {
    wool: 'WD',
    corduroy: 'WD',
    velvet: 'PAL',
    'faux-leather': 'RLX',
    tweed: 'TWD',
    'cashmere-blend': 'CSH',
    'heavy-gabardine': 'PLT',
    'brushed-denim': 'BDN',
    'heavy-crepe': 'CRP',
    flannel: 'FLN',
  };

  const TOPS_STYLE_MAP: Record<TopsSubcategory, { fabric: string; style: string }> = {
    'knit-sweaters': { fabric: 'TP', style: 'KNT' },
    'turtleneck-tops': { fabric: 'TP', style: 'TRL' },
    cardigans: { fabric: 'TP', style: 'CRD' },
    'button-down-shirts': { fabric: 'SH', style: 'SHT' },
    'satin-silk-blouses': { fabric: 'TP', style: 'SAT' },
    'cashmere-pullovers': { fabric: 'TP', style: 'CSH' },
    'puff-sleeve-blouses': { fabric: 'SH', style: 'PUF' },
    'oversized-sweaters': { fabric: 'TP', style: 'OVR' },
    'winter-bodysuits': { fabric: 'TP', style: 'BDS' },
    'sweatshirts-hoodies': { fabric: 'TP', style: 'SWT' },
  };

  const COATS_STYLE_MAP: Record<CoatSubcategory, { fabric: string; style: string }> = {
    'wool-overcoats': { fabric: 'WL', style: 'OVC' },
    'trench-coats': { fabric: 'JK', style: 'TRN' },
    'tailored-blazers': { fabric: 'WL', style: 'BLZ' },
    'puffer-jackets': { fabric: 'JK', style: 'PFR' },
    'leather-moto-jackets': { fabric: 'JK', style: 'MTO' },
    'faux-fur-teddy-coats': { fabric: 'WL', style: 'TDY' },
    'sherpa-denim-jackets': { fabric: 'JK', style: 'SHP' },
    'quilted-jackets': { fabric: 'JK', style: 'QLT' },
    'capes-ponchos': { fabric: 'WL', style: 'CAP' },
    'bomber-jackets': { fabric: 'JK', style: 'BMB' },
  };

  const handleCategorySelect = (nextCat: Exclude<CategoryFilter, 'All'>) => {
    setCategory(nextCat);
    if (nextCat === 'Fabric Trousers' && !isEditing) {
      setSelectedSizes(['S', 'M', 'L', 'XL']);
      setSkuPresetId('fabric-pants');
      setSkuFabric('FB');
      setSkuStyle(FABRIC_TROUSER_STYLE_CODE[fabricTrouserType] ?? 'PNT');
      if (!code.trim() || !isValidStandardizedSku(code)) {
        setCode(
          buildStandardizedSku({
            fabric: 'FB',
            style: FABRIC_TROUSER_STYLE_CODE[fabricTrouserType] ?? 'PNT',
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    } else if (nextCat === 'Shirts & Blouses' && !isEditing) {
      setSelectedSizes(['S', 'M', 'L', 'XL']);
      const map = TOPS_STYLE_MAP[topSubcategory] ?? { fabric: 'TP', style: 'BLS' };
      setSkuPresetId('blouses-shirts');
      setSkuFabric(map.fabric);
      setSkuStyle(map.style);
      if (!code.trim() || !isValidStandardizedSku(code)) {
        setCode(
          buildStandardizedSku({
            fabric: map.fabric,
            style: map.style,
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    } else if (nextCat === 'Coats & Jackets' && !isEditing) {
      setSelectedSizes(['S', 'M', 'L', 'XL']);
      const map = COATS_STYLE_MAP[coatSubcategory] ?? { fabric: 'WL', style: 'OVC' };
      setSkuPresetId('coats-jackets');
      setSkuFabric(map.fabric);
      setSkuStyle(map.style);
      if (!code.trim() || !isValidStandardizedSku(code)) {
        setCode(
          buildStandardizedSku({
            fabric: map.fabric,
            style: map.style,
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    }
  };

  const handleFabricTypeSelect = (nextFabric: FabricTrouserType) => {
    setFabricTrouserType(nextFabric);
    if (!isEditing) {
      const styleCode = FABRIC_TROUSER_STYLE_CODE[nextFabric] ?? 'PNT';
      setSkuPresetId('fabric-pants');
      setSkuFabric('FB');
      setSkuStyle(styleCode);
      if (!code.trim() || !isValidStandardizedSku(code) || code.startsWith('LF-FB-')) {
        setCode(
          buildStandardizedSku({
            fabric: 'FB',
            style: styleCode,
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    }
  };

  const handleTopSubcategorySelect = (nextTopSub: TopsSubcategory) => {
    setTopSubcategory(nextTopSub);
    if (!isEditing) {
      const map = TOPS_STYLE_MAP[nextTopSub] ?? { fabric: 'TP', style: 'BLS' };
      setSkuPresetId('blouses-shirts');
      setSkuFabric(map.fabric);
      setSkuStyle(map.style);
      if (
        !code.trim() ||
        !isValidStandardizedSku(code) ||
        code.startsWith('LF-TP-') ||
        code.startsWith('LF-SH-')
      ) {
        setCode(
          buildStandardizedSku({
            fabric: map.fabric,
            style: map.style,
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    }
  };

  const handleCoatSubcategorySelect = (nextCoatSub: CoatSubcategory) => {
    setCoatSubcategory(nextCoatSub);
    if (!isEditing) {
      const map = COATS_STYLE_MAP[nextCoatSub] ?? { fabric: 'WL', style: 'OVC' };
      setSkuPresetId('coats-jackets');
      setSkuFabric(map.fabric);
      setSkuStyle(map.style);
      if (
        !code.trim() ||
        !isValidStandardizedSku(code) ||
        code.startsWith('LF-WL-') ||
        code.startsWith('LF-JK-')
      ) {
        setCode(
          buildStandardizedSku({
            fabric: map.fabric,
            style: map.style,
            color: skuColor,
            modelNumber: skuNum,
            size: skuSize,
          })
        );
      }
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isUploadingPhoto) return;
    const rawCleanCode = code.trim().toUpperCase();
    const cleanAr = arabicName.trim();
    const cleanEn = name.trim() || cleanAr;
    const parsedPrice = Number(price);

    if (!rawCleanCode) {
      setErrorMsg(
        isAr ? 'يرجى إدخال كود الموديل (SKU).' : 'Please enter a Model SKU code.'
      );
      return;
    }
    if (hasArabicCharacters(rawCleanCode)) {
      setErrorMsg(
        isAr
          ? 'يُمنع استخدام الأحرف العربية داخل كود SKU. يرجى اختيار الصيغة المعيارية LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE].'
          : 'Arabic characters are not allowed in SKU codes. Use the standardized LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE] format.'
      );
      return;
    }
    const cleanCode = isValidStandardizedSku(rawCleanCode)
      ? rawCleanCode
      : standardizeLegacyOrCustomSku(rawCleanCode, {
          id: editingPiece?.id,
          categoryEn: category,
        });
    if (!isValidStandardizedSku(cleanCode)) {
      setErrorMsg(
        isAr
          ? 'يجب أن يطابق الكود الصيغة المعيارية: LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE] (مثال: LF-WL-CRP-GR-01-M).'
          : 'SKU must follow LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE] (e.g., LF-WL-CRP-GR-01-M).'
      );
      return;
    }
    if (!cleanAr) {
      setErrorMsg(
        isAr ? 'يرجى إدخال اسم الموديل.' : 'Please enter the model name.'
      );
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg(
        isAr ? 'يرجى إدخال سعر صحيح بالدولار.' : 'Please enter a valid price.'
      );
      return;
    }

    const safeSlug = cleanCode
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const id = editingPiece?.id ?? `${safeSlug || 'model'}-${Date.now().toString(36)}`;
    const resolvedInputUrl = imageUrlInput.trim();
    const resolvedPreview =
      imagePreview && !imagePreview.startsWith('blob:') ? imagePreview : '';
    const finalImage =
      resolvedInputUrl || resolvedPreview || editingPiece?.image || undefined;
    const defaultColor = selectedColors[0] ?? 'chocolate-brown';
    const fabricMeta = FABRIC_TROUSER_TYPES.find(
      (f) => f.id === fabricTrouserType
    );
    const topMeta = TOPS_SUBCATEGORIES.find((t) => t.id === topSubcategory);
    const coatMeta = COAT_SUBCATEGORIES.find((c) => c.id === coatSubcategory);

    const normalizedSizeQuantities: Partial<Record<SizeLabel, number>> = {};
    for (const sz of selectedSizes) {
      normalizedSizeQuantities[sz] = Math.max(
        0,
        Math.round(Number(sizeQuantities[sz] ?? 0) || 0)
      );
    }

    const savedPiece: CapsulePiece = {
      id,
      code: cleanCode,
      name: cleanEn,
      arabicName: cleanAr,
      price: Math.round(parsedPrice * 100) / 100,
      category,
      fabricType,
      availableSizes: selectedSizes,
      sizeQuantities: normalizedSizeQuantities,
      totalProducedUnits,
      ...(category === 'Denim'
        ? {
            denimSubcategory,
            ...(denimSubcategory === 'jeans' ? { denimCut } : {}),
          }
        : {}),
      ...(category === 'Fabric Trousers' ? { fabricTrouserType } : {}),
      ...(category === 'Shirts & Blouses' ? { topSubcategory } : {}),
      ...(category === 'Coats & Jackets' ? { coatSubcategory } : {}),
      season,
      occasion,
      tagline:
        editingPiece?.tagline && editingPiece.name === cleanEn
          ? editingPiece.tagline
          : category === 'Fabric Trousers' && fabricMeta
            ? `${cleanEn} · ${fabricMeta.enDesc}`
            : category === 'Shirts & Blouses' && topMeta
              ? `${cleanEn} · ${topMeta.enDesc}`
              : category === 'Coats & Jackets' && coatMeta
                ? `${cleanEn} · ${coatMeta.enDesc}`
                : cleanEn,
      arabicTagline:
        arabicDesc.trim() ||
        (category === 'Fabric Trousers' && fabricMeta
          ? fabricMeta.arDesc
          : category === 'Shirts & Blouses' && topMeta
            ? topMeta.arDesc
            : category === 'Coats & Jackets' && coatMeta
              ? coatMeta.arDesc
              : `${cleanAr} بتفصيل بوتيك لافندر فيلدز الفاخر — كود ${cleanCode}.`),
      image: finalImage,
      imageAlt: cleanEn,
      arabicImageAlt: cleanAr,
      atelierPlate: finalImage ? undefined : 'solace',
      defaultColor,
      availableColors: selectedColors,
      specs: editingPiece?.specs ?? {
        composition:
          category === 'Fabric Trousers' && fabricMeta
            ? fabricMeta.en
            : category === 'Shirts & Blouses' && topMeta
              ? topMeta.en
              : category === 'Coats & Jackets' && coatMeta
                ? coatMeta.en
                : FABRIC_LABELS[fabricType].en,
        weight: 'Atelier Tailored Weight',
        origin: 'Lavender Fields Boutique',
        construction: `SKU ${cleanCode} · ${CATEGORY_LABELS[category].en}`,
        care: 'Specialist care recommended',
      },
      arabicSpecs: editingPiece?.arabicSpecs ?? {
        composition:
          category === 'Fabric Trousers' && fabricMeta
            ? fabricMeta.ar
            : category === 'Shirts & Blouses' && topMeta
              ? topMeta.ar
              : category === 'Coats & Jackets' && coatMeta
                ? coatMeta.ar
                : FABRIC_LABELS[fabricType].ar,
        weight: 'خامة بوتيك منتقاة',
        origin: 'بوتيك لافندر فيلدز',
        construction: `كود الموديل ${cleanCode} · ${CATEGORY_LABELS[category].ar}`,
        care: 'يُفضل التنظيف اللطيف حسب نوع القماش',
      },
    };

    onAddPiece(savedPiece);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="sheets-backdrop" role="presentation" onClick={onClose}>
      <div
        className="sheets-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-model-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheets-modal-header">
          <div>
            <h2 id="add-model-modal-title" className="sheets-modal-title">
              {isEditing
                ? isAr
                  ? `تعديل المنتج (${editingPiece?.code})`
                  : `Edit Product (${editingPiece?.code})`
                : isAr
                  ? 'رفع موديل جديد مع كود SKU'
                  : 'Add New Model with SKU Code'}
            </h2>
            <p className="sheets-modal-sub">
              {isEditing
                ? isAr
                  ? 'عدّلي الصورة أو الاسم أو الكود أو السعر أو نوع القماش وسيتم تحديث البطاقة فوراً.'
                  : 'Update the photo, name, SKU code, price, or fabric classification and apply immediately.'
                : isAr
                  ? 'أضيفي منتجاً جديداً لأي قسم في البوتيك أو لبناطيل الأقمشة الـ 10 مع الكود والسعر والصورة.'
                  : 'Add a new piece to any boutique category or one of the 10 fabric trousers with SKU, price, and photo.'}
            </p>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label={isAr ? 'إغلاق' : 'Close'}
            onClick={onClose}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* 1) Top Store Inventory Stats Bar + Quick Browse & Edit Toggle */}
        <div className="add-model-stats-strip">
          <div className="add-model-stats-chips">
            <span className="add-model-stat-pill is-total tabular-nums">
              {isAr
                ? `الإجمالي: ${inventoryStats.total}`
                : `Total: ${inventoryStats.total}`}
            </span>
            <span className="add-model-stat-pill tabular-nums">
              {isAr
                ? `الجينز: ${inventoryStats.denim}`
                : `Denim: ${inventoryStats.denim}`}
            </span>
            <span className="add-model-stat-pill tabular-nums">
              {isAr
                ? `المعاطف: ${inventoryStats.coats}`
                : `Coats: ${inventoryStats.coats}`}
            </span>
            <span className="add-model-stat-pill tabular-nums">
              {isAr
                ? `البناطيل: ${inventoryStats.trousers}`
                : `Trousers: ${inventoryStats.trousers}`}
            </span>
            <span className="add-model-stat-pill tabular-nums">
              {isAr
                ? `البلوز: ${inventoryStats.tops}`
                : `Tops: ${inventoryStats.tops}`}
            </span>
          </div>

          <button
            type="button"
            className={`btn ${showCatalogDrawer ? 'btn-primary' : 'btn-gold-outline'} add-model-browse-btn`}
            aria-expanded={showCatalogDrawer}
            onClick={() => setShowCatalogDrawer((prev) => !prev)}
          >
            {showCatalogDrawer
              ? isAr
                ? 'إخفاء قائمة المنتجات'
                : 'Hide Product List'
              : isAr
                ? 'استعراض وتعديل المنتجات الحالية'
                : 'Browse & Edit Current Models'}
          </button>
        </div>

        {showCatalogDrawer && (
          <div className="add-model-catalog-drawer">
            <div className="add-model-catalog-search-row">
              <input
                type="search"
                className="sheets-input"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحثي بالكود أو الاسم (مثال: LF-WL-CRP-GR-01-M أو جينز)...'
                    : 'Search by SKU code or name...'
                }
                aria-label={isAr ? 'بحث في المنتجات الحالية' : 'Search existing models'}
              />
              <span className="add-model-catalog-count tabular-nums">
                {isAr
                  ? `${filteredCatalogPieces.length} موديل`
                  : `${filteredCatalogPieces.length} models`}
              </span>
            </div>

            <div className="add-model-catalog-list">
              {filteredCatalogPieces.length === 0 ? (
                <div className="add-model-catalog-empty">
                  {isAr ? 'لا توجد موديلات مطابقة للبحث.' : 'No matching models found.'}
                </div>
              ) : (
                filteredCatalogPieces.map((item) => (
                  <div key={item.id} className="add-model-catalog-row">
                    <span className="add-model-catalog-sku tabular-nums" dir="ltr">
                      {item.code}
                    </span>
                    <div className="add-model-catalog-info">
                      <strong>{isAr ? item.arabicName : item.name}</strong>
                      <span>
                        {(
                          CATEGORY_LABELS[item.category] ??
                          CATEGORY_LABELS['Capsule Editions']
                        )[lang]}{' '}
                        · ${item.price}
                        {typeof item.totalProducedUnits === 'number' &&
                        item.totalProducedUnits > 0
                          ? isAr
                            ? ` · إنتاج: ${item.totalProducedUnits} قطعة`
                            : ` · Qty: ${item.totalProducedUnits}`
                          : ''}
                      </span>
                    </div>
                    {onSelectPieceToEdit && (
                      <button
                        type="button"
                        className="btn btn-secondary add-model-catalog-edit-btn"
                        onClick={() => {
                          setShowCatalogDrawer(false);
                          onSelectPieceToEdit(item);
                        }}
                      >
                        {isAr ? 'تعديل' : 'Edit'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <form className="sheets-modal-body" onSubmit={handleSubmit}>
          {errorMsg && (
            <div className="sheets-notice is-error" role="alert">
              {errorMsg}
            </div>
          )}

          <div className="sku-builder-box" aria-label={isAr ? 'مولد الكود المعياري 6 أجزاء' : '6-Part Standardized SKU Builder'}>
            <div className="sku-builder-head">
              <strong>
                {isAr
                  ? 'مولد الكود المعياري (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE])'
                  : 'Standardized SKU Builder (LF-[FABRIC]-[STYLE]-[COLOR]-[01..10]-[SIZE])'}
              </strong>
              <span className="sku-builder-example" dir="ltr">
                {buildStandardizedSku({
                  fabric: skuFabric,
                  style: skuStyle,
                  color: skuColor,
                  modelNumber: skuNum,
                  size: skuSize,
                })}
              </span>
            </div>
            <div className="sku-preset-tags" role="group" aria-label={isAr ? 'خطوط الكبسولة السريعة' : 'Capsule line quick tags'}>
              {CAPSULE_LINE_SKU_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`sku-preset-tag${skuPresetId === preset.id ? ' is-active' : ''}`}
                  onClick={() => {
                    const nextFab = preset.defaultFabric;
                    const nextStyle = preset.styleOptions[0].code;
                    setSkuPresetId(preset.id);
                    setSkuFabric(nextFab);
                    setSkuStyle(nextStyle);
                    setCategory(preset.storeCategory);
                    if (preset.id === 'denim-skirts') setDenimSubcategory('denim-skirts');
                    else if (preset.id === 'denim') setDenimSubcategory('jeans');
                    setCode(
                      buildStandardizedSku({
                        fabric: nextFab,
                        style: nextStyle,
                        color: skuColor,
                        modelNumber: skuNum,
                        size: skuSize,
                      })
                    );
                  }}
                >
                  {preset.tagLabel}
                </button>
              ))}
            </div>
            <div className="sku-builder-selectors">
              {(() => {
                const activePreset =
                  CAPSULE_LINE_SKU_PRESETS.find((p) => p.id === skuPresetId) ??
                  CAPSULE_LINE_SKU_PRESETS[0];
                return (
                  <>
                    <select
                      className="sheets-select sku-mini-select"
                      aria-label={isAr ? 'رمز القماش' : 'Fabric code'}
                      value={skuFabric}
                      onChange={(e) => {
                        const nextFab = e.target.value;
                        setSkuFabric(nextFab);
                        setCode(
                          buildStandardizedSku({
                            fabric: nextFab,
                            style: skuStyle,
                            color: skuColor,
                            modelNumber: skuNum,
                            size: skuSize,
                          })
                        );
                      }}
                    >
                      {activePreset.fabricChoices.map((fc) => (
                        <option key={fc.code} value={fc.code}>
                          {isAr ? fc.ar : fc.en}
                        </option>
                      ))}
                    </select>
                    <select
                      className="sheets-select sku-mini-select"
                      aria-label={isAr ? 'القصة والستايل' : 'Style code'}
                      value={skuStyle}
                      onChange={(e) => {
                        const nextStyle = e.target.value;
                        setSkuStyle(nextStyle);
                        setCode(
                          buildStandardizedSku({
                            fabric: skuFabric,
                            style: nextStyle,
                            color: skuColor,
                            modelNumber: skuNum,
                            size: skuSize,
                          })
                        );
                      }}
                    >
                      {activePreset.styleOptions.map((st) => (
                        <option key={st.code} value={st.code}>
                          {isAr ? st.ar : st.en}
                        </option>
                      ))}
                    </select>
                    <select
                      className="sheets-select sku-mini-select"
                      aria-label={isAr ? 'اللون' : 'Color code'}
                      value={skuColor}
                      onChange={(e) => {
                        const nextColor = e.target.value;
                        setSkuColor(nextColor);
                        setCode(
                          buildStandardizedSku({
                            fabric: skuFabric,
                            style: skuStyle,
                            color: nextColor,
                            modelNumber: skuNum,
                            size: skuSize,
                          })
                        );
                      }}
                    >
                      {SKU_COLOR_OPTIONS.map((col) => (
                        <option key={col.code} value={col.code}>
                          {isAr ? col.ar : col.en}
                        </option>
                      ))}
                    </select>
                    <select
                      className="sheets-select sku-mini-select"
                      aria-label={isAr ? 'رقم الموديل' : 'Model number'}
                      value={skuNum}
                      onChange={(e) => {
                        const nextNum = e.target.value;
                        setSkuNum(nextNum);
                        setCode(
                          buildStandardizedSku({
                            fabric: skuFabric,
                            style: skuStyle,
                            color: skuColor,
                            modelNumber: nextNum,
                            size: skuSize,
                          })
                        );
                      }}
                    >
                      {SKU_MODEL_NUMBERS.map((n) => (
                        <option key={n} value={n}>
                          #{n}
                        </option>
                      ))}
                    </select>
                    <select
                      className="sheets-select sku-mini-select"
                      aria-label={isAr ? 'المقاس' : 'Size'}
                      value={skuSize}
                      onChange={(e) => {
                        const nextSz = e.target.value;
                        setSkuSize(nextSz);
                        setCode(
                          buildStandardizedSku({
                            fabric: skuFabric,
                            style: skuStyle,
                            color: skuColor,
                            modelNumber: skuNum,
                            size: nextSz,
                          })
                        );
                      }}
                    >
                      {SKU_SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      ))}
                    </select>
                  </>
                );
              })()}
            </div>
          </div>

          <div className="add-model-grid">
            <div className="sheets-field-group">
              <label htmlFor="lf-new-sku" className="sheets-field-label">
                {isAr ? 'كود المنتج / SKU *' : 'Product SKU Code *'}
                {code.trim() && (
                  <span
                    className={`sku-validation-pill ${
                      isValidStandardizedSku(code) ? 'is-valid' : 'is-legacy'
                    }`}
                  >
                    {isValidStandardizedSku(code)
                      ? isAr
                        ? 'صيغة معيارية ✓'
                        : '6-Part Valid ✓'
                      : isAr
                        ? 'مثال: LF-DN-WD-NY-01-M'
                        : 'e.g. LF-DN-WD-NY-01-M'}
                  </span>
                )}
              </label>
              <input
                id="lf-new-sku"
                type="text"
                className="sheets-input"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="LF-DN-WD-NY-01-M"
                required
              />
            </div>

            <div className="sheets-field-group">
              <label htmlFor="lf-new-price" className="sheets-field-label">
                {isAr ? 'السعر ($) *' : 'Price (USD) *'}
              </label>
              <input
                id="lf-new-price"
                type="number"
                min="1"
                step="0.01"
                className="sheets-input"
                dir="ltr"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="add-model-grid">
            <div className="sheets-field-group">
              <label htmlFor="lf-new-ar-name" className="sheets-field-label">
                {isAr ? 'اسم المنتج بالعربية *' : 'Arabic Product Name *'}
              </label>
              <input
                id="lf-new-ar-name"
                type="text"
                className="sheets-input"
                value={arabicName}
                onChange={(e) => setArabicName(e.target.value)}
                placeholder={isAr ? 'مثال: بنطلون جوخ شتوي كلاسيك' : 'e.g. بنطلون جوخ'}
                required
              />
            </div>

            <div className="sheets-field-group">
              <label htmlFor="lf-new-en-name" className="sheets-field-label">
                {isAr ? 'اسم المنتج بالإنجليزية' : 'English Product Name'}
              </label>
              <input
                id="lf-new-en-name"
                type="text"
                className="sheets-input"
                dir="ltr"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tailored Winter Wool Trousers"
              />
            </div>
          </div>

          <div className="add-model-grid">
            <div className="sheets-field-group">
              <label htmlFor="lf-new-category" className="sheets-field-label">
                {isAr ? 'القسم الرئيسي *' : 'Boutique Category *'}
              </label>
              <select
                id="lf-new-category"
                className="sheets-select"
                value={category}
                onChange={(e) =>
                  handleCategorySelect(
                    e.target.value as Exclude<CategoryFilter, 'All'>
                  )
                }
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat][lang]}
                  </option>
                ))}
              </select>
            </div>

            {category === 'Fabric Trousers' ? (
              <div className="sheets-field-group">
                <label htmlFor="lf-new-fabric-trouser" className="sheets-field-label">
                  {isAr ? 'نوع القماش (الأقسام الـ 10) *' : 'Trouser Fabric Type *'}
                </label>
                <select
                  id="lf-new-fabric-trouser"
                  className="sheets-select"
                  value={fabricTrouserType}
                  onChange={(e) =>
                    handleFabricTypeSelect(e.target.value as FabricTrouserType)
                  }
                >
                  {FABRIC_TROUSER_TYPES.map((ft) => (
                    <option key={ft.id} value={ft.id}>
                      {isAr ? ft.ar : ft.en}
                    </option>
                  ))}
                </select>
              </div>
            ) : category === 'Shirts & Blouses' ? (
              <div className="sheets-field-group">
                <label htmlFor="lf-new-top-sub" className="sheets-field-label">
                  {isAr ? 'فرع البلوز والكنزات (الأقسام الـ 10) *' : 'Tops & Blouses Branch *'}
                </label>
                <select
                  id="lf-new-top-sub"
                  className="sheets-select"
                  value={topSubcategory}
                  onChange={(e) =>
                    handleTopSubcategorySelect(e.target.value as TopsSubcategory)
                  }
                >
                  {TOPS_SUBCATEGORIES.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {isAr ? sub.ar : sub.en}
                    </option>
                  ))}
                </select>
              </div>
            ) : category === 'Coats & Jackets' ? (
              <div className="sheets-field-group">
                <label htmlFor="lf-new-coat-sub" className="sheets-field-label">
                  {isAr ? 'فرع المعاطف والجاكيتات (الأقسام الـ 10) *' : 'Coats & Jackets Branch *'}
                </label>
                <select
                  id="lf-new-coat-sub"
                  className="sheets-select"
                  value={coatSubcategory}
                  onChange={(e) =>
                    handleCoatSubcategorySelect(e.target.value as CoatSubcategory)
                  }
                >
                  {COAT_SUBCATEGORIES.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {isAr ? sub.ar : sub.en}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="sheets-field-group">
                <label htmlFor="lf-new-fabric" className="sheets-field-label">
                  {isAr ? 'خامة القماش' : 'Base Textile'}
                </label>
                <select
                  id="lf-new-fabric"
                  className="sheets-select"
                  value={fabricType}
                  onChange={(e) =>
                    setFabricType(e.target.value as Exclude<FabricType, 'all'>)
                  }
                >
                  {(['virgin-wool', 'merino', 'silk'] as const).map((fab) => (
                    <option key={fab} value={fab}>
                      {FABRIC_LABELS[fab][lang]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {category === 'Denim' && (
            <div className="add-model-grid">
              <div className="sheets-field-group">
                <label htmlFor="lf-new-denim-sub" className="sheets-field-label">
                  {isAr ? 'القسم الفرعي للجينز' : 'Denim Sub-Section'}
                </label>
                <select
                  id="lf-new-denim-sub"
                  className="sheets-select"
                  value={denimSubcategory}
                  onChange={(e) =>
                    setDenimSubcategory(e.target.value as DenimSubcategory)
                  }
                >
                  <option value="jeans">{DENIM_SUBCATEGORY_LABELS.jeans[lang]}</option>
                  <option value="denim-skirts">
                    {DENIM_SUBCATEGORY_LABELS['denim-skirts'][lang]}
                  </option>
                </select>
              </div>

              {denimSubcategory === 'jeans' && (
                <div className="sheets-field-group">
                  <label htmlFor="lf-new-denim-cut" className="sheets-field-label">
                    {isAr ? 'قصة بنطلون الجينز' : 'Jeans Cut'}
                  </label>
                  <select
                    id="lf-new-denim-cut"
                    className="sheets-select"
                    value={denimCut}
                    onChange={(e) => setDenimCut(e.target.value as DenimCutId)}
                  >
                    {DENIM_CUTS.map((cut) => (
                      <option key={cut.id} value={cut.id}>
                        {isAr ? cut.ar : cut.en}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="add-model-grid">
            <div className="sheets-field-group">
              <label htmlFor="lf-new-season" className="sheets-field-label">
                {isAr ? 'تحديد الموسم (Season) *' : 'Season Classification *'}
              </label>
              <select
                id="lf-new-season"
                className="sheets-select"
                value={season}
                onChange={(e) => setSeason(e.target.value as SeasonId)}
              >
                {SEASON_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {isAr
                      ? `${opt.ar}${opt.isActiveNow ? ' ★ نشط حالياً' : ''}`
                      : `${opt.en}${opt.isActiveNow ? ' (Active)' : ''}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="sheets-field-group">
              <label htmlFor="lf-new-occasion" className="sheets-field-label">
                {isAr ? 'تحديد المناسبة (Occasion) *' : 'Occasion Classification *'}
              </label>
              <select
                id="lf-new-occasion"
                className="sheets-select"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value as OccasionId)}
              >
                {OCCASION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {isAr ? opt.ar : opt.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sheets-field-group">
            <div className="add-model-sizes-header">
              <span className="sheets-field-label">
                {isAr ? 'المقاسات المتوفرة' : 'Available Sizes'}
              </span>
              <span className="add-model-total-produced tabular-nums">
                {isAr
                  ? `المجموع الكلي للقطع المنتجة: ${totalProducedUnits} قطعة`
                  : `Total Produced Units: ${totalProducedUnits} pcs`}
              </span>
            </div>
            <div className="add-model-sizes-qty-grid">
              {ALL_SIZES.map((sz) => {
                const active = selectedSizes.includes(sz);
                const qtyVal = sizeQuantities[sz];
                return (
                  <div key={sz} className="add-model-size-item">
                    <button
                      type="button"
                      className={`add-model-color-chip tabular-nums${active ? ' is-active' : ''}`}
                      onClick={() => toggleSize(sz)}
                    >
                      {sz}
                    </button>
                    {active && (
                      <input
                        type="number"
                        min={0}
                        max={99999}
                        step={1}
                        dir="ltr"
                        className="add-model-size-qty-input tabular-nums"
                        value={qtyVal === undefined ? '' : qtyVal}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = raw === '' ? 0 : Math.max(0, Math.round(Number(raw) || 0));
                          setSizeQuantities((prev) => ({
                            ...prev,
                            [sz]: raw === '' ? undefined : parsed,
                          }));
                        }}
                        placeholder={isAr ? 'الكمية' : 'Qty'}
                        aria-label={
                          isAr
                            ? `الكمية المنتجة لمقاس ${sz}`
                            : `Produced quantity for size ${sz}`
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sheets-field-group">
            <span className="sheets-field-label">
              {isAr ? 'الألوان المتوفرة للموديل' : 'Available Shades'}
            </span>
            <div className="add-model-colors-grid">
              {HOUSE_COLORS.map((c) => {
                const active = selectedColors.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`add-model-color-chip${active ? ' is-active' : ''}`}
                    onClick={() => toggleColor(c.id)}
                  >
                    <span
                      className="look-piece-swatch"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{isAr ? c.arabicName : c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sheets-section-card">
            <span className="sheets-section-title">
              {isAr ? 'صورة المنتج' : 'Product Photography'}
            </span>
            <div className="sheets-input-row">
              <label className="btn btn-gold-outline" style={{ cursor: isUploadingPhoto ? 'wait' : 'pointer' }}>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only-file"
                  disabled={isUploadingPhoto}
                  onChange={handleFileChange}
                />
                <span>
                  {isUploadingPhoto
                    ? isAr
                      ? 'جاري الرفع...'
                      : 'Uploading...'
                    : isAr
                      ? 'اختيار صورة من جهازك'
                      : 'Upload Photo from Device'}
                </span>
              </label>
              <input
                type="url"
                className="sheets-input"
                dir="ltr"
                value={imageUrlInput}
                onChange={(e) => {
                  setImageUrlInput(e.target.value);
                  setImagePreview('');
                }}
                placeholder={
                  isAr
                    ? 'أو الصقي رابط الصورة (Google Drive / URL)'
                    : 'Or paste image URL'
                }
              />
            </div>
            {(imagePreview || imageUrlInput.trim()) && (
              <div className="add-model-preview-wrap">
                <img
                  src={imagePreview || imageUrlInput.trim()}
                  alt={arabicName || name || 'Model preview'}
                  className="add-model-preview-img"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
          </div>

          <div className="sheets-field-group">
            <label htmlFor="lf-new-desc" className="sheets-field-label">
              {isAr ? 'وصف مختصر (اختياري)' : 'Short Description (Optional)'}
            </label>
            <input
              id="lf-new-desc"
              type="text"
              className="sheets-input"
              value={arabicDesc}
              onChange={(e) => setArabicDesc(e.target.value)}
              placeholder={
                isAr
                  ? 'تفاصيل القماش والقصة...'
                  : 'Fabric and tailoring details...'
              }
            />
          </div>

          <div className="sheets-actions-wrap">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isUploadingPhoto}
            >
              {isUploadingPhoto
                ? isAr
                  ? 'جاري رفع الصورة...'
                  : 'Uploading Photo...'
                : isEditing
                  ? isAr
                    ? 'حفظ التعديلات'
                    : 'Save Changes'
                  : isAr
                    ? 'إضافة المنتج للمتجر'
                    : 'Add Product to Boutique'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>

            {isEditing && editingPiece && onDeletePiece && (
              !confirmDelete ? (
                <button
                  type="button"
                  className="btn btn-danger-outline"
                  onClick={() => setConfirmDelete(true)}
                >
                  {isAr ? 'حذف المنتج' : 'Delete Product'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger-solid"
                  onClick={() => {
                    onDeletePiece(editingPiece.id);
                    onClose();
                  }}
                >
                  {isAr ? 'تأكيد الحذف النهائي' : 'Confirm Delete'}
                </button>
              )
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
