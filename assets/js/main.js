(() => {
  const cfg = window.LOOPZ_CONFIG || {};
  const isConfiguredUrl = (value) => /^https:\/\//i.test((value || "").trim()) && !/REPLACE_WITH/i.test(value);
  const isConfiguredValue = (value) => !!(value || "").trim() && !/REPLACE_WITH/i.test(value);
  const displayValue = (value, fallback = "To be confirmed") => isConfiguredValue(value) ? value : fallback;

  // Mobile nav
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (toggle && nav) {
    const close = () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target) && !toggle.contains(e.target)) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  // Active nav link
  const path = location.pathname.replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";
  document.querySelectorAll("[data-nav] a[href]").forEach((a) => {
    const raw = a.getAttribute("href") || "";
    if (raw.startsWith("#")) return;
    const href = raw.replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";
    if (href === path) { a.classList.add("active"); a.setAttribute("aria-current", "page"); }
  });

  // Config-driven text
  document.querySelectorAll("[data-config]").forEach((el) => {
    const key = el.getAttribute("data-config");
    const fallback = el.getAttribute("data-fallback") || "To be confirmed";
    el.textContent = displayValue(cfg[key], fallback);
  });

  // Support mailto
  document.querySelectorAll("[data-support-email]").forEach((el) => {
    const email = cfg.supportEmail;
    if (isConfiguredValue(email)) {
      el.textContent = email;
      if (el.tagName === "A") el.href = `mailto:${email}`;
    } else {
      el.textContent = "Official support email: to be confirmed";
      if (el.tagName === "A") { el.removeAttribute("href"); el.removeAttribute("target"); }
    }
  });

  // Download buttons
  document.querySelectorAll("[data-download-btn]").forEach((btn) => {
    const noteId = btn.getAttribute("aria-describedby");
    const note = noteId ? document.getElementById(noteId) : btn.closest("section, .download-card")?.querySelector("[data-download-note]");
    const setNote = (msg, ok=false) => { if (note) { note.textContent = msg; note.className = `download-note ${ok ? "ok" : "pending"}`; } };
    if (isConfiguredUrl(cfg.apkUrl)) {
      btn.href = cfg.apkUrl;
      btn.removeAttribute("aria-disabled");
      btn.classList.remove("is-disabled");
      const readyNote = `Official APK ${displayValue(cfg.version, "1.3.0")} (${displayValue(cfg.apkFileSize, "8.95 MB")}) is ready to download.`;
      btn.addEventListener("click", () => setNote("Download starting from the verified GitHub Releases source.", true));
      setNote(readyNote, true);
    } else {
      btn.removeAttribute("href");
      btn.setAttribute("aria-disabled", "true");
      btn.classList.add("is-disabled");
      const msg = "No verified APK URL is available for this release. Check the official LOOPZ release channel for updates.";
      setNote(msg, false);
      btn.addEventListener("click", (e) => { e.preventDefault(); setNote(msg, false); btn.blur(); });
    }
  });

  // SHA256 copy
  const copyToClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return; } catch { /* fall back below */ }
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Clipboard copy failed");
  };

  document.querySelectorAll("[data-copy-sha]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const sha = (cfg.sha256 || "").trim();
      const out = document.getElementById(btn.getAttribute("data-copy-sha"));
      if (!isConfiguredValue(sha)) { if (out) out.textContent = "Checksum placeholder — no verified SHA-256 configured yet."; return; }
      try { await copyToClipboard(sha); if (out) out.textContent = "SHA-256 copied to clipboard."; }
      catch { if (out) out.textContent = "Could not copy automatically. Please copy the checksum manually."; }
    });
  });

  // Reveal on scroll
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveals = document.querySelectorAll(".reveal");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("visible"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  }
})();

