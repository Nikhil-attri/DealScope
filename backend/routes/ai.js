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
    console.log('⚠️  Supabase not configured - AI endpoints in demo mode')
    supabase = null
  }
} catch (err) {
  console.log('⚠️  Supabase initialization failed - AI endpoints in demo mode')
  supabase = null
}

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isValidUUID(str) {
  return UUID_REGEX.test(str)
}

// Mock data for demo when productId is not a valid UUID (Indian prices in INR)
function getMockPriceData() {
  const basePrice = 50000
  return {
    currentPrices: [
      { price: basePrice * 0.95, scraped_at: new Date().toISOString() },
      { price: basePrice * 0.93, scraped_at: new Date().toISOString() },
      { price: basePrice * 0.97, scraped_at: new Date().toISOString() }
    ],
    history: Array.from({ length: 12 }, (_, i) => {
      const date = new Date()
      date.setMonth(date.getMonth() - (11 - i))
      return {
        price: basePrice + Math.random() * 5000 - 2500,
        scraped_at: date.toISOString()
      }
    })
  }
}

// GET /api/ai/predict/:productId
router.get('/predict/:productId', async (req, res) => {
  try {
    const { productId } = req.params

    let prices

    // Check if productId is a valid UUID
    if (!isValidUUID(productId)) {
      // Use mock data for demo products
      const mockData = getMockPriceData()
      prices = mockData.history
    } else {
      // Get price history from database if configured; otherwise fallback
      if (!supabase) {
        const mockData = getMockPriceData()
        prices = mockData.history
      } else {
        const startDate = new Date()
        startDate.setMonth(startDate.getMonth() - 12)

        const { data: pricesData, error } = await supabase
          .from('prices')
          .select('*')
          .eq('product_id', productId)
          .gte('scraped_at', startDate.toISOString())
          .order('scraped_at', { ascending: true })

        if (error) throw error
        prices = pricesData || []
      }
    }

    if (!prices || prices.length < 2) {
      return res.json({ 
        predictions: [],
        message: 'Insufficient data for prediction' 
      })
    }

    // Simple linear regression for price prediction
    const monthlyData = {}
    prices.forEach(price => {
      const date = new Date(price.scraped_at)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = []
      }
      monthlyData[monthKey].push(parseFloat(price.price))
    })

    const history = Object.keys(monthlyData).map((key, index) => ({
      date: key,
      price: monthlyData[key].reduce((a, b) => a + b, 0) / monthlyData[key].length,
      index
    }))

    // Calculate trend
    const n = history.length
    const sumX = history.reduce((sum, h) => sum + h.index, 0)
    const sumY = history.reduce((sum, h) => sum + h.price, 0)
    const sumXY = history.reduce((sum, h) => sum + h.index * h.price, 0)
    const sumXX = history.reduce((sum, h) => sum + h.index * h.index, 0)

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n

    // Compute R^2 for confidence
    const meanY = sumY / n
    const ssTot = history.reduce((sum, h) => sum + Math.pow(h.price - meanY, 2), 0)
    const ssRes = history.reduce((sum, h) => sum + Math.pow(h.price - (slope * h.index + intercept), 2), 0)
    const r2 = ssTot > 0 ? 1 - (ssRes / ssTot) : 0

    // Predict next 3 months with intervals and seasonality
    const predictions = []
    const now = new Date()
    const festivalMonths = [9, 10, 11] // Oct, Nov, Dec
    for (let i = 1; i <= 3; i++) {
      const nextIndex = n + i - 1
      const basePred = slope * nextIndex + intercept
      const lastPrice = history[history.length - 1].price
      const month = (now.getMonth() + i) % 12
      const seasonalFactor = festivalMonths.includes(month) ? 0.97 : 1.0
      const adjusted = basePred * seasonalFactor
      const stdErr = Math.sqrt(ssRes / n)
      const interval = 1.96 * stdErr
      const confidence = Math.max(0.4, Math.min(0.95, r2))

      predictions.push({
        month: i,
        predicted_price: Math.max(0, Math.round(adjusted * 100) / 100),
        confidence_score: Math.round(confidence * 100) / 100,
        interval_low: Math.max(0, Math.round((adjusted - interval) * 100) / 100),
        interval_high: Math.max(0, Math.round((adjusted + interval) * 100) / 100),
        trend: adjusted > lastPrice ? 'increasing' : 'decreasing'
      })
    }

    res.json({ predictions, r2 })
  } catch (error) {
    console.error('Prediction error:', error)
    res.status(500).json({ error: 'Failed to generate prediction' })
  }
})

