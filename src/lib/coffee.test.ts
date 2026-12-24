import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_COFFEE_SETTINGS,
  formatShortUrlHost,
  getCoffeeFooterLabel,
  getCoinBadgeLabel,
  getCoffeeTooltip,
  getVisiblePaymentLinks,
  getVisibleWallets,
  isIranianPaymentLink,
  mergeMissingCoffeeDefaults,
  parseCoffeeSettings,
  pickCoffeeText,
  sanitizeCoffeeSettingsForSave,
  sanitizeExternalPaymentUrl,
} from './coffee.ts';

test('isIranianPaymentLink and getCoinBadgeLabel classify links and wallets accurately', () => {
  assert.equal(isIranianPaymentLink('https://www.coffeete.ir/mbnd?type=Donate'), true);
  assert.equal(isIranianPaymentLink('https://example.ir/pay'), true);
  assert.equal(isIranianPaymentLink('https://ko-fi.com/user'), false);

  assert.equal(getCoinBadgeLabel('TON / USDT (TON)', 'TON Network'), 'TON');
  assert.equal(getCoinBadgeLabel('USDC / USDT / ETH', 'Base, Polygon, Arbitrum, BSC, ETH'), 'EVM');
  assert.equal(getCoinBadgeLabel('Bitcoin (BTC)', 'Bitcoin (SegWit)'), 'BTC');
  assert.equal(getCoinBadgeLabel('SOL / USDC / USDT (Solana)', 'Solana'), 'SOL');
  assert.equal(getCoinBadgeLabel('TRON', 'TRON (TRC20)'), 'TRX');
});

test('default coffee settings contain exact Coffeete link and 5 exact crypto wallets (3 active, 2 off)', () => {
  assert.equal(DEFAULT_COFFEE_SETTINGS.paymentLinks.length, 1);
  assert.equal(
    DEFAULT_COFFEE_SETTINGS.paymentLinks[0].url,
    'https://www.coffeete.ir/mbnd?type=Donate',
  );
  assert.equal(DEFAULT_COFFEE_SETTINGS.paymentLinks[0].enabled, true);
  assert.equal(DEFAULT_COFFEE_SETTINGS.paymentLinks[0].showQr, true);

  assert.equal(DEFAULT_COFFEE_SETTINGS.wallets.length, 5);
  assert.deepEqual(
    DEFAULT_COFFEE_SETTINGS.wallets.map((w) => ({
      address: w.address,
      enabled: w.enabled,
      showQr: w.showQr,
    })),
    [
      {
        address: 'UQCBl4hkhSkXMM02L3CKdSSy6tKhyy4BylOatjaEpBF3IEpZ',
        enabled: true,
        showQr: true,
      },
      {
        address: '0x5Ee88317B817Fc3715FA3E0296844ccbc908E6F5',
        enabled: true,
        showQr: true,
      },
      {
        address: 'bc1qmga6xd5vmac45zkja2jy9y2v80md6ytetfgq0z',
        enabled: true,
        showQr: true,
      },
      {
        address: '6tkLvmP5tn2JAE8gWXPwypyepKhE6ytAmFzqWC5zCCUC',
        enabled: false,
        showQr: true,
      },
      {
        address: 'TLbo2rdWES9QQDb2r3c42vF53dkXcdz5BG',
        enabled: false,
        showQr: true,
      },
    ],
  );

  // Ensure no accidental whitespace or extra characters exist in any address/URL
  for (const link of DEFAULT_COFFEE_SETTINGS.paymentLinks) {
    assert.equal(link.url, link.url.trim());
  }
  for (const wallet of DEFAULT_COFFEE_SETTINGS.wallets) {
    assert.equal(wallet.address, wallet.address.trim());
    assert.equal(/\s/.test(wallet.address), false);
  }
});

