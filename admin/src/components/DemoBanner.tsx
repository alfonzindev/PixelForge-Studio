import { AlertTriangle } from 'lucide-react';
import { getAdminConfig } from '../services/firebaseConfig';

export function DemoBanner({ message }: { message?: string }) {
  const config = getAdminConfig();
  if (config.backendMode === 'firebase') return null;

  return (
    <div className="demo-alert">
      <AlertTriangle size={17} />
      <div>
        <b>Entorno de demostración (backend no conectado): </b>
        {message ??
          'Los datos, métricas y cambios administrativos se almacenan localmente en este navegador para pruebas. Al desplegar en producción con Firebase, la autenticación, los roles (Custom Claims) y la suspensión de usuarios se aplican del lado del servidor.'}
      </div>
    </div>
  );
}
