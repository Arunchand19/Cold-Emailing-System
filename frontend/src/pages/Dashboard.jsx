import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { Users, Mail, Send, MessageSquare, TrendingUp, Compass, ArrowRight } from 'lucide-react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { getMatchScoreBand, MATCH_SCORE_BANDS } from '../utils/matchScore'

const STATUS_COLORS = {
  recommended: '#7155e8', drafted: '#9562d6', sent: '#2586a8',
  responded: '#238565', interested: '#cb8b27', rejected: '#d34a59'
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [outreach, setOutreach] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/stats').then(r => setStats(r.data))
    api.get('/outreach').then(r => setOutreach(r.data))
    api.get('/recommendations').then(r => setRecommendations(r.data))
  }, [])

  const statusData = stats ? Object.entries(STATUS_COLORS).map(([key, color]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value: stats[key] || 0,
    fill: color
  })).filter(d => d.value > 0) : []

  const barData = recommendations.slice(0, 8).map(item => ({
    name: item.startup_name.slice(0, 10),
    score: item.match_score
  }))
  const scoreValues = barData.map(item => Number(item.score)).filter(Number.isFinite)
  const minimumScore = scoreValues.length ? Math.min(...scoreValues) : 0
  const maximumScore = scoreValues.length ? Math.max(...scoreValues) : 100
  let scoreAxisMinimum = Math.max(0, Math.floor((minimumScore - 10) / 10) * 10)
  let scoreAxisMaximum = Math.min(100, Math.ceil((maximumScore + 10) / 10) * 10)
  if (scoreAxisMaximum - scoreAxisMinimum < 20) {
    scoreAxisMinimum = Math.max(0, Math.min(80, Math.floor(((minimumScore + maximumScore) / 2 - 10) / 10) * 10))
    scoreAxisMaximum = scoreAxisMinimum + 20
  }

  const cards = [
    { label: 'Total Founders', value: stats?.total_founders || 0, icon: Users, color: 'text-brand-400', bg: 'bg-brand-600/10' },
    { label: 'Drafted', value: stats?.drafted || 0, icon: Mail, color: 'text-purple-400', bg: 'bg-purple-600/10' },
    { label: 'Sent', value: stats?.sent || 0, icon: Send, color: 'text-cyan-400', bg: 'bg-cyan-600/10' },
    { label: 'Responses', value: stats?.responded || 0, icon: MessageSquare, color: 'text-green-400', bg: 'bg-green-600/10' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-slate-400 text-sm mt-1">Here's your outreach overview</p>
        </div>
        <button onClick={() => navigate('/discover')}
          className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium transition-colors">
          <Compass size={16} /> Discover Founders
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, bg }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="glass rounded-2xl p-5">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon size={20} className={color} />
            </div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-xs text-slate-400 mt-1">{label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Pie chart */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp size={16} className="text-brand-400" /> Outreach Status</h3>
          {statusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                    {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#ffffff', color: '#20263a', border: '1px solid #e3e6ee', borderRadius: 10, fontSize: 12, boxShadow: '0 8px 24px #17203312' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-2">
                {statusData.map(d => (
                  <span key={d.name} className="flex items-center gap-1 text-xs text-slate-400">
                    <span className="w-2 h-2 rounded-full" style={{ background: d.fill }} />{d.name}: {d.value}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-500 text-sm">No outreach data yet</div>
          )}
        </motion.div>

        {/* Bar chart */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h3 className="font-semibold flex items-center gap-2"><TrendingUp size={16} className="text-purple-400" /> Match Scores</h3>
            <span className="text-[10px] text-slate-500">
              {barData.length ? `${scoreAxisMinimum}–${scoreAxisMaximum}% scale` : 'Match score scale'}
            </span>
          </div>
          {barData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={205}>
                <BarChart data={barData} margin={{ top: 5, right: 10, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8ebf2" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#778196' }} tickLine={false} axisLine={false} />
                  <YAxis
                    domain={[scoreAxisMinimum, scoreAxisMaximum]}
                    tickFormatter={value => `${value}%`}
                    tick={{ fontSize: 10, fill: '#778196' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    width={42}
                  />
                  <Tooltip
                    formatter={value => [`${Math.round(value)}%`, 'Match score']}
                    contentStyle={{ background: '#ffffff', color: '#20263a', border: '1px solid #e3e6ee', borderRadius: 10, fontSize: 12, boxShadow: '0 8px 24px #17203312' }}
                    cursor={{ fill: '#765cef', fillOpacity: 0.06 }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={900} animationEasing="ease-out">
                    {barData.map((item, index) => (
                      <Cell key={`${item.name}-${index}`} fill={getMatchScoreBand(item.score).color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {MATCH_SCORE_BANDS.map(band => (
                  <span key={band.label} className="flex items-center gap-1 text-[10px] text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: band.color }} />
                    {band.label} {band.range}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-500 text-sm">Add profile skills and interests to compare match scores</div>
          )}
        </motion.div>
      </div>

      {/* Recent outreach */}
      {outreach.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Outreach</h3>
            <button onClick={() => navigate('/outreach')} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
              View all <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-3">
            {outreach.slice(0, 4).map(o => (
              <div key={o.id} className="flex items-center justify-between p-3 bg-white/3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                onClick={() => navigate(`/founder/${o.founder.id}`)}>
                <div>
                  <p className="text-sm font-medium">{o.founder.name}</p>
                  <p className="text-xs text-slate-400">{o.founder.startup_name} · {o.founder.startup_industry}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold" style={{ color: getMatchScoreBand(o.match_score).color }}>
                    {Math.round(o.match_score)}% · {getMatchScoreBand(o.match_score).label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium"
                    style={{ background: STATUS_COLORS[o.status] + '20', color: STATUS_COLORS[o.status] }}>
                    {o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {outreach.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          className="glass rounded-2xl p-12 text-center">
          <Compass size={40} className="text-slate-600 mx-auto mb-4" />
          <h3 className="font-semibold mb-2">No outreach yet</h3>
          <p className="text-slate-400 text-sm mb-6">Discover founders and start generating personalized emails</p>
          <button onClick={() => navigate('/discover')} className="px-5 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium transition-colors">
            Discover Founders
          </button>
        </motion.div>
      )}
    </div>
  )
}
