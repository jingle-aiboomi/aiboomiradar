var EDITIONS = [];
/* ============================================================
   AIRadar search — concept-aware scoring search
   Matches company names, founders, sectors, snippets and the
   full write-ups, and understands problem statements by
   expanding query words into related domain vocabulary.
   ============================================================ */
const STOP = new Set(('a an the and or of for to in on at by with from is are was were be been being that this these those ' +
  'it its as we our us you your they their he she who whom which what when where how why not no any some all can could ' +
  'will would should do does did done have has had into out up down over under about across than then them if but so ' +
  'such very more most other others one two i me my mine startup startups company companies india indian ai').split(' '));

/* Clusters of related domain vocabulary. Any word in a cluster is
   treated as a soft match for any other word in the same cluster,
   so "doctor" finds clinical products, "hiring" finds recruitment. */
const CONCEPTS = [
  ['health','healthcare','medical','clinical','patient','doctor','physician','clinic','hospital','care','ehr','emr','nurse','diagnosis','diagnostic','medicare','provider','dental','dentist','therapy','wellness','radiology','oncology','pharma','prescription','lab'],
  ['insurance','claim','denial','payer','eligibility','underwriting','coverage','billing','reimbursement','rcm','deductible','copay','policyholder','adjuster'],
  ['finance','financial','fintech','bank','banking','lending','loan','mortgage','credit','payment','accounting','bookkeeping','tax','audit','treasury','investment','equity','trading','invoice','ledger','reconciliation','borrower','collections','wealth'],
  ['hiring','hire','recruit','recruitment','recruiter','talent','candidate','resume','interview','staffing','workforce','employee','onboarding','payroll','hr'],
  ['support','service','ticket','helpdesk','chatbot','cx','resolution','complaint','query','agent','inbox','escalation','customer'],
  ['sales','gtm','crm','pipeline','revenue','outbound','lead','prospect','deal','quota','buyer','seller','conversion','funnel'],
  ['marketing','ad','ads','advertising','campaign','seo','brand','creative','content','growth','performance','audience','engagement','copywriting','influencer'],
  ['voice','speech','audio','call','calling','telephony','ivr','tts','conversation','conversational','phone','dialogue','speaking','accent','transcription'],
  ['code','coding','developer','engineer','engineering','software','programming','devtools','api','deploy','deployment','testing','debug','repository','github','qa','review','sdk','frontend','backend','stack'],
  ['infrastructure','infra','gpu','cloud','compute','inference','model','llm','training','latency','serving','pipeline','platform','observability','monitoring','orchestration','memory','embedding','rag','vector','fine','tuning','evaluation','eval','integration','middleware'],
  ['security','cyber','cybersecurity','vulnerability','threat','breach','compliance','governance','risk','privacy','attack','appsec','fraud','authentication','audit','regulation','regulatory','identity','authorization','credential','permission','rbac','sso','provisioning'],
  ['legal','law','lawyer','attorney','contract','litigation','court','judgment','paralegal','counsel','case'],
  ['agriculture','agri','farmer','farm','crop','kisan','harvest','soil','livestock','rural','irrigation'],
  ['manufacturing','factory','industrial','production','plant','machine','machinery','quality','inspection','defect','maintenance','equipment','shopfloor','vision'],
  ['retail','ecommerce','commerce','shop','shopping','store','d2c','catalog','merchandising','listing','consumer','checkout','cart','sku'],
  ['supply','chain','logistics','warehouse','inventory','shipping','procurement','fulfilment','fulfillment','delivery','vendor','freight'],
  ['education','learning','student','teacher','edtech','training','course','curriculum','school','skill','tutor'],
  ['video','image','photo','visual','media','film','editing','camera','footage','render','animation','avatar','thumbnail'],
  ['data','analytics','dashboard','insight','report','intelligence','research','bi','metric','benchmark','signal','due','diligence'],
  ['agentic','autonomous','copilot','assistant','automation','workflow','bot','automate','multiagent','reasoning'],
  ['design','ux','ui','interface','prototype','figma','wireframe','layout'],
  ['real','estate','property','construction','contractor','building','architecture','landscaping','takeoff','estimation','blueprint'],
  ['salon','spa','restaurant','hotel','booking','appointment','local','beauty','hospitality','reservation','scheduling'],
  ['document','pdf','paperwork','form','filing','extraction','ocr','parsing','summarization','note','notes'],
  ['translation','multilingual','language','localization','dubbing','regional','vernacular','hindi'],
  ['energy','battery','solar','power','grid','ev','charging','emission','carbon','sustainability','climate'],
  ['search','discovery','recommendation','ranking','personalization','relevance'],
  ['mental','loneliness','companion','emotional','empathy','wellbeing','lonely'],
  ['enterprise','saas','b2b','business','operations','ops','back','office','productivity','team','internal'],
];

