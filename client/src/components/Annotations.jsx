import { useState, useEffect } from 'react'

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function Annotations({ song, currentTime, onSeek }) {
  const storageKey = `annotations-${song.id}`
  const [annotations, setAnnotations] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || []
    } catch {
      return []
    }
  })
  const [note, setNote] = useState('')

  // Reload annotations when song changes
  useEffect(() => {
    try {
      setAnnotations(JSON.parse(localStorage.getItem(`annotations-${song.id}`)) || [])
    } catch {
      setAnnotations([])
    }
  }, [song.id])

  function save(updated) {
    setAnnotations(updated)
    localStorage.setItem(`annotations-${song.id}`, JSON.stringify(updated))
  }

  function addAnnotation() {
    if (!note.trim()) return
    const updated = [...annotations, { time: currentTime, text: note.trim() }]
      .sort((a, b) => a.time - b.time)
    save(updated)
    setNote('')
  }

  function deleteAnnotation(index) {
    const updated = annotations.filter((_, i) => i !== index)
    save(updated)
  }

  return (
    <div className="annotations">
      <h2>Notes</h2>
      <div className="annotation-input">
        <span className="timestamp-badge">{formatTime(currentTime)}</span>
        <input
          type="text"
          placeholder="Note at current timestamp..."
          value={note}
          onChange={e => setNote(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addAnnotation()}
        />
        <button onClick={addAnnotation}>Add</button>
      </div>
      <ul className="annotation-list">
        {annotations.length === 0 && <li className="empty">No notes yet. Add one while listening.</li>}
        {annotations.map((a, i) => (
          <li key={i} className="annotation-item">
            <button className="time-btn" onClick={() => onSeek(a.time)}>{formatTime(a.time)}</button>
            <span>{a.text}</span>
            <button className="delete-btn" onClick={() => deleteAnnotation(i)}>×</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
