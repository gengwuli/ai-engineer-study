(function () {
  const STORAGE_KEY = 'ai_engineer_study_state_v2';
  const defaultState = {
    theme: 'light',
    fontScale: 1,
    doneTopics: {},
    starredTopics: {},
    doneCards: {},
    done200: {},
    checklist: {}
  };

  let state = { ...defaultState };
  try {
    const prev = JSON.parse(localStorage.getItem('ai_engineer_study_state_v1') || '{}');
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state = { ...defaultState, ...prev, ...saved, theme: saved.theme || 'light' };
  } catch (_) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  // Navigation state
  let currentTab = 'learn';
  let activeModuleId = null;
  let activeTopicId = null;
  let readMode = 'full'; // 'full' | 'quick'
  let quizMode = 'flashcards'; // 'flashcards' | 'q200'
  let fcCategory = '全部';
  let fcIndex = 0;
  let fcRevealed = false;
  let q200Chapter = '全部';
  let searchQuery = '';

  const appEl = document.getElementById('app');
  const headerTitle = document.getElementById('headerTitle');
  const themeBtn = document.getElementById('themeBtn');
  const fontBtn = document.getElementById('fontBtn');

  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--font-scale', state.fontScale);
    themeBtn.textContent = state.theme === 'dark' ? '☀️' : '🌙';
  }
  applyPrefs();

  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyPrefs();
  });

  const fontScales = [0.92, 1, 1.12, 1.24];
  fontBtn.addEventListener('click', () => {
    const idx = fontScales.indexOf(state.fontScale);
    state.fontScale = fontScales[(idx + 1) % fontScales.length];
    saveState();
    applyPrefs();
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.tab;
      if (currentTab === 'learn') {
        activeModuleId = null;
        activeTopicId = null;
      }
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  function getModules() {
    return window.AI_MODULES || [];
  }

  function getAllTopics() {
    const list = [];
    getModules().forEach((m) => {
      m.topics.forEach((t) => list.push({ ...t, moduleId: m.id, moduleTitle: m.title, moduleIcon: m.icon }));
    });
    return list;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function render() {
    if (currentTab === 'learn') {
      if (activeTopicId && activeModuleId) {
        renderTopicReader(activeModuleId, activeTopicId);
      } else if (activeModuleId) {
        renderModuleDetail(activeModuleId);
      } else {
        renderHome();
      }
    } else if (currentTab === 'quiz') {
      renderQuiz();
    } else if (currentTab === 'search') {
      renderSearch();
    } else if (currentTab === 'profile') {
      renderProfile();
    }
  }

  function renderHome() {
    headerTitle.textContent = 'AI 工程师随身宝典';
    const modules = getModules();
    const allTopics = getAllTopics();
    const doneCount = allTopics.filter((t) => state.doneTopics[t.id]).length;
    const pct = allTopics.length ? Math.round((doneCount / allTopics.length) * 100) : 0;
    const fcCount = (window.AI_FLASHCARDS || []).length;
    const q200Count = (window.INTERVIEW_200 || []).length;

    let html = `
      <div class="hero-card">
        <div class="hero-top">
          <div>
            <div style="font-weight:750;font-size:1rem;">总体复习进度</div>
            <div style="font-size:0.8rem;color:var(--text-muted);">已融合 3 本神书 + 12 份 AI Infra 专题 + 飞书 Agent 专栏</div>
          </div>
          <div class="hero-pct">${pct}%</div>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="hero-stats">
          <span>📖 专题 ${doneCount}/${allTopics.length}</span>
          <span>🃏 精讲闪卡 ${fcCount} 题</span>
          <span>🔥 面试题库 ${q200Count} 问</span>
        </div>
      </div>
      <div class="module-grid">
    `;

    modules.forEach((m) => {
      const mDone = m.topics.filter((t) => state.doneTopics[t.id]).length;
      const mPct = m.topics.length ? Math.round((mDone / m.topics.length) * 100) : 0;
      html += `
        <div class="module-card" data-mod="${m.id}">
          <div class="module-header">
            <div style="display:flex;gap:10px;align-items:flex-start;">
              <div class="module-icon">${m.icon}</div>
              <div>
                <div class="module-title">${escapeHtml(m.title)}</div>
                <p class="module-desc">${escapeHtml(m.desc)}</p>
              </div>
            </div>
            <span class="tag ${mPct === 100 ? 'green' : ''}">${mDone}/${m.topics.length}</span>
          </div>
          <div class="module-meta">
            <div class="tag-row">
              ${(m.tags || []).map((tg) => `<span class="tag">${escapeHtml(tg)}</span>`).join('')}
            </div>
          </div>
        </div>
      `;
    });

    html += `</div>`;
    appEl.innerHTML = html;

    appEl.querySelectorAll('.module-card').forEach((card) => {
      card.addEventListener('click', () => {
        activeModuleId = card.dataset.mod;
        activeTopicId = null;
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });
  }

  function renderMindmap(mm) {
    if (!mm) return '';
    const colors = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#60a5fa'];
    return `
      <div class="mindmap-card">
        <div class="mindmap-title">
          <span>🗺️ 本模块思维导图（点击分支可展开/收起）</span>
        </div>
        <div class="mm-root">${escapeHtml(mm.root)}</div>
        <ul class="mm-tree">
          ${mm.branches.map((b, bi) => `
            <li class="mm-branch">
              <button class="mm-node-btn" data-mm-toggle="${bi}">
                <span class="mm-dot" style="background:${colors[bi % colors.length]}"></span>
                <span>${escapeHtml(b.title)}</span>
                <span style="font-size:0.72rem;color:var(--text-muted);">(${b.items.length})</span>
              </button>
              <ul class="mm-leaves" data-mm-list="${bi}">
                ${b.items.map((it) => `<li class="mm-leaf">${it}</li>`).join('')}
              </ul>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  }

  // Lightbox setup (supports zooming crisp SVGs!)
  const lightbox = document.getElementById('lightbox');
  const lightboxStage = document.getElementById('lightboxStage');
  const lbZoomBtn = document.getElementById('lbZoomBtn');
  const lbCloseBtn = document.getElementById('lbCloseBtn');

  if (lbCloseBtn && lightbox) {
    lbCloseBtn.addEventListener('click', () => {
      lightbox.classList.remove('open');
      if (lightboxStage) lightboxStage.classList.remove('zoomed');
      if (lbZoomBtn) lbZoomBtn.textContent = '🔍 放大 1.6x';
    });
  }
  if (lbZoomBtn && lightboxStage) {
    lbZoomBtn.addEventListener('click', () => {
      const z = lightboxStage.classList.toggle('zoomed');
      lbZoomBtn.textContent = z ? '🔎 还原大小' : '🔍 放大 1.6x';
    });
  }

  function bindArticleInteractions() {
    appEl.querySelectorAll('.svg-box').forEach((box) => {
      box.addEventListener('click', () => {
        const svg = box.querySelector('svg');
        if (svg && lightbox && lightboxStage) {
          lightboxStage.innerHTML = svg.outerHTML;
          lightboxStage.classList.remove('zoomed');
          if (lbZoomBtn) lbZoomBtn.textContent = '🔍 放大 1.6x';
          lightbox.classList.add('open');
        }
      });
    });
    appEl.querySelectorAll('[data-mm-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = appEl.querySelector(`[data-mm-list="${btn.dataset.mmToggle}"]`);
        if (list) list.classList.toggle('collapsed');
      });
    });
  }

  function renderModuleDetail(modId) {
    const mod = getModules().find((m) => m.id === modId);
    if (!mod) return renderHome();
    headerTitle.textContent = mod.title;

    let html = `
      <div class="back-bar">
        <button class="back-btn" id="backHome">← 返回全部模块</button>
      </div>
      <div class="hero-card" style="padding:13px 15px;">
        <div style="font-weight:750;margin-bottom:4px;">${mod.icon} ${escapeHtml(mod.title)}</div>
        <div style="font-size:0.84rem;color:var(--text-muted);">${escapeHtml(mod.desc)}</div>
      </div>
      ${renderMindmap(mod.mindmap)}
    `;

    mod.topics.forEach((t, idx) => {
      const done = !!state.doneTopics[t.id];
      const starred = !!state.starredTopics[t.id];
      const hasDeep = !!t.deepHtml;
      html += `
        <div class="topic-item ${done ? 'done' : ''}" data-topic="${t.id}">
          <div>
            <div class="topic-item-title">${idx + 1}. ${escapeHtml(t.title)}</div>
            <div class="topic-item-sub">${escapeHtml(t.subtitle || '')} · 约 ${t.readMin || 5} 分钟 ${hasDeep ? '· <b style="color:var(--accent);">🔬 含精读</b>' : ''}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
            ${starred ? '<span>⭐</span>' : ''}
            <span class="tag ${done ? 'green' : ''}">${done ? '已掌握' : '去学习'}</span>
          </div>
        </div>
      `;
    });

    appEl.innerHTML = html;
    bindArticleInteractions();
    document.getElementById('backHome').addEventListener('click', () => {
      activeModuleId = null;
      render();
    });
    appEl.querySelectorAll('.topic-item').forEach((el) => {
      el.addEventListener('click', () => {
        activeTopicId = el.dataset.topic;
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });
  }

  function renderTopicReader(modId, topicId) {
    const mod = getModules().find((m) => m.id === modId);
    if (!mod) return renderHome();
    const idx = mod.topics.findIndex((t) => t.id === topicId);
    const topic = mod.topics[idx];
    if (!topic) return renderModuleDetail(modId);

    headerTitle.textContent = mod.title;
    const done = !!state.doneTopics[topic.id];
    const starred = !!state.starredTopics[topic.id];
    const prev = idx > 0 ? mod.topics[idx - 1] : null;
    const next = idx < mod.topics.length - 1 ? mod.topics[idx + 1] : null;

    const hasDeep = !!topic.deepHtml;
    const modeSwitchHtml = hasDeep ? `
      <div class="mode-bar">
        <button class="mode-btn ${readMode === 'full' ? 'active' : ''}" id="modeFull">🔬 完整精读（速通 + 深度推导）</button>
        <button class="mode-btn ${readMode === 'quick' ? 'active' : ''}" id="modeQuick">⚡ 仅看 3 分钟速通</button>
      </div>
    ` : '';

    const deepBlockHtml = (hasDeep && readMode === 'full') ? `
      <div class="deep-section">
        <div class="deep-badge">🔬 深度精讲 · 底层原理 / 推导 / 实战代码 / 避坑</div>
        ${topic.deepHtml}
      </div>
    ` : (hasDeep ? `<button class="pill-btn" id="expandDeepBtn" style="margin-top:14px;width:100%;background:var(--accent-soft);border-color:var(--accent);color:var(--accent);">🔬 展开本节深度精讲（公式推导 + 代码 + 工程避坑）</button>` : '');

    appEl.innerHTML = `
      <div class="back-bar">
        <button class="back-btn" id="backMod">← ${escapeHtml(mod.title)}</button>
      </div>
      <article class="article-card">
        <div class="article-header">
          <h2 class="article-title">${escapeHtml(topic.title)}</h2>
          <div class="article-source">主题域：${escapeHtml(topic.source || 'AI 工程核心')} · 预计精读 ${topic.readMin || 6} 分钟</div>
          <div class="article-actions">
            <button class="pill-btn ${done ? 'active-done' : ''}" id="toggleDone">${done ? '✅ 已掌握' : '⬜ 标记已掌握'}</button>
            <button class="pill-btn ${starred ? 'active-star' : ''}" id="toggleStar">${starred ? '⭐ 已收藏重点' : '☆ 收藏复习'}</button>
          </div>
          ${modeSwitchHtml}
        </div>
        <div class="article-body">${topic.html}${deepBlockHtml}</div>
      </article>
      <div class="nav-footer">
        ${prev ? `<button class="pill-btn" id="prevBtn">← 上一节</button>` : '<div style="flex:1"></div>'}
        ${next ? `<button class="pill-btn" style="background:var(--accent-soft);border-color:var(--accent);color:var(--accent);" id="nextBtn">下一节 →</button>` : '<div style="flex:1"></div>'}
      </div>
    `;

    document.getElementById('backMod').addEventListener('click', () => {
      activeTopicId = null;
      render();
    });
    if (document.getElementById('modeFull')) {
      document.getElementById('modeFull').addEventListener('click', () => { readMode = 'full'; render(); });
    }
    if (document.getElementById('modeQuick')) {
      document.getElementById('modeQuick').addEventListener('click', () => { readMode = 'quick'; render(); });
    }
    if (document.getElementById('expandDeepBtn')) {
      document.getElementById('expandDeepBtn').addEventListener('click', () => { readMode = 'full'; render(); });
    }
    bindArticleInteractions();
    document.getElementById('toggleDone').addEventListener('click', () => {
      state.doneTopics[topic.id] = !state.doneTopics[topic.id];
      saveState();
      render();
    });
    document.getElementById('toggleStar').addEventListener('click', () => {
      state.starredTopics[topic.id] = !state.starredTopics[topic.id];
      saveState();
      render();
    });
    if (prev) {
      document.getElementById('prevBtn').addEventListener('click', () => {
        activeTopicId = prev.id;
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    }
    if (next) {
      document.getElementById('nextBtn').addEventListener('click', () => {
        activeTopicId = next.id;
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    }
  }

  function renderQuiz() {
    headerTitle.textContent = '高频面试刷题';
    let html = `
      <div class="segment">
        <button class="${quizMode === 'flashcards' ? 'active' : ''}" id="segFc">🃏 精讲闪卡（含答案）</button>
        <button class="${quizMode === 'q200' ? 'active' : ''}" id="seg200">🔥 面试 200 问</button>
      </div>
    `;

    if (quizMode === 'flashcards') {
      const allCards = window.AI_FLASHCARDS || [];
      const cats = ['全部', '未掌握', ...new Set(allCards.map((c) => c.cat))];
      const filtered = allCards.filter((c) => {
        if (fcCategory === '全部') return true;
        if (fcCategory === '未掌握') return !state.doneCards[c.id];
        return c.cat === fcCategory;
      });
      if (fcIndex >= filtered.length) fcIndex = 0;
      const card = filtered[fcIndex];
      const doneAll = allCards.filter((c) => state.doneCards[c.id]).length;

      html += `
        <div class="filter-scroll">
          ${cats.map((c) => `<button class="chip ${fcCategory === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-muted);margin-bottom:8px;">
          <span>当前筛选：${filtered.length ? fcIndex + 1 : 0} / ${filtered.length}</span>
          <span>总掌握：${doneAll} / ${allCards.length}</span>
        </div>
      `;

      if (card) {
        const isDone = !!state.doneCards[card.id];
        html += `
          <div class="flashcard" id="fcCard">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="tag">${escapeHtml(card.cat)}</span>
                <span class="tag ${isDone ? 'green' : 'amber'}">${isDone ? '✅ 已会' : '待巩固'}</span>
              </div>
              <div class="fc-q">${escapeHtml(card.q)}</div>
              ${fcRevealed ? `<div class="fc-a">${card.a}</div>` : `<div class="fc-hint">👆 点击卡片查看标准面试回答</div>`}
            </div>
            <div style="font-size:0.75rem;color:var(--text-muted);margin-top:12px;">ID: ${card.id}</div>
          </div>
          <div class="fc-controls">
            <button class="pill-btn" id="fcPrev">← 上一题</button>
            <button class="pill-btn ${isDone ? 'active-done' : ''}" id="fcMark">${isDone ? '✅ 已会（取消）' : '✔ 标记已会'}</button>
            <button class="pill-btn" style="background:var(--accent-soft);border-color:var(--accent);color:var(--accent);" id="fcNext">下一题 →</button>
          </div>
        `;
      } else {
        html += `<div class="hero-card" style="text-align:center;padding:30px;">🎉 该分类下所有闪卡都已掌握！</div>`;
      }
    } else {
      const list = window.INTERVIEW_200 || [];
      const chaps = ['全部', ...new Set(list.map((x) => x.chapter))];
      const filtered = list.filter((x) => q200Chapter === '全部' || x.chapter === q200Chapter);
      const done200Count = list.filter((x) => state.done200[x.id]).length;

      html += `
        <div class="filter-scroll">
          ${chaps.map((c) => `<button class="chip ${q200Chapter === c ? 'active' : ''}" data-chap="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
        </div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px;">
          来源：《图解大模型》附录（点击题目可勾选“已自测” · 已完成 ${done200Count}/${list.length}）
        </div>
      `;
      filtered.forEach((item) => {
        const done = !!state.done200[item.id];
        html += `
          <div class="topic-item ${done ? 'done' : ''}" data-q200="${item.id}" style="align-items:flex-start;">
            <div>
              <div style="font-size:0.75rem;color:var(--accent);font-weight:700;margin-bottom:3px;">${item.id} · ${escapeHtml(item.chapter)}</div>
              <div style="font-size:0.9rem;">${escapeHtml(item.q)}</div>
            </div>
            <span style="font-size:1.1rem;flex-shrink:0;">${done ? '✅' : '⬜'}</span>
          </div>
        `;
      });
    }

    appEl.innerHTML = html;

    document.getElementById('segFc').addEventListener('click', () => { quizMode = 'flashcards'; render(); });
    document.getElementById('seg200').addEventListener('click', () => { quizMode = 'q200'; render(); });

    appEl.querySelectorAll('[data-cat]').forEach((b) => {
      b.addEventListener('click', () => { fcCategory = b.dataset.cat; fcIndex = 0; fcRevealed = false; render(); });
    });
    appEl.querySelectorAll('[data-chap]').forEach((b) => {
      b.addEventListener('click', () => { q200Chapter = b.dataset.chap; render(); });
    });

    const fcCard = document.getElementById('fcCard');
    if (fcCard) {
      fcCard.addEventListener('click', () => { fcRevealed = !fcRevealed; render(); });
      document.getElementById('fcPrev').addEventListener('click', () => {
        fcIndex = Math.max(0, fcIndex - 1); fcRevealed = false; render();
      });
      document.getElementById('fcNext').addEventListener('click', () => {
        const allCards = window.AI_FLASHCARDS || [];
        const filtered = allCards.filter((c) => fcCategory === '全部' ? true : (fcCategory === '未掌握' ? !state.doneCards[c.id] : c.cat === fcCategory));
        fcIndex = (fcIndex + 1) % Math.max(1, filtered.length);
        fcRevealed = false; render();
      });
      document.getElementById('fcMark').addEventListener('click', () => {
        const allCards = window.AI_FLASHCARDS || [];
        const filtered = allCards.filter((c) => fcCategory === '全部' ? true : (fcCategory === '未掌握' ? !state.doneCards[c.id] : c.cat === fcCategory));
        const c = filtered[fcIndex];
        if (c) { state.doneCards[c.id] = !state.doneCards[c.id]; saveState(); render(); }
      });
    }

    appEl.querySelectorAll('[data-q200]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.q200;
        state.done200[id] = !state.done200[id];
        saveState();
        render();
      });
    });
  }

  function renderSearch() {
    headerTitle.textContent = '全局秒搜';
    const hotWords = ['BM25', 'RRF', 'Rerank', 'GQA', 'KV Cache', 'LoRA', 'DPO', 'GRPO', 'PD分离', 'LangGraph', 'MCP', 'Agent', 'MIG', 'RDMA', 'LLM-as-a-Judge'];

    let html = `
      <input class="search-box" id="searchInput" type="search" placeholder="输入关键词秒搜全站（如 GQA / MCP / RDMA / DPO）..." value="${escapeHtml(searchQuery)}" />
      <div class="filter-scroll">
        ${hotWords.map((w) => `<button class="chip" data-hot="${w}">${w}</button>`).join('')}
      </div>
      <div id="searchResults"></div>
    `;
    appEl.innerHTML = html;

    const input = document.getElementById('searchInput');
    const resEl = document.getElementById('searchResults');

    function doSearch(q) {
      searchQuery = q;
      const kw = q.trim().toLowerCase();
      if (!kw) {
        resEl.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:32px 10px;">点上方热词，或输入任意 AI 工程概念立即检索全部专题、闪卡和 200 道面试题。</div>`;
        return;
      }

      const hits = [];
      getAllTopics().forEach((t) => {
        const plain = (t.title + ' ' + (t.subtitle || '') + ' ' + (t.html + ' ' + (t.deepHtml || '')).replace(/<[^>]+>/g, ' '));
        const pos = plain.toLowerCase().indexOf(kw);
        if (pos !== -1) {
          const snippet = plain.slice(Math.max(0, pos - 30), pos + 90);
          hits.push({ type: 'topic', title: `${t.moduleIcon} ${t.title}`, sub: t.moduleTitle, snippet, modId: t.moduleId, topicId: t.id });
        }
      });

      (window.AI_FLASHCARDS || []).forEach((c) => {
        const plain = c.q + ' ' + c.a.replace(/<[^>]+>/g, ' ');
        const pos = plain.toLowerCase().indexOf(kw);
        if (pos !== -1) {
          hits.push({ type: 'fc', title: `🃏 ${c.q}`, sub: `精讲闪卡 · ${c.cat}`, snippet: plain.slice(Math.max(0, pos - 20), pos + 85), cat: c.cat });
        }
      });

      (window.INTERVIEW_200 || []).forEach((item) => {
        if (item.q.toLowerCase().includes(kw)) {
          hits.push({ type: 'q200', title: `🔥 ${item.id}: ${item.q}`, sub: `200 问 · ${item.chapter}`, snippet: '' });
        }
      });

      if (!hits.length) {
        resEl.innerHTML = `<div style="text-align:center;color:var(--text-muted);padding:30px;">未找到包含 “${escapeHtml(q)}” 的内容</div>`;
        return;
      }

      const rx = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      resEl.innerHTML = `<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px;">共命中 ${hits.length} 条结果</div>` +
        hits.slice(0, 40).map((h, i) => `
          <div class="search-hit" data-hit="${i}">
            <div style="font-weight:700;font-size:0.92rem;margin-bottom:3px;">${escapeHtml(h.title).replace(rx, '<mark>$1</mark>')}</div>
            <div style="font-size:0.75rem;color:var(--accent);margin-bottom:4px;">${escapeHtml(h.sub)}</div>
            ${h.snippet ? `<div style="font-size:0.82rem;color:var(--text-muted);">...${escapeHtml(h.snippet).replace(rx, '<mark>$1</mark>')}...</div>` : ''}
          </div>
        `).join('');

      resEl.querySelectorAll('.search-hit').forEach((el) => {
        el.addEventListener('click', () => {
          const h = hits[Number(el.dataset.hit)];
          if (h.type === 'topic') {
            currentTab = 'learn';
            activeModuleId = h.modId;
            activeTopicId = h.topicId;
            document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'learn'));
            render();
            window.scrollTo({ top: 0, behavior: 'instant' });
          } else if (h.type === 'fc') {
            currentTab = 'quiz';
            quizMode = 'flashcards';
            fcCategory = h.cat;
            fcIndex = 0;
            fcRevealed = true;
            document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'quiz'));
            render();
          }
        });
      });
    }

    input.addEventListener('input', (e) => doSearch(e.target.value));
    appEl.querySelectorAll('[data-hot]').forEach((b) => {
      b.addEventListener('click', () => { input.value = b.dataset.hot; doSearch(b.dataset.hot); });
    });
    doSearch(searchQuery);
  }

  function renderProfile() {
    headerTitle.textContent = '进度与重点收藏';
    const allTopics = getAllTopics();
    const starred = allTopics.filter((t) => state.starredTopics[t.id]);
    const doneTopics = allTopics.filter((t) => state.doneTopics[t.id]).length;
    const doneFc = (window.AI_FLASHCARDS || []).filter((c) => state.doneCards[c.id]).length;
    const done200 = (window.INTERVIEW_200 || []).filter((q) => state.done200[q.id]).length;

    let html = `
      <div class="hero-card">
        <div style="font-weight:750;margin-bottom:8px;">📊 学习统计（自动保存在本机）</div>
        <div class="hero-stats" style="font-size:0.9rem;color:var(--text);">
          <span>📖 专题：<b>${doneTopics}/${allTopics.length}</b></span>
          <span>🃏 闪卡：<b>${doneFc}/${(window.AI_FLASHCARDS || []).length}</b></span>
          <span>🔥 200问：<b>${done200}/${(window.INTERVIEW_200 || []).length}</b></span>
        </div>
      </div>

      <h3 style="margin:14px 0 8px;font-size:0.98rem;">⭐ 重点收藏夹 (${starred.length})</h3>
    `;

    if (!starred.length) {
      html += `<div class="hero-card" style="color:var(--text-muted);font-size:0.88rem;">还没有收藏专题。在阅读任意知识点时点击「☆ 收藏复习」，就会出现在这里方便考前突击！</div>`;
    } else {
      starred.forEach((t) => {
        html += `
          <div class="topic-item" data-jump-mod="${t.moduleId}" data-jump-topic="${t.id}">
            <div>
              <div class="topic-item-title">${t.moduleIcon} ${escapeHtml(t.title)}</div>
              <div class="topic-item-sub">${escapeHtml(t.moduleTitle)}</div>
            </div>
            <span class="tag amber">去复习 →</span>
          </div>
        `;
      });
    }

    html += `
      <div class="hero-card" style="margin-top:16px;">
        <div style="font-weight:750;margin-bottom:6px;">📱 如何安装到手机桌面离线用？</div>
        <div style="font-size:0.84rem;color:var(--text-muted);">
          1. iPhone 用 Safari 打开本页面 → 点击底部「分享」图标 → 选择「添加到主屏幕」。<br/>
          2. Android 用 Chrome 打开 → 右上角菜单 → 「安装应用 / 添加到主屏幕」。<br/>
          3. 本 App 已内置离线缓存（Service Worker），坐地铁/飞机关网也能流畅翻看！
        </div>
      </div>
      <button class="pill-btn" id="resetBtn" style="margin-top:12px;color:var(--rose);border-color:var(--rose);">清空本地学习进度</button>
    `;

    appEl.innerHTML = html;

    appEl.querySelectorAll('[data-jump-topic]').forEach((el) => {
      el.addEventListener('click', () => {
        currentTab = 'learn';
        activeModuleId = el.dataset.jumpMod;
        activeTopicId = el.dataset.jumpTopic;
        document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'learn'));
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      if (confirm('确定清空所有已掌握、收藏和刷题进度吗？')) {
        state = { ...defaultState, theme: state.theme, fontScale: state.fontScale };
        saveState();
        render();
      }
    });
  }

  // Register Service Worker and auto-reload once if updated
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js?v=10').then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reloaded) {
        reloaded = true;
        location.reload();
      }
    });
  }

  render();
})();
