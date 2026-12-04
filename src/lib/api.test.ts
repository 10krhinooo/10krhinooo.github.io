import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function loadApi(base = 'https://api.example.test') {
  vi.resetModules();
  vi.stubEnv('VITE_API_BASE_URL', base);
  return import('./api');
}

beforeEach(() => {
  vi.useRealTimers();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('fetchWithFallback', () => {
  it('serves the fallback without a request when no API is configured', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { fetchWithFallback } = await loadApi('');

    const result = await fetchWithFallback('/api/content', { from: 'bundle' });

    expect(result).toEqual({
      data: { from: 'bundle' },
      live: false,
      latencyMs: null,
      status: null,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns live data on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"from":"api"}', { status: 200 }))
    );
    const { fetchWithFallback } = await loadApi();

    const result = await fetchWithFallback('/api/content', { from: 'bundle' });

    expect(result.live).toBe(true);
    expect(result.data).toEqual({ from: 'api' });
  });

  it('falls back on an error status and on a network failure', async () => {
    const { fetchWithFallback } = await loadApi();

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    expect(await fetchWithFallback('/api/content', 'bundle')).toMatchObject({
      data: 'bundle',
      live: false,
      status: 404,
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    expect(await fetchWithFallback('/api/content', 'bundle')).toMatchObject({
      data: 'bundle',
      live: false,
    });
  });
});

describe('submitContact', () => {
  const payload = { name: 'Ada', email: 'ada@example.com', message: 'Hello there', website: '' };

  it('reports field errors from the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ message: 'Invalid', fields: { email: 'Bad email' } }, { status: 400 })
        )
    );
    const { submitContact } = await loadApi();

    expect(await submitContact(payload)).toEqual({
      ok: false,
      message: 'Invalid',
      fields: { email: 'Bad email' },
    });
  });

  it('signals a slow send and gives up after the timeout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () =>
              reject(new DOMException('', 'AbortError'))
            );
          })
      )
    );
    const { submitContact } = await loadApi();
    const onSlow = vi.fn();

    const pending = submitContact(payload, { onSlow });
    await vi.advanceTimersByTimeAsync(3000);
    expect(onSlow).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(15000);
    const result = await pending;
    expect(result.ok).toBe(false);
    expect(!result.ok && result.message).toMatch(/took too long/);
  });
});

describe('trackEvent', () => {
  it('sends a text/plain beacon so there is no preflight', async () => {
    const sendBeacon = vi.fn().mockReturnValue(true);
    vi.stubGlobal('navigator', { sendBeacon });
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { trackEvent } = await loadApi();

    trackEvent('cv_download', 'hero');

    expect(sendBeacon).toHaveBeenCalledOnce();
    const [url, blob] = sendBeacon.mock.calls[0] as [string, Blob];
    expect(url).toBe('https://api.example.test/api/analytics/event');
    expect(blob.type).toBe('text/plain');
    expect(JSON.parse(await blob.text())).toMatchObject({ type: 'cv_download', target: 'hero' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
