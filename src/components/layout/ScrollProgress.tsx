/** Driven entirely by the `.scroll-progress` scroll timeline in index.css. */
export function ScrollProgress() {
  return (
    <div
      className="scroll-progress fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-signal"
      aria-hidden="true"
    />
  );
}
