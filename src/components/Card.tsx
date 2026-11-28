import { useEffect, useRef, useState } from 'react'
import type { ProgressRecord, Title } from '../shared/types'

interface CardProps {
  title: Title
  progress?: ProgressRecord
  inList: boolean
  onOpen: (title: Title) => void
  onPlay: (title: Title) => void
  onToggleList: (title: Title) => void
}

export default function Card({ title, progress, inList, onOpen, onPlay, onToggleList }: CardProps) {
  const [preview, setPreview] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canPreview = Boolean(title.video) && !title.mime.startsWith('image/') && title.mime !== 'application/pdf'

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  function enter() {
    if (!canPreview) return
    timer.current = setTimeout(() => setPreview(true), 550)
  }

  function leave() {
    if (timer.current) clearTimeout(timer.current)
    setPreview(false)
    if (videoRef.current) videoRef.current.currentTime = 0
  }

  const percent = progress && progress.duration > 0
    ? Math.min(100, Math.round((progress.seconds / progress.duration) * 100))
    : 0

  return (
    <div
      className="card"
      role="button"
      tabIndex={0}
      aria-label={`Details for ${title.title}`}
      onClick={() => onOpen(title)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen(title)
        }
      }}
      onMouseEnter={enter}
      onMouseLeave={leave}
    >
      <img className="card-poster" src={title.poster} alt="" loading="lazy" />
      {preview && title.video && (
        <video
          ref={videoRef}
          className="card-preview"
          src={title.video}
          muted
          loop
          autoPlay
          playsInline
          preload="none"
        />
      )}

      {percent > 0 && (
        <div className="card-progress">
          <span style={{ width: `${percent}%` }} />
        </div>
      )}

      <div className="card-overlay">
        <div className="card-actions">
          <button
            className="circle-button circle-button--play"
            title="Play"
            onClick={(event) => { event.stopPropagation(); onPlay(title) }}
          >
            ▶
          </button>
          <button
            className="circle-button"
            title={inList ? 'Remove from My List' : 'Add to My List'}
            onClick={(event) => { event.stopPropagation(); onToggleList(title) }}
          >
            {inList ? '✓' : '+'}
          </button>
        </div>
        <div className="card-info">
          <strong>{title.title}</strong>
          <span>{title.year} · {title.rating} · {title.genres[0]}</span>
        </div>
      </div>
    </div>
  )
}
