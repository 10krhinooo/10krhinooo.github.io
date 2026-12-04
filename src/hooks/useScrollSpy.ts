import { useEffect, useState } from 'react';

/**
 * Tracks which section is currently in the reading position.
 *
 * The observer band is narrow and sits above centre, so a section becomes active as it settles
 * into view rather than the moment its top edge appears. The ids are joined into a key so the
 * observer is rebuilt when a section appears or leaves (Activity mounts only once live GitHub
 * data arrives), not on every render that passes a fresh array.
 */
export function useScrollSpy(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '');

  const key = ids.join('|');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.25, 0.5, 1] }
    );

    const elements = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [key]);

  return active;
}
