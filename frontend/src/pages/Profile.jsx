import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Save, Upload, UserRound } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'

const rowsToText = rows => (rows || []).map(row => typeof row === 'string' ? row : row.raw || row.institution || row.company || '').filter(Boolean).join('\n')
const textToRows = value => value.split('\n').map(line => line.trim()).filter(Boolean).map(raw => ({ raw }))
const textToList = value => value.split(',').map(item => item.trim()).filter(Boolean)

export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    api.get('/profile').then(({ data }) => {
      setProfile(data)
      setForm({
        summary: data.summary || '',
        skills: (data.skills || []).join(', '),
        interests: (data.interests || []).join(', '),
        preferred_roles: (data.preferred_roles || []).join(', '),
        education: rowsToText(data.education),
        experience: rowsToText(data.experience),
        projects: rowsToText(data.projects),
        linkedin_url: data.linkedin_url || '',
        github_url: data.github_url || '',
      })
    }).catch(() => toast.error('Could not load your profile'))
  }, [])

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))

  const uploadResume = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    const payload = new FormData()
    payload.append('file', file)
    setUploading(true)
    try {
      const { data } = await api.post('/profile/upload-resume', payload)
      const parsed = data.parsed
      setForm(current => ({
        ...current,
        skills: (parsed.skills || []).join(', '),
        education: rowsToText(parsed.education),
        experience: rowsToText(parsed.experience),
        projects: rowsToText(parsed.projects),
        summary: parsed.summary || current.summary,
      }))
      toast.success('Resume details extracted. Save to update your profile.')
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Resume could not be parsed')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const save = async event => {
    event.preventDefault()
    setSaving(true)
    try {
      await api.put('/profile', {
        summary: form.summary,
        skills: textToList(form.skills),
        interests: textToList(form.interests),
        preferred_roles: textToList(form.preferred_roles),
        education: textToRows(form.education),
        experience: textToRows(form.experience),
        projects: textToRows(form.projects),
        linkedin_url: form.linkedin_url,
        github_url: form.github_url,
      })
      toast.success('Profile saved')
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Profile could not be saved')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <div className="glass rounded-2xl p-8 text-slate-400">Loading profile…</div>

  const textField = (key, label, placeholder, rows = 1) => (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-300">{label}</span>
      {rows > 1 ? (
        <textarea value={form[key]} onChange={event => update(key, event.target.value)} rows={rows}
          className="field-input resize-y" placeholder={placeholder} />
      ) : (
        <input value={form[key]} onChange={event => update(key, event.target.value)}
          className="field-input" placeholder={placeholder} />
      )}
    </label>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">YOUR BACKGROUND</p>
          <h1 className="page-title">Profile</h1>
          <p className="mt-2 text-sm text-slate-400">Keep your experience accurate so recommendations and drafts stay relevant.</p>
        </div>
        <label className="button-secondary cursor-pointer">
          <Upload size={16} /> {uploading ? 'Parsing resume…' : 'Update from resume'}
          <input type="file" accept=".pdf,.docx" className="sr-only" onChange={uploadResume} disabled={uploading} />
        </label>
      </div>

      <form onSubmit={save} className="space-y-5">
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="panel space-y-5">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="icon-tile"><UserRound size={18} /></div>
            <div>
              <h2 className="font-semibold">About you</h2>
              <p className="text-xs text-slate-500">{profile?.name} · {profile?.email}</p>
            </div>
          </div>
          {textField('summary', 'Professional summary', 'A few sentences about your background and what you want to build.', 4)}
          {textField('skills', 'Skills', 'Comma-separated, e.g. Python, Product design, Growth')}
          {textField('interests', 'Industries and interests', 'Comma-separated, e.g. Fintech, climate tech')}
          {textField('preferred_roles', 'Preferred roles', 'Comma-separated, e.g. Founding Engineer, Product Manager')}
        </motion.section>

        <section className="panel grid gap-5 md:grid-cols-2">
          {textField('education', 'Education', 'One entry per line', 4)}
          {textField('experience', 'Experience', 'One role or experience per line', 4)}
          {textField('projects', 'Projects', 'One project per line', 4)}
          <div className="space-y-5">
            {textField('linkedin_url', 'LinkedIn URL', 'https://linkedin.com/in/your-profile')}
            {textField('github_url', 'GitHub URL', 'https://github.com/your-handle')}
            <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <FileText size={14} className="mt-0.5 shrink-0" />
              Resume parsing is a starting point. Review extracted text and remove anything you do not want used in outreach.
            </p>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="button-primary">
            <Save size={16} /> {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  )
}