/* LOOPZ Share feature */
(function () {
  const SHARE_URL = 'https://loopz-website-3rf.pages.dev/';
  const SHARE_TITLE = 'Discover LOOPZ';
  const SHARE_TEXT = 'LOOPZ brings your media downloading experience together in one place. Discover supported platforms, download your favourite public media and enjoy a simple, convenient experience.\n\nDownload LOOPZ for Android:';

  function ensureToast() {
    let el = document.querySelector('.share-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'share-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  let toastTimer;
  function showToast(msg) {
    const el = ensureToast();
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyLink() {
    const text = SHARE_URL;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('Link copied successfully.');
      return true;
    } catch (e) {
      showToast('Could not copy link. Please copy it manually.');
      return false;
    }
  }

  function ensureFallback() {
    let wrap = document.querySelector('.share-fallback');
    if (wrap) return wrap;
    wrap = document.createElement('div');
    wrap.className = 'share-fallback';
    wrap.innerHTML = `
      <div class="share-fallback-backdrop" data-share-close></div>
      <div class="share-fallback-panel" role="dialog" aria-modal="true" aria-label="Share LOOPZ">
        <button type="button" class="share-close" data-share-close aria-label="Close">&times;</button>
        <h3>Share LOOPZ</h3>
        <p>Copy the link or share it with your favorite app.</p>
        <div class="share-url-row">
          <input class="share-url-input" type="text" readonly value="${SHARE_URL}" aria-label="LOOPZ website link">
          <button type="button" class="btn btn-primary" data-share-copy>Copy link</button>
        </div>
        <div class="share-fallback-actions">
          <a class="btn btn-secondary" data-share-whatsapp target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a class="btn btn-secondary" data-share-telegram target="_blank" rel="noopener noreferrer">Telegram</a>
          <a class="btn btn-secondary" data-share-email>Email</a>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    const msg = encodeURIComponent(SHARE_TEXT + '\n' + SHARE_URL);
    const wa = wrap.querySelector('[data-share-whatsapp]');
    wa.href = 'https://wa.me/?text=' + msg;
    const tg = wrap.querySelector('[data-share-telegram]');
    tg.href = 'https://t.me/share/url?url=' + encodeURIComponent(SHARE_URL) + '&text=' + encodeURIComponent(SHARE_TEXT);
    const em = wrap.querySelector('[data-share-email]');
    em.href = 'mailto:?subject=' + encodeURIComponent(SHARE_TITLE) + '&body=' + msg;
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-share-close]')) closeFallback();
    });
    wrap.querySelector('[data-share-copy]').addEventListener('click', async function () {
      await copyLink();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeFallback();
    });
    return wrap;
  }

  function openFallback() {
    const wrap = ensureFallback();
    wrap.classList.add('open');
    const input = wrap.querySelector('.share-url-input');
    if (input) { input.focus({ preventScroll: true }); input.select(); }
  }
  function closeFallback() {
    const wrap = document.querySelector('.share-fallback');
    if (wrap) wrap.classList.remove('open');
  }

  async function shareLoopz(e) {
    if (e) e.preventDefault();
    const shareData = { title: SHARE_TITLE, text: SHARE_TEXT, url: SHARE_URL };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // User cancelled or share failed; fall back to copy/modal when appropriate.
        if (err && err.name === 'AbortError') return;
        openFallback();
        return;
      }
    }
    openFallback();
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-share-loopz]');
    if (btn) shareLoopz(e);
  });

  // expose for inline use if needed
  window.LOOPZ_share = shareLoopz;
})();

// ----------------------------- LOOPZ Reviews + download tracking -----------------------------
(() => {
  const cfg = window.LOOPZ_CONFIG || {};
  const isConfiguredUrl = (value) => /^https:\/\//i.test((value || "").trim()) && !/REPLACE_WITH/i.test(value);
  const isConfiguredValue = (value) => !!(value || "").trim() && !/REPLACE_WITH/i.test(value);
  const statsBase = isConfiguredValue(cfg.statsApiBase) ? String(cfg.statsApiBase).replace(/\/+$/, '') : '';
  const turnstileSiteKey = isConfiguredValue(cfg.turnstileSiteKey) ? String(cfg.turnstileSiteKey) : '';
  const api = (p) => statsBase + p;

  async function postJson(url, body) {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.ok === false) {
      const err = new Error(data.error || ('http_' + resp.status));
      err.payload = data;
      err.status = resp.status;
      throw err;
    }
    return data;
  }

  function trackDownloadEvent(action) {
    if (!statsBase) return;
    const payload = JSON.stringify({ source: 'official_website', action, target: `loopz_apk_${cfg.version || 'unknown'}` });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(api('/v1/download-events'), blob);
        return;
      }
    } catch {}
    try { fetch(api('/v1/download-events'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }); } catch {}
  }

  // Upgrade download buttons to tracked redirect when stats backend is configured.
  document.querySelectorAll('[data-download-btn]').forEach((btn) => {
    if (!statsBase || !isConfiguredUrl(cfg.apkUrl)) return;
    // Use tracked redirect for "request" counting; worker redirects to OFFICIAL_APK_URL.
    btn.href = api('/v1/download/official-apk?target=' + encodeURIComponent('loopz_apk_' + (cfg.version || 'unknown')));
    btn.addEventListener('click', () => { trackDownloadEvent('click'); }, { capture: true });
  });

  // Reviews UI
  const reviewsList = document.getElementById('reviews-list');
  const reviewsEmpty = document.getElementById('reviews-empty');
  const reviewsAvg = document.getElementById('reviews-avg');
  const reviewsAvgStars = document.getElementById('reviews-avg-stars');
  const reviewsCount = document.getElementById('reviews-count');
  const reviewsDist = document.getElementById('reviews-dist');
  const loadMoreBtn = document.getElementById('reviews-load-more');
  const sortSel = document.getElementById('reviews-sort');
  const form = document.getElementById('review-form');
  const statusEl = document.getElementById('review-form-status');
  const submitBtn = document.getElementById('review-submit-btn');
  const bodyEl = document.getElementById('review-body');
  const bodyCount = document.getElementById('review-body-count');
  const ratingInput = document.getElementById('review-rating');

  function starsText(n) {
    const r = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    return '★'.repeat(r) + '☆'.repeat(5 - r);
  }
  function fmtDate(ts) {
    if (!ts) return '';
    try { return new Date(Number(ts)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return ''; }
  }
  function categoryLabel(v) {
    const map = { overall: 'Overall experience', download_performance: 'Download performance', design_usability: 'Design and usability', features: 'Features', bugs: 'Bugs and problems', suggestions: 'Suggestions' };
    return map[v] || 'Review';
  }

  function renderSummary(summary) {
    if (!summary) return;
    const total = Number(summary.total_published || 0);
    const avg = summary.average_rating;
    if (reviewsAvg) reviewsAvg.textContent = avg == null ? '—' : Number(avg).toFixed(1);
    if (reviewsAvgStars) {
      const rounded = avg == null ? 0 : Math.round(avg);
      reviewsAvgStars.textContent = '';
      for (let i = 1; i <= 5; i++) {
        const span = document.createElement('span');
        span.textContent = '★';
        if (i > rounded) span.className = 'muted-star';
        reviewsAvgStars.appendChild(span);
      }
    }
    if (reviewsCount) reviewsCount.textContent = total === 0 ? 'No published reviews yet.' : `${total} published review${total === 1 ? '' : 's'}`;
    if (reviewsDist) {
      const dist = summary.distribution || {};
      const rows = reviewsDist.querySelectorAll('.dist-row');
      const values = [5,4,3,2,1];
      rows.forEach((row, idx) => {
        const star = values[idx];
        const count = Number(dist[star] || 0);
        const pct = total > 0 ? (count / total) * 100 : 0;
        const bar = row.querySelector('.dist-bar i');
        const n = row.querySelector('.dist-n');
        if (bar) bar.style.width = pct.toFixed(1) + '%';
        if (n) n.textContent = String(count);
      });
    }
  }

  function renderReviewCard(r) {
    const card = document.createElement('article');
    card.className = 'review-card';
    const head = document.createElement('div'); head.className = 'review-card-head';
    const left = document.createElement('div');
    const author = document.createElement('div'); author.className = 'review-author'; author.textContent = r.display_name || 'Anonymous';
    const meta = document.createElement('div'); meta.className = 'review-meta';
    const cat = document.createElement('span'); cat.textContent = categoryLabel(r.category);
    const date = document.createElement('span'); date.textContent = fmtDate(r.published_at);
    meta.appendChild(cat);
    if (date.textContent) { const sep = document.createElement('span'); sep.textContent = '•'; meta.appendChild(sep); meta.appendChild(date); }
    left.appendChild(author); left.appendChild(meta);
    const stars = document.createElement('div'); stars.className = 'review-stars'; stars.setAttribute('aria-label', `${r.rating} out of 5 stars`); stars.textContent = starsText(r.rating);
    head.appendChild(left); head.appendChild(stars);
    const body = document.createElement('p'); body.className = 'review-body'; body.textContent = r.body || '';
    const actions = document.createElement('div'); actions.className = 'review-actions';
    const report = document.createElement('button'); report.type = 'button'; report.className = 'review-report-btn'; report.textContent = 'Report';
    report.addEventListener('click', () => reportReview(r.id, report));
    actions.appendChild(report);
    card.appendChild(head); card.appendChild(body); card.appendChild(actions);
    return card;
  }

  async function reportReview(id, btn) {
    if (!statsBase) return;
    const reason = window.prompt('Why are you reporting this review? (spam, abuse, off-topic, personal info, other)', 'spam');
    if (reason === null) return;
    btn.disabled = true;
    try {
      await postJson(api('/v1/reviews/report'), { review_id: id, reason: String(reason).slice(0, 80) });
      btn.textContent = 'Reported';
    } catch (e) {
      btn.disabled = false;
      window.alert('Could not report this review right now. Please try again later.');
    }
  }

  let reviewsOffset = 0;
  let reviewsSort = 'newest';

  async function loadReviews(reset) {
    if (!reviewsList) return;
    if (!statsBase) {
      if (reviewsEmpty) { reviewsEmpty.style.display = ''; const p = reviewsEmpty.querySelector('p'); if (p) p.textContent = 'Reviews will appear here once the LOOPZ community backend is configured.'; }
      return;
    }
    if (reset) { reviewsOffset = 0; reviewsList.querySelectorAll('.review-card').forEach(n => n.remove()); }
    try {
      const resp = await fetch(api('/v1/reviews?limit=10&offset=' + reviewsOffset + '&sort=' + encodeURIComponent(reviewsSort)));
      const data = await resp.json();
      if (!resp.ok || !data.ok) throw new Error(data.error || 'load_failed');
      renderSummary(data.summary);
      const items = Array.isArray(data.reviews) ? data.reviews : [];
      if (reset && items.length === 0) {
        if (reviewsEmpty) reviewsEmpty.style.display = '';
      } else {
        if (reviewsEmpty) reviewsEmpty.style.display = 'none';
      }
      for (const r of items) reviewsList.appendChild(renderReviewCard(r));
      reviewsOffset = (data.paging && data.paging.next_offset != null) ? data.paging.next_offset : (reviewsOffset + items.length);
      const hasMore = !!(data.paging && data.paging.next_offset != null);
      if (loadMoreBtn) loadMoreBtn.style.display = hasMore ? '' : 'none';
    } catch (e) {
      if (reviewsEmpty) {
        reviewsEmpty.style.display = '';
        const p = reviewsEmpty.querySelector('p');
        if (p) p.textContent = 'Could not load community reviews right now.';
      }
      if (loadMoreBtn) loadMoreBtn.style.display = 'none';
    }
  }

  if (sortSel) sortSel.addEventListener('change', () => { reviewsSort = sortSel.value; loadReviews(true); });
  if (loadMoreBtn) loadMoreBtn.addEventListener('click', () => loadReviews(false));

  // Star picker
  const starButtons = Array.from(document.querySelectorAll('#star-picker [data-star]'));
  function setRating(v) {
    const n = Number(v) || 0;
    if (ratingInput) ratingInput.value = n ? String(n) : '';
    starButtons.forEach(btn => {
      const s = Number(btn.getAttribute('data-star'));
      const on = s <= n;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', s === n ? 'true' : 'false');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('tabindex', (n === 0 ? s === 1 : s === n) ? '0' : '-1');
    });
  }
  starButtons.forEach(btn => {
    btn.addEventListener('click', () => setRating(btn.getAttribute('data-star')));
    btn.addEventListener('keydown', (e) => {
      const current = Number(ratingInput?.value || 0) || 0;
      let next = current;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { next = Math.min(5, (current || 0) + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { next = Math.max(1, (current || 1) - 1); e.preventDefault(); }
      else if (e.key === 'Home') { next = 1; e.preventDefault(); }
      else if (e.key === 'End') { next = 5; e.preventDefault(); }
      else return;
      setRating(next);
      const target = starButtons.find(b => Number(b.getAttribute('data-star')) === next);
      if (target) target.focus();
    });
  });
  setRating(0);

  if (bodyEl && bodyCount) {
    const updateCount = () => { bodyCount.textContent = `${bodyEl.value.length} / 800`; };
    bodyEl.addEventListener('input', updateCount);
    bodyEl.addEventListener('change', updateCount);
    updateCount();
  }

  // Turnstile (optional)
  let turnstileWidgetId = null;
  let turnstileToken = null;
  function renderTurnstile() {
    if (!turnstileSiteKey) return;
    const container = document.getElementById('turnstile-container');
    if (!container) return;
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!window.turnstile) return;
      turnstileWidgetId = window.turnstile.render(container, {
        sitekey: turnstileSiteKey,
        theme: 'dark',
        callback: (token) => { turnstileToken = token; },
        'expired-callback': () => { turnstileToken = null; },
        'error-callback': () => { turnstileToken = null; },
      });
    };
    document.head.appendChild(script);
  }
  renderTurnstile();

  function showFormStatus(msg, ok) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'form-status ' + (ok ? 'ok' : 'err');
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!statsBase) { showFormStatus('Reviews are not available yet (backend not configured).', false); return; }
      const display_name = String(document.getElementById('review-name')?.value || '').trim();
      const rating = Number(ratingInput?.value || 0);
      const category = String(document.getElementById('review-category')?.value || 'overall');
      const body = String(bodyEl?.value || '').trim();
      if (display_name.length < 2) return showFormStatus('Please enter a display name (at least 2 characters).', false);
      if (!(rating >= 1 && rating <= 5)) return showFormStatus('Please select a rating from 1 to 5 stars.', false);
      if (body.length < 10) return showFormStatus('Please write a review (at least 10 characters).', false);
      if (body.length > 800) return showFormStatus('Review is too long (max 800 characters).', false);
      if (turnstileSiteKey && !turnstileToken) return showFormStatus('Please complete the verification check.', false);

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Submitting...'; }
      try {
        await postJson(api('/v1/reviews'), { display_name, rating, category, body, turnstileToken, app_version: cfg.version || null });
        form.reset();
        setRating(0);
        if (bodyCount) bodyCount.textContent = '0 / 800';
        if (window.turnstile && turnstileWidgetId !== null) { window.turnstile.reset(turnstileWidgetId); turnstileToken = null; }
        showFormStatus('Thank you! Your review was submitted and is pending moderation.', true);
      } catch (err) {
        const code = err && err.message ? err.message : 'error';
        const map = {
          invalid_name: 'Please enter a valid display name.',
          invalid_rating: 'Please select a rating from 1 to 5.',
          invalid_body: 'Please write a review (10-800 characters).',
          invalid_category: 'Please select a valid category.',
          duplicate_submission: 'You already submitted a review recently. Please wait before submitting again.',
          rate_limited: 'Too many requests. Please try again in a minute.',
          turnstile_failed: 'Verification failed. Please try again.',
        };
        showFormStatus(map[code] || 'Could not submit your review right now. Please try again later.', false);
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Submit review'; }
      }
    });
  }

  // Initial load
  loadReviews(true);
})();

