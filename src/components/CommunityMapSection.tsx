import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Language } from '../data/capsule';
import {
  buildPinSvgHtml,
  getGovernorateLabel,
  GOVERNORATE_BY_ID,
  PUBLIC_PARTNER_ROLES,
  PublicPartnerPin,
  PublicPartnerRole,
  ROLE_METADATA,
  SPECIALTY_PRESETS,
  SYRIAN_GOVERNORATES,
} from '../data/communitySupplyChain';

interface CommunityMapSectionProps {
  lang: Language;
  pins: PublicPartnerPin[];
  onOpenJoinModal: () => void;
  onOpenPortalModal: () => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function CommunityMapSection({
  lang,
  pins,
  onOpenJoinModal,
  onOpenPortalModal,
}: CommunityMapSectionProps) {
  const isAr = lang === 'ar';

  const [roleFilter, setRoleFilter] = useState<'all' | PublicPartnerRole>('all');
  const [govFilter, setGovFilter] = useState<string>('all');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(true);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Public map displays ONLY verified entries (verifiedOnly toggle reinforces strict verification assurance)
  const verifiedPins = useMemo(
    () => pins.filter((pin) => pin.isVerified === true),
    [pins]
  );

  const filteredPins = useMemo(() => {
    return verifiedPins.filter((pin) => {
      if (verifiedOnly && !pin.isVerified) return false;
      if (roleFilter !== 'all' && pin.role !== roleFilter) return false;
      if (govFilter !== 'all' && pin.governorate !== govFilter) return false;
      if (specialtyFilter !== 'all') {
        const hay = `${pin.specialty} ${pin.fabricFocus ?? ''} ${pin.capacityNotes ?? ''}`.toLowerCase();
        if (!hay.includes(specialtyFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [govFilter, roleFilter, specialtyFilter, verifiedOnly, verifiedPins]);

  const selectedPin = useMemo(() => {
    if (filteredPins.length === 0) return null;
    return filteredPins.find((p) => p.id === selectedPinId) ?? filteredPins[0];
  }, [filteredPins, selectedPinId]);

  // Initialize Leaflet OpenStreetMap once on mount
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapInstanceRef.current) return;

    const map = L.map(el, {
      center: [34.85, 36.85],
      zoom: 7,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Re-center map smoothly when user selects a specific governorate
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (govFilter !== 'all') {
      const gov = GOVERNORATE_BY_ID[govFilter];
      if (gov) {
        map.flyTo([gov.lat, gov.lng], 11, { duration: 0.65 });
      }
    } else {
      map.flyTo([34.85, 36.85], 7, { duration: 0.65 });
    }
  }, [govFilter]);

  // Render color-coded verified SVG pins inside Leaflet layerGroup
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    filteredPins.forEach((pin) => {
      const meta = ROLE_METADATA[pin.role] ?? ROLE_METADATA.artisan;
      const isActive = selectedPin?.id === pin.id;
      const icon = L.divIcon({
        className: 'lf-leaflet-pin-wrap',
        html: buildPinSvgHtml(meta.markerColor, isActive),
        iconSize: isActive ? [38, 38] : [30, 30],
        iconAnchor: isActive ? [19, 36] : [15, 29],
        popupAnchor: [0, -28],
      });

      const title = escapeHtml(
        isAr ? pin.arabicDisplayName || pin.displayName : pin.displayName
      );
      const roleLabel = escapeHtml(isAr ? meta.shortAr : meta.shortEn);
      const govLabel = escapeHtml(getGovernorateLabel(pin.governorate, lang));
      const districtStr = pin.district ? ` · ${escapeHtml(pin.district)}` : '';
      const specStr = escapeHtml(pin.specialty);
      const badgeLabel = isAr ? '✓ شريك موثق' : '✓ Verified Partner';

      const marker = L.marker([pin.lat, pin.lng], { icon });
      marker.bindPopup(`
        <div style="min-width:205px;direction:${isAr ? 'rtl' : 'ltr'};font-family:inherit;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <span style="font-size:11px;font-weight:700;color:${meta.markerColor};">${roleLabel}</span>
            <span style="font-size:10.5px;font-weight:700;color:#0F766E;background:#CCFBF1;padding:1px 6px;border-radius:3px;">${badgeLabel}</span>
          </div>
          <strong style="display:block;font-size:14px;color:#1F172A;margin-bottom:3px;">${title}</strong>
          <div style="font-size:12px;color:#475569;margin-bottom:4px;">${govLabel}${districtStr}</div>
          <div style="font-size:12px;color:#334155;line-height:1.45;">${specStr}</div>
        </div>
      `);

      marker.on('click', () => {
        setSelectedPinId(pin.id);
      });

      marker.addTo(layer);
    });
  }, [filteredPins, isAr, lang, selectedPin?.id]);

  return (
    <section id="community-map" className="community-map-section">
      <div className="container">
        <div className="community-section-head">
          <div className="community-head-copy">
            <p className="editorial-kicker">
              {isAr
                ? 'منظومة مجتمع لافندر وسلسلة التوريد المعتمدة في سوريا'
                : 'SYRIAN SUPPLY-CHAIN & VERIFIED ATELIER NETWORK'}
            </p>
            <h2 className="section-title">
              {isAr
                ? 'خريطة الورشات وتجار الأقمشة والمصممين الموثقين'
                : 'Verified Syrian Workshops, Fabric Merchants & Designers Map'}
            </h2>
            <p className="section-sub">
              {isAr
                ? 'تستعرض الخريطة الشركاء الموثقين فقط (✓) عبر المحافظات السورية الـ 14: ورشات التفصيل، تجار الأقمشة، المصممين، الحرفيين، وشركات الشحن المعتمدة.'
                : 'Public directory restricted exclusively to Super-Admin verified partners across all 14 Syrian governorates—tailoring workshops, fabric suppliers, designers, artisans, and carriers.'}
            </p>
          </div>

          <div className="community-head-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onOpenJoinModal}
            >
              {isAr ? 'شارك معنا / انضم للمجتمع' : 'Join Our Community'}
            </button>
            <button
              type="button"
              className="btn btn-gold-outline"
              onClick={onOpenPortalModal}
            >
              {isAr ? 'بوابة الشركاء والإدارة' : 'Partner & RBAC Portal'}
            </button>
          </div>
        </div>

        {/* Smart Filters Bar */}
        <div className="community-filter-bar" role="region" aria-label={isAr ? 'فلاتر شبكة المجتمع' : 'Community Map Filters'}>
          <div className="community-filter-field">
            <label htmlFor="map-filter-role">
              {isAr ? 'الفئة / التخصص الوظيفي' : 'Category / Role'}
            </label>
            <select
              id="map-filter-role"
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as 'all' | PublicPartnerRole)
              }
            >
              <option value="all">
                {isAr ? 'جميع الفئات الموثقة' : 'All Verified Categories'}
              </option>
              {PUBLIC_PARTNER_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {isAr
                    ? ROLE_METADATA[roleKey].labelAr
                    : ROLE_METADATA[roleKey].labelEn}
                </option>
              ))}
            </select>
          </div>

          <div className="community-filter-field">
            <label htmlFor="map-filter-gov">
              {isAr ? 'المحافظة السورية' : 'Syrian Governorate'}
            </label>
            <select
              id="map-filter-gov"
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
            >
              <option value="all">
                {isAr ? 'كل المحافظات (14 محافظة)' : 'All 14 Governorates'}
              </option>
              {SYRIAN_GOVERNORATES.map((gov) => (
                <option key={gov.id} value={gov.id}>
                  {isAr ? gov.nameAr : gov.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="community-filter-field">
            <label htmlFor="map-filter-spec">
              {isAr ? 'نوع القماش أو الحرفة' : 'Specialty / Fabric Type'}
            </label>
            <select
              id="map-filter-spec"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
            >
              {SPECIALTY_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {isAr ? preset.ar : preset.en}
                </option>
              ))}
            </select>
          </div>

          <div className="community-verified-toggle-wrap">
            <button
              type="button"
              className={`community-verified-toggle${verifiedOnly ? ' is-on' : ''}`}
              aria-pressed={verifiedOnly}
              onClick={() => setVerifiedOnly(true)}
              title={
                isAr
                  ? 'تعرض الخريطة العامة الأعضاء الموثقين من الإدارة العليا فقط'
                  : 'Public map strictly displays Admin-verified partners only'
              }
            >
              <span className="verified-check-dot" aria-hidden="true">
                ✓
              </span>
              <span>
                {isAr
                  ? `الموثقون فقط (${filteredPins.length})`
                  : `Verified Only (${filteredPins.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Category Pin Legend */}
        <div className="community-legend-row" aria-label={isAr ? 'دليل ألوان الدبابيس' : 'Marker Legend'}>
          {PUBLIC_PARTNER_ROLES.map((rKey) => {
            const meta = ROLE_METADATA[rKey];
            const active = roleFilter === rKey;
            return (
              <button
                key={rKey}
                type="button"
                className={`community-legend-btn${active ? ' is-active' : ''}`}
                onClick={() => setRoleFilter((prev) => (prev === rKey ? 'all' : rKey))}
              >
                <span
                  className="community-legend-swatch"
                  style={{ backgroundColor: meta.markerColor }}
                />
                <span>{isAr ? meta.shortAr : meta.shortEn}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Leaflet Map + Partner Inspector Grid */}
        <div className="community-map-layout">
          <div className="community-leaflet-shell">
            <div
              ref={mapContainerRef}
              className="community-leaflet-canvas"
              aria-label={
                isAr
                  ? 'خريطة تفاعلية لورشات وشركاء لافندر في سوريا'
                  : 'Interactive Leaflet map of Lavender Fields partners across Syria'
              }
            />
          </div>

          <aside className="community-directory-sidebar">
            {selectedPin ? (
              <div className="community-selected-card">
                <div className="community-selected-top">
                  <span
                    className="community-role-tag"
                    style={{
                      color: (ROLE_METADATA[selectedPin.role] ?? ROLE_METADATA.artisan).markerColor,
                      background: (ROLE_METADATA[selectedPin.role] ?? ROLE_METADATA.artisan).badgeBg,
                    }}
                  >
                    {isAr
                      ? (ROLE_METADATA[selectedPin.role] ?? ROLE_METADATA.artisan).shortAr
                      : (ROLE_METADATA[selectedPin.role] ?? ROLE_METADATA.artisan).shortEn}
                  </span>
                  <span className="community-verified-badge">
                    {isAr ? '✓ موثق ومعتمد' : '✓ Verified'}
                  </span>
                </div>

                <h3 className="community-selected-name">
                  {isAr
                    ? selectedPin.arabicDisplayName || selectedPin.displayName
                    : selectedPin.displayName}
                </h3>

                <p className="community-selected-loc">
                  {getGovernorateLabel(selectedPin.governorate, lang)}
                  {selectedPin.district ? ` · ${selectedPin.district}` : ''}
                </p>

                <div className="community-selected-specs">
                  <div>
                    <strong>{isAr ? 'التخصص:' : 'Specialty:'}</strong>
                    <span>{selectedPin.specialty}</span>
                  </div>
                  {selectedPin.fabricFocus && (
                    <div>
                      <strong>{isAr ? 'الأقمشة والتركيز:' : 'Fabric Focus:'}</strong>
                      <span>{selectedPin.fabricFocus}</span>
                    </div>
                  )}
                  {(typeof selectedPin.capacityUnitsPerMonth === 'number' ||
                    typeof selectedPin.availableStockUnits === 'number') && (
                    <div className="community-metrics-pair tabular-nums">
                      {typeof selectedPin.capacityUnitsPerMonth === 'number' && (
                        <span>
                          {isAr ? 'الطاقة الشهرية:' : 'Monthly Capacity:'}{' '}
                          <strong>{selectedPin.capacityUnitsPerMonth}</strong>
                        </span>
                      )}
                      {typeof selectedPin.availableStockUnits === 'number' && (
                        <span>
                          {isAr ? 'المخزون المتاح:' : 'Live Stock:'}{' '}
                          <strong>{selectedPin.availableStockUnits}</strong>
                        </span>
                      )}
                    </div>
                  )}
                  {selectedPin.capacityNotes && (
                    <p className="community-selected-notes">
                      {selectedPin.capacityNotes}
                    </p>
                  )}
                </div>

                {selectedPin.portfolioUrl && (
                  <a
                    href={selectedPin.portfolioUrl}
                    target={selectedPin.portfolioUrl.startsWith('#') ? undefined : '_blank'}
                    rel={selectedPin.portfolioUrl.startsWith('#') ? undefined : 'noopener noreferrer'}
                    className="btn btn-secondary btn-full"
                    style={{ marginTop: 10 }}
                  >
                    {isAr ? 'استعراض الأعمال / البورتفوليو' : 'View Portfolio & Work'}
                  </a>
                )}
              </div>
            ) : (
              <div className="community-selected-card">
                <p className="section-sub">
                  {isAr
                    ? 'لا توجد نتائج مطابقة للفلاتر الحالية.'
                    : 'No verified partners match the selected filters.'}
                </p>
              </div>
            )}

            <div className="community-list-scroll">
              <div className="community-list-heading">
                <span>
                  {isAr
                    ? `الشركاء الظاهرون (${filteredPins.length})`
                    : `Visible Partners (${filteredPins.length})`}
                </span>
              </div>
              {filteredPins.map((pin) => {
                const isSel = selectedPin?.id === pin.id;
                const roleMeta = ROLE_METADATA[pin.role] ?? ROLE_METADATA.artisan;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    className={`community-list-row${isSel ? ' is-selected' : ''}`}
                    onClick={() => {
                      setSelectedPinId(pin.id);
                      mapInstanceRef.current?.flyTo([pin.lat, pin.lng], 12, {
                        duration: 0.5,
                      });
                    }}
                  >
                    <span
                      className="community-legend-swatch"
                      style={{ backgroundColor: roleMeta.markerColor }}
                    />
                    <div className="community-list-row-copy">
                      <strong>
                        {isAr
                          ? pin.arabicDisplayName || pin.displayName
                          : pin.displayName}
                      </strong>
                      <span>
                        {getGovernorateLabel(pin.governorate, lang)} ·{' '}
                        {isAr ? roleMeta.shortAr : roleMeta.shortEn}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
