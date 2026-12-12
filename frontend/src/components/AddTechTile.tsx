import { ClipboardEvent, KeyboardEvent, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_LABELS, POPULAR_TECHS } from '../data/catalog';
import { addTechs, findCatalogTech, MAX_TECH_LENGTH, normalizeTechName, searchCatalog } from '../lib/stack';
import type { Tech } from '../types';

interface AddTechTileProps {
  techs: Tech[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (techs: Tech[]) => void;
  // An empty string clears the message.
  onMessage: (message: string) => void;
}

type Option = { kind: 'tech'; tech: Tech } | { kind: 'custom'; name: string };

const MAX_OPTIONS = 6;
// The listbox's max-w-72, in px.
const LISTBOX_MAX_WIDTH = 288;

// The last tile in the grid. Closed, it's a "+ Add a tech" button. Open, the same cell
// becomes a combobox (WAI-ARIA 1.2) over the whole catalog, so nothing around it moves.
// Enter adds the highlighted option, or exactly what was typed when nothing matches.
// Commas and pasted lists add several at once. Backspace in an empty field removes the last tech.
export default function AddTechTile({ techs, open, onOpenChange, onChange, onMessage }: AddTechTileProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Escape hands focus back to the button. Tabbing or clicking away leaves it where the user put it.
  const refocusButton = useRef(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [instant, setInstant] = useState(false);
  // In the right-hand column of a phone grid the list would run off the screen, so it
  // opens leftward from the tile's right edge instead. Measured before paint.
  const [alignEnd, setAlignEnd] = useState(false);

  useLayoutEffect(() => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (open && rect) setAlignEnd(rect.left + LISTBOX_MAX_WIDTH > window.innerWidth - 8);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (refocusButton.current) buttonRef.current?.focus();
    refocusButton.current = false;
  }, [open]);

  const options = useMemo<Option[]>(() => {
    const q = query.trim().toLowerCase();
    const matches = searchCatalog(query, techs)
      .flatMap((group) => group.techs)
      // With nothing typed, suggest what isn't already a tile.
      .filter((tech) => q || !POPULAR_TECHS.includes(tech.name))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)))
      .slice(0, MAX_OPTIONS)
      .map((tech): Option => ({ kind: 'tech', tech }));
    const name = normalizeTechName(query);
    if (name && !findCatalogTech(name)) matches.push({ kind: 'custom', name });
    return matches;
  }, [query, techs]);

  const active = Math.min(activeIndex, Math.max(options.length - 1, 0));
  const listboxId = `${id}-listbox`;
  const optionId = (i: number) => `${id}-option-${i}`;

  const add = (raw: string) => {
    const result = addTechs(techs, raw);
    if (result.techs !== techs) onChange(result.techs);
    onMessage(result.error);
    setQuery('');
    setActiveIndex(0);
  };

  const close = (refocus = false) => {
    refocusButton.current = refocus;
    setQuery('');
    onOpenChange(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault();
        if (options.length) setActiveIndex((active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
        break;
      case 'Enter': {
        e.preventDefault();
        const option = options[active];
        if (option) add(option.kind === 'tech' ? option.tech.name : option.name);
        break;
      }
      case ',':
        e.preventDefault();
        if (query.trim()) add(query);
        break;
      case 'Escape':
        e.preventDefault();
        close(true);
        break;
      case 'Backspace':
        if (!query && techs.length) {
          onChange(techs.slice(0, -1));
          onMessage('');
        }
        break;
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!/[,\n]/.test(text)) return;
    e.preventDefault();
    add(query + text);
  };

  const tile = 'h-14 border-b border-r border-border';

  if (!open) {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          // detail is 0 for Enter or Space: open the list without the grow-in.
          setInstant(e.detail === 0);
          onOpenChange(true);
        }}
        className={`${tile} flex items-center px-3.5 text-left text-sm text-muted transition-[color,background-color,transform] duration-150 ease-out-soft hover:bg-surface-2 hover:text-fg motion-safe:active:scale-[0.97]`}
      >
        + Add a tech
      </button>
    );
  }

  return (
    // z-30 puts the suggestions above the sticky Generate bar (z-20); on a phone the add tile
    // often sits right above it, with the keyboard pushing both up.
    <div ref={wrapperRef} className={`${tile} relative z-30`}>
      {/* scroll-mb keeps the field above the Generate bar when the keyboard scrolls it into view. */}
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Add a technology"
        aria-autocomplete="list"
        aria-expanded={options.length > 0}
        aria-controls={listboxId}
        aria-activedescendant={options.length ? optionId(active) : undefined}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="enter"
        maxLength={MAX_TECH_LENGTH * 4}
        placeholder="Type a tech"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          onMessage('');
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        // Leaving an empty field closes it. Leaving with text keeps it, so nothing typed is lost.
        onBlur={() => {
          if (!query.trim()) close();
        }}
        className="scroll-mb-28 h-full w-full bg-surface px-3.5 text-sm text-fg outline-none ring-2 ring-inset ring-fg placeholder:text-faint"
      />
      {options.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Technologies"
          className={`absolute top-[calc(100%+6px)] w-max min-w-[calc(100%+2px)] max-w-72 ${instant ? '' : 'animate-menu-in'} ${alignEnd ? 'right-[-1px] origin-top-right' : 'left-[-1px] origin-top-left'} rounded-mid border border-border bg-surface p-1 shadow-pop`}
        >
          {options.map((option, i) => {
            const label = option.kind === 'tech' ? option.tech.name : `Add "${option.name}"`;
            return (
              <li
                key={option.kind === 'tech' ? option.tech.name : `custom-${option.name}`}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                // mousedown keeps focus in the input, so blur doesn't close the field before the click lands.
                onMouseDown={(e) => {
                  e.preventDefault();
                  add(option.kind === 'tech' ? option.tech.name : option.name);
                }}
                onMouseMove={() => setActiveIndex(i)}
                className={`flex h-9 cursor-pointer items-center justify-between gap-4 rounded-[6px] px-2.5 text-sm ${i === active ? 'bg-surface-2 text-fg' : 'text-muted'}`}
              >
                <span className="truncate">{label}</span>
                <span className="flex-none text-xs text-faint">{option.kind === 'tech' ? CATEGORY_LABELS[option.tech.category] : 'Your own'}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
