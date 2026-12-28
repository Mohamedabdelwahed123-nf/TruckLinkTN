"use client";

import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";

/** Loads only the animation features in use, and follows the visitor's reduced-motion setting. */
export function MotionProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
