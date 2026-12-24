import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

interface QrCodeBoxProps {
  value: string;
  alt: string;
  size?: number;
  className?: string;
}

function readThemeQrColors(): { dark: string; light: string } {
  if (typeof document === 'undefined') {
    return { dark: '#0E0E0E', light: '#FBEFDD' };
  }
  const theme = document.documentElement.getAttribute('data-theme');
  if (theme === 'light') {
    return { dark: '#181615', light: '#FFFFFF' };
  }
  // Warm cream background with deep charcoal modules: blends naturally with the dark
  // ember palette while keeping AAA+ contrast (>17:1) for reliable camera scanning.
  return { dark: '#0E0E0E', light: '#FBEFDD' };
}

/**
 * Generates a sharp, scannable client-side SVG DataURL QR code adapted to the
 * active site theme (dark-on-light polarity preserved for universal camera scanning).
 */
export function QrCodeBox({ value, alt, size = 220, className = '' }: QrCodeBoxProps) {
  const [colors, setColors] = useState<{ dark: string; light: string }>(() => readThemeQrColors());
  const [dataUrl, setDataUrl] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setColors(readThemeQrColors());
    const observer = new MutationObserver(() => {
      const next = readThemeQrColors();
      setColors((prev) =>
        prev.dark === next.dark && prev.light === next.light ? prev : next,
      );
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'style'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!value.trim()) {
      setDataUrl('');
      setFailed(true);
      return;
    }

    setFailed(false);
    QRCode.toString(value.trim(), {
      type: 'svg',
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: colors.dark,
        light: colors.light,
      },
    })
      .then((svgMarkup) => {
        if (cancelled) return;
        setDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [value, size, colors.dark, colors.light]);

  return (
    <div
      style={{ backgroundColor: colors.light }}
      className={`overflow-hidden ${className}`}
    >
      {failed ? (
        <span className="flex h-full w-full items-center justify-center p-2 text-center text-[10px] text-neutral-600">
          QR Error
        </span>
      ) : dataUrl ? (
        <img
          src={dataUrl}
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          className="block h-full w-full object-contain"
        />
      ) : (
        <span className="block h-full w-full animate-pulse opacity-40" />
      )}
    </div>
  );
}
