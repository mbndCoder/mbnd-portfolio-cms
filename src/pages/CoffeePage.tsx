import { Check, Copy, ExternalLink, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CoffeeCupIcon } from '../components/CoffeeIcon.tsx';
import {
  getVisiblePaymentLinks,
  getVisibleWallets,
  parseCoffeeSettings,
  pickCoffeeText,
  sanitizeExternalPaymentUrl,
} from '../lib/coffee.ts';
import type { CoffeeWallet, SiteLanguage, SiteSettings } from '../types/cms.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

interface CoffeePageProps {
  settings: SiteSettings;
  siteLang: SiteLanguage;
}

export function CoffeePage({ settings, siteLang }: CoffeePageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryLang = searchParams.get('lang');
  const pageLang: SiteLanguage = queryLang === 'en' ? 'en' : queryLang === 'fa' ? 'fa' : siteLang;

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeQrWallet, setActiveQrWallet] = useState<CoffeeWallet | null>(null);
  const [qrSvgDataUrl, setQrSvgDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<boolean>(false);

  const coffee = useMemo(() => parseCoffeeSettings(settings.coffeeJson), [settings.coffeeJson]);
  const paymentLinks = useMemo(() => getVisiblePaymentLinks(coffee), [coffee]);
  const wallets = useMemo(() => getVisibleWallets(coffee), [coffee]);

  const isEn = pageLang === 'en';
  const title = pickCoffeeText(pageLang, coffee.titleFa, coffee.titleEn);
  const description = pickCoffeeText(pageLang, coffee.descriptionFa, coffee.descriptionEn);

  // Generate crisp client-side SVG DataURL QR code when a wallet modal opens
  useEffect(() => {
    if (!activeQrWallet) {
      setQrSvgDataUrl('');
      setQrError(false);
      return;
    }

    let cancelled = false;
    setQrError(false);
    QRCode.toString(activeQrWallet.address, {
      type: 'svg',
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#111111',
        light: '#FFFFFF',
      },
    })
      .then((svgMarkup) => {
        if (cancelled) return;
        setQrSvgDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`);
      })
      .catch(() => {
        if (!cancelled) {
          setQrError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeQrWallet]);

  // Close QR modal on Escape
  useEffect(() => {
    if (!activeQrWallet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveQrWallet(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQrWallet]);

  // Keep page title clean and localized when ?lang=en is used
  useEffect(() => {
    if (!coffee.enabled) return;
    const brand = (settings.brandName || settings.vcardFullName || 'Portfolio').trim();
    document.title = `${title} | ${brand}`;
  }, [coffee.enabled, title, settings.brandName, settings.vcardFullName]);

  const handleSelectLang = (next: SiteLanguage) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('lang', next);
    setSearchParams(nextParams, { replace: true });
  };

  const handleCopyAddress = async (wallet: CoffeeWallet) => {
    try {
      await navigator.clipboard.writeText(wallet.address);
      setCopiedId(wallet.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === wallet.id ? null : prev));
      }, 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = wallet.address;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedId(wallet.id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === wallet.id ? null : prev));
        }, 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  if (!coffee.enabled) {
    return <NotFoundPage lang={pageLang} />;
  }

  return (
    <main
      id="main"
      lang={pageLang}
      dir={isEn ? 'ltr' : 'rtl'}
      className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6 sm:py-16"
    >
      {/* Top compact FA / EN switcher */}
      <div className="mb-8 flex justify-end">
        <div
          dir="ltr"
          role="group"
          aria-label={isEn ? 'Page language' : 'زبان صفحه'}
          className="inline-flex rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] p-0.5"
        >
          <button
            type="button"
            onClick={() => handleSelectLang('fa')}
            aria-pressed={!isEn}
            data-testid="coffee-lang-fa"
            className={`cursor-pointer rounded-[10px] px-3 py-1 text-xs font-semibold ${
              !isEn
                ? 'bg-[var(--flame-tint)] text-[var(--flame)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            FA
          </button>
          <button
            type="button"
            onClick={() => handleSelectLang('en')}
            aria-pressed={isEn}
            data-testid="coffee-lang-en"
            className={`cursor-pointer rounded-[10px] px-3 py-1 text-xs font-semibold ${
              isEn
                ? 'bg-[var(--flame-tint)] text-[var(--flame)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Header block */}
      <header className="mb-10">
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] text-[var(--flame)]">
          <CoffeeCupIcon className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 text-sm leading-7 text-[var(--ink-muted)] sm:text-[15px]">
            {description}
          </p>
        )}
      </header>

      <div className="space-y-8">
        {/* Direct Payment Links */}
        {paymentLinks.length > 0 && (
          <section aria-labelledby="coffee-links-heading" className="space-y-3">
            <h2
              id="coffee-links-heading"
              className="text-xs font-semibold tracking-wide text-[var(--ink-faint)]"
            >
              {isEn ? 'Direct Payment Links' : 'درگاه‌ها و لینک‌های پرداخت مستقیم'}
            </h2>

            <div className="space-y-3">
              {paymentLinks.map((link) => {
                const safeHref = sanitizeExternalPaymentUrl(link.url);
                if (!safeHref) return null;
                const linkTitle = pickCoffeeText(pageLang, link.titleFa, link.titleEn);
                const badge = pickCoffeeText(pageLang, link.badgeFa, link.badgeEn);

                return (
                  <a
                    key={link.id}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ember-glass-interactive flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
                  >
                    <div className="min-w-0">
                      <span className="block text-sm font-bold text-[var(--ink)] sm:text-[15px]">
                        {linkTitle}
                      </span>
                      {badge && (
                        <span className="mt-1 inline-block text-xs text-[var(--ink-muted)]">
                          {badge}
                        </span>
                      )}
                    </div>
                    <ExternalLink
                      className="h-4 w-4 shrink-0 text-[var(--ink-faint)]"
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Crypto Wallets */}
        {wallets.length > 0 && (
          <section aria-labelledby="coffee-wallets-heading" className="space-y-3">
            <h2
              id="coffee-wallets-heading"
              className="text-xs font-semibold tracking-wide text-[var(--ink-faint)]"
            >
              {isEn ? 'Crypto Wallets' : 'کیف پول‌های ارز دیجیتال'}
            </h2>

            <div className="space-y-3">
              {wallets.map((wallet) => {
                const isCopied = copiedId === wallet.id;
                const note = pickCoffeeText(pageLang, wallet.noteFa, wallet.noteEn);

                return (
                  <article key={wallet.id} className="ember-glass rounded-2xl p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="text-sm font-bold text-[var(--ink)] sm:text-[15px]" dir="ltr">
                        {wallet.label}
                      </h3>
                      {wallet.network && (
                        <span className="font-mono text-[11px] text-[var(--ink-faint)]" dir="ltr">
                          {wallet.network}
                        </span>
                      )}
                    </div>

                    <div
                      dir="ltr"
                      className="mt-3 select-all break-all rounded-xl border border-[var(--hair)] bg-[var(--ground-deep)] px-3.5 py-2.5 font-mono text-xs leading-6 text-[var(--ink-soft)]"
                    >
                      {wallet.address}
                    </div>

                    {note && (
                      <p className="mt-2.5 text-xs leading-6 text-[var(--ink-muted)]">{note}</p>
                    )}

                    <div className="mt-3.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyAddress(wallet)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[var(--flame)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isCopied
                            ? isEn
                              ? 'Copied'
                              : 'کپی شد'
                            : isEn
                              ? 'Copy'
                              : 'کپی'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveQrWallet(wallet)}
                        aria-label={
                          isEn
                            ? `Show QR code for ${wallet.label}`
                            : `نمایش کد QR برای ${wallet.label}`
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>[QR]</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Minimal Client-Side QR Code Modal */}
      {activeQrWallet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coffee-qr-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setActiveQrWallet(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-[var(--hair-strong)] bg-[var(--ground)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 id="coffee-qr-title" className="truncate text-sm font-bold text-[var(--ink)]" dir="ltr">
                  {activeQrWallet.label}
                </h3>
                {activeQrWallet.network && (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--ink-faint)]" dir="ltr">
                    {activeQrWallet.network}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveQrWallet(null)}
                aria-label={isEn ? 'Close QR modal' : 'بستن پنجره QR'}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hair)] text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto flex aspect-square w-full max-w-[232px] items-center justify-center rounded-2xl bg-white p-3">
              {qrError ? (
                <p className="text-center text-xs text-neutral-600">
                  {isEn ? 'Could not generate QR code.' : 'ساخت کد QR ناموفق بود.'}
                </p>
              ) : qrSvgDataUrl ? (
                <img
                  src={qrSvgDataUrl}
                  alt={
                    isEn
                      ? `QR code for ${activeQrWallet.label}`
                      : `کد QR آدرس ${activeQrWallet.label}`
                  }
                  className="h-full w-full object-contain"
                />
              ) : (
                <p className="text-xs text-neutral-500">{isEn ? 'Generating...' : 'در حال ساخت...'}</p>
              )}
            </div>

            <p
              dir="ltr"
              className="mt-4 select-all break-all rounded-xl border border-[var(--hair)] bg-[var(--ground-deep)] px-3 py-2 text-center font-mono text-[11px] leading-5 text-[var(--ink-soft)]"
            >
              {activeQrWallet.address}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
