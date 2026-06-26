// ══════════════════════════════════════════
//  TABLET MATCHMAKER — app.js
// ══════════════════════════════════════════

const TOTAL_STEPS = 3;
let currentStep = 1;

const answers = { budgetMin: 1, budgetMax: 10 };
const multiSel = { scenario: [], spec: [] };
const MAX_MULTI = 3;

// Selected devices for compare
let compareSet = new Set();
let lastResults = [];

// ─── SCENARIO → devices.js field ───
const SCENARIO_FIELD = {
  nonton:    'scenario_nonton_score',
  game:      'scenario_game_score',
  anak:      'scenario_anak_score',
  gambar:    'scenario_gambar_score',
  office:    'scenario_office_score',
  editfoto:  'scenario_editfoto_score',
  editvideo: 'scenario_editvideo_score',
  nyatet:    'scenario_nyatet_score',
  meeting:   'scenario_meeting_score',
};

// ─── SCENARIO → fallback field (for "why") ───
const SCENARIO_TEXT_FIELD = {
  nonton:    'scenario_everyday',
  game:      'scenario_gaming',
  anak:      'scenario_student',
  gambar:    'scenario_creator',
  office:    'scenario_professional',
  editfoto:  'scenario_creator',
  editvideo: 'scenario_creator',
  nyatet:    'scenario_student',
  meeting:   'scenario_professional',
};

// ─── SPEC → devices.js field ───
const SPEC_FIELD = {
  layar:     'rating_display',
  processor: 'rating_performance',
  ram:       'rating_ram',
  storage:   'rating_storage',
  speaker:   'rating_speaker',
  network:   'rating_software',
  battery:   'rating_battery',
  desain:    'rating_build',
};

// ─── SCENARIO label ───
const SCENARIO_LABEL = {
  nonton: 'Nonton', game: 'Game', anak: 'Untuk Anak',
  gambar: 'Gambar', office: 'Office', editfoto: 'Edit Foto',
  editvideo: 'Edit Video', nyatet: 'Nyatet', meeting: 'Virtual Meeting',
};

// ─── SPEC label ───
const SPEC_LABEL = {
  layar: 'Layar', processor: 'Processor', ram: 'RAM', storage: 'Storage',
  speaker: 'Speaker', network: 'Konektivitas', battery: 'Baterai', desain: 'Desain',
};

// ══════════════════════════════
//  SCREEN NAVIGATION
// ══════════════════════════════
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function startQuiz() {
  // Reset all steps instantly (no animation) before showing quiz
  document.querySelectorAll('.step').forEach(s => {
    s.classList.remove('active');
    s.style.cssText = '';
  });
  document.querySelector('.step[data-step="1"]').classList.add('active');
  currentStep = 1;

  document.getElementById('progress-bar').style.width = '0%';
  document.getElementById('progress-label').textContent = '1 / 3';
  document.getElementById('btn-back').style.visibility = 'hidden';

  showScreen('quiz');
}

function restart() {
  answers.budgetMin = 1;
  answers.budgetMax = 10;
  multiSel.scenario = [];
  multiSel.spec = [];
  compareSet.clear();
  lastResults = [];

  document.querySelectorAll('.opt').forEach(o => o.classList.remove('selected'));
  document.querySelectorAll('.step').forEach(s => {
    s.classList.remove('active');
    s.style.cssText = '';
  });
  document.querySelector('.step[data-step="1"]').classList.add('active');
  currentStep = 1;

  document.getElementById('btn-next-2').disabled = true;
  document.getElementById('btn-next-3').disabled = true;
  document.getElementById('range-min').value = 1;
  document.getElementById('range-max').value = 10;
  updateBudget();

  showScreen('landing');
}

function goBack() {
  if (currentStep > 1) goToStep(currentStep - 1);
  else showScreen('landing');
}

