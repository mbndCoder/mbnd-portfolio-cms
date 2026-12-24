import type {
  CoffeePaymentLink,
  CoffeeSettings,
  CoffeeWallet,
  SiteLanguage,
} from '../types/cms.ts';

export const DEFAULT_COFFEE_SETTINGS: CoffeeSettings = {
  enabled: true,
  showHeaderButton: true,
  showFooterButton: true,
  footerLabelFa: 'یک قهوه مهمونم کن!',
  footerLabelEn: 'Buy me a coffee',
  tooltipFa: 'یک قهوه مهمونم کن!',
  tooltipEn: 'Buy me a coffee',
  titleFa: 'یک قهوه مهمونم کن!',
  titleEn: 'Buy Me a Coffee',
  descriptionFa:
    'اگر نوشته‌ها، آموزش‌ها یا پروژه‌های اینجا برات مفید بوده، می‌تونی از ادامه این مسیر حمایت کنی.',
  descriptionEn:
    'If you found my writing, guides, or projects helpful, you can support future work here.',
  paymentLinks: [
    {
      id: 'pay-coffeete',
      titleFa: 'یک قهوه مهمونم کن!',
      titleEn: 'Buy Me a Coffee (Iran)',
      badgeFa: 'پرداخت ریالی · کافیته',
      badgeEn: 'Rial payment · Coffeete',
      url: 'https://www.coffeete.ir/mbnd?type=Donate',
      enabled: true,
      showQr: true,
    },
  ],
  wallets: [
    {
      id: 'wal-ton',
      label: 'TON / USDT (TON)',
      network: 'TON Network',
      address: 'UQCBl4hkhSkXMM02L3CKdSSy6tKhyy4BylOatjaEpBF3IEpZ',
      noteFa: 'فقط روی شبکه TON ارسال کنید.',
      noteEn: 'Send on TON network only.',
      enabled: true,
      showQr: true,
    },
    {
      id: 'wal-evm',
      label: 'USDC / USDT / ETH',
      network: 'Base, Polygon, Arbitrum, BSC, ETH',
      address: '0x5Ee88317B817Fc3715FA3E0296844ccbc908E6F5',
      noteFa: 'آدرس مشترک برای شبکه‌های Base، Polygon، Arbitrum، BSC و Ethereum.',
      noteEn: 'Shared address for Base, Polygon, Arbitrum, BSC, and Ethereum.',
      enabled: true,
      showQr: true,
    },
    {
      id: 'wal-btc',
      label: 'Bitcoin (BTC)',
      network: 'Bitcoin (SegWit)',
      address: 'bc1qmga6xd5vmac45zkja2jy9y2v80md6ytetfgq0z',
      noteFa: 'فقط روی شبکه اصلی بیت‌کوین (BTC SegWit) ارسال کنید.',
      noteEn: 'Send via Bitcoin mainnet (SegWit) only.',
      enabled: true,
      showQr: true,
    },
    {
      id: 'wal-sol',
      label: 'SOL / USDC / USDT (Solana)',
      network: 'Solana',
      address: '6tkLvmP5tn2JAE8gWXPwypyepKhE6ytAmFzqWC5zCCUC',
      noteFa: 'فقط روی شبکه سولانا (Solana) ارسال کنید.',
      noteEn: 'Send on Solana network only.',
      enabled: false,
      showQr: true,
    },
    {
      id: 'wal-tron',
      label: 'TRON',
      network: 'TRON (TRC20)',
      address: 'TLbo2rdWES9QQDb2r3c42vF53dkXcdz5BG',
      noteFa: 'فقط روی شبکه ترون (TRON / TRC20) ارسال کنید.',
      noteEn: 'Send on TRON (TRC20) network only.',
      enabled: false,
      showQr: true,
    },
  ],
};

export const DEFAULT_COFFEE_SETTINGS_JSON = JSON.stringify(DEFAULT_COFFEE_SETTINGS);

function asString(val: unknown, fallback = '', maxLen = 1000): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

/**
 * Only allows http:// and https:// URLs for external payment links.
 * Normalizes bare domains (without protocol) safely only if they look like domains.
 */
export function sanitizeExternalPaymentUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, 1500);
  }
  if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`.slice(0, 1500);
  }
  return '';
}

function makeFallbackId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}`;
}

export function normalizeCoffeePaymentLink(
  raw: unknown,
  index: number,
): CoffeePaymentLink | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const url = sanitizeExternalPaymentUrl(obj.url);
  const titleFa = asString(obj.titleFa, '', 160).trim();
  const titleEn = asString(obj.titleEn, '', 160).trim();
  return {
    id: asString(obj.id, makeFallbackId('pay', index), 80).trim() || makeFallbackId('pay', index),
    titleFa,
    titleEn,
    badgeFa: asString(obj.badgeFa, '', 80).trim(),
    badgeEn: asString(obj.badgeEn, '', 80).trim(),
    url,
    enabled: obj.enabled !== false,
    showQr: obj.showQr !== false,
  };
}

export function normalizeCoffeeWallet(raw: unknown, index: number): CoffeeWallet | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  return {
    id: asString(obj.id, makeFallbackId('wal', index), 80).trim() || makeFallbackId('wal', index),
    label: asString(obj.label, '', 120).trim(),
    network: asString(obj.network, '', 160).trim(),
    address: asString(obj.address, '', 300).trim(),
    noteFa: asString(obj.noteFa, '', 400).trim(),
    noteEn: asString(obj.noteEn, '', 400).trim(),
    enabled: obj.enabled !== false,
    showQr: obj.showQr !== false,
  };
}

function cloneDefaultCoffeeSettings(): CoffeeSettings {
  return {
    ...DEFAULT_COFFEE_SETTINGS,
    paymentLinks: DEFAULT_COFFEE_SETTINGS.paymentLinks.map((item) => ({ ...item })),
    wallets: DEFAULT_COFFEE_SETTINGS.wallets.map((item) => ({ ...item })),
  };
}

/**
 * Safely merges raw coffee settings JSON (or an already-parsed object)
 * over DEFAULT_COFFEE_SETTINGS so legacy production data without coffeeJson
 * never throws or loses existing settings.
 */
export function parseCoffeeSettings(raw?: string | Partial<CoffeeSettings> | null): CoffeeSettings {
  if (!raw) {
    return cloneDefaultCoffeeSettings();
  }

  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return cloneDefaultCoffeeSettings();
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return cloneDefaultCoffeeSettings();
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return cloneDefaultCoffeeSettings();
  }

  const obj = parsed as Record<string, unknown>;

  const paymentLinks = Array.isArray(obj.paymentLinks)
    ? obj.paymentLinks
        .slice(0, 50)
        .map((item, idx) => normalizeCoffeePaymentLink(item, idx))
        .filter((item): item is CoffeePaymentLink => item !== null)
    : DEFAULT_COFFEE_SETTINGS.paymentLinks.map((item) => ({ ...item }));

  const wallets = Array.isArray(obj.wallets)
    ? obj.wallets
        .slice(0, 50)
        .map((item, idx) => normalizeCoffeeWallet(item, idx))
        .filter((item): item is CoffeeWallet => item !== null)
    : DEFAULT_COFFEE_SETTINGS.wallets.map((item) => ({ ...item }));

  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_COFFEE_SETTINGS.enabled,
    showHeaderButton:
      typeof obj.showHeaderButton === 'boolean'
        ? obj.showHeaderButton
        : DEFAULT_COFFEE_SETTINGS.showHeaderButton,
    showFooterButton:
      typeof obj.showFooterButton === 'boolean'
        ? obj.showFooterButton
        : DEFAULT_COFFEE_SETTINGS.showFooterButton,
    footerLabelFa:
      typeof obj.footerLabelFa === 'string' && obj.footerLabelFa.trim()
        ? obj.footerLabelFa.trim().slice(0, 80)
        : DEFAULT_COFFEE_SETTINGS.footerLabelFa,
    footerLabelEn:
      typeof obj.footerLabelEn === 'string'
        ? obj.footerLabelEn.trim().slice(0, 80)
        : DEFAULT_COFFEE_SETTINGS.footerLabelEn,
    tooltipFa:
      typeof obj.tooltipFa === 'string' && obj.tooltipFa.trim()
        ? obj.tooltipFa.trim().slice(0, 120)
        : DEFAULT_COFFEE_SETTINGS.tooltipFa,
    tooltipEn:
      typeof obj.tooltipEn === 'string'
        ? obj.tooltipEn.trim().slice(0, 120)
        : DEFAULT_COFFEE_SETTINGS.tooltipEn,
    titleFa:
      typeof obj.titleFa === 'string' && obj.titleFa.trim()
        ? obj.titleFa.trim().slice(0, 180)
        : DEFAULT_COFFEE_SETTINGS.titleFa,
    titleEn:
      typeof obj.titleEn === 'string'
        ? obj.titleEn.trim().slice(0, 180)
        : DEFAULT_COFFEE_SETTINGS.titleEn,
    descriptionFa:
      typeof obj.descriptionFa === 'string'
        ? obj.descriptionFa.trim().slice(0, 800)
        : DEFAULT_COFFEE_SETTINGS.descriptionFa,
    descriptionEn:
      typeof obj.descriptionEn === 'string'
        ? obj.descriptionEn.trim().slice(0, 800)
        : DEFAULT_COFFEE_SETTINGS.descriptionEn,
    paymentLinks,
    wallets,
  };
}

