import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, AlertTriangle } from 'lucide-react'
import { adminService } from '../../services'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import { Skeleton } from '../../components/ui/Loader'
import { ErrorState } from '../../components/ui/EmptyState'
import BarChart from '../../components/admin/BarChart'
import { formatPrice, formatDate, humanize, ORDER_STATUS_COLOR } from '../../utils/format'

const compact = (v) => {
  const n = Number(v) || 0
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1)}Cr`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`
  if (n >= 1e3) return `₹${(n / 1e3).toFixed(0)}K`
  return `₹${n}`
}

function Kpi({ label, value, sub, to }) {
  const body = (
    <Card className="p-5 h-full group">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">{label}</p>
        {to && <ArrowUpRight size={15} className="text-stone-300 group-hover:text-ink transition-colors" />}
      </div>
      <p className="mt-3 font-display text-3xl font-semibold text-ink tabular-nums">{value}</p>
      {sub && <p className="text-xs text-stone-500 mt-1">{sub}</p>}
    </Card>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setError(null)
    adminService.stats().then(setStats).catch((e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    )
  }

  const statusTotal = Object.values(stats.ordersByStatus).reduce((a, b) => a + b, 0) || 1
  const last = stats.revenueByMonth.at(-1)
  const prev = stats.revenueByMonth.at(-2)
  const change = prev && Number(prev.revenue) > 0 ? ((Number(last.revenue) - Number(prev.revenue)) / Number(prev.revenue)) * 100 : null

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Overview</p>
        <h1 className="text-4xl font-semibold text-ink">Good to see you.</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Revenue" value={compact(stats.revenue)} sub={`Avg. order ${formatPrice(stats.averageOrderValue)}`} />
        <Kpi label="Orders" value={stats.orders.toLocaleString('en-IN')} sub={`${stats.ordersByStatus.PENDING + stats.ordersByStatus.CONFIRMED} awaiting processing`} to="/admin/orders" />
        <Kpi label="Customers" value={stats.customers.toLocaleString('en-IN')} sub={`+${stats.newCustomers30d} in the last 30 days`} to="/admin/users" />
        <Kpi label="Live products" value={stats.activeProducts.toLocaleString('en-IN')} sub={`${stats.categories} departments`} to="/admin/products" />
      </div>

      <div className="grid xl:grid-cols-[2fr_1fr] gap-4">
        <Card className="p-6">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
            <div>
              <h2 className="text-xl font-semibold text-ink">Revenue by month</h2>
              <p className="text-xs text-stone-500">Last 12 months, excluding cancelled orders</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-semibold text-ink tabular-nums">{formatPrice(last.revenue)}</p>
              <p className="text-xs text-stone-500">
                {last.month} so far{change != null && <> · <span className={change >= 0 ? 'text-emerald-700' : 'text-red-600'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(0)}%</span> vs {prev.month}</>}
              </p>
            </div>
          </div>
          <BarChart title="Revenue by month" data={stats.revenueByMonth} valueKey="revenue" labelKey="month" format={compact}
            secondary={{ key: 'orders', label: 'Orders' }} />
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold text-ink mb-1">Order pipeline</h2>
          <p className="text-xs text-stone-500 mb-5">All {stats.orders.toLocaleString('en-IN')} orders by status</p>
          <ul className="space-y-3.5">
            {Object.entries(stats.ordersByStatus).map(([status, count]) => (
              <li key={status}>
                <Link to={`/admin/orders?status=${status}`} className="block group">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-stone-700 group-hover:text-ink font-medium">{humanize(status)}</span>
                    <span className="tabular-nums text-ink font-semibold">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div className="h-full rounded-full bg-ink/80 group-hover:bg-primary-600 transition-colors" style={{ width: `${(count / statusTotal) * 100}%` }} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {stats.lowStockProducts > 0 && (
            <Link to="/admin/products" className="mt-6 flex items-center gap-2 rounded-xl bg-amber-50 text-amber-800 px-3 py-2.5 text-sm font-medium hover:bg-amber-100">
              <AlertTriangle size={15} /> {stats.lowStockProducts} live products have 5 or fewer units left
            </Link>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-ink mb-4">Best sellers</h2>
          <ol className="space-y-3">
            {stats.topProducts.map((p, i) => (
              <li key={p.productId} className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <Link to={`/user/products/${p.productId}`} className="flex-1 min-w-0 text-sm font-medium text-ink truncate hover:text-primary-700">{p.name}</Link>
                <span className="text-xs text-stone-500 tabular-nums">{p.unitsSold} sold</span>
                <span className="text-sm font-semibold text-ink tabular-nums w-24 text-right">{compact(p.revenue)}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-ink">Latest orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-stone-500 hover:text-ink">View all</Link>
          </div>
          <ul className="divide-y divide-stone-100">
            {stats.recentOrders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink truncate">#{o.id} · {o.userName}</p>
                  <p className="text-xs text-stone-500">{formatDate(o.createdAt)} · {o.items.length} {o.items.length === 1 ? 'item' : 'items'}</p>
                </div>
                <Badge color={ORDER_STATUS_COLOR[o.status] || 'slate'}>{humanize(o.status)}</Badge>
                <span className="text-sm font-semibold tabular-nums w-24 text-right">{formatPrice(o.totalAmount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
