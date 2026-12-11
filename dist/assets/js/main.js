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

// Platform schemes (the hero card and the about card): the Figma light piece on every wire. A piece is 52 long with the gradient
// linear-gradient(270deg, rgba(62,123,182,0) 0%, #4E9BE6 46.65%, #2CC3D3 77.25%, #19E8B7 100%)
// (tail to head). It is cut into thin slices, each one a dash of the wire path in its own colour,
// so the light bends with the wire; a blurred copy under it gives the glow. Moving the dash offset
// moves the piece: the head starts at the logo and the tail ends in the platform cap. Each wire
// runs on its own: at one speed, with a random pause between runs.
function initWireLights() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const SVG = 'http://www.w3.org/2000/svg'
    const PIECE = 52
    const SLICES = 26
    const SPEED = 70 // scheme units (svg viewBox units) a second; a scheme may set data-light-speed
    const PAUSE_MIN = 800
    const PAUSE_RANDOM = 2200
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

    document.querySelectorAll('.hero-scheme-wire-line, .about-scheme-wire-line').forEach(line => {
        // the light layers take the scheme's class (hero-scheme-wire-light…) and its blur filter;
        // the start is staggered by the wire's place in its own scheme
        const svg = line.ownerSVGElement
        const lightClass = line.getAttribute('class').replace(/-line$/, '-light')
        const blur = svg.querySelector('filter')
        const index = [...svg.querySelectorAll(`.${line.getAttribute('class')}`)].indexOf(line)
        // the light may run further than the drawn line, and may split: data-light-path holds one
        // or more paths ("|" between them) that all start with the wire itself. The hero: at the
        // bracket the light splits in two, one up each arm, and both go round the platform.
        const paths = (line.dataset.lightPath || line.getAttribute('d')).split('|').map(d => d.trim())
        const lengths = paths.map(d => {
            const probe = document.createElementNS(SVG, 'path')
            probe.setAttribute('d', d)
            line.after(probe)
            const length = probe.getTotalLength()
            probe.remove()
            return length
        })
        const step = PIECE / SLICES
        // the same speed on every wire, so a longer wire takes longer; the head goes all the way
        // to the end and the tail follows it into the end. The branches of one wire share one
        // duration, so they move as one light until they part.
        const speed = Number(svg.dataset.lightSpeed) || SPEED
        const duration = (Math.max(...lengths) + PIECE) / speed * 1000
        const firstDelay = index * 900 + Math.random() * 600
        const animations = []

        const layer = (d, length, glow) => {
            const g = document.createElementNS(SVG, 'g')
            g.setAttribute('class', `${lightClass}${glow ? ` ${lightClass}--glow` : ''}`)
            if (glow && blur) g.setAttribute('filter', `url(#${blur.id})`)

            for (let i = 0; i < SLICES; i++) {
                const slice = document.createElementNS(SVG, 'path')
                slice.setAttribute('d', d)
                slice.setAttribute('stroke', colorAt((i + .5) / SLICES))
                // nothing, then a gap up to this slice, the slice (a hair longer to hide seams), then nothing
                slice.setAttribute('stroke-dasharray', `0 ${i * step} ${step + .3} ${length + PIECE * 2}`)
                slice.style.strokeDashoffset = `${PIECE}px`
                animations.push(slice.animate([
                    { strokeDashoffset: `${PIECE}px` },
                    { strokeDashoffset: `${-length}px` },
                ], { duration, delay: firstDelay, easing: 'cubic-bezier(.3, 0, .7, 1)', fill: 'backwards' }))
                g.append(slice)
            }
            return g
        }

        line.after(...paths.flatMap((d, i) => [layer(d, lengths[i], true), layer(d, lengths[i], false)]))

        // every wire on its own clock: the first run after a staggered start, then again after a
        // random pause, so the lights never leave together
        animations[0].onfinish = () => {
            const delay = PAUSE_MIN + Math.random() * PAUSE_RANDOM
            animations.forEach(animation => {
                animation.effect.updateTiming({ delay })
                animation.currentTime = 0
                animation.play()
            })
        }
    })
}

