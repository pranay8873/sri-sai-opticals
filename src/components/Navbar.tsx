import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export function Navbar() {
  const { count } = useCart();

  return (
    <nav className="border-b border-gray-200 bg-white shadow-sm sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-wider text-gray-900">
          <span className="text-blue-600">Sri Sai</span> Opticals
        </Link>
        <div className="hidden md:flex items-center gap-6">
          <Link to="/gallery" className="text-gray-600 hover:text-blue-600 transition-colors">Gallery</Link>
          <Link to="/try-on" className="text-gray-600 hover:text-blue-600 transition-colors">Try On</Link>
          <Link to="/admin" className="text-gray-600 hover:text-blue-600 transition-colors">Admin</Link>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/cart" className="relative">
            <svg className="h-6 w-6" viewBox="0 0 24 24">
              <path fill="none" stroke="currentColor" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-8 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
            </svg>
            {count > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-600 text-xs text-white rounded-full w-5 h-5 flex items-center justify-center">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
      <div className="md:hidden flex items-center gap-4 px-4 pb-3">
        <Link to="/gallery" className="text-sm text-gray-600">Gallery</Link>
        <Link to="/try-on" className="text-sm text-gray-600">Try On</Link>
        <Link to="/admin" className="text-sm text-gray-600">Admin</Link>
      </div>
    </nav>
  );
}
