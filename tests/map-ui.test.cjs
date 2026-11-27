const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadScript(name, globals) {
    const context = vm.createContext(globals);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'js', name), 'utf8'), context);
    return context;
}

function element() {
    const classes = new Set();
    return Object.assign(new EventTarget(), {
        style: {setProperty(name, value) { this[name] = value; }},
        dataset: {},
        children: [],
        classList: {
            add: value => classes.add(value),
            remove: value => classes.delete(value),
        },
        appendChild(child) { this.children.push(child); },
        closest() { return null; },
        setPointerCapture() {},
    });
}

test('editor renders persisted points after DOM ready and adds/moves them in image coordinates', async () => {
    const overlay = element();
    overlay.getBoundingClientRect = () => ({left: -200, top: -100, width: 2000, height: 1000});
    const ids = new Map([['interactive-map-overlay', overlay]]);
    const document = Object.assign(new EventTarget(), {
        readyState: 'complete',
        body: element(),
        querySelector: () => ({dataset: {
            config: '{}',
            points: JSON.stringify([{id: '7', database_id: 7, name: 'Town', description: null, type: 'City', x: 25, y: 40}]),
            types: JSON.stringify([{name: 'City', color: '#abcdef'}]),
        }}),
        createElement: element,
        getElementById(id) {
            if (!ids.has(id)) ids.set(id, element());
            return ids.get(id);
        },
    });
    const context = loadScript('map-editor.js', {
        document, window: new EventTarget(), MapTooltips: {hide() {}, bind() {}},
        MapZoom: {bind() {}}, setTimeout() {},
        fetch: async () => ({json: async () => ({isDuplicate: false})}),
    });
    assert.equal(overlay.children.length, 1);
    const marker = overlay.children[0];
    assert.equal(marker.dataset.databaseId, 7);
    assert.equal(marker.style.left, '25%');
    assert.equal(marker.style.top, '40%');
    assert.equal(marker.style.backgroundColor, '#abcdef');

    const point = vm.runInContext('points[0]', context);
    context.startDragging({preventDefault() {}, clientX: 300, clientY: 300}, point, marker);
    context.handleDragMove({clientX: 500, clientY: 400});
    assert.equal(marker.style.left, '35%');
    assert.equal(marker.style.top, '50%');
    context.handleDragEnd({clientX: 500, clientY: 400});
    assert.equal(point.x, 35);
    assert.equal(point.y, 50);
    document.getElementById('poi-name').value = 'New town';
    document.getElementById('poi-description').value = '';
    document.getElementById('poi-type').value = 'City';
    context.toggleAddMode();
    context.handleOverlayClick({clientX: 600, clientY: 500});
    await new Promise(resolve => setImmediate(resolve));
    const added = vm.runInContext('points[1]', context);
    assert.equal(added.x, 40);
    assert.equal(added.y, 60);
    assert.equal(overlay.children.length, 2);
});

