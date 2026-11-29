import './base.css';
import './style.css';

/* ------------------------------------------------------------
   Signal — interactions
   ------------------------------------------------------------ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Pointer effects only where a real cursor exists. */
const pointerFx = finePointer && !reduceMotion;

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Run `handler(event, rect)` on pointer movement over `el`. */
function onMove(el, handler) {
  el.addEventListener(
    'pointermove',
    (event) => handler(event, el.getBoundingClientRect()),
    { passive: true }
  );
}

const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- scroll progress + timeline draw ---------- */
const progressBar = $('.scroll-progress__bar');
const timeline = $('#timeline');
let scrollQueued = false;

function syncScroll() {
  scrollQueued = false;

  if (progressBar) {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0;
    progressBar.style.width = `${progress * 100}%`;
  }

  if (timeline) {
    const { top, height } = timeline.getBoundingClientRect();
    const progress = (window.innerHeight * 0.82 - top) / (height * 0.85);
    timeline.style.setProperty('--p', clamp(progress, 0, 1).toFixed(3));
  }
}

function queueScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(syncScroll);
}

window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);
syncScroll();

/* ---------- reveal on scroll (with stagger) ---------- */
const STAGGER_MS = 90;

$$('[data-stagger]').forEach((group) => {
  [...group.children].forEach((child, index) => {
    if (child.classList.contains('reveal')) {
      child.style.transitionDelay = `${index * STAGGER_MS}ms`;
    }
  });
});

function fillBars(scope) {
  $$('.bar__fill', scope).forEach((fill) => {
    if (reduceMotion) fill.style.transition = 'none';
    fill.style.width = `${Number(fill.dataset.value) || 0}%`;
  });
}

