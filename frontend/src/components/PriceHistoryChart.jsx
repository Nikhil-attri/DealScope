import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart, ReferenceLine } from 'recharts'
import { TrendingUp, TrendingDown, ZoomIn, ZoomOut } from 'lucide-react'

export default function PriceHistoryChart({ history, predictions = [] }) {
  const [zoomLevel, setZoomLevel] = useState(12)
  const [showPredictions, setShowPredictions] = useState(true)

  // Process history data
  const chartData = history.map((item, index) => {
    const date = new Date(item.date + '-01')
    const monthName = date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    return {
      month: monthName,
      monthNum: parseInt(item.date.split('-')[1]),
      price: Math.round(item.price * 100) / 100,
      date: item.date
    }
  })

  // Add predictions to chart data
  const fullData = [...chartData]
  if (showPredictions && predictions.length > 0) {
    predictions.forEach((pred, index) => {
      const lastDate = new Date(chartData[chartData.length - 1].date + '-01')
      lastDate.setMonth(lastDate.getMonth() + index + 1)
      fullData.push({
        month: lastDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        monthNum: lastDate.getMonth() + 1,
        price: Math.round(pred.predicted_price * 100) / 100,
        date: lastDate.toISOString().split('T')[0],
        isPrediction: true,
        confidence: pred.confidence_score
      })
    })
  }

  if (chartData.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="text-gray-600 text-sm">No price history available</div>
      </div>
    )
  }

  const avgPrice = chartData.reduce((sum, item) => sum + item.price, 0) / chartData.length
  const minPrice = Math.min(...chartData.map(item => item.price))
  const maxPrice = Math.max(...chartData.map(item => item.price))

  // Calculate trend
  const firstPrice = chartData[0]?.price || 0
  const lastPrice = chartData[chartData.length - 1]?.price || 0
  const trend = lastPrice > firstPrice ? 'up' : lastPrice < firstPrice ? 'down' : 'stable'
  const trendPercent = firstPrice > 0 ? Math.abs(((lastPrice - firstPrice) / firstPrice) * 100) : 0

  // Get visible data based on zoom
  const visibleData = fullData.slice(-zoomLevel)

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-900">Price History & Predictions</h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowPredictions(!showPredictions)}
            className={`px-3 py-1 text-xs rounded-lg transition-colors ${
              showPredictions 
                ? 'bg-primary text-white' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {showPredictions ? 'Hide' : 'Show'} Predictions
          </button>
          <div className="flex items-center space-x-1 border border-gray-300 rounded-lg">
            <button
              onClick={() => setZoomLevel(Math.max(3, zoomLevel - 3))}
              className="p-1 hover:bg-gray-100"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-sm text-gray-600">{zoomLevel}M</span>
            <button
              onClick={() => setZoomLevel(Math.min(15, zoomLevel + 3))}
              className="p-1 hover:bg-gray-100"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-4 text-sm">
        <div className="bg-blue-50 p-2 rounded">
          <div className="text-xs text-gray-600">Avg Price</div>
          <div className="font-bold text-primary">₹{Math.round(avgPrice).toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-green-50 p-2 rounded">
          <div className="text-xs text-gray-600">Lowest</div>
          <div className="font-bold text-success">₹{Math.round(minPrice).toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-red-50 p-2 rounded">
          <div className="text-xs text-gray-600">Highest</div>
          <div className="font-bold text-danger">₹{Math.round(maxPrice).toLocaleString('en-IN')}</div>
        </div>
        <div className="bg-yellow-50 p-2 rounded">
          <div className="text-xs text-gray-600">Trend</div>
          <div className="font-bold text-warning flex items-center space-x-1">
            {trend === 'up' ? <TrendingUp className="w-4 h-4" /> : 
             trend === 'down' ? <TrendingDown className="w-4 h-4" /> : 
             <span>→</span>}
            <span>{trendPercent.toFixed(1)}%</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={350}>
        <AreaChart data={visibleData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorPrediction" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="month" 
            angle={-45}
            textAnchor="end"
            height={60}
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            label={{ value: 'Price (₹)', angle: -90, position: 'insideLeft' }}
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`}
          />
          <Tooltip 
            formatter={(value, name, props) => {
              if (props.payload.isPrediction) {
                return [
                  `₹${Math.round(value).toLocaleString('en-IN')} (Predicted)`,
                  `Confidence: ${(props.payload.confidence * 100).toFixed(0)}%`
                ]
              }
              return [`₹${Math.round(value).toLocaleString('en-IN')}`, 'Price']
            }}
            labelFormatter={(label) => label}
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '8px'
            }}
          />
          <Legend />
          
          {/* Average price reference line */}
          <ReferenceLine 
            y={avgPrice} 
            stroke="#f59e0b" 
            strokeDasharray="5 5" 
            label={{ value: "Avg", position: "right" }}
          />
          
          {/* Historical prices */}
          <Area
            type="monotone"
            dataKey="price"
            stroke="#2563eb"
            strokeWidth={2}
            fill="url(#colorPrice)"
            name="Historical Price"
            dot={{ r: 4, fill: '#2563eb' }}
            activeDot={{ r: 6 }}
          />
          
          {/* Predictions */}
          {showPredictions && predictions.length > 0 && (
            <Area
              type="monotone"
              dataKey="price"
              stroke="#10b981"
              strokeWidth={2}
              strokeDasharray="5 5"
              fill="url(#colorPrediction)"
              name="Predicted Price"
              dot={{ r: 4, fill: '#10b981' }}
              data={visibleData.filter(d => d.isPrediction)}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>

      {/* Insights */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <div>
            <span className="text-gray-600">Price Range: </span>
            <span className="font-semibold">
              ₹{Math.round(minPrice).toLocaleString('en-IN')} - ₹{Math.round(maxPrice).toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-gray-600">Volatility: </span>
            <span className="font-semibold">
              {((maxPrice - minPrice) / avgPrice * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

