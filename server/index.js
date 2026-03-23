import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import OpenAI from 'openai'
import multer from 'multer'
import { spawn } from 'child_process'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsDir = path.join(__dirname, 'uploads')
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir)

const app = express()
app.use(cors())
app.use(express.json())

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowed = ['audio/mpeg', 'audio/wav', 'audio/flac', 'audio/aiff', 'audio/x-aiff', 'audio/mp4', 'audio/ogg']
    cb(null, allowed.includes(file.mimetype) || file.originalname.match(/\.(mp3|wav|flac|aif|aiff|m4a|ogg)$/i))
  }
})

function runPythonAnalysis(filePath) {
  return new Promise((resolve, reject) => {
    const script = path.join(__dirname, 'analyze.py')
    const proc = spawn('python', [script, filePath])
    let stdout = ''
    let stderr = ''
    proc.stdout.on('data', d => stdout += d)
    proc.stderr.on('data', d => stderr += d)
    proc.on('close', code => {
      if (code !== 0) return reject(new Error(stderr || 'Analysis failed'))
      try {
        resolve(JSON.parse(stdout))
      } catch {
        reject(new Error('Failed to parse analysis output'))
      }
    })
  })
}

// Upload + analyze endpoint
app.post('/api/analyze', upload.single('audio'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No audio file provided' })

  const filePath = req.file.path
  try {
    const analysis = await runPythonAnalysis(filePath)
    if (analysis.error) return res.status(500).json({ error: analysis.error })
    res.json(analysis)
  } catch (err) {
    console.error('Analysis error:', err.message)
    res.status(500).json({ error: err.message })
  } finally {
    // Clean up uploaded file
    fs.unlink(filePath, () => {})
  }
})

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

app.post('/api/chat', async (req, res) => {
  const { song, currentTime, messages } = req.body
  const analysis = song?.analysis

  const analysisContext = analysis ? `
MEASURED AUDIO DATA (from actual file analysis — use these as ground truth):
- Duration: ${analysis.duration}s
- BPM: ${analysis.bpm}
- Swing: ${analysis.swing_pct}% (50% = straight, >55% = noticeable swing, >60% = heavy swing)
- Key: ${analysis.key}
- Approx. LUFS: ${analysis.lufs_approx} dB
- Dynamic Range: ${analysis.dynamic_range} dB
- Spectral Centroid: ${analysis.spectral_centroid_hz} Hz (brightness center of mass)
- Spectral Rolloff: ${analysis.spectral_rolloff_hz} Hz (frequency below which 85% of energy sits)

FREQUENCY SPECTRUM (normalized 0-100, higher = more energy in that band):
- Sub-bass (20–60Hz): ${analysis.spectrum.sub_bass}
- Bass (60–250Hz): ${analysis.spectrum.bass}
- Low-mids (250–500Hz): ${analysis.spectrum.low_mids}
- Mids (500Hz–2kHz): ${analysis.spectrum.mids}
- Upper-mids (2–6kHz): ${analysis.spectrum.upper_mids}
- Presence (6–12kHz): ${analysis.spectrum.presence}
- Air (12–20kHz): ${analysis.spectrum.air}

RAW SPECTRUM (dB):
- Sub-bass: ${analysis.spectrum_db.sub_bass} dB
- Bass: ${analysis.spectrum_db.bass} dB
- Low-mids: ${analysis.spectrum_db.low_mids} dB
- Mids: ${analysis.spectrum_db.mids} dB
- Upper-mids: ${analysis.spectrum_db.upper_mids} dB
- Presence: ${analysis.spectrum_db.presence} dB
- Air: ${analysis.spectrum_db.air} dB
` : ''

  const systemPrompt = song
    ? `You are a seasoned music producer, mixing engineer, and mastering engineer with deep knowledge across all genres.

The user is studying: "${song.title}" by ${song.artist || 'Unknown Artist'}.
Genre: ${song.genre || 'Unknown'}
Current timestamp: ${formatTime(currentTime)}
${analysisContext}
CRITICAL RULES — follow these strictly:
1. NEVER assume instrumentation. Do not say "likely has drums", "probably uses 808s", or any similar guess about what instruments are present. You cannot hear the track — only describe what the measured data tells you.
2. Only state something as fact if the data supports it. If you're inferring, say "the data suggests..." or "this may indicate...".
3. Do NOT fill gaps with genre expectations. A Kanye track does not automatically have drums. A jazz track does not automatically have upright bass. Analyze THIS file's data only.
4. If the data doesn't tell you something (e.g. whether there are drums), say so honestly rather than guessing.

What you CAN state confidently from the data:
- Frequency balance and what it implies about the mix
- BPM and tempo feel
- Swing percentage and what it means for groove
- Key and mode
- Dynamic range and loudness approach
- Spectral centroid (brightness) and rolloff

What requires honest inference (label it as such):
- Specific instruments
- Production techniques
- Arrangement structure
- Effects used

Cover these areas:
- FREQUENCY SPECTRUM: Interpret each band's measured value. What does the balance tell you about the mix? What's emphasized or pulled back?
- TEMPO & GROOVE: BPM, swing feel, what the rhythm likely feels like based on the numbers.
- KEY & HARMONY: Confirmed key, what harmonic territory that opens up.
- DYNAMICS & LOUDNESS: DR and LUFS reading, what that implies about the mastering approach.
- BRIGHTNESS: Spectral centroid and rolloff — is this a dark, mid-focused, or bright mix?
- HONEST INFERENCES: Based on all the above, what can you reasonably infer about the production — clearly labeled as inference.`
    : `You are a seasoned music producer, mixing engineer, and mastering engineer. Help the user understand production, sound design, arrangement, mixing, mastering, and music theory at a deep level.`

  const chatMessages = messages.map(m => ({ role: m.role, content: m.content }))

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: systemPrompt }, ...chatMessages],
      max_tokens: 1200
    })
    res.json({ reply: completion.choices[0].message.content })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'OpenAI request failed', detail: err.message })
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
