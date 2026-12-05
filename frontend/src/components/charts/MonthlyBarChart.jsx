import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function MonthlyBarChart({ data }) {
  if (!data || data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-gray-400">No data available</div>
  }

  const chartData = [...data].reverse()

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
        <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
        <YAxis tick={{ fontSize: 11, fill: 'var(--chart-axis)' }} />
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
          formatter={(value) => [`₹${(value / 100000).toFixed(1)}L`, 'Amount']}
        />
        <Bar dataKey="amount" fill="#F97316" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
