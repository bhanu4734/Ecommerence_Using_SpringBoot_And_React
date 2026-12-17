import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Truck, ShieldCheck, RotateCcw, Sparkles } from 'lucide-react'
import { productService } from '../../services'
import { useCategories } from '../../hooks/useCategories'
import { categoryMeta } from '../../utils/categoryMeta'
import Button from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Loader'
import { ErrorState } from '../../components/ui/EmptyState'
import ProductCard, { ProductCardSkeleton } from '../../components/product/ProductCard'

function Shelf({ eyebrow, title, to, products, loading, count = 8 }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <p className="eyebrow mb-2">{eyebrow}</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-ink">{title}</h2>
        </div>
        <Link to={to} className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-primary-700 group">
          View all <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
        {loading ? Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}

export default function HomePage() {
  const { categories, loading: catLoading } = useCategories()
  const [shelves, setShelves] = useState({ fresh: [], deals: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = () => {
    setLoading(true)
    setError(null)
    Promise.all([
      productService.getAll({ page: 0, size: 8, sortBy: 'createdAt', direction: 'desc', inStock: true }),
      productService.getAll({ page: 0, size: 8, sortBy: 'price', direction: 'asc', maxPrice: 999, inStock: true }),
    ]).then(([fresh, deals]) => setShelves({ fresh: fresh.content, deals: deals.content, total: fresh.totalElements }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }
  useEffect(load, [])

  const featured = categories.slice().sort((a, b) => b.productCount - a.productCount).slice(0, 4)

  return (
    <div>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
        <div className="grid lg:grid-cols-[1.15fr_1fr] gap-6">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="relative rounded-[2rem] bg-ink text-paper p-8 sm:p-12 lg:p-14 overflow-hidden flex flex-col justify-between min-h-[420px]">
            <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-primary-600/30 blur-3xl" />
            <div className="absolute right-10 bottom-10 w-40 h-40 rounded-full border border-paper/10" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper/10 text-[11px] font-semibold uppercase tracking-[0.16em]">
                <Sparkles size={12} className="text-primary-400" /> New season edit
              </span>
              <h1 className="mt-6 text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[0.95]">
                Everyday things,<br /><span className="italic font-normal text-primary-300">thoughtfully</span> chosen.
              </h1>
              <p className="mt-6 text-paper/70 text-lg max-w-md leading-relaxed">
                {shelves.total ? `${shelves.total.toLocaleString('en-IN')} products` : 'Hundreds of products'} across {categories.length || 'many'} departments, from kitchen to closet to the great outdoors.
              </p>
            </div>
            <div className="relative flex flex-wrap gap-3 mt-10">
              <Link to="/user/products"><Button variant="accent" size="lg">Start shopping <ArrowRight size={16} /></Button></Link>
              <a href="#departments"><Button variant="light" size="lg">Browse departments</Button></a>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-4">
            {(catLoading ? Array.from({ length: 4 }) : featured).map((c, i) => {
              if (!c) return <Skeleton key={i} className="rounded-[1.5rem] min-h-[200px]" />
              const { icon: Icon, bg, fg } = categoryMeta(c.name)
              return (
                <motion.div key={c.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }}>
                  <Link to={`/user/products?categoryId=${c.id}`} className="group relative block h-full min-h-[200px] rounded-[1.5rem] p-5 overflow-hidden" style={{ background: bg }}>
                    <Icon size={88} strokeWidth={1} className="absolute -right-3 -bottom-3 opacity-25 group-hover:scale-110 group-hover:rotate-[-6deg] transition-transform duration-500" style={{ color: fg }} />
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: fg }}>{c.productCount} items</p>
                    <p className="mt-1 font-display text-2xl font-semibold text-ink leading-tight">{c.name}</p>
                    <span className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/70 flex items-center justify-center group-hover:bg-ink group-hover:text-paper transition-colors">
                      <ArrowUpRight size={15} />
                    </span>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Promise strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-3 gap-px rounded-2xl overflow-hidden bg-stone-200 border border-stone-200">
          {[[Truck, 'Free shipping', 'On every single order'], [ShieldCheck, 'Secure checkout', 'Your account stays protected'], [RotateCcw, 'Change of heart?', 'Cancel before it ships']].map(([Icon, t, d]) => (
            <div key={t} className="bg-paper px-6 py-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0"><Icon size={18} /></div>
              <div><p className="text-sm font-bold text-ink">{t}</p><p className="text-xs text-stone-500">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {error && <ErrorState message={error} onRetry={load} />}

      <Shelf eyebrow="Just landed" title="New arrivals" to="/user/products" products={shelves.fresh} loading={loading} />

      {/* Departments */}
      <section id="departments" className="bg-white border-y border-stone-200 scroll-mt-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <p className="eyebrow mb-2">Departments</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink">Find your corner of the store</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {(catLoading ? Array.from({ length: 12 }) : categories).map((c, i) => {
              if (!c) return <Skeleton key={i} className="h-28 rounded-2xl" />
              const { icon: Icon, bg, fg } = categoryMeta(c.name)
              return (
                <Link key={c.id} to={`/user/products?categoryId=${c.id}`}
                  className="group rounded-2xl border border-stone-200 p-4 hover:border-ink transition-colors bg-paper">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform" style={{ background: bg, color: fg }}>
                    <Icon size={20} strokeWidth={1.6} />
                  </div>
                  <p className="text-sm font-semibold text-ink leading-tight">{c.name}</p>
                  <p className="text-xs text-stone-500 mt-0.5">{c.productCount} items</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <Shelf eyebrow="Small prices" title="Great finds under ₹999" to="/user/products?maxPrice=999&sort=price-asc" products={shelves.deals} loading={loading} />

      {/* Editorial banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="rounded-[2rem] bg-primary-100 px-8 py-12 sm:px-14 flex flex-col md:flex-row md:items-center gap-8 justify-between overflow-hidden relative">
          <div className="absolute -left-10 -bottom-16 w-56 h-56 rounded-full bg-primary-200/70" />
          <div className="relative max-w-xl">
            <p className="eyebrow mb-3">The Brivora promise</p>
            <h2 className="text-3xl sm:text-4xl font-semibold text-ink leading-tight">Prices include every tax. Shipping is always on us.</h2>
          </div>
          <Link to="/user/products" className="relative"><Button size="lg">Explore the catalog <ArrowRight size={16} /></Button></Link>
        </div>
      </section>
    </div>
  )
}
