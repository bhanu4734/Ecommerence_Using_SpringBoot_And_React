import { Link } from 'react-router-dom'
import { Plus, Check, Loader2 } from 'lucide-react'
import { useCart } from '../../hooks/useCartContext'
import { Skeleton } from '../ui/Loader'
import ProductArt from './ProductArt'
import { formatPrice } from '../../utils/format'

export default function ProductCard({ product: p }) {
  const { cart, addToCart, pendingId } = useCart()
  const inStock = p.stockQuantity > 0
  const adding = pendingId === `p-${p.id}`
  const inCart = cart?.items?.some((i) => i.productId === p.id)

  return (
    <article className="group flex flex-col h-full">
      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-stone-100">
        <Link to={`/user/products/${p.id}`} className="block w-full h-full" tabIndex={-1} aria-hidden>
          <ProductArt src={p.imageUrl} name={p.name} category={p.categoryName} brand={p.brand}
            imgClassName="group-hover:scale-[1.04] transition-transform duration-500" />
        </Link>
        {!inStock && <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-ink text-paper text-[10px] font-bold uppercase tracking-wider">Sold out</span>}
        {inStock && p.stockQuantity <= 5 && <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-primary-600 text-white text-[10px] font-bold uppercase tracking-wider">Only {p.stockQuantity} left</span>}
        {inStock && (
          <button type="button" onClick={() => addToCart(p.id, 1)} disabled={adding}
            aria-label={`Add ${p.name} to cart`}
            className={`absolute bottom-3 right-3 w-10 h-10 rounded-full flex items-center justify-center shadow-glass-lg transition-all
              ${inCart ? 'bg-ink text-paper' : 'bg-white text-ink hover:bg-ink hover:text-paper'}
              md:opacity-0 md:translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 focus:translate-y-0 disabled:opacity-60`}>
            {adding ? <Loader2 size={16} className="animate-spin" /> : inCart ? <Check size={16} /> : <Plus size={18} />}
          </button>
        )}
      </div>
      <div className="pt-3 flex flex-col flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500 truncate">{p.brand || p.categoryName}</p>
        <Link to={`/user/products/${p.id}`} className="mt-1 text-sm font-semibold text-ink leading-snug line-clamp-2 hover:text-primary-700 transition-colors">{p.name}</Link>
        <p className="mt-auto pt-2 font-display text-lg font-semibold text-ink">{formatPrice(p.price)}</p>
      </div>
    </article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[4/5] rounded-2xl" />
      <div className="pt-3 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-5 w-20" />
      </div>
    </div>
  )
}
