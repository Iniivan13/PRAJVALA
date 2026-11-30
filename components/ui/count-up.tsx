"use client";

import { useEffect, useRef, useState } from "react";
import { formatMetricValue, type MetricFormat } from "@/lib/utils";

interface CountUpProps {
  value: number;
  format?: MetricFormat;
  decimals?: number;
  duration?: number;
  className?: string;
  prefix?: string;
  suffix?: string;
  /**
   * Animasi dimatikan secara default. Nilai finansial tidak boleh pernah
   * dirender sebagai 0 saat SSR/hydration.
   */
  animate?: boolean;
}

/**
 * Angka metrik yang aman untuk SSR.
 *
 * Render pertama selalu memakai nilai final. Jika `animate` diaktifkan, animasi
 * dimulai dari 90% nilai (bukan 0) agar tidak pernah menampilkan angka palsu.
 */
export function CountUp({
  value,
  format = "number",
  decimals,
  duration = 700,
  className,
  prefix = "",
  suffix = "",
  animate = false,
}: CountUpProps) {
  const [display, setDisplay] = useState(value);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!animate) {
      setDisplay(value);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    const startValue = value === 0 ? 0 : value * 0.9;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startValue + (value - startValue) * eased);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      }
    };

    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [value, duration, animate]);

  const finalLabel = `${prefix}${formatMetricValue(
    value,
    format,
    decimals,
    suffix,
  )}`;

  return (
    <span className={className} aria-label={finalLabel}>
      <span aria-hidden="true" className="tabular">
        {prefix}
        {formatMetricValue(display, format, decimals, suffix)}
      </span>
    </span>
  );
}
