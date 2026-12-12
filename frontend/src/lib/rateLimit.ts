// The longest wait the app will count down. The hourly limit is the longest window.
const MAX_WAIT_SECONDS = 60 * 60;

// Seconds to wait before the next run, from a 429 response's headers. Retry-After
// is delta-seconds or an HTTP date; RateLimit-Reset is seconds until the window
// resets. Returns null when neither header is present or readable (for example
// when Gemini itself is rate limiting), so the caller shows a plain error.
export function retryAfterSeconds(headers: Headers, now: number = Date.now()): number | null {
  const retryAfter = headers.get('Retry-After')?.trim();
  if (retryAfter) {
    if (/^\d+$/.test(retryAfter)) return clamp(Number(retryAfter));
    const date = Date.parse(retryAfter);
    if (!Number.isNaN(date)) return clamp(Math.ceil((date - now) / 1000));
  }
  const reset = headers.get('RateLimit-Reset')?.trim();
  if (reset && /^\d+$/.test(reset)) return clamp(Number(reset));
  return null;
}

const clamp = (seconds: number) => Math.min(MAX_WAIT_SECONDS, Math.max(1, seconds));

// "42s" under a minute, then whole minutes rounded up: "12 min".
export function formatWait(seconds: number): string {
  return seconds < 60 ? `${Math.max(0, Math.ceil(seconds))}s` : `${Math.ceil(seconds / 60)} min`;
}
