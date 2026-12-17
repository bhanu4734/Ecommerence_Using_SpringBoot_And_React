import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { categoryService } from '../../services'
import { invalidateCategories } from '../../hooks/useCategories'
import { categoryMeta } from '../../utils/categoryMeta'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'

export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modal, setModal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchCategories = useCallback(() => {
    invalidateCategories() // keep the storefront's cached category list in sync
    setLoading(true)
    setError(null)
    categoryService.getAll().then((c) => setCategories(c || [])).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])
  useEffect(fetchCategories, [fetchCategories])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await categoryService.delete(deleteTarget.id)
      toast.success('Category deleted')
      setDeleteTarget(null)
      fetchCategories()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><p className="eyebrow mb-2">Catalog</p><h1 className="text-4xl font-semibold text-ink">Categories</h1></div>
        <Button onClick={() => setModal('create')}><Plus size={15} /> New Category</Button>
      </div>
      {error ? <ErrorState message={error} onRetry={fetchCategories} /> : loading ? <Loader /> : categories.length === 0 ? <div className="text-center py-16 text-slate-500">No categories yet</div> : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {categories.map((cat, i) => (
            <motion.div key={cat.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="overflow-hidden group h-full">
                <div className="aspect-video bg-slate-50 overflow-hidden">
                  {cat.imageUrl ? <img src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /> : <CategoryTile name={cat.name} />}
                </div>
                <div className="p-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{cat.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{cat.productCount} active {cat.productCount === 1 ? 'product' : 'products'}</p>
                    {cat.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button type="button" aria-label={`Edit ${cat.name}`} onClick={() => setModal(cat)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-all"><Pencil size={13} /></button>
                    <button type="button" aria-label={`Delete ${cat.name}`} onClick={() => setDeleteTarget(cat)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"><Trash2 size={13} /></button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      {modal !== null && <CategoryModal category={modal === 'create' ? null : modal} onClose={() => setModal(null)} onSave={fetchCategories} />}
      <ConfirmDialog open={!!deleteTarget} title="Delete category?"
        message={`"${deleteTarget?.name}" can only be deleted when no products (active or inactive) belong to it.`}
        confirmLabel="Delete" loading={deleting} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}

function CategoryModal({ category, onClose, onSave }) {
  const [form, setForm] = useState({ name: category?.name || '', description: category?.description || '', imageUrl: category?.imageUrl || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const h = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (form.imageUrl && !/^https?:\/\//i.test(form.imageUrl.trim())) errs.imageUrl = 'Must start with http:// or https://'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const payload = { ...form, name: form.name.trim(), imageUrl: form.imageUrl.trim() }
      if (category) { await categoryService.update(category.id, payload); toast.success('Category updated') }
      else { await categoryService.create(payload); toast.success('Category created') }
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
    <Modal open onClose={saving ? undefined : onClose} title={category ? 'Edit Category' : 'New Category'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Name *" value={form.name} onChange={h('name')} error={errors.name} maxLength={100} placeholder="e.g. Electronics" />
        <Input label="Description" value={form.description} onChange={h('description')} maxLength={2000} rows={3} placeholder="Brief description..." />
        <Input label="Image URL" value={form.imageUrl} onChange={h('imageUrl')} error={errors.imageUrl} maxLength={1000} placeholder="https://..." />
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving} className="flex-1">Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{category ? 'Save' : 'Create'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function CategoryTile({ name }) {
  const { icon: Icon, bg, fg } = categoryMeta(name)
  return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: bg }}>
      <Icon size={36} strokeWidth={1.3} style={{ color: fg }} />
    </div>
  )
}
