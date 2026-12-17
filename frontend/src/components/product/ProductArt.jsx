import { useState } from 'react'
import { categoryMeta } from '../../utils/categoryMeta'

/**
 * Product image, or, when there is none (or it fails to load), a designed tile:
 * category-tinted backdrop, the category icon, and the brand as a small label.
 */
export default function ProductArt({ src, name, category, brand, className = '', iconSize = 40, imgClassName = '' }) {
  const [failed, setFailed] = useState(false)
  const { icon: Icon, bg, fg } = categoryMeta(category)

  if (src && !failed) {
    return <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className={`w-full h-full object-cover ${imgClassName}`} />
  }
  return (
    <div className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, #ffffffaa 0%, transparent 55%), ${bg}` }}
      role="img" aria-label={name}>
      <div className="absolute -right-6 -bottom-6 w-2/3 aspect-square rounded-full opacity-[0.08]" style={{ background: fg }} />
      <Icon size={iconSize} strokeWidth={1.4} style={{ color: fg }} />
      {brand && (
        <span className="absolute left-3 bottom-3 text-[10px] font-bold uppercase tracking-[0.16em] opacity-70" style={{ color: fg }}>
          {brand}
        </span>
      )}
    </div>
  )
}
