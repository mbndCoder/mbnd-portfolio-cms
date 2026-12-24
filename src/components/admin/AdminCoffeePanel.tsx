import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { CoffeeCupIcon } from '../CoffeeIcon.tsx';
import {
  DEFAULT_COFFEE_SETTINGS,
  parseCoffeeSettings,
  sanitizeCoffeeSettingsForSave,
  sanitizeExternalPaymentUrl,
} from '../../lib/coffee.ts';
import type {
  CoffeePaymentLink,
  CoffeeSettings,
  CoffeeWallet,
  SiteLanguage,
  SiteSettings,
} from '../../types/cms.ts';

interface AdminCoffeePanelProps {
  settings: SiteSettings;
  adminLang: SiteLanguage;
  saving: boolean;
  onSaveCoffee: (coffeeJson: string) => Promise<void>;
}

function makeItemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(target, 0, item);
  return copy;
}

export function AdminCoffeePanel({
  settings,
  adminLang,
  saving,
  onSaveCoffee,
}: AdminCoffeePanelProps) {
  const isEn = adminLang === 'en';
  const [draft, setDraft] = useState<CoffeeSettings>(() =>
    parseCoffeeSettings(settings.coffeeJson),
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(parseCoffeeSettings(settings.coffeeJson));
    setValidationError(null);
  }, [settings.coffeeJson]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    for (let i = 0; i < draft.paymentLinks.length; i += 1) {
      const link = draft.paymentLinks[i];
      const safeUrl = sanitizeExternalPaymentUrl(link.url);
      if (!link.titleFa.trim() && !link.titleEn.trim()) {
        setValidationError(
          isEn
            ? `Payment link #${i + 1} needs a title (Persian or English) before saving.`
            : `لینک پرداخت شماره ${i + 1} قبل از ذخیره نیاز به عنوان (فارسی یا انگلیسی) دارد.`,
        );
        return;
      }
      if (!safeUrl) {
        setValidationError(
          isEn
            ? `Payment link #${i + 1} needs a valid http(s) URL before saving.`
            : `لینک پرداخت شماره ${i + 1} قبل از ذخیره نیاز به آدرس اینترنتی معتبر (http/https) دارد.`,
        );
        return;
      }
    }

    for (let i = 0; i < draft.wallets.length; i += 1) {
      const wallet = draft.wallets[i];
      if (!wallet.label.trim() || !wallet.address.trim()) {
        setValidationError(
          isEn
            ? `Crypto wallet #${i + 1} needs both a label and an address before saving.`
            : `کیف‌پول شماره ${i + 1} قبل از ذخیره نیاز به نام ارز و آدرس کامل دارد.`,
        );
        return;
      }
    }

    setValidationError(null);
    const cleaned = sanitizeCoffeeSettingsForSave(draft);
    setDraft(cleaned);
    await onSaveCoffee(JSON.stringify(cleaned));
  };

  // Payment Links CRUD + Up/Down Reorder
  const addPaymentLink = () => {
    const newItem: CoffeePaymentLink = {
      id: makeItemId('pay'),
      titleFa: '',
      titleEn: '',
      badgeFa: '',
      badgeEn: '',
      url: '',
      enabled: true,
      showQr: true,
    };
    setDraft((prev) => ({ ...prev, paymentLinks: [...prev.paymentLinks, newItem] }));
  };

  const updatePaymentLink = (index: number, patch: Partial<CoffeePaymentLink>) => {
    setDraft((prev) => ({
      ...prev,
      paymentLinks: prev.paymentLinks.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const movePaymentLink = (index: number, direction: -1 | 1) => {
    setDraft((prev) => ({
      ...prev,
      paymentLinks: moveItem(prev.paymentLinks, index, direction),
    }));
  };

  const removePaymentLink = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      paymentLinks: prev.paymentLinks.filter((_, idx) => idx !== index),
    }));
  };

  // Crypto Wallets CRUD + Up/Down Reorder
  const addWallet = () => {
    const newItem: CoffeeWallet = {
      id: makeItemId('wal'),
      label: '',
      network: '',
      address: '',
      noteFa: '',
      noteEn: '',
      enabled: true,
      showQr: true,
    };
    setDraft((prev) => ({ ...prev, wallets: [...prev.wallets, newItem] }));
  };

  const updateWallet = (index: number, patch: Partial<CoffeeWallet>) => {
    setDraft((prev) => ({
      ...prev,
      wallets: prev.wallets.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const moveWallet = (index: number, direction: -1 | 1) => {
    setDraft((prev) => ({
      ...prev,
      wallets: moveItem(prev.wallets, index, direction),
    }));
  };

  const removeWallet = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      wallets: prev.wallets.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Header & Quick Preview Links */}
      <section className="rounded-3xl border border-[var(--hair)] bg-[var(--ground)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--flame-border)] bg-[var(--flame-tint)] text-[var(--flame)]">
              <CoffeeCupIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">
                {isEn ? 'Coffee / Support Settings' : 'تنظیمات حمایت / یک قهوه مهمونم کن'}
              </h2>
              <p className="mt-1 text-xs leading-6 text-[var(--ink-muted)]">
                {isEn
                  ? 'Manage the header icon, footer coffee button, /coffee page copy, direct payment links, and crypto wallet addresses with automatic client-side QR codes.'
                  : 'مدیریت آیکون هدر، دکمه قهوه در فوتر، متن‌های صفحه /coffee، لینک‌های پرداخت مستقیم و آدرس کیف‌پول‌ها با تولید خودکار کد QR.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setDraft({
                  ...DEFAULT_COFFEE_SETTINGS,
                  paymentLinks: DEFAULT_COFFEE_SETTINGS.paymentLinks.map((item) => ({ ...item })),
                  wallets: DEFAULT_COFFEE_SETTINGS.wallets.map((item) => ({ ...item })),
                });
              }}
              data-testid="coffee-reset-defaults-btn"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] hover:border-[var(--flame)] hover:text-[var(--ink)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isEn ? 'Load Defaults' : 'بارگذاری پیش‌فرض‌ها'}</span>
            </button>
            <a
              href="/coffee"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3 py-1.5 text-xs font-medium text-[var(--ink-soft)] hover:border-[var(--flame)] hover:text-[var(--ink)]"
            >
              <span>/coffee</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* General Toggles */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] bg-[var(--ground-deep)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--ink)]">
              {isEn ? 'Enable /coffee page' : 'فعال بودن صفحه /coffee'}
            </span>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="h-4 w-4 accent-[var(--flame)]"
              data-testid="coffee-enabled-toggle"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] bg-[var(--ground-deep)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--ink)]">
              {isEn ? 'Show icon in header' : 'نمایش آیکون در هدر'}
            </span>
            <input
              type="checkbox"
              checked={draft.showHeaderButton}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, showHeaderButton: e.target.checked }))
              }
              className="h-4 w-4 accent-[var(--flame)]"
              data-testid="coffee-header-toggle"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] bg-[var(--ground-deep)] px-4 py-3">
            <span className="text-xs font-medium text-[var(--ink)]">
              {isEn ? 'Show button in footer' : 'نمایش دکمه در فوتر'}
            </span>
            <input
              type="checkbox"
              checked={draft.showFooterButton !== false}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, showFooterButton: e.target.checked }))
              }
              className="h-4 w-4 accent-[var(--flame)]"
              data-testid="coffee-footer-toggle"
            />
          </label>
        </div>

        {/* Tooltip & Page Copy */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="coffee-tooltip-fa" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Header Tooltip / Aria Label (FA)' : 'متن راهنما و aria-label دکمه هدر (فارسی)'}
            </label>
            <input
              id="coffee-tooltip-fa"
              type="text"
              dir="rtl"
              value={draft.tooltipFa}
              onChange={(e) => setDraft((prev) => ({ ...prev, tooltipFa: e.target.value }))}
              placeholder="یک قهوه مهمونم کن!"
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coffee-tooltip-en" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Header Tooltip / Aria Label (EN optional)' : 'متن راهنما و aria-label دکمه هدر (انگلیسی اختیاری)'}
            </label>
            <input
              id="coffee-tooltip-en"
              type="text"
              dir="ltr"
              value={draft.tooltipEn}
              onChange={(e) => setDraft((prev) => ({ ...prev, tooltipEn: e.target.value }))}
              placeholder="Buy me a coffee"
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coffee-footer-label-fa" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn
                ? 'Footer Button Text (FA — empty = icon only)'
                : 'متن دکمه قهوه در فوتر (فارسی — خالی = فقط آیکون)'}
            </label>
            <div className="relative">
              <input
                id="coffee-footer-label-fa"
                type="text"
                dir="rtl"
                value={draft.footerLabelFa ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, footerLabelFa: e.target.value }))}
                placeholder={isEn ? 'Empty = icon only' : 'خالی = دکمه مربعی فقط آیکون'}
                className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] py-2 pe-3.5 ps-9 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
              />
              {(draft.footerLabelFa ?? '').length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, footerLabelFa: '' }))}
                  aria-label={isEn ? 'Clear Persian footer text' : 'پاک کردن متن فارسی فوتر'}
                  data-testid="coffee-clear-footer-fa"
                  className="absolute inset-y-0 start-1.5 my-auto inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-faint)] hover:bg-[var(--ground)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="coffee-footer-label-en" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn
                ? 'Footer Button Text (EN — empty = icon only)'
                : 'متن دکمه قهوه در فوتر (انگلیسی — خالی = فقط آیکون)'}
            </label>
            <div className="relative">
              <input
                id="coffee-footer-label-en"
                type="text"
                dir="ltr"
                value={draft.footerLabelEn ?? ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, footerLabelEn: e.target.value }))}
                placeholder={isEn ? 'Empty = icon only' : 'Empty = icon only'}
                className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] py-2 pe-9 ps-3.5 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
              />
              {(draft.footerLabelEn ?? '').length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, footerLabelEn: '' }))}
                  aria-label={isEn ? 'Clear English footer text' : 'پاک کردن متن انگلیسی فوتر'}
                  data-testid="coffee-clear-footer-en"
                  className="absolute inset-y-0 end-1.5 my-auto inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--ink-faint)] hover:bg-[var(--ground)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="coffee-title-fa" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Page Title (FA)' : 'عنوان صفحه (فارسی)'}
            </label>
            <input
              id="coffee-title-fa"
              type="text"
              dir="rtl"
              value={draft.titleFa}
              onChange={(e) => setDraft((prev) => ({ ...prev, titleFa: e.target.value }))}
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coffee-title-en" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Page Title (EN optional)' : 'عنوان صفحه (انگلیسی اختیاری)'}
            </label>
            <input
              id="coffee-title-en"
              type="text"
              dir="ltr"
              value={draft.titleEn}
              onChange={(e) => setDraft((prev) => ({ ...prev, titleEn: e.target.value }))}
              placeholder="Buy Me a Coffee"
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coffee-desc-fa" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Page Description (FA)' : 'توضیح کوتاه صفحه (فارسی)'}
            </label>
            <textarea
              id="coffee-desc-fa"
              rows={3}
              dir="rtl"
              value={draft.descriptionFa}
              onChange={(e) => setDraft((prev) => ({ ...prev, descriptionFa: e.target.value }))}
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coffee-desc-en" className="mb-1.5 block text-xs text-[var(--ink-muted)]">
              {isEn ? 'Page Description (EN optional)' : 'توضیح کوتاه صفحه (انگلیسی اختیاری)'}
            </label>
            <textarea
              id="coffee-desc-en"
              rows={3}
              dir="ltr"
              value={draft.descriptionEn}
              onChange={(e) => setDraft((prev) => ({ ...prev, descriptionEn: e.target.value }))}
              placeholder="If you found my writing or projects helpful..."
              className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground-deep)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Direct Payment Links */}
      <section className="rounded-3xl border border-[var(--hair)] bg-[var(--ground)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {isEn
                ? `Direct Payment Links (${draft.paymentLinks.length})`
                : `لینک‌های پرداخت مستقیم (${draft.paymentLinks.length})`}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-faint)]">
              {isEn
                ? 'External gateways (e.g. Iranian payment pages or Ko-fi). Empty optional English fields fall back to Persian.'
                : 'درگاه‌ها و لینک‌های پرداخت خارجی. در صورت خالی بودن فیلد انگلیسی، متن فارسی نمایش داده می‌شود.'}
            </p>
          </div>

          <button
            type="button"
            onClick={addPaymentLink}
            data-testid="coffee-add-link-btn"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--flame-border)] bg-[var(--flame-tint)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--flame)]" />
            <span>{isEn ? 'Add Payment Link' : 'افزودن لینک پرداخت'}</span>
          </button>
        </div>

        {draft.paymentLinks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--hair)] px-4 py-6 text-center text-xs text-[var(--ink-faint)]">
            {isEn
              ? 'No payment links added yet. This section stays hidden on /coffee.'
              : 'هنوز لینک پرداختی اضافه نشده است؛ این بخش در صفحه /coffee مخفی می‌ماند.'}
          </p>
        ) : (
          <div className="space-y-3">
            {draft.paymentLinks.map((link, idx) => (
              <div
                key={link.id}
                className="space-y-3 rounded-2xl border border-[var(--hair)] bg-[var(--ground-deep)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={link.enabled}
                        onChange={(e) => updatePaymentLink(idx, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[var(--flame)]"
                      />
                      <span>{link.enabled ? (isEn ? 'Active' : 'فعال') : isEn ? 'Hidden' : 'غیرفعال'}</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={link.showQr !== false}
                        onChange={(e) => updatePaymentLink(idx, { showQr: e.target.checked })}
                        data-testid={`coffee-link-qr-toggle-${link.id}`}
                        className="h-4 w-4 accent-[var(--flame)]"
                      />
                      <QrCode className="h-3.5 w-3.5 text-[var(--flame)]" />
                      <span>{isEn ? 'QR Code' : 'نمایش QR'}</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePaymentLink(idx, -1)}
                      aria-label={isEn ? 'Move link up' : 'انتقال لینک به بالا'}
                      className="cursor-pointer rounded-lg border border-[var(--hair)] p-1.5 text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.paymentLinks.length - 1}
                      onClick={() => movePaymentLink(idx, 1)}
                      aria-label={isEn ? 'Move link down' : 'انتقال لینک به پایین'}
                      className="cursor-pointer rounded-lg border border-[var(--hair)] p-1.5 text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePaymentLink(idx)}
                      aria-label={isEn ? 'Delete payment link' : 'حذف لینک پرداخت'}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--status-error-ink)] hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    dir="rtl"
                    value={link.titleFa}
                    onChange={(e) => updatePaymentLink(idx, { titleFa: e.target.value })}
                    placeholder={isEn ? 'Title (FA)' : 'عنوان (فارسی مثلاً حمایت ریالی)'}
                    aria-label="Payment link title FA"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={link.titleEn}
                    onChange={(e) => updatePaymentLink(idx, { titleEn: e.target.value })}
                    placeholder={isEn ? 'Title (EN optional)' : 'عنوان (انگلیسی اختیاری)'}
                    aria-label="Payment link title EN"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={link.badgeFa}
                    onChange={(e) => updatePaymentLink(idx, { badgeFa: e.target.value })}
                    placeholder={isEn ? 'Short badge/note (FA optional)' : 'برچسب کوتاه (اختیاری مثلاً پرداخت ریالی)'}
                    aria-label="Payment link badge FA"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={link.badgeEn}
                    onChange={(e) => updatePaymentLink(idx, { badgeEn: e.target.value })}
                    placeholder={isEn ? 'Short badge/note (EN optional)' : 'برچسب کوتاه (انگلیسی اختیاری)'}
                    aria-label="Payment link badge EN"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                </div>

                <input
                  type="url"
                  dir="ltr"
                  value={link.url}
                  onChange={(e) => updatePaymentLink(idx, { url: e.target.value })}
                  placeholder="https://..."
                  aria-label="Payment link URL"
                  className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Crypto Wallets */}
      <section className="rounded-3xl border border-[var(--hair)] bg-[var(--ground)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--ink)]">
              {isEn
                ? `Crypto Wallets (${draft.wallets.length})`
                : `کیف پول‌های ارز دیجیتال (${draft.wallets.length})`}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-faint)]">
              {isEn
                ? 'Visitors can copy addresses in one click or open a client-side generated QR code.'
                : 'مخاطبان می‌توانند آدرس را با یک کلیک کپی کنند یا کد QR آن را ببینند.'}
            </p>
          </div>

          <button
            type="button"
            onClick={addWallet}
            data-testid="coffee-add-wallet-btn"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--flame-border)] bg-[var(--flame-tint)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5 text-[var(--flame)]" />
            <span>{isEn ? 'Add Crypto Wallet' : 'افزودن کیف‌پول'}</span>
          </button>
        </div>

        {draft.wallets.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--hair)] px-4 py-6 text-center text-xs text-[var(--ink-faint)]">
            {isEn
              ? 'No crypto wallets added yet. This section stays hidden on /coffee.'
              : 'هنوز کیف‌پولی اضافه نشده است؛ این بخش در صفحه /coffee مخفی می‌ماند.'}
          </p>
        ) : (
          <div className="space-y-3">
            {draft.wallets.map((wallet, idx) => (
              <div
                key={wallet.id}
                className="space-y-3 rounded-2xl border border-[var(--hair)] bg-[var(--ground-deep)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={wallet.enabled}
                        onChange={(e) => updateWallet(idx, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[var(--flame)]"
                      />
                      <span>{wallet.enabled ? (isEn ? 'Active' : 'فعال') : isEn ? 'Hidden' : 'غیرفعال'}</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]">
                      <input
                        type="checkbox"
                        checked={wallet.showQr !== false}
                        onChange={(e) => updateWallet(idx, { showQr: e.target.checked })}
                        data-testid={`coffee-wallet-qr-toggle-${wallet.id}`}
                        className="h-4 w-4 accent-[var(--flame)]"
                      />
                      <QrCode className="h-3.5 w-3.5 text-[var(--flame)]" />
                      <span>{isEn ? 'QR Code' : 'نمایش QR'}</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWallet(idx, -1)}
                      aria-label={isEn ? 'Move wallet up' : 'انتقال کیف‌پول به بالا'}
                      className="cursor-pointer rounded-lg border border-[var(--hair)] p-1.5 text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.wallets.length - 1}
                      onClick={() => moveWallet(idx, 1)}
                      aria-label={isEn ? 'Move wallet down' : 'انتقال کیف‌پول به پایین'}
                      className="cursor-pointer rounded-lg border border-[var(--hair)] p-1.5 text-[var(--ink-muted)] hover:border-[var(--flame)] hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWallet(idx)}
                      aria-label={isEn ? 'Delete wallet' : 'حذف کیف‌پول'}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--status-error-ink)] hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={wallet.label}
                    onChange={(e) => updateWallet(idx, { label: e.target.value })}
                    placeholder={isEn ? 'Coin / Label (e.g. TON / USDT)' : 'نام ارز (مثلاً TON / USDT)'}
                    aria-label="Wallet label"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={wallet.network}
                    onChange={(e) => updateWallet(idx, { network: e.target.value })}
                    placeholder={isEn ? 'Network (e.g. Polygon / Base / BSC)' : 'شبکه (مثلاً Polygon / Base / BSC)'}
                    aria-label="Wallet network"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  dir="ltr"
                  value={wallet.address}
                  onChange={(e) => updateWallet(idx, { address: e.target.value })}
                  placeholder={isEn ? 'Wallet address' : 'آدرس کیف‌پول'}
                  aria-label="Wallet address"
                  className="w-full rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    dir="rtl"
                    value={wallet.noteFa}
                    onChange={(e) => updateWallet(idx, { noteFa: e.target.value })}
                    placeholder={isEn ? 'Short note / warning (FA optional)' : 'یادداشت یا هشدار کوتاه (اختیاری)'}
                    aria-label="Wallet note FA"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={wallet.noteEn}
                    onChange={(e) => updateWallet(idx, { noteEn: e.target.value })}
                    placeholder={isEn ? 'Short note / warning (EN optional)' : 'یادداشت یا هشدار کوتاه (انگلیسی اختیاری)'}
                    aria-label="Wallet note EN"
                    className="rounded-xl border border-[var(--hair-strong)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)] focus:border-[var(--flame)] focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {validationError && (
        <p
          role="alert"
          data-testid="coffee-validation-error"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-[var(--status-error-ink)]"
        >
          {validationError}
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          data-testid="coffee-save-btn"
          className="ember-btn-flame inline-flex cursor-pointer items-center gap-2 rounded-2xl px-6 py-2.5 text-sm disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>
            {saving
              ? isEn
                ? 'Saving...'
                : 'در حال ذخیره...'
              : isEn
                ? 'Save Coffee Settings'
                : 'ذخیره تنظیمات حمایت'}
          </span>
        </button>
      </div>
    </form>
  );
}
