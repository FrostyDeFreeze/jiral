'use strict'

const TOKEN_KEY = 'jiral_token'
const KEPT_KEY = 'jiral_kept'
const MARKED_KEY = 'jiral_marked'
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
	up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
	sound: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>',
	muted: '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
	undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
	x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
	eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
	audio: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
	github:
		'<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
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

// several files behind one link, the server stores nothing for it
function album(list) {
	const names = list.map(file => encodeURIComponent(file.name)).join(',')
	return { url: list[0].url.slice(0, -list[0].name.length) + names, files: list }
}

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
		toast(file.files ? `Copied a link to ${summary(file.files)}` : 'Copied ' + shortURL(file))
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

		// the note stays when a song has no cover
		if (file.mime.startsWith('audio/')) {
			const cover = el('img', { alt: '', draggable: false, onerror: () => cover.remove() })
			cover.onload = () => box.replaceChildren(cover)
			cover.dataset.src = '/api/thumbnail' + path(file)
			lazy.observe(cover)
			box.append(cover)
		}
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
	const node = el('li', { className: 'card', file }, picture, el('div', { className: 'info' }, name, meta, actions))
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

const albumRows = new Set()

// the row follows renames and deletions, so its link always works
function createAlbumRow(list) {
	const keys = list.map(keptKey)
	const link = el('a', { target: '_blank', rel: 'noopener' })
	const meta = el('div', { className: 'meta' })
	const copy = el('button', { className: 'main', ariaLabel: 'Copy album link' }, icon('copy'), el('span', { textContent: 'Copy link' }))
	const preview = el('div', { className: 'picture' }, el('div', { className: 'thumb' }, el('div', { className: 'none' }, icon('grid'))))
	const node = el('li', { className: 'card' }, preview, el('div', { className: 'info' }, el('div', { className: 'name' }, link), meta, el('div', { className: 'actions' }, copy)))

	node.update = () => {
		const left = keys.map(key => files.find(file => keptKey(file) === key)).filter(Boolean)
		if (left.length < 2) {
			node.remove()
			albumRows.delete(node)
			return
		}

		const { url } = album(left)
		link.href = new URL(url).pathname
		link.textContent = 'Album'
		meta.textContent = summary(left)
		copy.onclick = () => copyLink(album(left))
	}

	albumRows.add(node)
	node.update()

	return node
}

// a file keeps its place until Random is picked again, even after a rename
const places = new Map()

function place(file) {
	const key = keptKey(file)
	if (!places.has(key)) places.set(key, Math.random())
	return places.get(key)
}

const SORTS = {
	Newest: (a, b) => b.modified - a.modified,
	Oldest: (a, b) => a.modified - b.modified,
	Largest: (a, b) => b.size - a.size,
	Random: (a, b) => place(a) - place(b)
}

const KINDS = ['All', 'Images', 'Videos', 'Other']
const ofKind = (list, name) => list.filter(file => name === 'All' || kind(file) === name)

// Files and Clean up share the filter, each has its own order
function drawFilters(chipBox, sortBox, list, order, setOrder) {
	const chips = KINDS.filter(name => name === 'All' || ofKind(files, name).length).map(name => {
		const chip = el('button', { className: 'chip' }, name, el('i', { textContent: ofKind(list, name).length }))
		chip.setAttribute('aria-pressed', name === filter)
		chip.onclick = () => {
			filter = name
			reviewing = false
			draw()
		}

		return chip
	})

	const options = Object.keys(SORTS).map(name => {
		const option = el('button', { textContent: name })
		option.setAttribute('aria-pressed', name === order)
		option.onclick = () => {
			if (name === 'Random') places.clear()
			setOrder(name)
			draw()
			sortBox.querySelector('summary').focus()
		}

		return option
	})

	chipBox.replaceChildren(...chips)
	sortBox.replaceChildren(el('details', {}, el('summary', { textContent: order, title: 'Sort' }), el('div', {}, ...options)))
}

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
	for (const row of albumRows) row.update()
	if (!ofKind(files, filter).length) filter = 'All'

	if (tab === 'clean') {
		drawClean()
		return
	}

	if (tab !== 'files') {
		fill($('recent-grid'), [...files].sort(SORTS.Newest).slice(0, RECENT).map(card))
		return
	}

	drawFilters($('chips'), $('sort'), files, sort, name => (sort = name))
	fill($('files-grid'), ofKind(files, filter).sort(SORTS[sort]).map(card))
	drawPicked()
	if (loaded && !files.length) $('files-grid').append(el('li', { className: 'empty', textContent: 'No files yet' }))
}

