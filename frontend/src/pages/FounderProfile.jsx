import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, MapPin, ExternalLink, Mail, Briefcase, GraduationCap, Tag } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'
import { getMatchScoreBand } from '../utils/matchScore'

function ScoreRing({ score }) {
  const r = 40, circ = 2 * Math.PI * r
  const dash = (score / 100) * circ
  const band = getMatchScoreBand(score)
  const color = band.color
  return (
    <div className="relative w-24 h-24 flex items-center justify-center" title={`${band.label} match`}>
      <svg width="96" height="96" className="score-ring -rotate-90 absolute">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#ffffff10" strokeWidth="5" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" style={{ transition: 'stroke-dasharray 1.2s ease' }} />
      </svg>
      <div className="text-center relative z-10 leading-tight" style={{ color }}>
        <div className="text-xl font-bold">{Math.round(score)}%</div>
        <div className="text-xs font-semibold">{band.label}</div>
      </div>
    </div>
  )
}

export default function FounderProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [founder, setFounder] = useState(null)
  const [matchData, setMatchData] = useState(null)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    api.get(`/founders/${id}`).then(r => setFounder(r.data))
    api.get('/recommendations').then(r => {
      const match = r.data.find(x => x.founder_id === parseInt(id))
      if (match) setMatchData(match)
    }).catch(() => {})
  }, [id])

  const generateEmail = async () => {
    setGenerating(true)
    try {
      await api.post(`/email/generate/${id}`)
      toast.success('Email generated!')
      navigate(`/email/${id}`)
    } catch {
      toast.error('Failed to generate email')
    } finally {
      setGenerating(false)
    }
  }

  if (!founder) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const s = founder.startup
  const sourceLink = founder.source_link || s.source_link

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors">
        <ArrowLeft size={16} /> Back
      </button>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-2xl font-bold">
              {founder.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold">{founder.name}</h1>
              <p className="text-slate-400 text-sm">{founder.designation}</p>
              <div className="flex items-center gap-3 mt-2">
                {founder.linkedin_url && (
                  <a href={founder.linkedin_url} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300">
                    <ExternalLink size={13} /> LinkedIn
                  </a>
                )}
                {founder.email && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Mail size={13} /> {founder.email}
                  </span>
                )}
              </div>
            </div>
          </div>
          {matchData && <ScoreRing score={matchData.match_score} />}
        </div>

        {founder.bio && <p className="text-sm text-slate-300 mt-4 leading-relaxed">{founder.bio}</p>}

        {matchData?.match_reasons?.length > 0 && (
          <div className="mt-4 p-3 bg-brand-600/10 border border-brand-500/20 rounded-xl">
            <p className="text-xs text-brand-400 font-medium mb-1">Why this match?</p>
            {matchData.match_reasons.map((r, i) => (
              <p key={i} className="text-xs text-slate-300">• {r}</p>
            ))}
          </div>
        )}
      </motion.div>

      {/* Startup */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-6">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Briefcase size={16} className="text-brand-400" /> About {s.name}</h2>
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <span className="px-3 py-1 bg-brand-600/20 text-brand-300 rounded-full text-xs">{s.industry}</span>
          <span className="flex items-center gap-1 text-xs text-slate-400"><MapPin size={12} />{s.location}</span>
          <span className="text-xs text-slate-400">Founded {s.founded_year}</span>
          <span className="px-2 py-0.5 bg-white/5 rounded-full text-xs text-slate-400">{s.stage}</span>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed mb-4">{s.description}</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {(s.sector_tags || []).map(tag => (
            <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-white/5 rounded-full text-xs text-slate-400">
              <Tag size={10} /> {tag}
            </span>
          ))}
        </div>
        <div className="flex gap-3">
          {s.website && (
            <a href={s.website} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300">
              <ExternalLink size={13} /> Website
            </a>
          )}
          {sourceLink && (
            <a href={sourceLink} target="_blank" rel="noreferrer"
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-300">
              <ExternalLink size={13} /> Public source
            </a>
          )}
        </div>
      </motion.div>

      {/* Education */}
      {founder.education?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><GraduationCap size={16} className="text-purple-400" /> Education</h2>
          {founder.education.map((e, i) => (
            <div key={i} className="flex items-start gap-3 mb-3">
              <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">{e.degree}</p>
                <p className="text-xs text-slate-400">{e.institution} {e.year ? `· ${e.year}` : ''}</p>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* Skills */}
      {founder.skills?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Skills & Expertise</h2>
          <div className="flex flex-wrap gap-2">
            {founder.skills.map(s => (
              <span key={s} className="px-3 py-1 bg-brand-600/15 border border-brand-500/20 rounded-full text-xs text-brand-300">{s}</span>
            ))}
          </div>
        </motion.div>
      )}

      {/* CTA */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
        className="flex gap-3">
        <button onClick={generateEmail} disabled={generating}
          className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 rounded-xl font-medium transition-colors">
          <Mail size={18} /> {generating ? 'Generating...' : 'Generate Cold Email'}
        </button>
      </motion.div>
    </div>
  )
}