// Partners: the Figma light piece (66 long, the same gradient as the scheme wires) runs round
// the border of the frosted card without end, clockwise from the top middle. The path follows
// the middle of the 2px border; it is drawn again when the card changes size. Slices as on the
// wires (each a dash in its own colour), but every dash pattern is exactly one lap long, so
// moving the offset by one lap loops without a seam.
function initPartnersLight() {
    const svg = document.querySelector('.partners-light')
    if (!svg) return

    const SVG = 'http://www.w3.org/2000/svg'
    const PIECE = 66
    const SLICES = 30
    const SPEED = 160 // px a second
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
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let size = ''
    let animations = []

    const draw = () => {
        const w = svg.clientWidth
        const h = svg.clientHeight
        if (!w || !h || size === `${w}x${h}`) return
        size = `${w}x${h}`

        // keep the place in the lap when the card is drawn again
        const progress = animations[0] ? (animations[0].currentTime % animations[0].effect.getTiming().duration) / animations[0].effect.getTiming().duration : 0
        animations.forEach(a => a.cancel())
        animations = []
        svg.querySelectorAll('g').forEach(g => g.remove())

        const r = 31
        const x0 = 1, y0 = 1, x1 = w - 1, y1 = h - 1
        const d = `M${w / 2} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}`
            + `H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`
        const probe = document.createElementNS(SVG, 'path')
        probe.setAttribute('d', d)
        svg.append(probe)
        const lap = probe.getTotalLength()
        probe.remove()

        const step = PIECE / SLICES
        const duration = lap / SPEED * 1000
        const layer = glow => {
            const g = document.createElementNS(SVG, 'g')
            if (glow) g.setAttribute('filter', 'url(#partnersLightBlur)')
            for (let i = 0; i < SLICES; i++) {
                const slice = document.createElementNS(SVG, 'path')
                slice.setAttribute('d', d)
                slice.setAttribute('stroke', colorAt((i + .5) / SLICES))
                // the gap up to this slice, the slice (a hair longer to hide seams), the rest of the lap
                const dash = step + .3
                slice.setAttribute('stroke-dasharray', `0 ${i * step} ${dash} ${lap - i * step - dash}`)
                if (!still) {
                    const animation = slice.animate([
                        { strokeDashoffset: '0px' },
                        { strokeDashoffset: `${-lap}px` },
                    ], { duration, iterations: Infinity })
                    animation.currentTime = progress * duration
                    animations.push(animation)
                }
                g.append(slice)
            }
            return g
        }
        svg.append(layer(true), layer(false))
    }

    draw()
    new ResizeObserver(draw).observe(svg)
}

// Quote flag: waves behind the portrait. The flag is cut into thin upright strips, each holding
// a copy of the picture placed exactly over the hidden original (so the Figma crop, and the
// cover-crop on tablets, stay as they are); CSS moves the strips up and down one after another.
function initFlagWave() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const flag = document.querySelector('.quote-flag')
    const source = flag?.querySelector('img')
    if (!source) return

    const STRIPS = 40
    const strips = []

    for (let i = 0; i < STRIPS; i++) {
        const strip = document.createElement('span')
        strip.className = 'quote-flag-strip'
        strip.setAttribute('aria-hidden', 'true')
        strip.style.setProperty('--i', i)
        // the pole side barely moves, the free end the most
        strip.style.setProperty('--a', `${(1.5 + 5 * i / (STRIPS - 1)).toFixed(2)}px`)
        const copy = document.createElement('img')
        copy.src = source.currentSrc || source.src
        copy.alt = ''
        strip.append(copy)
        strips.push(strip)
    }
    source.after(...strips)
    flag.classList.add('is-waving')

    const layout = () => {
        const box = flag.getBoundingClientRect()
        const pic = source.getBoundingClientRect()
        const { objectFit, objectPosition } = getComputedStyle(source)
        const width = box.width / STRIPS
        strips.forEach((strip, i) => {
            strip.style.left = `${i * width}px`
            strip.style.width = `${width + 1}px` // a hair wider: no seams between strips
            Object.assign(strip.firstChild.style, {
                left: `${pic.left - box.left - i * width}px`,
                top: `${pic.top - box.top + 12}px`, // the strip starts 12px above the flag
                width: `${pic.width}px`,
                height: `${pic.height}px`,
                objectFit,
                objectPosition,
            })
        })
    }

    layout()
    new ResizeObserver(layout).observe(flag)
}

function initAppOnContentLoaded() {
    initHeader()
    initWireLights()
    initPartnersLight()
    initFlagWave()
    initLang()
}

function initAppOnFullLoad() {
    initTooltips()
}

document.addEventListener('DOMContentLoaded', initAppOnContentLoaded)
window.addEventListener('load', initAppOnFullLoad)
