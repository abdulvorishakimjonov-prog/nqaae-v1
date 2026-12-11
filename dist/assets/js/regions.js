/* Home: regional statistics.
   A region can be picked on the map or in the bar chart; "Barcha hududlar" goes back to the
   whole country. The picked region is painted with the brand gradient, its name moves
   from the map into the tip over the marker, a dashed line runs from the marker to the card
   and the card shows its name and total ("O'zbekiston Respublikasi" = the whole country:
   nothing painted, the marker and the line hidden, the republic total back in the card).
   "Xarita" / "Diagramma" swap the map and the card for the bar chart.
   The filter only marks the picked type for now: the numbers come from the backend later. */
(() => {
    const root = document.querySelector('[data-regions]');
    if (!root) return;

    const NAMES = {
        'uz-tk': 'Toshkent shahri', 'uz-to': 'Toshkent viloyati', 'uz-qr': 'Qoraqalpog’iston Respublikasi',
    };

    const areas = [...root.querySelectorAll('.regions-map-area')];
    const labels = [...root.querySelectorAll('.regions-map-labels [data-region]')];
    const picks = [...root.querySelectorAll('.regions-pick')];
    const rows = [...root.querySelectorAll('.regions-row')];
    const marker = root.querySelector('.regions-map-marker');
    const label = root.querySelector('[data-regions-label]');
    const total = root.querySelector('[data-regions-total]');
    const tip = root.querySelector('[data-regions-tip]');
    const card = root.querySelector('.regions-card-total');
    const link = root.querySelector('.regions-link');
    const linkLine = root.querySelector('[data-regions-link-line]');
    const linkDot = root.querySelector('[data-regions-link-dot]');

    const republic = { label: label.textContent, total: total.textContent };
    let current = 'all';

    // the tip sits over the marker's dot (the dot's centre, in the map box)
    const placeTip = () => {
        const box = tip.parentElement.getBoundingClientRect();
        const dot = marker.querySelector('circle').getBoundingClientRect();
        tip.style.setProperty('--x', `${dot.left + dot.width / 2 - box.left}px`);
        tip.style.setProperty('--y', `${dot.top + dot.height / 2 - box.top}px`);
    };

    // the line: from the marker's dot to the card's left edge, 30px below its top (Figma)
    const drawLink = () => {
        placeTip();
        const show = current !== 'all' && root.dataset.view !== 'chart' && getComputedStyle(link).display !== 'none';
        link.classList.toggle('is-visible', show);
        if (!show) return;
        const base = link.getBoundingClientRect();
        const dot = marker.querySelector('circle').getBoundingClientRect();
        const end = card.getBoundingClientRect();
        const x1 = dot.left + dot.width / 2 - base.left;
        const y1 = dot.top + dot.height / 2 - base.top;
        const x2 = end.left - base.left;
        const y2 = end.top + 30 - base.top;
        linkLine.setAttribute('x1', x1);
        linkLine.setAttribute('y1', y1);
        linkLine.setAttribute('x2', x2);
        linkLine.setAttribute('y2', y2);
        linkDot.setAttribute('cx', x2);
        linkDot.setAttribute('cy', y2);
    };

    // follow the marker while it glides to the new region (.6s in the CSS)
    let raf = 0;
    const followLink = () => {
        cancelAnimationFrame(raf);
        const until = performance.now() + 700;
        const step = () => {
            drawLink();
            if (performance.now() < until) raf = requestAnimationFrame(step);
        };
        step();
    };

    // the marker to the middle of the picked region. While the chart shows, the map is not drawn
    // and has no boxes: the marker waits and is put there (without the glide) when it comes back.
    const placeMarker = (instant = false) => {
        const area = areas.find(el => el.dataset.region === current);
        if (!area) return;
        const box = area.getBBox();
        if (!box.width) return;
        if (instant) marker.style.transition = 'none';
        marker.style.transform = `translate(${box.x + box.width / 2}px, ${box.y + box.height / 2}px)`;
        if (instant) {
            marker.getBoundingClientRect();
            marker.style.transition = '';
        }
    };

    const select = region => {
        current = region;
        const area = areas.find(el => el.dataset.region === region);
        const row = rows.find(el => el.dataset.region === region);

        areas.forEach(el => el.classList.toggle('is-active', el === area));
        rows.forEach(el => el.classList.toggle('is-active', el === row));
        labels.forEach(el => el.classList.toggle('is-hidden', el.dataset.region === region));
        picks.forEach(el => el.classList.toggle('is-active', el.dataset.region === region));

        if (area) {
            // keep the painted region above its neighbours so its border is not cut
            area.parentNode.append(area);
            placeMarker();
            marker.classList.remove('is-hidden');
            const short = area.querySelector('title').textContent;
            const name = NAMES[region] || `${short} viloyati`;
            label.textContent = `${name} bo‘yicha`;
            tip.textContent = name;
            tip.classList.remove('is-hidden');
            total.textContent = row ? row.dataset.value : '';
        } else {
            marker.classList.add('is-hidden');
            tip.classList.add('is-hidden');
            label.textContent = republic.label;
            total.textContent = republic.total;
        }
        followLink();
    };

    areas.forEach(el => el.addEventListener('click', () => select(el.dataset.region)));
    [...picks, ...rows].forEach(el => el.addEventListener('click', () => select(el.dataset.region)));

    // ---- Xarita / Diagramma
    // The gradient glider slides under the picked button. The old view fades out and lifts a
    // little, the box eases to the new view's height (the toolbar to its new width), then the
    // new view comes up and fades in piece by piece; the chart's bars grow from nothing.
    const views = [...root.querySelectorAll('.regions-view-btn')];
    const viewTrack = root.querySelector('.regions-view');
    const glider = root.querySelector('.regions-view-glider');
    const stage = root.querySelector('.regions-stage');
    const bar = root.querySelector('.regions-bar');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const EASE = 'cubic-bezier(.22, 1, .36, 1)';
    let swapping = false;

    const moveGlider = () => {
        const btn = views.find(el => el.classList.contains('is-active'));
        if (!btn || !glider) return;
        glider.style.width = `${btn.offsetWidth}px`;
        glider.style.transform = `translateX(${btn.offsetLeft}px)`;
    };
    if (glider) {
        // place it before the transitions are on, then show it
        glider.style.transition = 'none';
        moveGlider();
        glider.getBoundingClientRect();
        glider.style.transition = '';
        viewTrack.classList.add('has-glider');
    }

    const parts = view => view === 'chart'
        ? [...root.querySelectorAll('.regions-table, .regions-accr')]
        : [...root.querySelectorAll('.regions-map, .regions-card, .regions-pick')];

    const growBars = () => {
        root.querySelectorAll('.regions-row-bar span, .regions-accr-bar span').forEach((el, i) => el.animate(
            [{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }],
            { duration: 900, delay: 150 + i * 35, easing: EASE, fill: 'backwards' },
        ));
    };

    const swap = async view => {
        if (swapping || root.dataset.view === view) return;
        swapping = true;
        views.forEach(el => {
            el.classList.toggle('is-active', el.dataset.view === view);
            el.setAttribute('aria-pressed', el.dataset.view === view);
        });
        moveGlider();

        if (still.matches) {
            root.dataset.view = view;
            if (view === 'map') placeMarker(true);
            drawLink();
            swapping = false;
            return;
        }

        // out
        link.classList.remove('is-visible');
        await Promise.all(parts(root.dataset.view).map(el => el.animate(
            [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }],
            { duration: 220, easing: 'ease-in', fill: 'forwards' },
        ).finished));

        // swap, then ease the box and the toolbar from their old size to the new one
        const fromH = stage.offsetHeight;
        const fromW = bar.offsetWidth;
        parts(root.dataset.view).forEach(el => el.getAnimations().forEach(a => a.cancel()));
        root.dataset.view = view;
        // a region picked in the chart: its marker and tip, before the map fades in
        if (view === 'map') {
            placeMarker(true);
            placeTip();
        }
        const toH = stage.offsetHeight;
        const toW = bar.offsetWidth;
        stage.classList.add('is-swapping');
        bar.classList.add('is-swapping');
        const sizes = [
            stage.animate([{ height: `${fromH}px` }, { height: `${toH}px` }], { duration: 500, easing: EASE }),
            bar.animate([{ width: `${fromW}px` }, { width: `${toW}px` }], { duration: 500, easing: EASE }),
        ];
        moveGlider();

        // in
        parts(view).forEach((el, i) => el.animate(
            [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
            { duration: 550, delay: 120 + i * 90, easing: EASE, fill: 'backwards' },
        ));
        if (view === 'chart') growBars();

        await Promise.all(sizes.map(a => a.finished));
        stage.classList.remove('is-swapping');
        bar.classList.remove('is-swapping');
        if (view === 'map') followLink();
        swapping = false;
    };

    // a tap or a click leaves no focus ring on the button (Enter / Space keep it: detail is 0)
    views.forEach(btn => btn.addEventListener('click', e => {
        if (e.detail) btn.blur();
        swap(btn.dataset.view);
    }));
    addEventListener('resize', moveGlider);
    if (document.fonts) document.fonts.ready.then(moveGlider);

    addEventListener('resize', drawLink);
    // the labels' font may arrive late and move nothing, but the card's text can
    if (document.fonts) document.fonts.ready.then(drawLink);

    // as in Figma: Toshkent viloyati picked to begin with
    select('uz-to');

    // ---- filter by type
    const filterLabel = root.querySelector('[data-regions-filter-label]');
    const filterItems = [...root.querySelectorAll('.regions-table .regions-filter-item')];
    filterItems.forEach(item => item.addEventListener('click', () => {
        filterItems.forEach(el => el.classList.toggle('is-active', el === item));
        filterLabel.textContent = item.textContent.trim();
        root.dataset.type = item.dataset.type;
    }));
})();

