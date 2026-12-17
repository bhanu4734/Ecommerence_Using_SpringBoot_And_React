import { useId } from 'react'

export default function Input({ label, icon: Icon, error, className = '', id, rows, ...props }) {
  const autoId = useId()
  const inputId = id || autoId
  const fieldClass = 'flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none'

  return (
    <div className={className}>
      {label && <label htmlFor={inputId} className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>}
      <div className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border bg-white transition-colors duration-200
        ${error ? 'border-red-300' : 'border-stone-200 focus-within:border-ink'}`}>
        {Icon && <Icon size={16} className={error ? 'text-red-400' : 'text-slate-400'} />}
        {rows ? (
          <textarea id={inputId} rows={rows} aria-invalid={!!error} {...props} className={`${fieldClass} resize-none`} />
        ) : (
          <input id={inputId} aria-invalid={!!error} {...props} className={fieldClass} />
        )}
      </div>
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  )
}