test('parseCoffeeSettings falls back gracefully on missing, empty, or malformed input', () => {
  const fromUndefined = parseCoffeeSettings(undefined);
  assert.deepEqual(fromUndefined, DEFAULT_COFFEE_SETTINGS);

  const fromEmpty = parseCoffeeSettings('   ');
  assert.deepEqual(fromEmpty, DEFAULT_COFFEE_SETTINGS);

  const fromBroken = parseCoffeeSettings('{not valid json');
  assert.deepEqual(fromBroken, DEFAULT_COFFEE_SETTINGS);

  const fromPartial = parseCoffeeSettings(JSON.stringify({ enabled: false, tooltipEn: 'Support' }));
  assert.equal(fromPartial.enabled, false);
  assert.equal(fromPartial.showHeaderButton, true);
  assert.equal(fromPartial.tooltipFa, DEFAULT_COFFEE_SETTINGS.tooltipFa);
  assert.equal(fromPartial.tooltipEn, 'Support');
  assert.equal(fromPartial.paymentLinks.length, 1);
  assert.equal(fromPartial.wallets.length, 5);
});

test('sanitizeExternalPaymentUrl blocks unsafe schemes and accepts safe URLs', () => {
  assert.equal(sanitizeExternalPaymentUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalPaymentUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalPaymentUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeExternalPaymentUrl('https://coffeete.ir/user'), 'https://coffeete.ir/user');
  assert.equal(sanitizeExternalPaymentUrl('http://example.com/pay'), 'http://example.com/pay');
  assert.equal(sanitizeExternalPaymentUrl('example.com/support'), 'https://example.com/support');
  assert.equal(formatShortUrlHost('https://www.coffeete.ir/mbnd?type=Donate'), 'coffeete.ir');
});

test('pickCoffeeText and getCoffeeTooltip fall back cleanly from empty EN to FA', () => {
  assert.equal(pickCoffeeText('en', 'حمایت ریالی', ''), 'حمایت ریالی');
  assert.equal(pickCoffeeText('en', 'حمایت ریالی', 'Local Payment'), 'Local Payment');
  assert.equal(pickCoffeeText('fa', 'حمایت ریالی', 'Local Payment'), 'حمایت ریالی');

  const coffee = parseCoffeeSettings({ tooltipFa: 'یک قهوه مهمونم کن!', tooltipEn: '' });
  assert.equal(getCoffeeTooltip(coffee, 'fa'), 'یک قهوه مهمونم کن!');
  assert.equal(getCoffeeTooltip(coffee, 'en'), 'یک قهوه مهمونم کن!');
});

test('showQr defaults to true and persists false cleanly for both links and wallets', () => {
  const saved = sanitizeCoffeeSettingsForSave({
    ...DEFAULT_COFFEE_SETTINGS,
    paymentLinks: [
      {
        id: 'p1',
        titleFa: 'لینک اول',
        titleEn: '',
        badgeFa: 'پرداخت ریالی',
        badgeEn: '',
        url: 'https://example.com/pay',
        enabled: true,
        showQr: false,
      },
      {
        id: 'p2',
        titleFa: 'لینک ناامن',
        titleEn: '',
        badgeFa: '',
        badgeEn: '',
        url: 'javascript:alert(1)',
        enabled: true,
      },
      {
        id: 'p3',
        titleFa: 'لینک غیرفعال',
        titleEn: '',
        badgeFa: '',
        badgeEn: '',
        url: 'https://example.com/hidden',
        enabled: false,
      },
    ],
    wallets: [
      {
        id: 'w1',
        label: 'USDT',
        network: 'TON',
        address: 'UQCBl4hkhSkXMM02L3CKdSSy6tKhyy4BylOatjaEpBF3IEpZ',
        noteFa: 'فقط روی شبکه TON',
        noteEn: '',
        enabled: true,
        showQr: false,
      },
      {
        id: 'w2',
        label: 'BTC',
        network: 'Bitcoin',
        address: 'bc1qmga6xd5vmac45zkja2jy9y2v80md6ytetfgq0z',
        noteFa: '',
        noteEn: '',
        enabled: true,
      },
      {
        id: 'w3',
        label: 'ETH',
        network: 'Base',
        address: '0x5Ee88317B817Fc3715FA3E0296844ccbc908E6F5',
        noteFa: '',
        noteEn: '',
        enabled: false,
      },
    ],
  });

  const visibleLinks = getVisiblePaymentLinks(saved);
  assert.equal(visibleLinks.length, 1);
  assert.equal(visibleLinks[0].id, 'p1');
  assert.equal(visibleLinks[0].showQr, false);

  const visibleWallets = getVisibleWallets(saved);
  assert.equal(visibleWallets.length, 2);
  assert.equal(visibleWallets[0].showQr, false);
  assert.equal(visibleWallets[1].showQr, true);
});

