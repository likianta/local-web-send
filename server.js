import express from 'express'
import multer from 'multer'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import trash from 'trash'

const fsp = fs.promises

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 2017)
const HOST = process.env.HOST || '0.0.0.0'
const MAX_FILE_SIZE = 200 * 1024 * 1024 // 200MB per file
const MAX_FILES = 10

const PUBLIC_DIR = path.join(__dirname, 'public')
const DATA_DIR = path.join(__dirname, 'data')
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')
const SHARED_DIR = path.join(DATA_DIR, 'shared')
const FILE_PICKS_DIR = path.join(SHARED_DIR, 'file-picks')
const STORE_FILE = path.join(DATA_DIR, 'messages.json')
const SHARES_FILE = path.join(DATA_DIR, 'shares.json')
const PICKS_FILE = path.join(DATA_DIR, 'file-picks.json')

// ---------- DATA_PICKER_HOME ----------

function readDataPickerHome() {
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

  return value ?? os.homedir()
}

const DATA_PICKER_HOME = (() => {
  const requested = path.resolve(readDataPickerHome())
  try {
    const real = fs.realpathSync(requested)
    if (!fs.statSync(real).isDirectory()) throw new Error('Not a directory')
    return real
  } catch (err) {
    console.error(`Invalid home folder "${requested}": ${err.message}`)
    process.exit(1)
  }
})()

const DATA_PICKER_HOME_NAME = path.basename(DATA_PICKER_HOME) || 'Home'

for (const dir of [UPLOAD_DIR, SHARED_DIR, FILE_PICKS_DIR]) {
  fs.mkdirSync(dir, { recursive: true })
}

// ---------- Helpers ----------

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function normalizeForCompare(value) {
  return process.platform === 'win32' ? value.toLowerCase() : value
}

function isInside(base, target) {
  const safeBase = normalizeForCompare(base)
  const safeTarget = normalizeForCompare(target)
  return safeTarget === safeBase || safeTarget.startsWith(safeBase + path.sep)
}

function pathExists(target) {
  try {
    fs.lstatSync(target)
    return true
  } catch {
    return false
  }
}

function relativeInside(base, target) {
  const rel = path.relative(base, target)
  if (rel === '') return ''
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return null
  return rel.split(path.sep).join('/')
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
    real = await fsp.realpath(target)
  } catch {
    throw new HttpError(404, 'File not found')
  }
  if (!isInside(base, real)) throw new HttpError(403, 'Path is outside the allowed folder')

  const stat = await fsp.stat(real)
  if (expectedType === 'dir' && !stat.isDirectory()) throw new HttpError(400, 'Not a folder')
  if (expectedType === 'file' && !stat.isFile()) throw new HttpError(400, 'Not a file')
  return { path: real, stat }
}

// Resolve an existing entry without following the final symlink, so rename and
// delete operate on the entry itself while still validating its real location
async function resolveEntry(base, relPath = '') {
  const target = resolveLexical(base, relPath)
  let real
  try {
    real = await fsp.realpath(target)
  } catch {
    throw new HttpError(404, 'File not found')
  }
  if (!isInside(base, real)) throw new HttpError(403, 'Path is outside the allowed folder')
  return target
}

async function removeSymlink(linkPath) {
  let stat
  try {
    stat = await fsp.lstat(linkPath)
  } catch (err) {
    if (err.code === 'ENOENT') return
    throw err
  }

  if (!stat.isSymbolicLink()) throw new HttpError(409, 'Refusing to remove a non-symbolic link')

  try {
    await fsp.unlink(linkPath)
  } catch (err) {
    // Directory links on Windows may need rmdir instead of unlink
    if (process.platform === 'win32' && (err.code === 'EPERM' || err.code === 'EISDIR')) {
      await fsp.rmdir(linkPath)
    } else {
      throw err
    }
  }
}

