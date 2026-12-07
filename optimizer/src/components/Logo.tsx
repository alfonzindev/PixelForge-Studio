import { Aperture } from 'lucide-react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Aperture size={21} />
      </span>
      {!compact && (
        <span className="brand-name">
          PixelForge <b>Studio</b>
        </span>
      )}
    </div>
  );
}
