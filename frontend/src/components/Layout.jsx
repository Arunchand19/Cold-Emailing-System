import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, Compass, Mail, LogOut, UserRound, Zap } from 'lucide-react'
import { motion } from 'framer-motion'

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/discover', icon: Compass, label: 'Discover' },
  { to: '/outreach', icon: Mail, label: 'Outreach' },
  { to: '/profile', icon: UserRound, label: 'Profile' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="app-sidebar w-64 glass flex flex-col py-6 px-4 gap-2 shrink-0">
        <div className="flex items-center gap-2 px-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg gradient-text">ColdReach</span>
        </div>

        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`
          }>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        <div className="mt-auto">
          <div className="glass rounded-xl p-3 mb-3">
            <p className="text-xs text-slate-400">Signed in as</p>
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
          </div>
          <button onClick={() => { logout(); navigate('/') }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-red-400 transition-colors rounded-xl hover:bg-red-500/10">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="app-main flex-1 overflow-y-auto p-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
