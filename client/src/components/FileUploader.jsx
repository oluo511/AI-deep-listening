import { useState, useRef } from 'react'

export default function FileUploader({ onAnalysis, analyzing }) {
  const [dragging, setDragging] = useState(false)
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [genre, setGenre] = useState('')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  function handleFile(f) {
    if (!f) return
    setFile(f)
    setError('')
    // Auto-fill title from filename if empty
    if (!title) {
      const name = f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ')
      setTitle(name)
    }
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  async function handleSubmit() {
    if (!file) { setError('Drop or select an audio file first'); return }
    if (!title.trim()) { setError('Add a title'); return }
    setError('')

    const formData = new FormData()
    formData.append('audio', file)

    onAnalysis({
      file,
      formData,
      meta: {
        title: title.trim(),
        artist: artist.trim() || 'Unknown Artist',
        genre: genre.trim() || '',
      }
    })
  }

  return (
    <div className="file-uploader">
      <h2>Load a Track</h2>

      <div
        className={`drop-zone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,.flac,.aif,.aiff,.m4a,.ogg"
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])}
        />
        {file
          ? <span className="file-name">{file.name}</span>
          : <span className="drop-hint">Drop MP3 / WAV / FLAC<br />or click to browse</span>
        }
      </div>

      <div className="loader-fields">
        <input type="text" placeholder="Song title" value={title} onChange={e => setTitle(e.target.value)} />
        <input type="text" placeholder="Artist (optional)" value={artist} onChange={e => setArtist(e.target.value)} />
        <input type="text" placeholder="Genre (optional)" value={genre} onChange={e => setGenre(e.target.value)} />
        {error && <p className="loader-error">{error}</p>}
        <button onClick={handleSubmit} disabled={analyzing}>
          {analyzing ? 'Analyzing...' : 'Analyze Track'}
        </button>
      </div>
    </div>
  )
}
