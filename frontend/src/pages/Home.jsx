import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Upload, TrendingUp, Bell, BarChart3 } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { SearchManager } from '../classes/SearchManager'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [recentSearches, setRecentSearches] = useState([])
  const [imagePreview, setImagePreview] = useState(null)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    minRating: '',
    category: 'all',
    sortBy: 'relevance'
  })
  const navigate = useNavigate()
  const searchManager = useMemo(() => new SearchManager(), [])

  const categories = [
    { name: 'Electronics', icon: '📱' },
    { name: 'Fashion', icon: '👕' },
    { name: 'Home & Kitchen', icon: '🏠' },
    { name: 'Books', icon: '📚' },
    { name: 'Sports & Fitness', icon: '⚽' },
    { name: 'Beauty & Personal Care', icon: '💄' }
  ]

  // Handle search input with debouncing
  useEffect(() => {
    if (searchQuery.length >= 2) {
      searchManager.search(searchQuery, (results) => {
        setSuggestions(results)
      })
    } else {
      setSuggestions([])
    }
  }, [searchQuery])

  // Load recent searches (mock for now)
  useEffect(() => {
    // In production, fetch from API
    const saved = localStorage.getItem('recentSearches')
    if (saved) {
      setRecentSearches(JSON.parse(saved))
    }
  }, [])

  const handleSearch = async (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      searchManager.addToHistory(searchQuery)
      localStorage.setItem('recentSearches', JSON.stringify(searchManager.getHistory()))
      
      // Use new multi-platform search
      try {
        // Show loading state
        const searchButton = (e && e.target && typeof e.target.querySelector === 'function' 
                              ? e.target.querySelector('button[type="submit"]') 
                              : null) 
                              || document.querySelector('button[type="submit"]')
        if (searchButton) {
          searchButton.disabled = true
          searchButton.textContent = 'Searching...'
        }

        const response = await fetch(`${API_BASE}/api/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            query: searchQuery.trim(),
            maxResults: 30,
            filters: {
              minPrice: filters.minPrice ? parseInt(filters.minPrice) : null,
              maxPrice: filters.maxPrice ? parseInt(filters.maxPrice) : null,
              minRating: filters.minRating ? parseFloat(filters.minRating) : null,
              category: filters.category,
              sortBy: filters.sortBy
            }
          })
        })
        
        if (response.ok) {
          const data = await response.json()
          if (data.results && data.results.length > 0) {
            sessionStorage.setItem('searchResults', JSON.stringify(data))
            try {
              if (isSupabaseConfigured()) {
                const { data: sessionData } = await supabase.auth.getSession()
                const token = sessionData?.session?.access_token
                if (token) {
                  await fetch(`${API_BASE}/api/user/search-history`, {
                    method: 'POST',
                    headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ search_query: searchQuery.trim() })
                  })
                }
              }
            } catch {}
            navigate(`/compare/search-results?query=${encodeURIComponent(searchQuery)}`)
            return
          } else {
            alert('No products found. Try a different search term.')
          }
        } else {
          const errorData = await response.json()
          alert(`Search failed: ${errorData.error || 'Unknown error'}`)
        }
      } catch (error) {
        console.error('Search error:', error)
        alert('Search failed. Please try again.')
      } finally {
        // Restore button
        const searchButton = document.querySelector('button[type="submit"]')
        if (searchButton) {
          searchButton.disabled = false
          searchButton.textContent = 'Search'
        }
      }
      
      // Fallback: create a mock product with the search query
      navigate(`/compare/mock-product-${Date.now()}?query=${encodeURIComponent(searchQuery)}`)
    }
  }

  const handleSuggestionClick = (product) => {
    navigate(`/compare/${product.id}`)
  }

  const handleCategoryClick = (category) => {
    setSearchQuery(category)
    handleSearch({ preventDefault: () => {} })
  }

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (file) {
      if (!(file.type && file.type.startsWith('image/'))) {
        alert('Please upload a valid image file.')
        return
      }
      setImagePreview(URL.createObjectURL(file))
      try {
        const formData = new FormData()
        formData.append('image', file)
        const response = await fetch(`${API_BASE}/api/search/image`, { method: 'POST', body: formData })
        if (response.ok) {
          const data = await response.json()
          if (data.results && data.results.length > 0) {
            sessionStorage.setItem('searchResults', JSON.stringify(data))
            navigate(`/compare/search-results?query=${encodeURIComponent(data.query)}&fromImage=true`)
          } else {
            const fallbackQuery = (file.name || '').replace(/\.[^/.]+$/, '').replace(/[-_]/g,' ').trim()
            if (fallbackQuery) {
              const textRes = await fetch(`${API_BASE}/api/search`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: fallbackQuery, maxResults: 10 })
              })
              if (textRes.ok) {
                const textData = await textRes.json()
                if (textData.results && textData.results.length > 0) {
                  sessionStorage.setItem('searchResults', JSON.stringify(textData))
                  navigate(`/compare/search-results?query=${encodeURIComponent(fallbackQuery)}&fromImage=true`)
                  return
                }
              }
            }
            alert('Could not find products from this image. Try a different image or search by text.')
          }
        } else {
          const fallbackQuery = (file.name || '').replace(/\.[^/.]+$/, '').replace(/[-_]/g,' ').trim()
          if (fallbackQuery) {
            const textRes = await fetch(`${API_BASE}/api/search`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query: fallbackQuery, maxResults: 10 })
            })
            if (textRes.ok) {
              const textData = await textRes.json()
              if (textData.results && textData.results.length > 0) {
                sessionStorage.setItem('searchResults', JSON.stringify(textData))
                navigate(`/compare/search-results?query=${encodeURIComponent(fallbackQuery)}&fromImage=true`)
                return
              }
            }
          }
          alert('Image upload failed. Please try again or search by text.')
        }
      } catch (error) {
        console.error('Image upload error:', error)
        const fallbackQuery = (file.name || '').replace(/\.[^/.]+$/, '').replace(/[-_]/g,' ').trim()
        if (fallbackQuery) {
          try {
            const textRes = await fetch(`${API_BASE}/api/search`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query: fallbackQuery, maxResults: 10 })
            })
            if (textRes.ok) {
              const textData = await textRes.json()
              if (textData.results && textData.results.length > 0) {
                sessionStorage.setItem('searchResults', JSON.stringify(textData))
                navigate(`/compare/search-results?query=${encodeURIComponent(fallbackQuery)}&fromImage=true`)
                return
              }
            }
          } catch {}
        }
        alert('Error processing image. Please try searching by text instead.')
      }
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.heic']
    },
    multiple: false
  })

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary to-blue-600 text-white py-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-5xl font-bold mb-6">
              Compare Real Prices with AI-Powered Insights
            </h1>
            <p className="text-xl mb-8 text-blue-100">
              Search products and compare verified prices from Flipkart and Amazon India. Get smart buy-time recommendations.
            </p>
            
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-3xl mx-auto">
              <div className="flex gap-4 mb-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products (e.g., Nike Air Force 1)"
                    className="w-full pl-12 pr-4 py-4 rounded-lg text-gray-900 text-lg focus:outline-none focus:ring-2 focus:ring-white"
                  />
                  
                  {/* Suggestions Dropdown */}
                  {suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                      {suggestions.map((product) => (
                        <div
                          key={product.id}
                          onClick={() => handleSuggestionClick(product)}
                          className="p-3 hover:bg-gray-100 cursor-pointer border-b last:border-b-0"
                        >
                          <div className="font-semibold text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">{product.category}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  className="px-8 py-4 bg-white text-primary rounded-lg font-semibold hover:bg-gray-100 transition-colors"
                >
                  Search
                </button>
              </div>
              
              {/* Search Filters */}
              <div className="bg-white/10 rounded-lg p-4 mt-4">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => setShowFilters(!showFilters)}
                    className="text-white hover:text-blue-200 font-medium flex items-center"
                  >
                    🔍 Advanced Filters {showFilters ? '▼' : '▶'}
                  </button>
                  <div className="text-sm text-blue-100">
                    {showFilters && (
                      <button
                        type="button"
                        onClick={() => setFilters({ minPrice: '', maxPrice: '', minRating: '', category: 'all', sortBy: 'relevance' })}
                        className="text-blue-200 hover:text-white underline"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>
                
                {showFilters && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-blue-100 mb-1">Min Price</label>
                      <input
                        type="number"
                        value={filters.minPrice}
                        onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
                        placeholder="₹0"
                        className="w-full px-3 py-2 rounded border text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-100 mb-1">Max Price</label>
                      <input
                        type="number"
                        value={filters.maxPrice}
                        onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
                        placeholder="₹100000"
                        className="w-full px-3 py-2 rounded border text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-100 mb-1">Min Rating</label>
                      <select
                        value={filters.minRating}
                        onChange={(e) => setFilters({...filters, minRating: e.target.value})}
                        className="w-full px-3 py-2 rounded border text-gray-900"
                      >
                        <option value="">Any Rating</option>
                        <option value="3">3+ Stars</option>
                        <option value="3.5">3.5+ Stars</option>
                        <option value="4">4+ Stars</option>
                        <option value="4.5">4.5+ Stars</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-100 mb-1">Category</label>
                      <select
                        value={filters.category}
                        onChange={(e) => setFilters({...filters, category: e.target.value})}
                        className="w-full px-3 py-2 rounded border text-gray-900"
                      >
                        <option value="all">All Categories</option>
                        <option value="electronics">Electronics</option>
                        <option value="fashion">Fashion</option>
                        <option value="home">Home & Kitchen</option>
                        <option value="sports">Sports & Fitness</option>
                        <option value="books">Books</option>
                        <option value="beauty">Beauty & Personal Care</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-100 mb-1">Sort By</label>
                      <select
                        value={filters.sortBy}
                        onChange={(e) => setFilters({...filters, sortBy: e.target.value})}
                        className="w-full px-3 py-2 rounded border text-gray-900"
                      >
                        <option value="relevance">Relevance</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="rating">Highest Rated</option>
                        <option value="reviews">Most Reviews</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Image Upload */}
              <div
                {...getRootProps()}
                className={`border-2 border-dashed border-blue-300 rounded-lg p-6 cursor-pointer transition-colors ${
                  isDragActive ? 'bg-blue-500' : 'bg-blue-400/20'
                }`}
              >
                <input {...getInputProps()} />
                <div className="flex items-center justify-center space-x-2">
                  <Upload className="w-5 h-5" />
                  <span className="text-sm">
                    {isDragActive ? 'Drop image here' : 'Or upload product image for AI recognition'}
                  </span>
                </div>
                {imagePreview && (
                  <div className="mt-3 flex justify-center">
                    <img src={imagePreview} alt="Preview" className="w-32 h-32 object-cover rounded" />
                  </div>
                )}
                <div className="mt-4 flex items-center gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e)=>setImageUrlInput(e.target.value)}
                    placeholder="Paste image URL (optional)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={async()=>{
                      if (!imageUrlInput) return
                      try {
                        const response = await fetch(`${API_BASE}/api/search/image`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ image_url: imageUrlInput })
                        })
                        if (response.ok) {
                          const data = await response.json()
                          if (data.results && data.results.length > 0) {
                            sessionStorage.setItem('searchResults', JSON.stringify(data))
                            navigate(`/compare/search-results?query=${encodeURIComponent(data.query)}&fromImage=true`)
                          } else {
                            alert('No products found for this image URL.')
                          }
                        } else {
                          alert('Image URL processing failed.')
                        }
                      } catch (e) {
                        alert('Error processing image URL.')
                      }
                    }}
                    className="px-4 py-2 bg-white text-primary rounded-lg"
                  >Search by URL</button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Quick Categories */}
        <section className="container mx-auto px-4 py-12">
          <h2 className="text-2xl font-bold mb-6 text-gray-900">Browse by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category) => (
              <button
                key={category.name}
                onClick={() => handleCategoryClick(category.name)}
                className="p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow text-center"
              >
                <div className="text-4xl mb-2">{category.icon}</div>
                <div className="font-semibold text-gray-900">{category.name}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Features Showcase */}
        <section className="bg-gray-50 py-12">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
              Why Choose DealScope?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <TrendingUp className="w-10 h-10 text-primary mb-4" />
                <h3 className="text-xl font-semibold mb-2">Price Predictions</h3>
                <p className="text-gray-600">
                  AI estimates next-month prices and highlights the best time to buy
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md">
                <BarChart3 className="w-10 h-10 text-success mb-4" />
                <h3 className="text-xl font-semibold mb-2">Price History</h3>
                <p className="text-gray-600">
                  Explore 12‑month trends, historical lows, and highs
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md">
                <Bell className="w-10 h-10 text-warning mb-4" />
                <h3 className="text-xl font-semibold mb-2">Smart Alerts</h3>
                <p className="text-gray-600">
                  Get alerts when prices hit your target
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md">
                <Search className="w-10 h-10 text-danger mb-4" />
                <h3 className="text-xl font-semibold mb-2">Verified Data</h3>
                <p className="text-gray-600">
                  Compare real prices from Flipkart and Amazon India
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <section className="container mx-auto px-4 py-12">
            <h2 className="text-2xl font-bold mb-6 text-gray-900">Recent Searches</h2>
            <div className="flex flex-wrap gap-2">
              {recentSearches.slice(0, 5).map((search, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchQuery(search)
                    handleSearch({ preventDefault: () => {} })
                  }}
                  className="px-4 py-2 bg-gray-200 rounded-full hover:bg-gray-300 transition-colors text-gray-700"
                >
                  {search}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
      
      <Footer />
    </div>
  )
}
