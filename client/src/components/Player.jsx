import { useEffect, useRef, useState } from 'react'
import Waveform from './Waveform'
import SpectrumDisplay from './SpectrumDisplay'

export default function Player({ song, onTimeUpdate, onPlayerReady }) {
  const audioRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    function handleTime() {
      const t = Math.floor(audio.currentTime)
      setCurrentTime(t)
      onTimeUpdate(t)
    }

    audio.addEventListener('timeupdate', handleTime)
    // Expose seekTo for annotations
    onPlayerReady({ seekTo: (t) => { audio.currentTime = t } })

    return () => audio.removeEventListener('timeupdate', handleTime)
  }, [song.objectUrl])

  function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) { audio.play(); setIsPlaying(true) }
    else { audio.pause(); setIsPlaying(false) }
  }

  function handleSeek(t) {
    if (audioRef.current) audioRef.current.currentTime = t
  }

  const analysis = song.analysis

  return (
    <div className="player">
      <div className="song-info">
        <h2>{song.title}</h2>
        <p>{song.artist}{song.genre ? ` — ${song.genre}` : ''}</p>
      </div>

      {analysis && (
        <div className="analysis-stats">
          <div className="stat"><span className="stat-label">BPM</span><span className="stat-value">{analysis.bpm}</span></div>
          <div className="stat"><span className="stat-label">Key</span><span className="stat-value">{analysis.key}</span></div>
          <div className="stat"><span className="stat-label">Swing</span><span className="stat-value">{analysis.swing_pct}%</span></div>
          <div className="stat"><span className="stat-label">LUFS</span><span className="stat-value">{analysis.lufs_approx}</span></div>
          <div className="stat"><span className="stat-label">DR</span><span className="stat-value">{analysis.dynamic_range} dB</span></div>
          <div className="stat"><span className="stat-label">Duration</span><span className="stat-value">{Math.floor(analysis.duration / 60)}:{String(Math.round(analysis.duration % 60)).padStart(2,'0')}</span></div>
        </div>
      )}

      <audio ref={audioRef} src={song.objectUrl} onEnded={() => setIsPlaying(false)} />

      <Waveform
        waveform={analysis?.waveform}
        currentTime={currentTime}
        duration={analysis?.duration}
        onSeek={handleSeek}
      />

      <div className="transport">
        <button className="play-btn" onClick={togglePlay}>
          {isPlaying ? '⏸' : '▶'}
        </button>
        <span className="time-display">
          {Math.floor(currentTime / 60)}:{String(currentTime % 60).padStart(2, '0')}
          {analysis ? ` / ${Math.floor(analysis.duration / 60)}:${String(Math.round(analysis.duration % 60)).padStart(2,'0')}` : ''}
        </span>
      </div>

      {analysis && (
        <SpectrumDisplay spectrum={analysis.spectrum} spectrum_db={analysis.spectrum_db} />
      )}
    </div>
  )
}