function goToStep(n) {
  const dir = n > currentStep ? 'forward' : 'back';
  const prev = document.querySelector(`.step[data-step="${currentStep}"]`);
  const next = document.querySelector(`.step[data-step="${n}"]`);
  if (!next) return;

  // Animate OUT the current step
  if (prev && prev !== next) {
    prev.style.transition = 'opacity 0.22s ease, transform 0.25s ease';
    prev.style.opacity = '0';
    prev.style.transform = dir === 'forward' ? 'translateX(-28px)' : 'translateX(28px)';
  }

  // Prepare incoming step: position off-screen without transition
  const startX = dir === 'forward' ? '36px' : '-36px';
  next.style.transition = 'none';
  next.style.opacity = '0';
  next.style.transform = `translateX(${startX})`;
  next.classList.add('active');

  // Force reflow so browser registers the initial position
  next.offsetHeight; // eslint-disable-line no-unused-expressions

  // Animate IN the new step with spring bounce
  next.style.transition = 'opacity 0.42s ease, transform 0.5s cubic-bezier(0.34, 1.4, 0.64, 1)';
  next.style.opacity = '1';
  next.style.transform = 'translateX(0)';

  // Remove previous step after its exit animation
  const prevRef = prev;
  setTimeout(() => {
    if (prevRef && prevRef !== next) {
      prevRef.classList.remove('active');
      prevRef.style.cssText = '';
    }
  }, 280);

  // Clean up inline styles from incoming step after animation settles
  setTimeout(() => {
    next.style.cssText = '';
  }, 560);

  currentStep = n;

  const pct = ((n - 1) / TOTAL_STEPS) * 100;
  document.getElementById('progress-bar').style.width = pct + '%';
  document.getElementById('progress-label').textContent = `${n} / ${TOTAL_STEPS}`;
  document.getElementById('btn-back').style.visibility = n === 1 ? 'hidden' : 'visible';
}

function nextStep() {
  if (currentStep === 2 && multiSel.scenario.length === 0) return;
  if (currentStep === 3 && multiSel.spec.length === 0) return;

  if (currentStep < TOTAL_STEPS) {
    goToStep(currentStep + 1);
  } else {
    runMatch();
  }
}

// ══════════════════════════════
//  BUDGET RANGE SLIDER
// ══════════════════════════════
function updateBudget() {
  const rMin = document.getElementById('range-min');
  const rMax = document.getElementById('range-max');
  let minVal = parseInt(rMin.value);
  let maxVal = parseInt(rMax.value);

  if (minVal >= maxVal) {
    if (this === rMin) { minVal = maxVal - 1; rMin.value = minVal; }
    else               { maxVal = minVal + 1; rMax.value = maxVal; }
  }

  answers.budgetMin = minVal;
  answers.budgetMax = maxVal;

  const pct = 100 / 10;
  const fillLeft  = (minVal - 1) * pct;
  const fillRight = (10 - maxVal) * pct;
  const fill = document.getElementById('range-fill');
  fill.style.left  = fillLeft + '%';
  fill.style.right = fillRight + '%';

  document.getElementById('budget-min-label').textContent = formatJuta(minVal);
  document.getElementById('budget-max-label').textContent = maxVal >= 10 ? 'Rp 10 Juta+' : formatJuta(maxVal);
}

function formatJuta(n) { return `Rp ${n} Juta`; }

// Init slider on page load
document.addEventListener('DOMContentLoaded', updateBudget);

// ══════════════════════════════
//  MULTI-SELECT
// ══════════════════════════════
function toggleMulti(el) {
  const key = el.dataset.key;
  const val = el.dataset.val;
  const arr = multiSel[key];

  if (el.classList.contains('selected')) {
    el.classList.remove('selected');
    arr.splice(arr.indexOf(val), 1);
  } else {
    if (arr.length >= MAX_MULTI) {
      const oldest = arr.shift();
      document.querySelector(`.opt[data-key="${key}"][data-val="${oldest}"]`)?.classList.remove('selected');
    }
    arr.push(val);
    el.classList.add('selected');
  }

  const btnId = key === 'scenario' ? 'btn-next-2' : 'btn-next-3';
  document.getElementById(btnId).disabled = arr.length === 0;
}

// ══════════════════════════════
//  MATCHING
// ══════════════════════════════
function runMatch() {
  showScreen('loading');
  const matches = scoreDevices(DEVICES_DATA);
  setTimeout(() => showResults(matches), 600);
}

