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

// GET /api/prices/:productId
router.get('/:productId', async (req, res) => {
  try {
    const { productId } = req.params

    // Check if productId is a valid UUID
    if (!isValidUUID(productId)) {
      // Return mock data for demo products with Indian e-commerce platforms
      const basePrice = 50000 + Math.random() * 50000 // Indian price range
      const mockPrices = [
        {
          id: '1',
          product_id: productId,
          vendor_name: 'Flipkart',
          price: Math.round(basePrice * (0.95 + Math.random() * 0.1)),
          rating: 4.5,
          shipping_cost: 0,
          delivery_days: 2,
          product_url: 'https://www.flipkart.com',
          scraped_at: new Date().toISOString()
        },
        {
          id: '2',
          product_id: productId,
          vendor_name: 'Amazon India',
          price: Math.round(basePrice * (0.93 + Math.random() * 0.12)),
          rating: 4.7,
          shipping_cost: 0,
          delivery_days: 1,
          product_url: 'https://www.amazon.in',
          scraped_at: new Date().toISOString()
        },
        {
          id: '3',
          product_id: productId,
          vendor_name: 'Myntra',
          price: Math.round(basePrice * (0.97 + Math.random() * 0.08)),
          rating: 4.4,
          shipping_cost: 0,
          delivery_days: 3,
          product_url: 'https://www.myntra.com',
          scraped_at: new Date().toISOString()
        },
        {
          id: '4',
          product_id: productId,
          vendor_name: 'Snapdeal',
          price: Math.round(basePrice * (0.92 + Math.random() * 0.1)),
          rating: 4.3,
          shipping_cost: 49,
          delivery_days: 4,
          product_url: 'https://www.snapdeal.com',
          scraped_at: new Date().toISOString()
        },
        {
          id: '5',
          product_id: productId,
          vendor_name: 'Reliance Digital',
          price: Math.round(basePrice * (0.96 + Math.random() * 0.09)),
          rating: 4.6,
          shipping_cost: 0,
          delivery_days: 2,
          product_url: 'https://www.reliancedigital.in',
          scraped_at: new Date().toISOString()
        },
        {
          id: '6',
          product_id: productId,
          vendor_name: 'Tata CLiQ',
          price: Math.round(basePrice * (0.94 + Math.random() * 0.11)),
          rating: 4.5,
          shipping_cost: 0,
          delivery_days: 3,
          product_url: 'https://www.tatacliq.com',
          scraped_at: new Date().toISOString()
        }
      ]
      return res.json({ prices: mockPrices })
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('prices')
        .select('*')
        .eq('product_id', productId)
        .order('scraped_at', { ascending: false })
        .limit(50)

      if (error) throw error
      if (data && data.length > 0) {
        return res.json({ prices: data })
      }
    }
    
    // Fallback to mock data if no Supabase or no data found
    const basePrice = 50000 + Math.random() * 50000
    const mockPrices = [
      {
        id: '1',
        product_id: productId,
        vendor_name: 'Flipkart',
        price: Math.round(basePrice * (0.95 + Math.random() * 0.1)),
        rating: 4.5,
        shipping_cost: 0,
        delivery_days: 2,
        product_url: 'https://www.flipkart.com',
        scraped_at: new Date().toISOString()
      },
      {
        id: '2',
        product_id: productId,
        vendor_name: 'Amazon India',
        price: Math.round(basePrice * (0.93 + Math.random() * 0.12)),
        rating: 4.7,
        shipping_cost: 0,
        delivery_days: 1,
        product_url: 'https://www.amazon.in',
        scraped_at: new Date().toISOString()
      },
      {
        id: '3',
        product_id: productId,
        vendor_name: 'Myntra',
        price: Math.round(basePrice * (0.97 + Math.random() * 0.08)),
        rating: 4.4,
        shipping_cost: 0,
        delivery_days: 3,
        product_url: 'https://www.myntra.com',
        scraped_at: new Date().toISOString()
      }
    ]
    res.json({ prices: mockPrices })
  } catch (error) {
    console.error('Get prices error:', error)
    res.status(500).json({ error: 'Failed to fetch prices' })
  }
})

// GET /api/prices/:productId/history
router.get('/:productId/history', async (req, res) => {
  try {
    const { productId } = req.params
    const { months = 12 } = req.query

    // Check if productId is a valid UUID
    if (!isValidUUID(productId)) {
      // Return mock history for demo products
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - parseInt(months))
      
      const basePrice = 50000 // Base price in INR
      const history = Array.from({ length: parseInt(months) }, (_, i) => {
        const date = new Date()
        date.setMonth(date.getMonth() - (parseInt(months) - 1 - i))
        return {
          date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
          price: basePrice + Math.random() * 5000 - 2500
        }
      })
      return res.json({ history })
    }

    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - parseInt(months))

    const { data, error } = await supabase
      .from('prices')
      .select('*')
      .eq('product_id', productId)
      .gte('scraped_at', startDate.toISOString())
      .order('scraped_at', { ascending: true })

    if (error) throw error

    // Group by month and get average price per month
    const monthlyData = {}
    data.forEach(price => {
      const date = new Date(price.scraped_at)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { prices: [], date: monthKey }
      }
      monthlyData[monthKey].prices.push(parseFloat(price.price))
    })

    const history = Object.keys(monthlyData).map(key => ({
      date: monthlyData[key].date,
      price: monthlyData[key].prices.reduce((a, b) => a + b, 0) / monthlyData[key].prices.length
    }))

    res.json({ history })
  } catch (error) {
    console.error('Get price history error:', error)
    res.status(500).json({ error: 'Failed to fetch price history' })
  }
})

// POST /api/prices/scrape
router.post('/scrape', async (req, res) => {
  try {
    const { productId, vendor_name, price, rating, shipping_cost, delivery_days, product_url } = req.body

    if (!productId || !vendor_name || !price || !product_url) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // In a real implementation, this would scrape from vendor websites
    // For now, we'll just save the provided data
    const { data, error } = await supabase
      .from('prices')
      .insert([{
        product_id: productId,
        vendor_name,
        price: parseFloat(price),
        rating: rating ? parseFloat(rating) : 0,
        shipping_cost: shipping_cost ? parseFloat(shipping_cost) : 0,
        delivery_days: delivery_days || 0,
        product_url
      }])
      .select()
      .single()

    if (error) throw error

    res.status(201).json({ price: data })
  } catch (error) {
    console.error('Scrape price error:', error)
    res.status(500).json({ error: 'Failed to scrape price' })
  }
})

export default router

