const CENAS = {
  palmeira: (
    <>
      <rect width="96" height="64" fill="#BFE8F7" /><rect y="24" width="96" height="16" fill="#3AA6D8" />
      <path d="M0 40q12-4 24 0t24 0 24 0 24 0V64H0z" fill="#EBD9AE" />
      <path d="M70 64q-5-22 3-44M84 64q-3-16 0-30" stroke="#7A5A32" strokeWidth="2.5" fill="none" />
      <path d="M73 20q-12-4-18 6q10-4 18-6zM73 20q10-8 20 0q-10-2-20 0zM73 20q-4-10 4-14q0 8-4 14zM84 34q-8-2-12 4q8-2 12-4zM84 34q8-4 14 2q-8-1-14-2z" fill="#2F8F4E" />
    </>
  ),
  duna: (
    <>
      <rect width="96" height="64" fill="#CBEAF6" /><rect y="30" width="96" height="10" fill="#4DB2DE" />
      <path d="M0 40q22-14 44 0t52-6V64H0z" fill="#F0DDB0" /><path d="M0 52q30-18 60-4t36-4V64H0z" fill="#E3C98B" />
      <circle cx="78" cy="12" r="6" fill="#FFE08A" />
    </>
  ),
  kite: (
    <>
      <rect width="96" height="64" fill="#BFE8F7" /><rect y="26" width="96" height="26" fill="#2E9AD0" />
      <path d="M0 40q12-4 24 0t24 0 24 0 24 0" stroke="#fff" strokeOpacity=".7" fill="none" />
      <path d="M0 52h96V64H0z" fill="#EBD9AE" />
      <path d="M22 14q16-14 32 0q-16-6-32 0z" fill="#FF8A3D" />
      <path d="M22 14L36 40M54 14L38 40M38 8L37 40" stroke="#fff" strokeOpacity=".8" fill="none" />
      <rect x="30" y="40" width="14" height="3" rx="1.5" fill="#fff" />
    </>
  ),
  lagoa: (
    <>
      <rect width="96" height="64" fill="#CBEAF6" /><path d="M0 28q20-6 40 0t56-4V64H0z" fill="#B7DDA3" />
      <path d="M0 42q30-12 56-2t40-2V64H0z" fill="#4DC3D8" /><path d="M0 54q30-8 60 0t36-2V64H0z" fill="#F0DDB0" />
      <circle cx="20" cy="22" r="6" fill="#7DBA6B" />
    </>
  ),
  urbana: (
    <>
      <rect width="96" height="64" fill="#BFE8F7" /><rect y="22" width="96" height="20" fill="#3AA6D8" />
      <path d="M0 42q12-4 24 0t24 0 24 0 24 0V64H0z" fill="#EBD9AE" />
      <path d="M20 50a8 8 0 0 1 16 0z" fill="#F4505A" /><path d="M60 52a8 8 0 0 1 16 0z" fill="#fff" />
      <path d="M28 50v8M68 52v8" stroke="#7A5A32" strokeWidth="1.5" />
    </>
  ),
};

export default function Ilustracao({ tipo }) {
  return (
    <svg viewBox="0 0 96 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {CENAS[tipo] ?? CENAS.duna}
    </svg>
  );
}