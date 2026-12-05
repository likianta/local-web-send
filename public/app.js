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

const pickPcButton = $('pick-pc-button')
const linkFolderButton = $('link-folder-button')
const sharesSection = $('shares-section')
const sharesList = $('shares-list')
const sharesCount = $('shares-count')

const pcBrowserEl = $('pc-browser')
const pcBrowserTitle = $('pc-browser-title')
const pcBrowserSubtitle = $('pc-browser-subtitle')
const pcBreadcrumbs = $('pc-breadcrumbs')
const pcList = $('pc-list')
const pcLinkCurrent = $('pc-link-current')
const pcHint = $('pc-hint')

const shareBrowserEl = $('share-browser')
const shareBrowserTitle = $('share-browser-title')
const shareBrowserSubtitle = $('share-browser-subtitle')
const shareBreadcrumbs = $('share-breadcrumbs')
const shareListEl = $('share-list')
const shareUploadButton = $('share-upload-button')
const shareUploadStatus = $('share-upload-status')
const shareUploadLabel = $('share-upload-label')
const shareUploadPercent = $('share-upload-percent')
const shareUploadBar = $('share-upload-bar')
const shareHint = $('share-hint')
const shareFileInput = $('share-file-input')
const shareInfoButton = $('share-info-button')

const detailsEl = $('details')
const detailsTitle = $('details-title')
const detailsSubtitle = $('details-subtitle')
const detailsList = $('details-list')
const detailsPrimary = $('details-primary')
const detailsRemove = $('details-remove')

const dialogEl = $('dialog')
const dialogTitle = $('dialog-title')
const dialogMessage = $('dialog-message')
const dialogInput = $('dialog-input')
const dialogCancel = $('dialog-cancel')
const dialogConfirm = $('dialog-confirm')

const ICONS = {
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><path d="M20 6 9 17l-5-5"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="m9 18 6-6-6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
}

const seen = new Set()
let deviceCount = 0
let uploading = false
let toastTimer = null
let stickToBottom = true

let config = { pickerHomeName: 'Home' }
let shares = []
let pcMode = 'file'
let pcPath = ''
let pcRequestId = 0
let pickingFile = false
let shareState = { share: null, path: '' }
let shareRequestId = 0
let shareUploading = false
let dialogResolve = null
let detailsState = null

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

window.addEventListener(
  'scroll',
  () => {
    stickToBottom = nearBottom()
  },
  { passive: true },
)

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

async function api(url, options) {
  const res = await fetch(url, options)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

function updateScrollLock() {
  const anyOpen = [lightbox, pcBrowserEl, shareBrowserEl, detailsEl, dialogEl].some(
    (element) => !element.classList.contains('hidden'),
  )
  document.body.style.overflow = anyOpen ? 'hidden' : ''
}

function showListLoading(container) {
  container.innerHTML =
    '<div class="flex items-center justify-center py-14"><span class="h-5 w-5 animate-spin rounded-full border-2 border-accent/25 border-t-accent"></span></div>'
}

function showListEmpty(container, text) {
  container.innerHTML = ''
  const message = document.createElement('p')
  message.className = 'py-14 text-center text-[13px] text-ink/35'
  message.textContent = text
  container.appendChild(message)
}

// ---------- Message rendering ----------

function makeTime(iso) {
  const time = document.createElement('span')
  time.className = 'text-[11px] text-ink/30'
  time.textContent = formatTime(iso)
  return time
}

function makeOriginTag() {
  const tag = document.createElement('span')
  tag.className = 'rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700'
  tag.textContent = 'From PC'
  return tag
}

function makeDetailsButton(message, iconOnly = false) {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', `Details for ${message.file.name}`)
  button.innerHTML = iconOnly ? ICONS.info : `${ICONS.info}<span>Details</span>`
  button.className = iconOnly
    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-ink/40 transition hover:bg-black/[0.07] hover:text-ink/60 active:scale-95'
    : 'inline-flex items-center gap-1 rounded-full text-[11px] font-medium text-ink/40 transition hover:text-ink/70 active:scale-95'
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    openPickDetails(message)
  })
  return button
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
  img.addEventListener('load', () => {
    // Lazy-loaded images grow the feed; keep the newest message in view
    if (stickToBottom) scrollToBottom(false)
  })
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

  footer.append(download)
  if (message.pickUid) footer.appendChild(makeDetailsButton(message))
  if (message.origin === 'pc') footer.appendChild(makeOriginTag())
  footer.appendChild(makeTime(message.createdAt))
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
  meta.textContent = `${message.origin === 'pc' ? 'From PC · ' : ''}${formatSize(message.file.size)} · ${formatTime(
    message.createdAt,
  )}`

  info.append(name, meta)

  const download = document.createElement('a')
  download.href = `/api/download/${message.id}`
  download.setAttribute('download', message.file.name)
  download.setAttribute('aria-label', `Download ${message.file.name}`)
  download.className =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/[0.08] text-accent transition hover:bg-accent/[0.15] active:scale-95'
  download.innerHTML = ICONS.download

  card.append(iconBox, info)
  if (message.pickUid) card.appendChild(makeDetailsButton(message, true))
  card.appendChild(download)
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
  updateScrollLock()
}

