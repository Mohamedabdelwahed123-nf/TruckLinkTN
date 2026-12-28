import { cn } from "@/lib/utils";

interface Shape {
  readonly className: string;
  readonly tint: string;
  readonly rotate: number;
  readonly delay: string;
}

const SHAPES: readonly Shape[] = [
  { className: "left-[-8%] top-[12%] h-32 w-[36rem]", tint: "from-amber/20", rotate: 12, delay: "0s" },
  { className: "right-[-6%] bottom-[8%] h-28 w-[30rem]", tint: "from-cream/15", rotate: -15, delay: "-4s" },
  { className: "left-[8%] bottom-[4%] h-20 w-72", tint: "from-bad/15", rotate: -8, delay: "-7s" },
  { className: "right-[16%] top-[8%] h-14 w-52", tint: "from-amber/15", rotate: 20, delay: "-2s" },
];

/** Long rounded beams, drifting like headlights seen through mist. */
export function FloatingShapes({ className }: Readonly<{ className?: string }>) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {SHAPES.map(({ className: shape, tint, rotate, delay }) => (
        <div key={shape} className={cn("absolute", shape)} style={{ rotate: `${rotate}deg` }}>
          <div
            className={cn("size-full animate-drift rounded-full border border-cream/10 bg-linear-to-r to-transparent", tint)}
            style={{ animationDelay: delay }}
          />
        </div>
      ))}
    </div>
  );
}
