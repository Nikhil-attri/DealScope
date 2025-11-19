/**
 * Product Matching Service
 * Matches and normalizes products from different vendors
 */

import Fuse from 'fuse.js'

class ProductMatcher {
  constructor() {
    this.fuseOptions = {
      keys: ['title', 'name'],
      threshold: 0.3, // Lower = more strict matching (0.3 = 30% tolerance)
      includeScore: true,
      minMatchCharLength: 2,
      shouldSort: true,
      tokenize: true,
      matchAllTokens: false,
      findAllMatches: true
    }
    
    // Enhanced synonym mapping for better search results across all categories
    this.synonyms = {
      // Knife & Cutlery
      'knife': ['knive', 'knif', 'kniv', 'blade', 'cutter', 'cutting tool', 'kitchen knife', 'pocket knife'],
      'blade': ['edge', 'cutting edge', 'sharp'],
      'cutlery': ['utensils', 'silverware', 'kitchen tools', 'cutting tools'],
      'kitchen': ['cooking', 'culinary', 'food prep'],
      'pocket': ['folding', 'compact', 'portable'],
      'chef': ['cooking', 'professional', 'kitchen'],
      'paring': ['peeling', 'small knife', 'fruit knife'],
      'bread': ['serrated', 'loaf', 'baking'],
      'steak': ['meat', 'dinner', 'table knife'],
      
      // Electronics & Mobile
      'phone': ['mobile', 'smartphone', 'cell phone', 'handset', 'device'],
      'iphone': ['apple phone', 'ios device'],
      'samsung': ['galaxy', 'android phone'],
      'laptop': ['notebook', 'computer', 'pc', 'macbook', 'ultrabook'],
      'computer': ['desktop', 'pc', 'workstation'],
      'headphone': ['headset', 'earphone', 'earbuds', 'airpods'],
      'earphone': ['earbuds', 'in-ear', 'headphone'],
      'charger': ['adapter', 'power supply', 'cable'],
      'battery': ['power bank', 'portable charger'],
      
      // Fashion & Clothing
      'shirt': ['top', 'blouse', 'tee', 't-shirt'],
      'dress': ['gown', 'outfit', 'apparel'],
      'shoe': ['footwear', 'sneaker', 'boot', 'sandals'],
      'sneaker': ['shoe', 'trainer', 'athletic shoe'],
      'jeans': ['pants', 'trousers', 'denim'],
      'jacket': ['coat', 'outerwear', 'blazer'],
      'watch': ['timepiece', 'wristwatch', 'smartwatch'],
      'bag': ['purse', 'handbag', 'backpack', 'tote'],
      
      // Home & Kitchen
      'appliance': ['device', 'equipment', 'gadget'],
      'refrigerator': ['fridge', 'freezer'],
      'microwave': ['oven', 'microwave oven'],
      'blender': ['mixer', 'juicer', 'food processor'],
      'cooker': ['stove', 'range', 'oven'],
      'vacuum': ['cleaner', 'vacuum cleaner'],
      'fan': ['cooler', 'ventilator'],
      'ac': ['air conditioner', 'cooling', 'air conditioning'],
      
      // Books & Media
      'book': ['novel', 'textbook', 'publication', 'reading material'],
      'novel': ['fiction', 'book', 'story'],
      'magazine': ['periodical', 'publication'],
      'textbook': ['study material', 'educational book'],
      
      // Sports & Fitness
      'shoe': ['sneaker', 'trainer', 'athletic footwear'],
      'gym': ['fitness', 'workout', 'exercise'],
      'yoga': ['meditation', 'fitness', 'exercise'],
      'dumbbell': ['weight', 'gym equipment'],
      'treadmill': ['running machine', 'cardio equipment'],
      'cycle': ['bike', 'bicycle'],
      
      // Beauty & Personal Care
      'cream': ['lotion', 'moisturizer', 'skincare'],
      'shampoo': ['hair care', 'hair wash'],
      'conditioner': ['hair care', 'hair treatment'],
      'perfume': ['fragrance', 'scent', 'cologne'],
      'makeup': ['cosmetics', 'beauty products'],
      'lipstick': ['lip color', 'lip product'],
      'foundation': ['base makeup', 'face makeup']
    }
  }

  /**
   * Match similar products across vendors
   */
  matchProducts(products) {
    if (products.length === 0) return []

    // Group by normalized name
    const groups = new Map()
    
    products.forEach(product => {
      const normalized = this.normalizeProductName(product.title || product.name)
      const key = this.getProductKey(normalized)
      
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key).push(product)
    })

    // For each group, keep best offers
    const matched = []
    groups.forEach((groupProducts, key) => {
      if (groupProducts.length === 1) {
        matched.push(groupProducts[0])
      } else {
        // Multiple vendors selling same/similar product
        // Sort by price and keep all unique vendors
        groupProducts.sort((a, b) => a.price - b.price)
        
        // Keep one per vendor (best price)
        const vendorMap = new Map()
        groupProducts.forEach(p => {
          const vendor = p.vendor
          if (!vendorMap.has(vendor) || vendorMap.get(vendor).price > p.price) {
            vendorMap.set(vendor, p)
          }
        })
        
        matched.push(...Array.from(vendorMap.values()))
      }
    })

