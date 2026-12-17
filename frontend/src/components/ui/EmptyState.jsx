export default function EmptyState({ icon = '📦', title, description, action }) {
  return (
    <div className="text-center py-16">
      <div className="text-4xl mb-3" aria-hidden>{icon}</div>
      <p className="font-semibold text-slate-800 mb-1">{title}</p>
      {description && <p className="text-sm text-slate-500 mb-4">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="text-center py-16">
      <div className="text-4xl mb-3" aria-hidden>⚠️</div>
      <p className="font-semibold text-slate-800 mb-1">Something went wrong</p>
      <p className="text-sm text-slate-500 mb-4">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-sm font-semibold text-primary-600 hover:underline">Try again</button>
      )}
    </div>
  )
}
