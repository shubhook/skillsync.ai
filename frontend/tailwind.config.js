/** @type {import('tailwindcss').Config} */

// Colors, radii, and shadows come from CSS variables in src/index.css, so one set of
// classes works for both themes.
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

export default {
  darkMode: 'class',
  // hover: compiles to @media (hover: hover) and (pointer: fine), so taps don't leave hover stuck.
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', '"Geist Fallback"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', '"Geist Mono Fallback"', 'ui-monospace', 'monospace'],
        dot: ['Doto', '"Geist Mono Variable"', 'monospace'],
      },
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        'surface-2': token('surface-2'),
        border: token('border'),
        'border-strong': token('border-strong'),
        fg: token('fg'),
        muted: token('muted'),
        faint: token('faint'),
        accent: token('accent'),
        'accent-soft': token('accent-soft'),
        'accent-ink': token('accent-ink'),
        danger: token('danger'),
        building: token('building'),
        done: token('done'),
      },
      // The radius ladder: controls 8, cards 16, sheets 20 (plus rounded-full for dots and spinners).
      borderRadius: {
        tight: '8px',
        mid: '12px',
        soft: '16px',
        shell: '20px',
      },
      boxShadow: {
        card: 'var(--shadow)',
        pop: 'var(--shadow-pop)',
      },
      maxWidth: {
        page: '1120px',
      },
      transitionTimingFunction: {
        'out-soft': ease,
      },
      keyframes: {
        // A dot lights up, then dims in one step: the loader reads as a dot-matrix display, not a fade.
        pixel: { '0%': { opacity: '1' }, '35%, 100%': { opacity: '0.12' } },
        rise: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        // --menu-from is -4px when the menu opens below its trigger, 4px when above, so it always grows out of the trigger.
        'menu-in': { from: { opacity: '0', transform: 'translateY(var(--menu-from, -4px)) scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        // Exits leave the way they came, a little faster than they entered.
        'toast-out': { to: { transform: 'translateY(8px)', opacity: '0' } },
      },
      animation: {
        pixel: 'pixel 1.2s steps(1, end) infinite',
        rise: `rise 360ms ${ease} both`,
        'toast-in': `rise 220ms ${ease}`,
        'menu-in': `menu-in 160ms ${ease}`,
        'toast-out': `toast-out 160ms ${ease} forwards`,
      },
    },
  },
  plugins: [],
}