    return matched
  }

  /**
   * Normalize product name for matching
   */
  normalizeProductName(name) {
    if (!name) return ''
    
    return name
      .toLowerCase()
      // Remove common suffixes
      .replace(/\s*-\s*(flipkart|amazon|myntra|snapdeal|reliance|tata|cli[q]?)\s*$/i, '')
      // Remove variant/model numbers
      .replace(/\s*(variant|model|version|edition)\s*\d+/gi, '')
      // Remove special characters but keep spaces
      .replace(/[^\w\s]/g, ' ')
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * Get product key for grouping
   */
  getProductKey(normalizedName) {
    // Extract key words (remove common words)
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']
    const words = normalizedName.split(' ').filter(w => 
      w.length > 2 && !stopWords.includes(w)
    )
    
    // Use first 3-5 meaningful words
    return words.slice(0, 5).join(' ')
  }

  /**
   * Enhanced fuzzy match with synonym expansion and better scoring
   */
  fuzzyMatch(query, products) {
    if (!query || !products || products.length === 0) return []
    
    // Normalize and expand query with synonyms
    const expandedQueries = this.expandQuery(query)
    const allResults = new Map()
    
    // Search with each expanded query term
    expandedQueries.forEach(expandedQuery => {
      const fuse = new Fuse(products, this.fuseOptions)
      const results = fuse.search(expandedQuery)
      
      results.forEach(result => {
        const key = result.item.id || result.item.title || JSON.stringify(result.item)
        if (!allResults.has(key) || allResults.get(key).score > result.score) {
          allResults.set(key, {
            item: result.item,
            score: result.score,
            originalQuery: expandedQuery
          })
        }
      })
    })
    
    // Sort by score (lower is better) and return items
    const sortedResults = Array.from(allResults.values())
      .sort((a, b) => a.score - b.score)
      .slice(0, 20) // Limit to top 20 results
    
    return sortedResults.map(r => r.item)
  }
  
  /**
   * Expand query with synonyms and variations
   */
  expandQuery(query) {
    const normalized = query.toLowerCase().trim()
    const queries = [normalized]
    
    // Add synonym expansions
    Object.entries(this.synonyms).forEach(([key, variations]) => {
      if (normalized.includes(key) || variations.some(v => normalized.includes(v))) {
        queries.push(...variations)
      }
    })
    
    // Add common misspellings and variations
    if (normalized.includes('knife')) {
      queries.push('knive', 'knif', 'kniv', 'blade')
    }
    if (normalized.includes('blade')) {
      queries.push('knife', 'cutter', 'edge')
    }
    
    // Remove duplicates and empty strings
    return [...new Set(queries.filter(q => q.length >= 2))]
  }

  /**
   * Extract product specifications
   */
  extractSpecs(productTitle, category) {
    const specs = {}
    const title = productTitle.toLowerCase()
    
    // Extract common specs from title
    const patterns = {
      'Storage': /(\d+gb|(\d+)\s*gb)\s*(storage|rom|memory)/i,
      'RAM': /(\d+gb)\s*(ram)/i,
      'Display': /(\d+\.?\d*)\s*["']?\s*(inch|inches|"|')\s*(display|screen)/i,
      'Camera': /(\d+mp|(\d+)\s*mp)\s*(camera)/i,
      'Battery': /(\d+)\s*(mah|mAh)\s*(battery)/i,
      'Processor': /(snapdragon|intel|amd|apple|mediatek)\s*\w*/i
    }

    for (const [key, pattern] of Object.entries(patterns)) {
      const match = productTitle.match(pattern)
      if (match) {
        specs[key] = match[0]
      }
    }

    return specs
  }

  extractColor(title) {
    if (!title) return null
    const t = title.toLowerCase()
    const colors = ['black','white','blue','red','green','grey','gray','silver','gold','pink','purple','brown','beige','yellow','orange']
    const found = colors.find(c => t.includes(c))
    if (!found) return null
    return found === 'gray' ? 'grey' : found
  }

  /**
   * Calculate product similarity score
   */
  calculateSimilarity(product1, product2) {
    const name1 = this.normalizeProductName(product1.title || product1.name)
    const name2 = this.normalizeProductName(product2.title || product2.name)
    
    // Exact match
    if (name1 === name2) return 1.0
    
    // Check if one contains the other
    if (name1.includes(name2) || name2.includes(name1)) {
      return 0.8
    }
    
    // Word overlap
    const words1 = new Set(name1.split(' '))
    const words2 = new Set(name2.split(' '))
    const intersection = new Set([...words1].filter(x => words2.has(x)))
    const union = new Set([...words1, ...words2])
    
    return intersection.size / union.size
  }
}

export default new ProductMatcher()