function stem(w){
  if (w.length > 4){
    if (w.endsWith('ing')) return w.slice(0, -3);
    if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
    if (w.endsWith('ed'))  return w.slice(0, -2);
    if (w.endsWith('es'))  return w.slice(0, -2);
    if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  }
  return w;
}
function tokenize(s){
  return (String(s).toLowerCase().match(/[a-z0-9+#.]{2,}/g) || [])
    .map(t => t.replace(/^\.+|\.+$/g, ''))
    .filter(t => t && !STOP.has(t))
    .map(stem);
}

/* word -> Set of related words (both directions, stemmed) */
const SYN = (() => {
  const m = new Map();
  CONCEPTS.forEach(group => {
    const g = group.map(stem);
    g.forEach(w => {
      if (!m.has(w)) m.set(w, new Set());
      g.forEach(o => { if (o !== w) m.get(w).add(o); });
    });
  });
  return m;
})();

const FIELDS = [
  ['_tYear',     12],
  ['_tName',     14],
  ['_tSector',    9],
  ['_tSnippet',   7],
  ['_tFounders',  7],
  ['_tPost',      2.5],
];

function indexCompanies(list){
  list.forEach(c => {
    c._tName     = new Set(tokenize(c.name));
    c._tFounders = new Set(tokenize(c.founders));
    c._tSector   = new Set(tokenize(c.sector));
    c._tSnippet  = new Set(tokenize(c.snippet));
    c._tPost     = new Set(tokenize(c.post));
    c._tYear     = new Set(c.founded ? [String(c.founded)] : []);
    c._hay = (c.name + ' ' + c.founders + ' ' + c.sector + ' ' + c.snippet + ' ' + (c.founded || '') + ' ' + c.post).toLowerCase();
  });
}

/* does a query token hit this field's token set? 1 = direct, 0.4 = related concept */
function hit(qt, set, syns){
  if (set.has(qt)) return 1;
  for (const t of set){
    if (qt.length >= 3 && (t.startsWith(qt) || qt.startsWith(t))) return 0.85;
  }
  if (syns) for (const s of syns){ if (set.has(s)) return 0.4; }
  return 0;
}

/* Pulls founding-year intent out of a query and returns a predicate plus the
   leftover text, so "healthcare 2023" or "voice agents since 2022" both work. */
const THIS_YEAR = 2026;
function parseYearIntent(raw){
  let rest = ' ' + raw + ' ', pred = null, label = null;
  const take = (m) => { rest = rest.replace(m[0], ' '); };
  let m;
  if ((m = rest.match(/\b(?:pre|before|prior to|earlier than|older than)[\s-]*((?:19|20)\d{2})\b/))){
    const y = +m[1]; pred = v => v < y; label = 'before ' + y; take(m);
  } else if ((m = rest.match(/\b(?:after|post)[\s-]*((?:19|20)\d{2})\b/))){
    const y = +m[1]; pred = v => v > y; label = 'after ' + y; take(m);
  } else if ((m = rest.match(/\b(?:since|from|starting)[\s-]*((?:19|20)\d{2})\b/))
          || (m = rest.match(/\b((?:19|20)\d{2})\s*(?:onwards?|\+)\b/))){
    const y = +m[1]; pred = v => v >= y; label = y + ' onwards'; take(m);
  } else if ((m = rest.match(/\b(?:between\s+)?((?:19|20)\d{2})\s*(?:-|–|—|to|and|until|through)\s*((?:19|20)\d{2})\b/))){
    const a = +m[1], b = +m[2], lo = Math.min(a,b), hi = Math.max(a,b);
    pred = v => v >= lo && v <= hi; label = lo + '–' + hi; take(m);
  } else if ((m = rest.match(/\blast\s+(\d{1,2})\s*(?:years?|yrs?)\b/))){
    const y = THIS_YEAR - (+m[1]); pred = v => v >= y; label = 'last ' + m[1] + ' years'; take(m);
  } else if ((m = rest.match(/\b((?:19|20)\d0)s\b/))){
    const d = +m[1]; pred = v => v >= d && v <= d + 9; label = d + 's'; take(m);
  } else {
    const years = [...rest.matchAll(/\b((?:19|20)\d{2})\b/g)].map(x => +x[1])
                    .filter(y => y >= 1990 && y <= THIS_YEAR + 1);
    if (years.length){
      const set = new Set(years);
      pred = v => set.has(v); label = years.join(', ');
      years.forEach(y => { rest = rest.replace(new RegExp('\\b' + y + '\\b'), ' '); });
    }
  }
  // strip now-orphaned connector words like "founded", "est", "started"
  if (pred) rest = rest.replace(/\b(founded|found|est|established|started|launched|incorporated|in|from|of|the|companies|startups)\b/g, ' ');
  return { pred, label, rest: rest.trim().replace(/\s+/g, ' ') };
}

function search(query, list){
  let raw = String(query).toLowerCase().trim();
  if (!raw) return list.map(c => ({ c, score: 0 }));

  // founding-year intent filters the pool first, then the rest is searched normally
  const yi = parseYearIntent(raw);
  if (yi.pred){
    list = list.filter(c => c.founded && yi.pred(c.founded));
    if (!yi.rest) return list.slice().sort((a, b) => (b.founded - a.founded) || (b.seq - a.seq))
                             .map(c => ({ c, score: 100 }));
    raw = yi.rest;
  }

  const qTokens = [...new Set(tokenize(raw))];
  if (!qTokens.length){
    return list.filter(c => c._hay.includes(raw)).map(c => ({ c, score: 1 }));
  }
  const need = qTokens.length >= 3 ? Math.ceil(qTokens.length * 0.6) : 1;
  const out = [];
  for (const c of list){
    let score = 0, matched = 0, strong = 0;
    for (const qt of qTokens){
      const syns = SYN.get(qt);
      let best = 0;
      for (const [f, w] of FIELDS){
        const q = hit(qt, c[f], syns);
        if (q > 0) best = Math.max(best, q * w);
      }
      if (best > 0){ score += best; matched++; if (best >= 2.5) strong++; }
    }
    if (matched < need) continue;
    if (strong === 0) continue;                      // concept-only noise guard
    score *= 1 + (matched / qTokens.length) * 0.5;   // reward full coverage
    if (c._hay.includes(raw)) score += 10;           // exact phrase in the text
    if (c.name.toLowerCase().startsWith(raw)) score += 25;
    out.push({ c, score });
  }
  out.sort((a, b) => b.score - a.score || b.c.seq - a.c.seq);
  if (!out.length) return out;
  // trim the long tail of faint matches relative to the best hit
  const floor = Math.max(out[0].score * 0.22, 3.5);
  return out.filter(x => x.score >= floor);
}

let DATA = [];
let LISTS_DATA = null;

let CONTENT = {};

function md(s){
  const d = document.createElement('div'); d.textContent = s; s = d.innerHTML;
  s = s.replace(/\[([^\]]+)\]\((mailto:[^)\s]+|https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/==([^=]+)==/g, '<span class="hl">$1</span>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

function applyContent(){
  document.querySelectorAll('[data-c]').forEach(el => {
    const v = CONTENT[el.dataset.c];
    if (typeof v !== 'string' || !v.trim()) return;
    const h = md(v);
    if (el.innerHTML !== h) el.innerHTML = h;   // already baked in at build: no repaint
  });
  document.querySelectorAll('[data-c-href]').forEach(el => {
    let v = CONTENT[el.dataset.cHref];
    if (typeof v !== 'string' || !v.trim()) return;
    v = v.trim();
    const m = v.match(/^\[[^\]]*\]\(([^)]+)\)$/); // unwrap [label](url)
    if (m) v = m[1];
    if (/^(https?:|mailto:|#)/.test(v)) el.setAttribute('href', v);
  });
  document.querySelectorAll('[data-c-placeholder]').forEach(el => {
    const v = CONTENT[el.dataset.cPlaceholder];
    if (typeof v === 'string' && v.trim()) el.setAttribute('placeholder', v.trim());
  });
  if (CONTENT.meta_title) document.title = CONTENT.meta_title;
}

async function init(){
  // all three data files are requested together (and preloaded from index.html),
  // and revalidated against the server so repeat visits reuse the cached copy
  const get = u => fetch(u).then(r => r.ok ? r.json() : Promise.reject(new Error(u + ' ' + r.status)));
  const pContent = get('data/content.json').catch(() => null);
  const pData = get('data/companies.json');
  const pEd = get('data/editions.json').catch(() => null);
  const pLists = get('data/lists.json').catch(() => null);
  pData.catch(() => {});
  const c = await pContent;
  if (c) CONTENT = c;   // content is optional; page keeps its built-in copy
  applyContent();
  try{
    DATA = await pData;
    const ed = await pEd;
    if (ed) EDITIONS = ed;
    LISTS_DATA = await pLists;
    boot();
  }catch(err){
    document.getElementById('count').textContent = '// could not load data/companies.json — check the file for a JSON syntax error (jsonlint.com)';
    console.error(err);
  }
}

function boot(){
// exact, always-current stats
  const startupsEl = document.getElementById('stat-startups');
  if (startupsEl) startupsEl.textContent = DATA.length;
  const foundersEl = document.getElementById('stat-founders');
  if (foundersEl){
    const set = new Set();
    DATA.forEach(c => c.founders.split(/,|\band\b|&/).forEach(f => { f = f.trim(); if (f.length > 2) set.add(f.toLowerCase()); }));
    foundersEl.textContent = set.size;
  }
  const subEl = document.getElementById('radar-sub');
  if (subEl){
    const tpl = (CONTENT.signals_sub && CONTENT.signals_sub.trim()) || '// every company we have profiled · {N} and counting';
    subEl.textContent = tpl.replace('{N}', DATA.length);
  }
  // build the search index (names, founders, sectors, snippets, full write-ups)
  indexCompanies(DATA);

  const grid = document.getElementById('grid');
const count = document.getElementById('count');
const empty = document.getElementById('empty');
const overlay = document.getElementById('overlay');
const chipsEl = document.getElementById('chips');
let lastFocus = null;
// Open on eight full rows. The grid is 4/3/2/1 columns by width, so that is
// 32 / 24 / 16 / 8 cards and never a ragged last row.
const ROWS_FIRST = 8, NEXT_BATCH = 24;
const gridCols = () => {
  const t = getComputedStyle(document.getElementById('grid')).gridTemplateColumns;
  return Math.max(1, t.split(' ').filter(Boolean).length);
};
const state = { q: '', sector: 'All', era: 'all', format: 'all', sort: 'date-desc', userSort: false,
                shown: 0 };   // 0 = not sized yet; render() resolves it from the column count
// A narrowed list is a deliberate browse, so it is never truncated.
const isFiltered = () => !!state.q || state.sector !== 'All' || state.era !== 'all' || state.format !== 'all';
const edOf = c => EDITIONS.find(e => e.n === c.edition) || null;

function inEra(c){
  const e = state.era;
  if (e === 'all') return true;
  const y = c.founded;
  if (!y) return false;
  if (e === 'pre2020') return y < 2020;
  if (e.includes('-')){ const [a,b] = e.split('-').map(Number); return y >= a && y <= b; }
  return y === Number(e);
}

function esc(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML;}
function pad(n){return String(n).padStart(3,'0');}

// build sector chips
const sectorCounts = {};
DATA.forEach(c => sectorCounts[c.sector] = (sectorCounts[c.sector]||0)+1);
const sectors = ['All', ...Object.keys(sectorCounts).sort((a,b)=>sectorCounts[b]-sectorCounts[a])];
chipsEl.innerHTML = sectors.map(s =>
  `<button class="chip${s==='All'?' active':''}" data-s="${esc(s)}">${esc(s)}<span class="c">${s==='All'?DATA.length:sectorCounts[s]}</span></button>`
).join('');
chipsEl.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.sector = chip.dataset.s;
  state.shown = 0;
  chipsEl.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === chip));
  apply();
});

const sortEl = document.getElementById('sort');
document.getElementById('search').addEventListener('input', e => {
  state.q = e.target.value.trim();
  state.shown = 0;
  // while searching, order by best match unless the reader picked an order
  if (!state.userSort){
    state.sort = state.q ? 'relevance' : 'date-desc';
    sortEl.value = state.sort;
  }
  apply();
});
sortEl.addEventListener('change', e => { state.sort = e.target.value; state.userSort = true; apply(); });
const eraEl = document.getElementById('era');
if (eraEl) eraEl.addEventListener('change', e => { state.era = e.target.value; state.shown = 0; apply(); });

function apply(){
  const pool = DATA.filter(c =>
    (state.sector === 'All' || c.sector === state.sector) && inEra(c) &&
    (state.format === 'all' || (state.format === 'weekly' ? !!c.edition : !c.edition)));
  const scored = state.q ? search(state.q, pool) : pool.map(c => ({ c, score: 0 }));
  let list = scored.map(x => x.c);            // search() returns best-match order
  if (state.sort !== 'relevance' || !state.q){
    const [key, dir] = (state.sort === 'relevance' ? 'date-desc' : state.sort).split('-');
    list = list.slice().sort((a,b) => {
      if (key === 'date'){
        const r = a.iso.localeCompare(b.iso);
        if (r === 0 && a.edition && a.edition === b.edition){
          // an edition's five share one date, so order them by position and
          // let the chosen direction decide: newest-first lists 05 down to 01
          const rp = (a.edition_pos || 0) - (b.edition_pos || 0);
          return dir === 'asc' ? rp : -rp;
        }
        return dir === 'asc' ? r : -r;
      }
      const r = a.name.localeCompare(b.name, undefined, {sensitivity:'base'});
      return dir === 'asc' ? r : -r;
    });
  }
  render(list);
}

const pad2 = n => String(n).padStart(2,'0');
const SHORT_SECTOR = {
  'Horizontal AI':'horizontal AI','AI Infra & Dev Tooling':'developer tools',
  'Healthcare AI':'healthcare','Financial Services AI':'financial services',
  'Industrial & Physical AI':'industrial','Commerce, Retail & Supply AI':'commerce',
  'Consumer AI':'consumer','Legal & Professional AI':'legal','AI-Native Services':'AI-native services'
};
const shortSector = s => SHORT_SECTOR[s] || String(s||'').replace(/\s*AI$/,'').toLowerCase();
const listOf = a => a.length < 2 ? (a[0]||'') : a.slice(0,-1).join(', ') + ' and ' + a[a.length-1];

// The theme is optional. Most weeks there will not be one, so the section
// writes its own headline from the five companies instead.
function editionHeadline(e, cos){
  if (e.theme) return e.theme;
  const n = cos.length;
  return n === 5 ? 'Five on the radar this week.' : `${n} on the radar this week.`;
}
function editionStandfirst(e, cos){
  if (e.hook) return e.hook;
  // a company's own short label ("Cybersecurity") reads better than its broad sector
  const secs = [...new Set(cos.map(c => c.area ? c.area.toLowerCase() : shortSector(c.sector)))];
  const years = cos.map(c => c.founded).filter(Boolean);
  let line = secs.length > 1
    ? listOf(secs).replace(/^./, m => m.toUpperCase()) + '.'
    : 'All of them in ' + secs[0] + '.';
  const WORD = {3:'Three',4:'Four',5:'Five',6:'Six'};
  if (secs.length === cos.length) line += ' ' + (WORD[cos.length] || cos.length) + ' companies, ' + (WORD[secs.length] || secs.length).toLowerCase() + ' sectors, no overlap.';
  if (years.length === cos.length){
    const lo = Math.min(...years), hi = Math.max(...years);
    if (lo !== hi) line += ' Founded between ' + lo + ' and ' + hi + '.';
  }
  return line;
}

const firstLine = t => { const s = String(t||'').trim().split(/\n\n/)[0]; return s.length > 120 ? s.slice(0,117).trim()+'…' : s; };

function editionBlock(c){
  const e = edOf(c);
  if (!e) return '';
  const sibs = e.companies.map(q => DATA.find(x => x.seq === q)).filter(Boolean)
    .map(x => x.seq === c.seq ? `<span class="m-ed-sib self">${esc(x.name)}</span>`
                              : `<button class="m-ed-sib" data-jump="${x.n}">${esc(x.name)}</button>`).join('');
  const cos = e.companies.map(q => DATA.find(x => x.seq === q)).filter(Boolean);
  const head = e.theme ? `<div class="m-ed-theme">${esc(e.theme)}</div>` : '';
  const hook = e.theme && e.hook ? `<p class="m-ed-hook">${esc(e.hook)}</p>`
                                 : `<p class="m-ed-hook">Published together on ${esc(e.date)}. The other four:</p>`;
  return `<div class="m-ed"><div class="m-ed-h">// AIRadar Weekly · Edition ${pad2(e.n)} · ${esc(e.date)}</div>`
    + head + hook
    + `<div class="m-ed-sibs">${sibs}</div>`
    + `<a class="m-ed-link" href="${esc(e.url)}" target="_blank" rel="noopener">Read all five in one post ↗</a></div>`;
}

function renderWeekly(){
  const sec = document.getElementById('weekly');
  const e = EDITIONS.slice().sort((a,b) => b.n - a.n)[0];
  if (!e){ if (sec) sec.style.display = 'none'; return; }
  if (sec) sec.style.display = '';
  const cos = e.companies.map(q => DATA.find(x => x.seq === q)).filter(Boolean);
  document.getElementById('wk-ed').textContent    = `Edition ${pad2(e.n)} · ${e.date}`;
  document.getElementById('wk-theme').textContent = editionHeadline(e, cos);
  document.getElementById('wk-hook').textContent  = editionStandfirst(e, cos);
  document.getElementById('wk-link').href = e.url;
  document.getElementById('wk-strip').innerHTML = e.companies
    .map(q => DATA.find(x => x.seq === q)).filter(Boolean)
    .map(x => `<button class="wk-co" data-jump="${x.n}">
        <span class="wk-pos">${pad2(x.edition_pos)} / ${pad2(e.companies.length)}</span>
        <span class="wk-name2">${esc(x.name)}</span>
        <span class="wk-sector">${esc(x.area || x.sector)}</span>
        <span class="wk-line">${esc(firstLine(x.snippet))}</span>
      </button>`).join('');
}

function acqBadge(c){
  if (!c.acquirer) return '';
  const payload = esc(JSON.stringify({ a: c.acquirer, d: c.acq_date || '', u: c.acq_url || '' }));
  return `<span class="acq" data-acq='${payload}'><span class="acq-dot"></span>Acquired<span class="acq-i" role="button" tabindex="0" aria-label="Acquisition details"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 16.5v-5"/><path d="M12 7.8h.01"/></svg></span></span>`;
}

// Companies that sit on a live AIRadar list (Anchor 30 today) carry that list's badge.
// Matched on the list entry's profile number, so a renamed company keeps its badge.
let LISTMAP = {};
function buildListMap(data){
  LISTMAP = {};
  ((data && data.lists) || []).filter(l => l.status === 'live').forEach(l => {
    (l.companies || []).forEach(x => {
      if (x.profile == null || x.profile === '') return;
      (LISTMAP[String(x.profile)] = LISTMAP[String(x.profile)] || []).push({ id: l.id, name: l.name, ink: l.ink || '#8A3FF0' });
    });
  });
}
const ANCHOR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21"/><path d="M8 11h8"/><path d="M4.5 14.5a7.5 7.5 0 0 0 15 0"/></svg>';
function listBadges(c){
  const ls = LISTMAP[String(c.n)];
  if (!ls) return '';
  return ls.map(l => `<span class="lb" style="--ink:${esc(l.ink)}" title="Featured in AIRadar's ${esc(l.name)}">${l.id.startsWith('anchor') ? ANCHOR_ICON : ''}${esc(l.name)}</span>`).join('');
}
window.listBadges = listBadges; // palette lives outside boot(), so expose this


buildListMap(LISTS_DATA);

function render(list){
  // Unfiltered, the directory opens short so the sections below stay reachable.
  if (!state.shown) state.shown = gridCols() * ROWS_FIRST;
  const filtered = isFiltered();
  const shownList = filtered ? list : list.slice(0, state.shown);
  grid.innerHTML = shownList.map(c => `
    <button class="card" data-n="${c.n}">
      <div class="sig">#${pad(c.seq)} ${c.edition ? `<span class="edb" title="Weekly edition ${pad2(c.edition)}" aria-label="Weekly edition ${pad2(c.edition)}">E${pad2(c.edition)}</span>` : ''} ${acqBadge(c)}<span class="d">${esc(c.date)}</span></div>
      <h4>${esc(c.name)}</h4>
      <div class="tag-line">${listBadges(c)}<span class="tag-sector" data-sector="${esc(c.sector)}">${esc(c.sector)}</span>${c.founded ? `<span class="est">Est. ${c.founded}</span>` : ''}</div>
      <div class="founders">${esc(c.founders)}</div>
      <div class="snip">${esc(c.snippet)}</div>
      <span class="read">READ →</span>
    </button>`).join('');
  count.innerHTML = `// showing <b>${shownList.length}</b> of ${DATA.length} companies`;
  empty.style.display = list.length ? 'none' : 'block';

  const wrap = document.getElementById('more-wrap');
  const btn  = document.getElementById('more-btn');
  const note = document.getElementById('more-note');
  if (!wrap) return;
  // The control belongs to the full list only. A filtered view is already complete.
  const remaining = filtered ? 0 : list.length - shownList.length;
  if (remaining > 0){
    wrap.hidden = false;
    btn.textContent = `+ Show ${Math.min(NEXT_BATCH, remaining)} more`;
    note.textContent = `${remaining} more on the radar`;
  } else {
    wrap.hidden = true;
    btn.textContent = '';
    note.textContent = '';
  }
}

grid.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  const c = DATA.find(x => x.n == card.dataset.n);
  if (c) openCompany(c, card);
});

