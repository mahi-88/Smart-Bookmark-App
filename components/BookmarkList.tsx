'use client'

import { useState } from 'react'
import type { Database } from '@/lib/database.types'

type Bookmark = Database['public']['Tables']['bookmarks']['Row']

type BookmarkListProps = {
  bookmarks: Bookmark[]
  onDelete: (id: string) => Promise<void>
  loading: boolean
  fetchError?: string | null
  deleteError?: string | null
  onDismissDeleteError?: () => void
}

export default function BookmarkList({
  bookmarks,
  onDelete,
  loading,
  fetchError = null,
  deleteError = null,
  onDismissDeleteError,
}: BookmarkListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this bookmark?')) {
      return
    }

    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="bg-card rounded-lg shadow-lg p-8 text-center" role="status" aria-label="Loading bookmarks">
        <div className="text-text-secondary flex items-center justify-center gap-2">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />
          Loading bookmarks…
        </div>
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="bg-card rounded-lg shadow-lg p-8 text-center">
        <p className="text-red-400 mb-2">{fetchError}</p>
        <p className="text-text-secondary text-sm">Refresh the page to try again.</p>
      </div>
    )
  }

  if (bookmarks.length === 0) {
    return (
      <div className="bg-card rounded-lg shadow-lg p-12 text-center">
        <div className="text-text-secondary mb-2 text-lg">No bookmarks yet</div>
        <div className="text-text-secondary text-sm">
          Add your first bookmark using the form above
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card rounded-lg shadow-lg p-6">
      {deleteError && onDismissDeleteError && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-red-500/10 border border-red-500/50 px-4 py-3 text-red-400 text-sm">
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={onDismissDeleteError}
            className="shrink-0 rounded px-2 py-1 hover:bg-red-500/20 transition-colors"
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        </div>
      )}
      <h2 className="text-xl font-semibold text-text-primary mb-4">
        Your Bookmarks ({bookmarks.length})
      </h2>

      <div className="space-y-3">
        {bookmarks.map((bookmark) => (
          <div
            key={bookmark.id}
            className="bg-background rounded-lg p-4 border border-card hover:border-primary/30 transition-colors duration-200"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-text-primary font-medium mb-1 truncate">
                  {bookmark.title}
                </h3>
                <a
                  href={bookmark.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:text-primary-hover text-sm truncate block"
                >
                  {bookmark.url}
                </a>
                <p className="text-text-secondary text-xs mt-2">
                  {new Date(bookmark.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <button
                onClick={() => handleDelete(bookmark.id)}
                disabled={deletingId === bookmark.id}
                className="bg-delete/10 hover:bg-delete/20 text-delete font-medium py-2 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              >
                {deletingId === bookmark.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
