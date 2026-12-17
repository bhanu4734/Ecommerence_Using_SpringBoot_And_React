import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { productService, categoryService } from '../../services'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'
import { formatPrice } from '../../utils/format'
import ProductArt from '../../components/product/ProductArt'

const PAGE_SIZE = 20
const EMPTY = { name: '', description: '', price: '', stockQuantity: '0', imageUrl: '', brand: '', categoryId: '', active: true }

export default function ProductsPage() {
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modal, setModal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [filters, setFilters] = useState({ keyword: '', categoryId: '', page: 0 })

  const fetchProducts = useCallback(() => {
    setLoading(true)
    setError(null)
    const params = { page: filters.page, size: PAGE_SIZE, sortBy: 'createdAt', direction: 'desc', includeInactive: true }
    if (filters.keyword) params.keyword = filters.keyword
    if (filters.categoryId) params.categoryId = filters.categoryId
    productService.getAll(params).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [filters])

  useEffect(fetchProducts, [fetchProducts])
  useEffect(() => { categoryService.getAll().then((c) => setCategories(c || [])).catch((e) => toast.error(e.message)) }, [])

  // Debounced server-side search, so it covers every page, not just the loaded one.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.keyword === searchText.trim() ? f : { ...f, keyword: searchText.trim(), page: 0 })), 350)
    return () => clearTimeout(t)
  }, [searchText])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const res = await productService.delete(deleteTarget.id)
      toast.success(res.message)
      setDeleteTarget(null)
      fetchProducts()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div><p className="eyebrow mb-2">Catalog</p><h1 className="text-4xl font-semibold text-ink">Products</h1></div>
        <Button onClick={() => setModal('create')} disabled={categories.length === 0} title={categories.length === 0 ? 'Create a category first' : undefined}>
          <Plus size={15} /> New Product
        </Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search name, brand, description…" aria-label="Search products"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100" />
        </div>
        <select value={filters.categoryId} onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value, page: 0 }))} aria-label="Filter by category"
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-primary-400">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {error ? <ErrorState message={error} onRetry={fetchProducts} /> : loading && data.content.length === 0 ? <Loader /> : data.content.length === 0 ? (
        <div className="text-center py-16 text-slate-500">No products found</div>
      ) : (
        <Card className={`overflow-hidden ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="border-b border-slate-100">{['Product', 'Category', 'Price', 'Stock', 'Status', ''].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>)}</tr></thead>
            <tbody>{data.content.map((p) => (
              <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3"><div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-stone-100 flex-shrink-0"><ProductArt src={p.imageUrl} name={p.name} category={p.categoryName} iconSize={16} /></div>
                  <div><p className="text-sm font-medium text-slate-800 max-w-[220px] truncate">{p.name}</p>{p.brand && <p className="text-xs text-slate-400">{p.brand}</p>}</div>
                </div></td>
                <td className="px-4 py-3"><Badge color="blue">{p.categoryName}</Badge></td>
                <td className="px-4 py-3 text-sm font-semibold text-primary-600 whitespace-nowrap">{formatPrice(p.price)}</td>
                <td className={`px-4 py-3 text-sm font-medium ${p.stockQuantity === 0 ? 'text-red-500' : p.stockQuantity <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>{p.stockQuantity}</td>
                <td className="px-4 py-3"><Badge color={p.active ? 'green' : 'red'}>{p.active ? 'Active' : 'Inactive'}</Badge></td>
                <td className="px-4 py-3"><div className="flex gap-1 justify-end">
                  <button type="button" aria-label={`Edit ${p.name}`} onClick={() => setModal(p)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-all"><Pencil size={14} /></button>
                  <button type="button" aria-label={`Delete ${p.name}`} onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"><Trash2 size={14} /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-sm text-slate-500">
              <span>Page {filters.page + 1} of {data.totalPages} · {data.totalElements} products</span>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous page" disabled={filters.page === 0} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-30"><ChevronLeft size={15} /></button>
                <button type="button" aria-label="Next page" disabled={filters.page >= data.totalPages - 1} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))} className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-30"><ChevronRight size={15} /></button>
              </div>
            </div>
          )}
        </Card>
      )}

      {modal !== null && <ProductModal product={modal === 'create' ? null : modal} categories={categories} onClose={() => setModal(null)} onSave={fetchProducts} />}
      <ConfirmDialog open={!!deleteTarget} title="Delete product?"
        message={`"${deleteTarget?.name}" will be removed from all carts. If it appears on past orders it is deactivated instead, so order history stays intact.`}
        confirmLabel="Delete" loading={deleting} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}

function ProductModal({ product, categories, onClose, onSave }) {
  const [form, setForm] = useState(product ? {
    name: product.name, description: product.description || '', price: String(product.price), stockQuantity: String(product.stockQuantity),
    imageUrl: product.imageUrl || '', brand: product.brand || '', categoryId: String(product.categoryId), active: product.active,
  } : EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const h = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    const price = Number(form.price)
    if (!form.price || Number.isNaN(price) || price <= 0) e.price = 'Enter a price greater than 0'
    const stock = Number(form.stockQuantity || 0)
    if (!Number.isInteger(stock) || stock < 0) e.stockQuantity = 'Enter a whole number, 0 or more'
    if (!form.categoryId) e.categoryId = 'Select a category'
    if (form.imageUrl && !/^https?:\/\//i.test(form.imageUrl.trim())) e.imageUrl = 'Must start with http:// or https://'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(), description: form.description, brand: form.brand, imageUrl: form.imageUrl.trim(),
        price: Number(form.price), stockQuantity: Number(form.stockQuantity || 0), categoryId: Number(form.categoryId), active: form.active,
      }
      if (product) { await productService.update(product.id, payload); toast.success('Product updated') }
      else { await productService.create(payload); toast.success('Product created') }
      onSave()
      onClose()
    } catch (err) {
      setErrors(err.validationErrors || {})
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={saving ? undefined : onClose} title={product ? 'Edit Product' : 'New Product'} maxWidth="max-w-2xl">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Name *" value={form.name} onChange={h('name')} error={errors.name} maxLength={255} placeholder="iPhone 15 Pro" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Price (₹) *" type="number" min="0.01" step="0.01" value={form.price} onChange={h('price')} error={errors.price} />
          <Input label="Stock" type="number" min="0" step="1" value={form.stockQuantity} onChange={h('stockQuantity')} error={errors.stockQuantity} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Brand" value={form.brand} onChange={h('brand')} maxLength={255} />
          <div>
            <label htmlFor="product-category" className="block text-xs font-semibold text-slate-600 mb-1.5">Category *</label>
            <select id="product-category" value={form.categoryId} onChange={h('categoryId')}
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/50 text-sm focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 ${errors.categoryId ? 'border-red-300' : 'border-slate-200'}`}>
              <option value="">Select</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.categoryId && <p className="text-xs text-red-500 mt-1">{errors.categoryId}</p>}
          </div>
        </div>
        <Input label="Image URL" value={form.imageUrl} onChange={h('imageUrl')} error={errors.imageUrl} maxLength={1000} placeholder="https://..." />
        <Input label="Description" value={form.description} onChange={h('description')} maxLength={5000} rows={3} placeholder="Description..." />
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
          <input type="checkbox" checked={form.active} onChange={h('active')} className="w-4 h-4 rounded accent-primary-600" />
          Active (visible in the store)
        </label>
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving} className="flex-1">Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{product ? 'Save' : 'Create'}</Button>
        </div>
      </form>
    </Modal>
  )
}
