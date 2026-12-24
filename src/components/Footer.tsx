import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getCoffeeFooterLabel, getCoffeeTooltip, parseCoffeeSettings } from '../lib/coffee.ts';
import { getLocalizedSettingsText, getUiDict, parseNavItems } from '../lib/i18n.ts';
import type { SiteLanguage, SiteSettings } from '../types/cms.ts';
import { BrandLogo } from './BrandMark.tsx';
import { CoffeeCupIcon } from './CoffeeIcon.tsx';

interface FooterProps {
  settings: SiteSettings;
  lang: SiteLanguage;
}

export function Footer({ settings, lang }: FooterProps) {
  const t = getUiDict(lang);
  const loc = getLocalizedSettingsText(settings, lang);
  const location = useLocation();

  const navItems = useMemo(
    () => parseNavItems(settings.navItemsJson).filter((item) => item.enabled !== false),
    [settings.navItemsJson],
  );

  const coffee = useMemo(() => parseCoffeeSettings(settings.coffeeJson), [settings.coffeeJson]);
  const showCoffeeFooter = coffee.enabled && coffee.showFooterButton !== false;
  const coffeeFooterLabel = getCoffeeFooterLabel(coffee, lang);
  const coffeeTooltip = getCoffeeTooltip(coffee, lang);
  const isCoffeeActive =
    location.pathname === '/coffee' || location.pathname.startsWith('/coffee/');

  return (
    <footer className="border-t border-[var(--hair)] bg-[var(--ground-deep)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2.5">
          {settings.logoImage !== '__hidden__' && (
            <BrandLogo src={settings.logoImage} alt={settings.brandName} className="h-6 w-6" />
          )}
          <p className="text-xs text-[var(--ink-faint)] tabular-nums">{loc.footerText}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <nav aria-label={t.footerNavLabel} className="flex flex-wrap items-center gap-5 text-xs text-[var(--ink-muted)]">
            {navItems.map((item) => {
              const label =
                lang === 'en' ? item.labelEn || item.labelFa : item.labelFa || item.labelEn;
              if (item.external) {
                return (
                  <a
                    key={item.id}
                    href={item.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--ink)]"
                  >
                    {label}
                  </a>
                );
              }
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="transition-colors hover:text-[var(--ink)]"
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {showCoffeeFooter && (
            <Link
              to="/coffee"
              aria-label={coffeeTooltip}
              title={coffeeTooltip}
              data-testid="footer-coffee-btn"
              className={`inline-flex shrink-0 items-center justify-center rounded-xl border bg-[var(--ground)] transition-colors hover:border-[var(--flame)] hover:text-[var(--ink)] ${
                coffeeFooterLabel ? 'gap-2 px-3.5 py-2 text-xs font-medium' : 'aspect-square h-9 w-9'
              } ${
                isCoffeeActive
                  ? 'border-[var(--flame)] text-[var(--flame)]'
                  : 'border-[var(--hair-strong)] text-[var(--ink-soft)]'
              }`}
            >
              <CoffeeCupIcon
                className={`shrink-0 ${
                  coffeeFooterLabel ? 'h-3.5 w-3.5 text-[var(--flame)]' : 'h-4 w-4'
                }`}
              />
              {coffeeFooterLabel && <span>{coffeeFooterLabel}</span>}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
