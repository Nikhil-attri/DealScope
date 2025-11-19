# DealScope Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

Or use the convenience script:
```bash
npm run install:all
```

### 2. Setup Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor
3. Copy and paste the contents of `database/schema.sql`
4. Run the SQL to create all tables

### 3. Configure Environment Variables

#### Frontend (`frontend/.env`)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Get these from: Supabase Dashboard → Settings → API

#### Backend (`backend/.env`)
```env
PORT=5000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-role-key
```

Get service key from: Supabase Dashboard → Settings → API → service_role key

### 4. Run the Application

From the root directory:
```bash
npm run dev
```

This will start:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

Or run separately:
```bash
# Terminal 1 - Frontend
cd frontend
npm run dev

# Terminal 2 - Backend
cd backend
npm run dev
```

## Testing the Application

### 1. Test Home Page
- Navigate to http://localhost:3000
- Try searching for a product
- Test the image upload feature
- Click on category buttons

### 2. Test Comparison Page
- Search for a product or navigate to `/compare/mock-product-123`
- View vendor cards
- Test sorting and filtering
- Check the sidebar with price history and AI insights

### 3. Test Dashboard
- Navigate to `/dashboard`
- View saved products, alerts, and search history tabs

### 4. Test API Endpoints
- Health check: http://localhost:5000/api/health
- Search products: http://localhost:5000/api/products/search?q=iphone

## Adding Mock Data

To test with real data, you can insert mock products and prices into Supabase:

```sql
-- Insert a test product
INSERT INTO products (name, category, image_url, specifications)
VALUES (
  'iPhone 15 Pro Max 256GB',
  'Electronics',
  'https://via.placeholder.com/400x400',
  '{"Display": "6.7 Super Retina XDR", "Storage": "256GB"}'::jsonb
);

-- Insert prices (replace product_id with actual ID from above)
INSERT INTO prices (product_id, vendor_name, price, rating, shipping_cost, delivery_days, product_url)
VALUES
  ('your-product-id', 'Amazon', 1199.99, 4.5, 0, 2, 'https://amazon.com'),
  ('your-product-id', 'Best Buy', 1149.99, 4.7, 0, 1, 'https://bestbuy.com'),
  ('your-product-id', 'Walmart', 1229.99, 4.3, 5.99, 3, 'https://walmart.com');
```

## Troubleshooting

### Frontend not loading
- Check if Vite is running on port 3000
- Verify environment variables are set correctly
- Check browser console for errors

### Backend not responding
- Verify Express server is running on port 5000
- Check backend/.env file exists and has correct values
- Verify Supabase credentials are correct

### Database errors
- Ensure Supabase project is active
- Verify all tables are created (check Supabase Table Editor)
- Check RLS (Row Level Security) policies if using authentication

### CORS errors
- Backend has CORS enabled for all origins (development)
- For production, configure CORS to allow only your frontend domain

## Production Deployment

### Frontend (Vercel)
1. Connect your GitHub repository to Vercel
2. Set build command: `cd frontend && npm run build`
3. Set output directory: `frontend/dist`
4. Add environment variables in Vercel dashboard

### Backend (Render/Railway)
1. Connect your repository
2. Set start command: `cd backend && npm start`
3. Add environment variables
4. Ensure PORT is set correctly

### Database
- Supabase is already cloud-hosted
- No additional deployment needed
- Consider enabling backups in production

## Next Steps

1. **Implement Authentication**: Add Supabase Auth for user login/signup
2. **Web Scraping**: Integrate actual price scraping from vendor websites
3. **Image Recognition**: Connect to Google Vision API or TensorFlow.js
4. **Real-time Updates**: Use Supabase real-time subscriptions for live price updates
5. **Email Notifications**: Set up email service for price alerts
6. **Advanced AI**: Implement more sophisticated ML models for predictions

## Support

For issues or questions, check:
- README.md for project overview
- Supabase documentation: https://supabase.com/docs
- React documentation: https://react.dev
- Express documentation: https://expressjs.com

