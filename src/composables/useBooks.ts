import { ref, computed } from 'vue'
import type { Book } from '@/types/book'

// Auto-discovery di tutti i chunk presenti tramite Vite glob
const chunkModules = import.meta.glob<{ default: Book[] }>('../../data/books/chunk_*.json')

async function loadAllBooks(): Promise<Book[]> {
  const loaders = Object.values(chunkModules)
  const results = await Promise.all(loaders.map((loader) => loader()))
  return results.flatMap((m) => m.default as Book[])
}

// Singleton caricato una sola volta
let _books: Book[] | null = null
let _loading: Promise<Book[]> | null = null

export function useBooks() {
  const books = ref<Book[]>([])
  const loading = ref(false)

  async function ensureLoaded() {
    if (_books) {
      books.value = _books
      return
    }
    if (!_loading) {
      _loading = loadAllBooks()
    }
    loading.value = true
    _books = await _loading
    books.value = _books
    loading.value = false
  }

  function search(query: string): Book[] {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return (_books ?? [])
      .filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }

  function randomBooks(n = 20): Book[] {
    const pool = [...(_books ?? [])]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = pool[i]!; pool[i] = pool[j]!; pool[j] = tmp
    }
    return pool.slice(0, n)
  }

  return { books, loading, ensureLoaded, search, randomBooks }
}
