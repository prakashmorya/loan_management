import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

const COLORS = {
  pending: '#F59E0B',
  in_review: '#3B82F6',
  approved: '#10B981',
  rejected: '#EF4444',
  disbursed: '#8B5CF6',
  closed: '#6B7280',
}

export default function StatusPieChart({ data }) {
  const chartData = data
    ? Object.entries(data)
        .filter(([, value]) => Number(value) > 0)
        .map(([name, value]) => ({
          name: name.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
          value: Number(value),
        }))
    : []

  if (chartData.length === 0) {
    return <div className="flex items-center justify-center h-64 text-gray-400">No data available</div>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={5}
          dataKey="value"
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={COLORS[entry.name.toLowerCase().replace(' ', '_')] || '#6B7280'} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: '#1E293B',
            border: 'none',
            borderRadius: '8px',
            color: '#fff',
          }}
          itemStyle={{ color: '#fff' }}
          labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
          cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
        />
        <Legend
          verticalAlign="bottom"
          height={36}
          formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
