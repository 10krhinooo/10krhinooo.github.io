import { useEffect, useRef } from 'react';
import { SectionHeader } from '../ui/SectionHeader';
import { Reveal } from '../ui/Reveal';
import { Tag } from '../ui/Tag';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { trackEvent } from '../../lib/api';
import type { Project } from '../../types';

interface WorkProps {
  projects: Project[];
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="brut flex h-full w-full flex-col p-6 md:p-8">
      <div className="mb-5 flex items-start justify-between gap-4">
        <span className="label">{project.category}</span>
        <span className="font-display text-4xl leading-none font-black text-signal">
          {project.number}
        </span>
      </div>

      <h3 className="text-[clamp(1.5rem,3vw,2.25rem)] uppercase">{project.title}</h3>
      <p className="mono mt-1 text-xs text-muted">{project.period}</p>

      <p className="mt-4 flex-1 leading-relaxed text-muted">{project.description}</p>

      <ul className="mt-5 flex flex-wrap gap-1.5">
        {project.tags.map((tag) => (
          <li key={tag}>
            <Tag>{tag}</Tag>
          </li>
        ))}
      </ul>

      {(project.repoUrl || project.liveUrl) && (
        <div className="mt-5 flex flex-wrap gap-2 border-t-2 border-line/30 pt-5">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => trackEvent('project_click', project.slug)}
              className="brut-sm brut-press mono inline-flex items-center gap-2 px-3 py-2 text-[0.6875rem] tracking-[0.12em] uppercase"
            >
              Source <span aria-hidden="true">↗</span>
            </a>
          )}
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => trackEvent('project_click', `${project.slug}_live`)}
              className="brut-sm brut-press mono inline-flex items-center gap-2 bg-signal px-3 py-2 text-[0.6875rem] tracking-[0.12em] text-on-signal uppercase"
            >
              Live <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}

/** The rest of the work, as compact rows: enough to scan, without another lane to scroll. */
function MoreProjects({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return null;

  return (
    <details
      className="group brut mt-10"
      onToggle={(event) => {
        if (event.currentTarget.open) trackEvent('cta_click', 'work_more');
      }}
    >
      <summary className="mono flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-xs tracking-[0.12em] uppercase [&::-webkit-details-marker]:hidden">
        <span>
          More projects <span className="text-muted">({projects.length})</span>
        </span>
        <span aria-hidden="true" className="text-signal transition-transform group-open:rotate-45">
          +
        </span>
      </summary>

      <ul className="border-t-2 border-line">
        {projects.map((project) => {
          const href = project.liveUrl ?? project.repoUrl;
          return (
            <li
              key={project.slug}
              className="grid gap-2 border-b-2 border-line/30 p-5 last:border-b-0 md:grid-cols-[3rem_minmax(0,14rem)_minmax(0,1fr)_auto] md:items-baseline md:gap-6"
            >
              <span className="mono text-xs text-signal">{project.number}</span>
              <div>
                <h3 className="text-lg uppercase">{project.title}</h3>
                <p className="mono mt-1 text-xs text-muted">
                  {project.category} · {project.period}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-muted">{project.description}</p>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => trackEvent('project_click', project.slug)}
                  className="mono text-xs tracking-[0.12em] whitespace-nowrap uppercase hover:text-signal"
                >
                  {project.liveUrl ? 'Live' : 'Source'} <span aria-hidden="true">↗</span>
                  <span className="sr-only"> for {project.title}</span>
                </a>
              ) : (
                <span className="mono text-xs text-muted">Private</span>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/**
 * Desktop pins the featured projects and advances them sideways as the page scrolls, so the
 * headline work reads as one continuous pass rather than a wall of tiles. Narrow screens and
 * reduced-motion visitors get the same cards as an ordinary grid, which is the honest
 * degradation: nothing is hidden, only the choreography is dropped. Everything else sits in a
 * collapsed list underneath in both layouts.
 *
 * There is one `<section id="work">` whichever layout is active, so the scroll spy never loses
 * track of it when the breakpoint or motion preference changes.
 */
export function Work({ projects }: WorkProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const canPin = useMediaQuery('(min-width: 1024px)');
  const reduced = useReducedMotion();
  const pinned = canPin && !reduced;

  const featured = projects.filter((project) => project.featured);
  const lane = featured.length > 0 ? featured : projects;
  const more = featured.length > 0 ? projects.filter((project) => !project.featured) : [];

  // The lane is translated directly from a rAF-throttled scroll handler. Measured in pixels
  // rather than a percentage: a percentage translate resolves against the lane's own width,
  // which is many times the viewport, so it would overshoot wildly.
  useEffect(() => {
    if (!pinned) return;

    let frame = 0;
    let distance = 0;

    const measure = () => {
      const laneEl = laneRef.current;
      const viewport = viewportRef.current;
      if (!laneEl || !viewport) return;
      distance = Math.max(0, laneEl.scrollWidth - viewport.clientWidth);
    };

    const update = () => {
      frame = 0;
      const track = trackRef.current;
      const laneEl = laneRef.current;
      if (!track || !laneEl) return;
      const rect = track.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
      laneEl.style.transform = `translate3d(${-progress * distance}px, 0, 0)`;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
    };
  }, [pinned, lane.length]);

  return (
    <section
      id="work"
      className={pinned ? 'scroll-mt-20 pt-20 md:pt-28' : 'scroll-mt-20 py-20 md:py-28'}
    >
      <div className="container-page">
        <SectionHeader
          span="work.query"
          title="Selected work"
          description={
            pinned
              ? 'Systems I have designed, built, or kept running. Keep scrolling to move through them.'
              : 'Systems I have designed, built, or kept running.'
          }
        />

        {!pinned && (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              {lane.map((project, index) => (
                <Reveal key={project.slug} index={index}>
                  <ProjectCard project={project} />
                </Reveal>
              ))}
            </div>
            <MoreProjects projects={more} />
          </>
        )}
      </div>

      {pinned && (
        <>
          <div ref={trackRef} style={{ height: `${lane.length * 55}vh` }}>
            <div
              ref={viewportRef}
              className="sticky top-[4.5rem] flex h-[calc(100dvh-4.5rem)] items-center overflow-hidden"
            >
              <div ref={laneRef} className="flex gap-6 px-5 will-change-transform md:px-10">
                {lane.map((project) => (
                  <div
                    key={project.slug}
                    className="h-[min(32rem,74vh)] w-[min(29rem,78vw)] shrink-0"
                  >
                    <ProjectCard project={project} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="container-page pb-20 md:pb-28">
            <MoreProjects projects={more} />
          </div>
        </>
      )}
    </section>
  );
}