// GET /api/ai/best-time-to-buy/:productId
router.get('/best-time-to-buy/:productId', async (req, res) => {
  try {
    const { productId } = req.params

    let currentPrices, history

    // Check if productId is a valid UUID
    if (!isValidUUID(productId)) {
      // Use mock data for demo products
      const mockData = getMockPriceData()
      currentPrices = mockData.currentPrices
      history = mockData.history
    } else {
      // Get current prices from database
      const { data: pricesData, error: pricesError } = await supabase
        .from('prices')
        .select('*')
        .eq('product_id', productId)
        .order('scraped_at', { ascending: false })
        .limit(10)

      if (pricesError) throw pricesError
      currentPrices = pricesData || []

      // Get price history
      const startDate = new Date()
      startDate.setMonth(startDate.getMonth() - 12)

      const { data: historyData, error: historyError } = await supabase
        .from('prices')
        .select('*')
        .eq('product_id', productId)
        .gte('scraped_at', startDate.toISOString())
        .order('scraped_at', { ascending: true })

      if (historyError) throw historyError
      history = historyData || []
    }

    if (!currentPrices || currentPrices.length === 0) {
      return res.json({ 
        recommendation: 'neutral',
        message: 'No price data available'
      })
    }

    const currentLow = Math.min(...currentPrices.map(p => parseFloat(p.price)))
    const avgPrice = history.reduce((sum, p) => sum + parseFloat(p.price), 0) / history.length
    const historicalLow = Math.min(...history.map(p => parseFloat(p.price)))
    const historicalHigh = Math.max(...history.map(p => parseFloat(p.price)))

    // Calculate trend
    const recent = history.slice(-6)
    const firstPrice = parseFloat(recent[0].price)
    const lastPrice = parseFloat(recent[recent.length - 1].price)
    const trend = ((lastPrice - firstPrice) / firstPrice) * 100

    let recommendation = 'neutral'
    let message = 'Price is average. Monitor for better deals.'

    if (currentLow < avgPrice * 0.9 && trend < -5) {
      recommendation = 'buy'
      message = 'Excellent time to buy! Price is below average and trending down.'
    } else if (currentLow < avgPrice * 0.95) {
      recommendation = 'good'
      message = 'Good time to buy. Price is below average.'
    } else if (currentLow > avgPrice * 1.1 && trend > 5) {
      recommendation = 'wait'
      message = 'Consider waiting. Price is above average and increasing.'
    }

    // Enhanced AI recommendations with real-life factors
    const enhancedMessage = getEnhancedRecommendation(
      recommendation,
      currentLow,
      avgPrice,
      historicalLow,
      historicalHigh,
      trend
    )

    res.json({
      recommendation,
      message: enhancedMessage.message,
      detailedMessage: enhancedMessage.detailed,
      currentLow,
      averagePrice: Math.round(avgPrice * 100) / 100,
      historicalLow,
      historicalHigh,
      trend: trend > 0 ? 'increasing' : trend < 0 ? 'decreasing' : 'stable',
      trendPercentage: Math.round(trend * 100) / 100,
      confidence: enhancedMessage.confidence,
      factors: enhancedMessage.factors,
      bestBuyWindow: enhancedMessage.bestBuyWindow
    })
  } catch (error) {
    console.error('Best time to buy error:', error)
    res.status(500).json({ error: 'Failed to analyze best time to buy' })
  }
})

