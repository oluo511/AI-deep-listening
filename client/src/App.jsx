import { useState } from 'react'
import FileUploader from './components/FileUploader'
import Player from './components/Player'
import ChatSidebar from './components/ChatSidebar'
import Annotations from './components/Annotations'
import './index.css'

export default function App() {
  const [currentSong, setCurrentSong] = useState(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [playerRef, setPlayerRef] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState('')

  async function handleUpload({ formData, meta }) {
    setAnalyzing(true)
    setAnalyzeError('')

    try {
      const res = await fetch('/api/analyze', { method: 'POST', body: formData })
      const analysis = await res.json()
      if (analysis.error) throw new Error(analysis.error)

      // Create a local object URL so the audio element can play the file
      const file = formData.get('audio')
      const objectUrl = URL.createObjectURL(file)

      setCurrentSong({ id: Date.now(), ...meta, objectUrl, analysis })
      setCurrentTime(0)
    } catch (err) {
      setAnalyzeError(err.message)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Deep Listen</h1>
        <p>Study music like a producer</p>
      </header>

      <main className="app-body">
        <div className="left-panel">
          <FileUploader onAnalysis={handleUpload} analyzing={analyzing} />
          {analyzeError && <p className="analyze-error">{analyzeError}</p>}
          {currentSong && (
            <Annotations
              song={currentSong}
              currentTime={currentTime}
              onSeek={(t) => playerRef?.seekTo(t)}
            />
          )}
        </div>

        <div className="center-panel">
          {currentSong ? (
            <Player
              song={currentSong}
              onTimeUpdate={setCurrentTime}
              onPlayerReady={setPlayerRef}
            />
          ) : (
            <div className="empty-state">
              {analyzing
                ? <p>Analyzing audio... this takes 10–30 seconds</p>
                : <p>Upload a track to start your deep listening session</p>
              }
            </div>
          )}
        </div>

        <div className="right-panel">
          <ChatSidebar song={currentSong} currentTime={currentTime} />
        </div>
      </main>
    </div>
  )
}
