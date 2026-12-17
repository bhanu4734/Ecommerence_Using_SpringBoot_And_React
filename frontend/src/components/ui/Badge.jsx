const colorMap = {
  blue: 'bg-primary-50 text-primary-800 ring-primary-200',
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  yellow: 'bg-amber-50 text-amber-800 ring-amber-200',
  purple: 'bg-violet-50 text-violet-800 ring-violet-200',
  slate: 'bg-stone-100 text-stone-700 ring-stone-200',
  ink: 'bg-ink text-paper ring-ink',
}

export default function Badge({ children, color = 'blue', className = '' }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ring-1 ring-inset ${colorMap[color] || colorMap.slate} ${className}`}>
      {children}
    </span>
  )
}
