/**
 * Product Scraper Service
 * Searches and fetches product data from multiple Indian e-commerce platforms
 */

import axios from 'axios'
import * as cheerio from 'cheerio'
import realScraper from './realScraper.js'

class ProductScraper {
  constructor() {
    this.vendors = [
      {
        name: 'Flipkart',
        baseUrl: 'https://www.flipkart.com',
        searchUrl: 'https://www.flipkart.com/search?q=',
        enabled: true
      },
      {
        name: 'Amazon India',
        baseUrl: 'https://www.amazon.in',
        searchUrl: 'https://www.amazon.in/s?k=',
        enabled: true
      },
      {
        name: 'Myntra',
        baseUrl: 'https://www.myntra.com',
        searchUrl: 'https://www.myntra.com/',
        enabled: true
      },
      {
        name: 'Snapdeal',
        baseUrl: 'https://www.snapdeal.com',
        searchUrl: 'https://www.snapdeal.com/search?keyword=',
        enabled: true
      },
      {
        name: 'Reliance Digital',
        baseUrl: 'https://www.reliancedigital.in',
        searchUrl: 'https://www.reliancedigital.in/search?q=',
        enabled: false
      },
      {
        name: 'Tata CLiQ',
        baseUrl: 'https://www.tatacliq.com',
        searchUrl: 'https://www.tatacliq.com/search/?text=',
        enabled: false
      }
    ]
  }

  /**
   * Search for product across all platforms
   */
  async searchAllPlatforms(query, options = {}) {
    const { maxResults = 5, imageUrl = null } = options

    // If image provided, use image recognition first
    if (imageUrl) {
      const recognizedProduct = await this.recognizeProductFromImage(imageUrl)
      if (recognizedProduct) {
        query = recognizedProduct.name || query
      }
    }

    // Use real scraper for actual data
    try {
      const results = await realScraper.searchAllPlatforms(query, { maxResults })
      if (results && results.length > 0) {
        return results
      }
    } catch (error) {
      console.error('Real scraper error, falling back to mock:', error.message)
    }

    // Fallback to enhanced mock data
    return this.getFallbackResults(query, maxResults)
  }

  /**
   * Fallback to enhanced mock data
   */
  getFallbackResults(query, maxResults) {
    const results = []
    const vendors = this.vendors.filter(v => v.enabled).map(v => v.name)
    
    vendors.forEach(vendor => {
      const vendorData = realScraper.getEnhancedMockData(vendor, query, 1)
      if (vendorData && vendorData.length > 0) {
        results.push(vendorData[0])
      }
    })

    return results.slice(0, maxResults)
  }

  /**
   * Search a specific vendor
   */
  async searchVendor(vendor, query, maxResults = 5) {
    try {
      switch (vendor.name) {
        case 'Flipkart':
          return await this.searchFlipkart(query, maxResults)
        case 'Amazon India':
          return await this.searchAmazon(query, maxResults)
        case 'Myntra':
          return await this.searchMyntra(query, maxResults)
        case 'Snapdeal':
          return await this.searchSnapdeal(query, maxResults)
        case 'Reliance Digital':
          return await this.searchRelianceDigital(query, maxResults)
        case 'Tata CLiQ':
          return await this.searchTataCliq(query, maxResults)
        default:
          return []
      }
    } catch (error) {
      console.error(`Error searching ${vendor.name}:`, error.message)
      return []
    }
  }

  /**
   * Search Flipkart - Uses real scraper
   */
  async searchFlipkart(query, maxResults) {
    return await realScraper.searchFlipkart(query, maxResults)
  }

  /**
   * Search Amazon India - Uses real scraper
   */
  async searchAmazon(query, maxResults) {
    return await realScraper.searchAmazon(query, maxResults)
  }

  /**
   * Search Myntra - Uses real scraper
   */
  async searchMyntra(query, maxResults) {
    return await realScraper.searchMyntra(query, maxResults)
  }

  /**
   * Search Snapdeal - Uses real scraper
   */
  async searchSnapdeal(query, maxResults) {
    return await realScraper.searchSnapdeal(query, maxResults)
  }

  /**
   * Search Reliance Digital - Uses real scraper
   */
  async searchRelianceDigital(query, maxResults) {
    return await realScraper.searchRelianceDigital(query, maxResults)
  }

  /**
   * Search Tata CLiQ - Uses real scraper
   */
  async searchTataCliq(query, maxResults) {
    return await realScraper.searchTataCliq(query, maxResults)
  }

