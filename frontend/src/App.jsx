
import { useState, useEffect } from 'react'
import axios from 'axios'
import MonitoringChart from './components/MonitoringChart'
import './App.css'

const API = 'http://localhost:8000'

function formatDate(value) {
  if (!value) return '--'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '--'
    : date.toLocaleString()
}

function App() {
  const [metrics, setMetrics] = useState([])
  const [apiStatus, setApiStatus] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [alertStatus, setAlertStatus] = useState(false)
  const [alertHistory, setAlertHistory] = useState([])
  const [historyFilter, setHistoryFilter] = useState('All')
  const [serverStatus, setServerStatus] = useState(null)

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const response = await axios.get(`${API}/api/metrics`)
        setMetrics(prev => [...prev, response.data].slice(-20))
        setApiStatus(true)
        setLastUpdated(new Date())
      } catch (error) {
        setApiStatus(false)
        console.error('Metrics fetch failed:', error)
      }

      try {
        const response = await axios.get(`${API}/api/alerts`)
        setAlerts(response.data.alerts || [])
        setAlertStatus(true)
      } catch (error) {
        setAlertStatus(false)
        console.error('Alerts fetch failed:', error)
      }

      try {
        const response = await axios.get(`${API}/api/alerts/history`)
        setAlertHistory(response.data.history || [])
      } catch (error) {
        console.error('Alert history fetch failed:', error)
      }

      try {
        const response = await axios.get(`${API}/api/server/status`)
        setServerStatus(response.data)
      } catch (error) {
        setServerStatus(null)
        console.error('Server status fetch failed:', error)
      }
    }

    fetchAllData()

    const interval = setInterval(fetchAllData, 5000)

    return () => clearInterval(interval)
  }, [])

  const latestMetric = metrics[metrics.length - 1]

  const filteredHistory = alertHistory.filter(event => {
    if (historyFilter === 'All') return true
    if (historyFilter === 'Critical') return event.severity === 'Critical'
    if (historyFilter === 'Resolved') return event.status === 'Resolved'
    return event.metric === historyFilter
  })

  const criticalCount = alertHistory.filter(
    event => event.severity === 'Critical'
  ).length

  const resolvedCount = alertHistory.filter(
    event => event.status === 'Resolved'
  ).length

  const activeCount = alerts.length

  const summaryCards = [
    { title: 'Total Events', value: alertHistory.length, color: '#38bdf8' },
    { title: 'Critical Events', value: criticalCount, color: '#f87171' },
    { title: 'Resolved Events', value: resolvedCount, color: '#6ee7b7' },
    { title: 'Active Alerts', value: activeCount, color: '#fbbf24' }
  ]

  const metricCards = [
    { title: 'CPU Usage', value: latestMetric?.cpu, label: 'Live CPU utilization' },
    { title: 'Memory Usage', value: latestMetric?.memory, label: 'Live RAM utilization' },
    { title: 'Disk Usage', value: latestMetric?.disk, label: 'Live disk utilization' }
  ]

  const historyFilters = ['All', 'Critical', 'Resolved', 'CPU', 'Memory', 'Disk']

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>☁ CloudOps</h2>
        <nav>
          <a className="active" href="/">Dashboard</a>
          <a href="#">Servers</a>
          <a href="#">Monitoring</a>
          <a href="#">Alerts</a>
          <a href="#">Settings</a>
        </nav>
      </aside>

      <main className="main-content">
        <header className="navbar">
          <h2>Dashboard Overview</h2>
          <span>Admin</span>
        </header>

        <section className="welcome">
          <h1>Welcome to CloudOps</h1>
          <p>Monitor and manage your cloud infrastructure.</p>
          <p>Backend Status: {apiStatus ? 'Connected' : 'Disconnected'}</p>
          <p>
            Last Updated: {lastUpdated
              ? lastUpdated.toLocaleTimeString()
              : 'Waiting for data...'}
          </p>
        </section>

        {/* LIVE METRICS */}

        <section className="metrics">
          {metricCards.map(item => (
            <div className="metric-card" key={item.title}>
              <h3>{item.title}</h3>
              <h1>{item.value != null ? `${item.value}%` : '--'}</h1>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, Math.max(0, item.value ?? 0))}%`
                  }}
                />
              </div>
              <p>{item.label}</p>
            </div>
          ))}

          <div className="metric-card">
            <h3>Server Status</h3>
            <h1 style={{
              color: serverStatus?.server_status === 'Online'
                ? '#6ee7b7' : '#f87171'
            }}>
              {serverStatus?.server_status || 'Checking...'}
            </h1>
            <p>CloudOps Server</p>
          </div>
        </section>

        {/* SERVER HEALTH & UPTIME */}

        <section style={panelStyle}>
          <h2 style={{ marginBottom: '20px' }}>Server Health & Uptime</h2>

          <div style={summaryGridStyle}>
            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Server Health</h3>
              <h1 style={{
                color: serverStatus?.server_status === 'Online'
                  ? '#6ee7b7' : '#f87171',
                fontSize: '28px'
              }}>
                {serverStatus?.server_status || 'Unavailable'}
              </h1>
            </div>

            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Server Uptime</h3>
              <h2 style={{ color: '#38bdf8', marginTop: '10px' }}>
                {serverStatus?.uptime || '--'}
              </h2>
            </div>

            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Last Health Check</h3>
              <p style={{ marginTop: '12px', color: '#f8fafc' }}>
                {formatDate(
                  serverStatus?.last_health_check ||
                  serverStatus?.timestamp ||
                  serverStatus?.boot_time
                )}
              </p>
            </div>

            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Server CPU</h3>
              <h2 style={{ color: '#fbbf24', marginTop: '10px' }}>
                {serverStatus?.cpu != null
                  ? `${serverStatus.cpu}%` : '--'}
              </h2>
            </div>

            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Server Memory</h3>
              <h2 style={{ color: '#38bdf8', marginTop: '10px' }}>
                {serverStatus?.memory != null
                  ? `${serverStatus.memory}%` : '--'}
              </h2>
            </div>

            <div style={summaryCardStyle}>
              <h3 style={{ color: '#94a3b8' }}>Server Disk</h3>
              <h2 style={{ color: '#6ee7b7', marginTop: '10px' }}>
                {serverStatus?.disk != null
                  ? `${serverStatus.disk}%` : '--'}
              </h2>
            </div>
          </div>
        </section>

        {/* ALERT SUMMARY */}

        <section style={panelStyle}>
          <h2 style={{ marginBottom: '20px' }}>Alert Summary</h2>
          <div style={summaryGridStyle}>
            {summaryCards.map(card => (
              <div key={card.title} style={summaryCardStyle}>
                <h3 style={{ color: '#94a3b8' }}>{card.title}</h3>
                <h1 style={{ color: card.color, fontSize: '32px' }}>
                  {card.value}
                </h1>
              </div>
            ))}
          </div>
        </section>

        {/* SYSTEM ALERTS */}

        <section style={panelStyle}>
          <h2 style={{ marginBottom: '20px' }}>System Alerts</h2>

          {!alertStatus ? (
            <p style={{ color: '#f87171' }}>Unable to fetch alerts.</p>
          ) : alerts.length === 0 ? (
            <div style={normalStyle}>
              <h3>✓ All Systems Normal</h3>
              <p>No active alerts. All metrics are below 80%.</p>
            </div>
          ) : (
            alerts.map((alert, index) => (
              <div style={criticalStyle} key={index}>
                <h3>⚠ {alert.severity || alert.type} Alert: {alert.metric}</h3>
                <p>{alert.message}</p>
                <p>Current Usage: {alert.value}%</p>
              </div>
            ))
          )}
        </section>

        {/* MONITORING CHART */}

        <section className="monitoring-section">
          <MonitoringChart data={metrics} />
        </section>

        {/* ALERT HISTORY */}

        <section style={panelStyle}>
          <h2 style={{ marginBottom: '20px' }}>Alert History</h2>

          <div style={filterContainerStyle}>
            {historyFilters.map(filter => (
              <button
                key={filter}
                onClick={() => setHistoryFilter(filter)}
                style={{
                  ...filterButtonStyle,
                  background: historyFilter === filter ? '#2563eb' : '#334155'
                }}
              >
                {filter}
              </button>
            ))}
          </div>

          <p style={{ marginBottom: '15px', color: '#94a3b8' }}>
            Total Events: {filteredHistory.length}
          </p>

          {filteredHistory.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No events found for this filter.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr>
                    {['Metric', 'Value', 'Type', 'Status', 'Message', 'Time'].map(
                      heading => (
                        <th key={heading} style={tableCellStyle}>{heading}</th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((event, index) => (
                    <tr key={event.id ?? `${event.created_at}-${index}`}>
                      <td style={tableCellStyle}>{event.metric}</td>
                      <td style={tableCellStyle}>{event.value}%</td>
                      <td style={tableCellStyle}>
                        {event.severity || event.type || '--'}
                      </td>
                      <td style={{
                        ...tableCellStyle,
                        color: event.status === 'Triggered' ? '#f87171' : '#6ee7b7'
                      }}>
                        {event.status}
                      </td>
                      <td style={tableCellStyle}>{event.message}</td>
                      <td style={tableCellStyle}>
                        {formatDate(event.created_at || event.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

const panelStyle = {
  background: '#1e293b',
  padding: '24px',
  borderRadius: '12px',
  marginTop: '25px',
  color: '#f8fafc'
}

const summaryGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '15px'
}

const summaryCardStyle = {
  background: '#0f172a',
  padding: '20px',
  borderRadius: '10px'
}

const normalStyle = {
  background: '#064e3b',
  padding: '16px',
  borderRadius: '8px',
  color: '#6ee7b7'
}

const criticalStyle = {
  background: '#7f1d1d',
  padding: '16px',
  borderRadius: '8px',
  marginBottom: '12px',
  color: '#fecaca'
}

const filterContainerStyle = {
  display: 'flex',
  gap: '10px',
  flexWrap: 'wrap',
  marginBottom: '20px'
}

const filterButtonStyle = {
  padding: '9px 16px',
  borderRadius: '6px',
  border: 'none',
  cursor: 'pointer',
  color: '#fff',
  fontWeight: '600'
}

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'left'
}

const tableCellStyle = {
  padding: '12px',
  borderBottom: '1px solid #334155',
  whiteSpace: 'nowrap'
}

export default App
