import { useState, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { LayoutDashboard, Users, Package, ShoppingBag, Tag, LogOut, ChevronLeft, Menu, Store, UserCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Logo from '../brand/Logo'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/users', label: 'Customers', icon: Users },
]

export default function AdminLayout() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => { setMobileOpen(false) }, [pathname])
  const handleLogout = () => { logout(); navigate('/login', { replace: true }) }
  const title = NAV.find((n) => pathname.startsWith(n.to))?.label || (pathname.endsWith('/profile') ? 'Profile' : 'Admin')

  const item = (active) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
    ${active ? 'bg-paper text-ink' : 'text-paper/60 hover:bg-paper/10 hover:text-paper'} ${collapsed ? 'justify-center' : ''}`

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className={`px-4 pt-6 pb-6 ${collapsed ? 'flex justify-center' : ''}`}>
        <Logo light showName={!collapsed} />
        {!collapsed && <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-400 mt-2 ml-0.5">Admin console</p>}
      </div>
      <nav className="flex-1 px-3 space-y-1" aria-label="Admin">
        {NAV.map(({ to, label, icon: Icon }) => {
          const active = pathname === to || pathname.startsWith(to + '/')
          return (
            <Link key={to} to={to} className={item(active)} title={collapsed ? label : undefined}>
              <Icon size={18} />{!collapsed && <span>{label}</span>}
            </Link>
          )
        })}
      </nav>
      <div className="px-3 pb-5 pt-4 border-t border-paper/10 space-y-1">
        <Link to="/user/home" className={item(false)} title={collapsed ? 'View store' : undefined}><Store size={17} />{!collapsed && <span>View store</span>}</Link>
        <Link to="/admin/profile" className={item(pathname === '/admin/profile')} title={collapsed ? 'Profile' : undefined}><UserCircle size={17} />{!collapsed && <span className="truncate">{user?.name}</span>}</Link>
        <button type="button" onClick={handleLogout} className={`${item(false)} w-full hover:!bg-red-500/15 hover:!text-red-300`} title={collapsed ? 'Log out' : undefined}>
          <LogOut size={17} />{!collapsed && <span>Log out</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-paper">
      <motion.aside animate={{ width: collapsed ? 76 : 248 }} transition={{ duration: 0.2 }}
        className="hidden lg:flex flex-col bg-ink relative z-10 flex-shrink-0">
        {sidebar}
        <button type="button" aria-label="Toggle sidebar" onClick={() => setCollapsed((v) => !v)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-paper border border-stone-300 shadow-sm flex items-center justify-center text-stone-500 hover:text-ink z-20">
          <ChevronLeft size={12} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </motion.aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.25 }}
              className="fixed inset-y-0 left-0 w-64 bg-ink z-50 lg:hidden">
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-stone-200 flex items-center gap-3 px-4 lg:px-8 flex-shrink-0 bg-paper">
          <button type="button" aria-label="Open menu" onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-full text-stone-600 hover:bg-stone-100">
            <Menu size={20} />
          </button>
          <h2 className="text-xl font-semibold text-ink">{title}</h2>
          <span className="ml-auto text-xs text-stone-500 hidden sm:block">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </header>
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
