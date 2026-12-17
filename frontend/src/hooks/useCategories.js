import { useEffect, useState } from 'react'
import { categoryService } from '../services'

let cache = null
let inflight = null

/** Categories, fetched once per page load and shared by every component that needs them. */
export function useCategories() {
  const [categories, setCategories] = useState(cache || [])
  const [loading, setLoading] = useState(!cache)

  useEffect(() => {
    if (cache) return
    inflight = inflight || categoryService.getAll().then((c) => { cache = c || []; return cache }).finally(() => { inflight = null })
    let alive = true
    inflight.then((c) => alive && setCategories(c)).catch(() => {}).finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  return { categories, loading }
}

/** Call after admins add, rename or delete categories. */
export function invalidateCategories() {
  cache = null
}
