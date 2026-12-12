import { useState } from 'react';
import { EXAMPLE_STACKS, GOAL_OPTIONS, INTERESTS, LEVEL_OPTIONS, MAX_INTERESTS, POPULAR_TECHS, TIME_OPTIONS } from '../data/catalog';
import { addTech, findCatalogTech } from '../lib/stack';
import type { Preferences, Tech } from '../types';
import AddTechTile from './AddTechTile';
import Action from './ui/Action';
import Segmented from './ui/Segmented';

interface StackBuilderProps {
  techs: Tech[];
  preferences: Preferences;
  onTechsChange: (techs: Tech[]) => void;
  onPreferencesChange: (preferences: Preferences) => void;
  onGenerate: () => void;
  onTryExample: (techNames: string[]) => void;
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// How many optional preferences are set, shown on the More options button.
const setCount = ({ timeBudget, goal, interests }: Preferences) => (timeBudget ? 1 : 0) + (goal ? 1 : 0) + interests.length;

// The landing page's tool: popular techs as toggle tiles, the techs you added after them,
// an Add a tech tile, level and optional preferences, and a Generate bar that sticks to
// the bottom of the window while this section is on screen.
export default function StackBuilder({
  techs, preferences, onTechsChange, onPreferencesChange, onGenerate, onTryExample,
}: StackBuilderProps) {
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const set = (patch: Partial<Preferences>) => onPreferencesChange({ ...preferences, ...patch });

  const has = (name: string) => techs.some((t) => sameName(t.name, name));
  const extras = techs.filter((t) => !POPULAR_TECHS.some((p) => sameName(p, t.name)));

  const toggle = (name: string) => {
    if (has(name)) {
      onTechsChange(techs.filter((t) => !sameName(t.name, name)));
      setMessage('');
      return;
    }
    const result = addTech(techs, name);
    if (result.ok) onTechsChange(result.techs);
    setMessage(result.ok ? '' : result.error);
  };

  const toggleInterest = (interest: string) => {
    const on = preferences.interests.includes(interest);
    set({ interests: on ? preferences.interests.filter((i) => i !== interest) : [...preferences.interests, interest] });
  };

  const generate = () => {
    if (techs.length) {
      onGenerate();
      return;
    }
    setMessage('Add at least one tech to get ideas.');
    setAdding(true);
  };

  const moreCount = setCount(preferences);

  return (
    <section aria-labelledby="stack-heading" className="frame-section px-4 pt-7 sm:px-6 lg:px-10">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="stack-heading" className="text-xl font-semibold tracking-[-0.02em] text-fg">Your stack</h2>
        <p className="text-[13px] text-muted">{techs.length ? `${techs.length} selected` : 'Nothing selected'}</p>
      </div>

      <div className="grid grid-cols-2 border-l border-t border-border min-[360px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
        {[...POPULAR_TECHS.map((name) => findCatalogTech(name) ?? { name, category: 'others' as const }), ...extras].map((tech) => {
          const on = has(tech.name);
          return (
            <button
              key={tech.name}
              type="button"
              aria-pressed={on}
              title={tech.name}
              onClick={() => toggle(tech.name)}
              className="group flex h-14 min-w-0 items-center justify-between gap-2 border-b border-r border-border px-3 text-left text-[13px] sm:px-3.5 sm:text-sm text-fg transition-transform duration-150 ease-out-soft motion-safe:active:scale-[0.97] aria-pressed:bg-fg aria-pressed:text-bg [&:not([aria-pressed=true])]:hover:bg-surface-2"
            >
              <span className="truncate">{tech.name}</span>
              <span aria-hidden="true" className="h-2 w-2 flex-none border border-border-strong group-aria-pressed:border-accent group-aria-pressed:bg-accent" />
            </button>
          );
        })}
        <AddTechTile techs={techs} open={adding} onOpenChange={setAdding} onChange={onTechsChange} onMessage={setMessage} />
      </div>

      <p aria-live="polite" className="mt-2 min-h-5 text-[13px] text-danger">{message}</p>

      <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-muted">
        <span>Not sure? Try</span>
        {EXAMPLE_STACKS.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => onTryExample(example.techs)}
            className="rounded-[4px] text-fg underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-fg"
          >
            {example.label}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="max-w-full overflow-x-auto p-0.5">
          <Segmented label="Level" hideLabel options={LEVEL_OPTIONS} value={preferences.level} onChange={(level) => set({ level })} />
        </div>
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="more-options"
          onClick={() => setMoreOpen((o) => !o)}
          className="h-9 rounded-full px-3.5 text-[13px] text-muted transition-colors hover:text-fg aria-expanded:text-fg"
        >
          More options{moreCount > 0 && <span className="text-fg"> · {moreCount} set</span>}
        </button>
      </div>

      {/* Opens above the Generate bar, so the button never moves while you set options. */}
      {/* A class sets display here, which would override the hidden attribute, so toggle the class instead. */}
      <div id="more-options" className={moreOpen ? 'mt-4 grid gap-5 rounded-mid bg-surface-2 p-5 md:grid-cols-[auto_auto_minmax(0,1fr)]' : 'hidden'}>
        <div className="max-w-full overflow-x-auto p-0.5">
          <Segmented
            label="Time you have"
            options={TIME_OPTIONS.map((o) => ({ value: o.value, label: o.short }))}
            value={preferences.timeBudget}
            onChange={(timeBudget) => set({ timeBudget })}
          />
        </div>
        <div className="max-w-full overflow-x-auto p-0.5">
          <Segmented label="Goal" options={GOAL_OPTIONS} value={preferences.goal} onChange={(goal) => set({ goal })} />
        </div>
        <div>
          <p className="mb-2 text-[13px] text-muted">Interests <span className="text-faint">· up to {MAX_INTERESTS}</span></p>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((interest) => {
              const on = preferences.interests.includes(interest);
              return (
                <Action
                  key={interest}
                  variant="ghost"
                  aria-pressed={on}
                  disabled={!on && preferences.interests.length >= MAX_INTERESTS}
                  onClick={() => toggleInterest(interest)}
                >
                  {interest}
                </Action>
              );
            })}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-between gap-4 border-t border-border bg-bg px-4 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] pt-3.5 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <p className="min-w-0 truncate text-[13px] text-muted">
          {techs.length ? (
            <>
              <span className="font-medium text-fg">{techs.length} selected</span> · {techs.map((t) => t.name).join(', ')}
            </>
          ) : (
            'Pick at least one tech'
          )}
        </p>
        <Action variant="solid" onClick={generate} className="!h-12 flex-none !px-6 !text-[15px]">
          Get three ideas
        </Action>
      </div>
    </section>
  );
}
