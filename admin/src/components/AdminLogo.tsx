import { Aperture } from 'lucide-react';

export function AdminLogo({ darkMark = false }: { darkMark?: boolean }) {
  return (
    <div className="brand">
      <span className={`brand-mark ${darkMark ? 'dark-bg' : ''}`}>
        <Aperture size={20} />
      </span>
      <div className="brand-text">
        <b>PixelForge</b>
        <span>ADMIN CENTER</span>
      </div>
    </div>
  );
}
