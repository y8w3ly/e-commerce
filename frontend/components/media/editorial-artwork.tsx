import { ProductArtwork } from '@/lib/types';
import { cn } from '@/lib/utils';

function silhouetteShape(type: ProductArtwork['silhouette']) {
  switch (type) {
    case 'blazer':
      return 'polygon(28% 0%, 72% 0%, 82% 18%, 78% 100%, 22% 100%, 18% 18%)';
    case 'tee':
      return 'polygon(24% 10%, 40% 0%, 60% 0%, 76% 10%, 88% 28%, 72% 32%, 70% 100%, 30% 100%, 28% 32%, 12% 28%)';
    case 'dress':
      return 'polygon(40% 0%, 60% 0%, 65% 18%, 75% 100%, 25% 100%, 35% 18%)';
    case 'trouser':
      return 'polygon(35% 0%, 65% 0%, 72% 100%, 54% 100%, 50% 42%, 46% 100%, 28% 100%)';
    case 'skirt':
      return 'polygon(35% 0%, 65% 0%, 84% 100%, 16% 100%)';
    case 'coat':
      return 'polygon(26% 0%, 74% 0%, 80% 16%, 84% 100%, 16% 100%, 20% 16%)';
    case 'active':
      return 'polygon(34% 0%, 66% 0%, 78% 18%, 68% 100%, 54% 100%, 50% 48%, 46% 100%, 32% 100%, 22% 18%)';
    case 'intimates':
      return 'polygon(38% 0%, 62% 0%, 74% 26%, 70% 100%, 30% 100%, 26% 26%)';
  }
}

export function EditorialArtwork({
  artwork,
  label,
  className,
  framed = false,
  showLabel = true
}: {
  artwork: ProductArtwork;
  label: string;
  className?: string;
  framed?: boolean;
  showLabel?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[26px] border border-white/30 bg-white/50 shadow-card',
        framed && 'rounded-panel border-charcoal/10',
        className
      )}
      style={{
        background: `linear-gradient(145deg, ${artwork.tone}, #fbf7f1)`
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(255,255,255,0.82),transparent_28%),radial-gradient(circle_at_80%_18%,rgba(183,110,121,0.18),transparent_20%),linear-gradient(180deg,transparent,rgba(255,255,255,0.42))]" />
      <div className="absolute -left-8 bottom-10 h-36 w-36 rounded-full bg-white/35 blur-3xl" />
      {showLabel ? (
        <div className="absolute right-4 top-4 text-[10px] uppercase tracking-[0.24em] text-charcoal/45">{label}</div>
      ) : null}
      <div className="absolute inset-x-[18%] top-[12%] bottom-[12%] rounded-[35%] bg-white/40 blur-md" />
      <div
        className="absolute inset-x-[22%] top-[10%] bottom-[10%]"
        style={{
          background: `linear-gradient(180deg, ${artwork.accent}, #f7f3ec 85%)`,
          clipPath: silhouetteShape(artwork.silhouette),
          boxShadow: '0 30px 60px rgba(63, 39, 32, 0.18)'
        }}
      />
      <div className="absolute inset-x-[30%] top-[18%] h-[18%] rounded-full bg-white/18 blur-md" />
    </div>
  );
}
