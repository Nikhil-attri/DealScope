/**
 * ES6 Class: ProductManager
 * Handles product data operations and Supabase interactions
 */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export class ProductManager {
  constructor(productData) {
    this.id = productData?.id || null
    this.name = productData?.name || ''
    this.category = productData?.category || ''
    this.imageUrl = productData?.image_url || ''
    this.specifications = productData?.specifications || {}
    this.createdAt = productData?.created_at || null
  }

  /**
   * Fetch prices for this product from Supabase
   */
  async fetchPrices() {
    try {
      const response = await fetch(`${API_BASE}/api/prices/${this.id}`)
      if (!response.ok) throw new Error('Failed to fetch prices')
      const data = await response.json()
      return data.prices || []
    } catch (error) {
      console.error('Error fetching prices:', error)
      return []
    }
  }

  /**
   * Save product to database
   */
  async saveToDB() {
    try {
      const response = await fetch(`${API_BASE}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: this.name,
          category: this.category,
          image_url: this.imageUrl,
          specifications: this.specifications
        })
      })
      if (!response.ok) throw new Error('Failed to save product')
      const data = await response.json()
      this.id = data.product.id
      return data.product
    } catch (error) {
      console.error('Error saving product:', error)
      throw error
    }
  }

  /**
   * Update product details
   */
  async updateDetails(updates) {
    try {
      const response = await fetch(`${API_BASE}/api/products/${this.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update product')
      const data = await response.json()
      Object.assign(this, data.product)
      return data.product
    } catch (error) {
      console.error('Error updating product:', error)
      throw error
    }
  }

  /**
   * Delete product from database
   */
  async delete() {
    try {
      const response = await fetch(`${API_BASE}/api/products/${this.id}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete product')
      return true
    } catch (error) {
      console.error('Error deleting product:', error)
      throw error
    }
  }

  /**
   * Get product details
   */
  getDetails() {
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      imageUrl: this.imageUrl,
      specifications: this.specifications,
      createdAt: this.createdAt
    }
  }
}

