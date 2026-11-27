document.addEventListener('DOMContentLoaded', () => {
    const selector = document.getElementById('map-selector');
    if (selector) {
        const restoreSelection = () => {
            const selected = [...selector.options].find(option => option.defaultSelected);
            if (selected) selector.value = selected.value;
        };
        restoreSelection();
        window.addEventListener('pageshow', restoreSelection);
        selector.addEventListener('change', () => {
            if (selector.value) {
                window.location.assign(selector.value);
            }
        });
    }

    document.querySelectorAll('.map-point-of-interest').forEach(point => {
        point.style.left = point.dataset.x + '%';
        point.style.top = point.dataset.y + '%';
        point.style.backgroundColor = point.dataset.color;
        MapTooltips.bind(point, point.querySelector('.map-poi-tooltip'));
    });
    document.querySelectorAll('.type-color[data-color]').forEach(marker => {
        marker.style.backgroundColor = marker.dataset.color;
    });
});
