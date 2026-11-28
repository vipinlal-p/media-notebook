import { useCallback, useEffect, useState } from 'react'
import { api, type CatalogData, type SessionResponse } from './lib/api'
import type { View } from './lib/views'
import type { CreateProfileInput, SessionPayload, Title } from './shared/types'
import AuthScreen from './components/AuthScreen'
import Browse from './components/Browse'
import DetailModal from './components/DetailModal'
import Header from './components/Header'
import MediaViewer from './components/MediaViewer'
import Player from './components/Player'
import ProfilePicker from './components/ProfilePicker'
import UploadDialog from './components/UploadDialog'

export default function App() {
  const [session, setSession] = useState<SessionResponse | null>(null)
  const [booting, setBooting] = useState(true)
  const [catalog, setCatalog] = useState<CatalogData | null>(null)
  const [view, setView] = useState<View>('home')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Title | null>(null)
  const [playing, setPlaying] = useState<{ title: Title; next: Title | null } | null>(null)
  const [viewer, setViewer] = useState<Title | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = useCallback((message: string) => setToast(message), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const refreshCatalog = useCallback(async () => {
    const data = await api.catalog()
    setCatalog(data)
    return data
  }, [])

  useEffect(() => {
    api.session()
      .then(setSession)
      .catch(() => showToast('Could not load your session.'))
      .finally(() => setBooting(false))
  }, [showToast])

  const profileId = session?.activeProfile?.id
  useEffect(() => {
    if (!profileId) {
      setCatalog(null)
      return
    }
    setCatalog(null)
    refreshCatalog().catch((error: unknown) => {
      showToast(error instanceof Error ? error.message : 'Could not load the catalog.')
    })
  }, [profileId, refreshCatalog, showToast])

  if (booting) {
    return (
      <div className="loading-screen">
        <div className="brand brand--large">NETFLIX<span className="brand-dot">.</span></div>
        <div className="spinner" />
        <p>Loading your library…</p>
      </div>
    )
  }

  if (!session?.user) {
    return <AuthScreen onAuth={async (mode, email, password, name) => {
      const data: SessionPayload = mode === 'login'
        ? await api.login(email, password)
        : await api.signup(email, password, name)
      setSession(data)
      showToast(mode === 'login' ? 'Welcome back!' : 'Account created. Enjoy watching!')
    }} />
  }

  if (!session.activeProfile) {
    return (
      <ProfilePicker
        profiles={session.profiles}
        email={session.user.email}
        onSelect={async (id) => {
          try {
            setSession(await api.selectProfile(id))
            setView('home')
            setQuery('')
          } catch (error) {
            showToast(error instanceof Error ? error.message : 'Could not select that profile.')
          }
        }}
        onCreate={async (input: CreateProfileInput) => setSession(await api.addProfile(input))}
        onUpdate={async (id, input) => setSession(await api.updateProfile(id, input))}
        onDelete={async (id) => setSession(await api.deleteProfile(id))}
        onSignOut={async () => {
          await api.logout()
          setSession({ user: null, profiles: [], activeProfile: null })
        }}
      />
    )
  }

  async function handleToggleList(title: Title) {
    if (!catalog) return
    const wasInList = catalog.myList.includes(title.id)
    setCatalog({
      ...catalog,
      myList: wasInList
        ? catalog.myList.filter((id) => id !== title.id)
        : [...catalog.myList, title.id],
    })
    try {
      if (wasInList) await api.removeFromList(title.id)
      else await api.addToList(title.id)
    } catch (error) {
      setCatalog(catalog)
      showToast(error instanceof Error ? error.message : 'Could not update My List.')
    }
  }

  function handlePlay(title: Title) {
    if (title.mime?.startsWith('image/') || title.mime === 'application/pdf') {
      setViewer(title)
      return
    }
    const next = catalog?.titles.find(
      (item) => item.id !== title.id && item.genres.some((genre) => title.genres.includes(genre)),
    ) ?? null
    setPlaying({ title, next })
  }

  function handleProgress(seconds: number, duration: number) {
    if (!playing || !catalog) return
    const titleId = playing.title.id
    setCatalog({
      ...catalog,
      progress: [
        ...catalog.progress.filter((item) => item.titleId !== titleId),
        { titleId, seconds, duration, updatedAt: Date.now() },
      ],
    })
    void api.saveProgress(titleId, seconds, duration).catch(() => undefined)
  }

  async function handleDeleteUpload(title: Title) {
    if (!window.confirm(`Delete “${title.title}” from your library?`)) return
    try {
      await api.deleteUpload(title.id)
      await refreshCatalog()
      showToast('Upload deleted.')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not delete that upload.')
    }
  }

  return (
    <div className="app-shell">
      <Header
        view={view}
        query={query}
        profile={session.activeProfile}
        onNavigate={setView}
        onQuery={(value) => { setQuery(value); if (value) setView('search') }}
        onUpload={() => setUploadOpen(true)}
        onSwitchProfile={() => setSession({ ...session, activeProfile: null })}
        onSignOut={async () => {
          await api.logout()
          setSession({ user: null, profiles: [], activeProfile: null })
          setCatalog(null)
        }}
        onTop={() => window.scrollY < 40}
      />

      {catalog ? (
        <Browse
          catalog={catalog}
          view={view}
          query={query}
          onOpen={setSelected}
          onPlay={handlePlay}
          onToggleList={handleToggleList}
          onDeleteUpload={handleDeleteUpload}
        />
      ) : (
        <div className="loading-screen loading-screen--inline"><div className="spinner" /></div>
      )}

      <footer className="site-footer">
        <div className="brand">NETFLIX<span className="brand-dot">.</span></div>
        <p>A Netflix-inspired demo built with React, TypeScript and a small Node API.</p>
        <span>Not affiliated with Netflix, Inc.</span>
      </footer>

      {selected && (
        <DetailModal
          title={selected}
          related={(catalog?.titles ?? []).filter(
            (item) => item.id !== selected.id && item.genres.some((genre) => selected.genres.includes(genre)),
          ).slice(0, 6)}
          inList={catalog?.myList.includes(selected.id) ?? false}
          progress={catalog?.progress.find((item) => item.titleId === selected.id)}
          onClose={() => setSelected(null)}
          onPlay={(title) => { setSelected(null); handlePlay(title) }}
          onToggleList={handleToggleList}
          onSelectRelated={setSelected}
        />
      )}

      {playing && (
        <Player
          title={playing.title}
          resumeSeconds={catalog?.progress.find((item) => item.titleId === playing.title.id)?.seconds ?? 0}
          next={playing.next}
          onClose={() => setPlaying(null)}
          onProgress={handleProgress}
          onNext={(title) => {
            setPlaying({
              title,
              next: catalog?.titles.find(
                (item) => item.id !== title.id && item.genres.some((genre) => title.genres.includes(genre)),
              ) ?? null,
            })
          }}
        />
      )}

      {viewer && (
        <MediaViewer
          title={viewer}
          inList={catalog?.myList.includes(viewer.id) ?? false}
          onAddToList={handleToggleList}
          onClose={() => setViewer(null)}
        />
      )}

      {uploadOpen && (
        <UploadDialog
          onClose={() => setUploadOpen(false)}
          onUploaded={async (message) => {
            await refreshCatalog()
            showToast(message)
          }}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
