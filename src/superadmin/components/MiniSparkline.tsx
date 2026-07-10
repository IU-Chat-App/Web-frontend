import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

interface Props {
  color: string;
  seed?: number;
  trend?: 'up' | 'down' | 'flat';
}

function generatePoints(seed: number, trend: 'up' | 'down' | 'flat') {
  const points = [];
  let value = 20 + (seed % 30);
  for (let i = 0; i < 8; i++) {
    const drift = trend === 'up' ? 2 : trend === 'down' ? -2 : 0;
    value = Math.max(5, Math.min(95, value + drift + ((seed + i * 7) % 11) - 5));
    points.push({ i, v: value });
  }
  return points;
}

export default function MiniSparkline({ color, seed = 42, trend = 'up' }: Props) {
  const data = useMemo(() => generatePoints(seed, trend), [seed, trend]);
  const gradientId = `spark-${seed}-${color.replace('#', '')}`;

  return (
    <div className="w-20 h-10 flex-shrink-0 opacity-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            isAnimationActive
            animationDuration={1200}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
