import express from 'express'
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import productScraper from '../services/productScraper.js'
import productMatcher from '../services/productMatcher.js'
import NodeCache from 'node-cache'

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
    supabase = null
  }
} catch {
  supabase = null
}

function toNumber(v, fallback = 0) {
  const n = parseFloat(v)
  return isFinite(n) ? n : fallback
}

const cache = new NodeCache({ stdTTL: 900 })

router.post('/', async (req, res) => {
  try {
    const productData = req.body || {}
    const title = (productData.title || '').trim()
    const price = toNumber(productData.price)

  if (!title) {
    return res.status(400).json({ error: 'Invalid product data' })
  }

    const cacheKey = `compare:${title.toLowerCase()}:${Math.round(price || 0)}`
  const cached = cache.get(cacheKey)
  let results = cached
  if (!results) {
    results = await productScraper.searchAllPlatforms(title, { maxResults: 30 })
    cache.set(cacheKey, results)
  }

  let idAlternatives = []
  if (supabase && (productData.asin || productData.upc || productData.isbn || productData.model_number)) {
    try {
      const matchedProducts = []
      if (productData.asin) {
        const { data } = await supabase.from('products').select('id').eq('asin', productData.asin).limit(10)
        if (data) matchedProducts.push(...data)
      }
      if (productData.upc) {
        const { data } = await supabase.from('products').select('id').eq('upc_ean', productData.upc).limit(10)
        if (data) matchedProducts.push(...data)
      }
      if (productData.isbn) {
        const { data } = await supabase.from('products').select('id').eq('isbn', productData.isbn).limit(10)
        if (data) matchedProducts.push(...data)
      }
      if (productData.model_number) {
        const { data } = await supabase.from('products').select('id').eq('model_number', productData.model_number).limit(10)
        if (data) matchedProducts.push(...data)
      }
      const seen = new Set()
      const ids = matchedProducts.filter(p => {
        if (!p || !p.id) return false
        if (seen.has(p.id)) return false
        seen.add(p.id)
        return true
      }).map(p => p.id)
      const idPrices = []
      for (const pid of ids) {
        const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
        const { data } = await supabase
          .from('prices')
          .select('vendor_name, price, shipping_cost, product_url, scraped_at, rating')
          .eq('product_id', pid)
          .gte('scraped_at', since)
          .order('price', { ascending: true })
          .limit(50)
        if (Array.isArray(data)) idPrices.push(...data)
      }
      idAlternatives = idPrices.map(p => ({
        vendor_name: p.vendor_name,
        price: toNumber(p.price),
        shipping_cost: toNumber(p.shipping_cost),
        total_price: toNumber(p.price) + toNumber(p.shipping_cost),
        rating: p.rating || null,
        product_url: p.product_url,
        confidence: 0.99,
        last_updated: p.scraped_at
      }))
      idAlternatives.sort((a,b)=> a.total_price - b.total_price)
    } catch {}
  }

    const pickShippingCost = (shipping) => {
      if (!shipping) return 0
      const s = String(shipping).toLowerCase()
      if (s.includes('free')) return 0
      const m = s.replace(/[^0-9]/g, '').match(/(\d+)/)
      return m ? parseFloat(m[1]) : 0
    }

    const bestPerVendor = new Map()
    for (const r of results) {
      const vendor = r.vendor || r.vendor_name || 'Unknown'
      const priceVal = toNumber(r.price)
      if (!isFinite(priceVal) || priceVal <= 0) continue
      if (!bestPerVendor.has(vendor) || bestPerVendor.get(vendor).price > priceVal) {
        bestPerVendor.set(vendor, r)
      }
    }

    const idConfidence = productData.asin || productData.upc || productData.isbn ? 0.99 : 0.0
  const scrapedAlternatives = Array.from(bestPerVendor.entries()).map(([vendor, r]) => {
    const ship = pickShippingCost(r.shipping)
    const basePrice = toNumber(r.price)
    const total = basePrice + ship
    const sim = productMatcher.calculateSimilarity({ title }, { title: r.title })
    const conf = Math.max(idConfidence, Math.min(0.95, 0.5 + sim * 0.5))
    return {
      vendor_name: vendor,
      price: basePrice,
      shipping_cost: ship,
      total_price: total,
      rating: r.rating || null,
      product_url: r.url,
      confidence: conf,
      last_updated: new Date().toISOString()
    }
  })
    .sort((a, b) => a.total_price - b.total_price)
    .slice(0, 10)

  const alternatives = (idAlternatives.length > 0 ? idAlternatives : scrapedAlternatives).slice(0, 10)
  res.json({ alternatives })
  } catch (error) {
    res.status(500).json({ error: 'Failed to compare prices' })
  }
})

export default router
