import type { ReactNode } from 'react';

// The framed grid that idea cells sit in: 3 columns on desktop, 2 on tablet, 1 on phones.
// Each cell draws its own right and bottom line. The grid sits 1px past the right and
// bottom edges so the last column and row land on the frame's lines instead of doubling them.
export default function IdeaGrid({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div className="frame-section">
      <div id={id} className="-mb-px -mr-px grid sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </div>
  );
}
