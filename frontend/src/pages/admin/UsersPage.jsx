import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import { userService } from '../../services'
import { useAuth } from '../../context/AuthContext'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Input from '../../components/ui/Input'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { ErrorState } from '../../components/ui/EmptyState'
import { Loader } from '../../components/ui/Loader'
import { formatDate } from '../../utils/format'

export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchUsers = useCallback(() => {
    setLoading(true)
    setError(null)
    userService.getAll().then((u) => setUsers(u || [])).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [])
  useEffect(fetchUsers, [fetchUsers])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await userService.delete(deleteTarget.id)
      toast.success('User deleted')
      setDeleteTarget(null)
      fetchUsers()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setDeleting(false)
    }
  }

  const q = search.trim().toLowerCase()
  const filtered = q ? users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : users

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><p className="eyebrow mb-2">People</p><h1 className="text-4xl font-semibold text-ink">Customers & staff</h1></div>
        <Button onClick={() => setModal('create')}><Plus size={15} /> New User</Button>
      </div>
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" aria-label="Search users"
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100" />
      </div>
      {error ? <ErrorState message={error} onRetry={fetchUsers} /> : loading ? <Loader /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-slate-100">
                {['Name', 'Email', 'Phone', 'Role', 'Joined', ''].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>)}
              </tr></thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">No users found</td></tr>
                ) : filtered.map((u) => (
                  <tr key={u.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-bold">{u.name?.charAt(0)?.toUpperCase()}</div><span className="text-sm font-medium text-slate-800">{u.name}{u.id === me?.id && <span className="text-xs text-slate-400"> (you)</span>}</span></div></td>
                    <td className="px-4 py-3 text-sm text-slate-500">{u.email}</td>
                    <td className="px-4 py-3 text-sm text-slate-500">{u.phone || '—'}</td>
                    <td className="px-4 py-3"><Badge color={u.role === 'ADMIN' ? 'purple' : 'blue'}>{u.role}</Badge></td>
                    <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3"><div className="flex gap-1 justify-end">
                      <button type="button" aria-label={`Edit ${u.name}`} onClick={() => setModal(u)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 transition-all"><Pencil size={14} /></button>
                      {u.id !== me?.id && (
                        <button type="button" aria-label={`Delete ${u.name}`} onClick={() => setDeleteTarget(u)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"><Trash2 size={14} /></button>
                      )}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {modal !== null && <UserModal user={modal === 'create' ? null : modal} isSelf={modal !== 'create' && modal.id === me?.id} onClose={() => setModal(null)} onSave={fetchUsers} />}
      <ConfirmDialog open={!!deleteTarget} title="Delete user?"
        message={`${deleteTarget?.name} (${deleteTarget?.email}) will be permanently deleted. Users with orders cannot be deleted.`}
        confirmLabel="Delete" loading={deleting} onConfirm={handleDelete} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}

function UserModal({ user, isSelf, onClose, onSave }) {
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '', password: '', phone: user?.phone || '', address: user?.address || '', role: user?.role || 'CUSTOMER',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const h = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'At least 2 characters'
    if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email'
    if (!user && form.password.length < 6) errs.password = 'At least 6 characters'
    if (user && form.password && form.password.length < 6) errs.password = 'At least 6 characters (or leave empty)'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const payload = { ...form }
      if (!payload.password) delete payload.password // keep existing password
      if (user) { await userService.update(user.id, payload); toast.success('User updated') }
      else { await userService.create(payload); toast.success('User created') }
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
    <Modal open onClose={saving ? undefined : onClose} title={user ? 'Edit User' : 'New User'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Name *" value={form.name} onChange={h('name')} error={errors.name} maxLength={100} />
        <Input label="Email *" type="email" value={form.email} onChange={h('email')} error={errors.email} maxLength={255} />
        <Input label={user ? 'New password (leave empty to keep)' : 'Password *'} type="password" autoComplete="new-password" value={form.password} onChange={h('password')} error={errors.password} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Phone" value={form.phone} onChange={h('phone')} error={errors.phone} maxLength={20} />
          <div>
            <label htmlFor="user-role" className="block text-xs font-semibold text-slate-600 mb-1.5">Role</label>
            <select id="user-role" value={form.role} onChange={h('role')} disabled={isSelf}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:border-primary-400 disabled:opacity-60">
              <option value="CUSTOMER">Customer</option>
              <option value="ADMIN">Admin</option>
            </select>
            {isSelf && <p className="text-xs text-slate-400 mt-1">You can&apos;t change your own role</p>}
          </div>
        </div>
        <Input label="Address" value={form.address} onChange={h('address')} maxLength={255} rows={2} />
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving} className="flex-1">Cancel</Button>
          <Button type="submit" loading={saving} className="flex-1">{user ? 'Save' : 'Create'}</Button>
        </div>
      </form>
    </Modal>
  )
}
