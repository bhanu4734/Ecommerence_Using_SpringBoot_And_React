import { Link } from 'react-router-dom'
import { useCategories } from '../../hooks/useCategories'
import Logo from '../brand/Logo'

export default function Footer() {
  const { categories } = useCategories()
  return (
    <footer className="bg-ink text-paper/70 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_2fr_1fr]">
          <div className="space-y-4">
            <Logo light />
            <p className="text-sm leading-relaxed max-w-xs">
              Everyday things, thoughtfully chosen. {categories.length || 'Many'} departments, one calm place to shop.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-paper mb-4">Departments</p>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm">
              {categories.slice(0, 15).map((c) => (
                <li key={c.id}><Link to={`/user/products?categoryId=${c.id}`} className="hover:text-paper transition-colors">{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-paper mb-4">Your account</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/user/orders" className="hover:text-paper transition-colors">Orders</Link></li>
              <li><Link to="/user/cart" className="hover:text-paper transition-colors">Cart</Link></li>
              <li><Link to="/user/profile" className="hover:text-paper transition-colors">Profile</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-14 pt-6 border-t border-paper/10 flex flex-wrap gap-3 justify-between text-xs">
          <p>© {new Date().getFullYear()} Brivora. A demo store built with Spring Boot & React.</p>
          <p className="font-display italic text-paper/50">Made with care.</p>
        </div>
      </div>
    </footer>
  )
}