function closeLightbox() {
  lightbox.classList.add('hidden')
  lightbox.classList.remove('flex')
  lightboxImg.src = ''
  updateScrollLock()
}

lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox || event.target === lightboxStage) closeLightbox()
})
$('lightbox-close').addEventListener('click', closeLightbox)
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return
  if (!dialogEl.classList.contains('hidden')) closeDialog(null)
  else if (!detailsEl.classList.contains('hidden')) closeDetails()
  else if (!shareBrowserEl.classList.contains('hidden')) closeShareBrowser()
  else if (!pcBrowserEl.classList.contains('hidden')) closePcBrowser()
  else if (!lightbox.classList.contains('hidden')) closeLightbox()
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

  source.addEventListener('shares', (event) => {
    try {
      shares = JSON.parse(event.data) || []
    } catch {
      return
    }
    renderShares()

    const openUid = shareState.share?.uid
    if (openUid && !shares.some((share) => share.uid === openUid)) {
      closeShareBrowser()
      showToast('Shared folder removed')
    }
    if (detailsState?.kind === 'share' && !shares.some((share) => share.uid === detailsState.data.uid)) {
      closeDetails()
    }
  })

  source.addEventListener('message-removed', (event) => {
    let id
    try {
      id = JSON.parse(event.data).id
    } catch {
      return
    }
    if (!id) return
    removeMessageById(id)
    if (detailsState?.kind === 'pick' && detailsState.messageId === id) closeDetails()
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

// ---------- Dialog ----------

function openDialog({ title, message = '', defaultValue = null, confirmText = 'Confirm', danger = false }) {
  dialogTitle.textContent = title
  dialogMessage.textContent = message
  dialogMessage.classList.toggle('hidden', !message)
  dialogInput.classList.toggle('hidden', defaultValue === null)
  dialogInput.value = defaultValue ?? ''
  dialogConfirm.textContent = confirmText
  dialogConfirm.className = danger
    ? 'flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_-10px_rgba(239,68,68,0.8)] transition hover:bg-red-600 active:scale-[0.99]'
    : 'flex-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_-10px_rgba(15,122,101,0.8)] transition hover:bg-teal-800 active:scale-[0.99]'

  dialogEl.classList.remove('hidden')
  dialogEl.classList.add('flex')
  updateScrollLock()

  if (defaultValue !== null) {
    setTimeout(() => {
      dialogInput.focus()
      const dot = defaultValue.lastIndexOf('.')
      dialogInput.setSelectionRange(0, dot > 0 ? dot : defaultValue.length)
    }, 50)
  }

  return new Promise((resolve) => {
    dialogResolve = resolve
  })
}

function closeDialog(result) {
  if (!dialogResolve) return
  const resolve = dialogResolve
  dialogResolve = null
  dialogEl.classList.add('hidden')
  dialogEl.classList.remove('flex')
  updateScrollLock()
  resolve(result)
}

dialogCancel.addEventListener('click', () => closeDialog(null))
dialogConfirm.addEventListener('click', () => {
  if (dialogInput.classList.contains('hidden')) {
    closeDialog(true)
    return
  }
  const value = dialogInput.value.trim()
  if (!value) {
    dialogInput.focus()
    return
  }
  closeDialog(value)
})
dialogInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    dialogConfirm.click()
  }
})
dialogEl.addEventListener('click', (event) => {
  if (event.target === dialogEl) closeDialog(null)
})

