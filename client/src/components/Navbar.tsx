import { Link } from 'react-router-dom'
import { Plane } from 'lucide-react'

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-red-600">
          <Plane className="h-6 w-6" />
          <span className="text-lg font-bold tracking-tight text-slate-900">SkyBook</span>
        </Link>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <Link to="/" className="hover:text-slate-900 transition-colors">Search</Link>
        </div>
      </div>
    </nav>
  )
}
