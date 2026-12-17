import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ArrowRight, AlertTriangle } from 'lucide-react'
import { useCart } from '../../hooks/useCartContext'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'
import { formatPrice } from '../../utils/format'
import ProductArt from '../../components/product/ProductArt'

export default function CartPage() {
  const { cart, loading, pendingId, updateItem, removeItem, clearCart } = useCart()
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  if (loading && !cart?.items?.length) return <Loader text="Loading cart..." />
  const items = cart?.items || []
  const hasUnavailable = items.some((i) => !i.available)

  const handleClear = async () => {
    setClearing(true)
    await clearCart()
    setClearing(false)
    setConfirmClear(false)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="eyebrow mb-2">Your</p>
          <h1 className="text-4xl font-semibold text-ink">Shopping bag</h1>
        </div>
        {items.length > 0 && <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}><Trash2 size={13} /> Clear cart</Button>}
      </div>

      {items.length === 0 ? (
        <EmptyState icon="🛒" title="Your cart is empty" description="Start adding some products!"
          action={<Link to="/user/products"><Button>Start Shopping <ArrowRight size={15} /></Button></Link>} />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-3">
            {items.map((item) => {
              const busy = pendingId === `i-${item.id}`
              return (
                <Card key={item.id} className={`flex gap-4 p-4 ${busy ? 'opacity-60' : ''} ${!item.available ? 'border-amber-300' : ''}`}>
                  <Link to={`/user/products/${item.productId}`} className="flex-shrink-0">
                    <div className="w-20 h-24 rounded-xl overflow-hidden bg-stone-100">
                      <ProductArt src={item.productImage} name={item.productName} category={item.categoryName} iconSize={26} />
                    </div>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/user/products/${item.productId}`} className="text-sm font-semibold text-slate-800 hover:text-primary-600 transition-colors line-clamp-1">{item.productName}</Link>
                    <p className="text-sm font-bold text-primary-600 mt-1">{formatPrice(item.unitPrice)}</p>
                    {!item.available && (
                      <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                        <AlertTriangle size={12} />
                        {item.availableStock > 0 ? `Only ${item.availableStock} left — reduce the quantity` : 'No longer available — remove it to check out'}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end justify-between flex-shrink-0">
                    <button type="button" aria-label={`Remove ${item.productName}`} disabled={busy} onClick={() => removeItem(item.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"><Trash2 size={14} /></button>
                    <div>
                      <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden mb-1">
                        <button type="button" aria-label="Decrease quantity" disabled={busy}
                          onClick={() => (item.quantity > 1 ? updateItem(item.id, item.quantity - 1) : removeItem(item.id))}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50 disabled:opacity-40"><Minus size={11} /></button>
                        <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" disabled={busy || item.quantity >= item.availableStock}
                          onClick={() => updateItem(item.id, item.quantity + 1)}
                          className="px-2 py-1 text-slate-500 hover:bg-slate-50 disabled:opacity-40"><Plus size={11} /></button>
                      </div>
                      <p className="text-xs font-semibold text-slate-600 text-right">{formatPrice(item.subtotal)}</p>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
          <Card className="p-5 sticky top-20 space-y-4">
            <h2 className="font-bold text-slate-900">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Items ({cart.itemCount})</span><span className="font-medium">{formatPrice(cart.totalAmount)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Shipping</span><span className="text-emerald-600 font-medium">Free</span></div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <div className="flex justify-between mb-1"><span className="font-bold text-slate-900">Total</span><span className="font-display font-semibold text-ink text-2xl">{formatPrice(cart.totalAmount)}</span></div>
              <p className="text-[11px] text-slate-400">Prices include all taxes</p>
            </div>
            {hasUnavailable
              ? <Button className="w-full" disabled>Fix cart issues to checkout</Button>
              : <Link to="/user/checkout" className="block"><Button variant="accent" size="lg" className="w-full">Checkout <ArrowRight size={15} /></Button></Link>}
            <Link to="/user/products" className="block text-center text-xs text-slate-400 hover:text-primary-600 transition-colors">← Continue Shopping</Link>
          </Card>
        </div>
      )}

      <ConfirmDialog open={confirmClear} title="Clear cart?" message="All items will be removed from your cart."
        confirmLabel="Clear cart" loading={clearing} onConfirm={handleClear} onClose={() => setConfirmClear(false)} />
    </div>
  )
}
