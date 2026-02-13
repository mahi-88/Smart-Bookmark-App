'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import type { Database } from '@/lib/database.types'

type Bookmark = Database['public']['Tables']['bookmarks']['Row']

type BookmarkFormProps = {
  onAddOptimistic: (temp: {
    id: string
    user_id: string
    title: string
    url: string
    created_at: string
  }) => void
  onConfirm: (real: Bookmark, tempId: string | null) => void
  onAddError: (tempId: string) => void
}

export default function BookmarkForm({
  onAddOptimistic,
  onConfirm,
  onAddError,
}: BookmarkFormProps) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [inserting, setInserting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const validateUrl = (urlString: string): boolean => {
    try {
      const urlObj = new URL(urlString)
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:'
    } catch {
      return false
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!title.trim()) {
      setError('Title is required')
      return
    }

    if (!url.trim()) {
      setError('URL is required')
      return
    }

    if (!validateUrl(url)) {
      setError('Please enter a valid URL (must start with http:// or https://)')
      return
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError('You must be logged in to add bookmarks')
      return
    }

    const tempId = `temp-${Date.now()}`
    const trimmedTitle = title.trim()
    const trimmedUrl = url.trim()

    onAddOptimistic({
      id: tempId,
      user_id: user.id,
      title: trimmedTitle,
      url: trimmedUrl,
      created_at: new Date().toISOString(),
    })
    setInserting(true)

    try {
      const { data: inserted, error: insertError } = await supabase
        .from('bookmarks')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Supabase generic inference with custom Database type
        .insert({ title: trimmedTitle, url: trimmedUrl, user_id: user.id } as any)
        .select()
        .single()

      if (insertError) {
        onAddError(tempId)
        setError('Failed to add bookmark. Please try again.')
        setInserting(false)
        return
      }

      if (inserted) {
        onConfirm(inserted as Bookmark, tempId)
        setTitle('')
        setUrl('')
      }
    } catch {
      onAddError(tempId)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setInserting(false)
    }
  }

  return (
    <div className="bg-card rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-semibold text-text-primary mb-4">
        Add New Bookmark
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-text-secondary mb-2"
          >
            Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter bookmark title"
            className="w-full bg-background border border-card rounded-lg px-4 py-2 text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            disabled={inserting}
          />
        </div>

        <div>
          <label
            htmlFor="url"
            className="block text-sm font-medium text-text-secondary mb-2"
          >
            URL
          </label>
          <input
            id="url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="w-full bg-background border border-card rounded-lg px-4 py-2 text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            disabled={inserting}
          />
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg px-4 py-2 text-red-400 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={inserting}
          className="w-full bg-primary hover:bg-primary-hover text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {inserting ? 'Adding...' : 'Add Bookmark'}
        </button>
      </form>
    </div>
  )
}
