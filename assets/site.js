const mobileNav = document.querySelector('.mobile-nav');
const mobileMenu = mobileNav.querySelector('summary');
let swallowOutsideClick = false;

mobileNav.addEventListener('click', (event) => {
  if (event.target.closest('nav a')) mobileNav.open = false;
});
document.addEventListener('pointerdown', (event) => {
  if (mobileNav.open && !mobileNav.contains(event.target)) {
    mobileNav.open = false;
    swallowOutsideClick = true;
    setTimeout(() => { swallowOutsideClick = false; }, 350);
  }
}, true);
document.addEventListener('click', (event) => {
  if (!swallowOutsideClick) return;
  swallowOutsideClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);
mobileNav.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !mobileNav.open) return;
  mobileNav.open = false;
  mobileMenu.focus();
});

const navTargets = [...document.querySelectorAll('.desktop-nav a')].map((link) => ({
  link, section: document.querySelector(link.hash),
}));
let navUpdatePending = false;
function queueNavUpdate() {
  if (navUpdatePending) return;
  navUpdatePending = true;
  requestAnimationFrame(() => {
    navUpdatePending = false;
    const readingLine = Math.min(158, innerHeight / 4);
    navTargets.forEach(({ link, section }) => {
      const { top, bottom } = section.getBoundingClientRect();
      if (top <= readingLine && bottom > readingLine) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  });
}
window.addEventListener('scroll', queueNavUpdate, { passive: true });
window.addEventListener('resize', queueNavUpdate);
window.addEventListener('load', queueNavUpdate, { once: true });

function syncGuarantee() {
  if (window.location.hash === '#guarantee') document.getElementById('guarantee').open = true;
}
window.addEventListener('hashchange', syncGuarantee);
document.querySelector('a[href="#guarantee"]').addEventListener('click', () => {
  document.getElementById('guarantee').open = true;
});
syncGuarantee();

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('reveal-in');
      reveal.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('[data-reveal]').forEach((section) => reveal.observe(section));
}

const filters = document.querySelector('.filters');
const filterButtons = [...filters.querySelectorAll('[data-filter]')];
const projects = [...document.querySelectorAll('.project[data-category]')];
const count = document.getElementById('project-count');

function applyFilter(category) {
  filterButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.filter === category));
  });
  projects.forEach((project) => {
    project.hidden = category !== 'all' && category !== project.dataset.category;
  });
  count.textContent = 'Объектов в подборке: ' + projects.filter((project) => !project.hidden).length + '.';
}
function showLinkedProject(hash) {
  const project = projects.find((item) => '#' + item.id === hash);
  if (project?.hidden) applyFilter('all');
}
if (projects.length) {
  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const selected = event.target.closest('[data-filter]');
    if (!selected || selected.getAttribute('aria-pressed') === 'true') return;
    applyFilter(selected.dataset.filter);
  });
  const heroProject = document.querySelector('.hero-image figcaption a');
  heroProject.addEventListener('click', () => showLinkedProject(heroProject.hash));
  window.addEventListener('hashchange', () => showLinkedProject(window.location.hash));
}

const gallery = document.getElementById('gallery');
const galleryImage = document.getElementById('gallery-image');
const galleryTitle = document.getElementById('gallery-title');
const galleryIndex = document.getElementById('gallery-index');
const galleryCaption = document.getElementById('gallery-caption');
const previous = gallery.querySelector('[data-previous]');
const next = gallery.querySelector('[data-next]');
const figure = gallery.querySelector('[data-gallery-figure]');
let galleryOpener = null;
let photos = [];
let current = 0;
let swipeStart = null;

function renderPhoto() {
  const photo = photos[current];
  galleryImage.alt = photo.alt;
  galleryImage.src = photo.src;
  galleryIndex.textContent = (current + 1) + ' / ' + photos.length;
  galleryCaption.textContent = photo.alt;
  previous.hidden = photos.length < 2;
  next.hidden = photos.length < 2;
}
function changePhoto(offset) {
  if (photos.length < 2) return;
  current = (current + offset + photos.length) % photos.length;
  renderPhoto();
}