// ---------- Breadcrumbs ----------

function renderBreadcrumbs(container, rootLabel, relPath, onNavigate) {
  container.innerHTML = ''

  const appendCrumb = (label, target, isCurrent) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.className = isCurrent
      ? 'max-w-[160px] shrink-0 truncate rounded-lg px-1.5 py-1 font-medium text-ink/70'
      : 'max-w-[140px] shrink-0 truncate rounded-lg px-1.5 py-1 text-ink/40 transition hover:bg-black/[0.04] hover:text-ink/60'
    if (!isCurrent) button.addEventListener('click', () => onNavigate(target))
    container.appendChild(button)
  }

  const segments = String(relPath || '')
    .split('/')
    .filter(Boolean)

  appendCrumb(rootLabel, '', segments.length === 0)

  let accumulated = ''
  segments.forEach((segment, index) => {
    accumulated = accumulated ? `${accumulated}/${segment}` : segment
    const separator = document.createElement('span')
    separator.className = 'shrink-0 text-ink/20'
    separator.textContent = '/'
    container.appendChild(separator)
    appendCrumb(segment, accumulated, index === segments.length - 1)
  })

  container.scrollLeft = container.scrollWidth
}

// ---------- Shared folders ----------

async function loadConfig() {
  try {
    const data = await api('/api/config')
    config = { pickerHomeName: data.pickerHomeName || 'Home' }
    pcBrowserSubtitle.textContent = `Root: ${config.pickerHomeName}`
  } catch {
    /* keep the default label */
  }
}

async function loadShares() {
  try {
    const data = await api('/api/shares')
    shares = data.shares || []
    renderShares()
  } catch (error) {
    showToast(error.message || 'Failed to load shared folders')
  }
}

function renderShares() {
  sharesList.innerHTML = ''
  sharesSection.classList.toggle('hidden', shares.length === 0)
  sharesCount.textContent = String(shares.length)

  for (const share of shares) {
    const row = document.createElement('div')
    row.className = `flex items-center gap-1 rounded-2xl border border-black/[0.06] bg-white/80 pr-2 shadow-[0_2px_10px_-6px_rgba(28,27,25,0.18)] backdrop-blur ${
      share.broken ? 'opacity-60' : ''
    }`

    const main = document.createElement('button')
    main.type = 'button'
    main.className =
      'flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-white/70 active:scale-[0.997]'

    const iconBox = document.createElement('span')
    iconBox.className = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-amber-500/10 text-amber-600'
    iconBox.innerHTML = ICONS.folder

    const info = document.createElement('span')
    info.className = 'min-w-0 flex-1'

    const name = document.createElement('span')
    name.className = 'block truncate text-[13px] font-semibold text-ink/80'
    name.textContent = share.name

    const pathLabel = document.createElement('span')
    pathLabel.className = 'mt-0.5 block truncate text-[11px] text-ink/40'
    const relPath = share.relPath || ''
    const parentPath = relPath.includes('/') ? relPath.slice(0, relPath.lastIndexOf('/')) : ''
    pathLabel.textContent = share.broken
      ? 'Folder unavailable'
      : `From ${config.pickerHomeName}${parentPath ? `/${parentPath}` : ''}`

    info.append(name, pathLabel)

    const chevron = document.createElement('span')
    chevron.className = 'shrink-0 text-ink/25'
    chevron.innerHTML = ICONS.chevron

    main.append(iconBox, info, chevron)
    main.addEventListener('click', () => openShare(share))

    const detailsButton = makeRowAction(ICONS.info, `Details for ${share.name}`, () => openShareDetails(share))
    row.append(main, detailsButton)
    sharesList.appendChild(row)
  }
}

