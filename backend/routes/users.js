import express from 'express'
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const router = express.Router()
let supabase
try {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
    supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    )
  } else {
    console.log('⚠️  Supabase not configured - user endpoints in demo mode')
    supabase = null
  }
} catch (err) {
  console.log('⚠️  Supabase initialization failed - user endpoints in demo mode')
  supabase = null
}

// Authentication middleware using Supabase JWT
const authenticate = async (req, res, next) => {
  try {
    if (!supabase) {
      return res.status(401).json({ error: 'Unauthorized (auth disabled in demo mode)' })
    }
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null
    if (!token) return res.status(401).json({ error: 'Unauthorized' })
    const { data, error } = await supabase.auth.getUser(token)
    if (error || !data?.user?.id) return res.status(401).json({ error: 'Unauthorized' })
    req.user = { id: data.user.id }
    next()
  } catch (err) {
    console.error('Auth error:', err)
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

// GET /api/user/saved-products
router.get('/saved-products', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.json({ savedProducts: [] })
    }
    const userId = req.user.id

    const { data, error } = await supabase
      .from('saved_products')
      .select(`
        *,
        products (*)
      `)
      .eq('user_id', userId)
      .order('saved_at', { ascending: false })

    if (error) throw error

    res.json({ savedProducts: data || [] })
  } catch (error) {
    console.error('Get saved products error:', error)
    res.status(500).json({ error: 'Failed to fetch saved products' })
  }
})

// POST /api/user/saved-products
router.post('/saved-products', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { product_id } = req.body
    if (!product_id) {
      return res.status(400).json({ error: 'Product ID is required' })
    }

    const { data, error } = await supabase
      .from('saved_products')
      .insert([{
        user_id: userId,
        product_id
      }])
      .select()
      .single()

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({ error: 'Product already saved' })
      }
      throw error
    }

    res.status(201).json({ savedProduct: data })
  } catch (error) {
    console.error('Save product error:', error)
    res.status(500).json({ error: 'Failed to save product' })
  }
})

// DELETE /api/user/saved-products/:id
router.delete('/saved-products/:id', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { id } = req.params

    const { error } = await supabase
      .from('saved_products')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw error

    res.json({ message: 'Product removed from saved list' })
  } catch (error) {
    console.error('Delete saved product error:', error)
    res.status(500).json({ error: 'Failed to remove product' })
  }
})

// GET /api/user/search-history
router.get('/search-history', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.json({ searchHistory: [] })
    }
    const userId = req.user.id

    const { data, error } = await supabase
      .from('search_history')
      .select('*')
      .eq('user_id', userId)
      .order('searched_at', { ascending: false })
      .limit(20)

    if (error) throw error

    res.json({ searchHistory: data || [] })
  } catch (error) {
    console.error('Get search history error:', error)
    res.status(500).json({ error: 'Failed to fetch search history' })
  }
})

// POST /api/user/search-history
router.post('/search-history', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { search_query } = req.body
    if (!search_query) {
      return res.status(400).json({ error: 'Search query is required' })
    }

    const { data, error } = await supabase
      .from('search_history')
      .insert([{
        user_id: userId,
        search_query
      }])
      .select()
      .single()

    if (error) throw error

    res.status(201).json({ searchHistory: data })
  } catch (error) {
    console.error('Save search history error:', error)
    res.status(500).json({ error: 'Failed to save search history' })
  }
})

export default router

