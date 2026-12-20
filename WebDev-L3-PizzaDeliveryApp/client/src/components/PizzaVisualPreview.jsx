import React from 'react';

const VEGGIE_POSITIONS = [
  { x: 115, y: 92, r: 15 },
  { x: 185, y: 95, r: -25 },
  { x: 215, y: 150, r: 40 },
  { x: 188, y: 205, r: -15 },
  { x: 120, y: 212, r: 30 },
  { x: 85, y: 155, r: -40 },
  { x: 150, y: 145, r: 10 },
  { x: 152, y: 105, r: 55 },
  { x: 155, y: 192, r: -30 },
  { x: 110, y: 132, r: 20 },
  { x: 192, y: 130, r: -10 },
  { x: 182, y: 175, r: 45 },
];

export default function PizzaVisualPreview({ base, sauce, cheese, veggies = [], size = 290 }) {
  const crustFill = base?.colorHex || '#E5B47A';
  const crustBorder = base?.accentHex || '#B27236';
  const sauceFill = sauce?.colorHex || null;
  const cheeseFill = cheese?.colorHex || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 300 300"
        role="img"
        aria-label="Live custom pizza visual preview"
        style={{ filter: 'drop-shadow(0 16px 26px rgba(28, 25, 23, 0.16))' }}
      >
        {/* Wooden Peel */}
        <circle cx="150" cy="150" r="142" fill="#E9DAC4" stroke="#D1BA9B" strokeWidth="3" />
        <circle cx="150" cy="150" r="134" fill="none" stroke="#DCC5A8" strokeWidth="1.5" strokeDasharray="6 6" />

        {/* Pizza Base / Crust */}
        <circle cx="150" cy="150" r="124" fill={crustFill} stroke={crustBorder} strokeWidth="9" />
        {/* Wood-fired crust blisters */}
        <circle cx="62" cy="84" r="5" fill={crustBorder} opacity="0.45" />
        <circle cx="236" cy="96" r="6" fill={crustBorder} opacity="0.4" />
        <circle cx="242" cy="202" r="5" fill={crustBorder} opacity="0.45" />
        <circle cx="72" cy="222" r="6" fill={crustBorder} opacity="0.4" />
        <circle cx="150" cy="30" r="4" fill={crustBorder} opacity="0.38" />

        {/* Inner Dough */}
        <circle cx="150" cy="150" r="106" fill="#F8E2BF" opacity="0.7" />

        {/* Sauce Layer */}
        {sauceFill && (
          <g>
            <circle cx="150" cy="150" r="103" fill={sauceFill} opacity="0.93" />
            <circle cx="150" cy="150" r="96" fill="none" stroke={sauce?.accentHex || sauceFill} strokeWidth="3" opacity="0.35" />
          </g>
        )}

        {/* Melted Cheese Layer */}
        {cheeseFill && (
          <g opacity="0.94">
            <circle cx="150" cy="150" r="94" fill={cheeseFill} opacity="0.72" />
            <ellipse cx="122" cy="112" rx="28" ry="22" fill={cheeseFill} />
            <ellipse cx="180" cy="118" rx="26" ry="24" fill={cheeseFill} />
            <ellipse cx="184" cy="176" rx="28" ry="22" fill={cheeseFill} />
            <ellipse cx="122" cy="182" rx="27" ry="23" fill={cheeseFill} />
            <ellipse cx="150" cy="150" rx="34" ry="30" fill={cheeseFill} />
            <circle cx="144" cy="92" r="18" fill={cheeseFill} />
            <circle cx="156" cy="208" r="18" fill={cheeseFill} />
            <circle cx="94" cy="150" r="18" fill={cheeseFill} />
            <circle cx="206" cy="150" r="18" fill={cheeseFill} />
          </g>
        )}

        {/* Vegetable Toppings */}
        {veggies.map((veggie, vIndex) => {
          const slots = [
            VEGGIE_POSITIONS[(vIndex * 2) % VEGGIE_POSITIONS.length],
            VEGGIE_POSITIONS[(vIndex * 2 + 4) % VEGGIE_POSITIONS.length],
            VEGGIE_POSITIONS[(vIndex * 2 + 8) % VEGGIE_POSITIONS.length],
          ];
          const lower = veggie.name.toLowerCase();
          return (
            <g key={veggie._id || veggie.name}>
              {slots.map((pos, sIdx) => {
                const transform = `translate(${pos.x}, ${pos.y}) rotate(${pos.r + vIndex * 18})`;
                if (lower.includes('olive')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <circle r="9" fill={veggie.colorHex || '#2E2A36'} />
                      <circle r="4" fill={cheeseFill || sauceFill || '#F8E2BF'} />
                    </g>
                  );
                }
                if (lower.includes('corn')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <circle cx="-5" cy="-3" r="4.2" fill="#F6C945" stroke="#C99714" strokeWidth="1" />
                      <circle cx="4" cy="-4" r="4.2" fill="#F6C945" stroke="#C99714" strokeWidth="1" />
                      <circle cx="0" cy="5" r="4.2" fill="#F6C945" stroke="#C99714" strokeWidth="1" />
                    </g>
                  );
                }
                if (lower.includes('onion')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <path
                        d="M -11 0 A 11 11 0 0 1 11 0"
                        fill="none"
                        stroke={veggie.colorHex || '#9B4D82'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                }
                if (lower.includes('spinach')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <path
                        d="M 0 -10 C 8 -8, 10 4, 0 11 C -10 4, -8 -8, 0 -10 Z"
                        fill={veggie.colorHex || '#2D6A4F'}
                      />
                    </g>
                  );
                }
                if (lower.includes('mushroom')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <path
                        d="M -10 2 C -10 -9, 10 -9, 10 2 Z"
                        fill={veggie.colorHex || '#9C8169'}
                        stroke="#634E3C"
                        strokeWidth="1.2"
                      />
                      <rect x="-3.5" y="2" width="7" height="7" rx="2" fill="#C4AE9A" />
                    </g>
                  );
                }
                if (lower.includes('jalape')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <circle r="8.5" fill="#438A3E" stroke="#285C24" strokeWidth="2" />
                      <circle r="3.2" fill="#D9F99D" />
                    </g>
                  );
                }
                if (lower.includes('tomato')) {
                  return (
                    <g key={sIdx} transform={transform}>
                      <circle r="9" fill="#D62828" stroke="#9B1B1B" strokeWidth="1.5" />
                      <circle cx="-2" cy="-2" r="2" fill="#FCA5A5" />
                      <circle cx="3" cy="2" r="1.5" fill="#FCA5A5" />
                    </g>
                  );
                }
                // Bell peppers / default strips
                return (
                  <g key={sIdx} transform={transform}>
                    <rect
                      x="-10"
                      y="-3.5"
                      width="20"
                      height="7"
                      rx="3.5"
                      fill={sIdx % 2 === 0 ? veggie.colorHex || '#E63946' : veggie.accentHex || '#F4A261'}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Subtle slice guide lines */}
        <g stroke="#1C1917" strokeOpacity="0.08" strokeWidth="1">
          <line x1="150" y1="32" x2="150" y2="268" />
          <line x1="32" y1="150" x2="268" y2="150" />
          <line x1="66" y1="66" x2="234" y2="234" />
          <line x1="234" y1="66" x2="66" y2="234" />
        </g>
      </svg>
    </div>
  );
}