function bindGalleryButton(button, action) {
  let touchHandled = false;
  button.addEventListener('pointerdown', () => { touchHandled = false; });
  button.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (!button.contains(hit)) return;
    // A tap after a swipe can arrive without a click in mobile browsers.
    touchHandled = true;
    action();
  });
  button.addEventListener('click', (event) => {
    if (touchHandled && (event.pointerType === 'touch' || event.detail > 0)) return;
    action();
  });
}

if (typeof gallery.showModal === 'function') {
  document.querySelectorAll('.photo-count').forEach((badge) => { badge.hidden = false; });
  document.getElementById('projects').addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open-gallery]');
    if (!opener || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const project = opener.closest('.project');
    const items = [...project.querySelectorAll('[data-photo]')];
    if (!items.length) return;

    event.preventDefault();
    galleryOpener = opener;
    photos = items.map((link) => ({ src: link.href, alt: link.dataset.alt }));
    current = 0;
    galleryTitle.textContent = project.querySelector('h3').textContent;
    renderPhoto();
    gallery.showModal();
  });

  bindGalleryButton(previous, () => changePhoto(-1));
  bindGalleryButton(next, () => changePhoto(1));
  bindGalleryButton(gallery.querySelector('[data-close]'), () => { if (gallery.open) gallery.close(); });
  gallery.addEventListener('click', (event) => {
    if (event.target === gallery) gallery.close();
  });
  gallery.addEventListener('close', () => {
    galleryImage.removeAttribute('src');
    swipeStart = null;
    if (galleryOpener?.isConnected) galleryOpener.focus({ preventScroll: true });
  });
  gallery.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    changePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  });
  figure.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    figure.setPointerCapture(event.pointerId);
  });
  figure.addEventListener('pointerup', (event) => {
    if (swipeStart?.id !== event.pointerId) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > 1.25 * Math.abs(dy)) changePhoto(dx < 0 ? 1 : -1);
  });
  figure.addEventListener('pointercancel', () => { swipeStart = null; });
}

const contactForm = document.getElementById('contact-form');
const requestService = document.getElementById('request-service');
const requestText = document.getElementById('request-text');
const copyRequest = document.getElementById('copy-request');
const copyStatus = document.getElementById('copy-status');
const copyHint = copyStatus.textContent;

function updateRequest() {
  const { service, place, details } = contactForm.elements;
  const lines = ['Здравствуйте, Егор! Пишу с сайта «Септик 60 Псков».'];
  if (service.value) lines.push('Что требуется: ' + service.value + '.');
  if (place.value.trim()) lines.push('Населённый пункт: ' + place.value.trim());
  if (details.value.trim()) lines.push('По участку: ' + details.value.trim());
  lines.push('Подскажите, что нужно уточнить для расчёта?');
  requestText.value = lines.join('\n');
  copyStatus.textContent = copyHint;
  copyStatus.removeAttribute('data-success');
}

contactForm.addEventListener('submit', (event) => event.preventDefault());
contactForm.addEventListener('input', updateRequest);
document.querySelectorAll('[data-request]').forEach((link) => {
  link.addEventListener('click', () => {
    requestService.value = link.dataset.request;
    updateRequest();
  });
});
copyRequest.addEventListener('click', async () => {
  const text = requestText.value;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    if (requestText.value !== text) return;
    requestText.focus({ preventScroll: true });
    requestText.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
  }
  if (requestText.value !== text) return;
  if (copied) {
    copyStatus.textContent = 'Текст скопирован. Вставьте его в диалог с Егором.';
    copyStatus.setAttribute('data-success', '');
    copyRequest.focus({ preventScroll: true });
  } else {
    copyStatus.textContent = 'Текст выделен. Скопируйте его вручную и вставьте в диалог.';
    copyStatus.removeAttribute('data-success');
  }
});

updateRequest();
contactForm.hidden = false;
