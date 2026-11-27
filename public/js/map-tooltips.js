const MapTooltips = (() => {
    let activeTooltip = null;
    let activePoint = null;

    function hide() {
        if (activeTooltip) {
            activeTooltip.classList.remove('show');
            activePoint.appendChild(activeTooltip);
            activeTooltip = null;
            activePoint = null;
        }
    }

    function position() {
        if (activeTooltip) {
            const tooltip = activeTooltip;
            const margin = 8;
            const gap = 12;
            const headerBottom = document.querySelector('.site-masthead')?.getBoundingClientRect().bottom || 0;
            const topLimit = Math.max(margin, headerBottom + margin);
            tooltip.style.maxHeight = Math.max(0, window.innerHeight - topLimit - margin) + 'px';
            const anchor = activePoint.getBoundingClientRect();
            const bounds = tooltip.getBoundingClientRect();
            const left = Math.max(margin, Math.min(
                anchor.left + anchor.width / 2 - bounds.width / 2,
                window.innerWidth - bounds.width - margin
            ));
            const above = anchor.top - bounds.height - gap;
            const top = above >= topLimit ? above : Math.max(topLimit, Math.min(
                anchor.bottom + gap, window.innerHeight - bounds.height - margin
            ));
            tooltip.style.left = left + 'px';
            tooltip.style.top = top + 'px';
        }
    }

    function bind(point, tooltip) {
        const show = () => {
            hide();
            activePoint = point;
            activeTooltip = tooltip;
            document.body.appendChild(tooltip);
            tooltip.classList.add('show');
            position();
        };

        point.addEventListener('mouseenter', show);
        point.addEventListener('mouseleave', hide);
        point.addEventListener('focus', show);
        point.addEventListener('blur', hide);
    }

    window.addEventListener('scroll', position, true);
    window.addEventListener('resize', hide);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') hide();
    });
    return { bind, hide };
})();
