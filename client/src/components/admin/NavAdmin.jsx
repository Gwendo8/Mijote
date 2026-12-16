import { NavLink } from 'react-router';

const SECTIONS = [
  { to: '/admin', label: 'Comptes', end: true },
  { to: '/admin/etiquettes', label: 'Étiquettes' },
  { to: '/admin/corrections', label: 'Corrections' },
];

const lien = ({ isActive }) =>
  `relative zone-doigt inline-flex min-h-bouton items-center whitespace-nowrap rounded-puce border-[1.5px] px-3 text-ui max-[360px]:px-2 font-semibold ${
    isActive ? 'border-encre bg-encre text-surface' : 'border-trait bg-surface text-encre'
  }`;

// Barre des trois sections de l'administration. Sous 360 px, marges réduites pour que « Corrections » tienne
// sans défiler (2026-12-16) ; la barre défile encore si la place manque.
export default function NavAdmin() {
  return (
    <nav aria-label="Sections de l’administration" className="mb-4 flex gap-2 overflow-x-auto">
      {SECTIONS.map(({ to, label, end }) => (
        <NavLink key={to} to={to} end={end} className={lien}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
