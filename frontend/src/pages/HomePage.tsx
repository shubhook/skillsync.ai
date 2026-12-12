import BuilderPanel from '../components/BuilderPanel';
import type { Preferences, Tech } from '../types';

interface HomePageProps {
  techs: Tech[];
  preferences: Preferences;
  generating: boolean;
  onTechsChange: (techs: Tech[]) => void;
  onPreferencesChange: (preferences: Preferences) => void;
  onGenerate: () => void;
  onTryExample: (techNames: string[]) => void;
}

// Pick a stack, then Generate goes to /ideas.
export default function HomePage(props: HomePageProps) {
  return (
    <>
      <div className="mb-6 max-w-xl animate-rise lg:mb-8">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-[32px]">Find your next project</h1>
        <p className="mt-2 text-[15px] text-muted">
          Three project ideas for the stack you already know, each with a difficulty, a time estimate and links to start.
        </p>
      </div>
      <div className="max-w-md">
        <BuilderPanel {...props} />
      </div>
    </>
  );
}
