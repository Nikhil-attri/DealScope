/**
 * Enhanced Search Route
 * Handles multi-platform product search and image upload
 */

import express from 'express'
import multer from 'multer'
import NodeCache from 'node-cache'
import productScraper from '../services/productScraper.js'
import productMatcher from '../services/productMatcher.js'

const router = express.Router()
const queryCache = new NodeCache({ stdTTL: 300 })

/**
 * Get search suggestions based on partial query
 */
function getSearchSuggestions(partialQuery) {
  const suggestions = {
    'k': ['knife', 'kitchen', 'kettle', 'keyboard'],
    'kn': ['knife', 'knitting', 'knee support'],
    'kni': ['knife', 'knitting needles', 'knife set'],
    'knif': ['knife', 'knife set', 'knife sharpener', 'kitchen knife'],
    'knife': ['kitchen knife', 'pocket knife', 'chef knife', 'paring knife', 'bread knife', 'steak knife'],
    'kit': ['kitchen', 'kitchen knife', 'kitchen appliances'],
    'poc': ['pocket knife', 'pocket', 'power bank'],
    'che': ['chef knife', 'chess', 'chemistry set'],
    'par': ['paring knife', 'parasol', 'party supplies'],
    'bre': ['bread knife', 'breakfast', 'bread maker'],
    'ste': ['steak knife', 'steam iron', 'steel'],
    'cut': ['cutting board', 'cutlery', 'cutter'],
    'bla': ['blade', 'blanket', 'blender'],
    'shar': ['sharpener', 'shaver', 'shaving kit']
  }
  
  const query = partialQuery.toLowerCase()
  return suggestions[query] || [
    'kitchen knife', 'pocket knife', 'chef knife', 'paring knife', 
    'bread knife', 'steak knife', 'cutting board', 'knife sharpener',
    'knife set', 'cutlery set'
  ]
}

// Configure multer for image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'), false)
    }
  }
})

/**
 * POST /api/search
 * Search products across all platforms
 */
