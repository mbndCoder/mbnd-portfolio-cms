import { Check, Copy, ExternalLink, Maximize2, QrCode, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CoffeeCupIcon } from '../components/CoffeeIcon.tsx';
import { QrCodeBox } from '../components/QrCodeBox.tsx';
import {
  formatShortUrlHost,
  getCoinBadgeLabel,
  getVisiblePaymentLinks,
  getVisibleWallets,
  isIranianPaymentLink,
  parseCoffeeSettings,
  sanitizeExternalPaymentUrl,
} from '../lib/coffee.ts';
import type { SiteLanguage, SiteSettings } from '../types/cms.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

interface CoffeePageProps {
  settings: SiteSettings;
  siteLang: SiteLanguage;
}

interface ActiveQrItem {
  id: string;
  kind: 'link' | 'wallet';
  title: string;
  subtitle?: string;
  value: string;
  href?: string;
  isPersianBtn?: boolean;
  openLabel?: string;
}

/**
 * Dedicated bilingual Support / Coffee page.
 * Always English-first (LTR) with subtle Persian translations directly underneath,
 * and an authentic warm Persian pill button for Iranian donation links (e.g. Coffeete).
 */
export function CoffeePage({ settings, siteLang }: CoffeePageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeQr, setActiveQr] = useState<ActiveQrItem | null>(null);

  const coffee = useMemo(() => parseCoffeeSettings(settings.coffeeJson), [settings.coffeeJson]);
  const paymentLinks = useMemo(() => getVisiblePaymentLinks(coffee), [coffee]);
  const wallets = useMemo(() => getVisibleWallets(coffee), [coffee]);

  const titleEn = coffee.titleEn.trim() || coffee.titleFa.trim() || 'Buy Me a Coffee';
  const titleFa =
    coffee.titleFa.trim() && coffee.titleFa.trim() !== titleEn ? coffee.titleFa.trim() : '';

  const descEn = coffee.descriptionEn.trim() || coffee.descriptionFa.trim();
  const descFa =
    coffee.descriptionFa.trim() && coffee.descriptionFa.trim() !== descEn
      ? coffee.descriptionFa.trim()
      : '';

  // Close QR modal on Escape
  useEffect(() => {
    if (!activeQr) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveQr(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQr]);

  // Keep page title clean and English-first
  useEffect(() => {
    if (!coffee.enabled) return;
    const brand = (settings.brandName || settings.vcardFullName || 'Portfolio').trim();
    document.title = `${titleEn} | ${brand}`;
  }, [coffee.enabled, titleEn, settings.brandName, settings.vcardFullName]);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  if (!coffee.enabled) {
    return <NotFoundPage lang={siteLang} />;
  }

  return (
    <main
      id="main"
      lang="en"
      dir="ltr"
      className="relative mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16"
    >
      {/* Subtle ambient ember glow behind hero emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-6 mx-auto h-40 max-w-md rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--flame) 0%, transparent 72%)' }}
      />

      {/* Bilingual English-First Header Block (no language switcher) */}
      <header className="relative mb-10 border-b border-[var(--hair)] pb-9 text-center">
        <div className="mx-auto mb-5 inline-flex h-13 w-13 items-center justify-center rounded-2xl border border-[var(--flame-border)] bg-[var(--flame-tint)] text-[var(--flame)] shadow-[0_8px_24px_var(--flame-shadow)]">
          <CoffeeCupIcon className="h-6 w-6" />
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
          {titleEn}
        </h1>

        {titleFa && (
          <p
            dir="rtl"
            lang="fa"
            className="mt-2 font-[Vazirmatn] text-sm font-medium text-[var(--ink-muted)] sm:text-[15px]"
          >
            {titleFa}
          </p>
        )}

        {descEn && (
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[var(--ink-soft)] sm:text-[15px]">
            {descEn}
          </p>
        )}

        {descFa && (
          <p
            dir="rtl"
            lang="fa"
            className="mx-auto mt-1.5 max-w-lg font-[Vazirmatn] text-xs leading-6 text-[var(--ink-faint)] sm:text-[13px]"
          >
            {descFa}
          </p>
        )}
      </header>

      <div className="relative space-y-10">
        {/* ==================== DIRECT PAYMENT LINKS ==================== */}
        {paymentLinks.length > 0 && (
          <section aria-labelledby="coffee-links-heading" className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2
                id="coffee-links-heading"
                className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-soft)]"
              >
                Direct Support
              </h2>
              <span dir="rtl" lang="fa" className="font-[Vazirmatn] text-[11px] text-[var(--ink-faint)]">
                حمایت مستقیم · درگاه
              </span>
            </div>

            <div className="space-y-3.5">
              {paymentLinks.map((link) => {
                const safeHref = sanitizeExternalPaymentUrl(link.url);
                if (!safeHref) return null;
                const isIranian = isIranianPaymentLink(safeHref);
                const headingEn = link.titleEn.trim() || link.titleFa.trim();
                const badgeEn = link.badgeEn.trim() || link.badgeFa.trim();
                const badgeFa =
                  link.badgeFa.trim() && link.badgeFa.trim() !== badgeEn ? link.badgeFa.trim() : '';
                const host = formatShortUrlHost(safeHref);
                const showQr = link.showQr !== false;
                const isCopied = copiedId === `link-${link.id}`;

                const ctaLabel = isIranian
                  ? link.titleFa.trim() || link.titleEn.trim() || 'یک قهوه مهمونم کن!'
                  : link.titleEn.trim() || link.titleFa.trim() || 'Support';

                return (
                  <article
                    key={link.id}
                    data-testid={`coffee-link-card-${link.id}`}
                    className="ember-glass rounded-3xl p-5 transition-colors hover:border-[var(--hair-flame)] sm:p-6"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[var(--ink)]">{headingEn}</h3>
                          {host && (
                            <span
                              dir="ltr"
                              className="rounded-lg border border-[var(--hair)] bg-[var(--ground-deep)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-faint)]"
                            >
                              {host}
                            </span>
                          )}
                        </div>

                        {badgeEn && (
                          <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                            {badgeEn}
                          </p>
                        )}
                        {badgeFa && (
                          <p
                            dir="rtl"
                            lang="fa"
                            className="mt-0.5 text-left font-[Vazirmatn] text-[11px] text-[var(--ink-faint)]"
                          >
                            {badgeFa}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2.5">
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir={isIranian ? 'rtl' : 'ltr'}
                            lang={isIranian ? 'fa' : 'en'}
                            className={`inline-flex w-full max-w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(211,89,46,0.32)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(211,89,46,0.42)] focus-visible:outline-2 sm:w-auto ${
                              isIranian ? 'font-[Vazirmatn]' : ''
                            }`}
                            style={{
                              background: 'linear-gradient(135deg, #d3592e 0%, #e46334 100%)',
                            }}
                          >
                            <CoffeeCupIcon className="h-4 w-4 shrink-0" />
                            <span>{ctaLabel}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => void handleCopy(`link-${link.id}`, safeHref)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-[var(--flame)]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{isCopied ? 'Copied' : 'Copy link'}</span>
                          </button>

                          {showQr && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveQr({
                                  id: `link-${link.id}`,
                                  kind: 'link',
                                  title: headingEn,
                                  subtitle: badgeEn || badgeFa || host,
                                  value: safeHref,
                                  href: safeHref,
                                  isPersianBtn: isIranian,
                                  openLabel: ctaLabel,
                                })
                              }
                              aria-label={`Show QR code for ${headingEn}`}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-2 font-mono text-[11px] font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)] sm:hidden"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>QR</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {showQr && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveQr({
                              id: `link-${link.id}`,
                              kind: 'link',
                              title: headingEn,
                              subtitle: badgeEn || badgeFa || host,
                              value: safeHref,
                              href: safeHref,
                              isPersianBtn: isIranian,
                              openLabel: ctaLabel,
                            })
                          }
                          aria-label={`Show QR code for ${headingEn}`}
                          data-testid={`coffee-link-qr-${link.id}`}
                          className="group relative hidden h-[100px] w-[100px] shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] p-2 transition-all hover:border-[var(--flame)] sm:flex"
                        >
                          <QrCodeBox
                            value={safeHref}
                            size={180}
                            alt={`QR code for ${headingEn}`}
                            className="h-full w-full rounded-xl"
                          />
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-black/0 text-white opacity-0 transition-all group-hover:bg-black/40 group-hover:opacity-100">
                            <Maximize2 className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== CRYPTO WALLETS ==================== */}
        {wallets.length > 0 && (
          <section aria-labelledby="coffee-wallets-heading" className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2
                id="coffee-wallets-heading"
                className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-soft)]"
              >
                Crypto Wallets
              </h2>
              <span dir="rtl" lang="fa" className="font-[Vazirmatn] text-[11px] text-[var(--ink-faint)]">
                کیف پول‌های ارز دیجیتال
              </span>
            </div>

            <div className="space-y-3.5">
              {wallets.map((wallet) => {
                const isCopied = copiedId === `wal-${wallet.id}`;
                const showQr = wallet.showQr !== false;
                const coinBadge = getCoinBadgeLabel(wallet.label, wallet.network);
                const noteEn = wallet.noteEn.trim() || wallet.noteFa.trim();
                const noteFa =
                  wallet.noteFa.trim() && wallet.noteFa.trim() !== noteEn
                    ? wallet.noteFa.trim()
                    : '';

                return (
                  <article
                    key={wallet.id}
                    data-testid={`coffee-wallet-card-${wallet.id}`}
                    className="ember-glass rounded-3xl p-5 transition-colors hover:border-[var(--hair-flame)] sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-8 min-w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--flame-border)] bg-[var(--flame-tint)] px-2 font-mono text-[10px] font-extrabold tracking-wider text-[var(--flame)]">
                            {coinBadge}
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-[var(--ink)] sm:text-[15px]">
                              {wallet.label}
                            </h3>
                            {wallet.network && (
                              <p className="truncate font-mono text-[11px] text-[var(--ink-faint)]">
                                {wallet.network}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          dir="ltr"
                          className="mt-3 select-all break-all rounded-xl border border-[var(--hair)] bg-[var(--ground-deep)] px-3 py-2.5 font-mono text-[11px] leading-5 text-[var(--ink-soft)] sm:text-xs"
                        >
                          {wallet.address}
                        </div>

                        {(noteEn || noteFa) && (
                          <div className="mt-2.5 space-y-0.5">
                            {noteEn && (
                              <p className="text-xs leading-5 text-[var(--ink-muted)]">{noteEn}</p>
                            )}
                            {noteFa && (
                              <p
                                dir="rtl"
                                lang="fa"
                                className="text-left font-[Vazirmatn] text-[11px] leading-5 text-[var(--ink-faint)]"
                              >
                                {noteFa}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopy(`wal-${wallet.id}`, wallet.address)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-[var(--flame)]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{isCopied ? 'Copied' : 'Copy address'}</span>
                          </button>

                          {showQr && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveQr({
                                  id: `wal-${wallet.id}`,
                                  kind: 'wallet',
                                  title: wallet.label,
                                  subtitle: wallet.network,
                                  value: wallet.address,
                                })
                              }
                              aria-label={`Show QR code for ${wallet.label}`}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              <span>QR</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {showQr && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveQr({
                              id: `wal-${wallet.id}`,
                              kind: 'wallet',
                              title: wallet.label,
                              subtitle: wallet.network,
                              value: wallet.address,
                            })
                          }
                          aria-label={`Enlarge QR code for ${wallet.label}`}
                          data-testid={`coffee-wallet-qr-${wallet.id}`}
                          className="group relative hidden h-[100px] w-[100px] shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] p-2 transition-all hover:border-[var(--flame)] sm:flex"
                        >
                          <QrCodeBox
                            value={wallet.address}
                            size={180}
                            alt={`QR code for ${wallet.label}`}
                            className="h-full w-full rounded-xl"
                          />
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-black/0 text-white opacity-0 transition-all group-hover:bg-black/40 group-hover:opacity-100">
                            <Maximize2 className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty state when all payment links and wallets are hidden */}
        {paymentLinks.length === 0 && wallets.length === 0 && (
          <section className="ember-glass rounded-3xl px-6 py-10 text-center">
            <p className="text-sm font-medium text-[var(--ink-soft)]">
              No support options are currently enabled.
            </p>
            <p
              dir="rtl"
              lang="fa"
              className="mt-1.5 font-[Vazirmatn] text-xs text-[var(--ink-faint)]"
            >
              در حال حاضر روش حمایتی فعالی ثبت نشده است.
            </p>
          </section>
        )}

        {/* Quiet reassurance note */}
        {wallets.length > 0 && (
          <footer className="border-t border-[var(--hair)] pt-6 text-center">
            <p className="text-[11px] text-[var(--ink-faint)]">
              Please double-check the selected network before sending. Thank you for your support.
            </p>
            <p
              dir="rtl"
              lang="fa"
              className="mt-1 font-[Vazirmatn] text-[11px] text-[var(--ink-faint)] opacity-80"
            >
              لطفاً پیش از ارسال، شبکه انتخابی را بررسی کنید. ممنون از حمایت شما.
            </p>
          </footer>
        )}
      </div>

      {/* Unified Theme-Consistent QR Code Modal */}
      {activeQr && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coffee-qr-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setActiveQr(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[var(--hair-strong)] bg-[var(--ground)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3
                  id="coffee-qr-title"
                  className="truncate text-sm font-bold text-[var(--ink)]"
                >
                  {activeQr.title}
                </h3>
                {activeQr.subtitle && (
                  <p dir="auto" className="mt-0.5 truncate font-mono text-[11px] text-[var(--ink-faint)]">
                    {activeQr.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveQr(null)}
                aria-label="Close QR modal"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hair)] text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto flex aspect-square w-full max-w-[244px] items-center justify-center rounded-2xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] p-2.5">
              <QrCodeBox
                value={activeQr.value}
                size={260}
                alt={`QR code for ${activeQr.title}`}
                className="h-full w-full rounded-xl"
              />
            </div>

            <p
              dir="ltr"
              className="mt-4 select-all break-all rounded-xl border border-[var(--hair)] bg-[var(--ground-deep)] px-3 py-2 text-center font-mono text-[11px] leading-5 text-[var(--ink-soft)]"
            >
              {activeQr.value}
            </p>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopy(`modal-${activeQr.id}`, activeQr.value)}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-2.5 text-xs font-medium text-[var(--ink-soft)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)]"
              >
                {copiedId === `modal-${activeQr.id}` ? (
                  <Check className="h-3.5 w-3.5 text-[var(--flame)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedId === `modal-${activeQr.id}` ? 'Copied' : 'Copy'}</span>
              </button>

              {activeQr.href && (
                <a
                  href={activeQr.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir={activeQr.isPersianBtn ? 'rtl' : 'ltr'}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90 ${
                    activeQr.isPersianBtn ? 'font-[Vazirmatn]' : ''
                  }`}
                  style={{
                    background: 'linear-gradient(135deg, #d3592e 0%, #e46334 100%)',
                  }}
                >
                  <span>{activeQr.openLabel || 'Open'}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
