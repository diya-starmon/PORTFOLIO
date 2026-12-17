(() => {
  /* =========================================================
     0. Rapunzel Flower Opening Controller
     ========================================================= */
  const flowerIntro = document.getElementById('flowerIntro');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function breakOpenIntro() {
    if (!flowerIntro || flowerIntro.classList.contains('is-breaking') || flowerIntro.classList.contains('is-done')) {
      return;
    }
    flowerIntro.classList.add('is-breaking');
    setTimeout(() => {
      document.body.classList.remove('intro-active');
    }, 350);
    setTimeout(() => {
      flowerIntro.classList.add('is-done');
    }, 1150);
  }

  if (flowerIntro && !prefersReduced && window.scrollY <= 40) {
    document.body.classList.add('intro-active');
    flowerIntro.addEventListener('click', breakOpenIntro, { once: true });
    flowerIntro.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        breakOpenIntro();
      }
    });
  } else if (flowerIntro) {
    flowerIntro.classList.add('is-done');
  }

  /* =========================================================
     1. Scroll-Driven Frame Animation Canvas
     ========================================================= */
  const FRAME_COUNT = 97;
  const DAMPING = 12;
  const MAX_DT_SEC = 0.05;
  const PRELOAD_WORKERS = 8;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });

  const frames = new Array(FRAME_COUNT);
  let width = 0;
  let height = 0;
  let targetProgress = 0;
  let smoothProgress = 0;
  let lastTime = null;
  let rafId = null;

  function frameUrl(index) {
    const num = String(index + 1).padStart(3, '0');
    return `frames/ezgif-frame-${num}.jpg`;
  }

  function updateTargetProgress() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    targetProgress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    width = canvas.width;
    height = canvas.height;
    updateTargetProgress();
    drawCurrent();
  }

  function drawCover(source, alpha) {
    const sw = source.width;
    const sh = source.height;
    if (!sw || !sh || !width || !height) return;

    const scale = Math.max(width / sw, height / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (width - dw) * 0.5;
    const dy = (height - dh) * 0.38;

    ctx.globalAlpha = alpha;
    ctx.drawImage(source, dx, dy, dw, dh);
  }

  function getNearestFrame(index) {
    if (frames[index]) return frames[index];
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      if (index - offset >= 0 && frames[index - offset]) return frames[index - offset];
      if (index + offset < FRAME_COUNT && frames[index + offset]) return frames[index + offset];
    }
    return null;
  }

  function drawCurrent() {
    const exactFrame = smoothProgress * (FRAME_COUNT - 1);
    const idxA = Math.floor(exactFrame);
    const idxB = Math.min(FRAME_COUNT - 1, idxA + 1);
    const blend = exactFrame - idxA;

    const frameA = getNearestFrame(idxA);
    const frameB = frames[idxB];

    if (!frameA) return;

    ctx.globalAlpha = 1;
    drawCover(frameA, 1);
    if (frameB && idxB !== idxA && blend > 0.001) {
      drawCover(frameB, blend);
    }
    ctx.globalAlpha = 1;
  }

  function scheduleRender() {
    if (rafId !== null) return;
    lastTime = null;
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = null;

    if (lastTime === null) {
      lastTime = now;
    }
    const dt = Math.min((now - lastTime) * 0.001, MAX_DT_SEC);
    lastTime = now;

    const diff = targetProgress - smoothProgress;
    if (Math.abs(diff) < 0.0001) {
      smoothProgress = targetProgress;
      drawCurrent();
      return;
    }

    const factor = 1 - Math.exp(-DAMPING * dt);
    smoothProgress += diff * factor;
    drawCurrent();
    rafId = requestAnimationFrame(tick);
  }

  async function decodeFrame(index) {
    const url = frameUrl(index);
    if (typeof createImageBitmap === 'function') {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await createImageBitmap(blob);
    }

    const img = new Image();
    img.src = url;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    return img;
  }

  async function loadAllFrames() {
    let nextIndex = 0;

    async function worker() {
      while (true) {
        const index = nextIndex++;
        if (index >= FRAME_COUNT) return;

        try {
          frames[index] = await decodeFrame(index);
          const currentIdx = Math.round(smoothProgress * (FRAME_COUNT - 1));
          if (Math.abs(index - currentIdx) <= 2 || index === 0) {
            drawCurrent();
          }
        } catch {
          // Nearest loaded frame bridges any missing slot
        }
      }
    }

    const workers = [];
    for (let w = 0; w < PRELOAD_WORKERS; w++) {
      workers.push(worker());
    }
    await Promise.all(workers);
    drawCurrent();
  }

  /* =========================================================
     2. Portfolio Interactive UI
     ========================================================= */
  // Hero typing animation
  const typingEl = document.getElementById('typingText');
  const phrases = [
    "1st-Year BCA Student ('26–'29)",
    'Jain Deemed to be University Kochi',
    'C++ • Python • HTML5 • CSS3',
    'Built with Curiosity & Continuous Learning',
  ];
  let phraseIdx = 0;
  let charIdx = 0;
  let deleting = false;

  function runTyping() {
    const current = phrases[phraseIdx];
    if (!deleting) {
      charIdx++;
      typingEl.textContent = current.slice(0, charIdx);
      if (charIdx === current.length) {
        deleting = true;
        setTimeout(runTyping, 1600);
        return;
      }
      setTimeout(runTyping, 55);
    } else {
      charIdx--;
      typingEl.textContent = current.slice(0, charIdx);
      if (charIdx === 0) {
        deleting = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        setTimeout(runTyping, 300);
        return;
      }
      setTimeout(runTyping, 30);
    }
  }
  runTyping();

  // Dark / Light mode toggle
  const themeToggle = document.getElementById('themeToggle');
  themeToggle.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      document.documentElement.removeAttribute('data-theme');
      themeToggle.textContent = 'Light Mode';
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      themeToggle.textContent = 'Dark Mode';
    }
  });

  // Mobile hamburger menu
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  menuBtn.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  mobileMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Active navigation link highlighting & back-to-top visibility
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const navAnchors = Array.from(document.querySelectorAll('.nav-links a, .mobile-menu a'));
  const backToTop = document.getElementById('backToTop');

  function updateScrollUI() {
    const scrollPos = window.scrollY + 140;
    let activeId = sections[0]?.id || 'home';
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) {
        activeId = sec.id;
      }
    }
    navAnchors.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === `#${activeId}`);
    });
    backToTop.classList.toggle('visible', window.scrollY > 360);
  }

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Scroll-based reveal animations
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  // Filterable Achievements section
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const achievementCards = Array.from(document.querySelectorAll('#achievementsGrid .card'));

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.category;
      filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      achievementCards.forEach((card) => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.classList.toggle('hidden', !match);
      });
    });
  });

  // Certificate & Achievement Proof Preview Modal
  const modal = document.getElementById('proofModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalTag = document.getElementById('modalTag');
  const modalDesc = document.getElementById('modalDesc');
  const modalClose = document.getElementById('modalClose');

  document.querySelectorAll('[data-proof-title]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      modalTitle.textContent = trigger.dataset.proofTitle;
      modalTag.textContent = trigger.dataset.proofTag || 'PROOF PREVIEW';
      modalDesc.textContent = trigger.dataset.proofDesc || '';
      modal.classList.add('open');
    });
  });

  function closeModal() {
    modal.classList.remove('open');
  }
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Client-side Contact Form validation
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const message = document.getElementById('contactMessage').value.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    formStatus.className = 'form-status';

    if (name.length < 2) {
      formStatus.classList.add('error');
      formStatus.textContent = 'Please enter your name (at least 2 characters).';
      return;
    }
    if (!emailValid) {
      formStatus.classList.add('error');
      formStatus.textContent = 'Please enter a valid email address.';
      return;
    }
    if (message.length < 10) {
      formStatus.classList.add('error');
      formStatus.textContent = 'Please enter a message of at least 10 characters.';
      return;
    }

    formStatus.classList.add('success');
    formStatus.textContent = `Thanks, ${name}! Your message has been validated (client-side preview).`;
    contactForm.reset();
  });

  // Wire scroll & resize
  window.addEventListener(
    'scroll',
    () => {
      updateTargetProgress();
      scheduleRender();
      updateScrollUI();
    },
    { passive: true }
  );

  window.addEventListener('resize', resize, { passive: true });

  updateTargetProgress();
  smoothProgress = targetProgress;
  resize();
  updateScrollUI();
  loadAllFrames();
})();