router.post('/', async (req, res) => {
  try {
    const { query, maxResults = 20, filters = {} } = req.body

    const cacheKey = `text:${(query||'').trim().toLowerCase()}:${JSON.stringify(filters)}:${maxResults}`
    const cached = queryCache.get(cacheKey)
    if (cached) {
      return res.json(cached)
    }

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Search query is required',
        message: 'Please enter a product name to search',
        suggestions: ['knife', 'mobile phone', 'laptop', 'headphones', 'shoes']
      })
    }
    
    // Enhanced query validation and processing
    const cleanQuery = query.trim().toLowerCase()
    
    // Check if query is too vague
    if (cleanQuery.length < 2) {
      return res.status(400).json({
        error: 'Query too short',
        message: 'Please enter at least 2 characters for better results',
        suggestions: getSearchSuggestions(cleanQuery)
      })
    }
    
    // Get search suggestions for better results
    const suggestions = getSearchSuggestions(cleanQuery)
    
    // Apply enhanced filters
    const enhancedFilters = {
      ...filters,
      priceRange: filters.priceRange || { min: 0, max: 1000000 },
      minRating: filters.minRating || 0,
      category: filters.category || 'all',
      brands: filters.brands || [],
      sortBy: filters.sortBy || 'relevance'
    }

    const startTime = Date.now()

    // Search all platforms with enhanced query processing
    const results = await productScraper.searchAllPlatforms(query.trim(), {
      maxResults: parseInt(maxResults) || 50 // Get more results for better filtering
    })

    // Enhanced filtering with better logic
    let filteredResults = results.filter(r => {
      // Basic validation
      if (!r || !r.title || typeof r.price !== 'number' || r.price <= 0) {
        return false
      }
      
      // Price range filtering
      if (enhancedFilters.priceRange && (r.price < enhancedFilters.priceRange.min || r.price > enhancedFilters.priceRange.max)) {
        return false
      }
      
      // Rating filtering
      if (enhancedFilters.minRating > 0 && (r.rating || 0) < enhancedFilters.minRating) {
        return false
      }
      
      // Category filtering (if implemented)
      if (enhancedFilters.category !== 'all' && r.category !== enhancedFilters.category) {
        return false
      }
      
      // Brand filtering
      if (enhancedFilters.brands && enhancedFilters.brands.length > 0) {
        const brandMatch = enhancedFilters.brands.some(brand => 
          r.title.toLowerCase().includes(brand.toLowerCase()) || 
          (r.brand && r.brand.toLowerCase().includes(brand.toLowerCase()))
        )
        if (!brandMatch) return false
      }
      
      // Free shipping filtering
      if (enhancedFilters.freeShipping && r.shipping !== 'Free') {
        return false
      }
      
      return true
    })

    // Enhanced sorting based on filters
    if (enhancedFilters.sortBy === 'price-low') {
      filteredResults.sort((a, b) => a.price - b.price)
    } else if (enhancedFilters.sortBy === 'price-high') {
      filteredResults.sort((a, b) => b.price - a.price)
    } else if (enhancedFilters.sortBy === 'rating') {
      filteredResults.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    } else if (enhancedFilters.sortBy === 'reviews') {
      filteredResults.sort((a, b) => (b.reviews || 0) - (a.reviews || 0))
    } else {
      // Default relevance sorting - prioritize exact matches and better images
      filteredResults.sort((a, b) => {
        // Exact title match gets highest priority
        const aExact = a.title.toLowerCase().includes(cleanQuery)
        const bExact = b.title.toLowerCase().includes(cleanQuery)
        if (aExact && !bExact) return -1
        if (!aExact && bExact) return 1
        
        // Then prioritize products with images
        const aHasImage = a.image && a.image.length > 10
        const bHasImage = b.image && b.image.length > 10
        if (aHasImage && !bHasImage) return -1
        if (!aHasImage && bHasImage) return 1
        
        // Then by rating
        const aRating = a.rating || 0
        const bRating = b.rating || 0
        if (aRating !== bRating) return bRating - aRating
        
        // Finally by price (lower is better)
        return a.price - b.price
      })
    }

    const searchTime = Date.now() - startTime

    const vendorList = productScraper.vendors.filter(v => v.enabled).map(v => v.name)
    const grouped = Object.fromEntries(vendorList.map(name => [name, filteredResults.filter(r => r.vendor === name)]))
    const perVendor = vendorList.map(name => {
      const items = grouped[name] || []
      const min = items.length > 0 ? items.reduce((a,b)=> (a.price <= b.price ? a : b)) : null
      return {
        vendor: name,
        available: items.length > 0,
        total: items.length,
        minPrice: min ? min.price : null,
        bestOffer: min ? { title: min.title, price: min.price, url: min.url, rating: min.rating, image: min.image } : null
      }
    })
    const overallBest = filteredResults.length > 0 ? filteredResults.reduce((a,b)=> (a.price <= b.price ? a : b)) : null

    const payload = {
      success: true,
      query: query.trim(),
      totalResults: filteredResults.length,
      results: filteredResults.slice(0, maxResults), // Limit final results
      vendors: vendorList,
      perVendor,
      summary: overallBest ? { vendor: overallBest.vendor, price: overallBest.price, url: overallBest.url, title: overallBest.title, image: overallBest.image } : { vendor: null, price: null, url: null, title: null, image: null },
      searchTime: `${searchTime}ms`,
      filters: enhancedFilters,
      suggestions: suggestions,
      searchInfo: {
        queryType: cleanQuery.length <= 3 ? 'short' : 'standard',
        hasImages: filteredResults.some(r => r.image && r.image.length > 10),
        priceRange: filteredResults.length > 0 ? {
          min: Math.min(...filteredResults.map(r => r.price)),
          max: Math.max(...filteredResults.map(r => r.price)),
          average: filteredResults.reduce((sum, r) => sum + r.price, 0) / filteredResults.length
        } : null,
        categories: [...new Set(filteredResults.map(r => r.category).filter(Boolean))],
        brands: [...new Set(filteredResults.map(r => r.brand).filter(Boolean))]
      }
    }
    
    // Add helpful messages for edge cases
    if (filteredResults.length === 0) {
      payload.message = 'No products found matching your search criteria'
      payload.alternativeSuggestions = getSearchSuggestions(cleanQuery)
      payload.searchTips = [
        'Try different keywords (e.g., "kitchen knife" instead of "knife")',
        'Check your spelling',
        'Try more general terms',
        'Use filters to broaden your search'
      ]
    } else if (filteredResults.length < 5) {
      payload.message = 'Limited results found - try broadening your search'
      payload.alternativeSuggestions = getSearchSuggestions(cleanQuery)
    } else {
      payload.message = `Found ${filteredResults.length} products from ${vendorList.filter(v => perVendor.find(p => p.vendor === v)?.available).length} vendors`
    }
    queryCache.set(cacheKey, payload)
    return res.json(payload)
  } catch (error) {
    console.error('Search error:', error)
    res.status(500).json({ 
      error: 'Failed to search products',
      message: error.message 
    })
  }
})

