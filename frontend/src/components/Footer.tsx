import { ThemePreference, useTheme } from '../hooks/useTheme';
import Segmented from './ui/Segmented';
import { GithubIcon, XLogoIcon } from './icons';

const linkClass = 'inline-flex items-center gap-2 rounded-[6px] text-[13px] text-muted transition-colors hover:text-fg';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function Footer() {
  const { preference, setPreference } = useTheme();

  return (
    <footer className="frame-section pb-[calc(8rem+env(safe-area-inset-bottom,0px))] pt-6 lg:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
      <div className="flex flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href="https://github.com/shubhook/skillsync.ai" target="_blank" rel="noopener noreferrer" className={linkClass}>
            <GithubIcon /> GitHub
          </a>
          <a href="https://x.com/khakha_x" target="_blank" rel="noopener noreferrer" className={linkClass}>
            <XLogoIcon /> X
          </a>
          <p className="text-[13px] text-muted">
            Made by{' '}
            <a href="https://x.com/ShubhamKhakha" target="_blank" rel="noopener noreferrer" className="rounded-[6px] text-fg hover:underline hover:underline-offset-4">
              Shubham
            </a>
          </p>
        </div>
        <Segmented
          label="Theme"
          hideLabel
          includeAny={false}
          options={THEMES}
          value={preference}
          onChange={(value) => value && setPreference(value)}
        />
      </div>
    </footer>
  );
}
