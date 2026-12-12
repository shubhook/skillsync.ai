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
      <section className="frame-section px-4 py-9 sm:px-6 lg:px-10 lg:py-11">
        <div className="max-w-xl animate-rise">
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.035em] text-fg sm:text-[40px]">Build what you know.</h1>
          <p className="mt-3 text-[17px] text-muted">
            Pick the tools you already use. SkillSync suggests three projects sized to your level, each with a time estimate and a README to start from.
          </p>
        </div>
      </section>
      <StackBuilder {...props} />
    </>
  );
}