/* picking files for an album */

let picked = null // in the order of clicks, null when not picking
let asking = false // the bar asks whether to delete

function drawPicked() {
	picked = picked && picked.filter(file => files.includes(file))
	$('pick').hidden = !!picked || !files.length
	$('pick-bar').hidden = !picked
	$('files-grid').classList.toggle('picking', !!picked)

	for (const node of $('files-grid').children) {
		const place = picked ? picked.indexOf(node.file) + 1 : 0
		if (place) node.dataset.pick = place
		else delete node.dataset.pick
	}

	if (!picked?.length) asking = false
	$('pick-count').textContent = !picked?.length ? 'Pick files' : asking ? `Delete ${summary(picked)}?` : summary(picked)
	$('pick-copy').hidden = asking
	$('pick-copy').disabled = $('pick-delete').disabled = !picked?.length || deleting
	$('pick-cancel').disabled = deleting
	$('pick-delete').classList.toggle('gray', !asking)
}

function pick(next) {
	if (deleting) return
	picked = next
	asking = false
	drawPicked()
}

$('pick').onclick = () => pick([])
$('pick-cancel').onclick = () => pick(asking ? picked : null)

$('pick-copy').onclick = () => {
	copyLink(picked.length > 1 ? album(picked) : picked[0])
	pick(null)
}

$('pick-delete').onclick = async e => {
	if (!asking) {
		asking = true
		drawPicked()
		return
	}

	if (e.detail > 1) return // a double click must not confirm

	const chosen = picked
	const deleted = []
	deleting = true
	drawPicked()

	try {
		await load() // a name may belong to another file by now

		for (const file of chosen.filter(file => files.includes(file))) {
			await deleteFile(file)
			deleted.push(file)
			draw()
		}

		toast('Deleted ' + summary(deleted))
		picked = null
	} catch (err) {
		toast(err.message, 'x')
	} finally {
		deleting = false
		asking = false
		draw()
	}
}

// while picking, a click anywhere on a card picks it, its links and buttons do nothing
$('files-grid').addEventListener(
	'click',
	e => {
		const file = picked && e.target.closest('.card')?.file
		if (!file) return

		e.preventDefault()
		e.stopPropagation()
		pick(picked.includes(file) ? picked.filter(other => other !== file) : [...picked, file])
	},
	true
)

addEventListener('keydown', e => {
	if (e.key === 'Escape' && picked) pick(asking ? picked : null)
})

