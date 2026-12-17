(function () {
  const STORAGE_KEY = 'nutrigrow_v1_state';

  const TAB_META = {
    overview: ['Overview Dashboard', 'Real-time growth percentiles, nutrition score, and AI insights'],
    growth: ['Growth Charts & Logs', 'WHO LMS percentile curves, Z-scores, and growth velocity tracking'],
    nutrition: ['Nutrition Assessment', 'Structured 7-day food group analysis, hydration, and meal behaviors'],
    meals: ['AI Meal Suggestions & Coach', 'Personalized daily meal plans and pediatric nutrition Q&A'],
    picky: ['Picky-Eating Playbook', 'Evidence-based feeding strategies tailored to logged habits'],
    alerts: ['Growth Alerts & Report', 'Early-warning flags and pediatrician-ready visit summary'],
    about: ['AI & Project Guide', 'Architecture mapping to the Semester Project specification']
  };

  let state = null;
  let currentTab = 'overview';
  let currentMetric = 'height';
  let mealPlanSeed = 0;
  let pickyCategory = 'all';
  let chatHistory = [];
  state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.children) && parsed.children.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse saved state, loading demo data:', e);
    }
    const fresh = DemoData.createInitialState();
    saveState(fresh);
    return fresh;
  }

  function saveState(nextState = state) {
    state = nextState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getActiveChild() {
    return state.children.find(c => c.id === state.activeChildId) || state.children[0];
  }

  function toast(msg) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Navigation
  function switchTab(tabId) {
    currentTab = tabId;
    document.querySelectorAll('.nav-item').forEach(btn => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });
    const [title, sub] = TAB_META[tabId] || ['NutriGrow Kids', ''];
    document.getElementById('pageTitle').textContent = title;
    document.getElementById('pageSubtitle').textContent = sub;
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('menuToggleBtn').setAttribute('aria-expanded', 'false');
    renderAll();
  }

  // Render Child Selector
  function renderChildSelector() {
    const select = document.getElementById('activeChildSelect');
    select.innerHTML = state.children.map(c => {
      const age = WHOStandards.formatAge(WHOStandards.monthsBetween(c.dob, todayIso()));
      return `<option value="${escapeHtml(c.id)}" ${c.id === state.activeChildId ? 'selected' : ''}>${escapeHtml(c.name)} (${age}, ${c.sex === 'boy' ? 'Boy' : 'Girl'})</option>`;
    }).join('');

    const child = getActiveChild();
    const meta = document.getElementById('activeChildSummary');
    meta.innerHTML = `
      <span class="pill pill-gray">Picky: ${escapeHtml(child.pickyLevel)}</span>
      <span class="pill pill-blue">${escapeHtml(child.diet || 'Standard diet')}</span>
    `;
  }

  function renderAll() {
    const child = getActiveChild();
    if (!child) return;

    renderChildSelector();

    const growth = AIEngine.analyzeGrowth(child);
    const nutrition = AIEngine.analyzeNutrition(child);
    const allAlerts = [...growth.alerts, ...nutrition.alerts];
    const attentionAlerts = allAlerts.filter(a => a.severity === 'high' || a.severity === 'watch');

    // Update sidebar alert badge
    const badge = document.getElementById('navAlertBadge');
    if (attentionAlerts.length > 0) {
      badge.textContent = String(attentionAlerts.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    // Update AI status pill
    const pill = document.getElementById('llmStatusPill');
    const modeLabel = document.getElementById('aiEngineModeLabel');
    const overviewBadge = document.getElementById('overviewAiModeBadge');
    if (state.aiSettings?.mode !== 'builtin' && state.aiSettings?.apiKey) {
      pill.textContent = `Live LLM (${state.aiSettings.mode.toUpperCase()})`;
      pill.className = 'pill pill-blue';
      modeLabel.textContent = `Live ${state.aiSettings.mode.toUpperCase()} + Structured Data Analysis`;
      if (overviewBadge) overviewBadge.textContent = `✨ Live ${state.aiSettings.mode.toUpperCase()}`;
    } else {
      pill.textContent = 'Built-in AI Ready';
      pill.className = 'pill pill-green';
      modeLabel.textContent = 'Structured AI + Pediatric Rules Engine';
      if (overviewBadge) overviewBadge.textContent = '✨ Built-in AI';
    }

    renderOverview(child, growth, nutrition, attentionAlerts);
    renderGrowthTab(child, growth);
    renderNutritionTab(child, nutrition);
    renderMealsTab(child, growth, nutrition);
    renderPickyTab(child, nutrition);
    renderAlertsTab(child, growth, nutrition, allAlerts);
  }

  function renderOverview(child, growth, nutrition, attentionAlerts) {
    const latest = growth.latest;
    const kpiEl = document.getElementById('overviewKpis');
    const scoreColor = nutrition.score >= 80 ? 'pill-green' : (nutrition.score >= 55 ? 'pill-amber' : 'pill-red');

    kpiEl.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label"><span>Height</span><span>${latest ? `<span class="pill pill-green">${WHOStandards.formatPercentile(latest.heightPct)} %ile</span>` : ''}</span></div>
        <div class="kpi-value">${latest ? `${latest.height} cm` : '—'}</div>
        <div class="kpi-sub">${latest ? `Z-score: ${latest.heightZ >= 0 ? '+' : ''}${latest.heightZ}` : 'No measurement yet'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Weight</span><span>${latest ? `<span class="pill ${latest.weightPct < 5 ? 'pill-red' : 'pill-blue'}">${WHOStandards.formatPercentile(latest.weightPct)} %ile</span>` : ''}</span></div>
        <div class="kpi-value">${latest ? `${latest.weight} kg` : '—'}</div>
        <div class="kpi-sub">${latest ? `BMI: ${latest.bmi} (${WHOStandards.formatPercentile(latest.bmiPct)} %ile)` : 'No measurement yet'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Nutrition Score</span><span class="pill ${scoreColor}">${nutrition.score >= 80 ? 'Balanced' : (nutrition.score >= 55 ? 'Fair' : 'Needs Focus')}</span></div>
        <div class="kpi-value">${nutrition.score} / 100</div>
        <div class="kpi-sub">${nutrition.daysTracked} day(s) analyzed • ${nutrition.deficits[0] ? `Gap: ${nutrition.deficits[0].split(' ')[0]}` : 'On track'}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label"><span>Active Alerts</span><span class="pill ${attentionAlerts.length ? 'pill-amber' : 'pill-green'}">${attentionAlerts.length ? 'Review' : 'All Clear'}</span></div>
        <div class="kpi-value">${attentionAlerts.length}</div>
        <div class="kpi-sub">${attentionAlerts[0] ? escapeHtml(attentionAlerts[0].title) : 'Steady growth & habits'}</div>
      </div>
    `;

    // Alert strip
    const strip = document.getElementById('overviewAlertStrip');
    if (attentionAlerts.length > 0) {
      const top = attentionAlerts[0];
      strip.classList.remove('hidden');
      strip.innerHTML = `
        <div>
          <strong>${top.severity === 'high' ? '⚠️ Growth Attention:' : '🔔 Watch Notice:'}</strong>
          <span>${escapeHtml(top.title)} — ${escapeHtml(top.detail)}</span>
        </div>
        <button class="btn btn-sm btn-secondary" data-goto="alerts" type="button">View ${attentionAlerts.length} Alert(s)</button>
      `;
    } else {
      strip.classList.add('hidden');
    }

    GrowthCharts.renderGrowthChart(document.getElementById('overviewMiniChart'), {
      sex: child.sex,
      metric: 'weight',
      points: growth.evaluated,
      compact: true
    });

    GrowthCharts.renderNutritionBars(document.getElementById('overviewNutritionBars'), nutrition);

    const plan = AIEngine.buildMealPlan(child, growth, nutrition, mealPlanSeed);
    const topGap = nutrition.deficits[0] || 'Balanced daily variety';
    document.getElementById('overviewAiSummary').innerHTML = `
      <div class="ai-priority-banner">
        <div><strong>✨ AI Priority Strategy:</strong> ${escapeHtml(plan.focusSummary)}</div>
        <div class="muted">Top focus area: <strong>${escapeHtml(topGap)}</strong> • Nutrition Score: <strong>${nutrition.score}/100</strong></div>
      </div>
      <div class="meal-plan-list">
        ${plan.slots.slice(0, 2).map(s => `
          <div class="meal-slot-card">
            <div class="meal-slot-top">
              <strong>${escapeHtml(s.slot)}: ${escapeHtml(s.title)}</strong>
              <span class="pill pill-green">${escapeHtml(s.tags[0])}</span>
            </div>
            <p class="muted">${escapeHtml(s.why)}</p>
          </div>
        `).join('')}
      </div>
    `;

    const recentMeals = [...(child.meals || [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    document.getElementById('overviewRecentLogs').innerHTML = recentMeals.length
      ? recentMeals.map(m => `
        <div class="recent-item">
          <div>
            <strong>${escapeHtml(m.type)}</strong> • ${escapeHtml(m.name)}
            <div class="muted">${escapeHtml(m.date)} • ${escapeHtml(m.behavior)}</div>
          </div>
          <span class="pill ${m.behavior === 'Ate well' || m.behavior === 'Tried new food!' ? 'pill-green' : 'pill-amber'}">${escapeHtml(m.behavior)}</span>
        </div>
      `).join('')
      : '<p class="muted">No meals logged yet. Click "+ Log Meal" above to start tracking.</p>';
  }

  function renderGrowthTab(child, growth) {
    GrowthCharts.renderGrowthChart(document.getElementById('growthChartContainer'), {
      sex: child.sex,
      metric: currentMetric,
      points: growth.evaluated,
      compact: false
    });

    const insightEl = document.getElementById('growthVelocityInsight');
    if (growth.velocity) {
      const v = growth.velocity;
      insightEl.innerHTML = `
        <strong>Growth Velocity Analysis (${v.monthsSpan} months):</strong>
        Height gain: <strong>${v.heightDelta >= 0 ? '+' : ''}${v.heightDelta} cm</strong> (${v.heightPerYear} cm/yr) •
        Weight change: <strong>${v.weightDelta >= 0 ? '+' : ''}${v.weightDelta} kg</strong> (${v.weightPerYear} kg/yr) •
        Weight percentile shift: <strong>${v.weightPctShift >= 0 ? '+' : ''}${v.weightPctShift} pts</strong>.
      `;
    } else {
      insightEl.innerHTML = 'Log at least 2 measurements across different dates to compute growth velocity (cm/year & kg/year).';
    }

    const tbody = document.getElementById('measurementTableBody');
    const rows = [...growth.evaluated].reverse();
    tbody.innerHTML = rows.length ? rows.map(m => `
      <tr>
        <td>${escapeHtml(m.date)}</td>
        <td>${WHOStandards.formatAge(m.ageMonths)}</td>
        <td><strong>${m.height}</strong></td>
        <td><strong>${m.weight}</strong></td>
        <td>${m.bmi}</td>
        <td><span class="pill pill-gray">${WHOStandards.formatPercentile(m.heightPct)}</span></td>
        <td><span class="pill ${m.weightPct < 5 ? 'pill-red' : 'pill-blue'}">${WHOStandards.formatPercentile(m.weightPct)}</span></td>
        <td><span class="pill ${m.bmiPct >= 85 ? 'pill-amber' : 'pill-green'}">${WHOStandards.formatPercentile(m.bmiPct)}</span></td>
        <td class="muted">${escapeHtml(m.note || '—')}</td>
        <td><button class="btn btn-xs btn-danger-outline" data-del-measure="${escapeHtml(m.id)}" type="button">Delete</button></td>
      </tr>
    `).join('') : '<tr><td colspan="10" class="muted">No measurements logged yet.</td></tr>';
  }

  function renderNutritionTab(child, nutrition) {
    const scoreBadge = document.getElementById('nutritionScoreBadge');
    scoreBadge.innerHTML = `<div style="font-size:1.3rem;">${nutrition.score}</div><div style="font-size:0.7rem;font-weight:600;">/ 100</div>`;

    const detail = document.getElementById('nutritionAssessmentDetail');
    detail.innerHTML = `
      <div id="nutritionTabBars" class="nutrition-bars-box"></div>
      <div class="insight-callout">
        <div><strong>Identified Nutrient Gaps:</strong> ${nutrition.deficits.length ? escapeHtml(nutrition.deficits.join(', ')) : 'None — well balanced!'}</div>
        <div style="margin-top:4px;"><strong>Excesses / Risks:</strong> ${nutrition.excesses.length ? escapeHtml(nutrition.excesses.join(', ')) : 'Added sugar within recommended pediatric limit.'}</div>
      </div>
    `;
    GrowthCharts.renderNutritionBars(document.getElementById('nutritionTabBars'), nutrition);

    const tbody = document.getElementById('mealTableBody');
    const meals = [...(child.meals || [])].sort((a, b) => b.date.localeCompare(a.date));
    tbody.innerHTML = meals.length ? meals.map(m => {
      const g = m.groups || {};
      const tags = [
        g.protein ? `P:${g.protein}` : '',
        g.veggies ? `V:${g.veggies}` : '',
        g.fruits ? `F:${g.fruits}` : '',
        g.grains ? `G:${g.grains}` : '',
        g.dairy ? `D:${g.dairy}` : '',
        g.sugar ? `Sugar:${g.sugar}` : ''
      ].filter(Boolean).join(' • ');

      return `
        <tr>
          <td>${escapeHtml(m.date)}</td>
          <td><strong>${escapeHtml(m.type)}</strong></td>
          <td>${escapeHtml(m.name)}</td>
          <td class="muted">${escapeHtml(tags || '—')}</td>
          <td>${m.water || 0} cups</td>
          <td><span class="pill ${m.behavior === 'Ate well' || m.behavior === 'Tried new food!' ? 'pill-green' : 'pill-amber'}">${escapeHtml(m.behavior)}</span></td>
          <td><button class="btn btn-xs btn-danger-outline" data-del-meal="${escapeHtml(m.id)}" type="button">Delete</button></td>
        </tr>
      `;
    }).join('') : '<tr><td colspan="7" class="muted">No meals recorded yet.</td></tr>';
  }

  function renderMealsTab(child, growth, nutrition) {
    const contextChips = document.getElementById('aiContextChips');
    if (contextChips) {
      const latest = growth.latest;
      contextChips.innerHTML = `
        <span class="ai-context-chip">🧒 <strong>${escapeHtml(child.name)}</strong> (${WHOStandards.formatAge(growth.todayAgeMonths)})</span>
        <span class="ai-context-chip">📏 ${latest ? `H: ${WHOStandards.formatPercentile(latest.heightPct)} • W: ${WHOStandards.formatPercentile(latest.weightPct)}` : 'No measurements'}</span>
        <span class="ai-context-chip">🥗 Score: <strong>${nutrition.score}/100</strong></span>
        <span class="ai-context-chip">🎯 Focus: <strong>${escapeHtml(nutrition.deficits[0] || 'Balanced')}</strong></span>
        <span class="ai-context-chip">🏷️ ${escapeHtml(child.diet || 'Standard diet')}</span>
      `;
    }

    const plan = AIEngine.buildMealPlan(child, growth, nutrition, mealPlanSeed);
    document.getElementById('mealPlanSubtitle').textContent = plan.focusSummary;

    document.getElementById('mealPlanCards').innerHTML = plan.slots.map((s, idx) => `
      <div class="meal-slot-card">
        <div class="meal-slot-top">
          <strong>${escapeHtml(s.slot)}</strong>
          <div class="btn-group">
            ${s.tags.map(t => `<span class="pill pill-green">${escapeHtml(t)}</span>`).join('')}
          </div>
        </div>
        <div style="font-weight:700; font-size:0.96rem;">${escapeHtml(s.title)}</div>
        <p class="muted">${escapeHtml(s.why)}</p>
        <div style="font-size:0.82rem; color:var(--primary);">💡 <strong>Picky-Eater Hack:</strong> ${escapeHtml(s.pickyHack)}</div>
        <div style="margin-top:4px;">
          <button type="button" class="btn btn-xs btn-secondary" data-log-suggested="${idx}">+ Log This Meal Today</button>
        </div>
      </div>
    `).join('');

    // Ensure welcome message in chat
    const chatBox = document.getElementById('aiChatMessages');
    if (chatHistory.length === 0) {
      chatHistory.push({
        role: 'ai',
        source: 'Built-in Structured AI',
        text: `Hi! I'm your NutriGrow AI Pediatric Nutritionist. Ask me for meal swaps, picky-eating hacks, or how to support ${child.name}'s growth percentiles.`
      });
    }
    chatBox.innerHTML = chatHistory.map(m => {
      const sourceTag = m.role === 'ai' && m.source
        ? `<div class="ai-source-tag">${escapeHtml(m.source)}</div>`
        : '';
      return `
        <div class="ai-msg-row ${m.role}">
          <div class="ai-avatar ${m.role}" aria-hidden="true">${m.role === 'ai' ? '✨' : '👤'}</div>
          <div class="chat-msg ${m.role}">${sourceTag}<div>${escapeHtml(m.text)}</div></div>
        </div>
      `;
    }).join('');
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function renderPickyTab(child, nutrition) {
    const counts = nutrition.behaviorCounts || {};
    const topIssues = Object.entries(counts)
      .filter(([k]) => k !== 'Ate well' && k !== 'Tried new food!')
      .sort((a, b) => b[1] - a[1]);

    const banner = document.getElementById('pickyPersonalizedBanner');
    if (topIssues.length > 0) {
      banner.innerHTML = `<strong>Detected in ${escapeHtml(child.name)}'s logs:</strong> Most frequent challenge is <strong>"${escapeHtml(topIssues[0][0])}"</strong> (${topIssues[0][1]}x). Highlighted strategies below target this behavior first.`;
    } else {
      banner.innerHTML = `<strong>Great mealtime momentum!</strong> ${escapeHtml(child.name)} has no frequent refusal flags in recent logs. Explore preventive strategies below.`;
    }

    const q = (document.getElementById('pickySearchInput').value || '').trim().toLowerCase();
    const filtered = DemoData.PICKY_TIPS.filter(tip => {
      const catOk = pickyCategory === 'all' || tip.category === pickyCategory;
      const textOk = !q || (tip.title + ' ' + tip.summary + ' ' + tip.steps.join(' ')).toLowerCase().includes(q);
      return catOk && textOk;
    });

    const topIssueKey = topIssues[0]?.[0];
    document.getElementById('pickyTipsGrid').innerHTML = filtered.length ? filtered.map(tip => {
      const matched = topIssueKey && tip.trigger === topIssueKey;
      return `
        <article class="tip-card" style="${matched ? 'border-color:var(--primary); box-shadow:0 0 0 1px rgba(15,118,110,0.2);' : ''}">
          <div class="meal-slot-top">
            <span class="pill ${matched ? 'pill-green' : 'pill-gray'}">${matched ? '★ Recommended for ' + escapeHtml(child.name) : escapeHtml(tip.badge)}</span>
          </div>
          <h4>${escapeHtml(tip.title)}</h4>
          <p class="muted">${escapeHtml(tip.summary)}</p>
          <ul style="margin:4px 0 0 18px; padding:0; font-size:0.84rem; display:flex; flex-direction:column; gap:4px;">
            ${tip.steps.map(st => `<li>${escapeHtml(st)}</li>`).join('')}
          </ul>
        </article>
      `;
    }).join('') : '<p class="muted">No matching picky-eating tips found.</p>';
  }

  function renderAlertsTab(child, growth, nutrition, allAlerts) {
    document.getElementById('alertsDetailList').innerHTML = allAlerts.map(a => `
      <div class="alert-card severity-${escapeHtml(a.severity)}">
        <div class="alert-card-head">
          <strong>${a.severity === 'high' ? '⚠️ ' : (a.severity === 'watch' ? '🔔 ' : '✅ ')}${escapeHtml(a.title)}</strong>
          <span class="pill ${a.severity === 'high' ? 'pill-red' : (a.severity === 'watch' ? 'pill-amber' : 'pill-green')}">${a.severity === 'high' ? 'Attention' : (a.severity === 'watch' ? 'Watch' : 'Healthy')}</span>
        </div>
        <p class="muted" style="margin-bottom:6px;">${escapeHtml(a.detail)}</p>
        <div style="font-size:0.85rem;"><strong>Recommended Next Step:</strong> ${escapeHtml(a.action)}</div>
      </div>
    `).join('');

    const latest = growth.latest;
    const reportEl = document.getElementById('pediatricianReportBox');
    reportEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; padding-bottom:10px; border-bottom:1px solid var(--border);">
        <div><strong>Child:</strong> ${escapeHtml(child.name)} (${child.sex === 'boy' ? 'Boy' : 'Girl'}) • <strong>Age:</strong> ${WHOStandards.formatAge(growth.todayAgeMonths)} (DOB: ${escapeHtml(child.dob)})</div>
        <div><strong>Report Date:</strong> ${todayIso()}</div>
      </div>
      <div><strong>Dietary Profile:</strong> ${escapeHtml(child.diet || 'No restrictions')} • <strong>Picky-Eating Level:</strong> ${escapeHtml(child.pickyLevel)}</div>
      <div>
        <strong>Latest Anthropometrics:</strong>
        ${latest
          ? `Height ${latest.height} cm (${WHOStandards.formatPercentile(latest.heightPct)} %ile, Z=${latest.heightZ}) • Weight ${latest.weight} kg (${WHOStandards.formatPercentile(latest.weightPct)} %ile, Z=${latest.weightZ}) • BMI ${latest.bmi} kg/m² (${WHOStandards.formatPercentile(latest.bmiPct)} %ile)`
          : 'No measurements logged.'}
      </div>
      <div>
        <strong>7-Day Structured Nutrition Summary:</strong> Score ${nutrition.score}/100 across ${nutrition.daysTracked} day(s).
        Daily avg: Protein ${nutrition.averages.protein}/${nutrition.targets.protein} svg, Veggies ${nutrition.averages.veggies}/${nutrition.targets.veggies} svg, Fruits ${nutrition.averages.fruits}/${nutrition.targets.fruits} svg, Dairy ${nutrition.averages.dairy}/${nutrition.targets.dairy} svg, Added Sugar ${nutrition.averages.sugar} svg, Water ${nutrition.averages.water} cups.
      </div>
      <div><strong>Priority Flags:</strong> ${allAlerts.map(a => a.title).join('; ')}</div>
    `;
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  // Modal helpers
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }
  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function openChildModal(editChild = null) {
    document.getElementById('childModalTitle').textContent = editChild ? `Edit ${editChild.name}` : 'Add Child Profile';
    document.getElementById('cId').value = editChild ? editChild.id : '';
    document.getElementById('cName').value = editChild ? editChild.name : '';
    document.getElementById('cSex').value = editChild ? editChild.sex : 'boy';
    document.getElementById('cDob').value = editChild ? editChild.dob : '2022-06-01';
    document.getElementById('cPickyLevel').value = editChild ? editChild.pickyLevel : 'moderate';
    document.getElementById('cDiet').value = editChild ? (editChild.diet || '') : '';
    const delBtn = document.getElementById('deleteChildBtn');
    delBtn.classList.toggle('hidden', !editChild || state.children.length <= 1);
    openModal('childModal');
  }

  function updateMeasurementPreview() {
    const child = getActiveChild();
    const dateVal = document.getElementById('mDate').value || todayIso();
    const h = parseFloat(document.getElementById('mHeight').value);
    const w = parseFloat(document.getElementById('mWeight').value);
    const preview = document.getElementById('liveCalcPreview');
    if (!h || !w || h <= 0 || w <= 0) {
      preview.textContent = 'Enter height & weight to preview BMI and WHO percentiles.';
      return;
    }
    const ageM = WHOStandards.monthsBetween(child.dob, dateVal);
    const res = WHOStandards.evaluateMeasurement(child.sex, ageM, h, w);
    preview.innerHTML = `Age <strong>${WHOStandards.formatAge(ageM)}</strong> • BMI <strong>${res.bmi}</strong> • Height <strong>${WHOStandards.formatPercentile(res.heightPct)}</strong> %ile • Weight <strong>${WHOStandards.formatPercentile(res.weightPct)}</strong> %ile • BMI <strong>${WHOStandards.formatPercentile(res.bmiPct)}</strong> %ile`;
  }

  // Event Wiring
  function bindEvents() {
    // Sidebar & tabs
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.body.addEventListener('click', e => {
      const gotoBtn = e.target.closest('[data-goto]');
      if (gotoBtn) switchTab(gotoBtn.dataset.goto);

      const closeModalBtn = e.target.closest('[data-close-modal]');
      if (closeModalBtn) closeModal(closeModalBtn.dataset.closeModal);

      const delMeasureBtn = e.target.closest('[data-del-measure]');
      if (delMeasureBtn) {
        const child = getActiveChild();
        child.measurements = child.measurements.filter(m => m.id !== delMeasureBtn.dataset.delMeasure);
        saveState();
        renderAll();
        toast('Measurement deleted');
      }

      const delMealBtn = e.target.closest('[data-del-meal]');
      if (delMealBtn) {
        const child = getActiveChild();
        child.meals = child.meals.filter(m => m.id !== delMealBtn.dataset.delMeal);
        saveState();
        renderAll();
        toast('Meal entry deleted');
      }

      const logSuggestedBtn = e.target.closest('[data-log-suggested]');
      if (logSuggestedBtn) {
        const idx = Number(logSuggestedBtn.dataset.logSuggested);
        const child = getActiveChild();
        const growth = AIEngine.analyzeGrowth(child);
        const nutrition = AIEngine.analyzeNutrition(child);
        const plan = AIEngine.buildMealPlan(child, growth, nutrition, mealPlanSeed);
        const slot = plan.slots[idx];
        if (slot) {
          child.meals.push({
            id: 'ml-' + Date.now(),
            date: todayIso(),
            type: slot.slot.includes('Snack') ? 'Snack' : slot.slot,
            name: slot.title,
            groups: { protein: 1, veggies: 1, fruits: 0.5, grains: 1, dairy: 0.5, sugar: 0 },
            water: 1,
            behavior: 'Ate well'
          });
          saveState();
          renderAll();
          toast(`Logged "${slot.title}" for today!`);
        }
      }
    });

    document.getElementById('menuToggleBtn').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      const open = sb.classList.toggle('open');
      document.getElementById('menuToggleBtn').setAttribute('aria-expanded', String(open));
    });
    document.getElementById('closeSidebarBtn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
    });

    // Quick actions
    document.getElementById('quickLogMeasureBtn').addEventListener('click', () => switchTab('growth'));
    document.getElementById('quickLogMealBtn').addEventListener('click', () => switchTab('nutrition'));

    // Child selector & modal
    document.getElementById('activeChildSelect').addEventListener('change', e => {
      state.activeChildId = e.target.value;
      chatHistory = [];
      saveState();
      renderAll();
    });
    document.getElementById('addChildBtn').addEventListener('click', () => openChildModal(null));
    document.getElementById('mobileAddChildBtn').addEventListener('click', () => openChildModal(null));
    document.getElementById('manageProfilesBtn').addEventListener('click', () => openChildModal(getActiveChild()));

    document.getElementById('childForm').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('cId').value;
      const payload = {
        name: document.getElementById('cName').value.trim(),
        sex: document.getElementById('cSex').value,
        dob: document.getElementById('cDob').value,
        pickyLevel: document.getElementById('cPickyLevel').value,
        diet: document.getElementById('cDiet').value.trim()
      };
      if (id) {
        const existing = state.children.find(c => c.id === id);
        if (existing) Object.assign(existing, payload);
        toast(`Updated ${payload.name}'s profile`);
      } else {
        const newChild = { id: 'child-' + Date.now(), ...payload, measurements: [], meals: [] };
        state.children.push(newChild);
        state.activeChildId = newChild.id;
        chatHistory = [];
        toast(`Added ${payload.name}'s profile`);
      }
      saveState();
      closeModal('childModal');
      renderAll();
    });

    document.getElementById('deleteChildBtn').addEventListener('click', () => {
      const id = document.getElementById('cId').value;
      if (state.children.length <= 1) return;
      state.children = state.children.filter(c => c.id !== id);
      state.activeChildId = state.children[0].id;
      chatHistory = [];
      saveState();
      closeModal('childModal');
      renderAll();
      toast('Profile deleted');
    });

    // Measurement form
    document.getElementById('mDate').value = todayIso();
    ['mDate', 'mHeight', 'mWeight'].forEach(id => {
      document.getElementById(id).addEventListener('input', updateMeasurementPreview);
    });
    document.getElementById('measurementForm').addEventListener('submit', e => {
      e.preventDefault();
      const child = getActiveChild();
      child.measurements.push({
        id: 'm-' + Date.now(),
        date: document.getElementById('mDate').value,
        height: parseFloat(document.getElementById('mHeight').value),
        weight: parseFloat(document.getElementById('mWeight').value),
        note: document.getElementById('mNote').value.trim()
      });
      saveState();
      e.target.reset();
      document.getElementById('mDate').value = todayIso();
      updateMeasurementPreview();
      renderAll();
      toast('Measurement saved & growth percentiles updated');
    });

    // Growth chart metric switch
    document.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMetric = btn.dataset.metric;
        renderGrowthTab(getActiveChild(), AIEngine.analyzeGrowth(getActiveChild()));
      });
    });

    // Meal form
    document.getElementById('mealDate').value = todayIso();
    document.getElementById('mealForm').addEventListener('submit', e => {
      e.preventDefault();
      const child = getActiveChild();
      child.meals.push({
        id: 'ml-' + Date.now(),
        date: document.getElementById('mealDate').value,
        type: document.getElementById('mealType').value,
        name: document.getElementById('mealName').value.trim(),
        groups: {
          protein: parseFloat(document.getElementById('fgProtein').value) || 0,
          veggies: parseFloat(document.getElementById('fgVeggies').value) || 0,
          fruits: parseFloat(document.getElementById('fgFruits').value) || 0,
          grains: parseFloat(document.getElementById('fgGrains').value) || 0,
          dairy: parseFloat(document.getElementById('fgDairy').value) || 0,
          sugar: parseFloat(document.getElementById('fgSugar').value) || 0
        },
        water: parseFloat(document.getElementById('mealWater').value) || 0,
        behavior: document.getElementById('mealBehavior').value
      });
      saveState();
      document.getElementById('mealName').value = '';
      renderAll();
      toast('Meal logged & nutrition assessment updated');
    });

    // Meal Plan Regenerate & LLM Ask
    document.getElementById('regeneratePlanBtn').addEventListener('click', () => {
      mealPlanSeed += 1;
      renderAll();
      toast('Generated fresh meal plan variant');
    });

    document.getElementById('runLlmPlanBtn').addEventListener('click', () => {
      sendChatPrompt('Create a 1-day custom meal plan and 2 picky-eating tips tailored to my child’s latest growth percentiles and nutrient gaps.');
    });

    // AI Chat
    document.getElementById('aiChatForm').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('aiChatInput');
      const q = input.value.trim();
      if (!q) return;
      input.value = '';
      sendChatPrompt(q);
    });

    document.querySelectorAll('.quick-prompts .chip-btn').forEach(btn => {
      btn.addEventListener('click', () => sendChatPrompt(btn.dataset.prompt));
    });

    // Picky tips filters
    document.querySelectorAll('#pickyCategoryFilters .chip-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#pickyCategoryFilters .chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        pickyCategory = btn.dataset.cat;
        const child = getActiveChild();
        renderPickyTab(child, AIEngine.analyzeNutrition(child));
      });
    });
    document.getElementById('pickySearchInput').addEventListener('input', () => {
      const child = getActiveChild();
      renderPickyTab(child, AIEngine.analyzeNutrition(child));
    });

    // Print report
    document.getElementById('printReportBtn').addEventListener('click', () => window.print());

    // AI Settings Modal (sidebar + inline button)
    const openAiSettingsModal = () => {
      const s = state.aiSettings || { mode: 'builtin', apiKey: '', model: 'gemini-2.5-flash' };
      document.getElementById('aiModeSelect').value = s.mode;
      document.getElementById('aiApiKey').value = s.apiKey || '';
      document.getElementById('aiModelName').value = s.model || 'gemini-2.5-flash';
      document.getElementById('apiKeyFields').classList.toggle('hidden', s.mode === 'builtin');
      openModal('aiSettingsModal');
    };
    document.getElementById('openAiSettingsBtn').addEventListener('click', openAiSettingsModal);
    const inlineAiBtn = document.getElementById('openAiSettingsInlineBtn');
    if (inlineAiBtn) inlineAiBtn.addEventListener('click', openAiSettingsModal);

    const clearChatBtn = document.getElementById('clearChatBtn');
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', () => {
        chatHistory = [];
        renderAll();
      });
    }
    document.getElementById('aiModeSelect').addEventListener('change', e => {
      document.getElementById('apiKeyFields').classList.toggle('hidden', e.target.value === 'builtin');
    });
    document.getElementById('aiSettingsForm').addEventListener('submit', e => {
      e.preventDefault();
      state.aiSettings = {
        mode: document.getElementById('aiModeSelect').value,
        apiKey: document.getElementById('aiApiKey').value.trim(),
        model: document.getElementById('aiModelName').value.trim() || 'gemini-2.5-flash'
      };
      saveState();
      closeModal('aiSettingsModal');
      renderAll();
      toast('AI engine settings saved');
    });

    // Export / Import / Reset
    document.getElementById('exportDataBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `nutrigrow-backup-${todayIso()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Exported JSON backup');
    });

    document.getElementById('importDataInput').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !Array.isArray(parsed.children) || parsed.children.length === 0) {
            throw new Error('Invalid NutriGrow backup file');
          }
          saveState(parsed);
          chatHistory = [];
          renderAll();
          toast('Imported backup successfully');
        } catch (err) {
          toast('Import failed: ' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('resetDemoBtn').addEventListener('click', () => {
      saveState(DemoData.createInitialState());
      chatHistory = [];
      renderAll();
      toast('Reset to sample demo profiles');
    });
  }

  async function sendChatPrompt(question) {
    const child = getActiveChild();
    const growth = AIEngine.analyzeGrowth(child);
    const nutrition = AIEngine.analyzeNutrition(child);

    chatHistory.push({ role: 'user', text: question });
    chatHistory.push({ role: 'ai', text: 'Analyzing growth percentiles & nutrition logs...' });
    renderMealsTab(child, growth, nutrition);

    const reply = await AIEngine.askAiCoach(question, child, growth, nutrition, state.aiSettings);
    chatHistory[chatHistory.length - 1] = {
      role: 'ai',
      source: reply.source,
      text: reply.text
    };
    renderMealsTab(child, growth, nutrition);
  }

  bindEvents();
  renderAll();
})();
