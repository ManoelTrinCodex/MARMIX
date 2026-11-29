'use client'

export function BrandIcon({ className = '' }) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      shapeRendering="geometricPrecision"
      textRendering="geometricPrecision"
    >
      <defs>
        {/* Gradientes de Alta Fidelidade com Transições Suaves */}
        <linearGradient id="brand-blue" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>

        <linearGradient id="brand-emerald" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>

        <linearGradient id="brand-amber" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>

        <linearGradient id="brand-red" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>

        {/* Filtro de Sombra Nativo SVG de Alta Qualidade (Elimina borrões e garante nitidez) */}
        <filter id="crisp-shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.25" />
        </filter>

        {/* Máscara da Engrenagem com geometria e proporções perfeitas */}
        <mask id="gear-mask" primitiveUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="white" />
          <circle cx="40" cy="40" r="23.5" fill="black" />
          <circle cx="72" cy="72" r="21.5" fill="black" />
        </mask>

        {/* Máscara da Moeda com centralização matemática rigorosa */}
        <mask id="coin-mask" primitiveUnits="userSpaceOnUse">
          <circle cx="72" cy="72" r="18" fill="white" />
          {/* Cifrão vetorizado com simetria tipográfica profissional */}
          <path 
            d="M 72 53 V 91 M 76.5 62.5 C 76.5 59, 67.5 59, 67.5 64 C 67.5 69.5, 76.5 70.5, 76.5 76 C 76.5 81, 67.5 81, 67.5 77.5" 
            stroke="black" 
            strokeWidth="3.8" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
        </mask>
      </defs>

      <g filter="url(#crisp-shadow)">
        {/* ENGRENAGEM INDUSTRIAL */}
        <g fill="url(#brand-amber)" mask="url(#gear-mask)">
          <rect x="31" y="2" width="18" height="76" rx="4.5" />
          <rect x="31" y="2" width="18" height="76" rx="4.5" transform="rotate(45 40 40)" />
          <rect x="31" y="2" width="18" height="76" rx="4.5" transform="rotate(90 40 40)" />
          <rect x="31" y="2" width="18" height="76" rx="4.5" transform="rotate(135 40 40)" />
          <circle cx="40" cy="40" r="29.5" />
        </g>

        {/* GRÁFICO DE BARRAS DE ALTA PRECISÃO */}
        <rect x="25" y="42" width="6.5" height="16" rx="2" fill="url(#brand-blue)" />
        <rect x="34" y="30" width="6.5" height="28" rx="2" fill="url(#brand-emerald)" />
        <rect x="43" y="16" width="6.5" height="42" rx="2" fill="url(#brand-amber)" />
        
        {/* SETA / LINHA DE TENDÊNCIA (Traço fluido com ponta geométrica definida) */}
        <path 
          d="M 21 42 L 33 28 L 44 26 L 58 12 M 46 12 H 58 V 24" 
          stroke="url(#brand-red)" 
          strokeWidth="4.5" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fill="none" 
        />

        {/* MOEDA / FINANÇAS */}
        <rect 
          x="50" 
          y="50" 
          width="44" 
          height="44" 
          fill="url(#brand-amber)" 
          mask="url(#coin-mask)" 
        />
      </g>
    </svg>
  )
}

