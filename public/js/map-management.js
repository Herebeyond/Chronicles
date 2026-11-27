function showMapSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (!section?.classList.contains('admin-section')) return;

    document.querySelectorAll('.admin-section').forEach(item => {
        item.classList.toggle('active', item === section);
    });
    document.querySelectorAll('.admin-nav-item').forEach(item => {
        item.classList.toggle('active', item.hash === '#' + sectionId);
    });
}

document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.addEventListener('click', event => {
        event.preventDefault();
        history.replaceState(null, '', item.hash);
        showMapSection(item.hash.slice(1));
    });
});
showMapSection(window.location.hash.slice(1) || 'maps-section');
