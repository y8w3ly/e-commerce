export function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-xs uppercase tracking-[0.32em] text-charcoal/50">{eyebrow}</p>
      <h2 className="text-3xl font-medium tracking-tight text-charcoal md:text-5xl">{title}</h2>
      {body ? <p className="text-sm leading-7 text-charcoal/70 md:text-base">{body}</p> : null}
    </div>
  );
}