function show(next) {
	tab = next
	picked = null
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

function closeSort(except) {
	for (const menu of document.querySelectorAll('.sort details[open]')) if (!menu.contains(except)) menu.open = false
}

addEventListener('click', e => closeSort(e.target))

addEventListener('keydown', e => {
	if (e.key === 'Escape') closeSort(null)
})

$('view-all').onclick = () => {
	show('files')
	refresh()
}

/* clean up */

// every choice survives a reload, nothing is deleted before the review
let kept = new Set(JSON.parse(localStorage.getItem(KEPT_KEY) || '[]'))
let marked = new Set(JSON.parse(localStorage.getItem(MARKED_KEY) || '[]'))
const later = new Set() // files skipped until the next clean up
let swiped = [] // for undo
let first = null // the file undo brought back, it goes before the sorted ones
let cleanSort = 'Oldest'
let reviewing = false
let deleting = false
let sound = false

// a rename changes neither, so a renamed file stays kept
const keptKey = file => `${file.modified}-${file.size}`
// a new file under an old name must not be deleted
const markedKey = file => `${file.name}/${keptKey(file)}`
const isKept = file => kept.has(keptKey(file))
const isMarked = file => marked.has(markedKey(file))

function saveChoices() {
	localStorage.setItem(KEPT_KEY, JSON.stringify([...kept]))
	localStorage.setItem(MARKED_KEY, JSON.stringify([...marked]))
}

// without a choice the file goes back to the deck
function choose(file, choice) {
	kept.delete(keptKey(file))
	marked.delete(markedKey(file))
	later.delete(file)

	if (choice === 'keep') kept.add(keptKey(file))
	if (choice === 'delete') marked.add(markedKey(file))
	if (choice === 'later') later.add(file)
	saveChoices()
}

function drawClean() {
	const open = files.filter(file => !isMarked(file) && !isKept(file))
	const waiting = open.filter(file => !later.has(file))
	const queue = ofKind(waiting, filter).sort(SORTS[cleanSort])
	if (queue.includes(first)) queue.unshift(...queue.splice(queue.indexOf(first), 1))

	const skipped = ofKind(open, filter).length - queue.length
	const doomed = files.filter(isMarked)
	const again = ofKind(files, filter).filter(file => !isMarked(file) && isKept(file))
	const review = reviewing || !queue.length
	swiped = swiped.filter(file => files.includes(file))

	drawFilters($('clean-chips'), $('clean-sort'), waiting, cleanSort, name => (cleanSort = name))
	$('clean-title').textContent = queue.length ? `${queue.length} left` : 'Nothing left'
	$('clean-marked').textContent = doomed.length ? `${summary(doomed)} to delete` : 'Nothing to delete yet'

	$('clean-toggle').hidden = !queue.length && !skipped
	$('clean-toggle').textContent = !review ? 'Done' : queue.length ? 'Keep going' : `Show ${skipped} skipped`
	$('clean-toggle').onclick = () => {
		reviewing = !review
		if (!queue.length) for (const file of ofKind(open, filter)) later.delete(file)
		draw()
	}

	$('review').hidden = !review
	$('delete-marked').hidden = !doomed.length
	$('delete-marked').disabled = deleting
	$('delete-marked').textContent = `Delete ${summary(doomed)}`
	$('forget-kept').hidden = !again.length
	$('forget-kept').textContent = `Go through ${again.length} kept again`
	$('forget-kept').onclick = () => {
		for (const file of again) kept.delete(keptKey(file))
		saveChoices()
		reviewing = false
		draw()
	}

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

		if (i > 0) node.querySelector('video, audio')?.pause()
		else playCurrent(node)
	})
}

function playCurrent(node) {
	const video = node.querySelector('video')
	if (!video?.readyState || !video.paused || !node.classList.contains('current')) return

	video.muted = !sound
	video.play().catch(err => {
		if (err.name !== 'NotAllowedError' || video.muted) return

		// the browser wants a tap before it plays sound
		video.muted = true
		video.play().catch(() => {})
	})
}

function describeCard(file) {
	const resolution = el('span', { className: 'resolution' })
	const box = thumb(file, (width, height) => (resolution.textContent = `${width}x${height}`))
	const name = el('div', { className: 'name' }, el('span', { textContent: file.name }), resolution)
	const meta = el('div', { className: 'meta', textContent: `${humanSize(file.size)} · ${ago(file.modified)}` })

	return { box, picture: el('div', { className: 'picture' }, box), info: el('div', { className: 'info' }, name, meta) }
}

function createMarkedCard(file) {
	const { picture, info } = describeCard(file)
	const keep = el('button', { className: 'main', ariaLabel: 'Keep ' + file.name }, icon('undo'), 'Keep')
	keep.onclick = () => {
		choose(file, 'keep')
		draw()
	}

	info.append(el('div', { className: 'actions' }, keep))

	return el('li', { className: 'card', file }, picture, info)
}

const isText = file => /^text\/|[/+](json|xml|javascript|yaml|toml)\b/.test(file.mime)

