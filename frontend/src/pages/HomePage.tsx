import PixelStack from '../components/PixelStack';
import StackBuilder from '../components/StackBuilder';
import type { Preferences, Tech } from '../types';

interface HomePageProps {
  techs: Tech[];
  preferences: Preferences;
  onTechsChange: (techs: Tech[]) => void;
  onPreferencesChange: (preferences: Preferences) => void;
  onGenerate: () => void;
  onTryExample: (techNames: string[]) => void;
}

// Pick a stack, then Generate goes to /ideas.
export default function HomePage(props: HomePageProps) {
  return (
    <>
      {/* Kept short on purpose: the picker and its Generate bar fit on a 1280x800 screen without scrolling. */}
      {/* grid-cols-1 is minmax(0,1fr): an auto track would grow to the caption's one-line width and push the page sideways on phones. */}
      <section className="frame-section grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="animate-rise px-4 pb-7 pt-8 sm:px-6 lg:px-10 lg:pb-9 lg:pt-11">
          <h1 className="font-dot text-[clamp(40px,5.2vw,64px)] font-black leading-[0.95] tracking-[-0.02em] text-fg">
            Build what
            <br />
            you know.
          </h1>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
            Pick the tools you already use. SkillSync suggests three projects sized to your level, each with a time estimate and a README to start from.
          </p>
        </div>
        <div className="flex min-w-0 border-t border-border lg:border-l lg:border-t-0">
          <PixelStack names={props.techs.map((t) => t.name)} />
        </div>
      </section>
      <StackBuilder {...props} />
    </>
  );
}
