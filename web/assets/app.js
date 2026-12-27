'use strict'

const TOKEN_KEY = 'jiral_token'
const KEPT_KEY = 'jiral_kept'
const RECENT = 6

// Lucide, ISC license, https://lucide.dev
const ICONS = {
	cloud: '<path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/>',
	link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
	grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
	copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
	pencil:
		'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
	download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
	trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
	out: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
	check: '<path d="M20 6 9 17l-5-5"/>',
	undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
	x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
	eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
	audio: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
	file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
	image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
	video: '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'
}

const ERRORS = {
	unauthorized: 'Wrong token',
	'file too large': 'The file is too large',
	'unsupported url': 'This link is not supported',
	'download timed out': 'Took too long, gave up',
	'yt-dlp unavailable': 'yt-dlp is not installed on the server',
	'invalid name': 'Only A-Z, 0-9, - and _',
	'name taken': 'This name is taken',
	'not found': 'The file is gone'
}

const $ = id => document.getElementById(id)

let token = localStorage.getItem(TOKEN_KEY) || ''
let files = []
let loaded = false
let tab = 'upload'
let filter = 'All'
let sort = 'Newest'
let active = 0 // uploads and fetches in progress
let maxSize = Infinity

/* helpers */

function el(tag, props, ...children) {
	const node = Object.assign(document.createElement(tag), props)
	node.append(...children)
	return node
}