// Opens a write-up from its data, so it works even when the card is not on screen.
// One short animation on the modal itself (no copies, no hand-offs): it tilts up to
// face the reader, a radar sweep crosses the dark header, and the stamp lands.
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let closing = false;
function stampSVG(c){
  return `<svg class="m-stamp" viewBox="0 0 100 100" aria-hidden="true">
  <defs><path id="m-sp" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0"/></defs>
  <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="2"/>
  <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/>
  <circle cx="50" cy="50" r="16" fill="none" stroke="currentColor" stroke-width="1"/>
  <path d="M50 50 L50 20" stroke="currentColor" stroke-width="1.5"/><circle cx="61" cy="40" r="3" fill="currentColor"/>
  <text font-family="Geist Mono,monospace" font-size="8.5" letter-spacing="2.2" fill="currentColor"><textPath href="#m-sp">ON THE RADAR · #${pad(c.seq)} · AIRADAR ·</textPath></text></svg>`;
}

function openCompany(c, from){
  lastFocus = from || document.activeElement;
  document.getElementById('m-sig').textContent = `// #${pad(c.seq)} · ${c.date}`;
  document.getElementById('m-title').textContent = c.name;
  document.getElementById('m-meta').innerHTML =
    `Founded by ${esc(c.founders)}` + (c.site ? ` · <a href="${esc(/^https?:\/\//.test(c.site) ? c.site : 'https://'+c.site)}" target="_blank" rel="noopener">Visit website ↗</a>` : '') +
    `<div class="tag-row"><span class="tag-radar">// RADAR</span>${listBadges(c)}<span class="tag-sector" data-sector="${esc(c.sector)}">${esc(c.sector)}</span>${acqBadge(c)}${c.founded ? `<span class="est">Est. ${c.founded}</span>` : ''}</div>`;
  document.getElementById('m-body').innerHTML =
    esc(c.post.trim()).replace(/(#[A-Za-z0-9_]+)/g, '<span class="hash">$1</span>') + editionBlock(c);

  const modal = overlay.querySelector('.modal');
  const head = overlay.querySelector('.modal-head');
  head.querySelectorAll('.m-stamp,.m-sweep').forEach(n => n.remove());
  head.insertAdjacentHTML('beforeend', stampSVG(c) + '<span class="m-sweep" aria-hidden="true"></span>');

  modal.getAnimations().forEach(x => x.cancel());
  closing = false;
  overlay.classList.remove('shut');
  overlay.scrollTop = 0;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (!RM.matches){
    modal.animate([
      { opacity: 0, transform: 'perspective(1200px) rotateX(10deg) translateY(24px) scale(.97)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  document.getElementById('close').focus({ preventScroll: true });
}

function closeModal(instant){
  if (!overlay.classList.contains('open') || closing) return;
  const modal = overlay.querySelector('.modal');
  const finish = () => {
    closing = false;
    overlay.classList.remove('open', 'shut');
    document.body.style.overflow = '';
    if (lastFocus && !instant) lastFocus.focus({ preventScroll: true });
  };
  modal.getAnimations().forEach(x => x.cancel());
  if (instant || RM.matches) return finish();
  closing = true;
  overlay.classList.add('shut');
  modal.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(.98)' }],
    { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(finish, finish);
}
document.getElementById('close').addEventListener('click', () => closeModal());
overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });

const fmtSel = document.getElementById('format');
if (fmtSel) fmtSel.addEventListener('change', () => { state.format = fmtSel.value; state.shown = 0; apply(); });

// the lists section (lists.js) opens write-ups through this
window.AIR_openByN = n => { const c = DATA.find(x => x.n == n); if (c) openCompany(c, document.activeElement); };
function openByN(n){
  let card = grid.querySelector(`.card[data-n="${n}"]`);
  if (!card){
    state.q=''; state.sector='All'; state.era='all'; state.format='all';
    const si=document.getElementById('search'); if(si) si.value='';
    apply();
    card = grid.querySelector(`.card[data-n="${n}"]`);
  }
  if (card) card.click();
}
document.addEventListener('click', ev => {
  const j = ev.target.closest('[data-jump]');
  if (!j) return;
  ev.preventDefault();
  if (overlay.classList.contains('open')) closeModal(true);
  openByN(j.dataset.jump);
});

const moreBtn = document.getElementById('more-btn');
if (moreBtn) moreBtn.addEventListener('click', () => {
  state.shown += NEXT_BATCH;
  apply();
  // keep the reader's place: focus the first newly revealed card
  const cards = grid.querySelectorAll('.card');
  const first = cards[Math.max(0, state.shown - NEXT_BATCH)];
  if (first) first.focus({ preventScroll: true });
});

renderWeekly();
apply();
}

init();


// mobile menu
(() => {
  const btn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;
  const shut = () => { menu.classList.remove('open'); menu.setAttribute('aria-hidden','true'); btn.setAttribute('aria-expanded','false'); document.body.style.overflow = ''; };
  btn.addEventListener('click', () => { menu.classList.add('open'); menu.setAttribute('aria-hidden','false'); btn.setAttribute('aria-expanded','true'); document.body.style.overflow = 'hidden'; });
  document.getElementById('menu-close').addEventListener('click', shut);
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', shut));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) shut(); });
})();


// shrinking header on scroll (matches aiboomi.org)
(() => {
  const nav = document.querySelector('.topnav');
  if (!nav) return;
  let ticking = false;
  const update = () => { nav.classList.toggle('scrolled', window.scrollY > 60); ticking = false; };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
})();

/* ============================================================
   COMMAND PALETTE — ⌘K search over every profile
   ============================================================ */
(() => {
  const trigger = document.getElementById('nav-search');
  const pal = document.getElementById('palette');
  if (!trigger || !pal) return;

  const input   = document.getElementById('pal-input');
  const browse  = document.getElementById('pal-browse');
  const results = document.getElementById('pal-results');
  const empty   = document.getElementById('pal-empty');
  const detail  = document.getElementById('pal-detail');
  const latest  = document.getElementById('pal-latest');
  const chipsEl = document.getElementById('pal-chips');
  const countEl = document.getElementById('pal-count');
  const body    = document.getElementById('pal-body');

  let sector = 'All', current = [], sel = 0, built = false, lastFocus = null;

  const esc = s => { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
  const pad = n => String(n).padStart(3, '0');

  function buildBrowse(){
    if (built || !DATA.length) return;
    const counts = {};
    DATA.forEach(c => counts[c.sector] = (counts[c.sector] || 0) + 1);
    const secs = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    chipsEl.innerHTML = `<button class="pal-chip active" data-s="All">All<span class="c">${DATA.length}</span></button>` +
      secs.map(s => `<button class="pal-chip" data-s="${esc(s)}">${esc(s)}<span class="c">${counts[s]}</span></button>`).join('');
    built = true;
  }

  function acqTag(c){
    if (!c.acquirer) return '';
    const info = esc(JSON.stringify({ a: c.acquirer, d: c.acq_date || '', u: c.acq_url || '' }));
    return `<span class="acq" data-acq='${info}'><span class="acq-dot"></span>Acquired<span class="acq-i" role="button" tabindex="0" aria-label="Acquisition details"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 16.5v-5"/><path d="M12 7.8h.01"/></svg></span></span>`;
  }

  const itemHTML = c => `<button class="pal-item" data-n="${c.n}">
      <span class="pi-num">#${pad(c.seq)}</span>${acqTag(c)}
      <span class="pi-main"><span class="pi-name">${esc(c.name)}</span>
        <span class="pi-desc">${esc(c.founders)} · ${esc(c.snippet)}</span></span>
      <span class="pi-sector">${esc(c.sector)}</span>
    </button>`;

  function paint(){
    const q = input.value.trim();
    detail.hidden = true;
    const pool = DATA.filter(c => sector === 'All' || c.sector === sector);

    if (!q && sector === 'All'){                       // idle: browse view
      browse.hidden = false; results.hidden = true; empty.hidden = true;
      current = DATA.slice().sort((a, b) => b.seq - a.seq).slice(0, 6);
      latest.innerHTML = current.map(itemHTML).join('');
      countEl.textContent = `${DATA.length} companies`;
      sel = -1; return;
    }
    browse.hidden = true;
    current = q ? search(q, pool).map(x => x.c) : pool.slice().sort((a, b) => b.seq - a.seq);
    results.hidden = current.length === 0;
    empty.hidden = current.length > 0;
    results.innerHTML = current.map(itemHTML).join('');
    countEl.textContent = `${current.length} ${current.length === 1 ? 'match' : 'matches'}`;
    sel = 0; mark();
  }

  function mark(){
    const box = detail.hidden === false ? null : (browse.hidden ? results : latest);
    if (!box) return;
    [...box.querySelectorAll('.pal-item')].forEach((el, i) => {
      el.classList.toggle('sel', i === sel);
      if (i === sel) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function openDetail(c){
    browse.hidden = true; results.hidden = true; empty.hidden = true;
    const site = /^https?:\/\//.test(c.site) ? c.site : 'https://' + c.site;
    detail.innerHTML = `
      <button class="pd-back" id="pd-back">← Back to results</button>
      <div class="pd-sig">// #${pad(c.seq)} · ${esc(c.date)}</div>
      <h3 class="pd-name">${esc(c.name)}</h3>
      <div class="pd-meta">Founded by ${esc(c.founders)}${c.site ? ` · <a href="${esc(site)}" target="_blank" rel="noopener">Visit website ↗</a>` : ''}</div>
      <div class="pd-tags">${window.listBadges ? window.listBadges(c) : ''}<span class="pi-sector">${esc(c.sector)}</span>${acqTag(c)}${c.founded ? `<span class="est">Est. ${c.founded}</span>` : ''}</div>
      <div class="pd-post">${esc(c.post).replace(/(#[A-Za-z0-9_]+)/g, '<span class="hash">$1</span>')}</div>`;
    detail.hidden = false;
    body.scrollTop = 0;
    document.getElementById('pd-back').addEventListener('click', () => { paint(); input.focus(); });
  }

  function open(){
    buildBrowse();
    lastFocus = document.activeElement;
    pal.classList.add('open'); pal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    input.value = ''; sector = 'All';
    chipsEl.querySelectorAll('.pal-chip').forEach(c => c.classList.toggle('active', c.dataset.s === 'All'));
    paint(); input.focus();
  }
  function close(){
    pal.classList.remove('open'); pal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  trigger.addEventListener('click', open);
  document.getElementById('pal-close').addEventListener('click', close);
  pal.addEventListener('click', e => { if (e.target === pal) close(); });
  input.addEventListener('input', paint);

  chipsEl.addEventListener('click', e => {
    const chip = e.target.closest('.pal-chip'); if (!chip) return;
    sector = chip.dataset.s;
    chipsEl.querySelectorAll('.pal-chip').forEach(c => c.classList.toggle('active', c === chip));
    paint(); input.focus();
  });
  body.addEventListener('click', e => {
    const item = e.target.closest('.pal-item'); if (!item) return;
    const c = DATA.find(x => x.n == item.dataset.n); if (c) openDetail(c);
  });

  document.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && k === 'k'){ e.preventDefault(); pal.classList.contains('open') ? close() : open(); return; }
    if (k === '/' && !pal.classList.contains('open') && !/input|textarea|select/i.test(document.activeElement.tagName)){
      e.preventDefault(); open(); return;
    }
    if (!pal.classList.contains('open')) return;
    if (e.key === 'Escape'){ e.preventDefault(); detail.hidden ? close() : (paint(), input.focus()); return; }
    if (!detail.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      e.preventDefault();
      if (!current.length) return;
      sel = e.key === 'ArrowDown' ? Math.min(sel + 1, current.length - 1) : Math.max(sel - 1, 0);
      mark();
    } else if (e.key === 'Enter' && sel >= 0 && current[sel]){
      e.preventDefault(); openDetail(current[sel]);
    }
  });
})();


/* ============================================================
   ACQUIRED tag — click the "i" for acquirer + press link
   ============================================================ */
(() => {
  let pop = null;
  const kill = () => { if (pop){ pop.remove(); pop = null; } };

  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('acq-i')){
      e.preventDefault(); e.stopPropagation(); e.target.click();
    }
  }, true);

  document.addEventListener('click', e => {
    const btn = e.target.closest('.acq-i');
    if (!btn){
      if (!e.target.closest('.acq-pop')) kill();
      return;
    }
    e.preventDefault(); e.stopPropagation();     // don't open the card behind it
    const host = btn.closest('.acq');
    const wasOpen = pop && pop._host === host;
    kill();
    if (wasOpen) return;

    let d; try { d = JSON.parse(host.dataset.acq); } catch { return; }
    const esc = s => { const el = document.createElement('div'); el.textContent = s; return el.innerHTML; };
    pop = document.createElement('div');
    pop.className = 'acq-pop';
    pop._host = host;
    pop.innerHTML = `<div class="ap-label">// ACQUISITION</div>
      <div class="ap-line">Acquired by <strong>${esc(d.a)}</strong>${d.d ? ` · ${esc(d.d)}` : ''}</div>
      ${d.u ? `<a class="ap-link" href="${esc(d.u)}" target="_blank" rel="noopener">Read the announcement ↗</a>` : ''}`;
    document.body.appendChild(pop);

    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(10, Math.min(left, window.innerWidth - w - 10));
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 10) top = r.top - h - 8;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    pop.classList.add('show');
  }, true);

  window.addEventListener('scroll', kill, { passive: true });
  window.addEventListener('resize', kill);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') kill(); });
})();

/* ============================================================
   RADAR CONTACTS — company names sweep in and out of the radar
   ============================================================ */
(() => {
  const box = document.getElementById('radar-contacts');
  if (!box) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // four sectors of the dial, so names never stack on top of each other
  const ARCS = [[200, 250], [290, 340], [20, 70], [110, 160]];
  const pick = (a, b) => a + Math.random() * (b - a);

  function place(){
    if (!DATA.length) return;
    box.innerHTML = '';
    // shuffle-pick 4 distinct companies
    const chosen = [];
    const used = new Set();
    while (chosen.length < 4 && used.size < DATA.length){
      const i = Math.floor(Math.random() * DATA.length);
      if (used.has(i)) continue;
      used.add(i); chosen.push(DATA[i]);
    }
    chosen.forEach((c, i) => {
      const ang = pick(ARCS[i][0], ARCS[i][1]) * Math.PI / 180;
      const rad = pick(24, 41);                       // % of the dial radius
      const x = 50 + rad * Math.cos(ang);
      const y = 50 + rad * Math.sin(ang);
      const el = document.createElement('div');
      el.className = 'contact' + (x > 52 ? ' flip' : '');
      el.style.left = x.toFixed(1) + '%';
      el.style.top  = y.toFixed(1) + '%';
      el.innerHTML = `<span class="c-dot"></span><span class="c-name">${
        c.name.replace(/[<>&]/g, s => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[s]))}</span>`;
      box.appendChild(el);
      // stagger the fade-in so they land one after another, like real contacts
      setTimeout(() => el.classList.add('on'), reduced ? 0 : 120 + i * 220);
    });
    if (reduced) return;
    setTimeout(() => box.querySelectorAll('.contact').forEach(el => el.classList.remove('on')), 2400);
  }

  const start = () => { place(); setInterval(place, 3000); };
  // wait for the company data to arrive
  (function ready(n){
    if (DATA.length) return start();
    if (n > 40) return;                                // give up quietly
    setTimeout(() => ready(n + 1), 150);
  })(0);
})();

