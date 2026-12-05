import express from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import trash from 'trash'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 2017)
const HOST = process.env.HOST || '0.0.0.0'
const MAX_FILE_SIZE = 200 * 1024 * 1024 // 200MB per file
const MAX_FILES = 10

const PUBLIC_DIR = path.join(__dirname, 'public')
const DATA_DIR = path.join(__dirname, 'data')
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const STORE_FILE = path.join(DATA_DIR, 'messages.json')
const SHARES_FILE = path.join(DATA_DIR, 'shares.json')

// ---------- PC root folder ----------

function readHomeArg() {
  const args = process.argv.slice(2)
  let value = null

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg.startsWith('--home=')) {
      value = arg.slice('--home='.length)
    } else if (arg === '--home' && args[index + 1] && !args[index + 1].startsWith('--')) {
      value = args[index + 1]
      index += 1
    }
  }

  return value ?? process.env.PC_HOME ?? os.homedir()
}

const PC_HOME = (() => {
  const requested = path.resolve(readHomeArg())
  try {
    const real = fs.realpathSync(requested)
    if (!fs.statSync(real).isDirectory()) throw new Error('Not a directory')
    return real
  } catch (err) {
    console.error(`Invalid home folder "${requested}": ${err.message}`)
    process.exit(1)
  }
})()

const HOME_NAME = path.basename(PC_HOME) || 'Home'

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// ---------- Helpers ----------

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function isInside(base, target) {
  return target === base || target.startsWith(base + path.sep)
}

function pathExists(target) {
  try {
    fs.lstatSync(target)
    return true
  } catch {
    return false
  }
}

// Resolve a relative path without touching the disk, and keep it inside the base folder
function resolveLexical(base, relPath = '') {
  if (typeof relPath !== 'string' || relPath.includes('\0') || path.isAbsolute(relPath)) {
    throw new HttpError(400, 'Invalid path')
  }
  const target = path.resolve(base, relPath)
  if (!isInside(base, target)) throw new HttpError(403, 'Path is outside the allowed folder')
  return target
}

// Resolve an existing path and make sure symlinks do not escape the base folder
async function resolveExisting(base, relPath = '', expectedType) {
  const target = resolveLexical(base, relPath)
  let real
  try {
    real = await fs.promises.realpath(target)
  } catch {
    throw new HttpError(404, 'File not found')
  }
  if (!isInside(base, real)) throw new HttpError(403, 'Path is outside the allowed folder')

  const stat = await fs.promises.stat(real)
  if (expectedType === 'dir' && !stat.isDirectory()) throw new HttpError(400, 'Not a folder')
  if (expectedType === 'file' && !stat.isFile()) throw new HttpError(400, 'Not a file')
  return { path: real, stat }
}

async function resolveExternalFile(absPath) {
  let real
  try {
    real = await fs.promises.realpath(absPath)
  } catch {
    throw new HttpError(404, 'File not found')
  }
  if (!isInside(PC_HOME, real) || !(await fs.promises.stat(real)).isFile()) {
    throw new HttpError(404, 'File not found')
  }
  return real
}

// Resolve an existing entry without following the final symlink, so rename and
// delete operate on the entry itself while still validating its real location
async function resolveEntry(base, relPath = '') {
  const target = resolveLexical(base, relPath)
  let real
  try {
    real = await fs.promises.realpath(target)
  } catch {
    throw new HttpError(404, 'File not found')
  }
  if (!isInside(base, real)) throw new HttpError(403, 'Path is outside the allowed folder')
  return target
}

function relativePath(base, target) {
  return path.relative(base, target).split(path.sep).join('/')
}

function joinRel(relPath, name) {
  const parent = String(relPath || '').replace(/^\/+|\/+$/g, '')
  return parent ? `${parent}/${name}` : name
}

function mimeFromName(name) {
  const imageMimes = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.bmp': 'image/bmp',
    '.svg': 'image/svg+xml',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',
  }
  return imageMimes[path.extname(name).toLowerCase()] || 'application/octet-stream'
}

async function listDirectory(base, relPath = '') {
  const { path: dirPath, stat } = await resolveExisting(base, relPath)
  if (!stat.isDirectory()) throw new HttpError(400, 'Not a folder')

  const dirents = await fs.promises.readdir(dirPath, { withFileTypes: true })
  const parentRel = relativePath(base, dirPath)
  const entries = []

  for (const dirent of dirents) {
    if (dirent.name.startsWith('.')) continue

    const abs = path.join(dirPath, dirent.name)
    try {
      // Follow symlinks but skip anything that leaves the allowed folder
      const real = await fs.promises.realpath(abs)
      if (!isInside(base, real)) continue

      const entryStat = await fs.promises.stat(real)
      if (!entryStat.isFile() && !entryStat.isDirectory()) continue

      entries.push({
        name: dirent.name,
        type: entryStat.isDirectory() ? 'dir' : 'file',
        size: entryStat.size,
        mtime: entryStat.mtimeMs,
        path: joinRel(parentRel, dirent.name),
      })
    } catch {
      // Skip unreadable or broken entries
    }
  }

  entries.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  })

  return { path: parentRel, entries }
}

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

