import { useEffect } from 'react';
import { Nav } from './components/layout/Nav';
import { Footer } from './components/layout/Footer';
import { ScrollProgress } from './components/layout/ScrollProgress';
import { TraceRail } from './components/layout/TraceRail';
import { Hero } from './components/sections/Hero';
import { Skills } from './components/sections/Skills';
import { Work } from './components/sections/Work';
import { Activity } from './components/sections/Activity';
import { Journey } from './components/sections/Journey';
import { Contact } from './components/sections/Contact';
import { useTheme } from './hooks/useTheme';
import { useScrollSpy } from './hooks/useScrollSpy';
import { useContent } from './hooks/useContent';
import { trackEvent } from './lib/api';
import { visibleSpans } from './lib/sections';

export function App() {
  const { theme, toggle } = useTheme();
  const { content, github, trace } = useContent();
  const spans = visibleSpans(github.publicRepos > 0);
  const activeId = useScrollSpy(spans.map((span) => span.id));

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:border-2 focus:border-line focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      <ScrollProgress />
      <Nav
        spans={spans}
        activeId={activeId}
        theme={theme}
        onToggleTheme={toggle}
        resumeUrl={content.profile.resumeUrl}
      />
      <TraceRail spans={spans} activeId={activeId} />

      {/* The rail is fixed in the left gutter, so from xl up the page reserves that column and
          nothing scrolls underneath it. */}
      <div className="xl:pl-60">
        {/* Focusable so the skip link moves keyboard focus here, not just the scroll position. */}
        <main id="main" tabIndex={-1} className="outline-none">
          <Hero profile={content.profile} stats={content.stats} trace={trace} />
          <Skills skills={content.skills} />
          <Work projects={content.projects} />
          <Activity github={github} profile={content.profile} />
          <Journey experience={content.experience} certifications={content.certifications} />
          <Contact profile={content.profile} offline={trace.state === 'fallback'} />
        </main>

        <Footer profile={content.profile} />
      </div>
    </>
  );
}
