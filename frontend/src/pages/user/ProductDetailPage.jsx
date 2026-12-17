import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ShoppingBag, Minus, Plus, Truck, ShieldCheck, RotateCcw, ChevronRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { productService } from '../../services'
import { useCart } from '../../hooks/useCartContext'
import Button from '../../components/ui/Button'
import { Loader } from '../../components/ui/Loader'
import EmptyState from '../../components/ui/EmptyState'
import ProductArt from '../../components/product/ProductArt'
import ProductCard from '../../components/product/ProductCard'
import { formatPrice } from '../../utils/format'

const MAX_PER_ADD = 10

export default function ProductDetailPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [qty, setQty] = useState(1)
  const { cart, addToCart, pendingId } = useCart()

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setQty(1)
    productService.getById(id)
      .then((p) => {
        if (cancelled) return
        setProduct(p)
        return productService.getAll({ categoryId: p.categoryId, size: 5, inStock: true, sortBy: 'createdAt', direction: 'desc' })
          .then((r) => { if (!cancelled) setRelated(r.content.filter((x) => x.id !== p.id).slice(0, 4)) })
      })
      .catch((e) => { if (!cancelled) setError(e.status === 404 ? 'This product does not exist or is no longer available.' : e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [id])

  if (loading) return <Loader text="Loading product..." />
  if (error || !product) {
    return <EmptyState icon="🔎" title="Product not found" description={error}
      action={<Link to="/user/products"><Button>Back to the shop</Button></Link>} />
  }

  const inCart = cart?.items?.find((i) => i.productId === product.id)?.quantity || 0
  const maxQty = Math.max(0, Math.min(MAX_PER_ADD, product.stockQuantity - inCart))
  const inStock = product.stockQuantity > 0

  const handleAdd = async () => {
    const ok = await addToCart(product.id, Math.min(qty, maxQty))
    if (ok) setQty(1)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <nav className="flex items-center gap-1.5 text-xs text-stone-500 mb-8" aria-label="Breadcrumb">
        <Link to="/user/home" className="hover:text-ink">Home</Link><ChevronRight size={12} />
        <Link to={`/user/products?categoryId=${product.categoryId}`} className="hover:text-ink">{product.categoryName}</Link><ChevronRight size={12} />
        <span className="text-ink truncate max-w-[50vw]">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="aspect-square rounded-[2rem] overflow-hidden bg-stone-100 md:sticky md:top-40">
            <ProductArt src={product.imageUrl} name={product.name} category={product.categoryName} brand={product.brand} iconSize={120} />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }} className="flex flex-col">
          <p className="eyebrow">{product.brand || product.categoryName}</p>
          <h1 className="mt-3 text-4xl lg:text-5xl font-semibold text-ink leading-[1.05]">{product.name}</h1>
          <p className="mt-5 font-display text-3xl font-semibold text-ink">{formatPrice(product.price)}</p>
          <p className="text-xs text-stone-500 mt-1">Inclusive of all taxes · Free shipping</p>

          {product.description && <p className="mt-6 text-stone-600 leading-relaxed whitespace-pre-line">{product.description}</p>}

          <div className="mt-6 flex items-center gap-2 text-sm">
            <span className={`w-2 h-2 rounded-full ${!inStock ? 'bg-red-500' : product.stockQuantity <= 5 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            <span className="font-medium text-ink">
              {!inStock ? 'Out of stock' : product.stockQuantity <= 5 ? `Only ${product.stockQuantity} left` : 'In stock, ready to ship'}
            </span>
            {inCart > 0 && <span className="text-stone-500">· {inCart} in your bag</span>}
          </div>

          {inStock && product.active && (
            maxQty === 0 ? (
              <p className="mt-6 text-sm text-amber-700 bg-amber-50 rounded-xl px-4 py-3">You already have all available units in your bag.</p>
            ) : (
              <div className="mt-8 flex gap-3">
                <div className="flex items-center rounded-full border border-stone-300 bg-white">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="w-11 h-12 flex items-center justify-center disabled:opacity-30"><Minus size={15} /></button>
                  <span className="w-8 text-center font-semibold tabular-nums">{Math.min(qty, maxQty)}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty} className="w-11 h-12 flex items-center justify-center disabled:opacity-30"><Plus size={15} /></button>
                </div>
                <Button onClick={handleAdd} loading={pendingId === `p-${product.id}`} variant="accent" size="lg" className="flex-1">
                  <ShoppingBag size={17} /> Add to bag
                </Button>
              </div>
            )
          )}

          <div className="mt-10 grid grid-cols-3 gap-px rounded-2xl overflow-hidden bg-stone-200 border border-stone-200 text-center">
            {[[Truck, 'Free shipping'], [ShieldCheck, 'Secure checkout'], [RotateCcw, 'Easy cancellation']].map(([Icon, t]) => (
              <div key={t} className="bg-paper px-3 py-4"><Icon size={18} className="mx-auto text-primary-600 mb-1.5" /><p className="text-xs font-semibold text-ink">{t}</p></div>
            ))}
          </div>

          <dl className="mt-8 divide-y divide-stone-200 border-y border-stone-200 text-sm">
            {[['Brand', product.brand || '—'], ['Department', product.categoryName], ['SKU', `BRV-${String(product.id).padStart(5, '0')}`]].map(([l, v]) => (
              <div key={l} className="flex justify-between py-3"><dt className="text-stone-500">{l}</dt><dd className="font-medium text-ink">{v}</dd></div>
            ))}
          </dl>
        </motion.div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-3xl font-semibold text-ink">More from {product.categoryName}</h2>
            <Link to={`/user/products?categoryId=${product.categoryId}`} className="text-sm font-semibold hover:text-primary-700">View all</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  )
}
