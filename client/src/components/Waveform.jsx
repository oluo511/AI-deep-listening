export default function Waveform({ waveform, currentTime, duration, onSeek }) {
  if (!waveform?.length) return null

  const max = Math.max(...waveform.map(p => p.v), 0.001)

  function handleClick(e) {
    if (!onSeek || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    onSeek(ratio * duration)
  }

  const progressPct = duration ? (currentTime / duration) * 100 : 0

  return (
    <div className="waveform-container" onClick={handleClick} title="Click to seek">
      <div className="waveform-progress" style={{ width: `${progressPct}%` }} />
      <div className="waveform-bars">
        {waveform.map((point, i) => {
          const h = (point.v / max) * 100
          const isPast = duration && point.t <= currentTime
          return (
            <div
              key={i}
              className="waveform-bar"
              style={{
                height: `${Math.max(h, 2)}%`,
                background: isPast ? '#7c6af7' : '#2a2a3e'
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
