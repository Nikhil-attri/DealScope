/**
 * ES6 Class: PriceAnalyzer
 * Analyzes price trends and provides recommendations
 */
export class PriceAnalyzer {
  constructor(pricesArray) {
    this.prices = pricesArray || []
    this.history = []
  }

  /**
   * Get the lowest price from current prices
   */
  getLowestPrice() {
    if (this.prices.length === 0) return null
    return Math.min(...this.prices.map(p => parseFloat(p.price)))
  }

  /**
   * Get the highest price from current prices
   */
  getHighestPrice() {
    if (this.prices.length === 0) return null
    return Math.max(...this.prices.map(p => parseFloat(p.price)))
  }

  /**
   * Calculate average price
   */
  calculateAverage() {
    if (this.prices.length === 0) return 0
    const sum = this.prices.reduce((acc, p) => acc + parseFloat(p.price), 0)
    return sum / this.prices.length
  }

  /**
   * Predict price for next month using enhanced trend analysis
   */
  predictNextMonth() {
    if (this.history.length < 2) return null

    // Enhanced prediction with seasonal factors
    const recent = this.history.slice(-6) // Last 6 months
    const prices = recent.map(p => parseFloat(p.price))
    const dates = recent.map((p, i) => i)

    const n = prices.length
    const sumX = dates.reduce((a, b) => a + b, 0)
    const sumY = prices.reduce((a, b) => a + b, 0)
    const sumXY = dates.reduce((sum, x, i) => sum + x * prices[i], 0)
    const sumXX = dates.reduce((sum, x) => sum + x * x, 0)

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    const intercept = (sumY - slope * sumX) / n

    // Account for festival season (Oct-Nov in India)
    const now = new Date()
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const isFestivalSeason = nextMonth.getMonth() === 9 || nextMonth.getMonth() === 10
    
    let nextMonthPrice = slope * n + intercept
    
    // Apply festival discount if applicable
    if (isFestivalSeason && slope > 0) {
      nextMonthPrice = nextMonthPrice * 0.92 // 8% discount during festivals
    }

    return Math.max(0, nextMonthPrice) // Ensure non-negative
  }

  /**
   * Get prediction with confidence
   */
  getPredictionWithConfidence() {
    const prediction = this.predictNextMonth()
    if (!prediction) return null

    // Calculate confidence based on data quality
    let confidence = 0.7
    if (this.history.length >= 6) confidence = 0.8
    if (this.history.length >= 12) confidence = 0.9

    // Lower confidence if high volatility
    const prices = this.history.map(p => parseFloat(p.price))
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length
    const variance = prices.reduce((sum, p) => sum + Math.pow(p - avg, 2), 0) / prices.length
    const volatility = Math.sqrt(variance) / avg
    
    if (volatility > 0.2) confidence *= 0.8 // Lower confidence for volatile products

    return {
      predicted_price: prediction,
      confidence_score: Math.max(0.5, Math.min(0.95, confidence))
    }
  }

  /**
   * Determine if user should buy now
   */
  shouldBuyNow() {
    if (this.prices.length === 0 || this.history.length < 2) {
      return { recommendation: 'neutral', message: 'Insufficient data' }
    }

    const currentLow = this.getLowestPrice()
    const avg = this.calculateAverage()
    const predicted = this.predictNextMonth()
    const recentTrend = this.getPriceTrend()

    // Decision logic
    if (currentLow < avg * 0.9 && recentTrend === 'decreasing') {
      return {
        recommendation: 'buy',
        message: 'Great time to buy! Price is below average and trending down.',
        confidence: 'high'
      }
    } else if (currentLow < avg * 0.95) {
      return {
        recommendation: 'good',
        message: 'Good time to buy. Price is below average.',
        confidence: 'medium'
      }
    } else if (predicted && currentLow > predicted * 1.1) {
      return {
        recommendation: 'wait',
        message: 'Consider waiting. Price may drop soon.',
        confidence: 'medium'
      }
    } else {
      return {
        recommendation: 'neutral',
        message: 'Price is average. Monitor for better deals.',
        confidence: 'low'
      }
    }
  }

  /**
   * Get price trend (increasing, decreasing, stable)
   */
  getPriceTrend() {
    if (this.history.length < 2) return 'stable'
    
    const recent = this.history.slice(-3)
    const prices = recent.map(p => parseFloat(p.price))
    
    const first = prices[0]
    const last = prices[prices.length - 1]
    const change = ((last - first) / first) * 100

    if (change > 5) return 'increasing'
    if (change < -5) return 'decreasing'
    return 'stable'
  }

  /**
   * Calculate EMI breakdown (Indian interest rates: 15% default)
   */
  calculateEMI(price, months, interestRate = 15) {
    if (!price || !months || months <= 0) return null

    const principal = parseFloat(price)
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

  /**
   * Recommend if user should take EMI
   */
  recommendEMI(price, userSavings = 0) {
    const emi3 = this.calculateEMI(price, 3)
    const emi6 = this.calculateEMI(price, 6)
    const emi12 = this.calculateEMI(price, 12)

    const recommendations = []

    if (userSavings >= price) {
      recommendations.push({
        option: 'cash',
        message: 'You have enough savings. Consider paying cash to avoid interest.',
        savings: price - userSavings
      })
    }

    if (price < 10000) {
      recommendations.push({
        option: 'cash',
        message: 'Price is low. Paying cash avoids interest charges.',
        emi: null
      })
    } else if (price >= 10000 && price < 50000) {
      recommendations.push({
        option: 'emi6',
        message: '6-month EMI is recommended for this price range.',
        emi: emi6
      })
    } else if (price >= 50000 && price < 100000) {
      const emi9 = this.calculateEMI(price, 9)
      recommendations.push({
        option: 'emi9',
        message: '9-month EMI is ideal for this purchase.',
        emi: emi9
      })
    } else {
      recommendations.push({
        option: 'emi12',
        message: '12-month EMI can help manage this large purchase.',
        emi: emi12
      })
    }

    return {
      recommendations,
      emiOptions: { emi3, emi6, emi12 }
    }
  }

  /**
   * Set price history for analysis
   */
  setHistory(historyData) {
    this.history = historyData || []
  }
}