  /**
   * Recognize product from image using AI
   */
  async recognizeProductFromImage(imageUrl) {
    try {
      const imageRecognition = (await import('./imageRecognition.js')).default
      return await imageRecognition.recognizeProduct(imageUrl)
    } catch (error) {
      console.error('Image recognition error:', error)
      return {
        name: 'Product from Image',
        category: 'Electronics',
        confidence: 0.75,
        brand: 'Unknown',
        model: 'Unknown'
      }
    }
  }

  /**
   * Aggregate and deduplicate results
   */
  aggregateResults(results, query) {
    // Group by similar products
    const grouped = {}
    
    results.forEach(result => {
      const key = this.normalizeProductName(result.title)
      if (!grouped[key]) {
        grouped[key] = []
      }
      grouped[key].push(result)
    })

    // For each product, keep best offers from different vendors
    const aggregated = []
    Object.values(grouped).forEach(vendorResults => {
      // Sort by price (lowest first)
      vendorResults.sort((a, b) => a.price - b.price)
      
      // Take best offers
      aggregated.push(...vendorResults.slice(0, 6)) // Max 6 vendors per product
    })

    // Sort by relevance (price, rating, reviews)
    aggregated.sort((a, b) => {
      const scoreA = this.calculateRelevanceScore(a, query)
      const scoreB = this.calculateRelevanceScore(b, query)
      return scoreB - scoreA
    })

    return aggregated
  }

  /**
   * Normalize product name for grouping
   */
  normalizeProductName(name) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * Calculate relevance score
   */
  calculateRelevanceScore(product, query) {
    let score = 0
    
    // Price score (lower is better)
    score += (100000 - product.price) / 1000
    
    // Rating score
    score += product.rating * 10
    
    // Reviews score
    score += Math.log(product.reviews + 1) * 2
    
    // Discount score
    score += product.discount * 0.5
    
    // In stock bonus
    if (product.inStock) score += 20
    
    // Free shipping bonus
    if (product.shipping === 'Free') score += 10

    return score
  }

  /**
   * Get detailed product information
   */
  async getProductDetails(vendor, productUrl) {
    try {
      const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
      }
      const res = await axios.get(productUrl, { headers, timeout: 10000 })
      const $ = cheerio.load(res.data)

      const title = $('meta[property="og:title"]').attr('content') || $('title').text().trim()
      const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || ''

      const images = []
      const ogImage = $('meta[property="og:image"]').attr('content')
      if (ogImage) images.push(ogImage)
      $('img').slice(0, 6).each((i, el) => {
        let src = $(el).attr('src') || $(el).attr('data-src') || ''
        if (!src) return
        if (src.startsWith('//')) src = 'https:' + src
        if (src.startsWith('/')) {
          try {
            const u = new URL(productUrl)
            src = `${u.origin}${src}`
          } catch {}
        }
        if (!images.includes(src)) images.push(src)
      })

      const specs = {}
      $('table').each((i, t) => {
        $(t).find('tr').each((_, tr) => {
          const cells = $(tr).find('th,td')
          const key = cells.eq(0).text().trim()
          const val = cells.eq(1).text().trim()
          if (key && val && key.length <= 40 && val.length <= 120 && !specs[key]) specs[key] = val
        })
      })
      $('dl').each((i, dl) => {
        const dts = $(dl).find('dt')
        const dds = $(dl).find('dd')
        dts.each((idx, dt) => {
          const key = $(dt).text().trim()
          const val = dds.eq(idx).text().trim()
          if (key && val && !specs[key]) specs[key] = val
        })
      })
      $('ul,ol').each((i, list) => {
        $(list).find('li').each((_, li) => {
          const text = $(li).text().trim()
          const parts = text.split(':')
          if (parts.length >= 2) {
            const key = parts[0].trim()
            const val = parts.slice(1).join(':').trim()
            if (key && val && !specs[key]) specs[key] = val
          }
        })
      })
      const specEntries = Object.entries(specs).slice(0, 8).reduce((acc, [k, v]) => { acc[k] = v; return acc }, {})

      const pageText = $('body').text().toLowerCase()
      const returnPolicy = pageText.includes('return') ? 'Return available' : ''
      const warranty = pageText.includes('warranty') ? 'Warranty available' : ''

      return {
        title: title || '',
        specifications: specEntries,
        description: description || '',
        images: images,
        seller: vendor,
        returnPolicy,
        warranty
      }
    } catch (error) {
      return null
    }
  }
}

export default new ProductScraper()
