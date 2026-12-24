import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_COFFEE_SETTINGS,
  getCoffeeTooltip,
  getVisiblePaymentLinks,
  getVisibleWallets,
  parseCoffeeSettings,
  pickCoffeeText,
  sanitizeCoffeeSettingsForSave,
  sanitizeExternalPaymentUrl,
} from './coffee.ts';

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
  assert.deepEqual(fromPartial.paymentLinks, []);
  assert.deepEqual(fromPartial.wallets, []);
});

test('sanitizeExternalPaymentUrl blocks unsafe schemes and accepts safe URLs', () => {
  assert.equal(sanitizeExternalPaymentUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalPaymentUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalPaymentUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeExternalPaymentUrl('https://coffeete.ir/user'), 'https://coffeete.ir/user');
  assert.equal(sanitizeExternalPaymentUrl('http://example.com/pay'), 'http://example.com/pay');
  assert.equal(sanitizeExternalPaymentUrl('example.com/support'), 'https://example.com/support');
});

test('pickCoffeeText and getCoffeeTooltip fall back cleanly from empty EN to FA', () => {
  assert.equal(pickCoffeeText('en', 'حمایت ریالی', ''), 'حمایت ریالی');
  assert.equal(pickCoffeeText('en', 'حمایت ریالی', 'Local Payment'), 'Local Payment');
  assert.equal(pickCoffeeText('fa', 'حمایت ریالی', 'Local Payment'), 'حمایت ریالی');

  const coffee = parseCoffeeSettings({ tooltipFa: 'یک قهوه مهمونم کن!', tooltipEn: '' });
  assert.equal(getCoffeeTooltip(coffee, 'fa'), 'یک قهوه مهمونم کن!');
  assert.equal(getCoffeeTooltip(coffee, 'en'), 'یک قهوه مهمونم کن!');
});

test('getVisiblePaymentLinks, getVisibleWallets, and sanitizeCoffeeSettingsForSave filter cleanly', () => {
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
        address: 'UQDemoWalletAddress123',
        noteFa: 'فقط روی شبکه TON',
        noteEn: '',
        enabled: true,
      },
      {
        id: 'w2',
        label: 'BTC',
        network: 'Bitcoin',
        address: '',
        noteFa: '',
        noteEn: '',
        enabled: true,
      },
      {
        id: 'w3',
        label: 'ETH',
        network: 'Base',
        address: '0x1234567890abcdef',
        noteFa: '',
        noteEn: '',
        enabled: false,
      },
    ],
  });

  assert.equal(saved.paymentLinks.length, 2);
  assert.equal(saved.wallets.length, 2);

  const visibleLinks = getVisiblePaymentLinks(saved);
  assert.equal(visibleLinks.length, 1);
  assert.equal(visibleLinks[0].id, 'p1');

  const visibleWallets = getVisibleWallets(saved);
  assert.equal(visibleWallets.length, 1);
  assert.equal(visibleWallets[0].id, 'w1');
});