test('map zoom fits the image, anchors wheel zoom, clamps panning and refits resized viewports', () => {
    const image = Object.assign(element(), {naturalWidth: 1000, naturalHeight: 500});
    const stage = element();
    stage.querySelector = () => image;
    const output = element();
    const buttons = {out: element(), in: element()};
    const controls = element();
    controls.querySelector = selector => selector === 'output' ? output
        : buttons[selector.includes('"out"') ? 'out' : 'in'];
    const viewport = Object.assign(element(), {
        clientWidth: 800, clientHeight: 300, clientLeft: 0, clientTop: 0,
        querySelector: () => stage,
        parentElement: {querySelector: () => controls},
        getBoundingClientRect: () => ({left: 0, top: 0, right: 800, bottom: 300}),
    });
    let resize;
    let canPan = true;
    const context = loadScript('map-zoom.js', {
        MapTooltips: {hide() {}},
        ResizeObserver: class { constructor(callback) { resize = callback; } observe() {} },
    });
    vm.runInContext('MapZoom', context).bind(viewport, () => canPan);
    assert.equal(stage.style.width, '600px');
    assert.equal(stage.style.height, '300px');
    assert.equal(stage.style.transform, 'translate(100px, 0px) scale(1)');

    function wheel(deltaY) {
        viewport.dispatchEvent(Object.assign(new Event('wheel', {cancelable: true}), {
            deltaY, clientX: 200, clientY: 100,
        }));
    }
    wheel(-1);
    const translation = stage.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/);
    assert.ok(Math.abs(Number(translation[1]) - 70) < 0.001);
    assert.ok(Math.abs(Number(translation[2]) + 10) < 0.001);
    for (let i = 0; i < 20; i++) wheel(-1);
    assert.equal(output.textContent, '400%');
    assert.equal(buttons.in.disabled, true);
    viewport.dispatchEvent(Object.assign(new Event('pointerdown'), {
        button: 0, pointerId: 1, clientX: 0, clientY: 0,
    }));
    viewport.dispatchEvent(Object.assign(new Event('pointermove'), {pointerId: 1, clientX: 10000, clientY: 10000}));
    assert.equal(stage.style.transform, 'translate(0px, 0px) scale(4)');
    viewport.dispatchEvent(Object.assign(new Event('pointerup'), {pointerId: 1}));
    canPan = false;
    viewport.dispatchEvent(Object.assign(new Event('pointerdown'), {
        button: 0, pointerId: 2, clientX: 0, clientY: 0,
    }));
    viewport.dispatchEvent(Object.assign(new Event('pointermove'), {pointerId: 2, clientX: -200, clientY: -200}));
    assert.equal(stage.style.transform, 'translate(0px, 0px) scale(4)');
    for (let i = 0; i < 30; i++) wheel(1);
    assert.equal(output.textContent, '50%');
    assert.equal(buttons.out.disabled, true);
    viewport.clientWidth = 400;
    viewport.clientHeight = 200;
    resize();
    assert.equal(stage.style.width, '400px');
    assert.equal(stage.style.height, '200px');
    assert.equal(stage.style.transform, 'translate(100px, 50px) scale(0.5)');
});

test('changing a layer navigates and browser history restores the server-selected layer', () => {
    const selector = Object.assign(new EventTarget(), {
        value: '/map/1',
        options: [{value: '/map/1', defaultSelected: true}, {value: '/map/2', defaultSelected: false}],
    });
    const document = Object.assign(new EventTarget(), {
        getElementById: () => selector,
        querySelectorAll: () => [],
    });
    let destination;
    const window = Object.assign(new EventTarget(), {
        location: {assign: value => { destination = value; }},
    });
    loadScript('map-view.js', {document, window});
    document.dispatchEvent(new Event('DOMContentLoaded'));
    selector.value = '/map/2';
    selector.dispatchEvent(new Event('change'));
    assert.equal(destination, '/map/2');
    window.dispatchEvent(new Event('pageshow'));
    assert.equal(selector.value, '/map/1');
});

test('tooltips escape clipping containers, stay within viewport edges and follow scrolling', () => {
    const body = {appendChild: element => { element.parentNode = body; }};
    const classes = new Set();
    const tooltip = {
        style: {},
        classList: {add: value => classes.add(value), remove: value => classes.delete(value)},
        getBoundingClientRect: () => ({width: 280, height: 140}),
    };
    let anchor = {left: 0, top: 100, bottom: 116, width: 16};
    const point = Object.assign(new EventTarget(), {
        appendChild: element => { element.parentNode = point; },
        getBoundingClientRect: () => anchor,
    });
    const document = Object.assign(new EventTarget(), {
        body,
        querySelector: () => ({getBoundingClientRect: () => ({bottom: 80})}),
    });
    const window = Object.assign(new EventTarget(), {innerWidth: 375, innerHeight: 600});
    const context = loadScript('map-tooltips.js', {document, window});
    vm.runInContext('MapTooltips', context).bind(point, tooltip);
    point.dispatchEvent(new Event('mouseenter'));
    assert.equal(tooltip.parentNode, body);
    assert.ok(Number.parseFloat(tooltip.style.left) >= 8);
    assert.ok(Number.parseFloat(tooltip.style.top) >= 88);
    assert.equal(classes.has('show'), true);

    anchor = {left: 365, top: 560, bottom: 576, width: 16};
    window.dispatchEvent(new Event('scroll'));
    assert.ok(Number.parseFloat(tooltip.style.left) + 280 <= 367);
    assert.ok(Number.parseFloat(tooltip.style.top) + 140 <= 592);
    document.dispatchEvent(Object.assign(new Event('keydown'), {key: 'Escape'}));
    assert.equal(classes.has('show'), false);
    assert.equal(tooltip.parentNode, point);

    point.dispatchEvent(new Event('focus'));
    assert.equal(classes.has('show'), true);
    point.dispatchEvent(new Event('blur'));
    assert.equal(tooltip.parentNode, point);
});
