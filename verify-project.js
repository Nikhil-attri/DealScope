#!/usr/bin/env node

/**
 * DealScope Project Verification Script
 * Checks if all required files exist and are properly configured
 */

import { readFileSync, existsSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
}

function checkFile(path, description) {
  const fullPath = join(__dirname, path)
  const exists = existsSync(fullPath)
  
  if (exists) {
    console.log(`${colors.green}✓${colors.reset} ${description}: ${path}`)
    return true
  } else {
    console.log(`${colors.red}✗${colors.reset} ${description}: ${path} ${colors.red}(MISSING)${colors.reset}`)
    return false
  }
}

function checkEnvFile(path, description) {
  const fullPath = join(__dirname, path)
  const examplePath = fullPath + '.example'
  const exists = existsSync(fullPath)
  const exampleExists = existsSync(examplePath)
  
  if (exampleExists) {
    console.log(`${colors.green}✓${colors.reset} ${description} template: ${path}.example`)
  } else {
    console.log(`${colors.red}✗${colors.reset} ${description} template: ${path}.example ${colors.red}(MISSING)${colors.reset}`)
  }
  
  if (exists) {
    // Check if it has placeholder values
    try {
      const content = readFileSync(fullPath, 'utf8')
      if (content.includes('your-project-id') || content.includes('your-anon-key')) {
        console.log(`${colors.yellow}⚠${colors.reset} ${description}: ${path} ${colors.yellow}(needs configuration)${colors.reset}`)
      } else {
        console.log(`${colors.green}✓${colors.reset} ${description}: ${path}`)
      }
    } catch (e) {
      console.log(`${colors.yellow}⚠${colors.reset} ${description}: ${path} ${colors.yellow}(exists but unreadable)${colors.reset}`)
    }
  } else {
    console.log(`${colors.yellow}⚠${colors.reset} ${description}: ${path} ${colors.yellow}(not created - copy from .env.example)${colors.reset}`)
  }
  
  return exampleExists
}

console.log(`${colors.blue}=== DealScope Project Verification ===${colors.reset}\n`)

let allGood = true

// Root files
console.log(`${colors.blue}Root Files:${colors.reset}`)
allGood &= checkFile('package.json', 'Root package.json')
allGood &= checkFile('.gitignore', '.gitignore')
allGood &= checkFile('README.md', 'README')
allGood &= checkFile('SETUP.md', 'Setup guide')
allGood &= checkFile('PROJECT_CHECKLIST.md', 'Project checklist')
console.log()

// Frontend files
console.log(`${colors.blue}Frontend Configuration:${colors.reset}`)
allGood &= checkFile('frontend/package.json', 'Frontend package.json')
allGood &= checkFile('frontend/vite.config.js', 'Vite config')
allGood &= checkFile('frontend/tailwind.config.js', 'Tailwind config')
allGood &= checkFile('frontend/postcss.config.js', 'PostCSS config')
allGood &= checkFile('frontend/index.html', 'HTML entry')
checkEnvFile('frontend/.env', 'Frontend environment')
console.log()

// Frontend source
console.log(`${colors.blue}Frontend Source Files:${colors.reset}`)
allGood &= checkFile('frontend/src/main.jsx', 'React entry point')
allGood &= checkFile('frontend/src/App.jsx', 'App component')
allGood &= checkFile('frontend/src/index.css', 'Global styles')
allGood &= checkFile('frontend/src/lib/supabase.js', 'Supabase client')
console.log()

// Frontend pages
console.log(`${colors.blue}Frontend Pages:${colors.reset}`)
allGood &= checkFile('frontend/src/pages/Home.jsx', 'Home page')
allGood &= checkFile('frontend/src/pages/Compare.jsx', 'Compare page')
allGood &= checkFile('frontend/src/pages/Dashboard.jsx', 'Dashboard page')
allGood &= checkFile('frontend/src/pages/About.jsx', 'About page')
console.log()

// Frontend components
console.log(`${colors.blue}Frontend Components:${colors.reset}`)
allGood &= checkFile('frontend/src/components/Header.jsx', 'Header')
allGood &= checkFile('frontend/src/components/Footer.jsx', 'Footer')
allGood &= checkFile('frontend/src/components/PriceHistoryChart.jsx', 'Price chart')
allGood &= checkFile('frontend/src/components/AIInsights.jsx', 'AI insights')
allGood &= checkFile('frontend/src/components/EMICalculator.jsx', 'EMI calculator')
console.log()

// ES6 Classes
console.log(`${colors.blue}ES6 Classes:${colors.reset}`)
allGood &= checkFile('frontend/src/classes/ProductManager.js', 'ProductManager')
allGood &= checkFile('frontend/src/classes/PriceAnalyzer.js', 'PriceAnalyzer')
allGood &= checkFile('frontend/src/classes/SearchManager.js', 'SearchManager')
console.log()

// Backend files
console.log(`${colors.blue}Backend Configuration:${colors.reset}`)
allGood &= checkFile('backend/package.json', 'Backend package.json')
allGood &= checkFile('backend/server.js', 'Express server')
checkEnvFile('backend/.env', 'Backend environment')
console.log()

// Backend routes
console.log(`${colors.blue}Backend Routes:${colors.reset}`)
allGood &= checkFile('backend/routes/products.js', 'Products route')
allGood &= checkFile('backend/routes/prices.js', 'Prices route')
allGood &= checkFile('backend/routes/users.js', 'Users route')
allGood &= checkFile('backend/routes/alerts.js', 'Alerts route')
allGood &= checkFile('backend/routes/ai.js', 'AI route')
console.log()

// Database
console.log(`${colors.blue}Database:${colors.reset}`)
allGood &= checkFile('database/schema.sql', 'Database schema')
console.log()

// Summary
console.log(`${colors.blue}=== Summary ===${colors.reset}`)
if (allGood) {
  console.log(`${colors.green}✓ All required files are present!${colors.reset}`)
  console.log(`${colors.yellow}⚠ Remember to:${colors.reset}`)
  console.log(`  1. Copy .env.example to .env in both frontend and backend`)
  console.log(`  2. Configure Supabase credentials in .env files`)
  console.log(`  3. Run 'npm run install:all' to install dependencies`)
  console.log(`  4. Run 'npm run dev' to start the application`)
} else {
  console.log(`${colors.red}✗ Some files are missing. Please check above.${colors.reset}`)
}

process.exit(allGood ? 0 : 1)