function icon(name) {
	const box = document.createElement('template')
	box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`
	return box.content.firstChild
}

function iconButton(name, label, onclick) {
	return el('button', { className: 'icon', title: label, ariaLabel: label, onclick }, icon(name))
}

function humanSize(bytes) {
	const units = ['B', 'KB', 'MB', 'GB', 'TB']
	let i = 0
	while (bytes >= 1024 && i < units.length - 1) {
		bytes /= 1024
		i++
	}

	return `${i < 2 ? Math.round(bytes) : Number(bytes.toFixed(1))} ${units[i]}`
}

function summary(list) {
	const total = list.reduce((sum, file) => sum + file.size, 0)
	return `${list.length} ${list.length === 1 ? 'file' : 'files'}, ${humanSize(total)}`
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function ago(time) {
	const minutes = Math.floor((Date.now() - time) / 60000)
	if (minutes < 1) return 'just now'
	if (minutes < 60) return relative.format(-minutes, 'minute')
	if (minutes < 60 * 24) return relative.format(-Math.floor(minutes / 60), 'hour')
	if (minutes < 60 * 24 * 30) return relative.format(-Math.floor(minutes / 60 / 24), 'day')
	if (minutes < 60 * 24 * 365) return relative.format(-Math.floor(minutes / 60 / 24 / 30), 'month')
	return relative.format(-Math.floor(minutes / 60 / 24 / 365), 'year')
}

function clock(seconds) {
	const s = Math.round(seconds)
	const parts = [Math.floor(s / 60) % 60, s % 60]
	if (s >= 3600) parts.unshift(Math.floor(s / 3600))

	return parts.map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':')
}

function kind(file) {
	if (file.mime.startsWith('image/') || /\.(heic|heif|avif)$/i.test(file.name)) return 'Images'
	if (file.mime.startsWith('video/')) return 'Videos'
	return 'Other'
}

const path = file => '/' + encodeURIComponent(file.name)
const shortURL = file => file.url.replace(/^https?:\/\//, '')

let toastTimer
function toast(text, name = 'check') {
	$('toast').replaceChildren(icon(name), text)
	$('toast').hidden = false
	clearTimeout(toastTimer)
	toastTimer = setTimeout(() => ($('toast').hidden = true), 2500)
}

async function copyLink(file) {
	try {
		await navigator.clipboard.writeText(file.url)
		toast('Copied ' + shortURL(file))
	} catch {
		// browsers refuse when the page lost focus during a long upload
		toast('Could not copy, press Copy link', 'x')
	}
}

/* api */

function errorText(status, body) {
	const message = body?.error
	if (message) return ERRORS[message] || message[0].toUpperCase() + message.slice(1)
	return status ? `Server error ${status}` : 'No connection to the server'
}

function apiError(status, body) {
	if (status === 401) showGate(ERRORS.unauthorized)
	return Object.assign(new Error(errorText(status, body)), { status })
}

async function api(method, url, body, signal) {
	let res
	try {
		res = await fetch(url, {
			method,
			signal,
			headers: { Authorization: 'Bearer ' + token },
			body: body && JSON.stringify(body)
		})
	} catch (err) {
		if (signal?.aborted) throw err
		throw apiError(0)
	}

	const data = await res.json().catch(() => null)
	if (!res.ok) throw apiError(res.status, data)
	if (res.headers.has('X-Max-File-Size')) maxSize = Number(res.headers.get('X-Max-File-Size'))

	return data
}

// XMLHttpRequest because fetch does not report upload progress
function send(file, onProgress, signal) {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest()
		const form = new FormData()
		form.append('file', file, file.name || 'file')

		xhr.open('POST', '/api/upload')
		xhr.setRequestHeader('Authorization', 'Bearer ' + token)
		xhr.responseType = 'json'
		xhr.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded / e.total)
		xhr.onload = () => (xhr.status === 201 && xhr.response ? resolve(xhr.response) : reject(apiError(xhr.status, xhr.response)))
		xhr.onerror = () => reject(apiError(0))
		xhr.onabort = () => reject(signal.reason)
		signal.addEventListener('abort', () => xhr.abort())
		xhr.send(form)
	})
}

/* gate */

function showGate(message = '') {
	token = ''
	localStorage.removeItem(TOKEN_KEY)
	$('app').hidden = true
	$('gate').hidden = false
	$('login-error').textContent = message
	$('token').value = ''
	$('token').focus()
}

function showApp() {
	$('gate').hidden = true
	$('app').hidden = false
	show('upload')
}

$('login').onsubmit = async e => {
	e.preventDefault()
	$('login-error').textContent = ''
	$('enter').disabled = true
	token = $('token').value.trim()

	try {
		// a header can't hold such a token, fetch would fail as if offline
		if (/[^\x00-\xff]/.test(token)) throw new Error(ERRORS.unauthorized)

		await load()
		localStorage.setItem(TOKEN_KEY, token)
		$('token').value = ''
		showApp()
	} catch (err) {
		$('login-error').textContent = err.message
	} finally {
		$('enter').disabled = false
	}
}

$('peek').onclick = () => {
	const visible = $('token').type === 'password'
	$('token').type = visible ? 'text' : 'password'
	$('peek').setAttribute('aria-pressed', visible)
}

$('sign-out').onclick = () => {
	localStorage.removeItem(TOKEN_KEY)
	location.reload()
}

/* files */

async function load() {
	const before = files
	const list = await api('GET', '/api/files')

	// an upload, rename or delete finished meanwhile, so the list may be stale
	if (files !== before) return load()

	const known = new Map(files.map(file => [file.name, file]))

	// keep known objects: their cards hold loaded previews and unsaved input
	files = list.map(file => {
		const old = known.get(file.name)
		return old?.modified === file.modified ? old : file
	})
	loaded = true
}

async function refresh() {
	try {
		await load()
		draw()
	} catch (err) {
		if (err.status !== 401) toast(err.message, 'x')
	}
}

// previews are the files themselves, so load them only when they get close to the screen
const lazy = new IntersectionObserver(
	entries => {
		for (const { target, isIntersecting } of entries) {
			if (!isIntersecting) continue
			target.src = target.dataset.src
			lazy.unobserve(target)
		}
	},
	{ rootMargin: '300px' }
)

function thumb(file, onSize = () => {}) {
	const box = el('a', { className: 'thumb', href: path(file), target: '_blank', rel: 'noopener', ariaLabel: 'Open ' + file.name })
	const type = kind(file)
	const fallback = { Images: 'image', Videos: 'video' }[type] || (file.mime.startsWith('audio/') ? 'audio' : 'file')
	const noPreview = () => box.replaceChildren(el('div', { className: 'none' }, icon(fallback)))

	if (type === 'Images') {
		// a dragged preview counts as a file, dropping it would upload a copy
		const img = el('img', { alt: '', draggable: false, onerror: noPreview })
		img.onload = () => {
			// an SVG has no pixels of its own
			if (!file.mime.startsWith('image/svg')) onSize(img.naturalWidth, img.naturalHeight)
		}

		// Safari shows HEIC itself, for other browsers the server converts it
		if (/\.hei[cf]$/i.test(file.name)) {
			img.onerror = () => {
				img.onerror = noPreview
				img.onload = null // the preview is smaller than the photo
				img.src = '/api/thumbnail' + path(file)
			}
		}

		img.dataset.src = path(file)
		lazy.observe(img)
		box.append(img)
	} else if (type === 'Videos') {
		// #t makes Safari draw a frame before playback
		const video = el('video', { muted: true, loop: true, playsInline: true, preload: 'metadata', onerror: noPreview })
		video.dataset.src = path(file) + '#t=0.1'
		lazy.observe(video)

		const length = el('span', { className: 'length' })
		const seek = el('div', { className: 'seek' })
		video.onloadedmetadata = () => {
			if (video.videoWidth) onSize(video.videoWidth, video.videoHeight)
			if (Number.isFinite(video.duration)) length.textContent = clock(video.duration)
		}

		const drawSeek = () => (seek.style.width = video.paused ? 0 : (video.currentTime / video.duration) * 100 + '%')
		video.ontimeupdate = drawSeek
		video.onpause = drawSeek
		box.onmouseenter = () => video.play().catch(() => {})
		box.onmouseleave = () => {
			video.pause()
			video.currentTime = 0.1
		}

		box.append(video, length, seek)
	} else {
		noPreview()
	}

	return box
}

async function deleteFile(file) {
	try {
		await api('DELETE', '/api/delete/' + encodeURIComponent(file.name))
	} catch (err) {
		if (err.status !== 404) throw err
	}

	files = files.filter(other => other.name !== file.name)
	rows.get(file.name)?.remove()
	rows.delete(file.name)
}

const cards = new WeakMap()
const rows = new Map() // file name -> its finished row on Upload or Fetch

function card(file) {
	if (!cards.has(file)) cards.set(file, createCard(file))

	const node = cards.get(file)
	node.updateMeta()

	return node
}

// the same block is a card in a grid and a row in a queue, CSS lays it out
function createCard(file, inQueue = false) {
	const resolution = el('span', { className: 'resolution' })
	const showSize = (width, height) => (resolution.textContent = `${width}x${height}`)
	const picture = el('div', { className: 'picture' }, thumb(file, showSize))
	const name = el('div', { className: 'name' })
	const meta = el('div', { className: 'meta', title: new Date(file.modified).toLocaleString() })
	const actions = el('div', { className: 'actions' })
	const node = el('li', { className: 'card' }, picture, el('div', { className: 'info' }, name, meta, actions))
	let renaming = false

	node.updateMeta = () => {
		if (!renaming) meta.textContent = `${humanSize(file.size)} · ${ago(file.modified)}`
	}

	function reset() {
		renaming = false
		node.updateMeta()
		name.replaceChildren(el('a', { href: path(file), target: '_blank', rel: 'noopener', textContent: inQueue ? shortURL(file) : file.name }), resolution)
		actions.replaceChildren(
			el('button', { className: 'main', ariaLabel: 'Copy link', onclick: () => copyLink(file) }, icon('copy'), el('span', { textContent: 'Copy link' })),
			iconButton('pencil', 'Rename', rename),
			el('a', { className: 'icon', title: 'Download', ariaLabel: 'Download', href: path(file), download: file.name }, icon('download')),
			iconButton('trash', 'Delete', confirmDelete)
		)
	}

	function confirmDelete() {
		const yes = el('button', { className: 'btn small', textContent: 'Delete' })
		const no = el('button', { className: 'btn gray small', textContent: 'Cancel' })
		const box = el('div', { className: 'confirm' }, el('span', { textContent: `Delete ${file.name}?` }), el('div', {}, yes, no))

		no.onclick = () => box.remove()
		box.onkeydown = e => e.key === 'Escape' && box.remove()
		yes.onclick = async () => {
			yes.disabled = true
			try {
				await deleteFile(file)
			} catch (err) {
				box.remove()
				toast(err.message, 'x')
				return
			}

			draw()
			toast('Deleted ' + file.name)
		}

		picture.querySelector('.confirm')?.remove()
		picture.append(box)
		yes.focus()
	}

	function rename() {
		const dot = file.name.lastIndexOf('.')
		const stem = dot > 0 ? file.name.slice(0, dot) : file.name
		const input = el('input', { value: stem, ariaLabel: 'New name', maxLength: 64, spellcheck: false, autocomplete: 'off' })
		const save = el('button', { className: 'main' }, icon('check'), 'Save')

		save.onclick = async () => {
			if (input.value === stem) return reset()

			save.disabled = true
			try {
				const renamed = await api('POST', '/api/rename/' + encodeURIComponent(file.name), { name: input.value })
				files = files.map(other => (other.name === file.name ? renamed : other))

				const row = rows.get(file.name)
				if (row) {
					rows.delete(file.name)
					row.replaceWith(createRowCard(renamed))
				}

				draw()
				toast('Renamed to ' + renamed.name)
			} catch (err) {
				save.disabled = false
				meta.textContent = err.message
				input.focus()
			}
		}

		input.onkeydown = e => {
			if (e.key === 'Enter') save.click()
			if (e.key === 'Escape') reset()
		}

		renaming = true
		meta.textContent = 'The old link will stop working'
		name.replaceChildren(input, el('span', { textContent: file.name.slice(stem.length) }))
		actions.replaceChildren(save, iconButton('x', 'Cancel', reset))
		input.select()
	}

	reset()

	return node
}

function createRowCard(file) {
	const node = createCard(file, true)
	rows.set(file.name, node)

	return node
}

const SORTS = {
	Newest: (a, b) => b.modified - a.modified,
	Oldest: (a, b) => a.modified - b.modified,
	Largest: (a, b) => b.size - a.size
}

// what Files shows and what Clean up goes through
const filtered = () => files.filter(file => filter === 'All' || kind(file) === filter).sort(SORTS[sort])

// leaves an unchanged list alone, so a refresh doesn't take focus away from a rename
function fill(list, nodes) {
	if (nodes.length !== list.children.length || nodes.some((node, i) => node !== list.children[i])) list.replaceChildren(...nodes)
}

// a card lives in one place, so only the visible grid is filled
function draw() {
	$('used').textContent = loaded ? summary(files) : ''
	$('limit').textContent = maxSize < Infinity ? `Up to ${humanSize(maxSize)} each` : ''
	$('recent').hidden = tab === 'files' || tab === 'clean' || !files.length
	$('clean-up').hidden = !loaded || !files.length
	for (const row of rows.values()) row.updateMeta()

	if (tab === 'clean') {
		drawClean()
		return
	}

	if (tab !== 'files') {
		fill($('recent-grid'), [...files].sort(SORTS.Newest).slice(0, RECENT).map(card))
		return
	}

	const groups = { All: files, Images: [], Videos: [], Other: [] }
	for (const file of files) groups[kind(file)].push(file)
	if (!groups[filter].length) filter = 'All'

	const chips = Object.entries(groups)
		.filter(([name, list]) => name === 'All' || list.length)
		.map(([name, list]) => {
			const chip = el('button', { className: 'chip' }, name, el('i', { textContent: list.length }))
			chip.setAttribute('aria-pressed', name === filter)
			chip.onclick = () => {
				filter = name
				draw()
			}

			return chip
		})

	const options = Object.keys(SORTS).map(name => {
		const option = el('button', { textContent: name })
		option.setAttribute('aria-pressed', name === sort)
		option.onclick = () => {
			sort = name
			draw()
			$('sort').querySelector('summary').focus()
		}

		return option
	})

	$('chips').replaceChildren(...chips)
	$('sort').replaceChildren(el('details', {}, el('summary', { textContent: sort, title: 'Sort' }), el('div', {}, ...options)))
	fill($('files-grid'), filtered().map(card))
	if (loaded && !files.length) $('files-grid').append(el('li', { className: 'empty', textContent: 'No files yet' }))
}

function show(next) {
	tab = next
	for (const id of ['upload', 'fetch', 'files', 'clean']) $(id).hidden = id !== tab
	if (tab !== 'clean') $('deck').replaceChildren() // stops the video

	for (const button of document.querySelectorAll('[data-tab]')) {
		if (button.dataset.tab === (tab === 'clean' ? 'files' : tab)) button.setAttribute('aria-current', 'page')
		else button.removeAttribute('aria-current')
	}

	draw()
	if (tab === 'fetch') $('link').focus({ preventScroll: true })
	scrollTo(0, 0)
}

for (const button of document.querySelectorAll('[data-tab]')) {
	button.onclick = () => {
		show(button.dataset.tab)
		refresh() // other clients upload too
	}
}

function closeSort() {
	const menu = $('sort').querySelector('details[open]')
	if (menu) menu.open = false
}

addEventListener('click', e => {
	if (!$('sort').contains(e.target)) closeSort()
})

addEventListener('keydown', e => {
	if (e.key === 'Escape') closeSort()
})

$('view-all').onclick = () => {
	show('files')
	refresh()
}

/* clean up */

let kept = new Set(JSON.parse(localStorage.getItem(KEPT_KEY) || '[]'))
const marked = new Set() // files to delete, nothing is deleted before the review
let swiped = [] // for undo
let reviewing = false
let deleting = false

// a rename changes neither, so a renamed file stays kept
const keptKey = file => `${file.modified}-${file.size}`
const isKept = file => kept.has(keptKey(file))

function setKept(file, value) {
	if (value) kept.add(keptKey(file))
	else kept.delete(keptKey(file))
	localStorage.setItem(KEPT_KEY, JSON.stringify([...kept]))
}

function drawClean() {
	const list = filtered()
	const queue = list.filter(file => !marked.has(file) && !isKept(file))
	const doomed = files.filter(file => marked.has(file))
	const again = list.filter(file => !marked.has(file) && isKept(file))
	const review = reviewing || !queue.length
	swiped = swiped.filter(file => files.includes(file))

	const left = queue.length ? `${queue.length} left` : 'Nothing left'
	$('clean-title').textContent = doomed.length ? `${left}, ${doomed.length} to delete` : left
	$('clean-toggle').textContent = review ? 'Keep going' : 'Done'
	$('clean-toggle').hidden = !queue.length

	$('review').hidden = !review
	$('delete-marked').hidden = !doomed.length
	$('delete-marked').disabled = deleting
	$('delete-marked').textContent = `Delete ${summary(doomed)}`
	$('forget-kept').hidden = !again.length
	$('forget-kept').textContent = `Go through ${again.length} kept again`

	$('deck').hidden = review
	$('swipe-buttons').hidden = review
	$('swipe-undo').disabled = !swiped.length
	$('review-undo').hidden = !swiped.length

	drawDeck(review ? [] : queue.slice(0, 2))

	const shown = new Map([...$('marked-grid').children].map(node => [node.file, node]))
	fill($('marked-grid'), review ? doomed.map(file => shown.get(file) || createMarkedCard(file)) : [])
}

// the next card waits under the top one, so its preview is loaded by the time it is needed
function drawDeck(next) {
	const nodes = [...$('deck').children]
	for (const node of nodes) if (node.file && !next.includes(node.file)) node.remove()

	next.forEach((file, i) => {
		let node = nodes.find(other => other.file === file)
		if (!node) {
			node = createSwipeCard(file)
			$('deck').append(node)
		}

		node.classList.toggle('current', i === 0)
		node.inert = i > 0

		const video = node.querySelector('video')
		if (video && i === 0) {
			video.autoplay = true // for a video that has no src yet
			if (video.src) video.play().catch(() => {})
		} else if (video) {
			video.autoplay = false
			video.pause()
		}
	})
}

function describeCard(file) {
	const resolution = el('span', { className: 'resolution' })
	const box = thumb(file, (width, height) => (resolution.textContent = `${width}x${height}`))
	const name = el('div', { className: 'name' }, el('span', { textContent: file.name }), resolution)
	const meta = el('div', { className: 'meta', textContent: `${humanSize(file.size)} · ${ago(file.modified)}` })

	return { picture: el('div', { className: 'picture' }, box), info: el('div', { className: 'info' }, name, meta) }
}

function createMarkedCard(file) {
	const { picture, info } = describeCard(file)
	const keep = el('button', { className: 'main', ariaLabel: 'Keep ' + file.name }, icon('undo'), 'Keep')
	keep.onclick = () => {
		marked.delete(file)
		setKept(file, true)
		draw()
	}

	info.append(el('div', { className: 'actions' }, keep))

	return el('li', { className: 'card', file }, picture, info)
}

function createSwipeCard(file) {
	const { picture, info } = describeCard(file)
	const stamps = [el('b', { className: 'stamp delete', textContent: 'Delete' }), el('b', { className: 'stamp keep', textContent: 'Keep' })]
	const node = el('div', { className: 'card swipe', file }, picture, info, ...stamps)
	let start = null
	let dragged = false
	let dx = 0

	const box = picture.firstChild
	box.onmouseenter = null
	box.onmouseleave = null
	node.ondragstart = e => e.preventDefault()

	node.onpointerdown = e => {
		if (e.button || !e.isPrimary) return
		start = { x: e.clientX, time: e.timeStamp }
		dragged = false
		dx = 0
	}

	node.onpointermove = e => {
		if (!e.buttons) start = null
		if (!start || !e.isPrimary) return

		dx = e.clientX - start.x
		if (!dragged && Math.abs(dx) < 8) return

		dragged = true
		node.setPointerCapture(e.pointerId)
		node.classList.add('dragging')
		node.style.setProperty('--x', dx)
	}

	function release(e, cancelled) {
		if (!start || !e.isPrimary) return

		const distance = Math.abs(dx)
		const flick = distance > 30 && distance / (e.timeStamp - start.time) > 0.5
		start = null
		node.classList.remove('dragging')

		if (dragged && !cancelled && (distance > 100 || flick)) swipe(dx > 0)
		else node.style.setProperty('--x', 0)
	}

	node.onpointerup = e => release(e, false)
	node.onpointercancel = e => release(e, true)

	// the end of a drag is not a click on the preview, a key press has no detail
	const ignoreDrag = e => dragged && e.detail && e.preventDefault()
	node.addEventListener('click', ignoreDrag, true)

	return node
}

function swipe(keep) {
	const node = $('deck').querySelector('.current')
	if (!node) return

	const { file } = node
	if (keep) setKept(file, true)
	else marked.add(file)
	swiped.push(file)

	const side = keep ? 1 : -1
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches
	node.file = null
	node.inert = true
	node.classList.replace('current', 'gone')
	node.style.setProperty('--x', side * 100)
	node.animate({ transform: `translateX(${side * 120}%) rotate(${side * 15}deg)`, opacity: 0 }, { duration: still ? 0 : 250, easing: 'ease-out' }).onfinish = () => node.remove()

	draw()
}

function undo() {
	const file = swiped.pop()
	if (!file) return

	marked.delete(file)
	setKept(file, false)
	reviewing = false
	draw()
}

$('clean-up').onclick = () => {
	// forget the files that are gone
	kept = new Set(files.map(keptKey).filter(key => kept.has(key)))
	swiped = []
	reviewing = false
	show('clean')
}

$('clean-toggle').onclick = () => {
	reviewing = !reviewing
	draw()
}

$('forget-kept').onclick = () => {
	for (const file of filtered()) if (!marked.has(file)) setKept(file, false)
	swiped = []
	reviewing = false
	draw()
}

$('delete-marked').onclick = async () => {
	const deleted = []
	deleting = true
	draw()

	try {
		await load() // a name may belong to another file by now

		for (const file of files.filter(file => marked.has(file))) {
			if (!marked.has(file)) continue // kept while the others were being deleted
			await deleteFile(file)
			marked.delete(file)
			deleted.push(file)
			draw()
		}

		toast('Deleted ' + summary(deleted))
		if (tab === 'clean') show('files')
	} catch (err) {
		toast(err.message, 'x')
	} finally {
		deleting = false
		draw()
	}
}

$('swipe-delete').onclick = () => swipe(false)
$('swipe-keep').onclick = () => swipe(true)
$('swipe-undo').onclick = undo
$('review-undo').onclick = undo

addEventListener('keydown', e => {
	if (tab !== 'clean' || !signedIn() || e.repeat || e.altKey || e.shiftKey) return

	if (e.ctrlKey || e.metaKey) {
		if (e.code !== 'KeyZ') return
		e.preventDefault()
		undo()
	} else if (e.key === 'ArrowLeft') {
		swipe(false)
	} else if (e.key === 'ArrowRight') {
		swipe(true)
	}
})

/* queue */

function createRow(list, title) {
	const controller = new AbortController()
	const preview = el('div', { className: 'thumb' }, el('div', { className: 'none' }, icon(list === 'fetch-queue' ? 'link' : 'file')))
	const status = el('div', { className: 'meta' })
	const body = el('div', { className: 'body' }, el('div', { className: 'title', textContent: title }), status)
	const cancel = iconButton('x', 'Cancel', () => {
		controller.abort()
		node.remove()
	})
	const node = el('li', {}, preview, body, cancel)
	$(list).prepend(node)
	active++

	return {
		signal: controller.signal,
		body,
		status,
		done(file, copy) {
			active--
			files = [file, ...files.filter(other => other.name !== file.name)]
			node.replaceWith(createRowCard(file))
			draw()
			if (copy) copyLink(file)
		},
		fail(err) {
			active--
			if (controller.signal.aborted) return

			status.textContent = err.message
			status.classList.add('failed')
			body.querySelector('progress')?.remove()
			cancel.replaceWith(iconButton('x', 'Remove', () => node.remove()))
		}
	}
}

let uploads = Promise.resolve()

// one at a time, so files don't compete for the connection
function upload(list) {
	const picked = [...list]
	if (!picked.length) return
	if (tab !== 'upload') show('upload')

	for (const file of picked) {
		const row = createRow('upload-queue', file.name || 'file')
		const bar = el('progress', { max: 1, value: 0 })
		if (file.size > maxSize) {
			row.fail(new Error(`${humanSize(file.size)} is over the ${humanSize(maxSize)} limit`))
			continue
		}

		row.body.append(bar)
		row.status.textContent = `Waiting, ${humanSize(file.size)}`

		uploads = uploads.then(async () => {
			try {
				row.signal.throwIfAborted()
				const onProgress = part => {
					bar.value = part
					row.status.textContent = part < 1 ? `${Math.floor(part * 100)}% of ${humanSize(file.size)}` : 'Saving'
				}

				row.done(await send(file, onProgress, row.signal), picked.length === 1)
			} catch (err) {
				row.fail(err)
			}
		})
	}
}

$('drop').onclick = () => $('picker').click()
$('picker').onchange = () => {
	upload($('picker').files)
	$('picker').value = ''
}

const signedIn = () => !$('app').hidden

addEventListener('paste', e => {
	if (!signedIn() || !e.clipboardData.files.length) return
	e.preventDefault()
	upload(e.clipboardData.files)
})

addEventListener('dragover', e => {
	e.preventDefault()
	$('over').hidden = !signedIn() || !e.dataTransfer.types.includes('Files')
})

addEventListener('dragleave', e => {
	if (!e.relatedTarget) $('over').hidden = true
})

addEventListener('drop', e => {
	e.preventDefault()
	$('over').hidden = true
	if (signedIn()) upload(e.dataTransfer.files)
})

$('fetch-form').onsubmit = async e => {
	e.preventDefault()
	const url = $('link').value.trim()
	$('link').value = ''

	const row = createRow('fetch-queue', url.replace(/^https?:\/\/(www\.)?/, ''))
	const started = Date.now()
	const tick = () => (row.status.textContent = `Downloading, ${Math.round((Date.now() - started) / 1000)} s`)
	const timer = setInterval(tick, 1000)
	tick()

	try {
		const file = await api('POST', '/api/fetch', { url }, row.signal)
		clearInterval(timer)
		row.done(file, true)
	} catch (err) {
		clearInterval(timer)
		row.fail(err)
	}
}

addEventListener('beforeunload', e => {
	if (active) e.preventDefault()
})

/* start */

for (const node of document.querySelectorAll('[data-icon]')) node.prepend(icon(node.dataset.icon))

if (token) {
	showApp()
	refresh()
} else {
	showGate()
}
