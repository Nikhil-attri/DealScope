import { Link } from 'react-router-dom'
import { ShoppingBag, User } from 'lucide-react'

export default function Header() {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <nav className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <ShoppingBag className="w-8 h-8 text-primary" />
          <span className="text-2xl font-bold text-gray-900">DealScope</span>
        </Link>
        
        <div className="flex items-center space-x-6">
          <Link 
            to="/about" 
            className="text-gray-700 hover:text-primary transition-colors"
          >
            About
          </Link>
          <Link 
            to="/dashboard" 
            className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <User className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        </div>
      </nav>
    </header>
  )
}

