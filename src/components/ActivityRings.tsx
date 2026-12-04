"use client";

import React from "react";
import { motion } from "framer-motion";

interface ActivityRingsProps {
  salah: number;
  ilm: number;
  dhikr: number;
  size?: number;
}

export function ActivityRings({ salah, ilm, dhikr, size = 128 }: ActivityRingsProps) {
  const safeSize = Number.isFinite(size) && size >= 40 ? size : 128;
  const center = safeSize / 2;
  const strokeWidth = Math.max(4, Math.round(safeSize * 0.085));
  const gap = Math.max(2, Math.round(strokeWidth * 0.35));
  const step = strokeWidth + gap;
  const r1 = Math.max(4, center - strokeWidth / 2 - 2);
  const r2 = Math.max(3, r1 - step);
  const r3 = Math.max(2, r2 - step);

  const safeSalah = Number.isFinite(salah) ? Math.max(0, Math.min(100, Math.round(salah))) : 0;
  const safeIlm = Number.isFinite(ilm) ? Math.max(0, Math.min(100, Math.round(ilm))) : 0;
  const safeDhikr = Number.isFinite(dhikr) ? Math.max(0, Math.min(100, Math.round(dhikr))) : 0;

  const ring = (radius: number, pct: number, color: string, delay: number) => {
    const circ = 2 * Math.PI * radius;
    const clamped = Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0;
    const offset = circ - (clamped / 100) * circ;
    return (
      <>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeOpacity={0.18}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ type: "spring", stiffness: 380, damping: 32, delay }}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </>
    );
  };

  return (
    <svg
      width={safeSize}
      height={safeSize}
      viewBox={`0 0 ${safeSize} ${safeSize}`}
      className="shrink-0"
      role="img"
      aria-label={`Daily activity rings: Salah ${safeSalah}%, Ilm ${safeIlm}%, Dhikr ${safeDhikr}%`}
    >
      {ring(r1, safeSalah, "#10B981", 0.05)}
      {ring(r2, safeIlm, "#0EA5E9", 0.12)}
      {ring(r3, safeDhikr, "#F59E0B", 0.18)}
    </svg>
  );
}
