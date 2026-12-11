/* Site animations (GSAP + ScrollTrigger + Lenis).
   1. Smooth scroll (Lenis)
   2. Hero: the badge, the title, the platforms, the text and the memberships come in one after another
   3. Headings: words rise out of a mask, line by line
   4. Numbers count up when they come into view
   5. Images open from a clipped inset while the photo scales down
   6. Cards fade up in a stagger
   7. Header links: the text rolls up on hover and a copy rolls in from below
   Everything is skipped for prefers-reduced-motion. */
document.addEventListener('DOMContentLoaded', () => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !window.gsap || !window.ScrollTrigger) return;

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

    // ---- 1. smooth scroll ----
    if (window.Lenis) {
        const lenis = new Lenis({ lerp: .1, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(time => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
        window.lenis = lenis;

        // the off-canvas menu scrolls on its own; freeze the page while it is open.
        // Lenis does the freezing, so Bootstrap is told not to lock the body as well.
        const menu = document.getElementById('offcanvasMenu');
        if (menu) {
            if (window.bootstrap) bootstrap.Offcanvas.getOrCreateInstance(menu, { scroll: true });
            menu.addEventListener('show.bs.offcanvas', () => lenis.stop());
            menu.addEventListener('hidden.bs.offcanvas', () => lenis.start());
        }
    }

    // Wraps every word of el (keeping inner tags) as <x-word><x-word-in>word</x-word-in></x-word>.
    // Custom tags, not <span>, so rules like `.title span { ... }` don't hit every word.
    function splitWords(el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(node => {
            const parts = node.textContent.split(/(\s+)/);
            if (!parts.some(p => p.trim())) return;
            const frag = document.createDocumentFragment();
            parts.forEach(part => {
                if (!part) return;
                if (!part.trim()) { frag.append(' '); return; }
                const outer = document.createElement('x-word');
                const inner = document.createElement('x-word-in');
                inner.textContent = part;
                outer.append(inner);
                frag.append(outer);
            });
            node.replaceWith(frag);
        });
        return $$('x-word-in', el);
    }

    // words on the same line rise together; each next line a little later
    function riseWords(el, vars = {}) {
        const words = splitWords(el);
        if (!words.length) return;
        el.classList.add('anim-split');
        const tops = words.map(w => Math.round(w.parentElement.offsetTop));
        const lineTops = [...new Set(tops)];
        gsap.from(words, {
            yPercent: 110,
            duration: 1.1,
            ease: 'expo.out',
            delay: i => (vars.delay || 0) + lineTops.indexOf(tops[i]) * .12,
            scrollTrigger: vars.scrollTrigger,
        });
    }

    // ---- 2. hero intro ----
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) riseWords(heroTitle, { delay: .15 });
    gsap.from('.hero-badge, .hero-text, .hero-btn, .hero-scheme, .hero-members', {
        autoAlpha: 0, y: 24, duration: 1, ease: 'expo.out', stagger: .12, delay: .3,
    });

    // ---- 3. headings ----
    // the gradient second line of .section-title is painted with background-clip: text,
    // which the per-word masks would break, so section heads fade up as a whole (#6)
    $$('.quote-text').forEach(el => riseWords(el, { scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));

    // ---- 4. counters: "1 323", "115" ----
    $$('.regions-card-value, .regions-type-text strong, .regions-accr-total-value, .regions-accr-item-value').forEach(el => {
        const m = el.textContent.trim().match(/^(\D*)([\d\s.,]*\d)(\D*)$/);
        if (!m) return;
        const [, prefix, raw, suffix] = m;
        const target = parseFloat(raw.replace(/[\s,]/g, ''));
        const spaced = /\s/.test(raw);
        const state = { v: 0 };
        const write = () => {
            const v = Math.round(state.v);
            el.textContent = prefix + (spaced ? v.toLocaleString('ru-RU') : v) + suffix;
        };
        gsap.to(state, {
            v: target,
            duration: 1.8,
            ease: 'power2.out',
            onUpdate: write,
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        });
    });

    // ---- 5. image reveal ----
    $$('.about-scheme-photo, .news-card--main .news-card-image').forEach(el => {
        const img = el.querySelector('img');
        const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        tl.fromTo(el, { clipPath: `inset(12% round ${radius}px)` },
            { clipPath: `inset(0% round ${radius}px)`, duration: 1.6, ease: 'expo.out', clearProps: 'clipPath' });
        if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform' }, 0);
    });

    // ---- 6. section heads and cards fade up in a stagger ----
    const cards = $$([
        // the top 20 asides switch with the view in CSS: their shared box fades in instead
        '.section-head', '.section-aside:not(.unis-aside > *)', '.unis-aside', '.quote-card', '.about-card', '.regions-card',
        '.regions-table', '.regions-accr', '.unis-card', '.news-card', '.video-card', '.link-card',
    ].join(','));
    if (cards.length) {
        gsap.set(cards, { autoAlpha: 0, y: 48 });
        ScrollTrigger.batch(cards, {
            start: 'top 92%',
            once: true,
            onEnter: batch => gsap.to(batch, {
                autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: .1, clearProps: 'transform',
            }),
        });
    }

    // the bars grow from zero when the chart comes into view
    const bars = $$('.regions-row-bar span');
    if (bars.length) gsap.from(bars, {
        width: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: .04,
        clearProps: 'width',
        scrollTrigger: { trigger: '.regions-table', start: 'top 85%', once: true },
    });

    // the top 20 rating bars too (the first tab; the others grow when picked, see regions.js)
    const uniBars = $$('.unis-list:not([hidden]) .unis-item-bar span');
    if (uniBars.length) gsap.from(uniBars, {
        scaleX: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: .04,
        clearProps: 'transform',
        scrollTrigger: { trigger: '.unis-card', start: 'top 80%', once: true },
    });

    // ---- 7. header links: text rolls up on hover, a copy comes in from below ----
    $$('.header-menu-link').forEach(link => {
        const node = [...link.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
        if (!node) return;
        const text = node.textContent.trim();
        const roll = document.createElement('span');
        roll.className = 'anim-roll';
        const inner = document.createElement('span');
        inner.className = 'anim-roll-in';
        inner.dataset.text = text; // the copy is drawn by ::after
        inner.textContent = text;
        roll.append(inner);
        node.replaceWith(roll);
    });

    // fonts and late images change heights; recalc trigger positions once loaded
    window.addEventListener('load', () => ScrollTrigger.refresh());
});
