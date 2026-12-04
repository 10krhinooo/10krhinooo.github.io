import { Reveal } from '../ui/Reveal';
import { SectionHeader } from '../ui/SectionHeader';
import { Tag } from '../ui/Tag';
import type { SkillGroup } from '../../types';

interface SkillsProps {
  skills: SkillGroup[];
}

export function Skills({ skills }: SkillsProps) {
  // Spoken languages are not part of the technical stack, so they read as a footnote rather
  // than a seventh card competing with the tooling.
  const spoken = skills.find((group) => group.slug === 'spoken');
  const stack = skills.filter((group) => group.slug !== 'spoken');

  return (
    <section id="stack" className="scroll-mt-20 py-20 md:py-28">
      <div className="container-page">
        <SectionHeader
          span="stack.resolve"
          title="The stack"
          description="What I reach for, and what I have actually shipped with."
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stack.map((group, index) => (
            <Reveal key={group.slug} index={index}>
              <article className="brut brut-press flex h-full flex-col p-5">
                <h3 className="mb-4 flex items-baseline gap-2 text-lg uppercase">
                  <span className="mono text-xs font-normal text-signal">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {group.title}
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <li key={item}>
                      <Tag>{item}</Tag>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>

        {spoken && (
          <p className="mono mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-xs">
            <span className="label">{spoken.title}</span>
            {spoken.items.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
