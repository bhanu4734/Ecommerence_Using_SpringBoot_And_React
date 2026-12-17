export const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

export const ORDER_STATUS_COLOR = {
  PENDING: 'yellow', CONFIRMED: 'green', PROCESSING: 'blue', SHIPPED: 'purple', DELIVERED: 'green', CANCELLED: 'red',
}

export const PAYMENT_STATUS_COLOR = { PENDING: 'yellow', COMPLETED: 'green', FAILED: 'red', REFUNDED: 'slate' }

export const humanize = (s) => (s ? s.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : '')
