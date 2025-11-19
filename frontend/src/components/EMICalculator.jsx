import { useState } from 'react'
import { Calculator } from 'lucide-react'

export default function EMICalculator({ priceAnalyzer, lowestPrice }) {
  const [selectedPrice, setSelectedPrice] = useState(lowestPrice)
  const [selectedMonths, setSelectedMonths] = useState(6)
  const [recommendation, setRecommendation] = useState(null)

  const calculateEMI = () => {
    if (!priceAnalyzer) return null
    return priceAnalyzer.calculateEMI(selectedPrice, selectedMonths)
  }

  const getRecommendation = async () => {
    try {
      const response = await fetch('/api/ai/recommend-emi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price: selectedPrice,
          user_savings: 0 // In production, get from user profile
        })
      })
      if (response.ok) {
        const data = await response.json()
        setRecommendation(data)
      }
    } catch (error) {
      console.error('Error fetching EMI recommendation:', error)
    }
  }

  const emiData = calculateEMI()
  const emiOptions = priceAnalyzer ? {
    emi3: priceAnalyzer.calculateEMI(selectedPrice, 3),
    emi6: priceAnalyzer.calculateEMI(selectedPrice, 6),
    emi12: priceAnalyzer.calculateEMI(selectedPrice, 12)
  } : null

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center space-x-2 mb-4">
        <Calculator className="w-5 h-5 text-primary" />
        <h3 className="text-xl font-bold text-gray-900">EMI Calculator</h3>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Product Price
          </label>
          <input
            type="number"
            value={selectedPrice}
            onChange={(e) => setSelectedPrice(parseFloat(e.target.value) || 0)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            EMI Tenure
          </label>
          <select
            value={selectedMonths}
            onChange={(e) => setSelectedMonths(parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value={3}>3 Months</option>
            <option value={6}>6 Months</option>
            <option value={9}>9 Months</option>
            <option value={12}>12 Months</option>
          </select>
        </div>

        {emiData && (
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Monthly EMI:</span>
              <span className="font-bold text-primary text-lg">
                ₹{Math.round(emiData.emi).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Amount:</span>
              <span className="font-semibold">₹{Math.round(emiData.totalAmount).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total Interest:</span>
              <span className="font-semibold text-danger">
                ₹{Math.round(emiData.totalInterest).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        )}

        <button
          onClick={getRecommendation}
          className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Get AI Recommendation
        </button>

        {recommendation && (
          <div className="bg-blue-50 border border-primary rounded-lg p-4">
            <p className="text-sm font-semibold text-primary mb-2">
              {recommendation.message}
            </p>
            {recommendation.recommendation === 'cash' && (
              <p className="text-xs text-gray-600">
                Paying cash saves you ₹{Math.round(emiOptions?.emi6?.totalInterest || 0).toLocaleString('en-IN')} in interest
              </p>
            )}
          </div>
        )}

        {emiOptions && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-gray-700">Quick Comparison:</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="font-semibold">3M</div>
                <div className="text-primary">₹{Math.round(emiOptions.emi3.emi).toLocaleString('en-IN')}</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="font-semibold">6M</div>
                <div className="text-primary">₹{Math.round(emiOptions.emi6.emi).toLocaleString('en-IN')}</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="font-semibold">12M</div>
                <div className="text-primary">₹{Math.round(emiOptions.emi12.emi).toLocaleString('en-IN')}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

