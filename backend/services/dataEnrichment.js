/**
 * Data Enrichment Service
 * Enriches product data using free APIs and data sources
 */

import axios from 'axios'

class DataEnrichment {
  constructor() {
    // Free image API
    this.imageApi = 'https://api.unsplash.com/search/photos'
    this.unsplashKey = process.env.UNSPLASH_ACCESS_KEY || null
    
    // Alternative: Use placeholder services with better images
    this.placeholderServices = [
      'https://picsum.photos/400/400',
      'https://via.placeholder.com/400x400',
      'https://source.unsplash.com/400x400'
    ]
  }

  /**
   * Get product image from multiple sources
   */
  async getProductImage(productName, category) {
    try {
      // Try Unsplash first (if API key available)
      if (this.unsplashKey) {
        try {
          const response = await axios.get(this.imageApi, {
            params: {
              query: `${productName} ${category}`,
              per_page: 1,
              client_id: this.unsplashKey
            },
            timeout: 5000
          })
          
          if (response.data?.results?.[0]?.urls?.regular) {
            return response.data.results[0].urls.regular
          }
        } catch (err) {
          console.log('Unsplash API error, using fallback')
        }
      }

      // Fallback: Use category-based placeholder
      return this.getCategoryImage(category, productName)
    } catch (error) {
      return this.getCategoryImage(category, productName)
    }
  }

  /**
   * Get category-specific image
   */
  getCategoryImage(category, productName) {
    const categoryImages = {
      'Electronics': `https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=400&fit=crop`,
      'Fashion': `https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop`,
      'Home': `https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=400&fit=crop`,
      'Books': `https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=400&fit=crop`,
      'Sports': `https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop`,
      'Beauty': `https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop`
    }

    // Use Unsplash source with category
    const categoryLower = category?.toLowerCase() || 'product'
    return `https://source.unsplash.com/400x400/?${encodeURIComponent(categoryLower)},${encodeURIComponent(productName.substring(0, 20))}`
  }

  /**
   * Enrich product data with additional information
   */
  async enrichProductData(product) {
    try {
      // Get better image
      const image = await this.getProductImage(product.name || product.title, product.category)
      
      // Add market insights
      const insights = this.getMarketInsights(product)
      
      // Add competitor analysis
      const competitors = this.getCompetitorInfo(product)

      return {
        ...product,
        image_url: image,
        image: image,
        marketInsights: insights,
        competitors: competitors,
        enriched: true
      }
    } catch (error) {
      return {
        ...product,
        image_url: this.getCategoryImage(product.category, product.name || product.title),
        enriched: false
      }
    }
  }

  /**
   * Get market insights based on product data
   */
  getMarketInsights(product) {
    const insights = {
      demandLevel: 'medium',
      priceVolatility: 'low',
      seasonalTrend: 'neutral',
      marketPosition: 'average'
    }

    // Analyze based on category and price
    if (product.category === 'Electronics') {
      insights.demandLevel = 'high'
      insights.priceVolatility = 'medium'
      insights.seasonalTrend = 'festival-sales' // Diwali, Big Billion Days
    } else if (product.category === 'Fashion') {
      insights.demandLevel = 'high'
      insights.priceVolatility = 'high'
      insights.seasonalTrend = 'seasonal'
    }

    // Price-based insights
    const price = parseFloat(product.price || 0)
    if (price > 50000) {
      insights.marketPosition = 'premium'
      insights.demandLevel = 'medium'
    } else if (price < 10000) {
      insights.marketPosition = 'budget'
      insights.demandLevel = 'high'
    }

    return insights
  }

  /**
   * Get competitor information
   */
  getCompetitorInfo(product) {
    // Simulate competitor analysis
    return {
      similarProducts: Math.floor(Math.random() * 50) + 10,
      averageRating: 4.0 + Math.random() * 1.0,
      priceRange: {
        min: parseFloat(product.price) * 0.8,
        max: parseFloat(product.price) * 1.2
      }
    }
  }

  /**
   * Get real-time market data (simulated with realistic patterns)
   */
  getMarketData(productName, category) {
    const now = new Date()
    const month = now.getMonth()
    
    // Festival seasons in India (better deals)
    const festivalMonths = [9, 10, 11] // Oct, Nov, Dec (Diwali, festivals)
    const isFestivalSeason = festivalMonths.includes(month)
    
    // Price patterns based on time
    let priceMultiplier = 1.0
    if (isFestivalSeason) {
      priceMultiplier = 0.85 // 15% discount during festivals
    } else if (month === 0 || month === 1) {
      priceMultiplier = 0.90 // New year sales
    }

    return {
      currentSeason: isFestivalSeason ? 'Festival Season' : 'Regular Season',
      priceMultiplier,
      bestBuyMonth: isFestivalSeason ? 'Now' : 'October-November',
      marketTrend: isFestivalSeason ? 'downward' : 'stable'
    }
  }
}

export default new DataEnrichment()

