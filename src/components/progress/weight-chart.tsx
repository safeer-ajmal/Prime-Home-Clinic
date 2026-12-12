"use client";

import React from "react";
import { formatDate } from "@/lib/utils";

interface Point {
  id: string;
  weightKg: number;
  recordedAt: string | Date;
}

export function WeightChart({
  logs,
  targetWeightKg,
}: {
  logs: Point[];
  targetWeightKg?: number | null;
}) {
  if (logs.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed bg-slate-50 text-sm text-slate-500">
        Log your first weight entry to visualize your progress trend.
      </div>
    );
  }

  const sorted = [...logs].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const weights = sorted.map((l) => l.weightKg);
  if (targetWeightKg) weights.push(targetWeightKg);

  const minVal = Math.floor(Math.min(...weights) - 2);
  const maxVal = Math.ceil(Math.max(...weights) + 2);
  const range = Math.max(maxVal - minVal, 1);

  const width = 640;
  const height = 220;
  const padX = 42;
  const padY = 24;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const getX = (index: number) =>
    sorted.length === 1 ? padX + chartW / 2 : padX + (index / (sorted.length - 1)) * chartW;
  const getY = (val: number) => padY + ((maxVal - val) / range) * chartH;

  const points = sorted.map((item, idx) => ({
    x: getX(idx),
    y: getY(item.weightKg),
    item,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${height - padY} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(" L ")} L ${points[points.length - 1].x},${height - padY} Z`
      : "";

  const targetY = targetWeightKg ? getY(targetWeightKg) : null;

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-white p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full" role="img" aria-label="Weight history chart">
        <defs>
          <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
          const y = padY + step * chartH;
          const labelVal = (maxVal - step * range).toFixed(0);
          return (
            <g key={step}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {/* Target line */}
        {targetY !== null && targetWeightKg && (
          <g>
            <line
              x1={padX}
              y1={targetY}
              x2={width - padX}
              y2={targetY}
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={width - padX}
              y={targetY - 6}
              textAnchor="end"
              className="fill-emerald-600 text-[10px] font-semibold"
            >
              Goal: {targetWeightKg} kg
            </text>
          </g>
        )}

        {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {points.map((p) => (
          <g key={p.item.id}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#ffffff" stroke="#0284c7" strokeWidth="2.5" />
            <title>
              {p.item.weightKg} kg on {formatDate(p.item.recordedAt)}
            </title>
          </g>
        ))}

        {/* First and last date labels */}
        <text x={points[0].x} y={height - 4} textAnchor="start" className="fill-slate-400 text-[10px]">
          {formatDate(points[0].item.recordedAt)}
        </text>
        {points.length > 1 && (
          <text
            x={points[points.length - 1].x}
            y={height - 4}
            textAnchor="end"
            className="fill-slate-400 text-[10px]"
          >
            {formatDate(points[points.length - 1].item.recordedAt)}
          </text>
        )}
      </svg>
    </div>
  );
}
