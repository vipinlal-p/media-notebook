import { useEffect } from 'react'
import type { ProgressRecord, Title } from '../shared/types'

interface DetailModalProps {
  title: Title
  related: Title[]
  inList: boolean
  progress?: ProgressRecord
  onClose: () => void
  onPlay: (title: Title) => void
  onToggleList: (title: Title) => void
  onSelectRelated: (title: Title) => void
}

export default function DetailModal({
  title,
  related,
  inList,
  progress,
  onClose,
  onPlay,
  onToggleList,
  onSelectRelated,
}: DetailModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const percent = progress && progress.duration > 0
    ? Math.round((progress.seconds / progress.duration) * 100)
    : 0

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="detail-modal" role="dialog" aria-modal="true" aria-label={title.title}>
        <button className="modal-close" onClick={onClose} aria-label="Close details">✕</button>
        <div className="detail-hero">
          <img src={title.backdrop} alt="" />
          <div className="detail-hero-fade" />
          <div className="detail-hero-title">
            <span className="hero-eyebrow">{title.kind === 'series' ? 'SERIES' : 'FILM'}</span>
            <h1>{title.title}</h1>
            <div className="detail-buttons">
              <button className="btn btn--primary btn--large" onClick={() => onPlay(title)}>
                <span aria-hidden="true">▶</span> {percent > 0 && percent < 95 ? 'Resume' : 'Play'}
              </button>
              <button className="circle-button circle-button--large" onClick={() => onToggleList(title)}>
                {inList ? '✓' : '+'}
              </button>
            </div>
          </div>
        </div>

        <div className="detail-body">
          <div className="detail-main">
            <div className="detail-meta">
              <span>{title.year}</span>
              <span className="hero-rating">{title.rating}</span>
              <span>{title.duration}</span>
              <span className="hd-tag">HD</span>
            </div>
            {percent > 0 && percent < 95 && (
              <div className="detail-progress">
                <div className="detail-progress-bar"><span style={{ width: `${percent}%` }} /></div>
                <span>{percent}% watched</span>
              </div>
            )}
            <p>{title.description}</p>
          </div>
          <aside className="detail-side">
            <p><span className="detail-label">Genres:</span> {title.genres.join(', ')}</p>
            <p><span className="detail-label">Availability:</span> Included with your demo</p>
            <p><span className="detail-label">Source:</span> {title.ownerId ? 'Your uploads' : 'Netflix Clone catalog'}</p>
          </aside>
        </div>

        {related.length > 0 && (
          <div className="detail-related">
            <h2>More Like This</h2>
            <div className="related-grid">
              {related.map((item) => (
                <button key={item.id} className="related-card" onClick={() => onSelectRelated(item)}>
                  <img src={item.poster} alt="" loading="lazy" />
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
