import { useState, useRef, useEffect } from 'react'
import { marked } from 'marked'

marked.setOptions({ breaks: true })

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function ChatSidebar({ song, currentTime }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Upload a track and I\'ll analyze it. Then ask me anything — chord progressions, groove feel, frequency balance, production techniques, whatever you want to dig into.' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!song) return
    setMessages([{ role: 'assistant', content: `Analyzing "${song.title}"...` }])
    runInitialAnalysis(song)
  }, [song?.id])

  async function runInitialAnalysis(s) {
    setLoading(true)
    const prompt = {
      role: 'user',
      content: `Give me a full production breakdown based strictly on the measured data. Do not assume any instrumentation — only describe what the numbers tell you. Cover: frequency spectrum analysis (interpret each band), tempo and groove feel, key and harmonic implications, dynamics and mastering approach, and brightness/tonal character. For anything beyond the data, clearly label it as inference.`
    }
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ song: s, currentTime: 0, messages: [prompt] })
      })
      const data = await res.json()
      setMessages([
        { role: 'assistant', content: data.reply },
        { role: 'assistant', content: 'Ask me anything to go deeper — a specific section, an instrument, the mix, whatever.' }
      ])
    } catch {
      setMessages([{ role: 'assistant', content: 'Auto-analysis failed. Ask me anything manually.' }])
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading) return

    const userMsg = { role: 'user', content: input.trim() }
    const updated = [...messages, userMsg]
    setMessages(updated)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ song, currentTime, messages: updated })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Make sure the server is running.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-sidebar">
      <h2>AI Producer</h2>
      {song && (
        <div className="chat-context">
          <span>{song.title} — {formatTime(currentTime)}</span>
        </div>
      )}
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`message ${m.role}`}>
            {m.role === 'assistant'
              ? <div className="message-body" dangerouslySetInnerHTML={{ __html: marked.parse(m.content) }} />
              : <p>{m.content}</p>
            }
          </div>
        ))}
        {loading && <div className="message assistant"><p>Thinking...</p></div>}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input">
        <input
          type="text"
          placeholder={song ? 'Ask about the production...' : 'Upload a track first'}
          value={input}
          disabled={!song || loading}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage()}
        />
        <button onClick={sendMessage} disabled={!song || loading}>Send</button>
      </div>
    </div>
  )
}