test('mergeMissingCoffeeDefaults seeds missing wallets while preserving existing custom paymentLinks', () => {
  // Exact production bug scenario: Coffeete link already saved, wallets still empty
  const existingWithLinkOnly = JSON.stringify({
    enabled: true,
    showHeaderButton: true,
    titleFa: 'عنوان سفارشی',
    titleEn: 'Custom Title',
    paymentLinks: [
      {
        id: 'custom-coffeete',
        titleFa: 'قهوه من',
        titleEn: 'My Coffee',
        badgeFa: 'کافیته',
        badgeEn: 'Coffeete',
        url: 'https://www.coffeete.ir/mbnd?type=Donate',
        enabled: true,
        showQr: true,
      },
    ],
    wallets: [],
  });

  const mergedFromLinkOnly = mergeMissingCoffeeDefaults(existingWithLinkOnly);
  assert.equal(mergedFromLinkOnly.changed, true);
  assert.equal(mergedFromLinkOnly.settings.titleFa, 'عنوان سفارشی');
  assert.equal(mergedFromLinkOnly.settings.paymentLinks.length, 1);
  assert.equal(mergedFromLinkOnly.settings.paymentLinks[0].id, 'custom-coffeete');
  assert.equal(mergedFromLinkOnly.settings.wallets.length, 5);
  assert.equal(mergedFromLinkOnly.settings.wallets.filter((w) => w.enabled).length, 3);

  // Reverse scenario: wallets already saved, paymentLinks empty
  const existingWithWalletOnly = JSON.stringify({
    paymentLinks: [],
    wallets: [
      {
        id: 'custom-wal',
        label: 'Custom BTC',
        network: 'BTC',
        address: 'bc1qmga6xd5vmac45zkja2jy9y2v80md6ytetfgq0z',
        enabled: true,
        showQr: false,
      },
    ],
  });
  const mergedFromWalletOnly = mergeMissingCoffeeDefaults(existingWithWalletOnly);
  assert.equal(mergedFromWalletOnly.changed, true);
  assert.equal(mergedFromWalletOnly.settings.paymentLinks.length, 1);
  assert.equal(
    mergedFromWalletOnly.settings.paymentLinks[0].url,
    'https://www.coffeete.ir/mbnd?type=Donate',
  );
  assert.equal(mergedFromWalletOnly.settings.wallets.length, 1);
  assert.equal(mergedFromWalletOnly.settings.wallets[0].id, 'custom-wal');

  // Fully configured scenario: never overwrite existing non-empty arrays
  const alreadyComplete = JSON.stringify({
    enabled: true,
    showHeaderButton: true,
    paymentLinks: [
      {
        id: 'p-1',
        titleFa: 'لینک',
        titleEn: 'Link',
        url: 'https://example.com/pay',
        enabled: true,
      },
    ],
    wallets: [
      {
        id: 'w-1',
        label: 'ETH',
        network: 'Base',
        address: '0x5Ee88317B817Fc3715FA3E0296844ccbc908E6F5',
        enabled: true,
      },
    ],
  });
  const untouched = mergeMissingCoffeeDefaults(alreadyComplete);
  assert.equal(untouched.changed, false);
  assert.equal(untouched.settings.paymentLinks.length, 1);
  assert.equal(untouched.settings.wallets.length, 1);

  // Missing or malformed JSON falls back to full defaults
  const fromEmpty = mergeMissingCoffeeDefaults('');
  assert.equal(fromEmpty.changed, true);
  assert.deepEqual(fromEmpty.settings, DEFAULT_COFFEE_SETTINGS);
  const fromBroken = mergeMissingCoffeeDefaults('{broken');
  assert.equal(fromBroken.changed, true);
  assert.deepEqual(fromBroken.settings, DEFAULT_COFFEE_SETTINGS);
});