// POST /api/ai/recommend-emi
router.post('/recommend-emi', async (req, res) => {
  try {
    const { price, user_savings = 0 } = req.body

    if (!price) {
      return res.status(400).json({ error: 'Price is required' })
    }

    const productPrice = parseFloat(price)
    const savings = parseFloat(user_savings)

    const emi3 = calculateEMI(productPrice, 3)
    const emi6 = calculateEMI(productPrice, 6)
    const emi12 = calculateEMI(productPrice, 12)

    let recommendation = 'cash'
    let message = 'Consider paying cash to avoid interest.'

    if (savings >= productPrice) {
      recommendation = 'cash'
      message = 'You have enough savings. Pay cash to avoid interest charges.'
    } else if (productPrice < 10000) {
      recommendation = 'cash'
      message = 'Price is low. Paying cash avoids interest charges.'
    } else if (productPrice >= 10000 && productPrice < 50000) {
      recommendation = 'emi6'
      message = '6-month EMI is recommended for this price range.'
    } else {
      recommendation = 'emi12'
      message = '12-month EMI can help manage this large purchase.'
    }

    res.json({
      recommendation,
      message,
      emiOptions: { emi3, emi6, emi12 },
      cashSavings: savings
    })
  } catch (error) {
    console.error('EMI recommendation error:', error)
    res.status(500).json({ error: 'Failed to generate EMI recommendation' })
  }
})

/**
 * Get enhanced recommendation with real-life factors
 */
function getEnhancedRecommendation(recommendation, currentLow, avgPrice, historicalLow, historicalHigh, trend) {
  const now = new Date()
  const month = now.getMonth()
  const factors = []
  let confidence = 'medium'
  let bestBuyWindow = 'Anytime'

  // Festival season analysis (India)
  const festivalMonths = [9, 10, 11] // Oct, Nov, Dec
  const isFestivalSeason = festivalMonths.includes(month)
  
  if (isFestivalSeason) {
    factors.push('Festival season - Better deals expected')
    bestBuyWindow = 'Now (Festival Season)'
    confidence = 'high'
  }

  // Price position analysis
  const priceVsHistorical = ((currentLow - historicalLow) / historicalLow) * 100
  if (priceVsHistorical < 5) {
    factors.push('Price near historical low')
    confidence = 'high'
  } else if (priceVsHistorical > 20) {
    factors.push('Price significantly above historical low')
  }

  // Trend analysis
  if (trend < -10) {
    factors.push('Strong downward trend - Prices falling')
    bestBuyWindow = 'Wait 1-2 weeks for better prices'
  } else if (trend > 10) {
    factors.push('Strong upward trend - Prices rising')
    bestBuyWindow = 'Buy now before prices increase'
  }

  // Market position
  const priceVsAverage = ((currentLow - avgPrice) / avgPrice) * 100
  if (priceVsAverage < -10) {
    factors.push('Significantly below average price')
    confidence = 'high'
  }

  // Build detailed message
  let detailed = ''
  if (recommendation === 'buy') {
    detailed = `Excellent buying opportunity! Current price (₹${Math.round(currentLow).toLocaleString('en-IN')}) is ${Math.abs(priceVsAverage).toFixed(1)}% below average. `
    if (isFestivalSeason) {
      detailed += 'Combined with festival season discounts, this is an ideal time to purchase.'
    }
  } else if (recommendation === 'good') {
    detailed = `Good time to buy. Price is competitive at ₹${Math.round(currentLow).toLocaleString('en-IN')}. `
    if (trend < 0) {
      detailed += 'Prices are trending down, so you might get even better deals soon.'
    }
  } else if (recommendation === 'wait') {
    detailed = `Consider waiting. Current price is above average and ${trend > 0 ? 'increasing' : 'stable'}. `
    if (isFestivalSeason) {
      detailed += 'However, festival season might bring better deals soon.'
    }
  } else {
    detailed = `Price is at average level. Monitor for discounts or wait for sales.`
  }

  return {
    message: recommendation === 'buy' ? 'Excellent time to buy!' :
             recommendation === 'good' ? 'Good time to buy' :
             recommendation === 'wait' ? 'Consider waiting' : 'Monitor prices',
    detailed,
    confidence,
    factors,
    bestBuyWindow
  }
}

// Helper function to calculate EMI (Indian interest rates: 12-18% typically)
function calculateEMI(principal, months, interestRate = 15) {
  const monthlyRate = (interestRate / 100) / 12
  const emi = principal * monthlyRate * Math.pow(1 + monthlyRate, months) / 
              (Math.pow(1 + monthlyRate, months) - 1)
  
  const totalAmount = emi * months
  const totalInterest = totalAmount - principal

  return {
    principal,
    emi: Math.round(emi * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    months,
    interestRate
  }
}

export default router

