# 🚀 Quick Deployment Guide - DealScope

## Fastest Way to Deploy (5 Minutes)

### Option 1: Vercel (Frontend) + Render (Backend) ⭐ Recommended

#### Frontend (Vercel)
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → Sign up with GitHub
3. Click "Add New Project" → Import your repo
4. Settings:
   - Root Directory: `frontend`
   - Build: `npm run build`
   - Output: `dist`
5. Add env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
6. Deploy! ✅

#### Backend (Render)
1. Go to [render.com](https://render.com) → Sign up with GitHub
2. "New +" → "Web Service" → Connect repo
3. Settings:
   - Root Directory: `backend`
   - Build: `npm install`
   - Start: `npm start`
4. Add env vars: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`
5. Deploy! ✅

### Option 2: All-in-One (Netlify)

#### Frontend Only (No Backend Needed for Demo)
1. Push to GitHub
2. Go to [netlify.com](https://netlify.com) → Sign up
3. "Add new site" → Import from GitHub
4. Settings:
   - Base: `frontend`
   - Build: `npm run build`
   - Publish: `frontend/dist`
5. Deploy! ✅

**Note**: For full functionality, you still need backend on Render/Railway.

---

## 📝 GitHub Push Commands

```bash
# If first time
git init
git add .
git commit -m "DealScope - Ready to deploy"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dealscope.git
git push -u origin main

# For updates
git add .
git commit -m "Update"
git push
```

---

## 🔑 Environment Variables Checklist

### Frontend (.env)
```
VITE_SUPABASE_URL=your_url
VITE_SUPABASE_ANON_KEY=your_key
```

### Backend (.env)
```
PORT=10000
SUPABASE_URL=your_url
SUPABASE_ANON_KEY=your_key
SUPABASE_SERVICE_KEY=your_service_key
```

---

## ✅ After Deployment

1. Test frontend: `https://your-app.vercel.app`
2. Test backend: `https://your-backend.onrender.com/api/health`
3. Update frontend to use backend URL
4. Done! 🎉

---

**Need detailed steps? See `DEPLOYMENT.md`**