async function createUniqueLink(dir, target, type) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const uid = crypto.randomUUID()
    const linkPath = path.join(dir, uid)
    try {
      await fsp.symlink(target, linkPath, type)
      return uid
    } catch (err) {
      if (err.code !== 'EEXIST') throw err
    }
  }
  throw new HttpError(500, 'Could not create a unique link')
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

  const dirents = await fsp.readdir(dirPath, { withFileTypes: true })
  const parentRel = relativeInside(base, dirPath) ?? ''
  const entries = []

  for (const dirent of dirents) {
    if (dirent.name.startsWith('.')) continue

    const abs = path.join(dirPath, dirent.name)
    try {
      // Follow symlinks but skip anything that leaves the allowed folder
      const real = await fsp.realpath(abs)
      if (!isInside(base, real)) continue

      const entryStat = await fsp.stat(real)
      if (!entryStat.isFile() && !entryStat.isDirectory()) continue

      entries.push({
        name: dirent.name,
        type: entryStat.isDirectory() ? 'dir' : 'file',
        size: entryStat.size,
        mtime: entryStat.mtimeMs,
        path: parentRel ? `${parentRel}/${dirent.name}` : dirent.name,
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

// ---------- JSON stores ----------

function loadArrayStore(file, label) {
  try {
    if (!fs.existsSync(file)) return []
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error(`Failed to read ${label}, starting with an empty list:`, err)
    return []
  }
}

function createSaver(file, getData, label) {
  let timer = null
  return () => {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      try {
        const tmp = `${file}.tmp`
        fs.writeFileSync(tmp, JSON.stringify(getData()))
        fs.renameSync(tmp, file)
      } catch (err) {
        console.error(`Failed to save ${label}:`, err)
      }
    }, 120)
  }
}

let messages = loadArrayStore(STORE_FILE, 'message history')
let seq = messages.reduce((max, message) => Math.max(max, message.seq || 0), 0)
const saveStore = createSaver(STORE_FILE, () => messages, 'message history')

let shares = loadArrayStore(SHARES_FILE, 'shared folders').filter(
  (share) => share && typeof share.uid === 'string' && typeof share.abspath === 'string',
)
const saveShares = createSaver(SHARES_FILE, () => shares, 'shared folders')

let picks = loadArrayStore(PICKS_FILE, 'picked files').filter(
  (pick) => pick && typeof pick.uid === 'string' && typeof pick.abspath === 'string',
)
const savePicks = createSaver(PICKS_FILE, () => picks, 'picked files')

function publicShare(share) {
  let broken = false
  try {
    broken = !fs.statSync(share.abspath).isDirectory()
  } catch {
    broken = true
  }

  return {
    uid: share.uid,
    name: share.name,
    relPath: relativeInside(DATA_PICKER_HOME, share.abspath) ?? '',
    symlinkTime: share.symlinkTime,
    createdAt: share.createdAt,
    broken,
  }
}

function findMessage(id) {
  return messages.find((message) => message.id === id && message.file)
}

function findShare(uid) {
  const share = shares.find((item) => item.uid === uid)
  if (!share) throw new HttpError(404, 'Shared folder not found')
  return share
}

function findPick(uid) {
  const pick = picks.find((item) => item.uid === uid)
  if (!pick) throw new HttpError(404, 'Picked file not found')
  return pick
}

async function resolvePickFilePath(pick) {
  const linkPath = path.join(FILE_PICKS_DIR, pick.uid)
  let real
  try {
    real = await fsp.realpath(linkPath)
  } catch {
    throw new HttpError(404, 'Picked file not found')
  }

  if (normalizeForCompare(real) !== normalizeForCompare(pick.abspath)) {
    throw new HttpError(404, 'Picked file not found')
  }

  const stat = await fsp.stat(real)
  if (!stat.isFile()) throw new HttpError(404, 'Picked file not found')
  return real
}

async function messageFilePath(message) {
  if (message.pickUid) {
    return resolvePickFilePath(findPick(message.pickUid))
  }
  if (message.file?.stored) return path.join(UPLOAD_DIR, message.file.stored)
  throw new HttpError(404, 'File not found')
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
        const share = shares.find((item) => item.uid === req.params.uid)
        if (!share) throw new HttpError(404, 'Shared folder not found')

        const target = resolveLexical(share.abspath, typeof req.query.path === 'string' ? req.query.path : '')
        const real = fs.realpathSync(target)
        if (!isInside(share.abspath, real) || !fs.statSync(real).isDirectory()) {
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
  res.json({ pickerHomeName: DATA_PICKER_HOME_NAME })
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

// Browse DATA_PICKER_HOME
app.get('/api/browse', async (req, res) => {
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const result = await listDirectory(DATA_PICKER_HOME, relPath)
  res.json(result)
})

// Pick a file from the PC and link it into data/shared/file-picks/<uid>
app.post('/api/pick', async (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const { path: absPath, stat } = await resolveExisting(DATA_PICKER_HOME, relPath, 'file')

  const uid = await createUniqueLink(FILE_PICKS_DIR, absPath, 'file')
  const name = path.basename(absPath)
  const mime = mimeFromName(name)
  const symlinkTime = new Date().toISOString()

  const message = {
    id: crypto.randomUUID(),
    seq: ++seq,
    type: mime.startsWith('image/') ? 'image' : 'file',
    origin: 'pc',
    pickUid: uid,
    file: {
      name,
      size: stat.size,
      mime,
    },
    createdAt: symlinkTime,
  }

  picks.push({
    uid,
    name,
    abspath: absPath,
    size: stat.size,
    mime,
    symlinkTime,
    createdAt: symlinkTime,
    messageId: message.id,
  })
  messages.push(message)

  savePicks()
  saveStore()
  broadcast('message', message)
  res.status(201).json(message)
})

// Inline image preview
app.get('/api/file/:id', async (req, res) => {
  const message = findMessage(req.params.id)
  if (!message) return res.status(404).end()

  const filePath = await messageFilePath(message)
  res.type(message.file.mime)
  res.set(
    'Cache-Control',
    message.pickUid ? 'private, max-age=0, must-revalidate' : 'private, max-age=31536000, immutable',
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

// ---------- Picked files ----------

app.get('/api/picks/:uid', (req, res) => {
  const pick = findPick(req.params.uid)
  res.json({
    uid: pick.uid,
    name: pick.name,
    abspath: pick.abspath,
    size: pick.size,
    mime: pick.mime,
    symlinkTime: pick.symlinkTime,
    createdAt: pick.createdAt,
    messageId: pick.messageId,
  })
})

app.delete('/api/picks/:uid', async (req, res) => {
  const pick = findPick(req.params.uid)
  await removeSymlink(path.join(FILE_PICKS_DIR, pick.uid))

  picks = picks.filter((item) => item.uid !== pick.uid)
  savePicks()

  const removedMessages = messages.filter((message) => message.pickUid === pick.uid)
  if (removedMessages.length) {
    messages = messages.filter((message) => message.pickUid !== pick.uid)
    saveStore()
    for (const message of removedMessages) broadcast('message-removed', { id: message.id })
  }

  res.json({ ok: true, removedMessageIds: removedMessages.map((message) => message.id) })
})

// ---------- Shared folder API ----------

app.get('/api/shares', (_req, res) => {
  res.json({ shares: shares.map(publicShare) })
})

// Link a PC folder into data/shared/<uid>
app.post('/api/shares', async (req, res) => {
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const { path: absPath } = await resolveExisting(DATA_PICKER_HOME, relPath, 'dir')

  const existing = shares.find((share) => normalizeForCompare(share.abspath) === normalizeForCompare(absPath))
  if (existing) return res.json(publicShare(existing))

  const uid = await createUniqueLink(SHARED_DIR, absPath, 'dir')
  const symlinkTime = new Date().toISOString()
  const share = {
    uid,
    name: path.basename(absPath) || DATA_PICKER_HOME_NAME,
    abspath: absPath,
    symlinkTime,
    createdAt: symlinkTime,
  }

  shares.push(share)
  saveShares()
  broadcastShares()
  res.status(201).json(publicShare(share))
})

// Shared folder details
app.get('/api/shares/:uid', (req, res) => {
  const share = findShare(req.params.uid)
  res.json({ ...publicShare(share), abspath: share.abspath })
})

// Remove a shared folder link without touching the original folder
app.delete('/api/shares/:uid', async (req, res) => {
  const share = findShare(req.params.uid)
  await removeSymlink(path.join(SHARED_DIR, share.uid))

  shares = shares.filter((item) => item.uid !== share.uid)
  saveShares()
  broadcastShares()
  res.json({ ok: true })
})

// Browse a shared folder
app.get('/api/shares/:uid/browse', async (req, res) => {
  const share = findShare(req.params.uid)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const result = await listDirectory(share.abspath, relPath)
  res.json({ share: publicShare(share), ...result })
})

// Download a file from a shared folder
app.get('/api/shares/:uid/download', async (req, res) => {
  const share = findShare(req.params.uid)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  const { path: absPath } = await resolveExisting(share.abspath, relPath, 'file')
  res.download(absPath, path.basename(absPath))
})

// Upload files into the current shared folder
app.post('/api/shares/:uid/upload', shareUpload.array('files', MAX_FILES), (req, res) => {
  const files = req.files || []
  if (!files.length) return res.status(400).json({ error: 'No files received' })
  res.status(201).json({ uploaded: files.map((file) => ({ name: file.filename, size: file.size })) })
})

// Move a shared folder entry to the system Trash
app.delete('/api/shares/:uid/entry', async (req, res) => {
  const share = findShare(req.params.uid)
  const relPath = typeof req.query.path === 'string' ? req.query.path : ''
  if (!relPath) throw new HttpError(400, 'Cannot delete the shared folder itself')

  const targetPath = await resolveEntry(share.abspath, relPath)
  if (targetPath === share.abspath) throw new HttpError(400, 'Cannot delete the shared folder itself')

  await trash(targetPath, { glob: false })
  res.json({ ok: true })
})

// Rename a shared folder entry
app.patch('/api/shares/:uid/entry', async (req, res) => {
  const share = findShare(req.params.uid)
  const relPath = typeof req.body?.path === 'string' ? req.body.path : ''
  const nextName = typeof req.body?.name === 'string' ? req.body.name.trim() : ''

  if (!nextName || nextName === '.' || nextName === '..' || /[/\\\0]/.test(nextName)) {
    throw new HttpError(400, 'Invalid name')
  }

  const targetPath = await resolveEntry(share.abspath, relPath)
  if (targetPath === share.abspath) throw new HttpError(400, 'Cannot rename the shared folder itself')

  const destination = path.join(path.dirname(targetPath), nextName)
  if (!isInside(share.abspath, destination)) throw new HttpError(403, 'Path is outside the allowed folder')

  const sameFile = normalizeForCompare(destination) === normalizeForCompare(targetPath)
  if (!sameFile && pathExists(destination)) {
    throw new HttpError(409, 'An item with this name already exists')
  }

  await fsp.rename(targetPath, destination)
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
  console.log(`\n  DATA_PICKER_HOME: ${DATA_PICKER_HOME}`)
  console.log(`  Data directory:   ${DATA_DIR}\n`)
})
