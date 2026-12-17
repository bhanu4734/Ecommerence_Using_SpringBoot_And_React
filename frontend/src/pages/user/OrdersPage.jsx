import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Package, ChevronDown, ChevronUp } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { orderService } from '../../services'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import EmptyState, { ErrorState } from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'
import { formatPrice, formatDate, humanize, ORDER_STATUS_COLOR, PAYMENT_STATUS_COLOR } from '../../utils/format'
import ProductArt from '../../components/product/ProductArt'

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    orderService.getMine().then((o) => setOrders(o || [])).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const confirmCancel = async () => {
    setCancelling(true)
    try {
      const updated = await orderService.cancel(cancelTarget.id)
      setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)))
      toast.success(`Order #${updated.id} cancelled`)
      setCancelTarget(null)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <Loader text="Loading orders..." />

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8"><p className="eyebrow mb-2">Your</p><h1 className="text-4xl font-semibold text-ink">Orders</h1></div>
      {error ? <ErrorState message={error} onRetry={load} /> : orders.length === 0 ? (
        <EmptyState icon="📦" title="No orders yet" description="Place your first order!"
          action={<Link to="/user/products"><Button>Start Shopping</Button></Link>} />
      ) : (
        <div className="space-y-3">
          {orders.map((o, i) => <OrderCard key={o.id} order={o} index={i} onCancel={() => setCancelTarget(o)} />)}
        </div>
      )}
      <ConfirmDialog open={!!cancelTarget} title={`Cancel order #${cancelTarget?.id}?`}
        message="The items go back into stock. Any online payment will be marked as refunded."
        confirmLabel="Cancel order" loading={cancelling} onConfirm={confirmCancel} onClose={() => setCancelTarget(null)} />
    </div>
  )
}

function OrderCard({ order, index, onCancel }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.05 }}>
      <Card className="overflow-hidden">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className="w-full flex flex-wrap gap-3 items-center justify-between p-4 text-left hover:bg-slate-50/50 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-ink text-paper flex items-center justify-center"><Package size={16} /></div>
            <div>
              <p className="text-sm font-semibold text-slate-800">Order #{order.id}</p>
              <p className="text-xs text-slate-400 mt-0.5">{formatDate(order.createdAt)} · {order.items?.length} {order.items?.length === 1 ? 'item' : 'items'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge color={ORDER_STATUS_COLOR[order.status] || 'slate'}>{humanize(order.status)}</Badge>
            <span className="font-display font-semibold text-ink">{formatPrice(order.totalAmount)}</span>
            {open ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
          </div>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-slate-100">
              <div className="p-4 space-y-3">
                <div className="grid sm:grid-cols-2 gap-2 text-sm">
                  <p className="text-slate-500"><span className="font-medium text-slate-400">Ship to:</span> {order.shippingAddress}</p>
                  {order.paymentMethod && (
                    <p className="text-slate-500 sm:text-right">
                      <span className="font-medium text-slate-400">Payment:</span> {humanize(order.paymentMethod)}{' '}
                      <Badge color={PAYMENT_STATUS_COLOR[order.paymentStatus] || 'slate'}>{humanize(order.paymentStatus)}</Badge>
                    </p>
                  )}
                </div>
                {order.items?.map((item) => (
                  <div key={item.id} className="flex gap-3 items-center p-3 rounded-xl bg-slate-50">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-100 flex-shrink-0"><ProductArt src={item.productImage} name={item.productName} category={item.categoryName} iconSize={18} /></div>
                    <div className="flex-1 min-w-0">
                      <Link to={`/user/products/${item.productId}`} className="text-sm text-slate-700 truncate block hover:text-primary-600">{item.productName}</Link>
                      <p className="text-xs text-slate-400">{item.quantity} × {formatPrice(item.unitPrice)}</p>
                    </div>
                    <span className="text-sm font-semibold text-slate-600">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
                {order.cancellable && (
                  <div className="flex justify-end pt-1">
                    <Button variant="danger" size="sm" onClick={onCancel}>Cancel order</Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}
