import { useEffect, useState } from 'react';
import { detectAvifEncodeSupport } from '../services/imageEngine';

export function useAvifSupport(): boolean {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    let mounted = true;
    detectAvifEncodeSupport().then((res) => {
      if (mounted) setSupported(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return supported;
}
