// Dev-only switch between real data and the stress-test fixtures in ./fixtures.ts.
// It reloads the page so every store re-reads its data at the same boundary real data uses.
const STATES = [
  { value: null, label: 'Demo data' },
  { value: 'worst', label: 'Worst case' },
  { value: 'empty', label: 'Empty' },
  { value: 'one', label: 'One' },
  { value: 'many', label: '240 bookmarks' },
] as const;

export default function DataToggle() {
  const current = new URLSearchParams(window.location.search).get('data');

  const select = (value: string | null) => {
    const params = new URLSearchParams(window.location.search);
    if (value) params.set('data', value);
    else params.delete('data');
    const query = params.toString();
    window.location.assign(`${window.location.pathname}${query ? `?${query}` : ''}`);
  };

  return (
    <div
      style={{
        position: 'fixed', left: '50%', bottom: 8, transform: 'translateX(-50%)', zIndex: 9999,
        display: 'flex', gap: 2, padding: 2, borderRadius: 8, background: '#e5e5e5', maxWidth: 'calc(100vw - 16px)',
        overflowX: 'auto', font: '12px system-ui, sans-serif', boxShadow: '0 1px 4px rgb(0 0 0 / 0.2)',
      }}
    >
      {STATES.map((s) => {
        const active = (current ?? null) === s.value;
        return (
          <button
            key={s.label}
            type="button"
            onClick={() => select(s.value)}
            style={{
              flex: 'none', padding: '4px 8px', borderRadius: 6, border: 0, cursor: 'pointer', whiteSpace: 'nowrap',
              background: active ? '#fff' : 'transparent', color: '#222', fontWeight: active ? 600 : 400,
            }}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
