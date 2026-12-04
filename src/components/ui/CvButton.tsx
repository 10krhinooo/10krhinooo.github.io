import { useEffect, useState, type ReactNode } from 'react';
import { trackEvent } from '../../lib/api';

/** One check per page load, shared by every button, rather than one request per placement. */
const checks = new Map<string, Promise<boolean>>();

/**
 * Whether a PDF is actually served at `url`. The content type is checked as well as the status
 * because the dev server and some static hosts answer a missing path with index.html and a 200.
 */
export function pdfExists(url: string): Promise<boolean> {
  let check = checks.get(url);
  if (!check) {
    check = fetch(url, { method: 'HEAD' })
      .then(
        (response) => response.ok && (response.headers.get('content-type') ?? '').includes('pdf')
      )
      .catch(() => false);
    checks.set(url, check);
  }
  return check;
}

interface CvButtonProps {
  url: string | null;
  /** Where the button sits, recorded with the download event. */
  placement: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Downloads the CV. Renders nothing until the PDF is confirmed to exist, so a missing file never
 * produces a link to a 404.
 */
export function CvButton({ url, placement, className, children }: CvButtonProps) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    void pdfExists(url).then((exists) => {
      if (!cancelled) setAvailable(exists);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!url || !available) return null;

  return (
    <a
      href={url}
      download="Victor-Kimanga-CV.pdf"
      onClick={() => trackEvent('cv_download', placement)}
      className={className}
    >
      {children ?? (
        <>
          Download CV <span aria-hidden="true">↓</span>
        </>
      )}
    </a>
  );
}
