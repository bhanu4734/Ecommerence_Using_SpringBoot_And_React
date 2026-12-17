import { Loader2 } from 'lucide-react'
import Logo from '../brand/Logo'

export function Loader({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20">
      <Loader2 size={28} className="animate-spin text-primary-600" />
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div className={`bg-gradient-to-r from-stone-100 via-stone-200/70 to-stone-100 bg-[length:200%_100%] animate-shimmer rounded-lg ${className}`} />
  )
}

export function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="flex flex-col items-center gap-4 animate-pulse">
        <Logo size="lg" />
      </div>
    </div>
  )
}
