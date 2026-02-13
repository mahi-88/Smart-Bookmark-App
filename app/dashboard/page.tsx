'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import type { User } from '@supabase/supabase-js'
import BookmarkForm from '@/components/BookmarkForm'
import BookmarkList from '@/components/BookmarkList'
import type { Database } from '@/lib/database.types'

type Bookmark = Database['public']['Tables']['bookmarks']['Row']

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [bookmarksLoading, setBookmarksLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const fetchBookmarks = useCallback(async (userId: string) => {
    setBookmarksLoading(true)
    setFetchError(null)
    try {
      const { data, error } = await supabase
        .from('bookmarks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) {
        setFetchError('Unable to load bookmarks.')
        return
      }
      setBookmarks(data ?? [])
    } catch {
      setFetchError('Unable to load bookmarks.')
    } finally {
      setBookmarksLoading(false)
    }
  }, [])

  const addBookmarkOptimistic = useCallback(
    (temp: { id: string; user_id: string; title: string; url: string; created_at: string }) => {
      setBookmarks((prev) => [temp as Bookmark, ...prev])
    },
    []
  )

  const addBookmarkConfirmed = useCallback(
    (real: Bookmark, tempId: string | null) => {
      setBookmarks((prev) => {
        const withoutTemp = tempId ? prev.filter((b) => b.id !== tempId) : prev
        if (withoutTemp.some((b) => b.id === real.id)) return withoutTemp
        return [real, ...withoutTemp]
      })
    },
    []
  )

  const removeTempBookmark = useCallback((tempId: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== tempId))
  }, [])

  const deleteBookmark = useCallback(async (id: string) => {
    setDeleteError(null)
    setBookmarks((prev) => prev.filter((b) => b.id !== id))

    const { error } = await supabase.from('bookmarks').delete().eq('id', id)

    if (error) {
      const { data: restored } = await supabase
        .from('bookmarks')
        .select('*')
        .eq('id', id)
        .maybeSingle()
      if (restored) {
        const row = restored as Bookmark
        setBookmarks((prev) => {
          if (prev.some((b) => b.id === row.id)) return prev
          return [row, ...prev]
        })
      }
      setDeleteError('Failed to delete bookmark. Please try again.')
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const setup = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session || !mounted) {
        if (!session) router.push('/login')
        return
      }

      setUser(session.user)
      setLoading(false)
      const userId = session.user.id

      await fetchBookmarks(userId)
      if (!mounted) return

      const channel = supabase
        .channel(`bookmarks:${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'bookmarks',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const newRow = payload.new as Bookmark
            setBookmarks((prev) => {
              if (prev.some((b) => b.id === newRow.id)) return prev
              return [newRow, ...prev]
            })
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'bookmarks',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const deletedId = (payload.old as { id: string }).id
            setBookmarks((prev) => prev.filter((b) => b.id !== deletedId))
          }
        )
        .subscribe()

      channelRef.current = channel
    }

    setup()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.push('/login')
      } else {
        setUser(session.user)
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
      const ch = channelRef.current
      channelRef.current = null
      if (ch) {
        void ch.unsubscribe().then(() => {
          supabase.removeChannel(ch)
        })
      }
    }
  }, [router, fetchBookmarks])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Loading">
        <div className="text-text-secondary flex items-center gap-2">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden />
          Loading…
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-text-primary mb-2">
              My Bookmarks
            </h1>
            <p className="text-text-secondary">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="bg-card hover:bg-opacity-80 text-text-primary font-medium py-2 px-4 rounded-lg transition-colors duration-200 border border-card"
          >
            Logout
          </button>
        </div>

        <div className="mb-8">
          <BookmarkForm
            onAddOptimistic={addBookmarkOptimistic}
            onConfirm={addBookmarkConfirmed}
            onAddError={removeTempBookmark}
          />
        </div>

        <BookmarkList
          bookmarks={bookmarks}
          onDelete={deleteBookmark}
          loading={bookmarksLoading}
          fetchError={fetchError}
          deleteError={deleteError}
          onDismissDeleteError={() => setDeleteError(null)}
        />
      </div>
    </div>
  )
}
