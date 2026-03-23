import { useState } from 'react'

function extractYouTubeId(input) {
  // Handle plain video IDs
  if (/^[a-zA-Z0-9_-]{11}$/.test(input.trim())) return input.trim()
  try {
    const url = new URL(input)
    if (url.hostname.includes('youtu.be')) return url.pathname.slice(1).split('?')[0]
    return url.searchParams.get('v')
  } catch {
    return null
  }
}

export default function SongLoader({ onLoad, currentSong }) {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [genre, setGenre] = useState('')
  const [error, setError] = useState('')

  function handleLoad() {
    const youtubeId = extractYouTubeId(url)
    if (!youtubeId) {
      setError('Paste a valid YouTube URL or video ID')
      return
    }
    if (!title.trim()) {
      setError('Add a title so the AI knows what it\'s analyzing')
      return
    }
    setError('')
    onLoad({
      id: Date.now(),
      title: title.trim(),
      artist: artist.trim() || 'Unknown Artist',
      genre: genre.trim() || '',
      youtubeId,
      notes: ''
    })
    setUrl('')
    setTitle('')
    setArtist('')
    setGenre('')
  }

  return (
    <div className="song-loader">
      <h2>Load a Song</h2>
      <div className="loader-fields">
        <input
          type="text"
          placeholder="YouTube URL or video ID"
          value={url}
          onChange={e => { setUrl(e.target.value); setError('') }}
          onKeyDown={e => e.key === 'Enter' && handleLoad()}
        />
        <input
          type="text"
          placeholder="Song title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLoad()}
        />
        <input
          type="text"
          placeholder="Artist (optional)"
          value={artist}
          onChange={e => setArtist(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLoad()}
        />
        <input
          type="text"
          placeholder="Genre (optional)"
          value={genre}
          onChange={e => setGenre(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLoad()}
        />
        {error && <p className="loader-error">{error}</p>}
        <button onClick={handleLoad}>Analyze</button>
      </div>

      {currentSong && (
        <div className="current-song-badge">
          <span className="song-title">{currentSong.title}</span>
          <span className="song-artist">{currentSong.artist}</span>
        </div>
      )}
    </div>
  )
}
