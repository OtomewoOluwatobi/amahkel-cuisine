/* eslint-disable @next/next/no-img-element */
import { BowlIcon } from "./icons";

export function DishImage({ src, name, className = "" }: { src: string | null | undefined; name: string; className?: string }) {
  if (src) return <img src={src} alt={name} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  return (
    <div className={`grid h-full w-full place-items-center bg-brand-50 ${className}`} aria-hidden>
      <div className="flex flex-col items-center gap-2 px-4 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand-700 shadow-sm">
          <BowlIcon width={24} height={24} />
        </span>
        {name && <span className="text-sm font-medium text-brand-800">{name}</span>}
      </div>
    </div>
  );
}
