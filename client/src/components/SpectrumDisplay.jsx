const BANDS = [
  { key: 'sub_bass',    label: 'Sub',     range: '20–60Hz' },
  { key: 'bass',        label: 'Bass',    range: '60–250Hz' },
  { key: 'low_mids',   label: 'Lo-Mid',  range: '250–500Hz' },
  { key: 'mids',        label: 'Mids',    range: '500–2kHz' },
  { key: 'upper_mids', label: 'Hi-Mid',  range: '2–6kHz' },
  { key: 'presence',   label: 'Pres.',   range: '6–12kHz' },
  { key: 'air',         label: 'Air',     range: '12–20kHz' },
]

function bandColor(value) {
  if (value > 75) return '#e05555'
  if (value > 50) return '#7c6af7'
  if (value > 25) return '#5b9cf6'
  return '#3a5a8a'
}

export default function SpectrumDisplay({ spectrum, spectrum_db }) {
  if (!spectrum) return null

  return (
    <div className="spectrum-display">
      <h3>Frequency Spectrum</h3>
      <div className="spectrum-bars">
        {BANDS.map(({ key, label, range }) => {
          const val = spectrum[key] ?? 0
          const db = spectrum_db?.[key]
          return (
            <div key={key} className="spectrum-band">
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ height: `${val}%`, background: bandColor(val) }}
                />
              </div>
              <span className="band-label">{label}</span>
              <span className="band-range">{range}</span>
              {db !== undefined && <span className="band-db">{db}dB</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
