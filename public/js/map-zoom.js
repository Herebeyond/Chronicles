const MapZoom = (() => {
    function bind(viewport, canPan) {
        const stage = viewport.querySelector('.map-zoom-stage');
        const image = stage.querySelector('img');
        const controls = viewport.parentElement.querySelector('.map-zoom-controls');
        const level = controls.querySelector('output');
        let zoom = 1;
        let x = 0;
        let y = 0;
        let width = 0;
        let height = 0;
        let drag = null;

        function render() {
            const scaledWidth = width * zoom;
            const scaledHeight = height * zoom;
            x = scaledWidth <= viewport.clientWidth
                ? (viewport.clientWidth - scaledWidth) / 2
                : Math.max(viewport.clientWidth - scaledWidth, Math.min(0, x));
            y = scaledHeight <= viewport.clientHeight
                ? (viewport.clientHeight - scaledHeight) / 2
                : Math.max(viewport.clientHeight - scaledHeight, Math.min(0, y));
            MapTooltips.hide();
            stage.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
            stage.style.setProperty('--map-marker-scale', 1 / zoom);
            level.textContent = Math.round(zoom * 100) + '%';
            controls.querySelector('[data-map-zoom="out"]').disabled = zoom <= 0.5;
            controls.querySelector('[data-map-zoom="in"]').disabled = zoom >= 4;
        }

        function fit() {
            if (!image.naturalWidth || !image.naturalHeight) return;
            const ratio = Math.min(viewport.clientWidth / image.naturalWidth, viewport.clientHeight / image.naturalHeight);
            width = image.naturalWidth * ratio;
            height = image.naturalHeight * ratio;
            stage.style.width = width + 'px';
            stage.style.height = height + 'px';
            x = (viewport.clientWidth - width * zoom) / 2;
            y = (viewport.clientHeight - height * zoom) / 2;
            render();
        }

        function setZoom(value, anchorX = viewport.clientWidth / 2, anchorY = viewport.clientHeight / 2) {
            const next = Math.max(0.5, Math.min(4, value));
            x = anchorX - (anchorX - x) * next / zoom;
            y = anchorY - (anchorY - y) * next / zoom;
            zoom = next;
            render();
        }

        controls.addEventListener('click', event => {
            const button = event.target.closest('[data-map-zoom]');
            if (!button) return;
            if (button.dataset.mapZoom === 'reset') {
                zoom = 1;
                fit();
            } else {
                setZoom(zoom * (button.dataset.mapZoom === 'in' ? 1.25 : 0.8));
            }
        });
        viewport.addEventListener('wheel', event => {
            event.preventDefault();
            const rect = viewport.getBoundingClientRect();
            setZoom(zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1),
                event.clientX - rect.left - viewport.clientLeft,
                event.clientY - rect.top - viewport.clientTop);
        }, {passive: false});
        viewport.addEventListener('pointerdown', event => {
            if (event.button !== 0 || !canPan() || event.target.closest('.map-point-of-interest')) return;
            const rect = viewport.getBoundingClientRect();
            // Leave the native resize handle to the browser.
            if (event.clientX >= rect.right - 18 && event.clientY >= rect.bottom - 18) return;
            event.preventDefault();
            drag = {id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y};
            viewport.setPointerCapture(event.pointerId);
            viewport.classList.add('panning');
        });
        viewport.addEventListener('pointermove', event => {
            if (!drag || drag.id !== event.pointerId) return;
            x = drag.x + event.clientX - drag.startX;
            y = drag.y + event.clientY - drag.startY;
            render();
        });
        function endPan(event) {
            if (!drag || drag.id !== event.pointerId) return;
            drag = null;
            viewport.classList.remove('panning');
        }
        viewport.addEventListener('pointerup', endPan);
        viewport.addEventListener('pointercancel', endPan);
        viewport.addEventListener('lostpointercapture', endPan);
        viewport.addEventListener('keydown', event => {
            if (event.target !== viewport) return;
            if (event.key === '+' || event.key === '=') setZoom(zoom * 1.25);
            else if (event.key === '-') setZoom(zoom * 0.8);
            else if (event.key === '0') {
                zoom = 1;
                fit();
            } else return;
            event.preventDefault();
        });
        image.addEventListener('load', fit);
        new ResizeObserver(fit).observe(viewport);
        fit();
    }
    return {bind};
})();
