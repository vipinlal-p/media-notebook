import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { uploadMedia } from '../lib/api'
import { genreOrder } from '../shared/catalog-data'

interface UploadDialogProps {
  onClose: () => void
  onUploaded: (message: string) => Promise<void> | void
}

export default function UploadDialog({ onClose, onUploaded }: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('Personal')
  const [kids, setKids] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function choose(selected: File | null) {
    if (!selected) return
    setFile(selected)
    setError('')
    if (!title) {
      setTitle(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80))
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    choose(event.dataTransfer.files[0] ?? null)
  }

  function onInput(event: ChangeEvent<HTMLInputElement>) {
    choose(event.target.files?.[0] ?? null)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Choose a video, image or PDF first.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await uploadMedia(file, {
        title: title.trim() || file.name,
        genre,
        filename: file.name,
        contentType: file.type,
        kids,
      })
      await onUploaded(`${file.name} added to your library.`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="upload-dialog" role="dialog" aria-modal="true" aria-label="Upload media">
        <button className="modal-close" onClick={onClose} aria-label="Close upload dialog">✕</button>
        <h2>Add your own media</h2>
        <p className="upload-subtitle">Files stay on this server and are only visible to your account.</p>

        <form onSubmit={submit}>
          <div
            className={`dropzone ${dragging ? 'is-dragging' : ''}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => { if (event.key === 'Enter') inputRef.current?.click() }}
          >
            <input
              ref={inputRef}
              type="file"
              hidden
              accept="video/*,image/*,application/pdf"
              onChange={onInput}
            />
            {file ? (
              <>
                <strong>{file.name}</strong>
                <span>{(file.size / (1024 * 1024)).toFixed(1)} MB · click to change</span>
              </>
            ) : (
              <>
                <strong>Drop a file here</strong>
                <span>or click to browse · MP4, WebM, MOV, images, PDF · up to 250 MB</span>
              </>
            )}
          </div>

          <label className="field">
            <span>Title</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="My video" />
          </label>

          <div className="upload-row">
            <label className="field">
              <span>Genre</span>
              <select value={genre} onChange={(event) => setGenre(event.target.value)}>
                {['Personal', ...genreOrder].map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="checkbox-field">
              <input type="checkbox" checked={kids} onChange={(event) => setKids(event.target.checked)} />
              Show on Kids profile
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="upload-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Uploading…' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