function scoreDevices(devs) {
  const budMin = answers.budgetMin * 1_000_000;
  const budMax = answers.budgetMax >= 10 ? Infinity : answers.budgetMax * 1_000_000;

  return devs.map(dev => {
    // Budget filter — device price range must overlap user budget
    const devMin = dev.price_min || 0;
    const devMax = dev.price_max || Infinity;
    if (devMin > budMax || devMax < budMin) return null;

    // Scenario score (avg of selected)
    const scenVals = multiSel.scenario.map(s => {
      const field = SCENARIO_FIELD[s];
      return field && dev[field] != null ? parseFloat(dev[field]) : (dev.rating_value || 5);
    });
    const scenScore = avg(scenVals);

    // Spec score (avg of selected)
    const specVals = multiSel.spec.map(s => {
      const field = SPEC_FIELD[s];
      return field && dev[field] != null ? parseFloat(dev[field]) : 5;
    });
    const specScore = avg(specVals);

    // Budget proximity bonus (closer to middle of budget = slightly better)
    const devMid = (devMin + Math.min(devMax, budMax)) / 2;
    const budMid = (budMin + (budMax === Infinity ? budMin + 3_000_000 : budMax)) / 2;
    const proximity = Math.max(0, 10 - Math.abs(devMid - budMid) / 500_000);
    const budgetScore = Math.min(10, proximity);

    const finalScore = scenScore * 0.60 + specScore * 0.30 + budgetScore * 0.10;

    return { ...dev, _scenScore: scenScore, _specScore: specScore, _score: finalScore };
  })
  .filter(Boolean)
  .sort((a, b) => b._score - a._score)
  .slice(0, 5);
}

