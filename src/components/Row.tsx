import { useRef } from 'react'
import type { ProgressRecord, Title } from '../shared/types'
import Card from './Card'

interface RowProps {
  heading: string
  titles: Title[]
  progress: Map<string, ProgressRecord>
  myList: Set<string>
  onOpen: (title: Title) => void
  onPlay: (title: Title) => void
  onToggleList: (title: Title) => void
  emptyMessage?: string
}

export default function Row({
  heading,
  titles,
  progress,
  myList,
  onOpen,
  onPlay,
  onToggleList,
  emptyMessage = 'Nothing here yet.',
}: RowProps) {
  const scroller = useRef<HTMLDivElement>(null)

  if (titles.length === 0) {
    return (
      <section className="row">
        <h2 className="row-heading">{heading}</h2>
        <p className="row-empty">{emptyMessage}</p>
      </section>
    )
  }

  function scroll(direction: number) {
    const element = scroller.current
    if (!element) return
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: 'smooth' })
  }

  return (
    <section className="row">
      <h2 className="row-heading">{heading}</h2>
      <div className="row-body">
        <button className="row-arrow row-arrow--left" onClick={() => scroll(-1)} aria-label={`Scroll ${heading} left`}>
          ‹
        </button>
        <div className="row-scroller" ref={scroller}>
          {titles.map((title) => (
            <Card
              key={title.id}
              title={title}
              progress={progress.get(title.id)}
              inList={myList.has(title.id)}
              onOpen={onOpen}
              onPlay={onPlay}
              onToggleList={onToggleList}
            />
          ))}
        </div>
        <button className="row-arrow row-arrow--right" onClick={() => scroll(1)} aria-label={`Scroll ${heading} right`}>
          ›
        </button>
      </div>
    </section>
  )
}
