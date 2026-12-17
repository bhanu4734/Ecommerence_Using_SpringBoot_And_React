import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingBag, Search, LogOut, Menu, X, User, LayoutDashboard, Package, Truck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../hooks/useCartContext'
import { useCategories } from '../../hooks/useCategories'
import Logo from '../brand/Logo'

const NAV = [
  { to: '/user/home', label: 'Home' },
  { to: '/user/products', label: 'Shop all' },
  { to: '/user/orders', label: 'Orders' },
]

export default function Navbar() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const { user, logout, isAdmin } = useAuth()
  const { cart } = useCart()
  const { categories } = useCategories()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState(params.get('keyword') || '')
  const itemCount = cart?.itemCount || 0
  const activeCategory = pathname === '/user/products' ? params.get('categoryId') : null

  useEffect(() => { setMobileOpen(false) }, [pathname])
  useEffect(() => { if (pathname === '/user/products') setQuery(params.get('keyword') || '') }, [pathname, params])

  const handleLogout = () => { logout(); navigate('/login', { replace: true }) }
  const search = (e) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/user/products?keyword=${encodeURIComponent(q)}` : '/user/products')
  }

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement strip */}
      <div className="bg-ink text-paper/80 text-[11px] font-medium tracking-wide">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-center gap-2">
          <Truck size={13} className="text-primary-400" /> Free shipping on every order · Cancel any time before it ships
        </div>
      </div>

      <div className="bg-paper/90 backdrop-blur-xl border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 lg:gap-8 h-16">
            <Link to="/user/home" aria-label="Brivora home" className="flex-shrink-0"><Logo /></Link>

            <nav className="hidden lg:flex items-center gap-6" aria-label="Main">
              {NAV.map(({ to, label }) => (
                <NavLink key={to} to={to} end={to !== '/user/orders'}
                  className={({ isActive }) => `text-sm font-semibold transition-colors relative py-1
                    ${isActive && !(to === '/user/products' && activeCategory) ? 'text-ink after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:bg-primary-500 after:rounded-full' : 'text-stone-500 hover:text-ink'}`}>
                  {label}
                </NavLink>
              ))}
            </nav>

            <form onSubmit={search} role="search" className="hidden md:flex flex-1 max-w-md ml-auto relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search 800+ products, brands…"
                aria-label="Search products"
                className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-stone-200 text-sm placeholder:text-stone-400 focus:outline-none focus:border-ink focus:ring-0" />
            </form>

            <div className="flex items-center gap-1.5 ml-auto md:ml-0">
              {isAdmin && (
                <Link to="/admin/dashboard" title="Admin dashboard" aria-label="Admin dashboard"
                  className="p-2.5 rounded-full text-stone-600 hover:bg-stone-100 hover:text-ink transition-colors">
                  <LayoutDashboard size={19} />
                </Link>
              )}
              <Link to="/user/profile" title="My account" aria-label="My account"
                className="hidden md:flex p-2.5 rounded-full text-stone-600 hover:bg-stone-100 hover:text-ink transition-colors">
                <User size={19} />
              </Link>
              <Link to="/user/cart" aria-label={`Cart, ${itemCount} items`}
                className="relative flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-ink text-paper hover:bg-ink-muted transition-colors">
                <ShoppingBag size={17} />
                <span className="text-sm font-semibold tabular-nums">{itemCount}</span>
              </Link>
              <button type="button" onClick={handleLogout} title="Log out" aria-label="Log out"
                className="hidden md:flex p-2.5 rounded-full text-stone-500 hover:bg-red-50 hover:text-red-600 transition-colors">
                <LogOut size={18} />
              </button>
              <button type="button" aria-label="Menu" onClick={() => setMobileOpen((v) => !v)} className="lg:hidden p-2.5 rounded-full text-stone-600 hover:bg-stone-100">
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Category rail */}
        {categories.length > 0 && (
          <div className="hidden lg:block border-t border-stone-200/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <nav className="flex gap-1 overflow-x-auto no-scrollbar py-1.5" aria-label="Categories">
                {categories.map((c) => {
                  const active = String(c.id) === activeCategory
                  return (
                    <Link key={c.id} to={`/user/products?categoryId=${c.id}`}
                      className={`flex-shrink-0 px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${active ? 'bg-ink text-paper' : 'text-stone-600 hover:bg-stone-100 hover:text-ink'}`}>
                      {c.name}
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-paper border-b border-stone-200 overflow-hidden">
            <div className="px-4 py-4 space-y-4">
              <form onSubmit={search} role="search" className="relative md:hidden">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" aria-label="Search products"
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white border border-stone-200 text-sm focus:outline-none focus:border-ink" />
              </form>
              <div className="grid grid-cols-3 gap-2">
                {[...NAV, { to: '/user/profile', label: 'Account' }].map(({ to, label }) => (
                  <Link key={to} to={to} className={`px-3 py-2.5 rounded-xl text-sm font-semibold text-center ${pathname.startsWith(to) ? 'bg-ink text-paper' : 'bg-white border border-stone-200 text-stone-700'}`}>{label}</Link>
                ))}
              </div>
              <div>
                <p className="eyebrow mb-2">Categories</p>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => (
                    <Link key={c.id} to={`/user/products?categoryId=${c.id}`} className="px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-stone-200 text-stone-700">{c.name}</Link>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-stone-200">
                <span className="text-sm text-stone-600 flex items-center gap-2"><Package size={15} /> {user?.name}</span>
                <button type="button" onClick={handleLogout} className="flex items-center gap-2 text-sm font-semibold text-red-600"><LogOut size={15} /> Log out</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
