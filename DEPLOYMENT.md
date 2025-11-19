# DealScope - Deployment Guide

## 🚀 Hosting Your Website

This guide will help you deploy DealScope to the web using GitHub and free hosting services.

## 📋 Prerequisites

1. GitHub account (free)
2. Supabase account (free tier available)
3. Vercel account (free) OR Netlify account (free) OR Render account (free)

---

## 🎯 Deployment Strategy

### Frontend: Vercel/Netlify (Recommended)
- **Vercel**: Best for React apps, automatic deployments from GitHub
- **Netlify**: Great alternative, also supports React
- **GitHub Pages**: Free but requires build step

### Backend: Render/Railway (Recommended)
- **Render**: Free tier available, easy setup
- **Railway**: Free tier available, simple deployment
- **Vercel Serverless**: Can host Express.js as serverless functions

---

## 📦 Step 1: Push Code to GitHub

### 1.1 Create GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the **"+"** icon → **"New repository"**
3. Name it: `dealscope` (or any name you prefer)
4. Make it **Public** (required for free hosting)
5. **Don't** initialize with README (we already have one)
6. Click **"Create repository"**

### 1.2 Push Your Code

Open terminal in your project folder and run:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - DealScope price comparison app"

# Add GitHub remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/dealscope.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**Note**: Make sure `.env` files are in `.gitignore` (they should be already)

---

## 🌐 Step 2: Deploy Frontend to Vercel

### 2.1 Setup Vercel

1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub (recommended)
3. Click **"Add New Project"**
4. Import your `dealscope` repository
5. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 2.2 Add Environment Variables

In Vercel project settings → Environment Variables, add:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2.3 Deploy

Click **"Deploy"** - Vercel will automatically:
- Build your React app
- Deploy it
- Give you a URL like: `https://dealscope.vercel.app`

---

## 🔧 Step 3: Deploy Backend to Render

### 3.1 Setup Render

1. Go to [render.com](https://render.com)
2. Sign up with GitHub
3. Click **"New +"** → **"Web Service"**
4. Connect your GitHub repository
5. Configure:
   - **Name**: `dealscope-backend`
   - **Region**: Choose closest to India (e.g., Singapore)
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

### 3.2 Add Environment Variables

In Render dashboard → Environment, add:

```
PORT=10000
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key
```

### 3.3 Deploy

Click **"Create Web Service"** - Render will:
- Build your backend
- Deploy it
- Give you a URL like: `https://dealscope-backend.onrender.com`

---

## 🔗 Step 4: Connect Frontend to Backend

### 4.1 Update Frontend API URL

In Vercel project settings → Environment Variables, add:

```
VITE_API_URL=https://dealscope-backend.onrender.com
```

### 4.2 Update Frontend Code

Update `frontend/vite.config.js`:

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: import.meta.env.VITE_API_URL || 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
})
```

Or update all fetch calls to use the API URL:

```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
fetch(`${API_URL}/api/products/search?q=...`)
```

### 4.3 Redeploy

- Vercel will auto-redeploy when you push changes
- Or manually trigger redeploy in Vercel dashboard

---

## 🗄️ Step 5: Setup Supabase (If Not Done)

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Go to **SQL Editor**
4. Copy contents of `database/schema.sql`
5. Paste and run
6. Get API keys from **Settings → API**

---

## 📝 Alternative: Deploy to Netlify

### Frontend on Netlify

1. Go to [netlify.com](https://netlify.com)
2. Sign up with GitHub
3. Click **"Add new site"** → **"Import an existing project"**
4. Select your repository
5. Configure:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/dist`
6. Add environment variables (same as Vercel)
7. Deploy!

---

## 🚂 Alternative: Deploy Backend to Railway

1. Go to [railway.app](https://railway.app)
2. Sign up with GitHub
3. Click **"New Project"** → **"Deploy from GitHub repo"**
4. Select your repository
5. Configure:
   - **Root Directory**: `backend`
   - **Start Command**: `npm start`
6. Add environment variables
7. Deploy!

---

## ✅ Step 6: Update CORS Settings

In your backend (Render/Railway), make sure CORS allows your frontend domain:

```javascript
// backend/server.js
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://your-frontend.vercel.app',
    'https://your-frontend.netlify.app'
  ],
  credentials: true
}))
```

Or for development, you can use:
```javascript
app.use(cors()) // Allows all origins (OK for demo)
```

---

## 🔄 Step 7: Continuous Deployment

Both Vercel and Render automatically deploy when you push to GitHub:

```bash
# Make changes
git add .
git commit -m "Update features"
git push origin main

# Vercel and Render will auto-deploy!
```

---

## 📊 Step 8: Monitor Your Deployment

### Vercel
- Dashboard shows build logs
- View analytics and performance
- Check deployment status

### Render
- Dashboard shows logs
- Monitor uptime
- View metrics

---

## 🐛 Troubleshooting

### Frontend Not Loading
- Check Vercel/Netlify build logs
- Verify environment variables are set
- Check browser console for errors

### Backend Not Responding
- Check Render/Railway logs
- Verify environment variables
- Test API endpoint: `https://your-backend.onrender.com/api/health`

### CORS Errors
- Update CORS settings in backend
- Add frontend URL to allowed origins

### Environment Variables Not Working
- Make sure variables are set in hosting platform
- Redeploy after adding variables
- Check variable names match exactly

---

## 🎉 Your Website URLs

After deployment, you'll have:

- **Frontend**: `https://dealscope.vercel.app`
- **Backend**: `https://dealscope-backend.onrender.com`
- **API Health**: `https://dealscope-backend.onrender.com/api/health`

---

## 💡 Pro Tips

1. **Custom Domain**: Both Vercel and Render support custom domains
2. **Free SSL**: Automatic HTTPS certificates
3. **Auto Deploy**: Push to GitHub = auto deploy
4. **Rollback**: Easy to rollback to previous versions
5. **Analytics**: Built-in analytics on Vercel

---

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Render Documentation](https://render.com/docs)
- [Netlify Documentation](https://docs.netlify.com)
- [Railway Documentation](https://docs.railway.app)

---

## 🆘 Need Help?

1. Check deployment logs in hosting platform
2. Verify all environment variables are set
3. Test API endpoints directly
4. Check browser console for frontend errors
5. Review this guide step by step

---

**Congratulations! Your DealScope app is now live on the web! 🎊**

