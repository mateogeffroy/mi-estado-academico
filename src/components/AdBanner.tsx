'use client';

import { useEffect, useState } from 'react';

interface AdBannerProps {
  dataAdSlot: string;
  dataAdFormat?: string;
  dataFullWidthResponsive?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export default function AdBanner({
  dataAdSlot,
  dataAdFormat = 'auto',
  dataFullWidthResponsive = true,
  style,
  className = ''
}: AdBannerProps) {
  const [isLocalhost, setIsLocalhost] = useState(false);
  // Hasta que AdSense apruebe el sitio y haya unidades reales (ids numéricos),
  // los espacios con ids de prueba no se muestran (si no, queda un hueco vacío).
  const slotReal = /^\d+$/.test(dataAdSlot);

  useEffect(() => {
    if (!slotReal) return;
    if (typeof window !== 'undefined') {
      setIsLocalhost(window.location.hostname === 'localhost');
    }

    try {
      const adsbygoogle = (window as any).adsbygoogle || [];
      adsbygoogle.push({});
    } catch (error) {
      console.error('Error al cargar el anuncio de AdSense:', error);
    }
  }, [slotReal]);

  if (!slotReal) return null;

  const PUBLISHER_ID = "ca-pub-3038983835600086"; 

  return (
    <div 
      className={`ad-container ${isLocalhost ? 'is-localhost' : ''} ${className}`}
      style={style}
    >
      <span className="ad-placeholder">Espacio<br/>publicitario</span>
      <ins
        className="adsbygoogle"
        data-ad-client={PUBLISHER_ID}
        data-ad-slot={dataAdSlot}
        data-ad-format={dataAdFormat}
        data-full-width-responsive={dataFullWidthResponsive ? "true" : "false"}
      />
    </div>
  );
}