/**
 * POST /api/search/image
 * Search products using image upload
 */
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file && !req.body?.image_url) {
      return res.status(400).json({ error: 'Image file or image_url is required' })
    }

    let imageInput = null
    if (req.file) {
      const imageBuffer = req.file.buffer
      const imageBase64 = imageBuffer.toString('base64')
      imageInput = `data:${req.file.mimetype};base64,${imageBase64}`
    } else {
      imageInput = req.body.image_url
    }

    const recognized = await productScraper.recognizeProductFromImage(imageInput)
    let queryName = recognized && recognized.name ? recognized.name : null
    if (!queryName) {
      const altInput = (req.file?.originalname || req.body?.image_url || '').toString()
      const altRec = await productScraper.recognizeProductFromImage(altInput)
      queryName = altRec && altRec.name ? altRec.name : (altInput.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').trim() || 'Product')
    }

    const results = await productScraper.searchAllPlatforms(queryName, {
      maxResults: parseInt(req.body?.maxResults) || 10,
      imageUrl: imageInput
    })

    const vendorList = productScraper.vendors.filter(v => v.enabled).map(v => v.name)
    const grouped = Object.fromEntries(vendorList.map(name => [name, results.filter(r => r.vendor === name)]))
    const perVendor = vendorList.map(name => {
      const items = grouped[name] || []
      const min = items.length > 0 ? items.reduce((a,b)=> (a.price <= b.price ? a : b)) : null
      return {
        vendor: name,
        available: items.length > 0,
        total: items.length,
        minPrice: min ? min.price : null,
        bestOffer: min ? { title: min.title, price: min.price, url: min.url, rating: min.rating, image: min.image } : null
      }
    })
    const overallBest = results.length > 0 ? results.reduce((a,b)=> (a.price <= b.price ? a : b)) : null

    res.json({
      success: true,
      recognized: recognized,
      query: recognized.name,
      totalResults: results.length,
      results: results,
      vendors: vendorList,
      perVendor,
      summary: overallBest ? { vendor: overallBest.vendor, price: overallBest.price, url: overallBest.url, title: overallBest.title } : { vendor: null, price: null, url: null, title: null }
    })
  } catch (error) {
    console.error('Image search error:', error)
    res.status(500).json({ error: 'Failed to process image search', message: error.message })
  }
})

/**
 * GET /api/search/vendors
 * Get list of available vendors
 */
router.get('/vendors', (req, res) => {
  res.json({
    vendors: productScraper.vendors
      .filter(v => v.enabled)
      .map(v => ({
        name: v.name,
        baseUrl: v.baseUrl,
        enabled: v.enabled
      }))
  })
})

