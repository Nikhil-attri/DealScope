/**
 * Image Recognition Service
 * Recognizes products from uploaded images
 */

import axios from 'axios'

class ImageRecognition {
  constructor() {
    // In production, use Google Vision API, TensorFlow.js, or similar
    this.apiKey = process.env.GOOGLE_VISION_API_KEY || null
  }

  /**
   * Recognize product from image
   */
  async recognizeProduct(imageUrl) {
    try {
      // Option 1: Use Google Vision API (if configured)
      if (this.apiKey) {
        return await this.useGoogleVision(imageUrl)
      }

      // Option 2: Use TensorFlow.js model (browser-side)
      // Option 3: Use third-party API
      // Option 4: Fallback to basic image analysis

      // For now, return enhanced mock recognition
      return this.enhancedMockRecognition(imageUrl)
    } catch (error) {
      console.error('Image recognition error:', error)
      return null
    }
  }

  /**
   * Use Google Vision API
   */
  async useGoogleVision(imageUrl) {
    try {
      const response = await axios.post(
        `https://vision.googleapis.com/v1/images:annotate?key=${this.apiKey}`,
        {
          requests: [{
            image: { source: { imageUri: imageUrl } },
            features: [
              { type: 'LABEL_DETECTION', maxResults: 10 },
              { type: 'TEXT_DETECTION', maxResults: 10 },
              { type: 'OBJECT_LOCALIZATION', maxResults: 10 }
            ]
          }]
        }
      )

      const labels = response.data.responses[0]?.labelAnnotations || []
      const texts = response.data.responses[0]?.textAnnotations || []
      const objects = response.data.responses[0]?.localizedObjectAnnotations || []

      // Extract product information
      const productName = this.extractProductName(labels, texts, objects)
      const category = this.extractCategory(labels)
      const brand = this.extractBrand(texts, labels)

      return {
        name: productName,
        category: category,
        brand: brand,
        confidence: 0.85,
        detectedLabels: labels.map(l => l.description),
        detectedText: texts.map(t => t.description).join(' ')
      }
    } catch (error) {
      console.error('Google Vision API error:', error.message)
      return this.enhancedMockRecognition(imageUrl)
    }
  }

  /**
   * Enhanced mock recognition with better logic
   */
  enhancedMockRecognition(imageUrl) {
    const urlLower = imageUrl.toLowerCase()

    let productName = 'Product'
    let category = 'General'
    let brand = 'Unknown'

    const productKeywords = {
      phone: ['phone', 'mobile', 'iphone', 'samsung', 'oneplus', 'xiaomi'],
      laptop: ['laptop', 'notebook', 'macbook', 'computer'],
      headphone: ['headphone', 'earphone', 'earbud', 'airpods'],
      watch: ['watch', 'smartwatch', 'apple watch'],
      shoes: ['shoe', 'shoes', 'sneaker', 'sneakers', 'footwear'],
      shirt: ['shirt', 't-shirt', 'tshirt'],
      book: ['book', 'novel', 'ramayan', 'ramayana']
    }

    for (const [cat, keywords] of Object.entries(productKeywords)) {
      if (keywords.some(keyword => urlLower.includes(keyword))) {
        category = ['phone','laptop','headphone','watch'].includes(cat) ? 'Electronics' : (cat === 'book' ? 'Books' : 'Fashion')
        // Prefer friendly names per category
        if (cat === 'shoes') productName = 'Shoes'
        else if (cat === 'book') {
          productName = urlLower.includes('ramayan') || urlLower.includes('ramayana') ? 'Ramayan Book' : 'Book'
        } else {
          productName = keywords.find(k => urlLower.includes(k)) || cat
        }
        break
      }
    }

    const brands = ['apple', 'samsung', 'oneplus', 'xiaomi', 'nike', 'adidas', 'sony', 'puma', 'reebok']
    const foundBrand = brands.find(b => urlLower.includes(b))
    if (foundBrand) {
      brand = foundBrand.charAt(0).toUpperCase() + foundBrand.slice(1)
    }

    // Combine brand + product for better search query
    const name = brand !== 'Unknown' ? `${brand} ${productName}` : productName

    return {
      name,
      category,
      brand,
      confidence: 0.8,
      detectedLabels: [],
      detectedText: ''
    }
  }

  /**
   * Extract product name from vision results
   */
  extractProductName(labels, texts, objects) {
    // Priority: objects > text > labels
    if (objects.length > 0) {
      return objects[0].name
    }
    if (texts.length > 1) {
      return texts[1].description // First text is usually full text
    }
    if (labels.length > 0) {
      return labels[0].description
    }
    return 'Product'
  }

  /**
   * Extract category from labels
   */
  extractCategory(labels) {
    const categoryMap = {
      'Electronics': ['phone', 'mobile', 'laptop', 'computer', 'headphone', 'earphone', 'watch', 'smartphone'],
      'Fashion': ['shirt', 'shoes', 'sneakers', 'clothing', 'apparel', 'footwear'],
      'Home': ['furniture', 'appliance', 'kitchen', 'home'],
      'Books': ['book', 'novel', 'textbook']
    }

    const labelText = labels.map(l => l.description.toLowerCase()).join(' ')
    
    for (const [category, keywords] of Object.entries(categoryMap)) {
      if (keywords.some(keyword => labelText.includes(keyword))) {
        return category
      }
    }

    return 'General'
  }

  /**
   * Extract brand from text/labels
   */
  extractBrand(texts, labels) {
    const brands = ['Apple', 'Samsung', 'OnePlus', 'Xiaomi', 'Nike', 'Adidas', 'Sony', 'HP', 'Dell', 'Lenovo']
    
    const allText = [...texts.map(t => t.description), ...labels.map(l => l.description)].join(' ')
    
    for (const brand of brands) {
      if (allText.toLowerCase().includes(brand.toLowerCase())) {
        return brand
      }
    }

    return 'Unknown'
  }
}

export default new ImageRecognition()


