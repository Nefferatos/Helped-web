import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type ChartMonth = {
  key: string;
  month: string;
  "Public Maids": number;
  "Hidden Maids": number;
  Applicants: number;
  Enquiries: number;
  Contracts: number;
};

type Props = {
  chartData: ChartMonth[];
  series: Array<[string, string, string]>;
  fillId: Record<string, string>;
  chartSummary: string;
};

export default function ActivityChart({ chartData, series, fillId, chartSummary }: Props) {
  return (
    <div className="dash-chart" role="img" aria-label={`Agency activity over the last six months — ${chartSummary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <defs>
            {series.map(([label, color]) => {
              const id = fillId[label];
              return (
                <linearGradient key={id} id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                  <stop offset="90%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid stroke="#cbd5e1" vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 16, fill: "#000" }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 16, fill: "#000" }} />
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #d1d5db", fontSize: 16, color: "#000" }} />
          {series.map(([label, color, dash]) => (
            <Area key={label} type="monotone" dataKey={label} stroke={color} fill={`url(#fill-${fillId[label]})`} strokeWidth={3} strokeDasharray={dash || undefined} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
