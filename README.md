# DealScope - Smart Price Comparison Web App

DealScope is a comprehensive price comparison web application that helps users find the best deals across multiple shopping platforms with AI-powered insights and price predictions.

## 🚀 Features

### Core Features
- **Product Search**: Text-based search with auto-suggestions and image upload for AI product recognition
- **Multi-Platform Price Comparison**: Compare prices, shipping costs, ratings, and delivery times across vendors
- **Price History**: 12-month price trend visualization with interactive charts
- **AI-Powered Insights**: 
  - Price predictions for next 2 months
  - Best time to buy recommendations
  - Price trend analysis
- **Smart Alerts**: Set target prices and get notified when prices drop
- **EMI Calculator**: Calculate and compare EMI options with AI recommendations
- **User Dashboard**: Save products, manage alerts, and view search history

## 🛠️ Technology Stack

### Frontend
- **React.js** with Vite
- **React Router v6** for navigation
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Lucide React** for icons
- **React Dropzone** for image uploads

### Backend
- **Node.js** with Express.js
- **Supabase** (PostgreSQL) for database
- **Supabase Auth** for authentication

### ES6 Classes
- `ProductManager`: Handles product data operations
- `PriceAnalyzer`: Analyzes price trends and provides recommendations
- `SearchManager`: Manages search logic with debouncing

## 📁 Project Structure

```
DealScope/
├── frontend/
│   ├── src/
│   │   ├── classes/          # ES6 Classes
│   │   │   ├── ProductManager.js
│   │   │   ├── PriceAnalyzer.js
│   │   │   └── SearchManager.js
│   │   ├── components/        # React Components
│   │   │   ├── Header.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── PriceHistoryChart.jsx
│   │   │   ├── AIInsights.jsx
│   │   │   └── EMICalculator.jsx
│   │   ├── pages/            # Page Components
│   │   │   ├── Home.jsx
│   │   │   ├── Compare.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── About.jsx
│   │   ├── lib/
│   │   │   └── supabase.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── backend/
│   ├── routes/
│   │   ├── products.js
│   │   ├── prices.js
│   │   ├── users.js
│   │   ├── alerts.js
│   │   └── ai.js
│   ├── server.js
│   └── package.json
├── database/
│   └── schema.sql
└── README.md
```

## 🗄️ Database Schema

The application uses Supabase (PostgreSQL) with the following tables:

- `products`: Product information
- `prices`: Time-series price data from vendors
- `saved_products`: User's saved products
- `price_alerts`: Price alert configurations
- `search_history`: User search history
- `price_predictions`: AI-generated price predictions

See `database/schema.sql` for complete schema definition.

## 🚦 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd DealScope
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Setup environment variables**

   Create `frontend/.env`:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

   Create `backend/.env`:
   ```env
   PORT=5000
   SUPABASE_URL=your_supabase_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_KEY=your_supabase_service_key
   ```

4. **Setup database**
   - Create a new Supabase project
   - Run the SQL schema from `database/schema.sql` in your Supabase SQL editor

5. **Run the application**
   ```bash
   npm run dev
   ```

   This will start both frontend (http://localhost:3000) and backend (http://localhost:5000)

## 📄 Pages

### Home Page (`/`)
- Product search with auto-suggestions
- Image upload for AI product recognition
- Quick category buttons
- Features showcase
- Recent searches

### Comparison Page (`/compare/:productId`)
- Product overview with image
- Vendor comparison cards
- Sorting and filtering options
- Price history chart
- AI insights panel
- EMI calculator
- Product specifications

### Dashboard (`/dashboard`)
- Saved products management
- Active price alerts
- Search history

### About Page (`/about`)
- Project information
- How it works guide
- Contact information

## 🎨 Design Features

- **Responsive Design**: Mobile-first approach with breakpoints for tablet and desktop
- **Color Scheme**: 
  - Primary: Blue (#2563eb)
  - Success: Green (#10b981)
  - Warning: Amber (#f59e0b)
  - Danger: Red (#ef4444)
- **Accessibility**: Semantic HTML, ARIA labels, keyboard navigation

## 🔌 API Endpoints

### Products
- `GET /api/products/search?q=query` - Search products
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Prices
- `GET /api/prices/:productId` - Get current prices
- `GET /api/prices/:productId/history` - Get price history
- `POST /api/prices/scrape` - Add new price data

### User
- `GET /api/user/saved-products` - Get saved products
- `POST /api/user/saved-products` - Save product
- `DELETE /api/user/saved-products/:id` - Remove saved product
- `GET /api/user/search-history` - Get search history
- `POST /api/user/search-history` - Save search

### Alerts
- `GET /api/alerts` - Get user alerts
- `POST /api/alerts` - Create alert
- `PUT /api/alerts/:id` - Update alert
- `DELETE /api/alerts/:id` - Delete alert

### AI
- `GET /api/ai/predict/:productId` - Get price predictions
- `GET /api/ai/best-time-to-buy/:productId` - Get buying recommendation
- `POST /api/ai/recommend-emi` - Get EMI recommendation

## ✅ IWP Requirements Checklist

- ✅ React.js UI with functional components
- ✅ 2+ ES6 Classes (ProductManager, PriceAnalyzer, SearchManager)
- ✅ Object-Oriented JavaScript
- ✅ Callback/custom events (price update notifications)
- ✅ Multiple user events (click, submit, input, scroll)
- ✅ fetch() for backend communication
- ✅ Node.js + Express.js server
- ✅ Supabase (PostgreSQL) database
- ✅ GET, POST, PUT, DELETE operations
- ✅ Semantic HTML
- ✅ CSS classes (Tailwind + custom)
- ✅ classList methods
- ✅ Modular component structure
- ✅ Responsive design
- ✅ Accessibility features

## 🚀 Deployment

### Frontend (Vercel/Netlify)
1. Build the frontend: `cd frontend && npm run build`
2. Deploy the `dist` folder to Vercel or Netlify

### Backend (Render/Railway)
1. Deploy the backend folder to Render or Railway
2. Set environment variables in the hosting platform

### Database
- Supabase is cloud-hosted, no additional deployment needed

## 📝 License

MIT License

## 👥 Contributors

Built as an IWP (Introduction to Web Programming) project.

