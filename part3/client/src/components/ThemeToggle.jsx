// Light / System / Dark switch for the navbar. The highlighted pill slides
// between options (a CSS transform transition; instant under reduced
// motion). Toggle buttons with aria-pressed: keyboard users tab to each
// option.
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/theme.js';

const OPTIONS = [
  ['light', 'Light theme', Sun],
  ['system', 'Match my device', Monitor],
  ['dark', 'Dark theme', Moon],
];

// Each button is 44px wide with a 2px gap, so the pill moves 46px per option.
const STEP_PX = 46;

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const index = Math.max(0, OPTIONS.findIndex(([value]) => value === theme));
  return (
    <div
      data-ui
      role="group"
      aria-label="Colour theme"
      className="relative inline-flex items-center gap-0.5 rounded-full border border-line bg-surface-2 p-0.5"
    >
      <span
        aria-hidden="true"
        style={{ transform: `translateX(${index * STEP_PX}px)` }}
        className="absolute top-0.5 left-0.5 size-11 rounded-full bg-surface shadow-[0_1px_2px_var(--shadow),0_0_0_1px_var(--line)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.36,0.64,1)] motion-reduce:transition-none dark:bg-surface-4 dark:shadow-[inset_0_1px_0_var(--highlight),0_0_0_1px_var(--line)]"
      />
      {OPTIONS.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => setTheme(value)}
          className="relative grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground aria-pressed:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Icon aria-hidden="true" className="relative size-4" strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}
