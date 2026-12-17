import { useState, useEffect, useCallback, Fragment } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { orderService, adminService } from '../../services'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'
import { formatPrice, formatDate, humanize, ORDER_STATUS_COLOR, PAYMENT_STATUS_COLOR } from '../../utils/format'

const FILTERS = ['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
const PAGE_SIZE = 20

export default function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || 'ALL'
  const page = Math.max(0, parseInt(params.get('page') || '0', 10) || 0)

  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 })
  const [counts, setCounts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)

  const fetchOrders = useCallback(() => {
    setLoading(true)
    setError(null)
    orderService.getAll({ page, size: PAGE_SIZE, status: status === 'ALL' ? undefined : status })
      .then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [page, status])
  const fetchCounts = useCallback(() => {
    adminService.stats().then((s) => setCounts({ ...s.ordersByStatus, ALL: s.orders })).catch(() => {})
  }, [])

  useEffect(fetchOrders, [fetchOrders])
  useEffect(fetchCounts, [fetchCounts])

  const go = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next)
    setExpanded(null)
  }

  const applyStatus = async (order, next) => {
    setUpdatingId(order.id)
    try {
      const updated = await orderService.updateStatus(order.id, next)
      setData((d) => ({ ...d, content: d.content.map((o) => (o.id === updated.id ? updated : o)) }))
      toast.success(`Order #${order.id} → ${humanize(next)}`)
      fetchCounts()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setUpdatingId(null)
      setCancelTarget(null)
    }
  }

  const onStatusChange = (order, next) => {
    if (!next) return
    if (next === 'CANCELLED') setCancelTarget(order) // restocks and refunds, so confirm first
    else applyStatus(order, next)
  }

  return (
    <div className="space-y-6">
      <div><p className="eyebrow mb-2">Fulfilment</p><h1 className="text-4xl font-semibold text-ink">Orders</h1></div>
      <div className="flex gap-1.5 flex-wrap">
        {FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => go({ status: f === 'ALL' ? '' : f, page: '' })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${status === f ? 'bg-ink text-paper' : 'bg-white border border-stone-200 text-stone-600 hover:border-ink'}`}>
            {humanize(f)}{counts && <span className={`ml-1.5 tabular-nums ${status === f ? 'text-paper/60' : 'text-stone-400'}`}>{counts[f] ?? 0}</span>}
          </button>
        ))}
      </div>

      {error ? <ErrorState message={error} onRetry={fetchOrders} /> : loading && data.content.length === 0 ? <Loader /> : data.content.length === 0 ? (
        <div className="text-center py-16 text-stone-500">No orders</div>
      ) : (
        <Card className={`overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="border-b border-stone-200 bg-stone-50">{['Order', 'Customer', 'Amount', 'Payment', 'Status', 'Placed', 'Next step'].map((h) => <th key={h} className="text-left px-4 py-3 text-[11px] font-bold text-stone-500 uppercase tracking-[0.12em]">{h}</th>)}</tr></thead>
            <tbody>{data.content.map((o) => (
              <Fragment key={o.id}>
                <tr className="border-b border-stone-100 hover:bg-stone-50/60 transition-colors">
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => setExpanded(expanded === o.id ? null : o.id)} aria-expanded={expanded === o.id}
                      className="flex items-center gap-1 text-sm font-semibold text-ink hover:text-primary-700">
                      #{o.id} {expanded === o.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  </td>
                  <td className="px-4 py-3"><p className="text-sm text-ink">{o.userName}</p><p className="text-xs text-stone-500">{o.userEmail}</p></td>
                  <td className="px-4 py-3 text-sm font-semibold text-ink whitespace-nowrap tabular-nums">{formatPrice(o.totalAmount)}</td>
                  <td className="px-4 py-3">
                    {o.paymentMethod ? <><p className="text-xs text-stone-500 mb-0.5">{humanize(o.paymentMethod)}</p><Badge color={PAYMENT_STATUS_COLOR[o.paymentStatus] || 'slate'}>{humanize(o.paymentStatus)}</Badge></> : <span className="text-xs text-stone-400">—</span>}
                  </td>
                  <td className="px-4 py-3"><Badge color={ORDER_STATUS_COLOR[o.status] || 'slate'}>{humanize(o.status)}</Badge></td>
                  <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-3">
                    {o.allowedNextStatuses?.length ? (
                      <select value="" disabled={updatingId === o.id} onChange={(e) => onStatusChange(o, e.target.value)} aria-label={`Change status of order ${o.id}`}
                        className="text-xs px-3 py-1.5 rounded-full border border-stone-300 bg-white focus:outline-none focus:border-ink disabled:opacity-50">
                        <option value="">Move to…</option>
                        {o.allowedNextStatuses.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                      </select>
                    ) : <span className="text-xs text-stone-400">Final</span>}
                  </td>
                </tr>
                {expanded === o.id && (
                  <tr className="bg-stone-50 border-b border-stone-200">
                    <td colSpan={7} className="px-4 py-4">
                      <p className="text-xs text-stone-500 mb-2"><span className="font-semibold text-stone-700">Ship to:</span> {o.shippingAddress}</p>
                      <div className="space-y-1">
                        {o.items?.map((i) => (
                          <div key={i.id} className="flex justify-between text-sm text-stone-700">
                            <span>{i.productName} × {i.quantity} <span className="text-stone-400">@ {formatPrice(i.unitPrice)}</span></span>
                            <span className="font-medium tabular-nums">{formatPrice(i.subtotal)}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}</tbody>
          </table></div>
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 text-sm text-stone-500">
              <span>Page {page + 1} of {data.totalPages} · {data.totalElements.toLocaleString('en-IN')} orders</span>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => go({ page: page - 1 ? String(page - 1) : '' })} className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center disabled:opacity-30"><ChevronLeft size={15} /></button>
                <button type="button" aria-label="Next page" disabled={page >= data.totalPages - 1} onClick={() => go({ page: String(page + 1) })} className="w-8 h-8 rounded-full border border-stone-300 flex items-center justify-center disabled:opacity-30"><ChevronRight size={15} /></button>
              </div>
            </div>
          )}
        </Card>
      )}
      <ConfirmDialog open={!!cancelTarget} title={`Cancel order #${cancelTarget?.id}?`}
        message="Items are returned to stock and a completed payment is marked as refunded. This cannot be undone."
        confirmLabel="Cancel order" loading={updatingId === cancelTarget?.id}
        onConfirm={() => applyStatus(cancelTarget, 'CANCELLED')} onClose={() => setCancelTarget(null)} />
    </div>
  )
}
