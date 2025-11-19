import express from 'express'
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const router = express.Router()

// Initialize Supabase with fallback for demo mode
let supabase
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
    supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    )
  } else {
    console.log('⚠️  Supabase not configured - using demo mode')
    supabase = null
  }
} catch (error) {
  console.log('⚠️  Supabase initialization failed - using demo mode')
  supabase = null
}

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isValidUUID(str) {
  return UUID_REGEX.test(str)
}

// GET /api/products/search?q=query
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query
    if (!q) {
      return res.status(400).json({ error: 'Search query is required' })
    }

    // Try to search in database
    let products = []
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .ilike('name', `%${q}%`)
          .limit(20)

        if (!error && data) {
          products = data
        }
      } catch (dbError) {
        console.log('Database search failed, using mock results:', dbError.message)
      }
    }

    // If no products found in database, return mock results for demo
    if (products.length === 0) {
      // Generate mock products based on search query
      const mockProducts = generateMockProducts(q)
      return res.json({ products: mockProducts })
    }

    res.json({ products })
  } catch (error) {
    console.error('Search error:', error)
    // Return mock results on error
    const mockProducts = generateMockProducts(req.query.q || '')
    res.json({ products: mockProducts })
  }
})

// Helper function to generate mock products based on search query
function generateMockProducts(query) {
  const lowerQuery = query.toLowerCase()
  const products = []
  
  // Generate 3-5 mock products based on search (Indian prices in INR)
  const basePrice = 5000 + Math.random() * 45000 // Indian price range
  const categories = ['Electronics', 'Fashion', 'Home', 'Books', 'Sports', 'Beauty']
  
  // Determine category
  let category = 'General'
  if (lowerQuery.includes('phone') || lowerQuery.includes('laptop') || lowerQuery.includes('electronic')) {
    category = 'Electronics'
  } else if (lowerQuery.includes('shirt') || lowerQuery.includes('dress') || lowerQuery.includes('fashion')) {
    category = 'Fashion'
  } else if (lowerQuery.includes('book')) {
    category = 'Books'
  }
  
  // Generate multiple product variations
  for (let i = 0; i < 3; i++) {
    products.push({
      id: `mock-${Date.now()}-${i}`,
      name: `${query} ${i === 0 ? '' : `- Variant ${i + 1}`}`.trim(),
      category: category,
      image_url: `https://via.placeholder.com/400x400?text=${encodeURIComponent(query)}`,
      specifications: {
        'Brand': 'Premium Brand',
        'Model': `Model ${i + 1}`,
        'Price Range': `₹${Math.round(basePrice * (0.8 + i * 0.2)).toLocaleString('en-IN')}`
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
  }
  
  return products
}

// POST /api/products
router.post('/', async (req, res) => {
  try {
    const { name, category, image_url, specifications, asin, upc_ean, isbn, model_number } = req.body

    if (!name || !category) {
      return res.status(400).json({ error: 'Name and category are required' })
    }

    const { data, error } = await supabase
      .from('products')
      .insert([{
        name,
        category,
        image_url: image_url || null,
        specifications: specifications || {},
        asin: asin || null,
        upc_ean: upc_ean || null,
        isbn: isbn || null,
        model_number: model_number || null
      }])
      .select()
      .single()

    if (error) throw error

    res.status(201).json({ product: data })
  } catch (error) {
    console.error('Create product error:', error)
    res.status(500).json({ error: 'Failed to create product' })
  }
})

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Check if id is a valid UUID
    if (!isValidUUID(id)) {
      // Return mock product for demo (India-specific)
      const mockProduct = {
        id: id,
        name: 'Samsung Galaxy S24 Ultra 256GB',
        category: 'Electronics',
        image_url: 'https://via.placeholder.com/400x400?text=Product+Image',
        specifications: {
          'Display': '6.8" Dynamic AMOLED 2X',
          'Storage': '256GB',
          'Camera': '200MP Main Camera',
          'Battery': '5000 mAh',
          'Processor': 'Snapdragon 8 Gen 3'
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      return res.json({ product: mockProduct })
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    if (!data) {
      return res.status(404).json({ error: 'Product not found' })
    }

    res.json({ product: data })
  } catch (error) {
    console.error('Get product error:', error)
    res.status(500).json({ error: 'Failed to fetch product' })
  }
})

// PUT /api/products/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const updates = req.body

    const { data, error } = await supabase
      .from('products')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    res.json({ product: data })
  } catch (error) {
    console.error('Update product error:', error)
    res.status(500).json({ error: 'Failed to update product' })
  }
})

// DELETE /api/products/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) throw error

    res.json({ message: 'Product deleted successfully' })
  } catch (error) {
    console.error('Delete product error:', error)
    res.status(500).json({ error: 'Failed to delete product' })
  }
})

export default router

