import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, MapPin, Mail, ExternalLink, Sparkles } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'
import { getMatchScoreBand } from '../utils/matchScore'

function ScoreRing({ score }) {
  const r = 28, circ = 2 * Math.PI * r
  const dash = (score / 100) * circ
  const band = getMatchScoreBand(score)
  const color = band.color
  return (
    <div className="relative w-16 h-16 flex items-center justify-center" title={`${band.label} match`}>
      <svg width="64" height="64" className="score-ring -rotate-90 absolute">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#ffffff10" strokeWidth="4" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div className="relative z-10 flex flex-col items-center leading-tight" style={{ color }}>
        <span className="text-[11px] font-bold">{Math.round(score)}%</span>
        <span className="text-[8px] font-semibold">{band.label}</span>
      </div>
    </div>
  )
}

export default function Discover() {
  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [generating, setGenerating] = useState(null)
  const navigate = useNavigate()

  const fetchRecs = async () => {
    setLoading(true)
    try {
      const r = await api.get('/recommendations')
      setRecs(r.data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Complete your profile first')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.get('/recommendations')
      .then(({ data }) => { if (active) setRecs(data) })
      .catch(error => {
        if (active) toast.error(error.response?.data?.detail || 'Complete your profile first')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const generateEmail = async (founderId, e) => {
    e.stopPropagation()
    setGenerating(founderId)
    try {
      await api.post(`/email/generate/${founderId}`)
      toast.success('Email generated!')
      navigate(`/email/${founderId}`)
    } catch {
      toast.error('Failed to generate email')
    } finally {
      setGenerating(null)
    }
  }

  const industries = ['all', ...new Set(recs.map(r => r.startup_industry))]

  const filtered = recs.filter(r => {
    const matchSearch = r.founder_name.toLowerCase().includes(search.toLowerCase()) ||
      r.startup_name.toLowerCase().includes(search.toLowerCase()) ||
      r.startup_industry.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || r.startup_industry === filter
    return matchSearch && matchFilter
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles size={22} className="text-brand-400" /> Discover Founders
          </h1>
          <p className="text-slate-400 text-sm mt-1">AI-matched founders ranked by relevance to your profile</p>
        </div>
        <button onClick={fetchRecs} disabled={loading}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 rounded-xl text-sm font-medium transition-colors">
          {loading ? 'Matching...' : 'Refresh Matches'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-brand-500"
            placeholder="Search founders, startups..." />
        </div>
        <div className="flex gap-2 flex-wrap">
          {industries.slice(0, 6).map(ind => (
            <button key={ind} onClick={() => setFilter(ind)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${filter === ind ? 'bg-brand-600 text-white' : 'glass text-slate-400 hover:text-white'}`}>
              {ind === 'all' ? 'All' : ind}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="grid grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass rounded-2xl p-5 animate-pulse h-48" />
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-slate-400">No founders found. Try updating your profile with more skills and interests.</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {filtered.map((rec, i) => (
          <motion.div key={rec.founder_id}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass glass-hover rounded-2xl p-5 cursor-pointer"
            onClick={() => navigate(`/founder/${rec.founder_id}`)}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-sm font-bold">
                  {rec.founder_name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-sm">{rec.founder_name}</p>
                  <p className="text-xs text-slate-400">{rec.designation}</p>
                </div>
              </div>
              <ScoreRing score={rec.match_score} />
            </div>

            <div className="mb-3">
              <p className="text-sm font-medium text-brand-300">{rec.startup_name}</p>
              <div className="flex items-center gap-3 mt-1">
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <MapPin size={11} /> {rec.startup_location}
                </span>
                <span className="text-xs text-slate-500">{rec.startup_industry}</span>
                <span className="text-xs px-2 py-0.5 bg-white/5 rounded-full text-slate-400">{rec.startup_stage}</span>
              </div>
            </div>

            {rec.match_reasons?.length > 0 && (
              <p className="text-xs text-slate-400 mb-3 line-clamp-2">{rec.match_reasons[0]}</p>
            )}

            <div className="flex gap-2 mt-auto">
              <button onClick={e => generateEmail(rec.founder_id, e)}
                disabled={generating === rec.founder_id}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-brand-600/20 hover:bg-brand-600/40 border border-brand-500/30 rounded-xl text-xs font-medium text-brand-300 transition-colors disabled:opacity-50">
                <Mail size={13} /> {generating === rec.founder_id ? 'Generating...' : rec.outreach_status ? 'Edit Email' : 'Generate Email'}
              </button>
              {rec.startup_website && (
                <a href={rec.startup_website} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                  className="p-2 glass hover:bg-white/10 rounded-xl transition-colors">
                  <ExternalLink size={14} className="text-slate-400" />
                </a>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
