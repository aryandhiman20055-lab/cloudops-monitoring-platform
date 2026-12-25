import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

function MonitoringChart({ data }) {
  return (
    <div className="chart-card">
      <h2>Infrastructure Monitoring</h2>
      <p>CPU, Memory and Disk Usage (%) – Live API Data</p>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="time" stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" domain={[0, 100]} />
          <Tooltip />
          <Legend />

          <Line
            type="monotone"
            dataKey="cpu"
            stroke="#38bdf8"
            strokeWidth={3}
          />

          <Line
            type="monotone"
            dataKey="memory"
            stroke="#a78bfa"
            strokeWidth={3}
          />

          <Line
            type="monotone"
            dataKey="disk"
            stroke="#34d399"
            strokeWidth={3}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default MonitoringChart
