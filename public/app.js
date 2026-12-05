const $ = (id) => document.getElementById(id)

const feed = $('messages')
const emptyState = $('empty')
const form = $('composer')
const input = $('input')
const sendBtn = $('send')
const attachBtn = $('attach')
const fileInput = $('file-input')

const statusDot = $('status-dot')
const statusText = $('status-text')

const uploadChip = $('upload-chip')
const uploadLabel = $('upload-label')
const uploadBar = $('upload-bar')

const lightbox = $('lightbox')
const lightboxStage = $('lightbox-stage')
const lightboxImg = $('lightbox-img')
const lightboxName = $('lightbox-name')
const lightboxDownload = $('lightbox-download')

const toastEl = $('toast')
const toastText = $('toast-text')

const ICONS = {
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><path d="M20 6 9 17l-5-5"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/></svg>',
}

const seen = new Set()
let deviceCount = 0
let uploading = false
let toastTimer = null

// ---------- Utilities ----------

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes
  let i = -1
  do {
    value /= 1024
    i += 1
  } while (value >= 1024 && i < units.length - 1)
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[i]}`
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

const nearBottom = () =>
  window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 200

function scrollToBottom(smooth) {
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

function showToast(message) {
  toastText.textContent = message
  toastEl.classList.remove('hidden')
  toastEl.classList.add('flex', 'toast-enter')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden')
    toastEl.classList.remove('flex', 'toast-enter')
  }, 1800)
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      /* Fall back to execCommand */
    }
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.appendChild(ta)
  ta.select()
  ta.setSelectionRange(0, text.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  return ok
}

// ---------- Message rendering ----------

function makeTime(iso) {
  const time = document.createElement('span')
  time.className = 'text-[11px] text-ink/30'
  time.textContent = formatTime(iso)
  return time
}

function makeCopyButton(text) {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className =
    'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium text-ink/40 transition hover:text-accent active:scale-95'
  btn.innerHTML = `${ICONS.copy}<span>Copy</span>`

  btn.addEventListener('click', async () => {
    const ok = await copyText(text)
    if (!ok) {
      showToast('Copy failed. Long-press the text to copy manually.')
      return
    }
    btn.innerHTML = `${ICONS.check}<span>Copied</span>`
    btn.classList.add('text-accent')
    setTimeout(() => {
      btn.innerHTML = `${ICONS.copy}<span>Copy</span>`
      btn.classList.remove('text-accent')
    }, 1500)
  })
  return btn
}

function buildTextMessage(message) {
  const article = document.createElement('article')
  article.className = 'flex justify-start'
  article.dataset.id = message.id
  article.dataset.seq = message.seq

  const wrap = document.createElement('div')
  wrap.className = 'max-w-[86%] sm:max-w-[75%]'

  const bubble = document.createElement('div')
  bubble.className =
    'rounded-[20px] rounded-bl-[6px] border border-black/[0.05] bg-white/95 px-4 py-3 shadow-[0_4px_18px_-10px_rgba(28,27,25,0.22)]'

  const p = document.createElement('p')
  p.className = 'whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink'
  p.textContent = message.text
  bubble.appendChild(p)

  const footer = document.createElement('div')
  footer.className = 'mt-1.5 flex items-center gap-2 pl-1.5'
  footer.append(makeCopyButton(message.text), makeTime(message.createdAt))

  wrap.append(bubble, footer)
  article.appendChild(wrap)
  return article
}

function buildImageMessage(message) {
  const article = document.createElement('article')
  article.className = 'flex justify-start'
  article.dataset.id = message.id
  article.dataset.seq = message.seq

  const wrap = document.createElement('div')
  wrap.className = 'max-w-[86%] sm:max-w-[360px]'

  const openBtn = document.createElement('button')
  openBtn.type = 'button'
  openBtn.className =
    'block overflow-hidden rounded-[20px] border border-black/[0.06] bg-white p-1.5 shadow-[0_4px_18px_-10px_rgba(28,27,25,0.25)] transition active:scale-[0.99]'

  const img = document.createElement('img')
  img.className =
    'max-h-[320px] min-h-[96px] w-auto min-w-[140px] max-w-full rounded-[14px] bg-black/[0.03] object-contain'
  img.loading = 'lazy'
  img.alt = message.file.name
  img.src = `/api/file/${message.id}`
  img.addEventListener('error', () => {
    img.replaceWith(document.createTextNode('Image failed to load'))
  })
  openBtn.appendChild(img)
  openBtn.addEventListener('click', () => openLightbox(message))

  const footer = document.createElement('div')
  footer.className = 'mt-1.5 flex items-center gap-3 pl-1.5'

  const download = document.createElement('a')
  download.href = `/api/download/${message.id}`
  download.setAttribute('download', message.file.name)
  download.className =
    'inline-flex items-center gap-1 rounded-full text-[11px] font-medium text-accent/80 transition hover:text-accent active:scale-95'
  download.innerHTML = `${ICONS.download}<span>Download</span>`

  footer.append(download, makeTime(message.createdAt))
  wrap.append(openBtn, footer)
  article.appendChild(wrap)
  return article
}

function buildFileMessage(message) {
  const article = document.createElement('article')
  article.className = 'flex justify-start'
  article.dataset.id = message.id
  article.dataset.seq = message.seq

  const wrap = document.createElement('div')
  wrap.className = 'w-full max-w-[86%] sm:max-w-[420px]'

  const card = document.createElement('div')
  card.className =
    'flex items-center gap-3 rounded-[20px] border border-black/[0.06] bg-white/95 p-3 shadow-[0_4px_18px_-10px_rgba(28,27,25,0.22)]'

  const iconBox = document.createElement('div')
  iconBox.className =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-emerald-500/15 to-teal-700/10 text-accent'
  iconBox.innerHTML = ICONS.file

  const info = document.createElement('div')
  info.className = 'min-w-0 flex-1'

  const name = document.createElement('p')
  name.className = 'truncate text-[14px] font-medium leading-5 text-ink'
  name.textContent = message.file.name
  name.title = message.file.name

  const meta = document.createElement('p')
  meta.className = 'mt-0.5 text-[11px] text-ink/40'
  meta.textContent = `${formatSize(message.file.size)} · ${formatTime(message.createdAt)}`

  info.append(name, meta)

  const download = document.createElement('a')
  download.href = `/api/download/${message.id}`
  download.setAttribute('download', message.file.name)
  download.setAttribute('aria-label', `Download ${message.file.name}`)
  download.className =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/[0.08] text-accent transition hover:bg-accent/[0.15] active:scale-95'
  download.innerHTML = ICONS.download

  card.append(iconBox, info, download)
  wrap.appendChild(card)
  article.appendChild(wrap)
  return article
}

function buildNode(message) {
  if (message.type === 'text') return buildTextMessage(message)
  if (message.type === 'image') return buildImageMessage(message)
  return buildFileMessage(message)
}

function insertMessageNode(node, seq) {
  for (const child of feed.children) {
    if (Number(child.dataset.seq) > seq) {
      feed.insertBefore(node, child)
      return
    }
  }
  feed.appendChild(node)
}

function upsertMessage(message, animate) {
  if (!message || seen.has(message.id)) return
  seen.add(message.id)

  const node = buildNode(message)
  if (animate) node.classList.add('msg-enter')
  insertMessageNode(node, message.seq || 0)
  emptyState.classList.add('hidden')
}

// ---------- Image preview ----------

function openLightbox(message) {
  lightboxName.textContent = message.file.name
  lightboxImg.src = `/api/file/${message.id}`
  lightboxDownload.href = `/api/download/${message.id}`
  lightboxDownload.setAttribute('download', message.file.name)
  lightbox.classList.remove('hidden')
  lightbox.classList.add('flex')
  document.body.style.overflow = 'hidden'
}

function closeLightbox() {
  lightbox.classList.add('hidden')
  lightbox.classList.remove('flex')
  lightboxImg.src = ''
  document.body.style.overflow = ''
}

lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox || event.target === lightboxStage) closeLightbox()
})
$('lightbox-close').addEventListener('click', closeLightbox)
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !lightbox.classList.contains('hidden')) closeLightbox()
})

// ---------- Realtime connection ----------

function setStatus(online, devices) {
  if (online) {
    statusDot.className = 'dot-pulse h-1.5 w-1.5 rounded-full bg-emerald-500'
    statusText.textContent = devices > 1 ? `${devices} online` : 'Connected'
  } else {
    statusDot.className = 'h-1.5 w-1.5 rounded-full bg-red-400'
    statusText.textContent = 'Reconnecting…'
  }
}

function connectEvents() {
  const source = new EventSource('/api/events')

  source.addEventListener('open', () => setStatus(true, deviceCount))

  source.addEventListener('error', () => setStatus(false))

  source.addEventListener('message', (event) => {
    let message
    try {
      message = JSON.parse(event.data)
    } catch {
      return
    }
    const stick = nearBottom()
    upsertMessage(message, true)
    if (stick) scrollToBottom(true)
  })

  source.addEventListener('presence', (event) => {
    try {
      deviceCount = JSON.parse(event.data).devices || 0
    } catch {
      return
    }
    setStatus(true, deviceCount)
  })
}

async function loadMessages() {
  try {
    const res = await fetch('/api/messages')
    if (!res.ok) throw new Error('Failed to load')
    const { messages } = await res.json()
    for (const message of messages) upsertMessage(message, false)
    if (messages.length) scrollToBottom(false)
  } catch {
    showToast('Failed to load message history')
  }
}

// ---------- Sending ----------

function autosize() {
  input.style.height = 'auto'
  input.style.height = `${Math.min(input.scrollHeight, 140)}px`
}

input.addEventListener('input', () => {
  autosize()
  sendBtn.disabled = !input.value.trim()
})

input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    form.requestSubmit()
  }
})

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const text = input.value.trim()
  if (!text) return

  sendBtn.disabled = true
  try {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Send failed')

    input.value = ''
    autosize()
    upsertMessage(data, true)
    scrollToBottom(true)
  } catch (error) {
    sendBtn.disabled = false
    showToast(error.message || 'Send failed')
  }
})

// ---------- Upload ----------

attachBtn.addEventListener('click', () => fileInput.click())

fileInput.addEventListener('change', () => {
  const files = Array.from(fileInput.files || [])
  fileInput.value = ''
  if (files.length) uploadFiles(files)
})

function setUploadState(files, percent) {
  if (files) {
    uploading = true
    attachBtn.disabled = true
    uploadChip.classList.remove('hidden')
    uploadChip.classList.add('flex')
    uploadLabel.textContent = `Uploading ${files.length} ${files.length > 1 ? 'files' : 'file'}…`
    uploadBar.style.width = '0%'
  } else {
    uploading = false
    attachBtn.disabled = false
    uploadChip.classList.add('hidden')
    uploadChip.classList.remove('flex')
    uploadBar.style.width = '0%'
  }
  if (typeof percent === 'number' && files) {
    uploadBar.style.width = `${percent}%`
    uploadLabel.textContent = `Uploading ${files.length} ${files.length > 1 ? 'files' : 'file'}… ${percent}%`
  }
}

function uploadFiles(files) {
  if (uploading) {
    showToast('Upload in progress, please wait')
    return
  }

  setUploadState(files)

  const body = new FormData()
  for (const file of files) body.append('files', file)

  const xhr = new XMLHttpRequest()
  xhr.open('POST', '/api/upload')

  xhr.upload.addEventListener('progress', (event) => {
    if (event.lengthComputable) {
      setUploadState(files, Math.round((event.loaded / event.total) * 100))
    }
  })

  xhr.addEventListener('load', () => {
    setUploadState(null)
    let data = {}
    try {
      data = JSON.parse(xhr.responseText)
    } catch {
      data = {}
    }
    if (xhr.status >= 200 && xhr.status < 300) {
      for (const message of data.messages || []) upsertMessage(message, true)
      scrollToBottom(true)
    } else {
      showToast(data.error || 'Upload failed')
    }
  })

  xhr.addEventListener('error', () => {
    setUploadState(null)
    showToast('Upload failed. Check your connection.')
  })

  xhr.addEventListener('abort', () => setUploadState(null))

  xhr.send(body)
}

// ---------- Startup ----------

connectEvents()
loadMessages()
autosize()
