import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, Gauge, Landmark, LogOut, Menu, ShieldCheck, Users, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Avatar, Badge, Button } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { API_URL } from '../services/api'

const NAV = [
  { to: '/', label: 'Payments due', icon: Gauge, end: true },
  { to: '/clients', label: 'Clients', icon: Users, end: false },
]

export const ROLE_LABEL = { manager: 'Finance Manager', executive: 'Finance Executive', admin: 'Super admin' } as const

export function AppShell({ children }: { children: ReactNode }) {
  const { session, role, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  if (!session || !role) return null
  const { user } = session
  const title = session.memberships.find(item => item.department.code === 'finance')?.title || ROLE_LABEL[role]
  const nav = <>
    <div className="brand"><div className="brand-mark"><img src="/kennix-mark.png" alt=""/></div><div><strong>KENNIX</strong><span>Finance</span></div></div>
    <nav className="side-nav" aria-label="Primary navigation">
      <div className="flex flex-col gap-1">
        <p className="nav-label">Finance</p>
        {NAV.map(item => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMobileOpen(false)} className={({ isActive }) => (isActive ? 'active' : '')}>
          <item.icon size={18}/><span>{item.label}</span>
        </NavLink>)}
      </div>
    </nav>
    <div className="sidebar-help"><ShieldCheck size={18}/><div><strong>Confidential</strong><span>Amounts here are for Finance, the customer and the super admin only.</span></div></div>
  </>
  return <div className="app-shell">
    <aside className="sidebar">{nav}</aside>
    {mobileOpen && <div className="mobile-nav"><button className="mobile-nav-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X/></button>{nav}</div>}
    <div className="app-main">
      <header className="topbar">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu/></Button>
        <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><Landmark size={14}/> KENNIX Real Estate · Finance & Accounts</div>
        <div className="top-actions">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="user-trigger"><Avatar name={user.name} size="sm"/><span className="user-meta"><strong>{user.name}</strong><small>{title}</small></span><ChevronDown size={15}/></DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="dropdown-content w-64" align="end" sideOffset={8}>
                <div className="px-3 py-2"><p className="text-sm font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p><Badge tone={role === 'admin' ? 'violet' : 'teal'} className="mt-2">{ROLE_LABEL[role]}</Badge></div>
                <DropdownMenu.Separator className="my-1 h-px bg-slate-100"/>
                <DropdownMenu.Item className="dropdown-item text-red-600" onSelect={() => { void logout().then(() => navigate('/login')) }}><LogOut size={16}/> Sign out</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </header>
      <main className="content">{children}<p className="mt-8 break-all text-[10px] text-slate-400">Live data · {API_URL.replace(/^https?:\/\//, '')}</p></main>
    </div>
  </div>
}
