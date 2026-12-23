(() => {
  const cfg = window.LOOPZ_CONFIG || {};
  const base = (cfg.statsApiBase && !/REPLACE_WITH/i.test(cfg.statsApiBase)) ? String(cfg.statsApiBase).replace(/\/+$/, '') : '';
  const TOKEN_KEY = 'loopz_owner_token';
  const EXP_KEY = 'loopz_owner_exp';

  const $ = (id) => document.getElementById(id);
  const loginView = $('login-view');
  const dashView = $('dash-view');
  const loginForm = $('login-form');
  const loginStatus = $('login-status');
  const dashMeta = $('dash-meta');

  function setLoginStatus(msg, ok) { if (loginStatus) { loginStatus.textContent = msg; loginStatus.className = 'form-status ' + (ok ? 'ok' : 'err'); } }
  function getToken() { const t = sessionStorage.getItem(TOKEN_KEY); const exp = Number(sessionStorage.getItem(EXP_KEY) || 0); if (!t) return null; if (exp && Date.now() > exp) { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(EXP_KEY); return null; } return t; }
  function setToken(token, exp) { sessionStorage.setItem(TOKEN_KEY, token); sessionStorage.setItem(EXP_KEY, String(exp || 0)); }
  function clearToken() { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(EXP_KEY); }

  async function api(path, opts = {}) {
    if (!base) throw new Error('backend_not_configured');
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const resp = await fetch(base + path, Object.assign({}, opts, { headers }));
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401) { clearToken(); showLogin(); throw new Error('unauthorized'); }
    if (!resp.ok || data.ok === false) throw new Error(data.error || ('http_' + resp.status));
    return data;
  }

  function showLogin() { loginView.classList.remove('hidden'); dashView.classList.add('hidden'); }
  function showDash() { loginView.classList.add('hidden'); dashView.classList.remove('hidden'); }

  function fmtNum(v) { return v == null ? '—' : Number(v).toLocaleString(); }
  function fmtPct(v) { return v == null ? '—' : (Number(v) * 100).toFixed(1) + '%'; }
  function fmtDate(ts) { if (!ts) return '—'; try { return new Date(Number(ts)).toLocaleString(); } catch { return '—'; } }
  function esc(s) { return String(s ?? ''); }
  function el(tag, attrs, children) { const n = document.createElement(tag); for (const [k,v] of Object.entries(attrs||{})) { if (k==='class') n.className=v; else if (k==='text') n.textContent=v; else n.setAttribute(k,v); } for (const c of (children||[])) n.appendChild(c); return n; }

  function card(title, value, sub) {
    const d = el('div', {class:'owner-card'});
    d.appendChild(el('h3',{text:title}));
    d.appendChild(el('div',{class:'val',text:value}));
    if (sub) d.appendChild(el('div',{class:'sub',text:sub}));
    return d;
  }

  function renderStats(data) {
    const t = data.totals || {};
    const cards = $('stats-cards');
    cards.innerHTML = '';
    const items = [
      ['Actual first launches', fmtNum(t.actual_first_launches?.value), 'Anonymous first-open installs (not store clicks).'],
      ['Active installations', fmtNum(t.active_installations?.value), 'Unique anonymous install records.'],
      ['DAU (today UTC)', fmtNum(t.daily_active_installations?.value), 'Unique installs active today.'],
      ['WAU / MAU', `${fmtNum(t.weekly_active_installations?.value)} / ${fmtNum(t.monthly_active_installations?.value)}`, 'Unique installs active in last 7 / 30 days.'],
      ['Online now (est.)', fmtNum(t.approximate_online_now?.value), 'Heartbeat in last 5 minutes (estimate).'],
      ['New / returning today', `${fmtNum(t.new_installations_today?.value)} / ${fmtNum(t.returning_installations_today?.value)}`, 'Based on first seen vs activity.'],
      ['Video downloads (ok)', fmtNum(t.successful_video_downloads?.value), `Attempts: ${fmtNum(t.download_attempts?.value)} | Success: ${fmtPct(t.download_success_rate?.value)}`],
      ['Failed / cancelled', `${fmtNum(t.failed_downloads?.value)} / ${fmtNum(t.cancelled_downloads?.value)}`, `Sessions total: ${fmtNum(t.sessions_total?.value)}`],
      ['Store-reported total', fmtNum(t.store_reported_downloads?.total), 'Manual store dashboard figures (separate).'],
      ['D1 / D7 retention', `${fmtPct(data.retention?.d1?.rate)} / ${fmtPct(data.retention?.d7?.rate)}`, 'Approx. returning installs (UTC).'],
    ];
    for (const [a,b,c] of items) cards.appendChild(card(a,b,c));

    dashMeta.textContent = `Generated ${fmtDate(data.generated_at)} · Range ${data.range?.from || ''} to ${data.range?.to || ''}. Online/retention are estimates.`;

    // DAU chart
    const dau = $('chart-dau'); dau.innerHTML = '';
    const series = (data.daily_series || []).slice(-14);
    const maxDau = Math.max(1, ...series.map(x => Number(x.active_installations||0)));
    for (const d of series) {
      const row = el('div',{class:'bar-row'});
      row.appendChild(el('div',{text:d.day.slice(5)}));
      const track = el('div',{class:'bar-track'}); const fill = el('div',{class:'bar-fill'}); fill.style.width = ((Number(d.active_installations||0)/maxDau)*100)+'%'; track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('div',{text:String(d.active_installations||0)}));
      dau.appendChild(row);
    }
    if (!series.length) dau.appendChild(el('div',{class:'muted',text:'No data yet.'}));

    // downloads chart
    const dl = $('chart-downloads'); dl.innerHTML = '';
    const maxDl = Math.max(1, ...series.map(x => Number(x.successful_downloads||0)+Number(x.failed_downloads||0)+Number(x.cancelled_downloads||0)));
    for (const d of series) {
      const total = Number(d.successful_downloads||0)+Number(d.failed_downloads||0)+Number(d.cancelled_downloads||0);
      const row = el('div',{class:'bar-row'});
      row.appendChild(el('div',{text:d.day.slice(5)}));
      const track = el('div',{class:'bar-track'}); const fill = el('div',{class:'bar-fill'}); fill.style.width = ((total/maxDl)*100)+'%'; track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('div',{text:`${d.successful_downloads||0}/${total}`}));
      dl.appendChild(row);
    }
    if (!series.length) dl.appendChild(el('div',{class:'muted',text:'No data yet.'}));

    renderSources(data);
    renderBreakdowns(data);
    renderReviewSummary(data.reviews);
    renderStoreReports(data.store_reports || []);
  }

  function renderSources(data) {
    const box = $('download-sources'); box.innerHTML = '';
    const totals = data.website_downloads?.totals || [];
    const map = {};
    for (const r of totals) { map[`${r.source}:${r.action}`] = Number(r.value||0); }
    const rows = [
      ['Official website APK clicks', map['official_website:click'] || 0],
      ['Official website APK requests (tracked redirect)', map['official_website:request'] || 0],
      ['Official website completed transfers', map['official_website:completed'] || 0],
    ];
    const table = el('table',{class:'owner-table'});
    table.innerHTML = '<thead><tr><th>Source / metric</th><th>Count</th></tr></thead>';
    const tb = el('tbody');
    for (const [k,v] of rows) { const tr=el('tr'); tr.appendChild(el('td',{text:k})); tr.appendChild(el('td',{text:String(v)})); tb.appendChild(tr); }
    table.appendChild(tb); box.appendChild(table);

    const gh = data.github_releases;
    const ghBox = el('div',{style:'margin-top:1rem;'});
    ghBox.appendChild(el('h4',{text:'GitHub release downloads (API)', style:'margin:.2rem 0 .5rem;'}));
    if (gh && gh.ok) {
      ghBox.appendChild(el('div',{class:'muted',text:`Repo: ${gh.repo} · Total asset downloads: ${gh.total_downloads}` , style:'font-size:.82rem;margin-bottom:.5rem;'}));
      const t2 = el('table',{class:'owner-table'}); t2.innerHTML='<thead><tr><th>Release</th><th>Asset downloads</th></tr></thead>';
      const tb2 = el('tbody');
      for (const rel of (gh.releases||[])) { const tr=el('tr'); tr.appendChild(el('td',{text: rel.tag || rel.name || '—'})); tr.appendChild(el('td',{text:String(rel.total_downloads||0)})); tb2.appendChild(tr); }
      t2.appendChild(tb2); ghBox.appendChild(t2);
    } else {
      ghBox.appendChild(el('div',{class:'muted',text:`GitHub API unavailable: ${gh?.error || 'unknown'}`, style:'font-size:.82rem;'}));
    }
    box.appendChild(ghBox);
    box.appendChild(el('p',{class:'muted',text:data.website_downloads?.note || '', style:'font-size:.78rem;margin-top:.75rem;'}));
  }

  function renderBreakdowns(data) {
    const box = $('breakdowns'); box.innerHTML = '';
    const sections = [
      ['Platform (download events)', (data.platform_breakdown||[]).map(r => [`${r.platform}`, `${r.completed} ok / ${r.started} started / ${r.failed} fail / ${r.cancelled} cancel`])],
      ['Countries (install records)', (data.countries||[]).slice(0,10).map(r => [r.country, String(r.installations)])],
      ['App versions', (data.versions||[]).slice(0,10).map(r => [`${r.app_version} (${r.app_version_code})`, String(r.installations)])],
    ];
    for (const [title, rows] of sections) {
      box.appendChild(el('h4',{text:title, style:'margin:1rem 0 .4rem;'}));
      const t = el('table',{class:'owner-table'}); t.innerHTML='<thead><tr><th>Name</th><th>Value</th></tr></thead>';
      const tb = el('tbody');
      if (!rows.length) { const tr=el('tr'); const td=el('td',{text:'No data yet.'}); td.colSpan=2; tr.appendChild(td); tb.appendChild(tr); }
      for (const [k,v] of rows) { const tr=el('tr'); tr.appendChild(el('td',{text:k})); tr.appendChild(el('td',{text:v})); tb.appendChild(tr); }
      t.appendChild(tb); box.appendChild(t);
    }
  }

  function renderReviewSummary(summary) {
    const box = $('review-cards'); box.innerHTML = '';
    if (!summary) return;
    const pub = summary.public || {};
    const by = summary.by_status || {};
    const items = [
      ['Published reviews', fmtNum(pub.total_published), 'Visible on the public website.'],
      ['Average rating', pub.average_rating == null ? '—' : String(pub.average_rating), 'Approved reviews only.'],
      ['Pending reviews', fmtNum(by.pending), 'Need moderation.'],
      ['Rejected / removed', `${fmtNum(by.rejected)} / ${fmtNum(by.removed)}`, `Total submissions: ${fmtNum(summary.total_submitted)}`],
      ['Reports', fmtNum(summary.total_reports), 'User-submitted review reports.'],
    ];
    for (const [a,b,c] of items) box.appendChild(card(a,b,c));
  }

  async function loadReviewsAdmin() {
    const status = $('review-filter-status').value;
    const q = $('review-filter-q').value.trim();
    const data = await api('/v1/owner/reviews?status=' + encodeURIComponent(status) + '&q=' + encodeURIComponent(q) + '&limit=50');
    const box = $('reviews-admin-list'); box.innerHTML = '';
    const list = data.reviews || [];
    if (!list.length) { box.appendChild(el('div',{class:'muted',text:'No reviews found for this filter.'})); return; }
    const table = el('table',{class:'owner-table'});
    table.innerHTML = '<thead><tr><th>When</th><th>Name</th><th>Rating</th><th>Category</th><th>Status</th><th>Review</th><th>Actions</th></tr></thead>';
    const tb = el('tbody');
    for (const r of list) {
      const tr = el('tr');
      tr.appendChild(el('td',{text: new Date(r.created_at).toLocaleString()}));
      tr.appendChild(el('td',{text: r.display_name || ''}));
      tr.appendChild(el('td',{text: '★'.repeat(r.rating) + '☆'.repeat(5-r.rating)}));
      tr.appendChild(el('td',{text: r.category || ''}));
      const st = el('td'); const pill = el('span',{class:'pill ' + (r.status==='approved'?'ok':r.status==='pending'?'warn':r.status==='rejected'||r.status==='removed'?'bad':''), text:r.status}); st.appendChild(pill);
      if (r.report_count) { st.appendChild(document.createTextNode(' ')); st.appendChild(el('span',{class:'pill bad',text:`${r.report_count} reports`})); }
      tr.appendChild(st);
      const bodyTd = el('td'); bodyTd.style.maxWidth='420px'; bodyTd.style.whiteSpace='pre-wrap'; bodyTd.textContent = r.body || ''; tr.appendChild(bodyTd);
      const actions = el('td'); const wrap = el('div',{class:'owner-actions'});
      const addBtn = (label, action, cls) => { const b = el('button',{class:'btn-sm '+(cls||''), type:'button', text:label}); b.addEventListener('click', () => moderateReview(r.id, action)); wrap.appendChild(b); };
      if (r.status !== 'approved') addBtn('Approve','approve','good');
      if (r.status !== 'rejected') addBtn('Reject','reject','');
      if (r.status !== 'removed') addBtn('Remove','remove','danger');
      if (r.status !== 'pending') addBtn('Set pending','pending','');
      actions.appendChild(wrap); tr.appendChild(actions);
      tb.appendChild(tr);
    }
    table.appendChild(tb); box.appendChild(table);
  }

  async function moderateReview(id, action) {
    try {
      await api('/v1/owner/reviews/moderate', { method:'POST', body: JSON.stringify({ id, action }) });
      await loadReviewsAdmin();
      await refresh(); // update summary cards
    } catch (e) { alert('Moderation failed: ' + e.message); }
  }

  async function renderStoreReports(reports) {
    // Re-fetch full list from endpoint for freshness
    let list = reports;
    try { const data = await api('/v1/owner/store-reports'); list = data.reports || list; } catch {}
    const box = $('store-reports-list'); box.innerHTML = '';
    if (!list.length) { box.appendChild(el('div',{class:'muted',text:'No store reports yet.'})); return; }
    const table = el('table',{class:'owner-table'});
    table.innerHTML = '<thead><tr><th>Date</th><th>Store</th><th>Reported downloads</th><th>Notes</th><th>Action</th></tr></thead>';
    const tb = el('tbody');
    for (const r of list) {
      const tr = el('tr');
      tr.appendChild(el('td',{text:r.report_date||''}));
      tr.appendChild(el('td',{text:r.store||''}));
      tr.appendChild(el('td',{text:String(r.reported_downloads||0)}));
      tr.appendChild(el('td',{text:r.notes||''}));
      const td = el('td'); const b = el('button',{class:'btn-sm danger',type:'button',text:'Delete'}); b.addEventListener('click', async () => { if (!confirm('Delete this store report?')) return; await api('/v1/owner/store-reports/delete', {method:'POST', body: JSON.stringify({id:r.id})}); await refresh(); }); td.appendChild(b); tr.appendChild(td);
      tb.appendChild(tr);
    }
    table.appendChild(tb); box.appendChild(table);
  }

  async function refresh() {
    if (!base) { setLoginStatus('Backend URL is not configured in site.config.js (statsApiBase).', false); return; }
    const data = await api('/v1/owner/stats?from=' + daysAgo(29) + '&to=' + today());
    renderStats(data);
    await loadReviewsAdmin();
  }

  function today() { return new Date().toISOString().slice(0,10); }
  function daysAgo(n) { const d = new Date(); d.setUTCDate(d.getUTCDate()-n); return d.toISOString().slice(0,10); }

  // Login
  if (loginForm) loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!base) return setLoginStatus('Backend URL is not configured in site.config.js (statsApiBase).', false);
    const password = $('owner-password').value;
    const btn = $('login-btn'); btn.disabled = true; btn.textContent = 'Signing in...';
    try {
      const data = await api('/v1/owner/login', { method:'POST', body: JSON.stringify({ password }), headers: {'Content-Type':'application/json'} });
      setToken(data.token, data.expires_at);
      $('owner-password').value = '';
      showDash();
      await refresh();
    } catch (e) { setLoginStatus(e.message === 'invalid_credentials' ? 'Invalid password.' : 'Login failed: ' + e.message, false); }
    finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });

  $('logout-btn').addEventListener('click', async () => { try { await api('/v1/owner/logout', {method:'POST', body:'{}'}); } catch {} clearToken(); showLogin(); });
  $('refresh-btn').addEventListener('click', () => refresh().catch(e => alert(e.message)));
  $('reviews-reload-btn').addEventListener('click', () => loadReviewsAdmin().catch(e => alert(e.message)));

  $('store-report-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      store: $('sr-store').value,
      report_date: $('sr-date').value,
      reported_downloads: Number($('sr-count').value || 0),
      notes: $('sr-notes').value.trim()
    };
    try { await api('/v1/owner/store-reports', { method:'POST', body: JSON.stringify(payload) }); $('sr-notes').value=''; await refresh(); }
    catch (e) { alert('Save failed: ' + e.message); }
  });

  // Default date
  $('sr-date').value = today();

  // Boot
  if (!base) {
    setLoginStatus('Backend URL is not configured in site.config.js (statsApiBase). Set it after deploying the Cloudflare Worker.', false);
  }
  if (getToken()) { showDash(); refresh().catch(() => showLogin()); } else { showLogin(); }
})();
