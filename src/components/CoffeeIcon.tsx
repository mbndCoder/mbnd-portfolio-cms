interface CoffeeCupIconProps {
  className?: string;
}

/**
 * Minimalist built-in SVG coffee cup icon matching the site's crisp stroke style.
 */
export function CoffeeCupIcon({ className = 'h-4 w-4' }: CoffeeCupIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 10h11v4a5.5 5.5 0 0 1-11 0v-4Z" />
      <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H15.5" />
      <path d="M4 20h13" />
      <path d="M8.5 4.5v2.2" />
      <path d="M12.5 3.8v2.9" />
    </svg>
  );
}
