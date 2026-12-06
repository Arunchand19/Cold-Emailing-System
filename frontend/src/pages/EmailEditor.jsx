import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, RefreshCw, Copy, Send, Save, Mail } from 'lucide-react'
import api from '../api'
import toast from 'react-hot-toast'
import { buildGmailComposeUrl } from '../utils/gmailCompose'

export default function EmailEditor() {
  const { founderId } = useParams()
  const navigate = useNavigate()
  const [outreach, setOutreach] = useState(null)
  const [founder, setFounder] = useState(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [regenerating, setRegenerating] = useState(false)
  const [openingGmail, setOpeningGmail] = useState(false)
  const [gmailOpened, setGmailOpened] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get(`/founders/${founderId}`),
      api.get('/outreach')
    ]).then(([fr, or]) => {
      setFounder(fr.data)
      const o = or.data.find(x => x.founder.id === parseInt(founderId))
      if (o) {
        setOutreach(o)
        setSubject(o.email_subject)
        setBody(o.email_body)
        setRecipientEmail(o.recipient_email || '')
      }
    }).catch(error => {
      toast.error(error.response?.data?.detail || 'Could not load this draft')
    }).finally(() => setLoading(false))
  }, [founderId])

  const regenerate = async () => {
    setRegenerating(true)
    try {
      const r = await api.post(`/email/generate/${founderId}`)
      setSubject(r.data.subject)
      setBody(r.data.body)
      setOutreach(prev => ({ ...prev, id: r.data.outreach_id }))
      toast.success('Email regenerated!')
    } catch {
      toast.error('Failed to regenerate')
    } finally {
      setRegenerating(false)
    }
  }

  const save = async () => {
    if (!outreach?.id) return
    setSaving(true)
    try {
      await api.put(`/outreach/${outreach.id}`, {
        email_subject: subject,
        email_body: body,
        status: 'drafted',
        ...(recipientEmail.trim() ? { recipient_email: recipientEmail.trim() } : {}),
      })
      toast.success('Draft saved!')
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const openGmailDraft = async () => {
    if (!outreach?.id) return
    const recipient = recipientEmail.trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipient)) return toast.error('Enter a valid recipient email')
    if (!confirmed) return toast.error('Confirm the contact and review the message first')
    if (!subject.trim() || !body.trim()) return toast.error('Add a subject and message before opening Gmail')
    if (subject.length > 200 || /[\r\n]/.test(subject)) return toast.error('Subject must be 200 characters or fewer and fit on one line')
    if (body.length > 20000) return toast.error('Email body must be 20,000 characters or fewer')
    if (isSent && !window.confirm('This outreach is already marked sent or closed. Open another Gmail draft? It will not be sent automatically.')) return

    const gmailWindow = window.open('about:blank', '_blank')
    if (!gmailWindow) return toast.error('Allow pop-ups to open the Gmail compose window')
    setOpeningGmail(true)
    try {
      await api.put(`/outreach/${outreach.id}`, {
        email_subject: subject,
        email_body: body,
        recipient_email: recipient,
      })
      gmailWindow.opener = null
      gmailWindow.location.href = buildGmailComposeUrl({ recipient, subject, body })
      setOutreach(current => ({ ...current, email_subject: subject, email_body: body, recipient_email: recipient }))
      setGmailOpened(true)
      setConfirmed(false)
      toast.success('Gmail compose opened. Review and send the email there.')
    } catch (err) {
      gmailWindow.close()
      toast.error(err.response?.data?.detail || 'Could not save this draft before opening Gmail')
    } finally {
      setOpeningGmail(false)
    }
  }

  const markAsSent = async () => {
    if (!outreach?.id || !gmailOpened) return
    if (!window.confirm('Have you sent this message from Gmail? Mark this outreach as sent/closed?')) return
    try {
      await api.put(`/outreach/${outreach.id}`, { status: 'sent' })
      setOutreach(current => ({ ...current, status: 'sent', sent_at: new Date().toISOString() }))
      setGmailOpened(false)
      toast.success('Outreach marked as sent')
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not update outreach status')
    }
  }

  const copy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
    toast.success('Copied to clipboard!')
  }
  const isSent = Boolean(outreach?.sent_at) || ['sent', 'responded', 'interested', 'rejected'].includes(outreach?.status)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm transition-colors">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Mail size={22} className="text-brand-400" /> Email Editor</h1>
          {founder && <p className="text-slate-400 text-sm mt-1">Draft for: {founder.name} · {founder.startup?.name}</p>}
        </div>
        <div className="flex gap-2">
          <button onClick={regenerate} disabled={regenerating || isSent}
            className="flex items-center gap-1.5 px-3 py-2 glass hover:bg-white/10 rounded-xl text-sm transition-colors disabled:opacity-50">
            <RefreshCw size={14} className={regenerating ? 'animate-spin' : ''} /> Regenerate
          </button>
          <button onClick={copy} className="flex items-center gap-1.5 px-3 py-2 glass hover:bg-white/10 rounded-xl text-sm transition-colors">
            <Copy size={14} /> Copy
          </button>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 space-y-4">
        <div>
          <label className="text-xs text-slate-400 mb-1.5 block">Subject Line</label>
          <input value={subject} onChange={e => setSubject(e.target.value)} readOnly={isSent}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500 transition-colors font-medium"
            placeholder="Email subject..." />
        </div>
        <div>
          <label className="text-xs text-slate-400 mb-1.5 block">Email Body</label>
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={16} readOnly={isSent}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500 transition-colors resize-none leading-relaxed font-mono"
            placeholder="Email body..." />
        </div>
      </motion.div>

      {/* Gmail compose */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-5">
        <p className="text-sm font-medium mb-3 flex items-center gap-2">
          <Send size={14} className="text-cyan-400" /> Continue in Gmail
        </p>
        <p className="text-xs text-slate-400 mb-3">Enter a public business address you verified yourself. ColdReach saves the draft and opens Gmail with the recipient, subject, and message filled in; it never sends automatically.</p>
        <div className="flex flex-col gap-3">
          <label className="text-xs text-slate-400">
            Recipient business email
            <input value={recipientEmail} onChange={event => setRecipientEmail(event.target.value)} type="email"
              className="mt-1.5 w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
              placeholder="contact@company.com" />
          </label>
          <label className="flex items-start gap-2 text-xs leading-relaxed text-slate-400">
            <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}
              className="mt-0.5 accent-brand-600" />
            <span>I manually verified this public business address, reviewed the final subject and message, and will honor any request not to be contacted again. ColdReach saves this address with my outreach record.</span>
          </label>
          <button onClick={openGmailDraft} disabled={openingGmail || !confirmed}
            className="flex items-center justify-center gap-2 self-start px-4 py-2.5 bg-cyan-700 hover:bg-cyan-600 disabled:opacity-50 rounded-xl text-sm font-medium text-white transition-colors">
            <Send size={14} /> {openingGmail ? 'Opening Gmail…' : isSent ? 'Email sent / closed — open Gmail' : 'Open draft in Gmail'}
          </button>
          {!isSent && gmailOpened && (
            <button onClick={markAsSent}
              className="flex items-center justify-center gap-2 self-start px-4 py-2.5 border border-emerald-500/30 text-emerald-700 hover:bg-emerald-50 rounded-xl text-sm font-medium transition-colors">
              <Send size={14} /> I sent it — mark as sent / closed
            </button>
          )}
        </div>
      </motion.div>

      <div className="flex gap-3">
        <button onClick={save} disabled={saving || isSent}
          className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 rounded-xl text-sm font-medium transition-colors">
          <Save size={16} /> {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button onClick={() => navigate('/outreach')} className="px-5 py-2.5 glass hover:bg-white/10 rounded-xl text-sm transition-colors">
          View Outreach
        </button>
      </div>
    </div>
  )
}
