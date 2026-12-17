export const BRAND = 'Brivora'

/** Brivora wordmark: a serif "b" monogram with a clay dot, plus the name. */
export default function Logo({ size = 'md', light = false, showName = true, className = '' }) {
  const box = { sm: 'w-7 h-7 text-base rounded-lg', md: 'w-9 h-9 text-lg rounded-xl', lg: 'w-12 h-12 text-2xl rounded-2xl' }[size]
  const text = { sm: 'text-lg', md: 'text-xl', lg: 'text-3xl' }[size]
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`relative ${box} flex items-center justify-center font-display font-bold ${light ? 'bg-paper text-ink' : 'bg-ink text-paper'}`}>
        b
        <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-primary-500 ring-2 ring-paper" />
      </span>
      {showName && (
        <span className={`font-display font-semibold tracking-tight ${text} ${light ? 'text-paper' : 'text-ink'}`}>
          {BRAND.toLowerCase()}
        </span>
      )}
    </span>
  )
}