async function showText(file, box) {
	try {
		const res = await fetch(path(file), { headers: { Range: 'bytes=0-8191' } })
		const text = res.ok ? await res.text() : ''
		if (text.trim()) box.replaceChildren(el('pre', { textContent: text }))
	} catch {
		// the icon stays
	}
}

function soundButton(video) {
	const button = iconButton('muted', 'Turn sound on', () => {
		sound = video.muted
		video.muted = !sound
	})

	button.classList.add('sound')
	video.onvolumechange = () => {
		button.title = button.ariaLabel = video.muted ? 'Turn sound on' : 'Turn sound off'
		button.replaceChildren(icon(video.muted ? 'muted' : 'sound'))
	}

	return button
}

function createSwipeCard(file) {
	const { box, picture, info } = describeCard(file)
	const stamps = ['Delete', 'Later', 'Keep'].map(name => el('b', { className: 'stamp ' + name.toLowerCase(), textContent: name }))
	const node = el('div', { className: 'card swipe', file }, picture, info, ...stamps)

	box.onmouseenter = null
	box.onmouseleave = null
	node.ondragstart = e => e.preventDefault()

	const video = box.querySelector('video')
	if (video) {
		video.addEventListener('loadedmetadata', () => playCurrent(node))
		picture.append(soundButton(video))
	} else if (file.mime.startsWith('audio/')) {
		const player = el('audio', { controls: true, preload: 'metadata', src: path(file) })
		player.onpointerdown = e => e.stopPropagation() // seeking is not a swipe
		picture.append(player)
	} else if (kind(file) === 'Other' && isText(file)) {
		showText(file, box)
	}

	followPointer(node)

	return node
}

function followPointer(node) {
	let start = null
	let dragged = false
	let x = 0
	let y = 0

	const distance = () => Math.max(Math.abs(x), -y)
	const direction = () => (-y > Math.abs(x) ? 'later' : x < 0 ? 'delete' : 'keep')

	function move(toX, toY) {
		x = toX
		y = Math.min(toY, 0)
		node.dataset.choice = direction()
		node.style.setProperty('--x', x)
		node.style.setProperty('--y', y)
		node.style.setProperty('--pull', distance() / 100)
	}

	function release(e, cancelled) {
		if (!start || !e.isPrimary) return

		const flick = distance() > 30 && distance() / (e.timeStamp - start.time) > 0.5
		start = null
		node.classList.remove('dragging')

		if (dragged && !cancelled && (distance() > 100 || flick)) swipe(direction())
		else move(0, 0)
	}

	node.onpointerdown = e => {
		if (e.button || !e.isPrimary) return
		start = { x: e.clientX, y: e.clientY, time: e.timeStamp }
		dragged = false
	}

	node.onpointermove = e => {
		if (!e.buttons) start = null
		if (!start || !e.isPrimary) return

		const dx = e.clientX - start.x
		const dy = e.clientY - start.y
		if (!dragged && Math.hypot(dx, dy) < 8) return

		dragged = true
		node.setPointerCapture(e.pointerId)
		node.classList.add('dragging')
		move(dx, dy)
	}

	node.onpointerup = e => release(e, false)
	node.onpointercancel = e => release(e, true)

	// the end of a drag is not a click on the preview, a key press has no detail
	const ignoreDrag = e => dragged && e.detail && e.preventDefault()
	node.addEventListener('click', ignoreDrag, true)
}

const EXITS = {
	delete: 'translateX(-120%) rotate(-15deg)',
	keep: 'translateX(120%) rotate(15deg)',
	later: 'translateY(-120%)'
}

function swipe(choice) {
	const node = $('deck').querySelector('.current')
	if (!node) return

	choose(node.file, choice)
	swiped.push(node.file)

	const still = matchMedia('(prefers-reduced-motion: reduce)').matches
	node.file = null
	node.inert = true
	node.classList.replace('current', 'gone')
	node.dataset.choice = choice
	node.style.setProperty('--pull', 1)
	node.querySelector('video, audio')?.pause()
	node.animate({ transform: EXITS[choice], opacity: 0 }, { duration: still ? 0 : 250, easing: 'ease-out' }).onfinish = () => node.remove()

	draw()
}

