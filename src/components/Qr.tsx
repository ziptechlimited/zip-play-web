import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function Qr({ text, size = 200 }: { text: string; size?: number }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0e0a1f', light: '#ffffff' } })
      .then(setSvg, () => setSvg(''));
  }, [text]);
  return (
    <div
      role="img"
      aria-label={`QR code for ${text}`}
      className="overflow-hidden rounded-2xl bg-white p-2"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
