import { useState } from 'react'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Lock, User, Phone, MapPin, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import Logo from '../components/brand/Logo'

export default function AuthPage({ mode: initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode)
  const { login, register, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Once logged in, the redirect below takes over (no separate navigate call, which would race with it).
  const goHome = () => {}

  const switchMode = (m) => {
    setMode(m)
    navigate(m === 'login' ? '/login' : '/register', { replace: true, state: location.state })
  }

  if (isAuthenticated) {
    // Return to the page that required login, when it is one this user may see.
    const from = location.state?.from
    const isAdmin = user?.role === 'ADMIN'
    const allowed = from?.pathname && (isAdmin ? from.pathname.startsWith('/admin') : from.pathname.startsWith('/user'))
    return <Navigate to={allowed ? `${from.pathname}${from.search || ''}` : isAdmin ? '/admin/dashboard' : '/user/home'} replace />
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-paper">
      {/* Brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between bg-ink text-paper p-14 overflow-hidden">
        <div className="absolute -right-32 -top-32 w-[28rem] h-[28rem] rounded-full bg-primary-600/25 blur-3xl" />
        <div className="absolute -left-20 bottom-10 w-72 h-72 rounded-full border border-paper/10" />
        <Logo light size="lg" />
        <div className="relative">
          <h1 className="text-6xl font-semibold leading-[0.95]">
            Everyday things,<br /><span className="italic font-normal text-primary-300">thoughtfully</span> chosen.
          </h1>
          <p className="mt-6 text-paper/60 text-lg max-w-md">Hundreds of products across 22 departments, with free shipping on every order.</p>
        </div>
        <div className="relative flex gap-10 text-sm">
          {[['800+', 'Products'], ['22', 'Departments'], ['₹0', 'Shipping']].map(([n, l]) => (
            <div key={l}><p className="font-display text-3xl font-semibold text-paper">{n}</p><p className="text-paper/50">{l}</p></div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="w-full max-w-md">
          <div className="lg:hidden mb-10 flex justify-center"><Logo size="lg" /></div>
          <p className="eyebrow mb-2">{mode === 'login' ? 'Welcome back' : 'Join Brivora'}</p>
          <h2 className="text-4xl font-semibold text-ink mb-8">{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>

          <div className="flex p-1 rounded-full bg-stone-200/60 mb-8" role="tablist">
            {['login', 'register'].map((tab) => (
              <button key={tab} type="button" role="tab" aria-selected={mode === tab} onClick={() => switchMode(tab)}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-full transition-all ${mode === tab ? 'bg-white text-ink shadow-sm' : 'text-stone-500 hover:text-ink'}`}>
                {tab === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {mode === 'login'
              ? <LoginForm key="login" onLogin={login} onSuccess={goHome} />
              : <RegisterForm key="register" onRegister={register} onSuccess={goHome} setMode={switchMode} />}
          </AnimatePresence>

          <div className="mt-10 p-4 rounded-2xl border border-dashed border-stone-300">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500 mb-2">Demo accounts</p>
            <div className="space-y-1 text-xs font-mono text-stone-600">
              <p><span className="text-primary-700 font-semibold">Admin</span> admin@ecommerce.com / admin123</p>
              <p><span className="text-sage-700 font-semibold">Customer</span> john@example.com / john123</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function LoginForm({ onLogin, onSuccess }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email'
    if (!form.password) e.password = 'Password is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const user = await onLogin(form.email, form.password)
      toast.success(`Welcome back, ${user.name}!`)
      onSuccess(user)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-5"
    >
      <FormField icon={Mail} label="Email" type="email" value={form.email}
        onChange={v => setForm(f => ({ ...f, email: v }))} error={errors.email}
        placeholder="you@example.com" />
      <FormField icon={Lock} label="Password" type={showPw ? 'text' : 'password'}
        value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))}
        error={errors.password} placeholder="••••••••"
        suffix={<button type="button" onClick={() => setShowPw(!showPw)} className="text-slate-400 hover:text-slate-600 transition-colors">
          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>} />

      <motion.button
        type="submit"
        disabled={loading}
        whileTap={{ scale: 0.98 }}
        className="w-full py-3.5 bg-ink hover:bg-ink-muted text-paper font-semibold rounded-full
          transition-colors duration-200 disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
      >
        {loading ? <Loader2 size={18} className="animate-spin" /> : <>Sign In <ArrowRight size={16} /></>}
      </motion.button>
    </motion.form>
  )
}

function RegisterForm({ onRegister, onSuccess, setMode }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'
    if (!form.email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'At least 6 characters'
    if (form.phone && !/^[+\d\s-]{7,20}$/.test(form.phone)) e.phone = 'Invalid phone number'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const user = await onRegister(form)
      toast.success('Account created!')
      onSuccess(user)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4"
    >
      <FormField icon={User} label="Full Name" value={form.name}
        onChange={v => setForm(f => ({ ...f, name: v }))} error={errors.name} placeholder="John Doe" />
      <FormField icon={Mail} label="Email" type="email" value={form.email}
        onChange={v => setForm(f => ({ ...f, email: v }))} error={errors.email} placeholder="you@example.com" />
      <FormField icon={Lock} label="Password" type="password" value={form.password}
        onChange={v => setForm(f => ({ ...f, password: v }))} error={errors.password} placeholder="••••••••" />
      <div className="grid grid-cols-2 gap-3">
        <FormField icon={Phone} label="Phone" value={form.phone}
          onChange={v => setForm(f => ({ ...f, phone: v }))} error={errors.phone} placeholder="Optional" />
        <FormField icon={MapPin} label="Address" value={form.address}
          onChange={v => setForm(f => ({ ...f, address: v }))} placeholder="Optional" />
      </div>

      <motion.button
        type="submit"
        disabled={loading}
        whileTap={{ scale: 0.98 }}
        className="w-full py-3.5 bg-ink hover:bg-ink-muted text-paper font-semibold rounded-full
          transition-colors duration-200 disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
      >
        {loading ? <Loader2 size={18} className="animate-spin" /> : <>Create Account <ArrowRight size={16} /></>}
      </motion.button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{' '}
        <button type="button" onClick={() => setMode('login')} className="text-primary-700 font-semibold hover:underline">Sign in</button>
      </p>
    </motion.form>
  )
}

function FormField({ icon: Icon, label, type = 'text', value, onChange, error, placeholder, suffix }) {
  const id = `field-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>
      <div className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border bg-white transition-colors duration-200
        ${error ? 'border-red-300' : 'border-stone-200 focus-within:border-ink'}`}>
        <Icon size={16} className={error ? 'text-red-400' : 'text-slate-400'} />
        <input
          id={id}
          type={type}
          autoComplete={type === 'password' ? 'current-password' : type === 'email' ? 'email' : undefined}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
        />
        {suffix}
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
