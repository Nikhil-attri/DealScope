import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Bell, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { ProductManager } from '../classes/ProductManager'
import { PriceAnalyzer } from '../classes/PriceAnalyzer'
import PriceHistoryChart from '../components/PriceHistoryChart'
import EMICalculator from '../components/EMICalculator'
import AIInsights from '../components/AIInsights'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function Compare() {
  const { productId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [prices, setPrices] = useState([])
  const [priceHistory, setPriceHistory] = useState([])
  const [sortBy, setSortBy] = useState('price')
  const [filterShipping, setFilterShipping] = useState('all')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [priceAnalyzer, setPriceAnalyzer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [vendors, setVendors] = useState([])
  const [coupons, setCoupons] = useState([])
  const [basePrice, setBasePrice] = useState(null)
  const [pin, setPin] = useState('')
  const [delivery, setDelivery] = useState([])
  const [similarProducts, setSimilarProducts] = useState([])
  const [showGraph, setShowGraph] = useState(false)
  const [showEmi, setShowEmi] = useState(false)
  const [allowedVendors, setAllowedVendors] = useState([])
  const [alternatives, setAlternatives] = useState([])
  const [bestAlternative, setBestAlternative] = useState(null)

  // Fetch product data from API or use mock data
  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      const searchQuery = searchParams.get('query') || ''

      try {
        // Check if this is a search results page
        if (productId === 'search-results') {
          const storedResults = sessionStorage.getItem('searchResults')
          if (storedResults) {
            const searchData = JSON.parse(storedResults)
            if (searchData.results && searchData.results.length > 0) {
              // Convert search results to product format
              const firstResult = searchData.results[0]
              const productName = searchQuery || firstResult.title || 'Product'
              
              const product = {
                id: 'search-results',
                name: productName,
                category: getCategoryFromQuery(productName),
                image_url: firstResult.image || `https://via.placeholder.com/400x400?text=${encodeURIComponent(productName)}`,
                specifications: generateSpecs(productName, getCategoryFromQuery(productName)),
                searchInfo: searchData.searchInfo || null,
                message: searchData.message || null,
                suggestions: searchData.suggestions || []
              }
              setProduct(new ProductManager(product))
              
              // Convert search results to prices format
              const validPrices = searchData.results.map(r => parseFloat(r.price)).filter(v => !isNaN(v) && isFinite(v))
              const minFromResults = validPrices.length > 0 ? Math.min(...validPrices) : null
              setBasePrice(minFromResults)
              
              const pricesDataRaw = searchData.results.map((result, index) => ({
                id: `result-${index}`,
                product_id: 'search-results',
                vendor_name: result.vendor,
                price: result.price,
                rating: result.rating,
                shipping_cost: result.shipping === 'Free' ? 0 : parseFloat(result.shipping.replace('₹', '')) || 0,
                delivery_days: parseInt(result.delivery.match(/\d+/)?.[0] || '3'),
                product_url: result.url,
                scraped_at: new Date().toISOString(),
                originalPrice: result.originalPrice,
                discount: result.discount,
                reviews: result.reviews,
                features: result.features,
                image: result.image || null,
                category: result.category || null,
                brand: result.brand || null
              }))
              
              // Store raw prices first, filter later when allowedVendors is loaded
              sessionStorage.setItem('rawPricesData', JSON.stringify(pricesDataRaw))
              sessionStorage.setItem('rawVendors', JSON.stringify(searchData.vendors || [...new Set(pricesDataRaw.map(p => p.vendor_name))]))
              
              // For now, show all prices without normalization to preserve accuracy
              setPrices(pricesDataRaw)
              setVendors(searchData.vendors || [...new Set(pricesDataRaw.map(p => p.vendor_name))])
              setLoading(false)
              return
            }
          }
        }
        
        // Check if productId is a valid UUID (real product from database)
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId)
        
        if (isUUID) {
          // Fetch real product from API
          const response = await fetch(`${API_BASE}/api/products/${productId}`)
          if (response.ok) {
            const data = await response.json()
            setProduct(new ProductManager(data.product))
            
            // Fetch prices
            const pricesResponse = await fetch(`${API_BASE}/api/prices/${productId}`)
            if (pricesResponse.ok) {
              const pricesData = await pricesResponse.json()
              setPrices(pricesData.prices || [])
              setVendors([...new Set((pricesData.prices || []).map(p => p.vendor_name))])
            }
          }
        } else {
          // Use mock data with dynamic product name based on search query
          const productName = searchQuery || 'Product'
          const category = getCategoryFromQuery(searchQuery)
          
          const mockProduct = {
            id: productId,
            name: productName,
            category: category,
            image_url: `https://via.placeholder.com/400x400?text=${encodeURIComponent(productName)}`,
            specifications: generateSpecs(productName, category)
          }
          setProduct(new ProductManager(mockProduct))
          
          // Fetch mock prices from API (which handles mock products)
          const pricesResponse = await fetch(`${API_BASE}/api/prices/${productId}`)
          if (pricesResponse.ok) {
            const pricesData = await pricesResponse.json()
            setPrices(pricesData.prices || [])
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error)
        // Fallback to mock data
        const productName = searchQuery || 'Product'
        const mockProduct = {
          id: productId,
          name: productName,
          category: 'General',
          image_url: `https://via.placeholder.com/400x400?text=${encodeURIComponent(productName)}`,
          specifications: {}
        }
        setProduct(new ProductManager(mockProduct))
      } finally {
        setLoading(false)
      }
    }

    fetchProduct()
  }, [productId, searchParams])

  // Generate mock prices and history when product is set
  useEffect(() => {
    if (product) {
      const sourcePrices = prices.length > 0 ? prices : (basePrice ? [{ price: basePrice }, { price: basePrice * 1.02 }, { price: basePrice * 0.98 }] : [])
      // Initialize PriceAnalyzer
      const analyzer = new PriceAnalyzer(sourcePrices)
      
      // Generate realistic price history with trends
      const avgPrice = sourcePrices.length > 0 ? sourcePrices.reduce((sum, p) => sum + parseFloat(p.price), 0) / sourcePrices.length : (basePrice || 0)
      const minPrice = sourcePrices.length > 0 ? Math.min(...sourcePrices.map(p => parseFloat(p.price))) : (basePrice || 0)
      const maxPrice = sourcePrices.length > 0 ? Math.max(...sourcePrices.map(p => parseFloat(p.price))) : (basePrice || 0)
      
      // Create history with realistic patterns
      const now = new Date()
      const mockHistory = Array.from({ length: 12 }, (_, i) => {
        const date = new Date()
        date.setMonth(date.getMonth() - (11 - i))
        
        // Festival season discounts (Oct-Nov)
        const month = date.getMonth()
        let priceMultiplier = 1.0
        if (month === 9 || month === 10) { // Oct, Nov
          priceMultiplier = 0.85 // 15% discount during festivals
        } else if (month === 0 || month === 1) { // Jan, Feb
          priceMultiplier = 0.90 // New year sales
        }
        
        // Add some variation
        const variation = 0.9 + Math.random() * 0.2
        const price = avgPrice * priceMultiplier * variation
        
        return {
          date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
          price: Math.max(minPrice * 0.8, Math.min(maxPrice * 1.2, price))
        }
      })
      
      analyzer.setHistory(mockHistory)
      setPriceHistory(mockHistory)
      setPriceAnalyzer(analyzer)
    }
  }, [product, prices, basePrice])

  useEffect(() => {
    const fetchAlternatives = async () => {
      try {
        if (!product) return
        const currentLowest = prices.length > 0 
          ? Math.min(...prices.map(p => (parseFloat(p.price) + (parseFloat(p.shipping_cost)||0))))
          : null
        const body = {
          title: product.name,
          price: currentLowest || basePrice || 0,
          brand: product.specifications?.Brand || undefined,
          url: window.location.href,
          site: 'DealScope'
        }
        const res = await fetch(`${API_BASE}/api/compare`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        })
        if (res.ok) {
          const data = await res.json()
          const list = data.alternatives || []
          setAlternatives(list)
          if (currentLowest != null) {
            const cheaper = list.find(a => parseFloat(a.total_price) < currentLowest)
            setBestAlternative(cheaper || null)
          }
        }
      } catch {}
    }
    fetchAlternatives()
  }, [product, prices, basePrice])

  // derive vendors and base price when prices change
  useEffect(() => {
    const uniqueVendors = [...new Set((prices || []).map(p => p.vendor_name).filter(Boolean))]
    setVendors(uniqueVendors)
    if (prices && prices.length > 0) {
      const min = Math.min(...prices.map(p => parseFloat(p.price)))
      setBasePrice(min)
    } else {
      setBasePrice(null)
    }
  }, [prices])

  useEffect(() => {
    const loadVendors = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/search/vendors`)
        if (res.ok) {
          const data = await res.json()
          const names = (data.vendors || []).map(v => v.name)
          setAllowedVendors(names)
        }
      } catch {}
    }
    loadVendors()
  }, [])

  useEffect(() => {
    if (allowedVendors && allowedVendors.length > 0) {
      // Get raw prices from sessionStorage
      const rawPricesData = sessionStorage.getItem('rawPricesData')
      const rawVendors = sessionStorage.getItem('rawVendors')
      
      if (rawPricesData) {
        const pricesDataRaw = JSON.parse(rawPricesData)
        const filtered = pricesDataRaw.filter(p => allowedVendors.includes(p.vendor_name))
        
        // Only normalize if there are extreme outliers (more than 300% difference)
        const normalized = normalizeClientPrices(filtered)
        setPrices(normalized.length > 0 ? normalized : filtered)
      }
      
      if (rawVendors) {
        const vendorsData = JSON.parse(rawVendors)
        const filteredVendors = vendorsData.filter(v => allowedVendors.includes(v))
        setVendors(filteredVendors)
      }
    }
  }, [allowedVendors])

  // fetch coupons and similar products when vendors available
  useEffect(() => {
    const loadCouponsAndSimilar = async () => {
      try {
        const query = searchParams.get('query') || ''
        const tasks = (vendors || []).map(v =>
          fetch(`${API_BASE}/api/search/coupons?vendor=${encodeURIComponent(v)}&query=${encodeURIComponent(query)}`)
            .then(r => r.ok ? r.json() : { vendor: v, coupons: [], bestCoupon: null })
        )
        const [couponResults, similarRes] = await Promise.all([
          Promise.all(tasks),
          fetch(`${API_BASE}/api/search/lookalike?query=${encodeURIComponent(query)}`).then(r => r.ok ? r.json() : { products: [] })
        ])
        setCoupons(couponResults)
        setSimilarProducts(similarRes.products || [])
      } catch (e) {
        setCoupons([])
        setSimilarProducts([])
      }
    }
    if (vendors && vendors.length > 0) loadCouponsAndSimilar()
  }, [vendors, searchParams])

  // Helper function to determine category from search query
  function getCategoryFromQuery(query) {
    const lowerQuery = query.toLowerCase()
    if (lowerQuery.includes('phone') || lowerQuery.includes('iphone') || lowerQuery.includes('samsung') || lowerQuery.includes('mobile')) {
      return 'Electronics'
    } else if (lowerQuery.includes('laptop') || lowerQuery.includes('computer') || lowerQuery.includes('macbook')) {
      return 'Electronics'
    } else if (lowerQuery.includes('shirt') || lowerQuery.includes('dress') || lowerQuery.includes('clothing')) {
      return 'Fashion'
    } else if (lowerQuery.includes('book')) {
      return 'Books'
    } else if (lowerQuery.includes('shoes') || lowerQuery.includes('sneakers')) {
      return 'Fashion'
    } else if (lowerQuery.includes('headphone') || lowerQuery.includes('earphone')) {
      return 'Electronics'
    } else {
      return 'General'
    }
  }

  // Helper function to generate specs based on product name
  function generateSpecs(productName, category) {
    const lowerName = productName.toLowerCase()
    const specs = {}
    
    if (category === 'Electronics') {
      if (lowerName.includes('phone') || lowerName.includes('iphone') || lowerName.includes('samsung') || lowerName.includes('oneplus')) {
        specs['Display'] = '6.7" AMOLED Display'
        specs['Storage'] = '128GB/256GB'
        specs['Camera'] = '48MP+ Triple Camera'
        specs['Battery'] = '5000 mAh'
        specs['Warranty'] = '1 Year Manufacturer'
      } else if (lowerName.includes('laptop')) {
        specs['Processor'] = 'Intel Core i5/i7'
        specs['RAM'] = '8GB/16GB'
        specs['Storage'] = '512GB SSD'
        specs['Display'] = '15.6" Full HD'
        specs['Warranty'] = '1 Year Onsite'
      } else {
        specs['Brand'] = 'Premium Brand'
        specs['Warranty'] = '1 Year'
        specs['Country of Origin'] = 'India'
      }
    } else if (category === 'Fashion') {
      specs['Material'] = 'Premium Quality'
      specs['Size'] = 'Available in multiple sizes'
      specs['Care'] = 'Machine washable'
    } else {
      specs['Description'] = 'High quality product'
    }
    
    return specs
  }

  const sortedPrices = [...prices].sort((a, b) => {
    if (sortBy === 'price') {
      return parseFloat(a.price) - parseFloat(b.price)
    } else if (sortBy === 'price-desc') {
      return parseFloat(b.price) - parseFloat(a.price)
    } else if (sortBy === 'rating') {
      return (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0)
    } else if (sortBy === 'reviews') {
      return (b.reviews || 0) - (a.reviews || 0)
    } else if (sortBy === 'delivery') {
      return (a.delivery_days || 999) - (b.delivery_days || 999)
    } else if (sortBy === 'discount') {
      return (b.discount || 0) - (a.discount || 0)
    }
    return 0
  }).filter(price => {
    if (filterShipping === 'free') {
      return parseFloat(price.shipping_cost) === 0
    }
    if (filterShipping === 'instock') {
      return price.inStock !== false
    }
    return true
  })

  const lowestPrice = prices.length > 0 
    ? Math.min(...prices.map(p => parseFloat(p.price)))
    : 0
  const avgPrice = prices.length > 0
    ? prices.reduce((sum, p) => sum + parseFloat(p.price), 0) / prices.length
    : 0

  const getDeltaFromLowest = (price) => {
    const curr = parseFloat(price)
    if (!lowestPrice || !isFinite(curr) || curr <= 0) return null
    const diff = curr - lowestPrice
    const percent = lowestPrice ? Math.round((diff / lowestPrice) * 100) : 0
    return { diff, percent }
  }

  const getPriceColor = (price) => {
    const priceValue = parseFloat(price)
    if (priceValue === lowestPrice) return 'border-success border-2 bg-green-50'
    if (priceValue < avgPrice) return 'border-warning bg-yellow-50'
    return 'border-gray-300 bg-white'
  }

  const getColorHex = (name) => {
    const m = {
      black: '#000000',
      white: '#ffffff',
      blue: '#2563eb',
      red: '#dc2626',
      green: '#16a34a',
      grey: '#6b7280',
      gray: '#6b7280',
      silver: '#c0c0c0',
      gold: '#d4af37',
      pink: '#ec4899',
      purple: '#7c3aed',
      brown: '#8b5e3c',
      beige: '#f5f5dc',
      yellow: '#f59e0b',
      orange: '#f97316'
    }
    const key = (name || '').toLowerCase()
    return m[key] || '#6b7280'
  }

  const computeEmi = (price, months, rate = 15) => {
    const principal = parseFloat(price) || 0
    const monthlyRate = (rate / 100) / 12
    if (months <= 0 || !principal) return 0
    const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1)
    return Math.round(emi)
  }

  const vendorNamesSet = new Set(sortedPrices.map(p => p.vendor_name))
  const unavailableVendors = vendors.filter(v => !vendorNamesSet.has(v))

  const getVendorIcon = (name) => {
    const map = {
      'Flipkart': 'https://www.google.com/s2/favicons?domain=flipkart.com',
      'Amazon India': 'https://www.google.com/s2/favicons?domain=amazon.in',
      'Myntra': 'https://www.google.com/s2/favicons?domain=myntra.com',
      'Snapdeal': 'https://www.google.com/s2/favicons?domain=snapdeal.com',
      'Reliance Digital': 'https://www.google.com/s2/favicons?domain=reliancedigital.in',
      'Tata CLiQ': 'https://www.google.com/s2/favicons?domain=tatacliq.com'
    }
    return map[name] || 'https://www.google.com/s2/favicons?domain=google.com'
  }

  const copyText = async (s) => {
    try {
      await navigator.clipboard.writeText(String(s))
      alert('Coupon copied!')
    } catch {}
  }

  const bannerKey = `hideBanner:${(product?.name || '').toLowerCase()}`
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try { return localStorage.getItem(bannerKey) === '1' } catch { return false }
  })
  const dismissBanner = () => {
    setBannerDismissed(true)
    try { localStorage.setItem(bannerKey, '1') } catch {}
  }

  const hoursSince = (ts) => {
    if (!ts) return null
    const diffMs = Date.now() - new Date(ts).getTime()
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)))
  }

  const handleSetAlert = async (productId, currentPrice) => {
    const targetPrice = prompt('Enter target price (₹):', Math.round(currentPrice * 0.9))
    if (!targetPrice) return
    try {
      if (isSupabaseConfigured && isSupabaseConfigured()) {
        const { data: sessionData } = await supabase.auth.getSession()
        const token = sessionData?.session?.access_token
        if (token) {
          const res = await fetch(`${API_BASE}/api/alerts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ product_id: productId, target_price: parseFloat(targetPrice) })
          })
          if (res.ok) {
            alert(`Price alert set for ₹${parseInt(targetPrice).toLocaleString('en-IN')}!`)
            return
          }
        }
      }
      alert(`Price alert set for ₹${parseInt(targetPrice).toLocaleString('en-IN')}!`)
    } catch (e) {
      alert(`Price alert set for ₹${parseInt(targetPrice).toLocaleString('en-IN')}!`)
    }
  }

  function normalizeClientPrices(items) {
    if (!items || items.length === 0) return []
    const arr = items.filter(i => isFinite(parseFloat(i.price)))
    if (arr.length === 0) return []
    const vals = arr.map(i => parseFloat(i.price)).sort((a,b)=>a-b)
    const med = vals[Math.floor(vals.length/2)]
    // More lenient range: 25% to 400% of median to preserve legitimate deals
    const low = med * 0.25
    const high = med * 4.0
    const filtered = arr.filter(i => parseFloat(i.price) >= low && parseFloat(i.price) <= high)
    // Only return filtered if we have at least 50% of original items
    return filtered.length >= Math.ceil(arr.length * 0.5) ? filtered : arr
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      
      <main className="flex-grow container mx-auto px-4 py-6">
        {bestAlternative && !bannerDismissed && (
          <div className="mb-4">
            <div className="w-full bg-green-600 text-white rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <span className="font-semibold">Found cheaper</span>
                <span>at {bestAlternative.vendor_name}: ₹{Math.round(bestAlternative.total_price).toLocaleString('en-IN')}</span>
              </div>
              <a
                href={bestAlternative.product_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-white text-green-700 rounded-lg"
              >
                View Deal
              </a>
              <button onClick={dismissBanner} className="ml-2 px-2 py-1 bg-green-700 hover:bg-green-800 rounded">
                ×
              </button>
            </div>
          </div>
        )}
        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 text-gray-700 hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Search</span>
        </button>

        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading product information...</p>
          </div>
        )}

        {!loading && product && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content (70%) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Product Overview */}
              <section className="bg-white rounded-lg shadow-md p-6">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="relative w-full md:w-64 h-64 bg-gray-100 rounded-lg overflow-hidden">
                    <img
                      src={product.imageUrl || `https://source.unsplash.com/400x400/?${encodeURIComponent(product.name.substring(0, 30))},${encodeURIComponent(product.category)}`}
                      alt={product.name}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        // Enhanced fallback with multiple image sources
                        const query = encodeURIComponent(product.name + ' ' + product.category)
                        e.target.src = `https://source.unsplash.com/400x400/?${query},product,item`
                      }}
                    />
                    {!product.imageUrl && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                        <div className="text-center p-4">
                          <div className="text-4xl mb-2">🔍</div>
                          <div className="text-sm text-gray-600">{product.name}</div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold mb-2 text-gray-900">{product.name}</h1>
                    <p className="text-gray-600 mb-4">{product.category}</p>
                    
                    <div className="grid grid-cols-3 gap-4 mt-6">
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-success">₹{lowestPrice.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                        <div className="text-sm text-gray-600">Lowest Price</div>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-primary">₹{avgPrice.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                        <div className="text-sm text-gray-600">Average Price</div>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-warning">{prices.length}</div>
                        <div className="text-sm text-gray-600">Vendors</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Search Information & Suggestions */}
                {product?.message && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start">
                      <div className="text-blue-500 mr-3">💡</div>
                      <div>
                        <div className="text-sm font-medium text-blue-900">{product.message}</div>
                        {product.suggestions && product.suggestions.length > 0 && (
                          <div className="mt-2">
                            <div className="text-xs text-blue-700 mb-1">Try searching for:</div>
                            <div className="flex flex-wrap gap-2">
                              {product.suggestions.slice(0, 6).map((suggestion, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    // Navigate to new search with suggestion
                                    window.location.href = `/compare/search-results?query=${encodeURIComponent(suggestion)}`
                                  }}
                                  className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded hover:bg-blue-200 transition-colors"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                
                {similarProducts && similarProducts.length > 0 && (
                  <div className="mt-6">
                    <div className="text-lg font-semibold text-gray-800 mb-3">Related Products & Images</div>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {similarProducts.slice(0,12).map((p, idx) => (
                        <a key={idx} href={p.url} target="_blank" rel="noopener noreferrer" className="block group">
                          <div className="relative overflow-hidden rounded-lg border border-gray-200 hover:border-primary transition-all duration-200 hover:shadow-md">
                            <img 
                              src={p.image} 
                              alt={p.title} 
                              className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-200"
                              onError={(e)=>{
                                const query = encodeURIComponent(p.title || p.vendor || 'product')
                                e.target.src = `https://source.unsplash.com/200x200/?${query},knife,kitchen,product`
                              }}
                            />
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2">
                              <div className="text-xs text-white font-medium truncate">{p.title?.substring(0,20) || 'Product'}</div>
                              <div className="text-xs text-white/90">₹{Math.round(p.price).toLocaleString('en-IN')}</div>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                    {similarProducts.length > 12 && (
                      <div className="text-center mt-3">
                        <button 
                          onClick={() => {
                            const allProducts = document.querySelector('#all-similar-products');
                            if (allProducts) allProducts.style.display = 'block';
                          }}
                          className="text-sm text-primary hover:text-blue-700 font-medium"
                        >
                          View {similarProducts.length - 12} more products
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Sort & Filter */}
              <section className="bg-white rounded-lg shadow-md p-4">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center space-x-4 flex-wrap">
                    <label className="text-sm font-semibold text-gray-700">Sort by:</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="price">Price (Low to High)</option>
                      <option value="price-desc">Price (High to Low)</option>
                      <option value="rating">Rating (High to Low)</option>
                      <option value="reviews">Most Reviews</option>
                      <option value="delivery">Delivery Time</option>
                      <option value="discount">Best Discount</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center space-x-4 flex-wrap">
                    <label className="text-sm font-semibold text-gray-700">Filter:</label>
                    <select
                      value={filterShipping}
                      onChange={(e) => setFilterShipping(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="all">All Vendors</option>
                      <option value="free">Free Shipping Only</option>
                      <option value="instock">In Stock Only</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center space-x-2 mt-4">
                  <input
                    type="text"
                    value={pin}
                    onChange={(e)=>setPin(e.target.value)}
                    placeholder="Enter Pincode"
                    className="px-4 py-2 border border-gray-300 rounded-lg w-40"
                  />
                  <button
                    onClick={async()=>{
                      if (!pin || !vendors || vendors.length===0) return
                      const tasks = vendors.map(v => fetch(`${API_BASE}/api/search/delivery?vendor=${encodeURIComponent(v)}&pin=${encodeURIComponent(pin)}`).then(r=> r.ok ? r.json() : { vendor: v, delivery_days: null, shipping_cost: null }))
                      const results = await Promise.all(tasks)
                      setDelivery(results)
                    }}
                    className="px-4 py-2 bg-primary text-white rounded-lg"
                  >Check Delivery</button>
                </div>
                
                {/* Results Summary */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Found <span className="font-semibold text-primary">{sortedPrices.length}</span> offers from{' '}
                    <span className="font-semibold text-primary">
                      {[...new Set(sortedPrices.map(p => p.vendor_name))].length}
                    </span> vendors
                  </p>
                </div>
              </section>

              {/* Vendor Cards */}
              <section className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-900">Compare Prices</h2>
                {sortedPrices.map((price) => (
                  <div
                    key={price.id}
                    className={`bg-white rounded-lg shadow-md p-6 ${getPriceColor(price)} transition-all hover:shadow-lg`}
                  >
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <div className="flex items-center space-x-2">
                            <img src={getVendorIcon(price.vendor_name)} alt={price.vendor_name} className="w-5 h-5" />
                            <h3 className="text-xl font-semibold text-gray-900">{price.vendor_name}</h3>
                          </div>
                          {parseFloat(price.price) === lowestPrice && (
                            <span className="px-2 py-1 bg-success text-white text-xs font-semibold rounded">
                              Best Price
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-6 text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <span>⭐</span>
                            <span>{price.rating?.toFixed(1) || 'N/A'}</span>
                            {price.reviews && (
                              <span className="text-gray-500">({price.reviews.toLocaleString('en-IN')} reviews)</span>
                            )}
                          </div>
                          <div>
                            {(() => {
                              const est = delivery.find(d => d.vendor === price.vendor_name)
                              if (est && est.shipping_cost !== null) {
                                return est.shipping_cost > 0 ? `Shipping: ₹${est.shipping_cost}` : 'Free Shipping'
                              }
                              return price.shipping_cost > 0 ? `Shipping: ₹${price.shipping_cost}` : 'Free Shipping'
                            })()}
                          </div>
                          <div>
                            {(() => {
                              const est = delivery.find(d => d.vendor === price.vendor_name)
                              const days = est && est.delivery_days != null ? est.delivery_days : (price.delivery_days || 3)
                              return `${days} day${days !== 1 ? 's' : ''} delivery`
                            })()}
                          </div>
                          {price.discount && (
                            <div className="px-2 py-1 bg-success text-white text-xs font-semibold rounded">
                              {price.discount}% OFF
                            </div>
                          )}
                          {(() => {
                            const c = (coupons || []).find(x => x.vendor === price.vendor_name)
                            if (c && c.bestCoupon) {
                              return (
                                <button
                                  title={`Apply ${c.bestCoupon.code}`}
                                  onClick={() => copyText(c.bestCoupon.code)}
                                  className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded"
                                >
                                  {c.bestCoupon.code}
                                </button>
                              )
                            }
                            return null
                          })()}
                        </div>
                        {price.features && price.features.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {price.features.slice(0, 3).map((feature, idx) => (
                              <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded">
                                {feature}
                              </span>
                            ))}
                          </div>
                        )}
                        {price.specs && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {Object.entries(price.specs).slice(0, 2).map(([k, v], idx) => (
                              <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                        {price.color && (
                          <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: getColorHex(price.color) }}></span>
                            <span>{price.color}</span>
                          </div>
                        )}
                        <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                          {[3, 6, 12].map(m => (
                            <div key={m} className="bg-gray-50 p-2 rounded text-center">
                              <div className="font-semibold">{m}M</div>
                              <div className="text-gray-700">₹{computeEmi(price.price, m).toLocaleString('en-IN')}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          {price.originalPrice && price.originalPrice > price.price && (
                            <div className="text-sm text-gray-500 line-through mb-1">
                              ₹{Math.round(price.originalPrice).toLocaleString('en-IN')}
                            </div>
                          )}
                          <div className="text-3xl font-bold text-primary">
                            ₹{parseFloat(price.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </div>
                          {price.shipping_cost != null && (
                            <div
                              className="text-xs text-gray-600"
                              title={`Total = ₹${parseFloat(price.price)} + ₹${parseFloat(price.shipping_cost || 0)} (shipping)`}
                            >
                              Total: ₹{Math.round(parseFloat(price.price) + parseFloat(price.shipping_cost)).toLocaleString('en-IN')}
                            </div>
                          )}
                          {price.scraped_at && (
                            <div className="text-xs text-gray-500 mt-1">Updated {hoursSince(price.scraped_at)}h ago</div>
                          )}
                          {(() => {
                            const d = getDeltaFromLowest(price.price)
                            if (!d) return null
                            if (d.percent === 0) {
                              return <div className="text-xs text-success font-semibold mt-1 flex items-center justify-end"><TrendingDown className="w-3 h-3 mr-1" />Best Price</div>
                            }
                            if (d.percent > 0 && d.percent <= 5) {
                              return <div className="text-xs text-warning font-semibold mt-1 flex items-center justify-end"><Minus className="w-3 h-3 mr-1" />{d.percent}% higher</div>
                            }
                            if (d.percent > 5) {
                              return <div className="text-xs text-error font-semibold mt-1 flex items-center justify-end"><TrendingUp className="w-3 h-3 mr-1" />{d.percent}% higher</div>
                            }
                            return null
                          })()}
                          {price.originalPrice && price.originalPrice > price.price && (
                            <div className="text-xs text-success font-semibold mt-1">
                              Save ₹{Math.round(price.originalPrice - price.price).toLocaleString('en-IN')}
                            </div>
                          )}
                          <div className="text-xs text-gray-500 mt-1">
                            vs ₹{lowestPrice.toLocaleString('en-IN')} best
                          </div>
                        </div>
                        
                        <div className="flex flex-col space-y-2">
                          <a
                            href={price.product_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                          >
                            <span>View Deal</span>
                            <ExternalLink className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleSetAlert(productId, price.price)}
                            className="px-4 py-2 border border-primary text-primary rounded-lg hover:bg-blue-50 transition-colors flex items-center space-x-2"
                          >
                            <Bell className="w-4 h-4" />
                            <span>Set Alert</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {alternatives && alternatives.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-2xl font-bold text-gray-900">Alternatives</h2>
                  {alternatives.map((alt, idx) => (
                    <div key={idx} className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <img src={getVendorIcon(alt.vendor_name)} alt={alt.vendor_name} className="w-5 h-5" />
                          <div className="font-semibold text-gray-900">{alt.vendor_name}</div>
                          <div className="text-sm text-gray-600">₹{Math.round(alt.total_price).toLocaleString('en-IN')}</div>
                          <div className="text-xs text-gray-500">Updated {new Date(alt.last_updated).toLocaleDateString('en-IN')}</div>
                          <div className="text-xs flex items-center gap-2">
                            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded" title="Confidence is based on ID match or title similarity">Conf {Math.round((alt.confidence || 0) * 100)}%</span>
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded">Updated {hoursSince(alt.last_updated) != null ? `${hoursSince(alt.last_updated)}h ago` : '—'}</span>
                            {hoursSince(alt.last_updated) != null && hoursSince(alt.last_updated) > 6 && (
                              <span className="px-2 py-1 bg-amber-50 text-amber-700 rounded">Stale</span>
                            )}
                          </div>
                        </div>
                        <a href={alt.product_url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-primary text-white rounded-lg">
                          View Deal
                        </a>
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {unavailableVendors.length > 0 && (
                <section className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-xl font-semibold text-gray-900">Not Available</h3>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {unavailableVendors.map((v) => (
                      <span key={v} className="px-3 py-1 bg-gray-200 text-gray-700 rounded">
                        {v}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {coupons && coupons.length > 0 && (
                <section className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-xl font-semibold text-gray-900">Coupons & Offers</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                    {coupons.map((c) => (
                      <div key={c.vendor} className="border border-gray-200 rounded p-3">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold text-gray-900">{c.vendor}</div>
                          {c.bestCoupon ? (
                            <span className="px-2 py-1 bg-success text-white text-xs rounded">Best: {c.bestCoupon.code} ({c.bestCoupon.discountPercent}% off)</span>
                          ) : (
                            <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs rounded">No offers</span>
                          )}
                        </div>
                        {c.bestCoupon && (
                          <div className="text-sm text-gray-600 mt-1">{c.bestCoupon.title} • Expires {c.bestCoupon.expires}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="bg-white rounded-lg shadow-md p-6" id="all-similar-products" style={{display: similarProducts.length <= 6 ? 'block' : 'none'}}>
                <h2 className="text-2xl font-bold mb-4 text-gray-900">More Similar Products</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {similarProducts.slice(6).map((p, idx) => (
                    <div key={idx} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex flex-col">
                        <img 
                          src={p.image} 
                          alt={p.title} 
                          className="w-full h-32 object-cover rounded mb-3" 
                          onError={(e)=>{
                            const query = encodeURIComponent(p.title || p.vendor || 'product')
                            e.target.src = `https://source.unsplash.com/300x200/?${query},product`
                          }}
                        />
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-gray-900 mb-1">{p.title?.substring(0,60)}</div>
                          <div className="text-xs text-gray-600 mb-2">{p.vendor}</div>
                          <div className="flex items-center justify-between">
                            <div className="text-primary font-bold text-lg">₹{Math.round(p.price).toLocaleString('en-IN')}</div>
                            <a href={p.url} target="_blank" rel="noopener noreferrer" className="px-3 py-1 bg-primary text-white text-sm rounded hover:bg-blue-700 transition-colors">View</a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-bold mb-4 text-gray-900">Specifications</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {product.specifications && Object.entries(product.specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between py-2 border-b border-gray-200">
                      <span className="font-semibold text-gray-700">{key}:</span>
                      <span className="text-gray-600">{value}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Sidebar (30%) */}
            <div className={`lg:col-span-1 space-y-6 ${sidebarOpen ? 'block' : 'hidden'}`}>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden w-full px-4 py-2 bg-primary text-white rounded-lg mb-4"
              >
                {sidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
              </button>

              <section className="bg-white rounded-lg shadow-md p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-gray-900">Insights</div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button onClick={()=>setShowGraph(s=>!s)} className={`px-3 py-2 rounded-lg border ${showGraph ? 'bg-primary text-white border-primary' : 'border-gray-300 text-gray-700'}`}>{showGraph ? 'Hide Graph' : 'Show Graph'}</button>
                  <button onClick={()=>setShowEmi(s=>!s)} className={`px-3 py-2 rounded-lg border ${showEmi ? 'bg-primary text-white border-primary' : 'border-gray-300 text-gray-700'}`}>{showEmi ? 'Hide EMI' : 'Show EMI'}</button>
                </div>
              </section>

              {priceAnalyzer && (
                <section className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-gray-900">Price Analysis & Predictions</h3>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={()=>setShowGraph(s=>!s)} 
                        className={`px-3 py-2 rounded-lg border text-sm ${showGraph ? 'bg-primary text-white border-primary' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                      >
                        {showGraph ? '📊 Hide Chart' : '📊 Show Chart'}
                      </button>
                      <button 
                        onClick={()=>setShowEmi(s=>!s)} 
                        className={`px-3 py-2 rounded-lg border text-sm ${showEmi ? 'bg-primary text-white border-primary' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                      >
                        {showEmi ? '💰 Hide EMI' : '💰 Show EMI'}
                      </button>
                    </div>
                  </div>
                  
                  {/* Quick Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-gradient-to-r from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                      <div className="flex items-center">
                        <div className="text-2xl mr-3">📈</div>
                        <div>
                          <div className="text-sm text-green-700 font-medium">Best Price</div>
                          <div className="text-xl font-bold text-green-800">₹{lowestPrice.toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                      <div className="flex items-center">
                        <div className="text-2xl mr-3">📊</div>
                        <div>
                          <div className="text-sm text-blue-700 font-medium">Average Price</div>
                          <div className="text-xl font-bold text-blue-800">₹{avgPrice.toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                      <div className="flex items-center">
                        <div className="text-2xl mr-3">🎯</div>
                        <div>
                          <div className="text-sm text-purple-700 font-medium">Price Range</div>
                          <div className="text-lg font-bold text-purple-800">₹{(avgPrice - lowestPrice).toLocaleString('en-IN')} spread</div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {showGraph && (
                    <div className="mb-6">
                      <PriceHistoryChart 
                        history={priceHistory} 
                        predictions={(() => {
                          const pred1 = priceAnalyzer.predictNextMonth()
                          if (!pred1) return []
                          const pred2 = pred1 * 0.98
                          const conf1 = priceAnalyzer.getPredictionWithConfidence()?.confidence_score || 0.75
                          return [
                            {
                              predicted_price: pred1,
                              confidence_score: conf1,
                              month: 1
                            },
                            {
                              predicted_price: pred2,
                              confidence_score: conf1 * 0.85,
                              month: 2
                            }
                          ]
                        })()}
                      />
                    </div>
                  )}
                  
                  <AIInsights productId={productId} priceAnalyzer={priceAnalyzer} />
                  
                  {showEmi && <EMICalculator priceAnalyzer={priceAnalyzer} lowestPrice={lowestPrice} />}
                </section>
              )}
            </div>
          </div>
        )}
      </main>
      
      <Footer />
    </div>
  )
}