function undo() {
	const file = swiped.pop()
	if (!file) return

	choose(file)
	first = file
	if (filter !== 'All' && kind(file) !== filter) filter = 'All'
	reviewing = false
	draw()
}

$('clean-up').onclick = () => {
	// forget the files that are gone
	kept = new Set(files.map(keptKey).filter(key => kept.has(key)))
	marked = new Set(files.map(markedKey).filter(key => marked.has(key)))
	saveChoices()

	later.clear()
	swiped = []
	first = null
	reviewing = false
	show('clean')
}

$('delete-marked').onclick = async () => {
	const deleted = []
	deleting = true
	draw()

	try {
		await load() // a name may belong to another file by now

		for (const file of files.filter(isMarked)) {
			if (!isMarked(file)) continue // kept while the others were being deleted
			await deleteFile(file)
			choose(file)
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

$('swipe-delete').onclick = () => swipe('delete')
$('swipe-later').onclick = () => swipe('later')
$('swipe-keep').onclick = () => swipe('keep')
$('swipe-undo').onclick = undo
$('review-undo').onclick = undo

const SWIPE_KEYS = { ArrowLeft: 'delete', ArrowUp: 'later', ArrowRight: 'keep' }

addEventListener('keydown', e => {
	if (tab !== 'clean' || !signedIn() || e.repeat || e.altKey || e.shiftKey) return
	if (e.target.matches?.('audio')) return // the arrows seek there

	if (e.ctrlKey || e.metaKey) {
		if (e.code !== 'KeyZ') return
		e.preventDefault()
		undo()
	} else if (SWIPE_KEYS[e.key] && !$('deck').hidden) {
		e.preventDefault()
		swipe(SWIPE_KEYS[e.key])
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
		done(added, copy) {
			active--
			files = [...added, ...files.filter(file => !added.some(other => other.name === file.name))]
			node.replaceWith(...added.map(createRowCard))
			draw()
			if (added.length > 1) finishAlbum(list, added)
			else if (copy) copyLink(added[0])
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

function finishAlbum(list, added) {
	$(list).prepend(createAlbumRow(added))
	copyLink(album(added))
}

let uploads = Promise.resolve()

// one at a time, so files don't compete for the connection
function upload(list) {
	const chosen = [...list]
	if (!chosen.length) return
	if (tab !== 'upload') show('upload')
	const added = []

	for (const file of chosen) {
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

				const uploaded = await send(file, onProgress, row.signal)
				row.done([uploaded], chosen.length === 1)
				added.push(uploaded)
			} catch (err) {
				row.fail(err)
			}
		})
	}

	uploads = uploads.then(() => {
		if (added.length > 1) finishAlbum('upload-queue', added)
	})
}

$('drop').onclick = () => $('picker').click()
$('picker').onchange = () => {
	upload($('picker').files)
	$('picker').value = ''
}

const signedIn = () => !$('app').hidden

addEventListener('paste', e => {
	if (!signedIn()) return

	if (e.clipboardData.files.length) {
		e.preventDefault()
		upload(e.clipboardData.files)
		return
	}

	const text = e.clipboardData.getData('text/plain')
	if (!text.trim() || e.target.matches?.('input')) return

	e.preventDefault()
	if (/^https?:\/\/\S+$/i.test(text.trim())) {
		show('fetch')
		fetchLink(text.trim())
	} else {
		upload([new File([text], 'paste.txt', { type: 'text/plain' })])
	}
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

$('fetch-form').onsubmit = e => {
	e.preventDefault()
	fetchLink($('link').value.trim())
	$('link').value = ''
}

async function fetchLink(url) {
	const row = createRow('fetch-queue', url.replace(/^https?:\/\/(www\.)?/, ''))
	const started = Date.now()
	const tick = () => (row.status.textContent = `Downloading, ${Math.round((Date.now() - started) / 1000)} s`)
	const timer = setInterval(tick, 1000)
	tick()

	try {
		const file = await api('POST', '/api/fetch', { url }, row.signal)
		clearInterval(timer)
		row.done(file.files || [file], true)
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
