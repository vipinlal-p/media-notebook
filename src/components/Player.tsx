import { useEffect, useRef, useState } from 'react'
import type { Title } from '../shared/types'

interface PlayerProps {
  title: Title
  resumeSeconds: number
  next: Title | null
  onClose: () => void
  onProgress: (seconds: number, duration: number) => void
  onNext: (title: Title) => void
}

function clock(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00'
  const total = Math.floor(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${minutes}:${String(secs).padStart(2, '0')}`
}

export default function Player({
  title,
  resumeSeconds,
  next,
  onClose,
  onProgress,
  onNext,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const resumeRef = useRef(resumeSeconds)
  const lastSaved = useRef(-1)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.9)
  const [muted, setMuted] = useState(false)
  const [controls, setControls] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    const element = videoRef.current
    if (!element) return
    element.volume = volume
    element.muted = muted
  }, [volume, muted])

  function togglePlay() {
    const element = videoRef.current
    if (!element) return
    if (element.paused) {
      void element.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      element.pause()
      setPlaying(false)
    }
  }

  function seekBy(seconds: number) {
    const element = videoRef.current
    if (!element) return
    element.currentTime = Math.max(0, Math.min(element.duration || 0, element.currentTime + seconds))
  }

  function toggleFullscreen() {
    const element = containerRef.current
    if (!element) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void element.requestFullscreen?.().catch(() => undefined)
  }

  function wakeControls() {
    setControls(true)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setControls(false), 3200)
  }

  useEffect(() => {
    wakeControls()
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current) }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (document.fullscreenElement) void document.exitFullscreen()
        else onClose()
        return
      }
      if (event.key === ' ' || event.key.toLowerCase() === 'k') {
        event.preventDefault()
        togglePlay()
        wakeControls()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        seekBy(10)
        wakeControls()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        seekBy(-10)
        wakeControls()
      } else if (event.key.toLowerCase() === 'm') {
        setMuted((value) => !value)
        wakeControls()
      } else if (event.key.toLowerCase() === 'f') {
        toggleFullscreen()
        wakeControls()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // Key handlers only need the handlers from the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={containerRef}
      className={`player ${controls ? '' : 'player--idle'}`}
      onMouseMove={wakeControls}
      onTouchStart={wakeControls}
    >
      <video
        ref={videoRef}
        className="player-video"
        src={title.video ?? undefined}
        autoPlay
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onLoadedMetadata={(event) => {
          const element = event.currentTarget
          if (resumeRef.current > 5 && resumeRef.current < element.duration - 5) {
            element.currentTime = resumeRef.current
          }
          void element.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
        }}
        onTimeUpdate={(event) => {
          const element = event.currentTarget
          setCurrent(element.currentTime)
          setDuration(element.duration || 0)
          const bucket = Math.floor(element.currentTime / 5)
          if (bucket !== lastSaved.current && element.duration > 0) {
            lastSaved.current = bucket
            onProgress(element.currentTime, element.duration)
          }
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); onProgress(0, duration) }}
        onError={() => setError('This video could not be played. Try another title or upload your own MP4.')}
      />

      {error && <div className="player-error">{error}</div>}

      <div className="player-top">
        <button className="player-icon" onClick={onClose} aria-label="Close player">‹ Back</button>
        <div className="player-title">
          <strong>{title.title}</strong>
          {next && <button className="player-next-text" onClick={() => onNext(next)}>Next: {next.title} ›</button>}
        </div>
      </div>

      {!playing && !error && (
        <button className="player-big-play" onClick={togglePlay} aria-label="Play">▶</button>
      )}

      <div className="player-controls">
        <div className="player-seek">
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(current, duration || 1)}
            onChange={(event) => {
              const value = Number(event.target.value)
              if (videoRef.current) videoRef.current.currentTime = value
              setCurrent(value)
            }}
            aria-label="Seek"
          />
        </div>
        <div className="player-controls-row">
          <div className="player-control-group">
            <button className="player-icon" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
              {playing ? '❚❚' : '▶'}
            </button>
            <button className="player-icon" onClick={() => seekBy(-10)} aria-label="Back 10 seconds">↺10</button>
            <button className="player-icon" onClick={() => seekBy(10)} aria-label="Forward 10 seconds">10↻</button>
            <div className="volume-control">
              <button className="player-icon" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>
                {muted || volume === 0 ? '🔇' : '🔊'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(event) => {
                  setVolume(Number(event.target.value))
                  setMuted(false)
                }}
                aria-label="Volume"
              />
            </div>
            <span className="player-time">{clock(current)} / {clock(duration)}</span>
          </div>
          <div className="player-control-group">
            {next && <button className="player-icon" onClick={() => onNext(next)}>Next ›</button>}
            <button className="player-icon" onClick={toggleFullscreen} aria-label="Toggle fullscreen">⛶</button>
          </div>
        </div>
      </div>
    </div>
  )
}