/* Home: top 20 universities. The subject tabs show their own list (the others hidden); the
   rating bars of the new list grow from nothing. Arrow keys move between the tabs. */
(() => {
    const root = document.querySelector('[data-unis]');
    if (!root) return;

    const tabs = [...root.querySelectorAll('.unis-tab')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    const select = tab => {
        tabs.forEach(el => {
            const active = el === tab;
            el.classList.toggle('is-active', active);
            el.setAttribute('aria-selected', active);
            el.tabIndex = active ? 0 : -1;
            document.getElementById(el.getAttribute('aria-controls')).hidden = !active;
        });

        if (still.matches) return;
        const list = document.getElementById(tab.getAttribute('aria-controls'));
        list.querySelectorAll('.unis-item-bar span').forEach((bar, i) => bar.animate(
            [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
            { duration: 900, delay: i * 40, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' },
        ));
    };

    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => {
            if (!tab.classList.contains('is-active')) select(tab);
            // phones: the tab row scrolls sideways; bring the picked tab to the middle
            const row = tab.parentElement;
            if (row.scrollWidth > row.clientWidth) {
                row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
            }
        });
        tab.addEventListener('keydown', e => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            e.preventDefault();
            const next = tabs[(i + step + tabs.length) % tabs.length];
            next.focus();
            next.click();
        });
    });
})();
