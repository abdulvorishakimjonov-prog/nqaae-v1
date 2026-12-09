/* Home: regional statistics.
   A region can be picked on the map, in the tabs or in the bar chart; all three stay in
   step. The picked region is painted with the brand gradient, the marker moves to its
   centre and the card shows its name and total ("O'zbekiston Respublikasi" = the whole
   country: nothing painted, the marker hidden, the republic total back in the card).
   The filter only marks the picked type for now: the numbers come from the backend later. */
(() => {
    const root = document.querySelector('[data-regions]');
    if (!root) return;

    const areas = [...root.querySelectorAll('.regions-map-area')];
    const tabs = [...root.querySelectorAll('.regions-tab')];
    const rows = [...root.querySelectorAll('.regions-row')];
    const marker = root.querySelector('.regions-map-marker');
    const label = root.querySelector('[data-regions-label]');
    const total = root.querySelector('[data-regions-total]');
    const tip = root.querySelector('[data-regions-tip]');

    const republic = { label: label.textContent, total: total.textContent };

    const select = region => {
        const area = areas.find(el => el.dataset.region === region);
        const row = rows.find(el => el.dataset.region === region);

        areas.forEach(el => el.classList.toggle('is-active', el === area));
        rows.forEach(el => el.classList.toggle('is-active', el === row));
        tabs.forEach(el => {
            const active = el.dataset.region === region;
            el.classList.toggle('is-active', active);
            el.setAttribute('aria-pressed', active);
        });

        if (area) {
            // keep the painted region above its neighbours so its border is not cut
            area.parentNode.append(area);
            const box = area.getBBox();
            marker.style.transform = `translate(${box.x + box.width / 2}px, ${box.y + box.height / 2}px)`;
            marker.classList.remove('is-hidden');
            const name = area.querySelector('title').textContent;
            label.textContent = `${name} bo‘yicha`;
            if (tip) {
                tip.textContent = name;
                const width = tip.getComputedTextLength() + 20;
                const box = tip.previousElementSibling;
                box.setAttribute('x', -width / 2);
                box.setAttribute('width', width);
            }
            total.textContent = row ? row.dataset.value : '';
        } else {
            marker.classList.add('is-hidden');
            label.textContent = republic.label;
            total.textContent = republic.total;
        }
    };

    areas.forEach(el => el.addEventListener('click', () => select(el.dataset.region)));
    [...tabs, ...rows].forEach(el => el.addEventListener('click', () => select(el.dataset.region)));

    // phones: the tab row scrolls sideways; bring the picked tab to the middle
    tabs.forEach(el => el.addEventListener('click', () => {
        const row = el.parentElement;
        if (row.scrollWidth <= row.clientWidth) return;
        row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
    }));

    const active = tabs.find(el => el.classList.contains('is-active'));
    select(active ? active.dataset.region : 'all');

    // ---- filter by type
    const filterLabel = root.querySelector('[data-regions-filter-label]');
    const filterItems = [...root.querySelectorAll('.regions-filter-item')];
    filterItems.forEach(item => item.addEventListener('click', () => {
        filterItems.forEach(el => el.classList.toggle('is-active', el === item));
        filterLabel.textContent = item.textContent.trim();
        root.dataset.type = item.dataset.type;
    }));
})();
