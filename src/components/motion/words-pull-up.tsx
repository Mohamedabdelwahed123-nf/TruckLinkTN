"use client";

import { m } from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

interface WordsPullUpProps {
  readonly text: string;
  readonly className?: string;
}

export function WordsPullUp({ text, className }: WordsPullUpProps) {
  return (
    <span className={cn("inline-flex flex-wrap gap-x-[0.25em]", className)}>
      {text.split(" ").map((word, index) => (
        <m.span
          key={`${word}-${index}`}
          className="inline-block"
          initial={{ y: 24, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: index * 0.08, ease: EASE }}
        >
          {word}
        </m.span>
      ))}
    </span>
  );
}