function avg(arr) {
  if (!arr.length) return 5;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

// ══════════════════════════════
//  RESULTS
// ══════════════════════════════
function showResults(matches) {
  compareSet.clear();
  lastResults = matches;

  if (!matches.length) { showScreen('noresults'); return; }
  showScreen('results');

  // Subtitle
  const scenLabels = multiSel.scenario.map(s => SCENARIO_LABEL[s]).join(', ');
  const specLabels = multiSel.spec.map(s => SPEC_LABEL[s]).join(', ');
  const budMinLabel = formatJuta(answers.budgetMin);
  const budMaxLabel = answers.budgetMax >= 10 ? '10 Juta+' : formatJuta(answers.budgetMax);
  document.getElementById('results-subtitle').textContent =
    `Budget ${budMinLabel} – ${budMaxLabel}  ·  Skenario: ${scenLabels}  ·  Prioritas: ${specLabels}`;

  const list = document.getElementById('results-list');
  list.innerHTML = '';
  matches.forEach((dev, i) => {
    const card = buildCard(dev, i);
    card.style.animation = `cardSpringIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both`;
    card.style.animationDelay = `${i * 90}ms`;
    list.appendChild(card);
  });

  updateCompareBar();
}

function buildCard(dev, idx) {
  const rankEmoji = ['🥇','🥈','🥉'][idx] || `#${idx+1}`;
  const rankClass = ['rank-1','rank-2','rank-3'][idx] || 'rank-other';
  const score = dev._score;
  const [badgeClass, badgeText] =
    score >= 8   ? ['badge-top',  '⭐ SANGAT COCOK'] :
    score >= 6.5 ? ['badge-good', '👍 COCOK']        :
                   ['badge-ok',   '🤔 LUMAYAN'];

  const card = document.createElement('div');
  card.className = 'result-card';
  card.dataset.idx = idx;

  // ── Why this for you (top scenario text) ──
  let bestScen = multiSel.scenario[0];
  let bestVal  = -1;
  multiSel.scenario.forEach(s => {
    const f = SCENARIO_FIELD[s];
    const v = f ? (parseFloat(dev[f]) || 0) : 0;
    if (v > bestVal) { bestVal = v; bestScen = s; }
  });
  const textField = SCENARIO_TEXT_FIELD[bestScen];
  const whyText   = (textField && dev[textField]) ? dev[textField] : (dev.for_whom || '');

  // ── Pros/Cons → bullet split ──
  const prosBullets  = splitBullets(dev.pros);
  const consBullets  = splitBullets(dev.cons);
  const forBullets   = splitBullets(dev.for_whom);
  const skipBullets  = splitBullets(dev.not_for_whom);

  const ytLink = dev.link_review
    ? `<a class="yt-link" href="${dev.link_review}" target="_blank" rel="noopener">
         <span class="yt-icon">▶</span> TONTON FULL REVIEW DI YOUTUBE
       </a>`
    : '';

  card.innerHTML = `
    <div class="card-top">
      <div class="card-checkbox" onclick="toggleCompare(${idx})" title="Pilih untuk dibandingkan"></div>
      <div class="card-rank ${rankClass}">${rankEmoji}</div>
      <div class="card-info">
        <div class="card-brand">${dev.brand} · TABLET · ${dev.os.toUpperCase()}</div>
        <div class="card-name">${dev.name}</div>
        <div class="card-price">${fmtPrice(dev.price_min, dev.price_max)}</div>
      </div>
      <span class="card-badge ${badgeClass}">${badgeText}</span>
    </div>

    <div class="card-scores">
      <div class="score-row">
        <span class="score-label">SKENARIO</span>
        <div class="score-bar-wrap"><div class="score-bar sken-bar" style="width:${dev._scenScore*10}%"></div></div>
        <span class="score-val">${dev._scenScore.toFixed(1)}</span>
      </div>
      <div class="score-row">
        <span class="score-label">PRIORITAS SPEC</span>
        <div class="score-bar-wrap"><div class="score-bar spec-bar" style="width:${dev._specScore*10}%"></div></div>
        <span class="score-val">${dev._specScore.toFixed(1)}</span>
      </div>
    </div>

    <button class="card-detail-btn" onclick="toggleDetail(this)">
      <span>LIHAT DETAIL LENGKAP</span>
      <span class="detail-arrow">▼</span>
    </button>

    <div class="card-detail">
      <div class="detail-section">
        <div class="detail-label lbl-pros">✓ KELEBIHAN UTAMA</div>
        <ul class="detail-bullets pros">${prosBullets.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <div class="detail-section">
        <div class="detail-label lbl-cons">✕ KEKURANGAN UTAMA</div>
        <ul class="detail-bullets cons">${consBullets.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <div class="detail-section">
        <div class="detail-label lbl-for">→ COCOK BUAT SIAPA</div>
        <ul class="detail-bullets for">${forBullets.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <div class="detail-section">
        <div class="detail-label lbl-skip">! SKIP JIKA</div>
        <ul class="detail-bullets skip">${skipBullets.map(b => `<li>${b}</li>`).join('')}</ul>
      </div>
      <div class="detail-section">
        <div class="detail-label lbl-opini">💬 OPINI JUJUR</div>
        <div class="detail-opini">${dev.personal_opinion || ''}</div>
      </div>
      ${dev.notes ? `<div class="detail-section">
        <div class="detail-label lbl-opini">📝 CATATAN KHUSUS</div>
        <ul class="detail-bullets for">${splitBullets(dev.notes).map(b=>`<li>${b}</li>`).join('')}</ul>
      </div>` : ''}
      ${ytLink}
    </div>
  `;
  return card;
}

function toggleDetail(btn) {
  btn.classList.toggle('open');
  const panel = btn.nextElementSibling;
  panel.classList.toggle('open');
}

// ─── Split long text into bullet array ───
function splitBullets(text) {
  if (!text) return [];
  // Split on: newline, ".\n", numbered list "1. 2.", or period followed by capital
  return text
    .split(/\n|(?<=\.)\s+(?=[A-Z0-9À-ɏ])|(?<=\.)(?=[A-Z][a-z])/)
    .map(s => s.trim())
    .filter(s => s.length > 4);
}

// ══════════════════════════════
//  COMPARE
// ══════════════════════════════
function toggleCompare(idx) {
  const card = document.querySelector(`.result-card[data-idx="${idx}"]`);
  const box  = card.querySelector('.card-checkbox');

  if (compareSet.has(idx)) {
    compareSet.delete(idx);
    card.classList.remove('compare-selected');
    box.textContent = '';
  } else {
    if (compareSet.size >= 2) {
      // Deselect first selected
      const oldest = [...compareSet][0];
      compareSet.delete(oldest);
      const oldCard = document.querySelector(`.result-card[data-idx="${oldest}"]`);
      oldCard?.classList.remove('compare-selected');
      oldCard?.querySelector('.card-checkbox')?.textContent && (oldCard.querySelector('.card-checkbox').textContent = '');
    }
    compareSet.add(idx);
    card.classList.add('compare-selected');
    box.textContent = '✓';
  }
  updateCompareBar();
}

function updateCompareBar() {
  const count = compareSet.size;
  const btn = document.getElementById('btn-compare');
  const label = document.getElementById('compare-count');
  btn.disabled = count < 2;
  if (count === 0) label.textContent = 'Centang 2 tablet di atas untuk dibandingkan';
  else if (count === 1) label.textContent = '1 tablet dipilih — pilih 1 lagi';
  else label.textContent = `${count} tablet dipilih`;
}

function showCompare() {
  if (compareSet.size < 2) return;
  const [i1, i2] = [...compareSet];
  const d1 = lastResults[i1];
  const d2 = lastResults[i2];
  renderCompare(d1, d2);
  showScreen('compare');
}

function renderCompare(d1, d2) {
  const specRows = multiSel.spec.map(s => {
    const f = SPEC_FIELD[s];
    const v1 = parseFloat(d1[f]) || 0;
    const v2 = parseFloat(d2[f]) || 0;
    const w1 = v1 > v2 ? 'cmp-better' : '';
    const w2 = v2 > v1 ? 'cmp-better' : '';
    return `<tr>
      <td>${SPEC_LABEL[s]}</td>
      <td class="${w1}"><span class="cmp-score ${w1}">${v1}/10</span></td>
      <td class="${w2}"><span class="cmp-score ${w2}">${v2}/10</span></td>
    </tr>`;
  }).join('');

  const scenRows = multiSel.scenario.map(s => {
    const f = SCENARIO_FIELD[s];
    const v1 = parseFloat(d1[f]) || 0;
    const v2 = parseFloat(d2[f]) || 0;
    const w1 = v1 > v2 ? 'cmp-better' : '';
    const w2 = v2 > v1 ? 'cmp-better' : '';
    return `<tr>
      <td>${SCENARIO_LABEL[s]}</td>
      <td class="${w1}"><span class="cmp-score ${w1}">${v1}/10</span></td>
      <td class="${w2}"><span class="cmp-score ${w2}">${v2}/10</span></td>
    </tr>`;
  }).join('');

  const s1 = d1._score, s2 = d2._score;
  const w1h = s1 >= s2 ? 'winner' : '', w2h = s2 >= s1 ? 'winner' : '';

  document.getElementById('compare-table-wrap').innerHTML = `
    <table class="compare-table">
      <thead>
        <tr>
          <th></th>
          <th class="${w1h}">${d1.name}${s1 >= s2 ? ' ⭐' : ''}</th>
          <th class="${w2h}">${d2.name}${s2 >= s1 ? ' ⭐' : ''}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>HARGA</td>
          <td>${fmtPrice(d1.price_min, d1.price_max)}</td>
          <td>${fmtPrice(d2.price_min, d2.price_max)}</td>
        </tr>
        <tr>
          <td>SKOR SKENARIO</td>
          <td><span class="cmp-score ${d1._scenScore >= d2._scenScore ? 'cmp-better' : ''}">${d1._scenScore.toFixed(1)}/10</span></td>
          <td><span class="cmp-score ${d2._scenScore >= d1._scenScore ? 'cmp-better' : ''}">${d2._scenScore.toFixed(1)}/10</span></td>
        </tr>
        <tr>
          <td>SKOR SPEC</td>
          <td><span class="cmp-score ${d1._specScore >= d2._specScore ? 'cmp-better' : ''}">${d1._specScore.toFixed(1)}/10</span></td>
          <td><span class="cmp-score ${d2._specScore >= d1._specScore ? 'cmp-better' : ''}">${d2._specScore.toFixed(1)}/10</span></td>
        </tr>
        <tr><td colspan="3" style="background:var(--bg);font-size:0.7rem;font-weight:800;letter-spacing:0.1em;color:var(--muted);padding:0.5rem 1rem;">SKENARIO KAMU</td></tr>
        ${scenRows}
        <tr><td colspan="3" style="background:var(--bg);font-size:0.7rem;font-weight:800;letter-spacing:0.1em;color:var(--muted);padding:0.5rem 1rem;">PRIORITAS SPEC KAMU</td></tr>
        ${specRows}
        <tr>
          <td>OPINI JUJUR</td>
          <td style="font-size:0.78rem;font-style:italic;color:var(--muted)">${(d1.personal_opinion||'').slice(0,200)}...</td>
          <td style="font-size:0.78rem;font-style:italic;color:var(--muted)">${(d2.personal_opinion||'').slice(0,200)}...</td>
        </tr>
        ${d1.link_review || d2.link_review ? `<tr>
          <td>FULL REVIEW</td>
          <td>${d1.link_review ? `<a href="${d1.link_review}" target="_blank" style="color:var(--red);font-weight:700;font-size:0.78rem;">▶ Tonton</a>` : '—'}</td>
          <td>${d2.link_review ? `<a href="${d2.link_review}" target="_blank" style="color:var(--red);font-weight:700;font-size:0.78rem;">▶ Tonton</a>` : '—'}</td>
        </tr>` : ''}
      </tbody>
    </table>
  `;
}

// ══════════════════════════════
//  HELPERS
// ══════════════════════════════
function fmtPrice(min, max) {
  const fmt = n => {
    n = parseInt(n);
    return n >= 1_000_000 ? `Rp ${(n/1_000_000).toFixed(0)} Juta` : `Rp ${n.toLocaleString()}`;
  };
  if (!min && !max) return 'Harga tidak tersedia';
  if (!max || max === 0) return `Mulai ${fmt(min)}`;
  return `${fmt(min)} – ${fmt(max)}`;
}
