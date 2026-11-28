import { useEffect, useRef, useState } from 'react'
import type { Profile } from '../shared/types'
import type { View } from '../lib/views'

interface HeaderProps {
  view: View
  query: string
  profile: Profile
  onNavigate: (view: View) => void
  onQuery: (query: string) => void
  onUpload: () => void
  onSwitchProfile: () => void
  onSignOut: () => void
  onTop: () => boolean
}

const links: { label: string; view: View }[] = [
  { label: 'Home', view: 'home' },
  { label: 'TV Shows', view: 'series' },
  { label: 'Movies', view: 'movies' },
  { label: 'My List', view: 'mylist' },
  { label: 'My Uploads', view: 'uploads' },
]

export default function Header({
  view,
  query,
  profile,
  onNavigate,
  onQuery,
  onUpload,
  onSwitchProfile,
  onSignOut,
  onTop,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(!onTop())
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [onTop])

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus()
  }, [searchOpen])

  return (
    <header className={`site-header ${scrolled || view !== 'home' ? 'site-header--solid' : ''}`}>
      <div className="header-inner">
        <button className="brand" onClick={() => { onQuery(''); onNavigate('home') }} aria-label="Netflix clone home">
          NETFLIX<span className="brand-dot">.</span>
        </button>

        <nav className="main-nav" aria-label="Main navigation">
          {links.map((link) => (
            <button
              key={link.view}
              className={`nav-link ${view === link.view ? 'is-active' : ''}`}
              onClick={() => { onQuery(''); onNavigate(link.view); window.scrollTo({ top: 0 }) }}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          {searchOpen && (
            <input
              ref={inputRef}
              className="search-input"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Titles, genres…"
              aria-label="Search titles"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  onQuery('')
                  setSearchOpen(false)
                }
              }}
            />
          )}
          <button
            className="icon-button"
            aria-label={searchOpen ? 'Close search' : 'Search'}
            onClick={() => {
              if (searchOpen) onQuery('')
              setSearchOpen(!searchOpen)
            }}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path fill="currentColor" d="M10.5 2a8.5 8.5 0 1 0 5.3 15.2l5 5 1.4-1.4-5-5A8.5 8.5 0 0 0 10.5 2Zm0 2a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" />
            </svg>
          </button>
          <button className="btn btn--upload btn--small" onClick={onUpload}>
            <span aria-hidden="true">＋</span> Upload
          </button>

          <div className="profile-menu-wrap">
            <button className="profile-chip" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
              <span className="profile-chip-avatar" style={{ background: profile.avatar }}>
                {profile.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="profile-chip-name">{profile.name}</span>
              <span className="chevron">▾</span>
            </button>
            {menuOpen && (
              <div className="profile-dropdown">
                <button onClick={() => { setMenuOpen(false); onSwitchProfile() }}>Switch profile</button>
                <button onClick={() => { setMenuOpen(false); onUpload() }}>Upload media</button>
                <button onClick={() => { setMenuOpen(false); onSignOut() }}>Sign out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
