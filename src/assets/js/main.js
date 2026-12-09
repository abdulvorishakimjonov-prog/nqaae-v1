// Long titles cut with .line-clamp-* get a Bootstrap tooltip with the full text
function initTooltips() {
    if (typeof bootstrap === 'undefined' || !bootstrap.Tooltip) return

    document.querySelectorAll('.line-clamp-1, .line-clamp-2, .line-clamp-3').forEach(el => {
        if (el.classList.contains('no-tooltip')) return

        const isClamped = el.scrollHeight > el.offsetHeight

        if (isClamped && !el.hasAttribute('data-bs-toggle')) {
            el.setAttribute('data-bs-toggle', 'tooltip')
            el.setAttribute('data-bs-placement', 'bottom')
            el.setAttribute('title', el.innerText.trim())

            new bootstrap.Tooltip(el)
        }
    })
}

// Sticky header: a frosted background once the page is scrolled
function initHeader() {
    const header = document.querySelector('.header')
    if (!header) return

    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
}

// Language switch: mark the picked language (the links themselves lead to the other versions)
function initLang() {
    const items = document.querySelectorAll('.lang-item')
    const label = document.querySelector('.lang-text')
    items.forEach(item => item.addEventListener('click', () => {
        items.forEach(el => el.classList.toggle('is-active', el === item))
        if (label) label.textContent = item.textContent.trim()
    }))
}

// About scheme: the Figma light piece on every wire. A piece is 52 long with the gradient
// linear-gradient(270deg, rgba(62,123,182,0) 0%, #4E9BE6 46.65%, #2CC3D3 77.25%, #19E8B7 100%)
// (tail to head). It is cut into thin slices, each one a dash of the wire path in its own colour,
// so the light bends with the wire; a blurred copy under it gives the glow. Moving the dash offset
// moves the piece: the head starts at the logo and the tail ends in the platform cap.
function initWireLights() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const SVG = 'http://www.w3.org/2000/svg'
    const PIECE = 52
    const SLICES = 26
    const STOPS = [
        [0, [62, 123, 182, 0]],
        [.4665, [78, 155, 230, 1]],
        [.7725, [44, 195, 211, 1]],
        [1, [25, 232, 183, 1]],
    ]

    const colorAt = t => {
        let i = 1
        while (i < STOPS.length - 1 && t > STOPS[i][0]) i++
        const [p0, c0] = STOPS[i - 1]
        const [p1, c1] = STOPS[i]
        const k = (t - p0) / (p1 - p0)
        const c = c0.map((v, j) => v + (c1[j] - v) * k)
        return `rgba(${c.slice(0, 3).map(Math.round).join(',')},${c[3].toFixed(3)})`
    }

    document.querySelectorAll('.about-scheme-wire-line').forEach(line => {
        const length = line.getTotalLength()
        const d = line.getAttribute('d')
        const step = PIECE / SLICES

        const layer = glow => {
            const g = document.createElementNS(SVG, 'g')
            g.setAttribute('class', `about-scheme-wire-light${glow ? ' about-scheme-wire-light--glow' : ''}`)
            if (glow) g.setAttribute('filter', 'url(#aboutWireBlur)')

            for (let i = 0; i < SLICES; i++) {
                const slice = document.createElementNS(SVG, 'path')
                slice.setAttribute('d', d)
                slice.setAttribute('stroke', colorAt((i + .5) / SLICES))
                // nothing, then a gap up to this slice, the slice (a hair longer to hide seams), then nothing
                slice.setAttribute('stroke-dasharray', `0 ${i * step} ${step + .3} ${length + PIECE * 2}`)
                slice.style.strokeDashoffset = `${PIECE}px`
                slice.animate([
                    { strokeDashoffset: `${PIECE}px`, easing: 'cubic-bezier(.45, 0, .3, 1)' },
                    { strokeDashoffset: `${-length}px`, offset: .8 },
                    { strokeDashoffset: `${-length}px` },
                ], { duration: 3200, iterations: Infinity })
                g.append(slice)
            }
            return g
        }

        line.after(layer(true), layer(false))
    })
}

function initAppOnContentLoaded() {
    initHeader()
    initWireLights()
    initLang()
}

function initAppOnFullLoad() {
    initTooltips()
}

document.addEventListener('DOMContentLoaded', initAppOnContentLoaded)
window.addEventListener('load', initAppOnFullLoad)