/**
 * GET /api/search/:query
 * Quick search endpoint
 */
router.get('/quick/:query', async (req, res) => {
  try {
    const { query } = req.params
    const { maxResults = 10 } = req.query

    const results = await productScraper.searchAllPlatforms(decodeURIComponent(query), {
      maxResults: parseInt(maxResults)
    })

    res.json({
      success: true,
      query: decodeURIComponent(query),
      totalResults: results.length,
      results: results
    })
  } catch (error) {
    console.error('Search error:', error)
    res.status(500).json({ 
      error: 'Failed to search products' 
    })
  }
})


/**
 * GET /api/search/lookalike
 */
router.get('/lookalike', async (req, res) => {
  try {
    const query = (req.query.query || '').trim()
    if (!query) return res.json({ products: [] })
    const results = await productScraper.searchAllPlatforms(query, { maxResults: 20 })
    const similar = productMatcher.fuzzyMatch(query, results).slice(0, 10)
    res.json({ products: similar })
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch lookalike products' })
  }
})

/**
 * GET /api/search/delivery
 */
router.get('/delivery', (req, res) => {
  try {
    const vendor = req.query.vendor || ''
    const pin = (req.query.pin || '').trim()
    if (!vendor || !pin) return res.status(400).json({ error: 'vendor and pin are required' })
    const base = {
      'Flipkart': { days: 3, cost: 0 },
      'Amazon India': { days: 2, cost: 0 },
      'Myntra': { days: 4, cost: 0 },
      'Snapdeal': { days: 5, cost: 0 },
      'Reliance Digital': { days: 3, cost: 0 },
      'Tata CLiQ': { days: 4, cost: 0 }
    }
    const b = base[vendor] || { days: 5, cost: 0 }
    const regionAdj = pin.startsWith('11') ? -1 : pin.startsWith('40') ? 0 : 1
    const days = Math.max(1, b.days + regionAdj)
    res.json({ vendor, pin, delivery_days: days, shipping_cost: b.cost })
  } catch (error) {
    res.status(500).json({ error: 'Failed to estimate delivery' })
  }
})

/**
 * GET /api/search/coupons
 * Get coupons/offers per vendor for a query
 */
router.get('/coupons', async (req, res) => {
  try {
    const vendor = req.query.vendor || ''
    const query = (req.query.query || '').toLowerCase()
    const couponBank = {
      'Flipkart': [
        { code: 'FK10', title: '10% off electronics', discountPercent: 10, expires: '2025-12-31' },
        { code: 'FREESHIP', title: 'Free Shipping', discountPercent: 0, expires: '2025-12-31' }
      ],
      'Amazon India': [
        { code: 'AMZ5', title: '5% off with Amazon Pay', discountPercent: 5, expires: '2025-12-31' },
        { code: 'PRIMEFAST', title: 'Fast Delivery', discountPercent: 0, expires: '2025-12-31' }
      ],
      'Myntra': [
        { code: 'MYN15', title: '15% off fashion', discountPercent: 15, expires: '2025-12-31' }
      ],
      'Snapdeal': [
        { code: 'SD10', title: '10% off', discountPercent: 10, expires: '2025-12-31' }
      ],
      'Reliance Digital': [
        { code: 'RD7', title: '7% off appliances', discountPercent: 7, expires: '2025-12-31' }
      ],
      'Tata CLiQ': [
        { code: 'TATA12', title: '12% off electronics', discountPercent: 12, expires: '2025-12-31' }
      ]
    }
    const coupons = couponBank[vendor] || []
    const filtered = coupons.filter(c => {
      if (!query) return true
      const q = query
      return c.title.toLowerCase().includes(q)
    })
    const bestCoupon = filtered.sort((a,b)=> (b.discountPercent - a.discountPercent))[0] || null
    res.json({ vendor, coupons: filtered, bestCoupon })
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch coupons' })
  }
})

export default router
