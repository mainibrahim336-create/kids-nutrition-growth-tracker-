/**
 * Interactive SVG WHO Growth Chart Renderer
 * Draws 3rd, 15th, 50th, 85th, and 97th WHO percentile curves + child measurements
 */
window.GrowthCharts = (function () {
  const Z_BANDS = [
    { key: 'p3', label: '3rd', z: -1.8808, color: '#cbd5e1', dash: '4 4', width: 1.3 },
    { key: 'p15', label: '15th', z: -1.0364, color: '#94a3b8', dash: '5 3', width: 1.4 },
    { key: 'p50', label: '50th (Median)', z: 0, color: '#0284c7', dash: '', width: 2.3 },
    { key: 'p85', label: '85th', z: 1.0364, color: '#94a3b8', dash: '5 3', width: 1.4 },
    { key: 'p97', label: '97th', z: 1.8808, color: '#cbd5e1', dash: '4 4', width: 1.3 }
  ];

  function renderGrowthChart(container, opts) {
    const {
      sex = 'boy',
      metric = 'height', // 'height' | 'weight' | 'bmi'
      points = [],
      compact = false
    } = opts;

    if (!container) return;

    const ages = points.map(p => p.ageMonths);
    const maxChildAge = ages.length ? Math.max(...ages) : 48;
    const minChildAge = ages.length ? Math.min(...ages) : 12;

    const minAge = Math.max(0, Math.floor((minChildAge - 6) / 6) * 6);
    const maxAge = Math.min(144, Math.max(minAge + 24, Math.ceil((maxChildAge + 12) / 6) * 6));

    const sampleAges = [];
    const step = (maxAge - minAge) <= 36 ? 2 : 4;
    for (let a = minAge; a <= maxAge; a += step) sampleAges.push(a);
    if (sampleAges[sampleAges.length - 1] !== maxAge) sampleAges.push(maxAge);

    const curveValues = {};
    let yMin = Infinity;
    let yMax = -Infinity;

    Z_BANDS.forEach(b => {
      curveValues[b.key] = sampleAges.map(a => {
        const val = WHOStandards.zToValue(b.z, sex, metric, a);
        if (val < yMin) yMin = val;
        if (val > yMax) yMax = val;
        return { age: a, val };
      });
    });

    points.forEach(p => {
      const v = metric === 'height' ? p.height : (metric === 'weight' ? p.weight : p.bmi);
      if (v < yMin) yMin = v;
      if (v > yMax) yMax = v;
    });

    const yPad = (yMax - yMin) * 0.08 || 2;
    yMin = Math.max(0, Math.floor((yMin - yPad) * 10) / 10);
    yMax = Math.ceil((yMax + yPad) * 10) / 10;

    const W = compact ? 520 : 720;
    const H = compact ? 235 : 330;
    const pad = { top: 18, right: 44, bottom: 34, left: 46 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const xScale = age => pad.left + ((age - minAge) / (maxAge - minAge)) * plotW;
    const yScale = val => pad.top + plotH - ((val - yMin) / (yMax - yMin)) * plotH;

    const unit = metric === 'height' ? 'cm' : (metric === 'weight' ? 'kg' : 'kg/m²');
    const metricTitle = metric === 'height' ? 'Height (cm)' : (metric === 'weight' ? 'Weight (kg)' : 'BMI (kg/m²)');

    // Shaded healthy 15th-85th band polygon
    const p15Pts = curveValues.p15.map(pt => `${xScale(pt.age).toFixed(1)},${yScale(pt.val).toFixed(1)}`);
    const p85PtsRev = [...curveValues.p85].reverse().map(pt => `${xScale(pt.age).toFixed(1)},${yScale(pt.val).toFixed(1)}`);
    const bandPolygon = p15Pts.concat(p85PtsRev).join(' ');

    // Y ticks
    const yTicks = 5;
    let gridSvg = '';
    for (let i = 0; i <= yTicks; i++) {
      const val = yMin + ((yMax - yMin) * i) / yTicks;
      const y = yScale(val);
      gridSvg += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#edf2ef" stroke-width="1" />`;
      gridSvg += `<text x="${pad.left - 7}" y="${y + 4}" text-anchor="end" font-size="11" fill="#64748b">${val.toFixed(metric === 'bmi' ? 1 : 0)}</text>`;
    }

    // X ticks
    const xTickCount = 6;
    for (let i = 0; i <= xTickCount; i++) {
      const age = minAge + ((maxAge - minAge) * i) / xTickCount;
      const x = xScale(age);
      gridSvg += `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${H - pad.bottom}" stroke="#f3f6f4" stroke-width="1" />`;
      gridSvg += `<text x="${x}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#64748b">${WHOStandards.formatAge(age)}</text>`;
    }

    // Curves SVG
    let curvesSvg = `<polygon points="${bandPolygon}" fill="rgba(14, 165, 233, 0.11)" />`;
    Z_BANDS.forEach(b => {
      const d = curveValues[b.key]
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.age).toFixed(1)} ${yScale(pt.val).toFixed(1)}`)
        .join(' ');
      curvesSvg += `<path d="${d}" fill="none" stroke="${b.color}" stroke-width="${b.width}" ${b.dash ? `stroke-dasharray="${b.dash}"` : ''} />`;
      const last = curveValues[b.key][curveValues[b.key].length - 1];
      curvesSvg += `<text x="${xScale(last.age) + 4}" y="${yScale(last.val) + 3}" font-size="10" font-weight="600" fill="#64748b">${b.key.replace('p', '')}%</text>`;
    });

    // Child line & markers
    let childSvg = '';
    if (points.length > 0) {
      const childPath = points
        .map((p, idx) => {
          const val = metric === 'height' ? p.height : (metric === 'weight' ? p.weight : p.bmi);
          return `${idx === 0 ? 'M' : 'L'} ${xScale(p.ageMonths).toFixed(1)} ${yScale(val).toFixed(1)}`;
        })
        .join(' ');
      childSvg += `<path d="${childPath}" fill="none" stroke="#f43f5e" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />`;

      points.forEach((p, idx) => {
        const val = metric === 'height' ? p.height : (metric === 'weight' ? p.weight : p.bmi);
        const pct = metric === 'height' ? p.heightPct : (metric === 'weight' ? p.weightPct : p.bmiPct);
        const z = metric === 'height' ? p.heightZ : (metric === 'weight' ? p.weightZ : p.bmiZ);
        const cx = xScale(p.ageMonths);
        const cy = yScale(val);
        childSvg += `
          <circle class="chart-point" cx="${cx}" cy="${cy}" r="5.5" fill="#f43f5e" stroke="#ffffff" stroke-width="2"
            data-date="${p.date}"
            data-age="${WHOStandards.formatAge(p.ageMonths)}"
            data-val="${val} ${unit}"
            data-pct="${WHOStandards.formatPercentile(pct)}"
            data-z="${z >= 0 ? '+' : ''}${z}"
            style="cursor:pointer;"
          />`;
      });
    }

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:auto; display:block;" role="img" aria-label="WHO ${metricTitle} growth chart">
        ${gridSvg}
        ${curvesSvg}
        ${childSvg}
        <text x="${pad.left}" y="12" font-size="11" font-weight="700" fill="#0284c7">${metricTitle} • ${sex === 'boy' ? 'Boys' : 'Girls'} WHO Reference</text>
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-dot" style="background:#f43f5e;"></span> Child's Measurements</span>
        <span class="legend-item"><span class="legend-dot" style="background:#0284c7;"></span> WHO 50th Percentile (Median)</span>
        <span class="legend-item"><span class="legend-dot" style="background:rgba(14,165,233,0.25);"></span> Healthy 15th–85th Band</span>
        <span class="legend-item"><span class="legend-dot" style="background:#cbd5e1;"></span> 3rd / 97th Bounds</span>
      </div>
      <div class="chart-tooltip hidden"></div>
    `;

    const tooltip = container.querySelector('.chart-tooltip');
    container.querySelectorAll('.chart-point').forEach(pt => {
      pt.addEventListener('mouseenter', e => {
        const d = pt.dataset;
        tooltip.innerHTML = `<strong>${d.date}</strong> (Age ${d.age})<br/>Value: <strong>${d.val}</strong><br/>Percentile: <strong>${d.pct}</strong> (Z: ${d.z})`;
        tooltip.classList.remove('hidden');
        const rect = container.getBoundingClientRect();
        const ptRect = pt.getBoundingClientRect();
        tooltip.style.left = Math.min(rect.width - 170, Math.max(8, ptRect.left - rect.left + 10)) + 'px';
        tooltip.style.top = Math.max(8, ptRect.top - rect.top - 58) + 'px';
      });
      pt.addEventListener('mouseleave', () => {
        tooltip.classList.add('hidden');
      });
    });
  }

  function renderNutritionBars(container, nutrition) {
    if (!container) return;
    const rows = [
      { key: 'protein', label: '🥩 Protein & Iron', avg: nutrition.averages.protein, target: nutrition.targets.protein, pct: nutrition.adequacy.protein || 0 },
      { key: 'veggies', label: '🥦 Vegetables', avg: nutrition.averages.veggies, target: nutrition.targets.veggies, pct: nutrition.adequacy.veggies || 0 },
      { key: 'fruits', label: '🍎 Whole Fruits', avg: nutrition.averages.fruits, target: nutrition.targets.fruits, pct: nutrition.adequacy.fruits || 0 },
      { key: 'grains', label: '🌾 Whole Grains', avg: nutrition.averages.grains, target: nutrition.targets.grains, pct: nutrition.adequacy.grains || 0 },
      { key: 'dairy', label: '🥛 Dairy / Calcium', avg: nutrition.averages.dairy, target: nutrition.targets.dairy, pct: nutrition.adequacy.dairy || 0 },
      { key: 'water', label: '💧 Hydration (cups)', avg: nutrition.averages.water, target: nutrition.targets.water, pct: nutrition.adequacy.water || 0 }
    ];

    container.innerHTML = rows.map(r => {
      const capped = Math.min(100, r.pct);
      const color = r.pct >= 80 ? '#16a34a' : (r.pct >= 50 ? '#f59e0b' : '#dc2626');
      return `
        <div class="nut-bar-row">
          <div class="nut-bar-top">
            <span>${r.label}</span>
            <span>${r.avg} / ${r.target} svg (${r.pct}%)</span>
          </div>
          <div class="nut-track">
            <div class="nut-fill" style="width:${capped}%; background:${color};"></div>
          </div>
        </div>
      `;
    }).join('') + `
      <div class="nut-bar-row" style="margin-top:4px; padding-top:8px; border-top:1px dashed var(--border);">
        <div class="nut-bar-top">
          <span>🍬 Added Sugar (Limit ≤ ${nutrition.targets.sugarMax} svg/day)</span>
          <span style="color:${nutrition.averages.sugar > nutrition.targets.sugarMax ? 'var(--danger)' : 'var(--success)'};">
            ${nutrition.averages.sugar} svg/day
          </span>
        </div>
      </div>
    `;
  }

  return {
    renderGrowthChart,
    renderNutritionBars
  };
})();
