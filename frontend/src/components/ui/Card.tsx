import type { HTMLAttributes, ReactNode } from 'react';

export type CardDensity = 'default' | 'compact' | 'cell';

interface CardProps extends HTMLAttributes<HTMLElement> {
  // default = standalone cards, compact = bookmarks and secondary lists,
  // cell = a cell of the framed idea grid (no radius, shared dividers).
  density?: CardDensity;
  as?: 'article' | 'div' | 'li';
  children: ReactNode;
}

// Content shell. Density shifts padding, never structure. Don't nest cards.
export default function Card({ density = 'default', as: Comp = 'article', className = '', children, ...props }: CardProps) {
  return (
    <Comp {...props} data-density={density} className={`card ${className}`.trim()}>
      {children}
    </Comp>
  );
}
