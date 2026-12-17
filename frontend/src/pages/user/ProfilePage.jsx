import { useState } from 'react'
import toast from 'react-hot-toast'
import { User, Phone, MapPin, Lock, Mail } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { formatDate } from '../../utils/format'

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', address: user?.address || '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(null)

  const set = (setter) => (k) => (e) => setter((f) => ({ ...f, [k]: e.target.value }))

  const saveProfile = async (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters'
    if (form.phone && !/^[+\d\s-]{7,20}$/.test(form.phone)) errs.phone = 'Invalid phone number'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving('profile')
    try {
      await updateProfile(form)
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(null)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!pw.currentPassword) errs.currentPassword = 'Enter your current password'
    if (pw.newPassword.length < 6) errs.newPassword = 'At least 6 characters'
    if (pw.newPassword !== pw.confirm) errs.confirm = 'Passwords do not match'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving('password')
    try {
      await updateProfile({ ...form, currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Password changed')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <p className="eyebrow mb-2">Account</p>
        <h1 className="text-4xl font-semibold text-ink">My profile</h1>
      </div>

      <Card className="p-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-ink text-paper flex items-center justify-center font-display font-semibold text-2xl">{user?.name?.charAt(0)?.toUpperCase()}</div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-800 truncate">{user?.name}</p>
          <p className="text-sm text-slate-500 flex items-center gap-1.5"><Mail size={13} /> {user?.email}</p>
        </div>
        <div className="text-right">
          <Badge color={user?.role === 'ADMIN' ? 'purple' : 'blue'}>{user?.role}</Badge>
          <p className="text-xs text-slate-400 mt-1">Since {formatDate(user?.createdAt)}</p>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-bold text-slate-900 mb-4">Personal details</h2>
        <form onSubmit={saveProfile} className="space-y-4" noValidate>
          <Input label="Full name" icon={User} value={form.name} onChange={set(setForm)('name')} error={errors.name} maxLength={100} />
          <Input label="Phone" icon={Phone} value={form.phone} onChange={set(setForm)('phone')} error={errors.phone} maxLength={20} placeholder="Optional" />
          <Input label="Default shipping address" icon={MapPin} value={form.address} onChange={set(setForm)('address')} maxLength={255} rows={2} placeholder="Used to prefill checkout" />
          <div className="flex justify-end"><Button type="submit" loading={saving === 'profile'}>Save changes</Button></div>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="font-bold text-slate-900 mb-4">Change password</h2>
        <form onSubmit={changePassword} className="space-y-4" noValidate>
          <Input label="Current password" icon={Lock} type="password" autoComplete="current-password" value={pw.currentPassword} onChange={set(setPw)('currentPassword')} error={errors.currentPassword} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="New password" icon={Lock} type="password" autoComplete="new-password" value={pw.newPassword} onChange={set(setPw)('newPassword')} error={errors.newPassword} />
            <Input label="Confirm new password" icon={Lock} type="password" autoComplete="new-password" value={pw.confirm} onChange={set(setPw)('confirm')} error={errors.confirm} />
          </div>
          <div className="flex justify-end"><Button type="submit" variant="outline" loading={saving === 'password'}>Update password</Button></div>
        </form>
      </Card>
    </div>
  )
}
