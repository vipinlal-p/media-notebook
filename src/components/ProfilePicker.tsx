import { useState, type FormEvent } from 'react'
import type { CreateProfileInput, Profile } from '../shared/types'

interface ProfilePickerProps {
  profiles: Profile[]
  email: string
  onSelect: (id: string) => void
  onCreate: (input: CreateProfileInput) => Promise<void>
  onUpdate: (id: string, input: Partial<CreateProfileInput>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onSignOut: () => void
}

const colors = ['#e50914', '#2a9d8f', '#f4a261', '#6c5ce7', '#118ab2', '#ef476f']

export default function ProfilePicker({
  profiles,
  email,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
  onSignOut,
}: ProfilePickerProps) {
  const [managing, setManaging] = useState(false)
  const [editing, setEditing] = useState<Profile | null>(null)
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(colors[0])
  const [kids, setKids] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function startCreate() {
    setEditing(null)
    setName('')
    setAvatar(colors[profiles.length % colors.length])
    setKids(false)
    setError('')
  }

  function startEdit(profile: Profile) {
    setEditing(profile)
    setName(profile.name)
    setAvatar(profile.avatar)
    setKids(profile.kids)
    setError('')
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      if (editing) await onUpdate(editing.id, { name: name.trim(), avatar, kids })
      else await onCreate({ name: name.trim(), avatar, kids })
      setEditing(null)
      setManaging(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the profile.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(profile: Profile) {
    setBusy(true)
    try {
      await onDelete(profile.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the profile.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="profiles-screen">
      <header className="profiles-header">
        <div className="brand brand--large">NETFLIX<span className="brand-dot">.</span></div>
        <button className="btn btn--ghost btn--small" onClick={onSignOut}>Sign out</button>
      </header>

      <main className="profiles-main">
        <h1>{managing ? 'Manage profiles' : "Who's watching?"}</h1>
        <p className="profiles-subtitle">{email}</p>

        <div className="profiles-grid">
          {profiles.map((profile) => (
            <div className="profile-tile" key={profile.id}>
              <button
                className="profile-avatar"
                style={{ background: profile.avatar }}
                onClick={() => (managing ? startEdit(profile) : onSelect(profile.id))}
                aria-label={managing ? `Edit ${profile.name}` : `Watch as ${profile.name}`}
              >
                {profile.name.slice(0, 1).toUpperCase()}
              </button>
              <span className="profile-name">{profile.name}</span>
              {profile.kids && <span className="profile-badge">Kids</span>}
              {managing && (
                <button className="profile-delete" onClick={() => remove(profile)} disabled={busy}>
                  Delete
                </button>
              )}
            </div>
          ))}

          {profiles.length < 5 && (
            <div className="profile-tile">
              <button className="profile-avatar profile-avatar--add" onClick={startCreate} aria-label="Add profile">
                +
              </button>
              <span className="profile-name">Add profile</span>
            </div>
          )}
        </div>

        {(managing || editing) && (
          <form className="profile-form" onSubmit={save}>
            <h2>{editing ? `Edit ${editing.name}` : 'New profile'}</h2>
            <div className="profile-form-row">
              <label className="field">
                <span>Name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} required />
              </label>
              <div className="field">
                <span>Color</span>
                <div className="color-options">
                  {colors.map((color) => (
                    <button
                      type="button"
                      key={color}
                      className={`color-dot ${avatar === color ? 'is-selected' : ''}`}
                      style={{ background: color }}
                      onClick={() => setAvatar(color)}
                      aria-label={`Choose color ${color}`}
                    />
                  ))}
                </div>
              </div>
              <label className="checkbox-field">
                <input type="checkbox" checked={kids} onChange={(event) => setKids(event.target.checked)} />
                Kids profile
              </label>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="profile-form-actions">
              <button className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
              <button type="button" className="btn btn--ghost" onClick={() => { setEditing(null); setManaging(false) }}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {!managing && !editing && (
          <button className="btn btn--ghost manage-button" onClick={() => { setManaging(true); setError('') }}>
            Manage profiles
          </button>
        )}
        {error && !managing && <p className="form-error">{error}</p>}
      </main>
    </div>
  )
}
