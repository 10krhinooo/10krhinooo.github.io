import type { Profile } from '../../types';
import { CvButton } from '../ui/CvButton';

/** Stamped by Vite at build time, so it reflects the last deploy rather than today's date. */
const BUILT_AT = new Date(__BUILD_TIME__);
const UPDATED = BUILT_AT.toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

interface FooterProps {
  profile: Profile;
}

export function Footer({ profile }: FooterProps) {
  return (
    <footer className="border-t-2 border-line bg-ink text-paper">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <a href="#top" className="font-display text-2xl font-black uppercase">
          VK<span className="text-signal">.</span>
        </a>

        <p className="mono text-xs text-paper/60">
          {BUILT_AT.getFullYear()} {profile.firstName} {profile.lastName} · {profile.location}
          <span className="block sm:inline">
            <span className="hidden sm:inline"> · </span>Updated{' '}
            <time dateTime={BUILT_AT.toISOString()}>{UPDATED}</time>
          </span>
        </p>

        <div className="mono flex gap-5 text-xs tracking-[0.12em] uppercase">
          <a
            href={profile.githubUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-signal"
          >
            GitHub
          </a>
          <a
            href={profile.linkedinUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="hover:text-signal"
          >
            LinkedIn
          </a>
          <a href={`mailto:${profile.email}`} className="hover:text-signal">
            Email
          </a>
          <CvButton url={profile.resumeUrl} placement="footer" className="hover:text-signal">
            CV
          </CvButton>
        </div>
      </div>
    </footer>
  );
}
