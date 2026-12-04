const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/**
 * The backend sleeps on Railway's free tier, so a cold start can take several seconds. Anything
 * slower than this and the page stops waiting and renders bundled content instead.
 */
const TIMEOUT_MS = 8000;

export interface FetchResult<T> {
  data: T;
  /** False when the request failed and `data` is the bundled fallback. */
  live: boolean;
  latencyMs: number | null;
  status: number | null;
}

export const apiConfigured = API_BASE.length > 0;

/**
 * Fetches `path`, falling back to bundled content on any failure.
 *
 * The site must stay complete and readable with the API unreachable, so this never throws and
 * never surfaces an error state to the caller. It reports which source was used instead.
 */
export async function fetchWithFallback<T>(path: string, fallback: T): Promise<FetchResult<T>> {
  if (!apiConfigured) {
    return { data: fallback, live: false, latencyMs: null, status: null };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = performance.now();

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    const latencyMs = Math.round(performance.now() - started);

    if (!response.ok) {
      return { data: fallback, live: false, latencyMs, status: response.status };
    }
    return { data: (await response.json()) as T, live: true, latencyMs, status: response.status };
  } catch {
    return { data: fallback, live: false, latencyMs: null, status: null };
  } finally {
    clearTimeout(timeout);
  }
}

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
  /** Honeypot. Always submitted empty by real users. */
  website: string;
}

export type ContactResult =
  { ok: true } | { ok: false; message: string; fields?: Record<string, string> };

/**
 * A contact submission has to survive a cold start, so it waits far longer than a content read.
 * Past this the visitor is better served by the email fallback than by a spinner.
 */
const CONTACT_TIMEOUT_MS = 18000;

/** How long a send may take before the UI explains that the server is waking up. */
export const SLOW_SEND_MS = 3000;

export async function submitContact(
  payload: ContactPayload,
  options: { onSlow?: () => void } = {}
): Promise<ContactResult> {
  if (!apiConfigured) {
    return {
      ok: false,
      message: 'The message service is not configured. Please use email instead.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONTACT_TIMEOUT_MS);
  const slow = options.onSlow ? setTimeout(options.onSlow, SLOW_SEND_MS) : undefined;

  try {
    const response = await fetch(`${API_BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (response.ok) {
      return { ok: true };
    }

    const body = await response.json().catch(() => null);
    return {
      ok: false,
      message: body?.message ?? 'That did not go through. Please try again.',
      fields: body?.fields,
    };
  } catch {
    return {
      ok: false,
      message: controller.signal.aborted
        ? 'The server took too long to answer. Please email me directly.'
        : 'Could not reach the server. Please email me directly.',
    };
  } finally {
    clearTimeout(timeout);
    clearTimeout(slow);
  }
}

/**
 * Fire and forget. Analytics must never delay or break a user interaction.
 *
 * Sent as a text/plain beacon: that is a CORS simple request, so there is no preflight, and the
 * browser delivers it even when the visitor is navigating away. The backend parses the body as
 * JSON regardless of the content type.
 */
export function trackEvent(type: string, target?: string): void {
  if (!apiConfigured) return;

  const body = JSON.stringify({
    type,
    path: window.location.pathname,
    referrer: document.referrer || null,
    target: target ?? null,
  });
  const url = `${API_BASE}/api/analytics/event`;

  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return;
  } catch {
    /* fall through to fetch */
  }

  void fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body,
    keepalive: true,
  }).catch(() => undefined);
}