function openShare(share) {
  if (share.broken) {
    showToast('This folder is no longer available')
    return
  }

  shareState = { share, path: '' }
  shareBrowserTitle.textContent = share.name
  shareBrowserSubtitle.textContent = 'Shared from PC'
  shareBrowserEl.classList.remove('hidden')
  shareBrowserEl.classList.add('flex')
  updateScrollLock()
  loadShareDirectory('')
}

function closeShareBrowser() {
  shareRequestId += 1
  shareBrowserEl.classList.add('hidden')
  shareBrowserEl.classList.remove('flex')
  shareListEl.innerHTML = ''
  shareState = { share: null, path: '' }
  hideShareUploadUi()
  updateScrollLock()
}

async function loadShareDirectory(relPath) {
  const share = shareState.share
  if (!share) return

  shareState.path = relPath
  renderBreadcrumbs(shareBreadcrumbs, share.name, relPath, loadShareDirectory)
  showListLoading(shareListEl)

  const request = ++shareRequestId
  try {
    const data = await api(`/api/shares/${share.uid}/browse?path=${encodeURIComponent(relPath)}`)
    if (request !== shareRequestId) return

    shareState.path = data.path
    renderBreadcrumbs(shareBreadcrumbs, share.name, data.path, loadShareDirectory)
    renderShareEntries(data.entries)
  } catch (error) {
    if (request !== shareRequestId) return
    showToast(error.message)
    showListEmpty(shareListEl, 'Could not open this folder')
  }
}

function renderShareEntries(entries) {
  shareListEl.innerHTML = ''
  if (!entries.length) {
    showListEmpty(shareListEl, 'This folder is empty')
    return
  }
  for (const entry of entries) shareListEl.appendChild(buildShareRow(entry))
}

function buildShareRow(entry) {
  const isDir = entry.type === 'dir'

  const row = document.createElement('div')
  row.className = 'flex items-center gap-0.5 rounded-xl pr-1 transition hover:bg-black/[0.035]'

  const main = document.createElement(isDir ? 'button' : 'a')
  main.className = 'flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2.5 py-2.5 text-left'

  if (isDir) {
    main.type = 'button'
    main.addEventListener('click', () => loadShareDirectory(entry.path))
  } else {
    main.href = `/api/shares/${shareState.share.uid}/download?path=${encodeURIComponent(entry.path)}`
    main.setAttribute('download', entry.name)
  }

  const iconBox = document.createElement('span')
  iconBox.className = isDir
    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-amber-500/10 text-amber-600'
    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-black/[0.04] text-ink/45'
  iconBox.innerHTML = isDir ? ICONS.folder : ICONS.file

  const info = document.createElement('span')
  info.className = 'min-w-0 flex-1'

  const name = document.createElement('span')
  name.className = 'block truncate text-[13.5px] font-medium text-ink/80'
  name.textContent = entry.name
  name.title = entry.name

  const meta = document.createElement('span')
  meta.className = 'mt-0.5 block text-[11px] text-ink/40'
  meta.textContent = isDir ? 'Folder' : formatSize(entry.size)

  info.append(name, meta)

  const trailing = document.createElement('span')
  trailing.className = isDir ? 'shrink-0 text-ink/25' : 'shrink-0 text-accent/60'
  trailing.innerHTML = isDir ? ICONS.chevron : ICONS.download

  main.append(iconBox, info, trailing)

  const renameButton = makeRowAction(ICONS.pencil, `Rename ${entry.name}`, () => renameShareEntry(entry))
  const deleteButton = makeRowAction(ICONS.trash, `Delete ${entry.name}`, () => deleteShareEntry(entry), true)

  row.append(main, renameButton, deleteButton)
  return row
}

function makeRowAction(icon, label, handler, danger = false) {
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label', label)
  button.className = danger
    ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink/30 transition hover:bg-red-500/10 hover:text-red-500 active:scale-90'
    : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink/30 transition hover:bg-black/[0.05] hover:text-ink/60 active:scale-90'
  button.innerHTML = icon
  button.addEventListener('click', handler)
  return button
}

