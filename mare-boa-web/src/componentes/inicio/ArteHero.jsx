// Ondas: faixa de ponta a ponta, atrás do conteúdo
export function OndasHero() {
  return (
    <svg className="hero-in__ondas" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 70q120-40 240 0t240 0 240 0 240 0 240 0 240 0V140H0z" fill="#0E3C66" />
      <path d="M0 100q140-36 280 0t280 0 280 0 280 0 120-14V140H0z" fill="#145A94" />
      <path d="M90 84q50-12 100 0M520 92q60-12 120 0M980 82q50-12 100 0M1260 94q40-10 80 0" stroke="#fff" strokeOpacity=".3" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Pipa e praticante: ocupam a coluna do meio
export function KiteHero() {
  return (
    <svg className="hero-in__kite" viewBox="230 0 250 320" aria-hidden="true">
      <path d="M250 96Q340 6 430 96Q340 50 250 96Z" fill="#19C3D6" />
      <path d="M290 82Q340 38 390 82" stroke="#fff" strokeWidth="3" fill="none" />
      <path d="M250 96L388 232M430 96L398 232M340 48L392 232" stroke="#fff" strokeOpacity=".6" fill="none" />
      <circle cx="395" cy="218" r="7" fill="#fff" />
      <rect x="368" y="244" width="64" height="8" rx="4" fill="#FFC21A" transform="rotate(-14 400 248)" />
      <circle cx="440" cy="262" r="3" fill="#fff" fillOpacity=".7" />
      <circle cx="452" cy="254" r="2" fill="#fff" fillOpacity=".7" />
      <circle cx="360" cy="266" r="2.5" fill="#fff" fillOpacity=".6" />
    </svg>
  );
}