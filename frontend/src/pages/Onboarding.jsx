import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Plus, X, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'

const STEPS = ['Upload Resume', 'Skills & Interests', 'Career Goals']

const INTEREST_OPTIONS = [
  'Fintech', 'EdTech', 'HealthTech', 'SaaS', 'E-commerce', 'AgriTech',
  'Developer Tools', 'D2C', 'AI/ML', 'Web3', 'CleanTech', 'HR Tech',
  'AutoTech', 'Social Commerce', 'Gaming', 'Logistics'
]

const ROLE_OPTIONS = [
  'Software Engineer', 'Product Manager', 'Data Scientist', 'ML Engineer',
  'Business Analyst', 'Growth Manager', 'Marketing', 'Operations',
  'Sales', 'Design', 'Finance', 'Strategy', 'Founding Engineer'
]

export default function Onboarding() {
  const [step, setStep] = useState(0)
  const [resumeParsed, setResumeParsed] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')
  const [interests, setInterests] = useState([])
  const [roles, setRoles] = useState([])
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const handleFile = async e => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    try {
      const r = await api.post('/profile/upload-resume', fd)
      setResumeParsed(r.data.parsed)
      setSkills(r.data.parsed.skills || [])
      toast.success('Resume parsed successfully!')
    } catch {
      toast.error('Failed to parse resume')
    } finally {
      setUploading(false)
    }
  }

  const addSkill = () => {
    const s = skillInput.trim().toLowerCase()
    if (s && !skills.includes(s)) setSkills([...skills, s])
    setSkillInput('')
  }

  const finish = async () => {
    setSaving(true)
    try {
      await api.put('/profile', { skills, interests, preferred_roles: roles })
      toast.success('Profile saved!')
      navigate('/dashboard')
    } catch {
      toast.error('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-10 justify-center">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i < step ? 'bg-green-500' : i === step ? 'bg-brand-600' : 'bg-white/10 text-slate-500'}`}>
                {i < step ? <CheckCircle size={16} /> : i + 1}
              </div>
              <span className={`text-sm ${i === step ? 'text-white' : 'text-slate-500'}`}>{s}</span>
              {i < STEPS.length - 1 && <div className={`w-12 h-px ${i < step ? 'bg-green-500' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            className="glass rounded-2xl p-8">

            {step === 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-2">Upload your resume</h2>
                <p className="text-slate-400 text-sm mb-8">We'll extract your skills, education, and experience automatically.</p>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-white/20 hover:border-brand-500 rounded-2xl p-12 cursor-pointer transition-colors group">
                  <Upload size={32} className="text-slate-500 group-hover:text-brand-400 mb-3 transition-colors" />
                  <span className="text-sm text-slate-400 group-hover:text-slate-300">Drop PDF or DOCX here, or click to browse</span>
                  <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleFile} />
                </label>
                {uploading && <p className="text-center text-brand-400 mt-4 text-sm animate-pulse">Parsing resume...</p>}
                {resumeParsed && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                    <p className="text-green-400 text-sm font-medium mb-2">✓ Resume parsed successfully</p>
                    <p className="text-xs text-slate-400">Found {resumeParsed.skills?.length || 0} skills, {resumeParsed.education?.length || 0} education entries, {resumeParsed.experience?.length || 0} experience items</p>
                  </motion.div>
                )}
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-2xl font-bold mb-2">Skills & Interests</h2>
                <p className="text-slate-400 text-sm mb-6">Add your skills and select industries you're interested in.</p>

                <div className="mb-6">
                  <label className="text-xs text-slate-400 mb-2 block">Your Skills</label>
                  <div className="flex gap-2 mb-3">
                    <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-500"
                      placeholder="Type a skill and press Enter" />
                    <button onClick={addSkill} className="px-3 py-2 bg-brand-600 rounded-xl text-sm"><Plus size={16} /></button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skills.map(s => (
                      <span key={s} className="flex items-center gap-1 px-3 py-1 bg-brand-600/20 border border-brand-500/30 rounded-full text-xs text-brand-300">
                        {s} <button onClick={() => setSkills(skills.filter(x => x !== s))}><X size={12} /></button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-2 block">Industries of Interest</label>
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_OPTIONS.map(opt => (
                      <button key={opt} onClick={() => setInterests(interests.includes(opt) ? interests.filter(x => x !== opt) : [...interests, opt])}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${interests.includes(opt) ? 'bg-brand-600 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="text-2xl font-bold mb-2">Career Goals</h2>
                <p className="text-slate-400 text-sm mb-6">What roles are you looking for?</p>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map(opt => (
                    <button key={opt} onClick={() => setRoles(roles.includes(opt) ? roles.filter(x => x !== opt) : [...roles, opt])}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${roles.includes(opt) ? 'bg-purple-600 text-white' : 'glass text-slate-400 hover:text-white'}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between mt-8">
              <button onClick={() => setStep(s => s - 1)} disabled={step === 0}
                className="flex items-center gap-2 px-4 py-2 glass rounded-xl text-sm disabled:opacity-30 hover:bg-white/10 transition-colors">
                <ArrowLeft size={16} /> Back
              </button>
              {step < STEPS.length - 1 ? (
                <button onClick={() => setStep(s => s + 1)}
                  className="flex items-center gap-2 px-5 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-sm font-medium transition-colors">
                  Next <ArrowRight size={16} />
                </button>
              ) : (
                <button onClick={finish} disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-xl text-sm font-medium transition-colors">
                  {saving ? 'Saving...' : 'Finish Setup'} <CheckCircle size={16} />
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