/**
 * Safely fills missing or empty `paymentLinks` and `wallets` independently
 * with DEFAULT_COFFEE_SETTINGS while preserving any existing custom entries.
 * Used by the one-time v3 DB migration so production databases that already
 * saved a payment link (e.g. Coffeete) while wallets were still empty still
 * receive the default crypto wallets automatically.
 */
export function mergeMissingCoffeeDefaults(raw?: string | null): {
  settings: CoffeeSettings;
  changed: boolean;
} {
  if (!raw || !raw.trim()) {
    return { settings: cloneDefaultCoffeeSettings(), changed: true };
  }

  let rawObj: Record<string, unknown> | null = null;
  try {
    const parsed = JSON.parse(raw.trim());
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      rawObj = parsed as Record<string, unknown>;
    }
  } catch {
    return { settings: cloneDefaultCoffeeSettings(), changed: true };
  }

  if (!rawObj) {
    return { settings: cloneDefaultCoffeeSettings(), changed: true };
  }

  const parsedSettings = parseCoffeeSettings(rawObj);
  const rawOmittedLinks = !Array.isArray(rawObj.paymentLinks);
  const rawOmittedWallets = !Array.isArray(rawObj.wallets);
  const needsLinks = parsedSettings.paymentLinks.length === 0;
  const needsWallets = parsedSettings.wallets.length === 0;

  const merged: CoffeeSettings = {
    ...parsedSettings,
    paymentLinks: needsLinks
      ? DEFAULT_COFFEE_SETTINGS.paymentLinks.map((item) => ({ ...item }))
      : parsedSettings.paymentLinks,
    wallets: needsWallets
      ? DEFAULT_COFFEE_SETTINGS.wallets.map((item) => ({ ...item }))
      : parsedSettings.wallets,
  };

  return {
    settings: merged,
    changed: rawOmittedLinks || rawOmittedWallets || needsLinks || needsWallets,
  };
}

export function sanitizeCoffeeSettingsForSave(coffee: CoffeeSettings): CoffeeSettings {
  return {
    enabled: Boolean(coffee.enabled),
    showHeaderButton: Boolean(coffee.showHeaderButton),
    showFooterButton: coffee.showFooterButton !== false,
    footerLabelFa:
      (coffee.footerLabelFa ?? '').trim().slice(0, 80) ||
      DEFAULT_COFFEE_SETTINGS.footerLabelFa ||
      DEFAULT_COFFEE_SETTINGS.tooltipFa,
    footerLabelEn: (coffee.footerLabelEn ?? '').trim().slice(0, 80),
    tooltipFa: coffee.tooltipFa.trim().slice(0, 120) || DEFAULT_COFFEE_SETTINGS.tooltipFa,
    tooltipEn: coffee.tooltipEn.trim().slice(0, 120),
    titleFa: coffee.titleFa.trim().slice(0, 180) || DEFAULT_COFFEE_SETTINGS.titleFa,
    titleEn: coffee.titleEn.trim().slice(0, 180),
    descriptionFa: coffee.descriptionFa.trim().slice(0, 800),
    descriptionEn: coffee.descriptionEn.trim().slice(0, 800),
    paymentLinks: coffee.paymentLinks
      .slice(0, 50)
      .map((item, idx) => normalizeCoffeePaymentLink(item, idx))
      .filter(
        (item): item is CoffeePaymentLink =>
          item !== null && Boolean(item.url) && Boolean(item.titleFa || item.titleEn),
      ),
    wallets: coffee.wallets
      .slice(0, 50)
      .map((item, idx) => normalizeCoffeeWallet(item, idx))
      .filter((item): item is CoffeeWallet => item !== null && Boolean(item.address) && Boolean(item.label)),
  };
}

