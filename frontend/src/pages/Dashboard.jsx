import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, ExternalLink, Bell, Search, Package } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { supabase } from '../lib/supabase'
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('saved')
  const [savedProducts, setSavedProducts] = useState([])
  const [alerts, setAlerts] = useState([])
  const [searchHistory, setSearchHistory] = useState([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loadingUser, setLoadingUser] = useState(false)
  const [session, setSession] = useState(null)

  useEffect(() => {
    ;(async () => {
      try {
        const { data } = await supabase.auth.getSession()
        setSession(data?.session || null)
      } catch {}
    })()
    try {
      const { data: subscription } = supabase.auth.onAuthStateChange((_, s) => {
        setSession(s || null)
      })
      return () => {
        subscription?.subscription?.unsubscribe?.()
      }
    } catch {}
    // Load mock data for demonstration
    setSavedProducts([
      {
        id: '1',
        product: {
          id: 'p1',
          name: 'iPhone 15 Pro Max',
          category: 'Electronics',
          image_url: 'https://via.placeholder.com/150'
        },
        current_price: 1199.99,
        saved_at: new Date().toISOString()
      }
    ])

    setAlerts([
      {
        id: 'a1',
        product: {
          id: 'p1',
          name: 'iPhone 15 Pro Max',
          image_url: 'https://via.placeholder.com/150'
        },
        target_price: 1100,
        is_active: true,
        created_at: new Date().toISOString()
      }
    ])

    setSearchHistory([
      { id: 's1', search_query: 'iPhone 15', searched_at: new Date().toISOString() },
      { id: 's2', search_query: 'Laptop', searched_at: new Date(Date.now() - 86400000).toISOString() }
    ])
  }, [])

  const handleRemoveSaved = (id) => {
    setSavedProducts(savedProducts.filter(p => p.id !== id))
  }

  const handleDeleteAlert = (id) => {
    setAlerts(alerts.filter(a => a.id !== id))
  }

  const handleCheckAlerts = async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token
      if (!token) {
        alert('Please sign in to check alerts')
        return
      }
      const res = await fetch(`${API_BASE}/api/alerts/check-and-send`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        const count = (data.notifications || []).length
        alert(count > 0 ? `Alerts matched: ${count}. ${data.emailsSent || 0} email(s) sent.` : 'No alerts matched your target prices yet.')
      } else {
        alert('Failed to check alerts')
      }
    } catch (e) {
      alert('Error checking alerts')
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      
      <main className="flex-grow container mx-auto px-4 py-8">
        {!session && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Sign In</h2>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">Email</label>
                <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
              </div>
              <div className="flex-1">
                <label className="block text-sm text-gray-600 mb-1">Password</label>
                <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} className="w-full px-4 py-2 border rounded-lg" />
              </div>
              <button onClick={async()=>{setLoadingUser(true); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) alert(error.message); setLoadingUser(false)}} className="px-6 py-2 bg-primary text-white rounded-lg" disabled={loadingUser}>Sign In</button>
              <button onClick={async()=>{setLoadingUser(true); const { error } = await supabase.auth.signUp({ email, password }); if (!error) alert('Sign up successful. Check your email to confirm.'); else alert(error.message); setLoadingUser(false)}} className="px-6 py-2 bg-gray-200 rounded-lg" disabled={loadingUser}>Sign Up</button>
            </div>
            <p className="text-sm text-gray-500 mt-2">Configure Supabase in frontend/.env to enable authentication.</p>
          </div>
        )}
        {session && (
          <div className="flex justify-end mb-4">
            <button onClick={()=>supabase.auth.signOut()} className="px-4 py-2 bg-gray-200 rounded-lg">Sign Out</button>
          </div>
        )}
        <h1 className="text-4xl font-bold mb-2 text-gray-900">My Dashboard</h1>
        <p className="text-gray-600 mb-8">Track saved products, price alerts, and recent searches.</p>

        {/* Tabs */}
        <div className="flex space-x-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('saved')}
            className={`px-6 py-3 font-semibold transition-colors ${
              activeTab === 'saved'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 hover:text-primary'
            }`}
          >
            <Package className="w-5 h-5 inline mr-2" />
            Saved Products
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-6 py-3 font-semibold transition-colors ${
              activeTab === 'alerts'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 hover:text-primary'
            }`}
          >
            <Bell className="w-5 h-5 inline mr-2" />
            Price Alerts
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-6 py-3 font-semibold transition-colors ${
              activeTab === 'history'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 hover:text-primary'
            }`}
          >
            <Search className="w-5 h-5 inline mr-2" />
            Search History
          </button>
        </div>

        {/* Saved Products Tab */}
        {activeTab === 'saved' && (
          <div>
            {savedProducts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-md">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No saved products yet. Save a product from the Compare page.</p>
                <Link
                  to="/"
                  className="mt-4 inline-block px-6 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Start Searching
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedProducts.map((item) => (
                  <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4">
                      <h3 className="text-lg font-semibold mb-2 text-gray-900">
                        {item.product.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">{item.product.category}</p>
                      <div className="text-2xl font-bold text-primary mb-4">
                        ₹{Math.round(item.current_price).toLocaleString('en-IN')}
                      </div>
                      <div className="flex space-x-2">
                        <Link
                          to={`/compare/${item.product.id}`}
                          className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 transition-colors text-center"
                        >
                          Compare Again
                        </Link>
                        <button
                          onClick={() => handleRemoveSaved(item.id)}
                          className="px-4 py-2 border border-danger text-danger rounded-lg hover:bg-red-50 transition-colors"
                          aria-label="Remove product"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div>
            <div className="flex items-center justify-end mb-3">
              <button onClick={handleCheckAlerts} className="px-4 py-2 bg-primary text-white rounded-lg">Check Alerts Now</button>
            </div>
            {alerts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-md">
                <Bell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No active alerts</p>
                <p className="text-sm text-gray-500 mt-2">
                  Set price alerts to get notified when prices drop
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div key={alert.id} className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex space-x-4">
                        <img
                          src={alert.product.image_url}
                          alt={alert.product.name}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {alert.product.name}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">
                            Target Price: <span className="font-semibold text-primary">
                              ₹{Math.round(alert.target_price).toLocaleString('en-IN')}
                            </span>
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
                            Created: {new Date(alert.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          alert.is_active
                            ? 'bg-success text-white'
                            : 'bg-gray-300 text-gray-700'
                        }`}>
                          {alert.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <button
                          onClick={() => handleDeleteAlert(alert.id)}
                          className="p-2 text-danger hover:bg-red-50 rounded-lg transition-colors"
                          aria-label="Delete alert"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search History Tab */}
        {activeTab === 'history' && (
          <div>
            {searchHistory.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-md">
                <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No search history</p>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-md">
                <div className="divide-y divide-gray-200">
                  {searchHistory.map((item) => (
                    <div key={item.id} className="p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Search className="w-5 h-5 text-gray-400" />
                          <div>
                            <p className="font-semibold text-gray-900">{item.search_query}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(item.searched_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/?q=${encodeURIComponent(item.search_query)}`}
                          className="px-4 py-2 text-primary hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          Search Again
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
      
      <Footer />
    </div>
  )
}