async function renameShareEntry(entry) {
  const result = await openDialog({
    title: 'Rename',
    message: `Rename “${entry.name}”`,
    defaultValue: entry.name,
    confirmText: 'Rename',
  })
  if (!result) return

  const name = result.trim()
  if (!name || name === entry.name) return

  try {
    await api(`/api/shares/${shareState.share.uid}/entry`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: entry.path, name }),
    })
    await loadShareDirectory(shareState.path)
    showToast('Renamed')
  } catch (error) {
    showToast(error.message)
  }
}

async function deleteShareEntry(entry) {
  const confirmed = await openDialog({
    title: 'Move to Trash?',
    message: `“${entry.name}” will be moved to the system Trash.`,
    confirmText: 'Move to Trash',
    danger: true,
  })
  if (!confirmed) return

  try {
    await api(`/api/shares/${shareState.share.uid}/entry?path=${encodeURIComponent(entry.path)}`, {
      method: 'DELETE',
    })
    await loadShareDirectory(shareState.path)
    showToast('Moved to Trash')
  } catch (error) {
    showToast(error.message)
  }
}

function showShareUploadUi(files, percent) {
  shareUploadStatus.classList.remove('hidden')
  shareHint.classList.add('hidden')
  shareUploadLabel.textContent = `Uploading ${files.length} ${files.length > 1 ? 'files' : 'file'}…`
  shareUploadPercent.textContent = `${percent}%`
  shareUploadBar.style.width = `${percent}%`
}

function hideShareUploadUi() {
  shareUploadStatus.classList.add('hidden')
  shareHint.classList.remove('hidden')
  shareUploadBar.style.width = '0%'
}

shareUploadButton.addEventListener('click', () => {
  if (shareUploading) return
  shareFileInput.click()
})

$('share-browser-close').addEventListener('click', closeShareBrowser)

shareFileInput.addEventListener('change', () => {
  const files = Array.from(shareFileInput.files || [])
  shareFileInput.value = ''
  if (files.length) uploadToShare(files)
})

function uploadToShare(files) {
  const share = shareState.share
  if (!share || shareUploading) return

  shareUploading = true
  shareUploadButton.disabled = true
  showShareUploadUi(files, 0)

  const targetShareUid = share.uid
  const targetPath = shareState.path
  const body = new FormData()
  for (const file of files) body.append('files', file)

  const xhr = new XMLHttpRequest()
  xhr.open('POST', `/api/shares/${targetShareUid}/upload?path=${encodeURIComponent(targetPath)}`)

  xhr.upload.addEventListener('progress', (event) => {
    if (event.lengthComputable) {
      showShareUploadUi(files, Math.round((event.loaded / event.total) * 100))
    }
  })

  const finish = () => {
    shareUploading = false
    shareUploadButton.disabled = false
    hideShareUploadUi()
  }

  xhr.addEventListener('load', () => {
    finish()
    let data = {}
    try {
      data = JSON.parse(xhr.responseText)
    } catch {
      data = {}
    }
    if (xhr.status >= 200 && xhr.status < 300) {
      if (shareState.share?.uid === targetShareUid && shareState.path === targetPath) {
        loadShareDirectory(targetPath)
      }
      showToast('Uploaded to shared folder')
    } else {
      showToast(data.error || 'Upload failed')
    }
  })

  xhr.addEventListener('error', () => {
    finish()
    showToast('Upload failed. Check your connection.')
  })

  xhr.addEventListener('abort', finish)

  xhr.send(body)
}

// ---------- PC file browser ----------

pickPcButton.addEventListener('click', () => openPcBrowser('file'))
linkFolderButton.addEventListener('click', () => openPcBrowser('folder'))
$('pc-browser-close').addEventListener('click', closePcBrowser)
pcLinkCurrent.addEventListener('click', linkCurrentPcFolder)