// Never expose absolute PC paths to clients
function publicMessage(message) {
  if (!message.file?.externalPath) return message
  const { externalPath, ...file } = message.file
  return { ...message, file }
}

async function messageFilePath(message) {
  if (message.file.externalPath) return resolveExternalFile(message.file.externalPath)
  return path.join(UPLOAD_DIR, message.file.stored)
}

function findMessage(id) {
  return messages.find((m) => m.id === id && m.file)
}

// ---------- Shared folder store ----------

let shares = []

try {
  if (fs.existsSync(SHARES_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(SHARES_FILE, 'utf8'))
    if (Array.isArray(parsed)) {
      shares = parsed
        .filter((share) => share && typeof share.id === 'string' && typeof share.target === 'string')
        .map((share) => {
          try {
            return { ...share, root: fs.realpathSync(share.target) }
          } catch {
            return share
          }
        })
    }
  }
} catch (err) {
  console.error('Failed to read shared folders, starting with an empty list:', err)
}

let saveSharesTimer = null
function saveShares() {
  if (saveSharesTimer) return
  saveSharesTimer = setTimeout(() => {
    saveSharesTimer = null
    try {
      const tmp = `${SHARES_FILE}.tmp`
      fs.writeFileSync(tmp, JSON.stringify(shares))
      fs.renameSync(tmp, SHARES_FILE)
    } catch (err) {
      console.error('Failed to save shared folders:', err)
    }
  }, 120)
}

function uidForPath(absPath) {
  // Matches hex()[::4] on an MD5 digest: an 8-character lowercase identifier
  const hex = crypto.createHash('md5').update(absPath).digest('hex')
  return hex
    .split('')
    .filter((_, index) => index % 4 === 0)
    .join('')
    .toLowerCase()
}

function publicShare(share) {
  let relPath = share.relPath || ''
  let broken = false
  try {
    const real = fs.realpathSync(share.target)
    relPath = relativePath(PC_HOME, real)
    broken = !fs.statSync(real).isDirectory()
  } catch {
    broken = true
  }
  return {
    id: share.id,
    name: share.name,
    relPath,
    createdAt: share.createdAt,
    broken,
  }
}

function findShare(id) {
  const share = shares.find((item) => item.id === id)
  if (!share) throw new HttpError(404, 'Shared folder not found')
  return share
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

function broadcastShares() {
  broadcast('shares', shares.map(publicShare))
}

// ---------- Upload handling ----------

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

function uniqueName(dir, name) {
  const ext = path.extname(name)
  const stem = path.basename(name, ext)
  let candidate = name
  let counter = 1
  while (pathExists(path.join(dir, candidate))) {
    candidate = `${stem} (${counter})${ext}`
    counter += 1
  }
  return candidate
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

const shareUpload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      try {
        const share = shares.find((item) => item.id === req.params.id)
        if (!share) throw new HttpError(404, 'Shared folder not found')

        const target = resolveLexical(share.root, typeof req.query.path === 'string' ? req.query.path : '')
        const real = fs.realpathSync(target)
        if (!isInside(share.root, real) || !fs.statSync(real).isDirectory()) {
          throw new HttpError(403, 'Invalid upload folder')
        }

        req._shareUploadDir = real
        cb(null, real)
      } catch (err) {
        cb(err)
      }
    },
    filename: (req, file, cb) => {
      const original = path.basename(decodeFileName(file.originalname)).replace(/\0/g, '').trim() || 'file'
      cb(null, uniqueName(req._shareUploadDir, original))
    },
  }),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
})

// ---------- App ----------

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))

// App configuration for the client
app.get('/api/config', (_req, res) => {
  res.json({ homeName: HOME_NAME })
})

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
  res.json({ messages: messages.map(publicMessage) })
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
  broadcast('message', publicMessage(message))
  res.status(201).json(publicMessage(message))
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
    broadcast('message', publicMessage(message))
    return message
  })

  saveStore()
  res.status(201).json({ messages: created.map(publicMessage) })
})

// Browse the PC root folder
app.get('/api/browse', async (req, res) => {
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const result = await listDirectory(PC_HOME, relPath)
  res.json(result)
})

// Share a single file from the PC as a message
app.post('/api/pick', async (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const { path: absPath, stat } = await resolveExisting(PC_HOME, relPath, 'file')
  const name = path.basename(absPath)
  const mime = mimeFromName(name)

  const message = {
    id: crypto.randomUUID(),
    seq: ++seq,
    type: mime.startsWith('image/') ? 'image' : 'file',
    origin: 'pc',
    file: {
      name,
      size: stat.size,
      mime,
      externalPath: absPath,
    },
    createdAt: new Date().toISOString(),
  }

  messages.push(message)
  saveStore()
  broadcast('message', publicMessage(message))
  res.status(201).json(publicMessage(message))
})

