import api from './api'

// Every response is wrapped as { success, message, data }; unwrap returns `data`.
const unwrap = (promise) => promise.then((res) => res.data.data)
const withMessage = (promise) => promise.then((res) => res.data)

export const authService = {
  login: (email, password) => unwrap(api.post('/api/auth/login', { email, password })),
  register: (data) => unwrap(api.post('/api/auth/register', data)),
  me: () => unwrap(api.get('/api/auth/me')),
  updateProfile: (data) => unwrap(api.put('/api/auth/me', data)),
}

export const productService = {
  getAll: (params = {}) => unwrap(api.get('/api/products', { params })),
  getById: (id) => unwrap(api.get(`/api/products/${id}`)),
  create: (data) => unwrap(api.post('/api/products', data)),
  update: (id, data) => unwrap(api.put(`/api/products/${id}`, data)),
  delete: (id) => withMessage(api.delete(`/api/products/${id}`)),
}

export const categoryService = {
  getAll: () => unwrap(api.get('/api/categories')),
  getById: (id) => unwrap(api.get(`/api/categories/${id}`)),
  create: (data) => unwrap(api.post('/api/categories', data)),
  update: (id, data) => unwrap(api.put(`/api/categories/${id}`, data)),
  delete: (id) => withMessage(api.delete(`/api/categories/${id}`)),
}

export const userService = {
  getAll: () => unwrap(api.get('/api/users')),
  getById: (id) => unwrap(api.get(`/api/users/${id}`)),
  create: (data) => unwrap(api.post('/api/users', data)),
  update: (id, data) => unwrap(api.put(`/api/users/${id}`, data)),
  delete: (id) => withMessage(api.delete(`/api/users/${id}`)),
}

// The cart always belongs to the logged-in user (identified by the token).
export const cartService = {
  getCart: () => unwrap(api.get('/api/cart')),
  addItem: (productId, quantity) => unwrap(api.post('/api/cart/items', { productId, quantity })),
  updateItem: (itemId, quantity) => unwrap(api.put(`/api/cart/items/${itemId}`, { quantity })),
  removeItem: (itemId) => unwrap(api.delete(`/api/cart/items/${itemId}`)),
  clearCart: () => withMessage(api.delete('/api/cart')),
}

export const orderService = {
  placeOrder: (data) => unwrap(api.post('/api/orders', data)),
  getMine: () => unwrap(api.get('/api/orders/my')),
  getById: (id) => unwrap(api.get(`/api/orders/${id}`)),
  cancel: (id) => unwrap(api.put(`/api/orders/${id}/cancel`)),
  getAll: (params = {}) => unwrap(api.get('/api/orders', { params })),
  updateStatus: (id, status) => unwrap(api.put(`/api/orders/${id}/status`, null, { params: { status } })),
}

export const adminService = {
  stats: () => unwrap(api.get('/api/admin/stats')),
}

export const paymentService = {
  getByOrder: (orderId) => unwrap(api.get(`/api/payments/order/${orderId}`)),
  getAll: () => unwrap(api.get('/api/payments')),
  updateStatus: (id, status) => unwrap(api.put(`/api/payments/${id}/status`, null, { params: { status } })),
}
