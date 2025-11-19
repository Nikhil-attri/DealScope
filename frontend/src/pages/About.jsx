import Header from '../components/Header'
import Footer from '../components/Footer'
import { Target, Users, Zap, Shield } from 'lucide-react'

export default function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary to-blue-600 text-white py-20">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-5xl font-bold mb-6">About DealScope</h1>
            <p className="text-xl text-blue-100 max-w-2xl mx-auto">
              Your smart companion for finding the best deals across multiple platforms
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="container mx-auto px-4 py-16">
          <div className="max-w-3xl mx-auto text-center">
            <Target className="w-16 h-16 text-primary mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-6 text-gray-900">Our Mission</h2>
            <p className="text-lg text-gray-600 leading-relaxed">
              DealScope was created to empower consumers with intelligent price comparison 
              tools and AI-powered insights. We believe everyone deserves to find the best 
              deals without spending hours searching across multiple websites.
            </p>
          </div>
        </section>

        {/* Features Section */}
        <section className="bg-gray-50 py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
              What Makes Us Different
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-lg shadow-md text-center">
                <Zap className="w-12 h-12 text-warning mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">AI-Powered</h3>
                <p className="text-gray-600">
                  Advanced machine learning algorithms predict prices and recommend the best time to buy
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md text-center">
                <Shield className="w-12 h-12 text-success mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Trusted Sources</h3>
                <p className="text-gray-600">
                  We aggregate prices from verified vendors and trusted platforms
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md text-center">
                <Users className="w-12 h-12 text-primary mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">User-Focused</h3>
                <p className="text-gray-600">
                  Built with user experience in mind - simple, fast, and intuitive
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-md text-center">
                <Target className="w-12 h-12 text-danger mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Comprehensive</h3>
                <p className="text-gray-600">
                  Compare prices, shipping, ratings, and delivery times all in one place
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="container mx-auto px-4 py-16">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">
            How It Works
          </h2>
          <div className="max-w-4xl mx-auto">
            <div className="space-y-8">
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl">
                  1
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">Search Products</h3>
                  <p className="text-gray-600">
                    Enter a product name or upload an image. Our AI will identify the product 
                    and search across multiple platforms.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl">
                  2
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">Compare Prices</h3>
                  <p className="text-gray-600">
                    View prices from all vendors side-by-side, including shipping costs, 
                    delivery times, and ratings.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl">
                  3
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">Get Insights</h3>
                  <p className="text-gray-600">
                    Receive AI-powered recommendations on the best time to buy, price trends, 
                    and EMI options.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl">
                  4
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-gray-900">Save & Alert</h3>
                  <p className="text-gray-600">
                    Save products to your dashboard and set price alerts to get notified 
                    when prices drop to your target.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="bg-gray-900 text-white py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-6">Get in Touch</h2>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
              Have questions or suggestions? We'd love to hear from you!
            </p>
            <div className="flex flex-col md:flex-row gap-4 justify-center">
              <a
                href="mailto:contact@dealscope.com"
                className="px-6 py-3 bg-primary rounded-lg hover:bg-blue-700 transition-colors"
              >
                Email Us
              </a>
              <a
                href="#"
                className="px-6 py-3 border border-white rounded-lg hover:bg-white hover:text-gray-900 transition-colors"
              >
                Support Center
              </a>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  )
}