function openPcBrowser(mode) {
  pcMode = mode
  pcPath = ''
  pcBrowserTitle.textContent = mode === 'file' ? 'Pick a file from PC' : 'Link a folder from PC'
  pcBrowserSubtitle.textContent = `Root: ${config.pickerHomeName}`
  pcLinkCurrent.classList.toggle('hidden', mode !== 'folder')
  pcHint.classList.toggle('hidden', mode === 'folder')
  pcBrowserEl.classList.remove('hidden')
  pcBrowserEl.classList.add('flex')
  updateScrollLock()
  loadPcDirectory('')
}

function closePcBrowser() {
  pcRequestId += 1
  pcBrowserEl.classList.add('hidden')
  pcBrowserEl.classList.remove('flex')
  pcList.innerHTML = ''
  updateScrollLock()
}

async function loadPcDirectory(relPath) {
  pcPath = relPath
  renderBreadcrumbs(pcBreadcrumbs, config.pickerHomeName, relPath, loadPcDirectory)
  showListLoading(pcList)

  const request = ++pcRequestId
  try {
    const data = await api(`/api/browse?path=${encodeURIComponent(relPath)}`)
    if (request !== pcRequestId) return

    pcPath = data.path
    renderBreadcrumbs(pcBreadcrumbs, config.pickerHomeName, data.path, loadPcDirectory)
    renderPcEntries(data.entries)
  } catch (error) {
    if (request !== pcRequestId) return
    showToast(error.message)
    showListEmpty(pcList, 'Could not open this folder')
  }
}

function renderPcEntries(entries) {
  pcList.innerHTML = ''
  const visible = pcMode === 'folder' ? entries.filter((entry) => entry.type === 'dir') : entries

  if (!visible.length) {
    showListEmpty(pcList, pcMode === 'folder' ? 'No subfolders here' : 'This folder is empty')
    return
  }

  for (const entry of visible) pcList.appendChild(buildPcRow(entry))
}

function buildPcRow(entry) {
  const isDir = entry.type === 'dir'

  const button = document.createElement('button')
  button.type = 'button'
  button.className =
    'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-black/[0.035] active:bg-black/[0.05]'

  const iconBox = document.createElement('span')
  iconBox.className = isDir
    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-amber-500/10 text-amber-600'
    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-black/[0.04] text-ink/45'
  iconBox.innerHTML = isDir ? ICONS.folder : ICONS.file

  const info = document.createElement('span')
  info.className = 'min-w-0 flex-1'

  const name = document.createElement('span')
  name.className = 'block truncate text-[13.5px] font-medium text-ink/80'
  name.textContent = entry.name
  name.title = entry.name

  const meta = document.createElement('span')
  meta.className = 'mt-0.5 block text-[11px] text-ink/40'
  meta.textContent = isDir ? 'Folder' : formatSize(entry.size)

  info.append(name, meta)

  const trailing = document.createElement('span')
  trailing.className = isDir ? 'shrink-0 text-ink/25' : 'shrink-0 text-accent/70'
  trailing.innerHTML = isDir ? ICONS.chevron : ICONS.plus

  button.append(iconBox, info, trailing)
  button.addEventListener('click', () => {
    if (isDir) loadPcDirectory(entry.path)
    else pickPcFile(entry)
  })

  return button
}

async function pickPcFile(entry) {
  if (pickingFile) return
  pickingFile = true

  try {
    const message = await api('/api/pick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: entry.path }),
    })
    upsertMessage(message, true)
    closePcBrowser()
    scrollToBottom(true)
    showToast('Sent from PC')
  } catch (error) {
    showToast(error.message)
  } finally {
    pickingFile = false
  }
}

async function linkCurrentPcFolder() {
  try {
    await api('/api/shares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: pcPath }),
    })
    await loadShares()
    closePcBrowser()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    showToast('Folder linked')
  } catch (error) {
    showToast(error.message)
  }
}

// ---------- Details ----------

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function addDetailsRow(label, value, mono = false) {
  const row = document.createElement('div')
  row.className = 'grid grid-cols-[88px_1fr] gap-3'

  const term = document.createElement('dt')
  term.className = 'text-[11px] font-medium text-ink/35'
  term.textContent = label

  const description = document.createElement('dd')
  description.className = mono
    ? 'min-w-0 break-all font-mono text-[11px] leading-relaxed text-ink/70'
    : 'min-w-0 break-words text-[12px] leading-relaxed text-ink/70'
  description.textContent = value ?? '—'

  row.append(term, description)
  detailsList.appendChild(row)
}

