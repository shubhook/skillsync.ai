import { useEffect, useRef, useState } from 'react';
import { pixelName } from '../lib/pixelName';

interface PixelStackProps {
  names: string[];
}

const CELL = 9; // CSS px per dot
const WORD_SECONDS = 2.8; // how long each name stays up
const FRAME_MS = 50; // 20fps

// Same pseudo-random value for the same cell, so a name dissolves in a stable pattern.
const noise = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// Rasterizes a word at one pixel per dot and returns which dots are lit.
function litCells(word: string, cols: number, rows: number): Uint8Array {
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  const lit = new Uint8Array(cols * rows);
  if (!ctx) return lit;
  let size = rows * 0.62;
  ctx.font = `700 ${size}px "Geist Variable", sans-serif`;
  let width = ctx.measureText(word).width;
  if (width > cols * 0.88) {
    size *= (cols * 0.88) / width;
    ctx.font = `700 ${size}px "Geist Variable", sans-serif`;
    width = ctx.measureText(word).width;
  }
  ctx.textBaseline = 'middle';
  ctx.fillText(word, (cols - width) / 2, rows / 2 + size * 0.06);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  for (let i = 0; i < lit.length; i++) lit[i] = data[i * 4 + 3] > 100 ? 1 : 0;
  return lit;
}

// The hero's right panel: your stack spelled out on a dot grid, one tech at a time.
// It's decoration, so it only animates while it's on screen and the tab is visible,
// and with reduced motion it shows the first name, fully drawn, without moving.
export default function PixelStack({ names }: PixelStackProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const namesRef = useRef(names);
  const redrawRef = useRef<() => void>(() => {});
  const [caption, setCaption] = useState(names[0] ?? '');

  useEffect(() => {
    namesRef.current = names;
    redrawRef.current();
  }, [names]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, Uint8Array>();
    const start = performance.now();
    let frame = 0;
    let running = false;
    let visible = true;
    let lastCaption = '';
    let lastDraw = -Infinity;
    // Read once and on theme change, not every frame: getComputedStyle forces a style recalc.
    let color = getComputedStyle(canvas).color;

    const draw = (seconds: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.floor(w / CELL);
      const rows = Math.floor(h / CELL);
      const list = namesRef.current.length ? namesRef.current : ['?'];
      const t = Math.max(0, seconds);
      const index = Math.floor(t / WORD_SECONDS);
      // Under reduced motion the phase sits where every dot is lit.
      const phase = reduceMotion ? 1.5 : t % WORD_SECONDS;
      const name = list[index % list.length];
      const word = pixelName(name);
      if (name !== lastCaption) {
        lastCaption = name;
        setCaption(namesRef.current.length ? name : '');
      }
      const key = `${word}|${cols}x${rows}`;
      let lit = cache.get(key);
      if (!lit) {
        lit = litCells(word, cols, rows);
        cache.set(key, lit);
      }

      const ox = (w - cols * CELL) / 2;
      const oy = (h - rows * CELL) / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (let k = 0; k < lit.length; k++) {
        const r = noise(k + index * 7);
        const on = lit[k] === 1 && phase > r * 0.7 && phase < 2.1 + r * 0.6;
        ctx.globalAlpha = on ? 1 : 0.1;
        const size = on ? CELL - 2 : 2;
        const inset = (CELL - size) / 2;
        ctx.fillRect(ox + (k % cols) * CELL + inset, oy + Math.floor(k / cols) * CELL + inset, size, size);
      }
      ctx.globalAlpha = 1;
    };

    // Dots are either on or off, so 20 frames a second looks the same as 60 and fits the
    // stepped dot-matrix look, at a third of the main-thread work.
    const loop = (now: number) => {
      if (!running) return;
      if (now - lastDraw >= FRAME_MS) {
        lastDraw = now;
        draw((now - start) / 1000);
      }
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      const shouldRun = visible && !document.hidden && !reduceMotion;
      if (shouldRun && !running) {
        running = true;
        frame = requestAnimationFrame(loop);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    };
    const redraw = () => {
      if (!running) draw(0);
    };
    redrawRef.current = redraw;

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    intersection.observe(canvas);
    const resize = new ResizeObserver(redraw);
    resize.observe(canvas);
    // The dot color follows the theme. When the animation is paused, repaint on a theme switch.
    const theme = new MutationObserver(() => {
      color = getComputedStyle(canvas).color;
      redraw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', sync);
    // Glyph shapes depend on the web font, so drop the cached shapes once it arrives.
    document.fonts?.ready.then(() => {
      cache.clear();
      redraw();
    });

    draw(0);
    sync();

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      theme.disconnect();
      document.removeEventListener('visibilitychange', sync);
      redrawRef.current = () => {};
    };
  }, []);

  return (
    <div className="flex min-h-0 w-full flex-col">
      <div className="relative h-[120px] lg:h-auto lg:min-h-[190px] lg:flex-1">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block h-full w-full text-fg" />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-[13px] text-muted sm:px-5">
        {/* One line at every width, so the row doesn't change height as names cycle. */}
        <span className="shrink-0 whitespace-nowrap">
          Your stack<span className="max-sm:hidden">, one tech at a time</span>
        </span>
        <span className="min-w-0 truncate font-medium text-fg" title={caption || undefined}>{caption || 'Pick a tech below'}</span>
      </div>
    </div>
  );
}
