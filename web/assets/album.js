'use strict'

const $ = id => document.getElementById(id)

const slides = $('slides')
const items = [...slides.children]
const thumbs = [...$('strip').children]
const total = $('count').textContent
const still = matchMedia('(prefers-reduced-motion: reduce)')
let index = 0
let jumping = false // on the way to a slide, the ones in between don't count

const inGallery = () => $('album').classList.contains('gallery')

for (const item of items) {
	const media = item.querySelector('.stage img, video')
	if (!media) continue

	const show = () => {
		const width = media.naturalWidth || media.videoWidth
		// an SVG has no pixels of its own, and a HEIC preview is smaller than the photo
		if (!width || /\.svg$|^\/api\//.test(new URL(media.currentSrc).pathname)) return
		item.querySelector('.meta').append(` · ${width}x${media.naturalHeight || media.videoHeight}`)
	}

	if (media.complete || media.readyState) show()
	else media.addEventListener(media.tagName === 'IMG' ? 'load' : 'loadedmetadata', show, { once: true })
}

function select(next) {
	index = next
	$('count').textContent = inGallery() ? `${index + 1} / ${items.length}` : total
	$('prev').disabled = index === 0
	$('next').disabled = index === items.length - 1

	items.forEach((item, i) => {
		const near = Math.abs(i - index) <= 1
		const img = item.querySelector('img')
		if (img && near) img.loading = 'eager' // ready before it is needed
		if (inGallery() && i !== index) item.querySelector('video, audio')?.pause()

		if (i === index) thumbs[i].setAttribute('aria-current', 'true')
		else thumbs[i].removeAttribute('aria-current')
	})

	const { offsetLeft, offsetWidth } = thumbs[index]
	$('strip').scrollTo({ left: offsetLeft + offsetWidth / 2 - $('strip').clientWidth / 2, behavior: still.matches ? 'instant' : 'smooth' })
}

function go(next, behavior = still.matches ? 'instant' : 'smooth') {
	if (next < 0 || next >= items.length) return

	jumping = true
	select(next)
	slides.scrollTo({ left: next * slides.clientWidth, behavior })
}

slides.onscroll = () => {
	if (!inGallery()) return

	const place = slides.scrollLeft / slides.clientWidth
	if (jumping) {
		if (Math.abs(place - index) < 0.01) jumping = false
		return
	}

	const next = Math.min(Math.max(Math.round(place), 0), items.length - 1)
	if (next !== index) select(next)
}

// a hand on the slides takes over from a jump
for (const type of ['pointerdown', 'touchstart', 'wheel']) slides.addEventListener(type, () => (jumping = false), { passive: true })

// a finger on the video timeline seeks and doesn't turn the page
for (const video of slides.querySelectorAll('video')) {
	video.addEventListener('touchstart', e => {
		if (video.getBoundingClientRect().bottom - e.touches[0].clientY < 48) slides.style.overflowX = 'hidden'
	}, { passive: true })

	for (const type of ['touchend', 'touchcancel']) video.addEventListener(type, () => (slides.style.overflowX = ''))
}

$('prev').onclick = () => go(index - 1)
$('next').onclick = () => go(index + 1)
thumbs.forEach((thumb, i) => (thumb.onclick = () => go(i)))

addEventListener('keydown', e => {
	if (!inGallery() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
	if (e.target.matches?.('video, audio')) return // the arrows seek there
	if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return

	e.preventDefault()
	go(index + (e.key === 'ArrowLeft' ? -1 : 1))
})

$('toggle').onclick = () => {
	$('album').classList.toggle('gallery')
	$('toggle').textContent = inGallery() ? 'Show all' : 'One by one'

	if (inGallery()) {
		scrollTo(0, 0)
		go(index, 'instant')
	} else {
		select(index)
		items[index].scrollIntoView({ block: 'start', behavior: 'instant' })
	}
}

// a new width moves the slides, so the current one is put back
new ResizeObserver(() => inGallery() && go(index, 'instant')).observe(slides)

if (items.length > 1) {
	for (const id of ['prev', 'next', 'toggle']) $(id).hidden = false
	select(0)
}