function showDetails({ kind, data, messageId }) {
  detailsState = { kind, data, messageId }
  detailsTitle.textContent = data.name
  detailsSubtitle.textContent = kind === 'share' ? 'Shared folder from PC' : 'Picked file from PC'
  detailsList.innerHTML = ''

  addDetailsRow('UID', data.uid, true)
  addDetailsRow('Symlinked at', formatDateTime(data.symlinkTime))
  addDetailsRow('Original path', data.abspath, true)
  if (kind === 'pick') {
    addDetailsRow('Size', formatSize(data.size))
    addDetailsRow('Type', data.mime || 'File')
  }

  detailsPrimary.textContent = kind === 'share' ? 'Open folder' : 'Download'
  detailsPrimary.onclick = () => {
    if (kind !== 'share') {
      triggerDownload(`/api/download/${messageId}`)
      return
    }

    const share = shares.find((item) => item.uid === data.uid)
    closeDetails()
    if (share) openShare(share)
    else showToast('This shared folder is no longer available')
  }

  detailsRemove.textContent = kind === 'share' ? 'Remove link' : 'Remove file'
  detailsRemove.onclick = () => {
    if (kind === 'share') removeShareLink(data)
    else removePick(data, messageId)
  }

  detailsEl.classList.remove('hidden')
  detailsEl.classList.add('flex')
  updateScrollLock()
}

function closeDetails() {
  detailsState = null
  detailsEl.classList.add('hidden')
  detailsEl.classList.remove('flex')
  updateScrollLock()
}

function triggerDownload(url) {
  const link = document.createElement('a')
  link.href = url
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

async function openShareDetails(share) {
  try {
    const data = await api(`/api/shares/${share.uid}`)
    showDetails({ kind: 'share', data })
  } catch (error) {
    showToast(error.message)
  }
}

async function openPickDetails(message) {
  if (!message.pickUid) return
  try {
    const data = await api(`/api/picks/${message.pickUid}`)
    showDetails({ kind: 'pick', data, messageId: message.id })
  } catch (error) {
    showToast(error.message)
  }
}

async function removeShareLink(share) {
  const confirmed = await openDialog({
    title: 'Remove shared folder?',
    message: `“${share.name}” will be unlinked from this space. The original folder on the PC is not affected.`,
    confirmText: 'Remove link',
    danger: true,
  })
  if (!confirmed) return

  try {
    await api(`/api/shares/${share.uid}`, { method: 'DELETE' })
    closeDetails()
    if (shareState.share?.uid === share.uid) closeShareBrowser()
    await loadShares()
    showToast('Shared folder removed')
  } catch (error) {
    showToast(error.message)
  }
}

async function removePick(pick, messageId) {
  const confirmed = await openDialog({
    title: 'Remove picked file?',
    message: `“${pick.name}” will be unlinked and its message removed. The original file on the PC is not affected.`,
    confirmText: 'Remove file',
    danger: true,
  })
  if (!confirmed) return

  try {
    const result = await api(`/api/picks/${pick.uid}`, { method: 'DELETE' })
    closeDetails()
    for (const id of result.removedMessageIds?.length ? result.removedMessageIds : [messageId]) {
      removeMessageById(id)
    }
    showToast('Picked file removed')
  } catch (error) {
    showToast(error.message)
  }
}

function removeMessageById(id) {
  if (!id) return
  for (const child of [...feed.children]) {
    if (child.dataset.id === id) child.remove()
  }
  seen.delete(id)
  if (feed.children.length === 0) emptyState.classList.remove('hidden')
}

detailsEl.addEventListener('click', (event) => {
  if (event.target === detailsEl) closeDetails()
})
$('details-close').addEventListener('click', closeDetails)
shareInfoButton.addEventListener('click', () => {
  if (shareState.share) openShareDetails(shareState.share)
})

// ---------- Startup ----------

connectEvents()
loadConfig()
loadShares()
loadMessages()
autosize()
