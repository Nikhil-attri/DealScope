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
    console.log('⚠️  Supabase not configured - alerts endpoints in demo mode')
    supabase = null
  }
} catch (err) {
  console.log('⚠️  Supabase initialization failed - alerts endpoints in demo mode')
  supabase = null
}

let nodemailer = null
try {
  const mod = await import('nodemailer')
  nodemailer = mod.default || mod
} catch {}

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
    req.user = { id: data.user.id, email: data.user.email }
    next()
  } catch (err) {
    console.error('Auth error:', err)
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

// GET /api/alerts
router.get('/', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.json({ alerts: [] })
    }
    const userId = req.user.id

    const { data, error } = await supabase
      .from('price_alerts')
      .select(`
        *,
        products (*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error

    res.json({ alerts: data || [] })
  } catch (error) {
    console.error('Get alerts error:', error)
    res.status(500).json({ error: 'Failed to fetch alerts' })
  }
})

// POST /api/alerts
router.post('/', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { product_id, target_price } = req.body
    if (!product_id || !target_price) {
      return res.status(400).json({ error: 'Product ID and target price are required' })
    }

    const { data, error } = await supabase
      .from('price_alerts')
      .insert([{
        user_id: userId,
        product_id,
        target_price: parseFloat(target_price),
        is_active: true
      }])
      .select()
      .single()

    if (error) throw error

    res.status(201).json({ alert: data })
  } catch (error) {
    console.error('Create alert error:', error)
    res.status(500).json({ error: 'Failed to create alert' })
  }
})

// PUT /api/alerts/:id
router.put('/:id', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { id } = req.params
    const updates = req.body

    const { data, error } = await supabase
      .from('price_alerts')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error

    res.json({ alert: data })
  } catch (error) {
    console.error('Update alert error:', error)
    res.status(500).json({ error: 'Failed to update alert' })
  }
})

// DELETE /api/alerts/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.status(503).json({ error: 'Service unavailable in demo mode' })
    }
    const userId = req.user.id

    const { id } = req.params

    const { error } = await supabase
      .from('price_alerts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw error

    res.json({ message: 'Alert deleted successfully' })
  } catch (error) {
    console.error('Delete alert error:', error)
    res.status(500).json({ error: 'Failed to delete alert' })
  }
})

// POST /api/alerts/check-and-send
router.post('/check-and-send', authenticate, async (req, res) => {
  try {
    if (!supabase) {
      return res.json({ notifications: [], emailsSent: 0, emailConfigured: false })
    }
    const userId = req.user.id
    const userEmail = req.user.email || null

    const { data: alerts, error: alertsError } = await supabase
      .from('price_alerts')
      .select('id, product_id, target_price, is_active')
      .eq('user_id', userId)
      .eq('is_active', true)
    if (alertsError) throw alertsError

    const notifications = []
    for (const alert of alerts || []) {
      const { data: priceRows, error: priceError } = await supabase
        .from('prices')
        .select('price, vendor_name, product_url, scraped_at')
        .eq('product_id', alert.product_id)
        .order('price', { ascending: true })
        .limit(1)
      if (priceError) continue
      const best = Array.isArray(priceRows) && priceRows[0]
      if (!best) continue
      const currentPrice = parseFloat(best.price)
      const target = parseFloat(alert.target_price)
      if (isFinite(currentPrice) && isFinite(target) && currentPrice <= target) {
        notifications.push({
          alert_id: alert.id,
          product_id: alert.product_id,
          vendor_name: best.vendor_name,
          current_price: currentPrice,
          target_price: target,
          product_url: best.product_url,
          scraped_at: best.scraped_at
        })
      }
    }

    const canEmail = nodemailer && process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM && userEmail
    let sentCount = 0
    if (canEmail && notifications.length > 0) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT),
        secure: parseInt(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      })
      for (const note of notifications) {
        try {
          const info = await transporter.sendMail({
            from: process.env.SMTP_FROM,
            to: userEmail,
            subject: `Price alert met: ₹${Math.round(note.current_price).toLocaleString('en-IN')}`,
            text: `Your alert target (₹${Math.round(note.target_price).toLocaleString('en-IN')}) was met.\nVendor: ${note.vendor_name}\nPrice: ₹${Math.round(note.current_price).toLocaleString('en-IN')}\nLink: ${note.product_url}\nTime: ${new Date(note.scraped_at).toLocaleString('en-IN')}`
          })
          if (info && info.messageId) sentCount++
        } catch (e) {}
      }
    }

    res.json({ notifications, emailsSent: sentCount, emailConfigured: !!canEmail })
  } catch (error) {
    console.error('Check and send alerts error:', error)
    res.status(500).json({ error: 'Failed to process alerts' })
  }
})

export default router

// POST /api/alerts/process-all (cron-safe)
// Header: x-service-key: <secret>
export const processAllAlerts = async (req, res) => {
  try {
    const secret = req.headers['x-service-key'] || ''
    if (!process.env.ALERTS_CRON_SECRET || secret !== process.env.ALERTS_CRON_SECRET) {
      return res.status(403).json({ error: 'Forbidden' })
    }

    const { data: alerts, error: alertsError } = await supabase
      .from('price_alerts')
      .select('id, user_id, product_id, target_price, is_active')
      .eq('is_active', true)
    if (alertsError) throw alertsError

    const byUser = new Map()
    for (const a of alerts || []) {
      if (!byUser.has(a.user_id)) byUser.set(a.user_id, [])
      byUser.get(a.user_id).push(a)
    }

    const transporter = (nodemailer && process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM)
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT),
          secure: parseInt(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        })
      : null

    let totalEmails = 0
    const results = []
    for (const [userId, list] of byUser.entries()) {
      let userEmail = null
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(userId)
        userEmail = userData?.user?.email || null
      } catch {}

      for (const alert of list) {
        const { data: priceRows } = await supabase
          .from('prices')
          .select('price, vendor_name, product_url, scraped_at')
          .eq('product_id', alert.product_id)
          .order('price', { ascending: true })
          .limit(1)
        const best = Array.isArray(priceRows) && priceRows[0]
        if (!best) continue
        const currentPrice = parseFloat(best.price)
        const target = parseFloat(alert.target_price)
        if (!isFinite(currentPrice) || !isFinite(target) || currentPrice > target) continue
        results.push({ user_id: userId, alert_id: alert.id, product_id: alert.product_id, vendor_name: best.vendor_name, current_price: currentPrice, target_price: target, product_url: best.product_url, scraped_at: best.scraped_at })

        if (transporter && userEmail) {
          try {
            const info = await transporter.sendMail({
              from: process.env.SMTP_FROM,
              to: userEmail,
              subject: `Price alert met: ₹${Math.round(currentPrice).toLocaleString('en-IN')}`,
              text: `Your alert (₹${Math.round(target).toLocaleString('en-IN')}) was met.\nVendor: ${best.vendor_name}\nPrice: ₹${Math.round(currentPrice).toLocaleString('en-IN')}\nLink: ${best.product_url}\nTime: ${new Date(best.scraped_at).toLocaleString('en-IN')}`
            })
            if (info && info.messageId) totalEmails++
          } catch {}
        }
      }
    }

    res.json({ matched: results.length, emailsSent: totalEmails, emailConfigured: !!transporter })
  } catch (error) {
    res.status(500).json({ error: 'Failed to process all alerts' })
  }
}
