import { COLOR_MAP, ColorId, Language } from '../data/capsule';

interface AtelierGarmentPlateProps {
  variant: 'belgravia' | 'solace';
  colorId: ColorId;
  code: string;
  title: string;
  weightLabel: string;
  lang?: Language;
}

export function AtelierGarmentPlate({
  variant,
  colorId,
  code,
  title,
  weightLabel,
  lang = 'en',
}: AtelierGarmentPlateProps) {
  const color = COLOR_MAP[colorId] ?? COLOR_MAP['pastel-lavender'];
  const colorLabel = lang === 'ar' ? color.arabicName : color.name;
  const strokeColor = color.isLight ? '#221D2E' : '#FDFBFF';
  const detailStroke = color.isLight ? 'rgba(34,29,46,0.5)' : 'rgba(253,251,255,0.55)';
  const shadowFill = color.isLight ? 'rgba(34,29,46,0.06)' : 'rgba(0,0,0,0.22)';

  return (
    <div
      className="atelier-plate"
      role="img"
      aria-label={lang === 'ar' ? `${title} بلون ${colorLabel}` : `${title} in ${colorLabel}`}
    >
      <div className="atelier-plate-grid" aria-hidden="true" />
      <div className="atelier-plate-meta">
        <span>{code}</span>
        <span>{weightLabel}</span>
      </div>

      <div className="atelier-plate-canvas">
        {variant === 'belgravia' ? (
          <svg
            viewBox="0 0 240 310"
            className="atelier-garment-svg"
            aria-hidden="true"
          >
            {/* Subtle drop shadow */}
            <ellipse cx="120" cy="292" rx="54" ry="7" fill="rgba(27,38,59,0.10)" />
            {/* Waistband */}
            <path
              d="M78 26 L162 26 L165 44 L75 44 Z"
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth="1.5"
            />
            {/* Left & Right trouser legs with architectural bootcut flare */}
            <path
              d="M75 44 L165 44 L167 104 L158 182 L173 278 L128 278 L120 124 L112 278 L67 278 L82 182 L73 104 Z"
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Inner dimension shading */}
            <path
              d="M120 44 L120 124"
              stroke={detailStroke}
              strokeWidth="1.2"
            />
            {/* Tailored crease lines */}
            <path
              d="M95 54 L94 176 L89 272"
              fill="none"
              stroke={detailStroke}
              strokeWidth="1.1"
              strokeDasharray="3 2"
            />
            <path
              d="M145 54 L146 176 L151 272"
              fill="none"
              stroke={detailStroke}
              strokeWidth="1.1"
              strokeDasharray="3 2"
            />
            {/* Waistband belt loops & gold closure */}
            <rect x="86" y="25" width="4" height="19" fill={shadowFill} stroke={strokeColor} strokeWidth="0.9" />
            <rect x="150" y="25" width="4" height="19" fill={shadowFill} stroke={strokeColor} strokeWidth="0.9" />
            <circle cx="122" cy="35" r="2.6" fill="#B08D57" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 240 310"
            className="atelier-garment-svg"
            aria-hidden="true"
          >
            {/* Subtle drop shadow */}
            <ellipse cx="120" cy="274" rx="58" ry="7" fill="rgba(27,38,59,0.10)" />
            {/* Knitwear body & sleeves */}
            <path
              d="M94 38 C104 49, 136 49, 146 38 L188 54 L212 186 L190 192 L172 96 L169 248 L71 248 L68 96 L50 192 L28 186 L52 54 Z"
              fill={color.hex}
              stroke={strokeColor}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Ribbed neckline */}
            <path
              d="M94 38 C105 56, 135 56, 146 38 C134 45, 106 45, 94 38 Z"
              fill={shadowFill}
              stroke={strokeColor}
              strokeWidth="1.3"
            />
            {/* Saddle shoulder tailoring lines */}
            <path
              d="M96 42 C84 68, 74 84, 68 96"
              fill="none"
              stroke={detailStroke}
              strokeWidth="1.2"
            />
            <path
              d="M144 42 C156 68, 166 84, 172 96"
              fill="none"
              stroke={detailStroke}
              strokeWidth="1.2"
            />
            {/* Ribbed cuffs & bottom hem */}
            <path
              d="M71 232 L169 232 L169 248 L71 248 Z"
              fill={shadowFill}
              stroke={strokeColor}
              strokeWidth="1.2"
            />
            <path
              d="M31 174 L52 179 L50 192 L28 186 Z"
              fill={shadowFill}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <path
              d="M209 174 L188 179 L190 192 L212 186 Z"
              fill={shadowFill}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            {/* Subtle fine-gauge knit texture lines */}
            <line x1="88" y1="234" x2="88" y2="246" stroke={detailStroke} strokeWidth="0.9" />
            <line x1="104" y1="234" x2="104" y2="246" stroke={detailStroke} strokeWidth="0.9" />
            <line x1="120" y1="234" x2="120" y2="246" stroke={detailStroke} strokeWidth="0.9" />
            <line x1="136" y1="234" x2="136" y2="246" stroke={detailStroke} strokeWidth="0.9" />
            <line x1="152" y1="234" x2="152" y2="246" stroke={detailStroke} strokeWidth="0.9" />
          </svg>
        )}
      </div>

      <div className="atelier-plate-swatch-bar">
        <span
          className="atelier-plate-dot"
          style={{ backgroundColor: color.hex }}
        />
        <span className="atelier-plate-color-name">{colorLabel}</span>
      </div>
    </div>
  );
}
