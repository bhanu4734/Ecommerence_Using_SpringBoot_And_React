import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, CreditCard, Smartphone, Building, Truck, CheckCircle, Wallet } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { orderService } from '../../services'
import { useCart } from '../../hooks/useCartContext'
import { useAuth } from '../../context/AuthContext'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import { formatPrice } from '../../utils/format'

const METHODS = [
  { value: 'UPI', label: 'UPI', icon: Smartphone },
  { value: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
  { value: 'DEBIT_CARD', label: 'Debit Card', icon: Wallet },
  { value: 'NET_BANKING', label: 'Net Banking', icon: Building },
  { value: 'COD', label: 'Cash on Delivery', icon: Truck },
]

export default function CheckoutPage() {
  const { user } = useAuth()
  const { cart, loading: cartLoading, fetchCart } = useCart()
  const [form, setForm] = useState({ address: user?.address || '', paymentMethod: 'UPI' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [placedOrder, setPlacedOrder] = useState(null)
  const items = cart?.items || []

  const handleSubmit = async (e) => {
    e.preventDefault()
    const address = form.address.trim()
    if (address.length < 10) { setError('Please enter your full delivery address'); return }
    setError(null)
    setSubmitting(true)
    try {
      // One request: the server creates the order and its payment atomically and empties the cart.
      const order = await orderService.placeOrder({ shippingAddress: address, paymentMethod: form.paymentMethod })
      setPlacedOrder(order)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
      fetchCart() // always resync (stock or prices may have changed)
    }
  }

  if (placedOrder) return (
    <div className="max-w-md mx-auto text-center py-20 px-4">
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center mx-auto"><CheckCircle size={32} className="text-emerald-500" /></div>
        <h1 className="text-2xl font-bold text-slate-900">Order placed!</h1>
        <p className="text-slate-500">
          Order #{placedOrder.id} for {formatPrice(placedOrder.totalAmount)} is confirmed.
          {placedOrder.paymentMethod === 'COD' ? ' Pay in cash when it arrives.' : ' Payment received.'}
        </p>
        <div className="flex gap-3 justify-center">
          <Link to="/user/orders"><Button>View Orders</Button></Link>
          <Link to="/user/products"><Button variant="outline">Continue Shopping</Button></Link>
        </div>
      </motion.div>
    </div>
  )

  if (!cartLoading && items.length === 0 && !submitting) return <Navigate to="/user/cart" replace />
  const hasUnavailable = items.some((i) => !i.available)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/user/cart" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-primary-600 font-medium mb-6"><ArrowLeft size={15} /> Back to Cart</Link>
      <div className="mb-8"><p className="eyebrow mb-2">Final step</p><h1 className="text-4xl font-semibold text-ink">Checkout</h1></div>
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6 items-start" noValidate>
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5 space-y-3">
            <label htmlFor="address" className="font-bold text-slate-900 flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-primary-50 border border-primary-200 text-primary-600 text-xs font-bold flex items-center justify-center">1</span>Shipping Address</label>
            <textarea id="address" value={form.address} maxLength={255} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} rows={3} placeholder="House no., street, city, state, PIN code"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 resize-none ${error ? 'border-red-300 focus:ring-red-100' : 'border-slate-200 focus:border-primary-400 focus:ring-primary-100'}`} />
            {error && <p className="text-xs text-red-500">{error}</p>}
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2"><span className="w-6 h-6 rounded-full bg-primary-50 border border-primary-200 text-primary-600 text-xs font-bold flex items-center justify-center">2</span>Payment Method</h2>
            <div className="grid grid-cols-2 gap-3" role="radiogroup">
              {METHODS.map(({ value, label, icon: Icon }) => (
                <button key={value} type="button" role="radio" aria-checked={form.paymentMethod === value} onClick={() => setForm((f) => ({ ...f, paymentMethod: value }))}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm font-medium transition-all text-left ${form.paymentMethod === value ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">Demo store: no real payment is charged.</p>
          </Card>
        </div>
        <Card className="p-5 sticky top-20 space-y-4">
          <h2 className="font-bold text-slate-900">Summary</h2>
          <div className="space-y-2 text-sm border-b border-slate-100 pb-3 max-h-60 overflow-y-auto">
            {items.map((i) => (
              <div key={i.id} className="flex justify-between gap-3">
                <span className="text-slate-600 truncate">{i.productName} × {i.quantity}</span>
                <span className="text-slate-700 flex-shrink-0">{formatPrice(i.subtotal)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-1"><span className="text-slate-500">Shipping</span><span className="text-emerald-600">Free</span></div>
          </div>
          <div className="flex justify-between"><span className="font-bold">Total</span><span className="font-display font-semibold text-ink text-2xl">{formatPrice(cart?.totalAmount)}</span></div>
          <Button type="submit" variant="accent" size="lg" loading={submitting} disabled={hasUnavailable || items.length === 0} className="w-full">Place order</Button>
          {hasUnavailable && <p className="text-xs text-amber-600">Some items are unavailable. <Link to="/user/cart" className="underline">Update your cart</Link>.</p>}
        </Card>
      </form>
    </div>
  )
}
