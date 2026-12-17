import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X, SlidersHorizontal } from 'lucide-react'
import { productService } from '../../services'
import { useCategories } from '../../hooks/useCategories'
import EmptyState, { ErrorState } from '../../components/ui/EmptyState'
import Button from '../../components/ui/Button'
import ProductCard, { ProductCardSkeleton } from '../../components/product/ProductCard'
import { formatPrice } from '../../utils/format'

const PAGE_SIZE = 24
const SORTS = [
  ['createdAt-desc', 'Newest'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['name-asc', 'Name: A–Z'],
]
const PRICE_BANDS = [
  ['', '499', 'Under ₹500'],
  ['500', '1999', '₹500 – ₹1,999'],
  ['2000', '9999', '₹2,000 – ₹9,999'],
  ['10000', '49999', '₹10,000 – ₹49,999'],
  ['50000', '', '₹50,000 & above'],
]

/** Page numbers to show around the current page, with -1 marking a gap. */
function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const pages = [...new Set([0, total - 1, current - 1, current, current + 1])].filter((p) => p >= 0 && p < total).sort((a, b) => a - b)
  return pages.flatMap((p, i) => (i > 0 && p - pages[i - 1] > 1 ? [-1, p] : [p]))
}

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { categories } = useCategories()
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const keyword = searchParams.get('keyword') || ''
  const categoryId = searchParams.get('categoryId') || ''
  const minPrice = searchParams.get('minPrice') || ''
  const maxPrice = searchParams.get('maxPrice') || ''
  const inStock = searchParams.get('inStock') === 'true'
  const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0)
  const sort = searchParams.get('sort') || 'createdAt-desc'
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice })

  useEffect(() => { setPriceDraft({ min: minPrice, max: maxPrice }) }, [minPrice, maxPrice])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    const [sortBy, direction] = sort.split('-')
    const params = { page, size: PAGE_SIZE, sortBy, direction }
    if (keyword) params.keyword = keyword
    if (categoryId) params.categoryId = categoryId
    if (minPrice) params.minPrice = minPrice
    if (maxPrice) params.maxPrice = maxPrice
    if (inStock) params.inStock = true
    productService.getAll(params)
      .then((d) => { if (!cancelled) setData(d) })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true } // ignore stale responses when filters change quickly
  }, [page, keyword, categoryId, minPrice, maxPrice, inStock, sort, reloadKey])

  const update = (changes) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in changes)) next.delete('page')
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const applyPrice = (e) => {
    e.preventDefault()
    update({ minPrice: priceDraft.min, maxPrice: priceDraft.max })
  }

  const selectedCat = categories.find((c) => String(c.id) === categoryId)
  const activeChips = [
    keyword && { label: `“${keyword}”`, clear: { keyword: '' } },
    selectedCat && { label: selectedCat.name, clear: { categoryId: '' } },
    (minPrice || maxPrice) && { label: `${minPrice ? formatPrice(minPrice) : '₹0'} – ${maxPrice ? formatPrice(maxPrice) : 'any'}`, clear: { minPrice: '', maxPrice: '' } },
    inStock && { label: 'In stock', clear: { inStock: '' } },
  ].filter(Boolean)

  const filters = (
    <div className="space-y-8">
      <div>
        <p className="eyebrow mb-3">Department</p>
        <ul className="space-y-0.5 max-h-[22rem] overflow-y-auto pr-1">
          {[{ id: '', name: 'Everything', productCount: null }, ...categories].map((c) => {
            const active = String(c.id) === categoryId
            return (
              <li key={c.id || 'all'}>
                <button type="button" onClick={() => update({ categoryId: String(c.id) })}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${active ? 'bg-ink text-paper font-semibold' : 'text-stone-700 hover:bg-stone-100'}`}>
                  <span className="truncate">{c.name}</span>
                  {c.productCount != null && <span className={`text-xs tabular-nums ${active ? 'text-paper/70' : 'text-stone-400'}`}>{c.productCount}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div>
        <p className="eyebrow mb-3">Price</p>
        <div className="space-y-1">
          {PRICE_BANDS.map(([min, max, label]) => {
            const active = minPrice === min && maxPrice === max
            return (
              <button key={label} type="button" onClick={() => update(active ? { minPrice: '', maxPrice: '' } : { minPrice: min, maxPrice: max })}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${active ? 'bg-primary-100 text-primary-800 font-semibold' : 'text-stone-700 hover:bg-stone-100'}`}>
                {label}
              </button>
            )
          })}
        </div>
        <form onSubmit={applyPrice} className="mt-3 flex items-center gap-2">
          <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={priceDraft.min}
            onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-ink" />
          <span className="text-stone-400">–</span>
          <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={priceDraft.max}
            onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-ink" />
          <button type="submit" className="px-3 py-2 rounded-lg bg-ink text-paper text-sm font-semibold">Go</button>
        </form>
      </div>

      <div>
        <p className="eyebrow mb-3">Availability</p>
        <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-stone-100 cursor-pointer">
          <span className="text-sm text-stone-700">In stock only</span>
          <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} className="w-4 h-4 accent-primary-600" />
        </label>
      </div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="eyebrow mb-2">{selectedCat ? 'Department' : 'The catalog'}</p>
        <h1 className="text-4xl sm:text-5xl font-semibold text-ink">{selectedCat?.name || (keyword ? 'Search results' : 'Shop everything')}</h1>
        {selectedCat?.description && <p className="text-stone-500 mt-2 max-w-xl">{selectedCat.description}</p>}
      </div>

      <div className="grid lg:grid-cols-[240px_1fr] gap-10">
        <aside className="hidden lg:block sticky top-40 self-start" aria-label="Filters">{filters}</aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-6 pb-4 border-b border-stone-200">
            <p className="text-sm text-stone-600 mr-auto">
              {loading ? 'Loading…' : <><span className="font-semibold text-ink">{data.totalElements.toLocaleString('en-IN')}</span> {data.totalElements === 1 ? 'product' : 'products'}</>}
            </p>
            <button type="button" onClick={() => setFiltersOpen((v) => !v)} className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-300 text-sm font-semibold">
              <SlidersHorizontal size={14} /> Filters
            </button>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'createdAt-desc' ? '' : e.target.value })} aria-label="Sort products"
              className="px-4 py-2 rounded-full border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:border-ink">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          {filtersOpen && <div className="lg:hidden mb-8 p-5 rounded-2xl bg-white border border-stone-200">{filters}</div>}

          {activeChips.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {activeChips.map((chip) => (
                <button key={chip.label} type="button" onClick={() => update(chip.clear)}
                  className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-ink text-paper text-xs font-semibold">
                  {chip.label} <X size={12} />
                </button>
              ))}
              <button type="button" onClick={() => setSearchParams({})} className="text-xs font-semibold text-stone-500 hover:text-ink underline underline-offset-2 px-1">Clear all</button>
            </div>
          )}

          {error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-8">
              {Array.from({ length: 9 }, (_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : data.content.length === 0 ? (
            <EmptyState icon="🔍" title="Nothing matches those filters" description="Try widening the price range or picking another department."
              action={<Button variant="outline" onClick={() => setSearchParams({})}>Clear filters</Button>} />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-8">
              {data.content.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {!error && data.totalPages > 1 && (
            <nav className="flex items-center justify-center gap-1.5 mt-14" aria-label="Pagination">
              <button type="button" aria-label="Previous page" onClick={() => update({ page: String(page - 1) })} disabled={page === 0}
                className="w-10 h-10 rounded-full border border-stone-300 flex items-center justify-center disabled:opacity-30"><ChevronLeft size={16} /></button>
              {pageWindow(page, data.totalPages).map((p, i) => p === -1
                ? <span key={`gap-${i}`} className="px-1 text-stone-400">…</span>
                : (
                  <button key={p} type="button" onClick={() => update({ page: p ? String(p) : '' })} aria-current={p === page ? 'page' : undefined}
                    className={`w-10 h-10 rounded-full text-sm font-semibold ${p === page ? 'bg-ink text-paper' : 'text-stone-600 hover:bg-stone-100'}`}>
                    {p + 1}
                  </button>
                ))}
              <button type="button" aria-label="Next page" onClick={() => update({ page: String(page + 1) })} disabled={page >= data.totalPages - 1}
                className="w-10 h-10 rounded-full border border-stone-300 flex items-center justify-center disabled:opacity-30"><ChevronRight size={16} /></button>
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}