export function pickCoffeeText(
  lang: SiteLanguage,
  fa?: string,
  en?: string,
  defaultFa = '',
  defaultEn = '',
): string {
  const cleanFa = (fa || '').trim() || defaultFa;
  const cleanEn = (en || '').trim();
  if (lang === 'en') {
    return cleanEn || cleanFa || defaultEn;
  }
  return cleanFa || cleanEn || defaultFa;
}

export function getCoffeeTooltip(coffee: CoffeeSettings, lang: SiteLanguage): string {
  if (lang === 'en') {
    return coffee.tooltipEn.trim() || coffee.tooltipFa.trim() || DEFAULT_COFFEE_SETTINGS.tooltipEn;
  }
  return coffee.tooltipFa.trim() || DEFAULT_COFFEE_SETTINGS.tooltipFa;
}

export function getCoffeeFooterLabel(coffee: CoffeeSettings, lang: SiteLanguage): string {
  const fa = (coffee.footerLabelFa ?? '').trim() || coffee.tooltipFa.trim() || DEFAULT_COFFEE_SETTINGS.tooltipFa;
  const en = (coffee.footerLabelEn ?? '').trim() || coffee.tooltipEn.trim();
  if (lang === 'en') {
    return en || fa || DEFAULT_COFFEE_SETTINGS.tooltipEn;
  }
  return fa;
}

export function getVisiblePaymentLinks(coffee: CoffeeSettings): CoffeePaymentLink[] {
  return coffee.paymentLinks.filter(
    (link) =>
      link.enabled &&
      Boolean(sanitizeExternalPaymentUrl(link.url)) &&
      Boolean(link.titleFa.trim() || link.titleEn.trim()),
  );
}

export function getVisibleWallets(coffee: CoffeeSettings): CoffeeWallet[] {
  return coffee.wallets.filter(
    (wallet) => wallet.enabled && Boolean(wallet.address.trim()) && Boolean(wallet.label.trim()),
  );
}

export function formatShortUrlHost(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return u.hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

export function isIranianPaymentLink(url: string): boolean {
  const host = formatShortUrlHost(url).toLowerCase();
  return (
    host.endsWith('.ir') ||
    host.includes('coffeete') ||
    host.includes('reymit') ||
    host.includes('zarinpal') ||
    host.includes('idpay') ||
    host.includes('hamibash') ||
    host.includes('daramet')
  );
}

export function getCoinBadgeLabel(label: string, network: string): string {
  const combined = `${label} ${network}`.toLowerCase();
  if (combined.includes('bitcoin') || /\bbtc\b/.test(combined)) return 'BTC';
  if (combined.includes('solana') || /\bsol\b/.test(combined)) return 'SOL';
  if (combined.includes('tron') || /\btrc20\b|\btrx\b/.test(combined)) return 'TRX';
  if (combined.includes('ton')) return 'TON';
  if (
    combined.includes('eth') ||
    combined.includes('polygon') ||
    combined.includes('base') ||
    combined.includes('arbitrum') ||
    combined.includes('bsc') ||
    combined.includes('usdc')
  ) {
    return 'EVM';
  }
  const token = label.trim().split(/[\s/(-]/)[0] || 'PAY';
  return token.slice(0, 4).toUpperCase();
}
