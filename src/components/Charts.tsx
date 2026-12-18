import React, { useState } from 'react';

interface TrendPoint {
  id: string;
  label: string;
  accuracy: number;
  subject: string;
  correct: number;
  wrong: number;
}

export const ScoreTrendLineChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) return null;

  const width = 460;
  const height = 200;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.map((d, idx) => {
    const x =
      data.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + ((100 - d.accuracy) / 100) * plotH;
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`
      : '';

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible"
        role="img"
        aria-label="Line chart tracking quiz scores over time"
      >
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="scoreLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + ((100 - tick) / 100) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1E293B"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#scoreAreaGrad)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#scoreLineGrad)"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => (
          <g
            key={p.id}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 6.5 : 4.5}
              fill="#0B1120"
              stroke="#22D3EE"
              strokeWidth="2.5"
            />
            <text
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="mt-1 flex items-center justify-between text-xs text-slate-300 bg-[#0B1120] border border-slate-700 rounded-lg px-3 py-1.5">
          <span className="font-medium text-white truncate">
            {points[hoveredIdx].label} · {points[hoveredIdx].subject}
          </span>
          <span className="font-mono font-semibold text-cyan-300 tabular-nums shrink-0">
            {points[hoveredIdx].accuracy}% accuracy
          </span>
        </div>
      )}
    </div>
  );
};

export const AnswerComparisonBarChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  if (data.length === 0) return null;

  const recent = data.slice(-6);
  const maxVal = Math.max(4, ...recent.map((d) => Math.max(d.correct, d.wrong)));

  const width = 460;
  const height = 200;
  const padLeft = 30;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / recent.length;
  const barW = Math.min(18, groupW * 0.28);

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 overflow-visible"
        role="img"
        aria-label="Bar chart comparing correct and incorrect answers across quizzes"
      >
        {[0, Math.ceil(maxVal / 2), maxVal].map((tick) => {
          const y = padTop + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1E293B"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {recent.map((d, idx) => {
          const cx = padLeft + idx * groupW + groupW / 2;
          const correctH = (d.correct / maxVal) * plotH;
          const wrongH = (d.wrong / maxVal) * plotH;
          return (
            <g key={d.id}>
              <rect
                x={cx - barW - 2}
                y={padTop + plotH - correctH}
                width={barW}
                height={Math.max(2, correctH)}
                rx={4}
                fill="#10B981"
              />
              <rect
                x={cx + 2}
                y={padTop + plotH - wrongH}
                width={barW}
                height={Math.max(2, wrongH)}
                rx={4}
                fill="#F97316"
              />
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center gap-5 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
          <span>Correct Answers</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" aria-hidden="true" />
          <span>Incorrect Answers</span>
        </span>
      </div>
    </div>
  );
};

export const OutcomeDistributionPieChart: React.FC<{
  correct: number;
  wrong: number;
  unanswered: number;
}> = ({ correct, wrong, unanswered }) => {
  const total = correct + wrong + unanswered;
  if (total === 0) return null;

  const pctCorrect = Math.round((correct / total) * 100);
  const pctWrong = Math.round((wrong / total) * 100);
  const pctUnanswered = Math.max(0, 100 - pctCorrect - pctWrong);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segCorrect = (correct / total) * circumference;
  const segWrong = (wrong / total) * circumference;
  const segUnanswered = (unanswered / total) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label="Pie chart of correct, wrong, and unanswered percentages"
        >
          <circle cx="70" cy="70" r={radius} fill="transparent" stroke="#1E293B" strokeWidth="18" />
          {correct > 0 && (
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#10B981"
              strokeWidth="18"
              strokeDasharray={`${segCorrect} ${circumference}`}
              strokeDashoffset={0}
            />
          )}
          {wrong > 0 && (
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#EF4444"
              strokeWidth="18"
              strokeDasharray={`${segWrong} ${circumference}`}
              strokeDashoffset={-segCorrect}
            />
          )}
          {unanswered > 0 && (
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#64748B"
              strokeWidth="18"
              strokeDasharray={`${segUnanswered} ${circumference}`}
              strokeDashoffset={-(segCorrect + segWrong)}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xl font-bold text-white tabular-nums">
            {pctCorrect}%
          </span>
          <span className="text-[11px] text-slate-400">Correct</span>
        </div>
      </div>

      <dl className="flex-1 w-full space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <dt className="flex items-center gap-2 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
            <span>Correct</span>
          </dt>
          <dd className="font-mono text-xs font-semibold text-white tabular-nums">
            {correct} ({pctCorrect}%)
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="flex items-center gap-2 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-500" aria-hidden="true" />
            <span>Wrong</span>
          </dt>
          <dd className="font-mono text-xs font-semibold text-white tabular-nums">
            {wrong} ({pctWrong}%)
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="flex items-center gap-2 text-slate-300">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-500" aria-hidden="true" />
            <span>Unanswered</span>
          </dt>
          <dd className="font-mono text-xs font-semibold text-white tabular-nums">
            {unanswered} ({pctUnanswered}%)
          </dd>
        </div>
      </dl>
    </div>
  );
};

export const SubjectPerformanceChart: React.FC<{
  data: Array<{ subject: string; averageAccuracy: number; quizCount: number }>;
}> = ({ data }) => {
  if (data.length === 0) return null;

  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.subject} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-200 truncate pr-3">{item.subject}</span>
            <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
              <strong className="text-cyan-300">{item.averageAccuracy}%</strong> ·{' '}
              {item.quizCount} {item.quizCount === 1 ? 'quiz' : 'quizzes'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#0B1120] border border-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-300"
              style={{ width: `${item.averageAccuracy}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
