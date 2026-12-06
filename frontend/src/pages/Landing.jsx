import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Zap, ArrowRight, Users, Mail, TrendingUp, Star } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'

const features = [
  { icon: Users, title: 'Explainable matching', desc: 'Rank Indian startup founders against your skills and interests, with a clear reason for each match.' },
  { icon: Mail, title: 'Thoughtful drafts', desc: 'Generate a first draft from your profile and company facts, then edit it before you reach out.' },
  { icon: TrendingUp, title: 'Outreach tracking', desc: 'Review your pipeline, log responses, and get reminders for follow-ups in a visual dashboard.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const [datasetCounts, setDatasetCounts] = useState({ startups: 20, founders: 29 })

  useEffect(() => {
    api.get('/public/stats')
      .then(({ data }) => setDatasetCounts({ startups: data.total_startups, founders: data.total_founders }))
      .catch(() => toast.error('Could not load the latest startup and founder totals'))
  }, [])

  const stats = [
    { value: datasetCounts.startups, label: 'Indian Startups' },
    { value: datasetCounts.founders, label: 'Founder profiles' },
    { value: 'AI', label: 'Powered Matching' },
    { value: '100%', label: 'Free to Use' },
  ]

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-5 glass sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg gradient-text">ColdReach</span>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate('/login')} className="px-4 py-2 text-sm text-slate-300 hover:text-white transition-colors">Sign in</button>
          <button onClick={() => navigate('/register')} className="px-4 py-2 text-sm bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors">Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative flex flex-col items-center text-center px-6 pt-24 pb-20 overflow-hidden">
        {/* Background orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-64 h-64 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-brand-300 mb-6">
            <Star size={12} className="fill-brand-400 text-brand-400" /> AI-Powered Cold Outreach for India
          </span>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Connect with<br />
            <span className="gradient-text">Indian Founders</span>
          </h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto mb-10">
            Upload your resume, find relevant Indian startups, and draft thoughtful outreach you review before sending.
          </p>
          <div className="flex gap-4 justify-center">
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/register')}
              className="flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl font-medium transition-colors pulse-glow"
            >
              Start for Free <ArrowRight size={16} />
            </motion.button>
            <button onClick={() => navigate('/login')} className="px-6 py-3 glass hover:bg-white/10 text-slate-300 rounded-xl font-medium transition-colors">
              Sign In
            </button>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
          className="grid grid-cols-4 gap-6 mt-20 w-full max-w-2xl"
        >
          {stats.map(({ value, label }) => (
            <div key={label} className="glass rounded-2xl p-4 text-center">
              <div className="text-2xl font-bold gradient-text">{value}</div>
              <div className="text-xs text-slate-400 mt-1">{label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="px-8 py-20 max-w-5xl mx-auto">
        <motion.h2
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="text-3xl font-bold text-center mb-12"
        >
          Everything you need to <span className="gradient-text">land your dream role</span>
        </motion.h2>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="glass glass-hover rounded-2xl p-6"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-600/20 flex items-center justify-center mb-4">
                <Icon size={20} className="text-brand-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-slate-400">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center py-20 px-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
          className="glass rounded-3xl p-12 max-w-2xl mx-auto"
        >
          <h2 className="text-3xl font-bold mb-4">Ready to reach out?</h2>
          <p className="text-slate-400 mb-8">Build a profile, find relevant startups, and review every draft. Send one email at a time to a manually verified public business contact.</p>
          <button onClick={() => navigate('/register')}
            className="px-8 py-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl font-medium transition-colors">
            Get Started Free
          </button>
        </motion.div>
      </section>
    </div>
  )
}
