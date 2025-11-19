/**
 * ES6 Class: SearchManager
 * Handles search logic and auto-suggestions
 */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export class SearchManager {
  constructor() {
    this.searchHistory = []
    this.suggestions = []
    this.debounceTimer = null
  }

  /**
   * Perform search with debouncing
   */
  async search(query, callback) {
    // Clear previous timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
    }

    // Set new timer for debouncing
    this.debounceTimer = setTimeout(async () => {
      if (!query || query.trim().length < 2) {
        this.suggestions = []
        if (callback) callback([])
        return
      }

      try {
        const response = await fetch(`${API_BASE}/api/products/search?q=${encodeURIComponent(query)}`)
        if (!response.ok) throw new Error('Search failed')
        const data = await response.json()
        this.suggestions = data.products || []
        if (callback) callback(this.suggestions)
      } catch (error) {
        console.error('Search error:', error)
        this.suggestions = []
        if (callback) callback([])
      }
    }, 300) // 300ms debounce
  }

  /**
   * Add search to history
   */
  addToHistory(query) {
    if (query && query.trim()) {
      this.searchHistory.unshift(query.trim())
      // Keep only last 10 searches
      if (this.searchHistory.length > 10) {
        this.searchHistory = this.searchHistory.slice(0, 10)
      }
    }
  }

  /**
   * Get search history
   */
  getHistory() {
    return this.searchHistory
  }

  /**
   * Clear search history
   */
  clearHistory() {
    this.searchHistory = []
  }
}

