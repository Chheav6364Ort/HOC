// ===== Mobile nav =====
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.main-nav');

toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', false);
  })
);

// ===== Header shadow + active link on scroll =====
const links = [...nav.querySelectorAll('a')];
const sections = links.map(a => document.querySelector(a.getAttribute('href')));

function onScroll() {
  header.classList.toggle('scrolled', window.scrollY > 10);
  const y = window.scrollY + window.innerHeight * 0.35;
  let current = sections[0];
  sections.forEach(s => { if (s && s.offsetTop <= y) current = s; });
  links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ===== Reveal on scroll =====
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// ===== Services tabs =====
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.menu-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// ===== Open / closed status (salon local time: America/New_York) =====
// Hours as [open, close] in minutes from midnight (null = closed). Index 0 = Sunday.
const HOURS = [
  null,                 // Sun – closed
  [9 * 60, 19 * 60],    // Mon
  [9 * 60, 19 * 60],    // Tue
  [9 * 60, 19 * 60],    // Wed
  [9 * 60, 19 * 60],    // Thu
  [9 * 60, 19 * 60],    // Fri
  [9 * 60, 19 * 60],    // Sat
];

function updateOpenStatus() {
  const el = document.querySelector('[data-open-status]');
  if (!el) return;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = type => parts.find(p => p.type === type).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const mins = parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10);
  const hours = HOURS[day];
  const isOpen = !!hours && mins >= hours[0] && mins < hours[1];
  el.innerHTML = `<span class="dot" style="background:${isOpen ? '#8fd18a' : '#e07a6a'}"></span>${isOpen ? 'Open now' : 'Closed now'}`;
}
updateOpenStatus();
setInterval(updateOpenStatus, 60000);

// ===== Gallery =====
// Photos load automatically from images/gallery/ named 1.jpg, 2.jpg, 3.jpg …
// (.jpg, .jpeg, .png and .webp all work). Just add the next number to show a new photo.
const GALLERY_DIR = 'images/gallery/';
const GALLERY_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];
const GALLERY_PREVIEW = 8;   // photos shown before "View More"
const GALLERY_MAX = 200;     // safety limit
const GALLERY_GAP = 3;       // keep looking past this many missing numbers in a row

const galleryGrid = document.getElementById('galleryGrid');
const galleryMore = document.getElementById('galleryMore');
const galleryEmpty = document.getElementById('galleryEmpty');
let galleryPhotos = [];

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(src);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function findPhoto(n) {
  for (const ext of GALLERY_EXTS) {
    const found = await loadImage(`${GALLERY_DIR}${n}.${ext}`);
    if (found) return found;
  }
  return null;
}

async function loadGallery() {
  let misses = 0;
  for (let n = 1; n <= GALLERY_MAX && misses < GALLERY_GAP; n++) {
    const src = await findPhoto(n);
    if (src) {
      misses = 0;
      galleryPhotos.push(src);
      addGalleryItem(src, galleryPhotos.length - 1);
    } else {
      misses++;
    }
  }
  galleryEmpty.hidden = galleryPhotos.length > 0;
  galleryMore.hidden = galleryPhotos.length <= GALLERY_PREVIEW;
}

function addGalleryItem(src, index) {
  const btn = document.createElement('button');
  btn.className = 'g-item';
  btn.style.setProperty('--img', `url('${src}')`);
  btn.setAttribute('aria-label', `View photo ${index + 1}`);
  if (index >= GALLERY_PREVIEW && !galleryGrid.classList.contains('show-all')) btn.classList.add('is-extra');
  btn.addEventListener('click', () => openLightbox(index));
  galleryGrid.appendChild(btn);
}

galleryMore.addEventListener('click', () => {
  const showAll = galleryGrid.classList.toggle('show-all');
  galleryMore.textContent = showAll ? 'View Less' : 'View More';
  if (!showAll) document.getElementById('gallery').scrollIntoView();
});

loadGallery();

// ===== Lightbox =====
const lightbox = document.getElementById('lightbox');
const lbImg = lightbox.querySelector('img');
let lbIndex = 0;

function openLightbox(i) {
  lbIndex = (i + galleryPhotos.length) % galleryPhotos.length;
  lbImg.src = galleryPhotos[lbIndex];
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
}
function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
}
lightbox.querySelector('.lb-prev').addEventListener('click', e => { e.stopPropagation(); openLightbox(lbIndex - 1); });
lightbox.querySelector('.lb-next').addEventListener('click', e => { e.stopPropagation(); openLightbox(lbIndex + 1); });
lightbox.addEventListener('click', e => { if (e.target !== lbImg) closeLightbox(); });
document.addEventListener('keydown', e => {
  if (!lightbox.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') openLightbox(lbIndex - 1);
  if (e.key === 'ArrowRight') openLightbox(lbIndex + 1);
});

document.getElementById('year').textContent = new Date().getFullYear();
