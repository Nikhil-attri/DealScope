import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import productRoutes from './routes/products.js'
import priceRoutes from './routes/prices.js'
import userRoutes from './routes/users.js'
import alertRoutes from './routes/alerts.js'
import aiRoutes from './routes/ai.js'
import searchRoutes from './routes/search.js'
import compareRoutes from './routes/compare.js'

dotenv.config()

const app = express()
const BASE_PORT = parseInt(process.env.PORT || '5000', 10)

app.use(cors())
app.use(express.json())

// Routes
app.use('/api/products', productRoutes)
app.use('/api/prices', priceRoutes)
app.use('/api/user', userRoutes)
app.use('/api/alerts', alertRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/search', searchRoutes)
app.use('/api/compare', compareRoutes)

// Root route
app.get('/', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'DealScope API is running.',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      prices: '/api/prices',
      users: '/api/user',
      alerts: '/api/alerts',
      ai: '/api/ai',
      search: '/api/search'
    }
  })
})

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'DealScope API is running.' })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path })
})

const server = app.listen(BASE_PORT, () => {
  console.log(`Server running on http://localhost:${BASE_PORT}`)
  console.log(`API Health: http://localhost:${BASE_PORT}/api/health`)
})

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`Port ${BASE_PORT} is in use. Please stop the conflicting process or set PORT to a different value.`)
  } else {
    console.error('Server error:', err)
  }
})

