import { useEffect } from 'react'
import type { Title } from '../shared/types'

interface MediaViewerProps {
  title: Title
  onClose: () => void
  onAddToList: (title: Title) => void
  inList: boolean
}

export default function MediaViewer({ title, onClose, onAddToList, inList }: MediaViewerProps) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const isPdf = title.mime === 'application/pdf' || title.video?.endsWith('.pdf')

  return (
    <div className="viewer-screen" role="dialog" aria-modal="true" aria-label={title.title}>
      <header className="viewer-header">
        <button className="player-icon" onClick={onClose}>‹ Back</button>
        <strong>{title.title}</strong>
        <button className="btn btn--ghost btn--small" onClick={() => onAddToList(title)}>
          {inList ? '✓ In My List' : '+ My List'}
        </button>
      </header>
      <div className="viewer-stage">
        {isPdf ? (
          <iframe src={title.video ?? undefined} title={title.title} />
        ) : (
          <img src={title.video ?? title.poster} alt={title.title} />
        )}
      </div>
    </div>
  )
}
