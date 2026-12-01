type P = { size?: number };
export const Flame = ({ size = 24 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 3.6 5.5 5.6 5.5 11.2A5.5 5.5 0 0 1 6.5 13.5c0-2.7 1.5-4.2 2.3-6.2 1.4 1.2 2.1 2.9 2.1 4.6 1.4-1.9 1.6-5.6 1.1-9.9z" fill="#ff8a1f" /><path d="M12 13c1.6 1.4 2.8 2.5 2.8 4.3a2.8 2.8 0 0 1-5.6 0c0-1.5.9-2.4 2.8-4.3z" fill="#ffc94d" /></svg>);
export const Bolt = ({ size = 24 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4.5 14h6.5l-1.5 8 9-12h-6.5z" fill="#f2b632" /></svg>);
export const Heart = ({ size = 24 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.3-8.5-11.3A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 2.7C20.5 15.7 12 21 12 21z" fill="#e0503b" /></svg>);
export const Check = ({ size = 34 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>);
export const Lock = ({ size = 30 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" /><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.6" fill="none" /></svg>);
export const Star = ({ size = 34 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="#fff" /></svg>);
export const Soon = ({ size = 30 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></svg>);
export const Close = ({ size = 26 }: P) => (<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>);
export const PathIcon = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="6" cy="5" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M6 7.5v2.5a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3v.5" /></svg>);
export const BookIcon = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M9 8h6M9 12h6M9 16h3.5" /></svg>);
export const UserIcon = () => (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5" strokeLinecap="round" /></svg>);
export const Medal = ({ color, size = 46 }: { color: string; size?: number }) => (<svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true"><path d="M15 3h7l5 14h-7zM33 3h-7l-5 14h7z" fill={color} opacity=".55" /><circle cx="24" cy="30" r="14" fill={color} /><circle cx="24" cy="30" r="9.5" fill="none" stroke="#fff" strokeWidth="2.2" opacity=".8" /><path d="M24 23.5l2 4.1 4.5.6-3.3 3.1.8 4.5-4-2.2-4 2.2.8-4.5-3.3-3.1 4.5-.6z" fill="#fff" /></svg>);
export const Mascot = ({ size = 110 }: P) => (
  <svg width={size} height={size * 1.5} viewBox="0 0 100 150" aria-hidden="true">
    <ellipse cx="50" cy="146" rx="22" ry="3.5" fill="#000" opacity=".12" />
    <path d="M50 30V9" stroke="#217a44" strokeWidth="4" strokeLinecap="round" />
    <path d="M50 17C39 4 27 7 24 13c10 7 20 8 26 4z" fill="#4cc07a" /><path d="M50 13C60 1 74 3 77 9c-9 7-19 8-27 4z" fill="#2f9e5b" />
    <rect x="28" y="27" width="44" height="15" rx="6" fill="#f2918a" /><rect x="28" y="40" width="44" height="10" fill="#b9c3c8" />
    <rect x="28" y="50" width="44" height="60" fill="#f2b632" /><rect x="28" y="50" width="11" height="60" fill="#f8cf6a" /><rect x="61" y="50" width="11" height="60" fill="#dc9d1d" />
    <path d="M28 110h44l-22 34z" fill="#f3d9aa" /><path d="M43.5 134h13L50 144z" fill="#33393b" />
    <circle cx="42" cy="73" r="4.6" fill="#1d2321" /><circle cx="58" cy="73" r="4.6" fill="#1d2321" /><circle cx="43.4" cy="71.6" r="1.4" fill="#fff" /><circle cx="59.4" cy="71.6" r="1.4" fill="#fff" />
    <path d="M42 85q8 8 16 0" stroke="#1d2321" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <circle cx="35" cy="82" r="3.5" fill="#f2918a" opacity=".6" /><circle cx="65" cy="82" r="3.5" fill="#f2918a" opacity=".6" />
  </svg>);
