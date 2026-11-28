import { useMemo } from 'react'
import type { ProgressRecord, Title } from '../shared/types'
import type { CatalogData } from '../lib/api'
import type { View } from '../lib/views'
import Card from './Card'
import Hero from './Hero'
import Row from './Row'

interface BrowseProps {
  catalog: CatalogData
  view: View
  query: string
  onOpen: (title: Title) => void
  onPlay: (title: Title) => void
  onToggleList: (title: Title) => void
  onDeleteUpload: (title: Title) => void
}

function matches(title: Title, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return (
    title.title.toLowerCase().includes(needle) ||
    title.genres.some((genre) => genre.toLowerCase().includes(needle)) ||
    title.description.toLowerCase().includes(needle) ||
    String(title.year).includes(needle)
  )
}

export default function Browse({
  catalog,
  view,
  query,
  onOpen,
  onPlay,
  onToggleList,
  onDeleteUpload,
}: BrowseProps) {
  const progress = useMemo(
    () => new Map(catalog.progress.map((item) => [item.titleId, item])),
    [catalog.progress],
  )
  const myList = useMemo(() => new Set(catalog.myList), [catalog.myList])
  const titles = catalog.titles

  const rowProps = { progress, myList, onOpen, onPlay, onToggleList }

  if (view === 'home') {
    const hero = titles.find((title) => title.featured) ?? titles[0]
    const continueWatching = catalog.progress
      .filter((item: ProgressRecord) => item.seconds > 20 && item.duration > 0 && item.seconds < item.duration * 0.95)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((item) => titles.find((title) => title.id === item.titleId))
      .filter((title): title is Title => Boolean(title))
    const trending = [...titles].sort((a, b) => b.year - a.year).slice(0, 12)
    const newReleases = titles.filter((title) => title.year >= 2023).slice(0, 12)
    const topPicks = [...titles].sort((a, b) => b.addedAt - a.addedAt).slice(0, 12)
    const listed = titles.filter((title) => myList.has(title.id))
    const uploads = titles.filter((title) => title.ownerId !== null)
    const genreRows = ['Sci-Fi', 'Action', 'Comedy', 'Thriller', 'Drama', 'Documentary']
      .map((genre) => ({
        genre,
        items: titles.filter((title) => title.genres.includes(genre)),
      }))
      .filter((row) => row.items.length >= 3)

    return (
      <>
        {hero && (
          <Hero
            title={hero}
            inList={myList.has(hero.id)}
            onPlay={onPlay}
            onToggleList={onToggleList}
            onMoreInfo={onOpen}
          />
        )}
        <div className="rows-area">
          <Row heading="Continue Watching" titles={continueWatching} {...rowProps} emptyMessage="Start a title and it will appear here." />
          <Row heading="Trending Now" titles={trending} {...rowProps} />
          <Row heading="My List" titles={listed} {...rowProps} emptyMessage="Use the + button to save titles to My List." />
          <Row heading="New Releases" titles={newReleases} {...rowProps} />
          {uploads.length > 0 && <Row heading="Your Uploads" titles={uploads} {...rowProps} />}
          <Row heading="Top Picks For You" titles={topPicks} {...rowProps} />
          {genreRows.map((row) => (
            <Row key={row.genre} heading={`Because you like ${row.genre}`} titles={row.items} {...rowProps} />
          ))}
        </div>
      </>
    )
  }

  let heading = 'Explore titles'
  let empty = 'No titles match this view.'
  let items = titles

  if (view === 'search') {
    heading = query.trim() ? `Results for “${query.trim()}”` : 'Search titles'
    items = titles.filter((title) => matches(title, query))
    empty = 'No titles found. Try another name or genre.'
  } else if (view === 'movies') {
    heading = 'Movies'
    items = titles.filter((title) => title.kind === 'movie')
  } else if (view === 'series') {
    heading = 'TV Shows'
    items = titles.filter((title) => title.kind === 'series')
  } else if (view === 'mylist') {
    heading = 'My List'
    items = titles.filter((title) => myList.has(title.id))
    empty = 'Your list is empty. Add titles with the + button.'
  } else if (view === 'uploads') {
    heading = 'My Uploads'
    items = titles.filter((title) => title.ownerId !== null)
    empty = 'No uploads yet. Use the Upload button to add your own media.'
  }

  return (
    <main className="grid-page">
      <h1>{heading}</h1>
      {items.length === 0 ? (
        <p className="grid-empty">{empty}</p>
      ) : (
        <div className="cards-grid">
          {items.map((title) => (
            <div className="grid-item" key={title.id}>
              <Card
                title={title}
                progress={progress.get(title.id)}
                inList={myList.has(title.id)}
                onOpen={onOpen}
                onPlay={onPlay}
                onToggleList={onToggleList}
              />
              {view === 'uploads' && (
                <button className="delete-upload" onClick={() => onDeleteUpload(title)}>
                  Delete upload
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
