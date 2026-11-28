import { useEffect, useState } from 'react'
import type { Title } from '../shared/types'

interface HeroProps {
  title: Title
  inList: boolean
  onPlay: (title: Title) => void
  onToggleList: (title: Title) => void
  onMoreInfo: (title: Title) => void
}

export default function Hero({ title, inList, onPlay, onToggleList, onMoreInfo }: HeroProps) {
  const [showVideo, setShowVideo] = useState(false)

  useEffect(() => {
    setShowVideo(false)
    const timer = setTimeout(() => setShowVideo(true), 1400)
    return () => clearTimeout(timer)
  }, [title.id])

  return (
    <section className="hero" aria-label={`Featured: ${title.title}`}>
      <img className="hero-backdrop" src={title.backdrop} alt="" />
      {showVideo && title.video && (
        <video className="hero-video" src={title.video} autoPlay muted loop playsInline preload="none" />
      )}
      <div className="hero-shade" />
      <div className="hero-content">
        <span className="hero-eyebrow">N SERIES · FEATURED TODAY</span>
        <h1>{title.title}</h1>
        <div className="hero-meta">
          <span className="hero-rating">{title.rating}</span>
          <span>{title.year}</span>
          <span>{title.duration}</span>
          <span>{title.genres.join(' · ')}</span>
        </div>
        <p className="hero-description">{title.description}</p>
        <div className="hero-buttons">
          <button className="btn btn--primary btn--large" onClick={() => onPlay(title)}>
            <span aria-hidden="true">▶</span> Play
          </button>
          <button className="btn btn--secondary btn--large" onClick={() => onMoreInfo(title)}>
            <span aria-hidden="true">ⓘ</span> More Info
          </button>
          <button
            className="circle-button circle-button--large"
            title={inList ? 'Remove from My List' : 'Add to My List'}
            onClick={() => onToggleList(title)}
          >
            {inList ? '✓' : '+'}
          </button>
        </div>
      </div>
      <div className="hero-bottom-fade" />
    </section>
  )
}
