import express from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 2017)
const HOST = process.env.HOST || '0.0.0.0'
const MAX_FILE_SIZE = 200 * 1024 * 1024 // 200MB per file
const MAX_FILES = 10

const PUBLIC_DIR = path.join(__dirname, 'public')
const DATA_DIR = path.join(__dirname, 'data')
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const STORE_FILE = path.join(DATA_DIR, 'messages.json')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// ---------- Message store ----------

let messages = []
let seq = 0

try {
  if (fs.existsSync(STORE_FILE)) {
    messages = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'))
    seq = messages.reduce((max, m) => Math.max(max, m.seq || 0), 0)
  }
} catch (err) {
  console.error('Failed to read message history, starting with an empty store:', err)
}

let saveTimer = null
function saveStore() {
  // Coalesce multiple writes within a short window
  if (saveTimer) return
  saveTimer = setTimeout(() => {
    saveTimer = null
    try {
      const tmp = `${STORE_FILE}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(messages))
      fs.renameSync(tmp, STORE_FILE)
    } catch (err) {
      console.error('Failed to save message store:', err)
    }
  }, 120)
}

// ---------- SSE realtime push ----------

const sseClients = new Set()

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  for (const client of sseClients) client.write(payload)
}

function broadcastPresence() {
  broadcast('presence', { devices: sseClients.size })
}

// ---------- Upload ----------

function decodeFileName(name) {
  // Some clients or proxies decode filenames as latin1; try to restore UTF-8
  try {
    const decoded = Buffer.from(name, 'latin1').toString('utf8')
    if (!decoded.includes('\uFFFD')) return decoded
  } catch {
    /* ignore */
  }
  return name
}

function safeMime(mime) {
  return /^[\w.+-]+\/[\w.+-]+$/.test(mime || '') ? mime : 'application/octet-stream'
}

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(decodeFileName(file.originalname)).replace(/[^.a-zA-Z0-9]/g, '').slice(0, 16)
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`)
    },
  }),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
})

// ---------- App ----------

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))

// Realtime event stream
app.get('/api/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.flushHeaders()
  res.write(': connected\n\n')

  sseClients.add(res)
  broadcastPresence()

  const ping = setInterval(() => res.write(': ping\n\n'), 25000)
  req.on('close', () => {
    clearInterval(ping)
    sseClients.delete(res)
    broadcastPresence()
  })
})

app.get('/api/messages', (_req, res) => {
  res.json({ messages })
})

// Send a text message
app.post('/api/messages', (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
  if (!text) return res.status(400).json({ error: 'Message cannot be empty' })
  if (text.length > 20000) return res.status(400).json({ error: 'Message is too long (20,000 characters max)' })

  const message = {
    id: crypto.randomUUID(),
    seq: ++seq,
    type: 'text',
    text,
    createdAt: new Date().toISOString(),
  }
  messages.push(message)
  saveStore()
  broadcast('message', message)
  res.status(201).json(message)
})

// Upload photos / files
app.post('/api/upload', upload.array('files', MAX_FILES), (req, res) => {
  const files = req.files || []
  if (!files.length) return res.status(400).json({ error: 'No files received' })

  const created = files.map((file) => {
    const mime = safeMime(file.mimetype)
    const message = {
      id: crypto.randomUUID(),
      seq: ++seq,
      type: mime.startsWith('image/') ? 'image' : 'file',
      file: {
        name: decodeFileName(file.originalname),
        size: file.size,
        mime,
        stored: file.filename,
      },
      createdAt: new Date().toISOString(),
    }
    messages.push(message)
    broadcast('message', message)
    return message
  })

  saveStore()
  res.status(201).json({ messages: created })
})

// Inline image preview
app.get('/api/file/:id', (req, res) => {
  const message = messages.find((m) => m.id === req.params.id && m.file)
  if (!message) return res.status(404).end()
  res.type(message.file.mime)
  res.set('Cache-Control', 'private, max-age=31536000, immutable')
  res.sendFile(path.join(UPLOAD_DIR, message.file.stored))
})

// Download with the original filename
app.get('/api/download/:id', (req, res) => {
  const message = messages.find((m) => m.id === req.params.id && m.file)
  if (!message) return res.status(404).end()
  res.download(path.join(UPLOAD_DIR, message.file.stored), message.file.name)
})

app.use(express.static(PUBLIC_DIR))

// Unified error handling, including upload limit errors
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large. Each file must be under ${MAX_FILE_SIZE / 1024 / 1024}MB`
        : `Upload failed: ${err.message}`
    return res.status(400).json({ error: message })
  }
  console.error(err)
  res.status(500).json({ error: 'Server error' })
})

app.listen(PORT, HOST, () => {
  const urls = []
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const net of nets || []) {
      if (net.family === 'IPv4' && !net.internal) urls.push(`http://${net.address}:${PORT}`)
    }
  }
  console.log('\n  Local Send is running\n')
  console.log(`  Local:  http://localhost:${PORT}`)
  for (const url of urls) console.log(`  Phone:  ${url}`)
  console.log(`\n  Data directory: ${DATA_DIR}\n`)
})