test('showFooterButton defaults to true, icon-only empty labels persist cleanly, and cleared fields do not snap back', () => {
  // Legacy coffeeJson missing footer fields defaults to icon-only (empty strings)
  const legacy = parseCoffeeSettings({ enabled: true, showHeaderButton: true, tooltipFa: 'حمایت' });
  assert.equal(legacy.showFooterButton, true);
  assert.equal(getCoffeeFooterLabel(legacy, 'fa'), '');
  assert.equal(getCoffeeFooterLabel(legacy, 'en'), '');

  // Explicit false & custom labels persist cleanly through parse + sanitize
  const custom = sanitizeCoffeeSettingsForSave({
    ...DEFAULT_COFFEE_SETTINGS,
    showFooterButton: false,
    footerLabelFa: 'دونیت قهوه',
    footerLabelEn: 'Support Me',
  });
  assert.equal(custom.showFooterButton, false);
  assert.equal(getCoffeeFooterLabel(custom, 'fa'), 'دونیت قهوه');
  assert.equal(getCoffeeFooterLabel(custom, 'en'), 'Support Me');

  const reparsed = parseCoffeeSettings(JSON.stringify(custom));
  assert.equal(reparsed.showFooterButton, false);
  assert.equal(getCoffeeFooterLabel(reparsed, 'fa'), 'دونیت قهوه');

  // Clearing footer labels, titleFa, or tooltipFa must stay empty (never snap back)
  const cleared = sanitizeCoffeeSettingsForSave({
    ...custom,
    showFooterButton: true,
    footerLabelFa: '',
    footerLabelEn: '',
    titleFa: '',
    tooltipFa: '',
  });
  assert.equal(cleared.footerLabelFa, '');
  assert.equal(cleared.footerLabelEn, '');
  assert.equal(cleared.titleFa, '');
  assert.equal(cleared.tooltipFa, '');

  const reparsedCleared = parseCoffeeSettings(JSON.stringify(cleared));
  assert.equal(reparsedCleared.footerLabelFa, '');
  assert.equal(reparsedCleared.footerLabelEn, '');
  assert.equal(reparsedCleared.titleFa, '');
  assert.equal(reparsedCleared.tooltipFa, '');
  assert.equal(getCoffeeFooterLabel(reparsedCleared, 'fa'), '');
  assert.equal(getCoffeeFooterLabel(reparsedCleared, 'en'), '');
  // Accessible tooltip still provides safe screen-reader fallback
  assert.ok(getCoffeeTooltip(reparsedCleared, 'fa').length > 0);
  assert.ok(getCoffeeTooltip(reparsedCleared, 'en').length > 0);

  // Per-language independence: FA text does not force text onto EN icon-only mode
  const faOnly = parseCoffeeSettings({
    footerLabelFa: 'یه قهوه بزن!',
    footerLabelEn: '',
    tooltipEn: 'Buy me a coffee',
  });
  assert.equal(getCoffeeFooterLabel(faOnly, 'fa'), 'یه قهوه بزن!');
  assert.equal(getCoffeeFooterLabel(faOnly, 'en'), '');
});
