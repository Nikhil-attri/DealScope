import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Minus, Clock } from 'lucide-react'

export default function AIInsights({ productId, priceAnalyzer }) {
  const [insights, setInsights] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const response = await fetch(`/api/ai/best-time-to-buy/${productId}`)
        if (response.ok) {
          const data = await response.json()
          setInsights(data)
        } else {
          // Fallback to local analysis
          const recommendation = priceAnalyzer.shouldBuyNow()
          setInsights({
            recommendation: recommendation.recommendation,
            message: recommendation.message,
            trend: priceAnalyzer.getPriceTrend()
          })
        }
      } catch (error) {
        // Silently fallback to local analysis for demo products
        if (priceAnalyzer) {
          const recommendation = priceAnalyzer.shouldBuyNow()
          setInsights({
            recommendation: recommendation.recommendation,
            message: recommendation.message,
            trend: priceAnalyzer.getPriceTrend()
          })
        }
      } finally {
        setLoading(false)
      }
    }

    if (priceAnalyzer) {
      fetchInsights()
    }
  }, [productId, priceAnalyzer])

  const getRecommendationColor = (rec) => {
    switch (rec) {
      case 'buy':
        return 'bg-success text-white'
      case 'good':
        return 'bg-warning text-white'
      case 'wait':
        return 'bg-danger text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-5 h-5" />
      case 'decreasing':
        return <TrendingDown className="w-5 h-5" />
      default:
        return <Minus className="w-5 h-5" />
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
        </div>
      </div>
    )
  }

  if (!insights) return null

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-bold mb-4 text-gray-900">AI Insights</h3>
      
      <div className={`p-4 rounded-lg mb-4 ${getRecommendationColor(insights.recommendation)}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5" />
            <span className="font-semibold">Best Time to Buy</span>
          </div>
          {insights.confidence && (
            <span className="text-xs bg-white/20 px-2 py-1 rounded">
              {insights.confidence} confidence
            </span>
          )}
        </div>
        <p className="text-sm mb-2">{insights.message}</p>
        {insights.detailedMessage && (
          <p className="text-xs opacity-90 mt-2">{insights.detailedMessage}</p>
        )}
      </div>

      {insights.bestBuyWindow && (
        <div className="bg-blue-50 p-3 rounded-lg mb-4">
          <div className="text-sm font-semibold text-blue-900 mb-1">Best Buy Window</div>
          <div className="text-sm text-blue-700">{insights.bestBuyWindow}</div>
        </div>
      )}

      {insights.factors && insights.factors.length > 0 && (
        <div className="mb-4">
          <div className="text-sm font-semibold text-gray-700 mb-2">Key Factors:</div>
          <ul className="space-y-1">
            {insights.factors.map((factor, idx) => (
              <li key={idx} className="text-xs text-gray-600 flex items-start">
                <span className="text-primary mr-2">•</span>
                <span>{factor}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {insights.trend && (
        <div className="flex items-center space-x-2 text-gray-700 mb-4">
          <span className="font-semibold">Price Trend:</span>
          <div className="flex items-center space-x-1">
            {getTrendIcon(insights.trend)}
            <span className="capitalize">{insights.trend}</span>
            {insights.trendPercentage && (
              <span className="text-xs text-gray-500">
                ({insights.trendPercentage > 0 ? '+' : ''}{insights.trendPercentage}%)
              </span>
            )}
          </div>
        </div>
      )}

      {insights.historicalLow && insights.historicalHigh && (
        <div className="mt-4 pt-4 border-t border-gray-200 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Historical Low:</span>
            <span className="font-semibold text-success">₹{Math.round(insights.historicalLow).toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Historical High:</span>
            <span className="font-semibold text-danger">₹{Math.round(insights.historicalHigh).toLocaleString('en-IN')}</span>
          </div>
          {insights.currentLow && insights.averagePrice && (
            <>
              <div className="flex justify-between">
                <span className="text-gray-600">Current Low:</span>
                <span className="font-semibold text-primary">₹{Math.round(insights.currentLow).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Average Price:</span>
                <span className="font-semibold">₹{Math.round(insights.averagePrice).toLocaleString('en-IN')}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

