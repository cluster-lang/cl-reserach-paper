/* New-Era-Research — Pure Cluster-SSG Client Interactions (View-Transition & Mobile Safe) */
(function () {
  const root = document.documentElement;

  function applySavedTheme() {
    const saved = localStorage.getItem('ner-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved === 'dark' || (!saved && prefersDark);
    root.classList.toggle('dark', isDark);
    syncThemeButton(isDark);
    return isDark;
  }

  function syncThemeButton(isDark) {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function setMobileMenuOpen(open) {
    const menuBtn = document.getElementById('mobile-menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenu.classList.toggle('hidden', !open);
    const openIcon = menuBtn.querySelector('[data-menu-open]');
    const closeIcon = menuBtn.querySelector('[data-menu-close]');
    if (openIcon) openIcon.classList.toggle('hidden', open);
    if (closeIcon) closeIcon.classList.toggle('hidden', !open);
  }

  // Apply theme immediately to avoid flash of wrong theme
  applySavedTheme();

  // Event delegation on document so listeners survive Cluster-SSG View Transitions (body.replaceWith)
  document.addEventListener('click', function (e) {
    const themeBtn = e.target.closest('#theme-toggle');
    if (themeBtn) {
      e.preventDefault();
      const isDark = root.classList.toggle('dark');
      localStorage.setItem('ner-theme', isDark ? 'dark' : 'light');
      syncThemeButton(isDark);
      return;
    }

    const menuBtn = e.target.closest('#mobile-menu-toggle');
    if (menuBtn) {
      e.preventDefault();
      const mobileMenu = document.getElementById('mobile-menu');
      const isOpen = mobileMenu ? !mobileMenu.classList.contains('hidden') : false;
      setMobileMenuOpen(!isOpen);
      return;
    }

    // Close mobile menu when clicking a link inside it or clicking outside the header
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
      if (e.target.closest('#mobile-menu a') || !e.target.closest('header')) {
        setMobileMenuOpen(false);
      }
    }

    const catLink = e.target.closest('[data-filter-category]');
    if (catLink) {
      e.preventDefault();
      const cat = (catLink.getAttribute('data-filter-category') || '').toLowerCase();
      applyArticleFilters(undefined, cat, undefined);
      return;
    }

    const printBtn = e.target.closest('#print-paper-btn');
    if (printBtn) {
      e.preventDefault();
      window.print();
      return;
    }

    const bibBtn = e.target.closest('#copy-bibtex-btn');
    if (bibBtn) {
      e.preventDefault();
      const page = document.querySelector('.article-page');
      if (!page) return;
      const title = page.getAttribute('data-paper-title') || document.title;
      const author = page.getAttribute('data-paper-author') || 'Unknown';
      const date = page.getAttribute('data-paper-date') || '2026';
      const year = (date.match(/\d{4}/) || ['2026'])[0];
      const doi = page.getAttribute('data-paper-doi') || '';
      const arxiv = page.getAttribute('data-paper-arxiv') || '';
      const slug = (window.location.pathname.replace(/^\/|\/$/g, '').split('/').pop() || 'paper').replace(/[^a-zA-Z0-9]/g, '');
      const lines = [
        '@article{' + slug + year + ',',
        '  title = {' + title + '},',
        '  author = {' + author + '},',
        '  journal = {New-Era-Research},',
        '  year = {' + year + '},'
      ];
      if (doi) lines.push('  doi = {' + doi + '},');
      if (arxiv) lines.push('  eprint = {' + arxiv + '},');
      lines.push('  url = {' + window.location.href + '}');
      lines.push('}');
      const bibtex = lines.join('\n');
      const status = document.getElementById('bibtex-status');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(bibtex).then(function () {
          if (status) {
            status.textContent = 'BibTeX copied to clipboard.';
            status.classList.remove('hidden');
          }
        });
      } else if (status) {
        status.textContent = bibtex;
        status.classList.remove('hidden');
      }
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setMobileMenuOpen(false);
    }
  });

  // Live Article Filtering (works on /articles/ across navigations)
  let currentFilterSearch = '';
  let currentFilterCat = '';
  let currentFilterTag = '';

  function applyArticleFilters(searchOverride, catOverride, tagOverride) {
    const cards = Array.from(document.querySelectorAll('[data-article-card]'));
    if (cards.length === 0) return;

    if (searchOverride !== undefined) currentFilterSearch = searchOverride;
    if (catOverride !== undefined) currentFilterCat = catOverride;
    if (tagOverride !== undefined) currentFilterTag = tagOverride;

    let visible = 0;
    cards.forEach(function (card) {
      const title = (card.getAttribute('data-title') || '').toLowerCase();
      const desc = (card.getAttribute('data-description') || '').toLowerCase();
      const cat = (card.getAttribute('data-category') || '').toLowerCase();
      const tags = (card.getAttribute('data-tags') || '').toLowerCase();
      const author = (card.getAttribute('data-author') || '').toLowerCase();

      const matchSearch = !currentFilterSearch || title.includes(currentFilterSearch) || desc.includes(currentFilterSearch) || tags.includes(currentFilterSearch) || author.includes(currentFilterSearch);
      const matchCat = !currentFilterCat || cat === currentFilterCat;
      const matchTag = !currentFilterTag || tags.split(',').map(function (s) { return s.trim(); }).includes(currentFilterTag);

      if (matchSearch && matchCat && matchTag) {
        card.style.display = '';
        visible++;
      } else {
        card.style.display = 'none';
      }
    });

    const countLabel = document.getElementById('articles-count-label');
    if (countLabel) {
      countLabel.textContent = visible + ' article' + (visible === 1 ? '' : 's') + ' found';
    }
  }

  function initArticleUI() {
    const prose = document.getElementById('article-prose');
    const toc = document.getElementById('article-toc');
    if (!prose || !toc) return;

    const headings = Array.from(prose.querySelectorAll('h1, h2, h3'));
    if (headings.length === 0) {
      toc.innerHTML = '<p class="text-xs text-text-muted">Full-text research paper.</p>';
      return;
    }

    toc.innerHTML = '';
    headings.forEach(function (h, idx) {
      if (!h.id) {
        h.id = 'sec-' + (idx + 1) + '-' + h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      }
      const a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent.trim();
      a.className = 'toc-link' + (h.tagName === 'H3' ? ' toc-h3' : '');
      toc.appendChild(a);
    });
  }

  function updateReadingProgress() {
    const bar = document.getElementById('reading-progress');
    if (!bar) return;
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;
    const pct = scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0;
    bar.style.width = pct + '%';
  }

  let lastScrollY = window.scrollY || 0;
  function ensureBackToTop() {
    let btn = document.getElementById('back-to-top');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'back-to-top';
      btn.type = 'button';
      btn.className = 'back-to-top no-print';
      btn.setAttribute('aria-label', 'Back to top');
      btn.setAttribute('title', 'Back to top');
      btn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" /></svg>';
      document.body.appendChild(btn);
    }
    return btn;
  }

  function updateBackToTop() {
    const btn = ensureBackToTop();
    const curY = window.scrollY || 0;
    const scrollingUp = curY < lastScrollY - 4;
    if (curY > 240 && scrollingUp) {
      btn.classList.add('visible');
    } else if (curY <= 240 || curY > lastScrollY + 4) {
      btn.classList.remove('visible');
    }
    lastScrollY = curY;
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('#back-to-top')) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  window.addEventListener('scroll', function () {
    updateReadingProgress();
    updateBackToTop();
  }, { passive: true });

  function initPageControls() {
    syncThemeButton(root.classList.contains('dark'));
    setMobileMenuOpen(false);
    initArticleUI();
    updateReadingProgress();

    const cards = document.querySelectorAll('[data-article-card]');
    if (cards.length > 0) {
      const params = new URLSearchParams(window.location.search);
      currentFilterSearch = (params.get('search') || '').trim().toLowerCase();
      currentFilterCat = (params.get('category') || '').trim().toLowerCase();
      currentFilterTag = (params.get('tag') || '').trim().toLowerCase();

      const filterInput = document.getElementById('live-article-filter');
      if (filterInput && params.get('search')) {
        filterInput.value = params.get('search');
      }
      applyArticleFilters();
    }
  }

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'live-article-filter') {
      applyArticleFilters(e.target.value.trim().toLowerCase(), undefined, undefined);
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'manuscript') {
      const fileInput = e.target;
      const fileLabel = document.getElementById('manuscript-file-label');
      if (fileLabel && fileInput.files && fileInput.files.length > 0) {
        const f = fileInput.files[0];
        fileLabel.textContent = 'Selected: ' + f.name + ' (' + Math.max(1, Math.round(f.size / 1024)) + ' KB)';
      }
    }
  });

  document.addEventListener('submit', async function (e) {
    const submitForm = e.target && e.target.id === 'manuscript-submit-form' ? e.target : null;
    if (!submitForm) return;
    e.preventDefault();

    const statusBox = document.getElementById('submit-status-box');
    const fileLabel = document.getElementById('manuscript-file-label');
    const btn = submitForm.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : 'Submit Manuscript';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Uploading to Cluster Backend...';
    }
    if (statusBox) statusBox.classList.add('hidden');

    try {
      const formData = new FormData(submitForm);
      const resp = await fetch('/api/submit', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();
      if (statusBox) {
        statusBox.classList.remove('hidden');
        if (resp.ok && data.ok) {
          statusBox.className = 'p-4 rounded-lg border border-primary-300 bg-primary-50 dark:bg-primary-900/30 text-sm text-text';
          statusBox.innerHTML = '<strong>Manuscript Received!</strong> Submission ID: <code>' +
            (data.submission_id || 'NER-SUB') + '</code>. Stored securely by the Cluster backend.';
          submitForm.reset();
          if (fileLabel) fileLabel.textContent = 'Click to upload a file';
        } else {
          statusBox.className = 'p-4 rounded-lg border border-red-300 bg-red-50 text-sm text-red-800';
          statusBox.textContent = 'Submission failed: ' + (data.error || 'Server error');
        }
      }
    } catch (err) {
      if (statusBox) {
        statusBox.classList.remove('hidden');
        statusBox.className = 'p-4 rounded-lg border border-red-300 bg-red-50 text-sm text-red-800';
        statusBox.textContent = 'Could not reach Cluster backend (/api/submit). Start bin/research-server first.';
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  });

  document.addEventListener('DOMContentLoaded', initPageControls);
  window.addEventListener('popstate', initPageControls);

  // Re-sync page controls whenever Cluster-SSG View Transitions swaps <body>
  if (typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(function (mutations) {
      for (let i = 0; i < mutations.length; i++) {
        if (mutations[i].type === 'childList') {
          initPageControls();
          break;
        }
      }
    });
    obs.observe(root, { childList: true });
  }
})();
