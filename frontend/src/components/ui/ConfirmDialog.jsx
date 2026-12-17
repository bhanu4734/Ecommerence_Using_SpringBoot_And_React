import Modal from './Modal'
import Button from './Button'

/** In-app confirmation (replaces window.confirm, which blocks the page and can't be styled). */
export default function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = true, loading, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={loading ? undefined : onClose} title={title} maxWidth="max-w-md">
      {message && <p className="text-sm text-slate-600 mb-6">{message}</p>}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onClose} disabled={loading} className="flex-1">Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} className="flex-1">{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