// Inline image preview
app.get('/api/file/:id', async (req, res) => {
  const message = findMessage(req.params.id)
  if (!message) return res.status(404).end()

  const filePath = await messageFilePath(message)
  res.type(message.file.mime)
  res.set(
    'Cache-Control',
    message.file.stored ? 'private, max-age=31536000, immutable' : 'private, max-age=0, must-revalidate',
  )
  res.sendFile(filePath)
})

// Download with the original filename
app.get('/api/download/:id', async (req, res) => {
  const message = findMessage(req.params.id)
  if (!message) return res.status(404).end()

  const filePath = await messageFilePath(message)
  res.download(filePath, message.file.name)
})

// ---------- Shared folder API ----------

app.get('/api/shares', (_req, res) => {
  res.json({ shares: shares.map(publicShare) })
})

// Link a PC folder into the data folder via symlink
app.post('/api/shares', async (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const { path: absPath } = await resolveExisting(PC_HOME, relPath, 'dir')

  const id = uidForPath(absPath)
  const existing = shares.find((share) => share.id === id)
  if (existing) return res.json(publicShare(existing))

  const name = path.basename(absPath) || HOME_NAME
  const linkName = `${name}-${id}`
  const linkPath = path.join(DATA_DIR, linkName)
  const existingLink = fs.lstatSync(linkPath, { throwIfNoEntry: false })

  if (existingLink) {
    let linkTarget = null
    try {
      linkTarget = fs.realpathSync(linkPath)
    } catch {
      /* broken link */
    }
    if (!existingLink.isSymbolicLink() || linkTarget !== absPath) {
      throw new HttpError(409, 'Another shared folder already uses this name')
    }
  } else {
    await fs.promises.symlink(absPath, linkPath, 'dir')
  }

  const share = {
    id,
    name,
    target: absPath,
    root: absPath,
    relPath: relativePath(PC_HOME, absPath),
    linkName,
    createdAt: new Date().toISOString(),
  }

  shares.push(share)
  saveShares()
  broadcastShares()
  res.status(201).json(publicShare(share))
})

// Browse a shared folder
app.get('/api/shares/:id/browse', async (req, res) => {
  const share = findShare(req.params.id)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const result = await listDirectory(share.root, relPath)
  res.json({ share: publicShare(share), ...result })
})

// Download a file from a shared folder
app.get('/api/shares/:id/download', async (req, res) => {
  const share = findShare(req.params.id)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const { path: absPath } = await resolveExisting(share.root, relPath, 'file')
  res.download(absPath, path.basename(absPath))
})

// Upload files into the current shared folder
app.post('/api/shares/:id/upload', shareUpload.array('files', MAX_FILES), (req, res) => {
  const files = req.files || []
  if (!files.length) return res.status(400).json({ error: 'No files received' })
  res.status(201).json({ uploaded: files.map((file) => ({ name: file.filename, size: file.size })) })
})

// Move a shared folder entry to the system Trash
app.delete('/api/shares/:id/entry', async (req, res) => {
  const share = findShare(req.params.id)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  if (!relPath) throw new HttpError(400, 'Cannot delete the shared folder itself')

  const targetPath = await resolveEntry(share.root, relPath)
  if (targetPath === share.root) throw new HttpError(400, 'Cannot delete the shared folder itself')

  await trash(targetPath, { glob: false })
  res.json({ ok: true })
})

// Rename a shared folder entry
app.patch('/api/shares/:id/entry', async (req, res) => {
  const share = findShare(req.params.id)
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : ''

  if (!nextName || nextName === '.' || nextName === '..' || /[/\\\0]/.test(nextName)) {
    throw new HttpError(400, 'Invalid name')
  }

  const targetPath = await resolveEntry(share.root, relPath)
  if (targetPath === share.root) throw new HttpError(400, 'Cannot rename the shared folder itself')

  const destination = path.join(path.dirname(targetPath), nextName)
  if (!isInside(share.root, destination)) throw new HttpError(403, 'Path is outside the allowed folder')

  const sameFile = destination.toLowerCase() === targetPath.toLowerCase()
  if (!sameFile && pathExists(destination)) {
    throw new HttpError(409, 'An item with this name already exists')
  }

  await fs.promises.rename(targetPath, destination)
  res.json({ ok: true, name: nextName })
})

app.use(express.static(PUBLIC_DIR))

// Unified error handling
app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large. Each file must be under ${MAX_FILE_SIZE / 1024 / 1024}MB`
        : `Upload failed: ${err.message}`
    return res.status(400).json({ error: message })
  }

  if (err?.code === 'ENOENT') return res.status(404).json({ error: 'File not found' })
  if (err?.code === 'EACCES' || err?.code === 'EPERM') return res.status(403).json({ error: 'Permission denied' })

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
  console.log(`\n  PC home:       ${PC_HOME}`)
  console.log(`  Data directory: ${DATA_DIR}\n`)
})
