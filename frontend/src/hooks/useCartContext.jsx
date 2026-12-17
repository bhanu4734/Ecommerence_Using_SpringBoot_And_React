import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import toast from 'react-hot-toast'
import { cartService } from '../services'
import { useAuth } from '../context/AuthContext'

const EMPTY_CART = { items: [], totalAmount: 0, itemCount: 0 }
const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(EMPTY_CART)
  const [loading, setLoading] = useState(false)
  const [pendingId, setPendingId] = useState(null) // which product/item is currently being updated
  const userId = user?.id
  const isLoggedIn = !!user

  const fetchCart = useCallback(async () => {
    if (!isLoggedIn) { setCart(EMPTY_CART); return }
    setLoading(true)
    try {
      setCart(await cartService.getCart())
    } catch {
      setCart(EMPTY_CART)
    } finally {
      setLoading(false)
    }
  }, [isLoggedIn, userId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchCart() }, [fetchCart])

  const mutate = useCallback(async (key, action, successMsg) => {
    setPendingId(key)
    try {
      setCart(await action())
      if (successMsg) toast.success(successMsg)
      return true
    } catch (err) {
      toast.error(err.message)
      return false
    } finally {
      setPendingId(null)
    }
  }, [])

  const addToCart = useCallback((productId, quantity = 1) => {
    if (!userId) { toast.error('Please log in to add to cart'); return Promise.resolve(false) }
    return mutate(`p-${productId}`, () => cartService.addItem(productId, quantity), 'Added to cart')
  }, [userId, mutate])

  const updateItem = useCallback((itemId, quantity) =>
    mutate(`i-${itemId}`, () => cartService.updateItem(itemId, quantity)), [mutate])

  const removeItem = useCallback((itemId) =>
    mutate(`i-${itemId}`, () => cartService.removeItem(itemId), 'Item removed'), [mutate])

  const clearCart = useCallback(async () => {
    try {
      await cartService.clearCart()
      setCart(EMPTY_CART)
    } catch (err) {
      toast.error(err.message)
    }
  }, [])

  const value = useMemo(() => ({
    cart, loading, pendingId, addToCart, updateItem, removeItem, clearCart, fetchCart,
  }), [cart, loading, pendingId, addToCart, updateItem, removeItem, clearCart, fetchCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