function countUp(el) {
  const target = Number(el.dataset.count) || 0;
  const suffix = el.dataset.suffix || '';
  const format = (value) => Math.round(value).toLocaleString() + suffix;

  if (reduceMotion) {
    el.textContent = format(target);
    return;
  }

  const duration = 1500;
  const started = performance.now();

  const step = (now) => {
    const progress = clamp((now - started) / duration, 0, 1);
    el.textContent = format(target * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const el = entry.target;
      el.classList.add('is-visible');
      revealObserver.unobserve(el);

      if (el.classList.contains('skill')) fillBars(el);

      const number = el.matches('.stat') ? el.querySelector('b') : null;
      if (number) countUp(number);
    }
  },
  { threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
);

$$('.reveal').forEach((el) => revealObserver.observe(el));

/* ---------- hero role typewriter ---------- */
const rotator = $('#rotator');
if (rotator) {
  const words = (rotator.dataset.words || rotator.textContent || '')
    .split('|')
    .filter(Boolean);

  if (reduceMotion) {
    rotator.textContent = words[0];
  } else {
    let wordIndex = 0;
    let length = words[0].length;
    let erasing = false;

    const step = () => {
      const word = words[wordIndex];
      let delay;

      if (!erasing && length >= word.length) {
        erasing = true;
        delay = 1900;
      } else if (erasing && length <= 0) {
        erasing = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = 240;
      } else {
        length += erasing ? -1 : 1;
        rotator.textContent = word.slice(0, length);
        delay = erasing ? 32 : 62 + Math.random() * 45;
      }

      setTimeout(step, delay);
    };

    setTimeout(step, 1700);
  }
}

/* ---------- hero glow follows the pointer ---------- */
const hero = $('.hero');
const heroGlow = $('.hero__glow');
if (pointerFx && hero && heroGlow) {
  onMove(hero, (event, rect) => {
    heroGlow.style.setProperty('--gx', `${event.clientX - rect.left - rect.width / 2}px`);
    heroGlow.style.setProperty('--gy', `${event.clientY - rect.top - rect.height / 2}px`);
  });
}

/* ---------- project spotlight ---------- */
if (pointerFx) {
  $$('.project').forEach((card) => {
    onMove(card, (event, rect) => {
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });
}

/* ---------- profile tilt ---------- */
if (pointerFx) {
  $$('[data-tilt]').forEach((card) => {
    onMove(card, (event, rect) => {
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

/* ---------- magnetic buttons ---------- */
if (pointerFx) {
  $$('[data-magnetic]').forEach((el) => {
    onMove(el, (event, rect) => {
      const x = (event.clientX - rect.left - rect.width / 2) * 0.16;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.26;
      el.classList.add('is-magnetized');
      el.style.transform = `translate(${clamp(x, -7, 7).toFixed(1)}px, ${clamp(y, -5, 5).toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-magnetized');
      el.style.transform = '';
    });
  });
}

/* ---------- case studies ---------- */
const projects = [
  {
    title: 'Aurora Dashboard',
    kicker: 'Web app · 2025',
    accent: '#7c5cff',
    summary:
      'A dark analytics dashboard built to learn how real data flow works in React — charts, filters and saved views.',
    problem:
      'Most dashboard tutorials stop at a static chart. I wanted to know how filters, derived data and saved state behave once several widgets all depend on the same source.',
    built:
      'A responsive dashboard with a date-range filter, three KPI cards, a chart pair and saved views kept in localStorage. Data comes from a mocked API with deliberate loading and error states, so the UI had to handle all three.',
    learned:
      'How to keep derived data out of component state, how to structure chart components so they stay reusable, and why empty and error states deserve as much design attention as the happy path.',
    stack: ['React', 'TypeScript', 'Recharts', 'Vite'],
    links: [
      ['Live demo', '#'],
      ['Source code', '#'],
    ],
  },
  {
    title: 'Habit Loop',
    kicker: 'Mobile app · 2025',
    accent: '#22d3ee',
    summary: 'A streak-first habit tracker for iOS and Android, built with React Native and Expo.',
    problem:
      'Most habit apps bury the one thing that matters: whether you showed up today. I wanted a single screen that answers that, with as little friction as possible.',
    built:
      'Four screens — today, history, habit editor and settings. Local-first storage with AsyncStorage, daily local notifications, animated progress rings and an optimistic toggle that still works offline.',
    learned:
      'Mobile state is not web state. App backgrounding, notification permissions and offline writes changed how I designed the data layer — and I hit my first real build pipeline with Expo.',
    stack: ['React Native', 'Expo', 'AsyncStorage', 'Notifications'],
    links: [
      ['Demo video', '#'],
      ['Source code', '#'],
    ],
  },
  {
    title: 'Study Buddy AI',
    kicker: 'AI app · 2026',
    accent: '#c6ff4f',
    summary:
      'A retrieval-augmented study assistant: upload your notes, ask questions, get answers with page citations.',
    problem:
      'Generic chatbots invent answers about my own lecture notes. While studying, an answer without a source is worse than no answer at all.',
    built:
      'A Python service that chunks uploaded PDFs, embeds the chunks, stores vectors locally and retrieves the top passages before calling the model. The interface shows the answer next to the exact pages it came from.',
    learned:
      'Chunk size changed answer quality more than prompt wording did. I also learned to measure retrieval separately from generation — otherwise you debug the wrong half of the system.',
    stack: ['Python', 'LangChain', 'OpenAI API', 'FAISS'],
    links: [
      ['Case study', '#'],
      ['Source code', '#'],
    ],
  },
  {
    title: 'SnapSort Vision',
    kicker: 'Machine learning · 2026',
    accent: '#f472b6',
    summary: 'A small image classifier trained on my own photo library, wrapped in a FastAPI demo.',
    problem:
      'I wanted to train a model end-to-end instead of only calling someone else’s: dataset, training loop, evaluation and serving.',
    built:
      'A nine-class dataset of roughly 2,400 photos, a transfer-learning loop in PyTorch with augmentation, a confusion matrix to inspect mistakes, and a FastAPI endpoint that returns the top prediction with a confidence score.',
    learned:
      'Cleaning data took longer than modelling. Overfitting appeared early and class imbalance explained most of the errors — the confusion matrix taught me more than the accuracy number did.',
    stack: ['PyTorch', 'FastAPI', 'NumPy', 'Colab'],
    links: [
      ['Notebook', '#'],
      ['Source code', '#'],
    ],
  },
];

const MODAL_CLOSE_MS = 320;

const modal = $('#project-modal');
const modalContent = $('#modal-content');
let lastFocused = null;

function caseStudyMarkup(project) {
  const blocks = [
    ['The problem', project.problem],
    ['What I built', project.built],
    ['What I learned', project.learned],
  ]
    .map(([heading, body]) => `<div class="modal__block"><h4>${heading}</h4><p>${body}</p></div>`)
    .join('');

  const tags = project.stack.map((item) => `<li>${item}</li>`).join('');

  const links = project.links
    .map(([label, href]) => {
      const external = href.startsWith('http') ? ' target="_blank" rel="noreferrer"' : '';
      return `<a class="btn btn--ghost btn--sm" href="${href}"${external}>${label}</a>`;
    })
    .join('');

  return `
    <p class="modal__kicker">${project.kicker}</p>
    <h3 class="modal__title" id="modal-title">${project.title}</h3>
    <p class="modal__lede">${project.summary}</p>
    ${blocks}
    <div class="modal__block"><h4>Stack</h4><ul class="tags">${tags}</ul></div>
    <div class="modal__links">${links}</div>
  `;
}

function openProject(index) {
  const project = projects[index];
  if (!project || !modal || !modalContent) return;

  lastFocused = document.activeElement;
  modalContent.innerHTML = caseStudyMarkup(project);
  modal.style.setProperty('--accent', project.accent);
  modal.hidden = false;
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() => {
    modal.classList.add('is-open');
    $('.modal__close', modal)?.focus({ preventScroll: true });
  });
}

function closeModal() {
  if (!modal || modal.hidden) return;

  modal.classList.remove('is-open');
  document.body.style.overflow = '';

  setTimeout(() => {
    modal.hidden = true;
    lastFocused?.focus?.({ preventScroll: true });
  }, MODAL_CLOSE_MS);
}

$$('[data-project]').forEach((card) => {
  const open = () => openProject(Number(card.dataset.project));
  card.addEventListener('click', open);
  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    open();
  });
});

modal?.addEventListener('click', (event) => {
  if (event.target.closest('[data-close]')) closeModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

/* ---------- copy email toast ---------- */
const toast = $('#toast');
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

$('#copy-email')?.addEventListener('click', async (event) => {
  const email = event.currentTarget.dataset.email || '';
  try {
    await navigator.clipboard.writeText(email);
    showToast('Email copied — talk soon!');
  } catch {
    showToast(email);
  }
});

/* ---------- active nav link ---------- */
const navLinks = $$('.nav__links a, .tabbar a');
const sections = [...new Set(navLinks.map((link) => link.getAttribute('href')))]
  .map((hash) => $(hash))
  .filter(Boolean);

if (sections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const hash = `#${entry.target.id}`;
        navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === hash));
      }
    },
    { rootMargin: '-45% 0px -45% 0px' }
  );

  sections.forEach((section) => navObserver.observe(section));
}
