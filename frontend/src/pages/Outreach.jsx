import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, Clock3, Mail, MessageSquare, RefreshCw, Search, Send, Sparkles } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'
import { getMatchScoreBand } from '../utils/matchScore'

const STATUSES = ['all', 'drafted', 'sent', 'responded', 'interested', 'rejected']
const STATUS_COLORS = {
  drafted: 'text-violet-300 bg-violet-400/10',
  sent: 'text-sky-300 bg-sky-400/10',
  responded: 'text-emerald-300 bg-emerald-400/10',
  interested: 'text-amber-300 bg-amber-400/10',
  rejected: 'text-rose-300 bg-rose-400/10',
}

export default function Outreach() {
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [fetchedAt, setFetchedAt] = useState(0)
  const navigate = useNavigate()

  const refresh = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/outreach')
      setItems(data)
      setFetchedAt(Date.now())
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not load outreach')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.get('/outreach')
      .then(({ data }) => {
        if (active) {
          setItems(data)
          setFetchedAt(Date.now())
        }
      })
      .catch(error => {
        if (active) toast.error(error.response?.data?.detail || 'Could not load outreach')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const updateStatus = async (item, status) => {
    setUpdating(item.id)
    try {
      await api.put(`/outreach/${item.id}`, { status })
      setItems(current => current.map(row => row.id === item.id ? { ...row, status } : row))
      toast.success(`Marked ${status}`)
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Status could not be updated')
    } finally {
      setUpdating(null)
    }
  }

  const followUps = items.filter(item => {
    if (item.status !== 'sent' || !item.sent_at) return false
    return fetchedAt - new Date(item.sent_at).getTime() >= 7 * 24 * 60 * 60 * 1000
  })

  const visible = useMemo(() => items.filter(item => {
    const matchesStatus = filter === 'all' || item.status === filter
    const needle = search.toLowerCase()
    const matchesSearch = `${item.founder.name} ${item.founder.startup_name}`.toLowerCase().includes(needle)
    return matchesStatus && matchesSearch
  }), [filter, items, search])

  const counts = Object.fromEntries(STATUSES.slice(1).map(status => [status, items.filter(item => item.status === status).length]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">YOUR PIPELINE</p>
          <h1 className="page-title">Outreach</h1>
          <p className="mt-2 text-sm text-slate-400">Manage drafts and manually track replies. Emails open in Gmail for you to review and send.</p>
        </div>
        <button onClick={refresh} disabled={loading} className="button-secondary">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {followUps.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-amber-400/20 bg-amber-300/[0.06] p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-200"><Clock3 size={16} /> Follow-up reminders</p>
          <p className="mt-1 text-xs text-slate-400">{followUps.length} sent {followUps.length === 1 ? 'email has' : 'emails have'} been waiting at least 7 days. Follow up only if appropriate.</p>
        </motion.div>
      )}

      <div className="grid gap-3 grid-cols-2 md:grid-cols-5">
        {[
          ['Drafts', counts.drafted || 0, Mail],
          ['Sent', counts.sent || 0, Send],
          ['Responses', counts.responded || 0, MessageSquare],
          ['Interested', counts.interested || 0, Sparkles],
          ['Follow-ups', followUps.length, Clock3],
        ].map(([label, value, Icon], index) => (
          <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="panel p-4">
            <Icon size={17} className="text-brand-300" />
            <p className="mt-4 text-2xl font-semibold text-white">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{label}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="search-field min-w-48 flex-1">
          <Search size={16} className="text-slate-500" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search founders or startups" />
        </label>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map(status => (
            <button key={status} onClick={() => setFilter(status)}
              className={`rounded-full px-3 py-2 text-xs capitalize transition-colors ${filter === status ? 'bg-brand-500 text-white' : 'border border-white/10 text-slate-400 hover:text-white'}`}>
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? <div className="panel p-10 text-center text-sm text-slate-400">Loading outreach…</div> : visible.length === 0 ? (
        <div className="panel p-10 text-center">
          <Mail size={24} className="mx-auto text-slate-500" />
          <p className="mt-3 font-medium">No outreach here yet</p>
          <p className="mt-1 text-sm text-slate-500">Generate a draft from a founder recommendation to start tracking it.</p>
          <button onClick={() => navigate('/discover')} className="button-primary mx-auto mt-5">Discover founders</button>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item, index) => (
            <motion.article key={item.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className="panel flex flex-wrap items-center justify-between gap-4 p-4">
              <button onClick={() => navigate(`/founder/${item.founder.id}`)} className="min-w-0 flex-1 text-left">
                <span className="block truncate font-medium">{item.founder.name}</span>
                <span className="mt-1 block truncate text-xs text-slate-500">{item.founder.startup_name} · {item.founder.startup_industry}</span>
              </button>
              <span className="text-sm font-semibold" style={{ color: getMatchScoreBand(item.match_score).color }}>
                {Math.round(item.match_score)}% · {getMatchScoreBand(item.match_score).label}
              </span>
              <select value={item.status} disabled={updating === item.id} onChange={event => updateStatus(item, event.target.value)}
                className={`rounded-full border-0 px-3 py-2 text-xs capitalize outline-none ${STATUS_COLORS[item.status] || 'bg-white/10 text-slate-300'}`}>
                {STATUSES.slice(1).map(status => <option key={status} value={status} className="bg-slate-900">{status}</option>)}
              </select>
              <button onClick={() => navigate(`/email/${item.founder.id}`)} className="button-secondary px-3 py-2" aria-label="Open draft">
                <ArrowUpRight size={15} /> <span className="hidden sm:inline">Draft</span>
              </button>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  )
}
