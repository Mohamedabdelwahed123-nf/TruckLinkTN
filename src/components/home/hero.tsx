import Image from "next/image";
import { WordsPullUp } from "../motion/words-pull-up";
import { SearchForm } from "../trip/search-form";

const HEADLIGHTS = [
  { top: "61%", width: "26vw", time: "7s", delay: "0s" },
  { top: "66%", width: "38vw", time: "5.5s", delay: "-3s" },
  { top: "72%", width: "30vw", time: "9s", delay: "-6s" },
] as const;

export function Hero() {
  return (
    <section className="relative isolate -mt-16 flex min-h-dvh flex-col overflow-hidden pt-24 sm:pt-28">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Image
          src="/images/camion-route.webp"
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="animate-kenburns object-cover object-[60%_center]"
        />
        {HEADLIGHTS.map(({ top, width, time, delay }) => (
          <span
            key={top}
            className="absolute left-0 h-0.5 animate-headlight rounded-full bg-linear-to-r from-transparent to-amber blur-[1px] motion-reduce:hidden"
            style={{ top, width, "--headlight-time": time, animationDelay: delay } as React.CSSProperties}
          />
        ))}
        <div className="grain absolute inset-0 opacity-50 mix-blend-overlay" />
        <div className="absolute inset-0 bg-linear-to-b from-black/60 via-transparent via-45% to-black to-92%" />
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-8 sm:px-8 sm:pb-10">
        <h1>
          <WordsPullUp text="TruckGo" className="text-[23vw] font-medium leading-[0.85] tracking-[-0.07em] lg:text-[min(17rem,34dvh,23vw)]" />
          <span className="sr-only">, le transport routier en Tunisie</span>
        </h1>
        <p className="mb-6 mt-auto max-w-3xl pt-10 text-lg sm:text-xl">
          Des camions traversent déjà la Tunisie avec de la place à bord. Réservez la vôtre et négociez le prix avec le chauffeur.
        </p>
        <SearchForm compact className="backdrop-blur-md" />
      </div>
    </section>
  );
}
