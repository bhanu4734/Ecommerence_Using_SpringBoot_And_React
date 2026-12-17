import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

const variants = {
  primary: 'bg-ink text-paper hover:bg-ink-muted',
  accent: 'bg-primary-600 text-white hover:bg-primary-700 shadow-glow',
  outline: 'border border-stone-300 text-ink hover:border-ink bg-transparent',
  ghost: 'text-stone-600 hover:bg-stone-100 hover:text-ink',
  danger: 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100',
  light: 'bg-paper text-ink hover:bg-white',
}

const sizes = {
  sm: 'px-3 py-1.5 text-xs rounded-full gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-full gap-2',
  lg: 'px-7 py-3.5 text-sm rounded-full gap-2',
}

export default function Button({ children, variant = 'primary', size = 'md', loading = false, disabled, className = '', type = 'button', ...props }) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      type={type}
      {...props}
      // Applied after the spread so `loading` always disables the button (prevents double submits).
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center font-semibold transition-colors duration-200
        disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : children}
    </motion.button>
  )
}
