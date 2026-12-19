/* AIRadar list stamps.
   stampSVG(list) returns an inline SVG "rubber stamp" for a list.
   It is rectangular on purpose, so it never reads as the round Boomi 25 seal.
   Ink colour, name, tagline and edition all come from data/lists.json. */
var STAMP_SEQ = 0;

var STAMP_GLYPHS = {
  // anchor: ring, stock, shank and two curved arms with flukes
  anchor: '<g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' +
          '<circle cx="0" cy="-30" r="8"/>' +
          '<path d="M0 -22 V 30"/>' +
          '<path d="M-16 -12 H 16"/>' +
          '<path d="M-28 10 C -24 26 -12 32 0 32 C 12 32 24 26 28 10"/>' +
          '<path d="M-34 14 L -28 8 L -22 16"/><path d="M34 14 L 28 8 L 22 16"/>' +
          '</g>',
  // sprout, for an "emerging" list
  sprout: '<g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M0 32 V -6"/>' +
          '<path d="M0 -2 C -4 -22 -20 -30 -32 -28 C -32 -12 -18 -2 0 -2 Z"/>' +
          '<path d="M0 6 C 4 -12 18 -20 30 -18 C 30 -4 18 6 0 6 Z"/>' +
          '<path d="M-18 32 H 18"/>' +
          '</g>',
  // atom-ish orbit, for deep tech
  orbit:  '<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round">' +
          '<ellipse cx="0" cy="0" rx="34" ry="13"/>' +
          '<ellipse cx="0" cy="0" rx="34" ry="13" transform="rotate(60)"/>' +
          '<ellipse cx="0" cy="0" rx="34" ry="13" transform="rotate(-60)"/>' +
          '<circle cx="0" cy="0" r="5" fill="currentColor" stroke="none"/>' +
          '</g>'
};

function stampSVG(list, opts){
  opts = opts || {};
  var id = 'stk' + (++STAMP_SEQ);
  var s = list.stamp || {};
  var e = function(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(ch){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]; }); };
  var word = e(s.word || list.name.replace(/\s*\d+\s*$/, '').toUpperCase());
  var num  = e(s.number || (list.name.match(/\d+/) || ['30'])[0]);
  var l1 = e(s.line1 || ''), l2 = e(s.line2 || '');
  var top = e(s.top || '// AIRADAR');
  var ed  = e(s.edition || '');
  var foot = e(s.foot || 'CURATED BY AIBOOMI');
  var glyph = STAMP_GLYPHS[s.glyph] || STAMP_GLYPHS.anchor;
  var seed = s.seed || 7;
  // The word is fitted to its box so longer names (EMERGING, DEEPTECH) still sit right.
  return '' +
  '<svg class="stamp-svg" viewBox="0 0 560 330" role="img" aria-label="' + e(list.name) + ' stamp, ' + e(s.edition || '') + ', curated by AIBoomi" style="color:' + e(list.ink) + '">' +
    '<defs>' +
      '<filter id="' + id + '" x="-5%" y="-5%" width="110%" height="110%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="' + seed + '" result="grain"/>' +
        '<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.35" result="holes"/>' +
        '<feComposite in="SourceGraphic" in2="holes" operator="in" result="inked"/>' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="' + (seed + 4) + '" result="warp"/>' +
        '<feDisplacementMap in="inked" in2="warp" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>' +
    '</defs>' +
    '<g filter="url(#' + id + ')" fill="currentColor">' +
      // outer frame with a gap at the top for the glyph
      '<path d="M250 14 H 30 Q 14 14 14 30 V 300 Q 14 316 30 316 H 530 Q 546 316 546 300 V 30 Q 546 14 530 14 H 310" fill="none" stroke="currentColor" stroke-width="10"/>' +
      '<rect x="30" y="30" width="500" height="270" rx="6" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<g transform="translate(280 22) scale(.62)">' + glyph + '</g>' +
      // top band
      '<text x="52" y="66" font-family="Geist Mono, JetBrains Mono, monospace" font-size="17" letter-spacing="2.2">' + top + '</text>' +
      '<text x="508" y="66" text-anchor="end" font-family="Geist Mono, JetBrains Mono, monospace" font-size="17" letter-spacing="2.2">' + ed + '</text>' +
      '<line x1="44" y1="84" x2="516" y2="84" stroke="currentColor" stroke-width="2.5"/>' +
      // the big number, knocked out of a solid block
      '<rect x="44" y="98" width="192" height="150" rx="4"/>' +
      '<text x="140" y="222" text-anchor="middle" font-family="degular, Hanken Grotesk, Inter, sans-serif" font-weight="700" font-size="128" letter-spacing="-5" fill="#F2EFE6" class="stamp-knock">' + num + '</text>' +
      // name and tagline
      '<text x="256" y="166" font-family="degular, Hanken Grotesk, Inter, sans-serif" font-weight="700" font-size="76" letter-spacing="1" textLength="254" lengthAdjust="spacingAndGlyphs">' + word + '</text>' +
      '<line x1="256" y1="186" x2="510" y2="186" stroke="currentColor" stroke-width="2.5"/>' +
      '<text x="256" y="215" font-family="Geist Mono, JetBrains Mono, monospace" font-size="16.5" letter-spacing="1.4">' + l1 + '</text>' +
      '<text x="256" y="240" font-family="Geist Mono, JetBrains Mono, monospace" font-size="16.5" letter-spacing="1.4">' + l2 + '</text>' +
      // bottom band
      '<line x1="44" y1="262" x2="516" y2="262" stroke="currentColor" stroke-width="2.5"/>' +
      '<text x="280" y="290" text-anchor="middle" font-family="Geist Mono, JetBrains Mono, monospace" font-size="16" letter-spacing="3">' + foot + '</text>' +
    '</g>' +
  '</svg>';
}

/* ---------------------------------------------------------------
   AIRadar lists (Anchor 30, Emerging 30, DeepTech 30)
   Everything comes from data/lists.json. A list shows on the page
   when its status is "live". "soon" lists only appear in the hero
   strip as "coming soon"; "hidden" lists appear nowhere.
   --------------------------------------------------------------- */
(function(){
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function(t){ var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };
  var section = document.getElementById('lists');
  var LISTS = [], live = [], active = 0, seenOnce = false;

  function founders(s){
    var a = String(s || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean);
    // every founder is named in full; the line wraps when there are many
    if (a.length < 3) return a.join(' and ');
    return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  }

  /* ---------- hero: the "30 lists" strip and the stamp on the radar ---------- */
  function renderHero(){
    var strip = document.getElementById('hero-lists');
    var shown = LISTS.filter(function(l){ return l.status === 'live' || l.status === 'soon'; });
    if (strip && shown.length){
      var stripHTML = '<span class="hl-label">// THE 30 LISTS</span>' + shown.map(function(l){
        var glyph = '<svg viewBox="-40 -40 80 80" aria-hidden="true" style="color:currentColor">' + (STAMP_GLYPHS[(l.stamp || {}).glyph] || STAMP_GLYPHS.anchor) + '</svg>';
        // "New" goes on the featured list only (the newest launch); with no featured list, every live list gets it
        var isNew = l.featured || !LISTS.some(function(x){ return x.featured && x.status === 'live'; });
        if (l.status === 'live')
          return '<a class="hl-chip is-live" href="#lists" data-list="' + esc(l.id) + '">' + glyph + '<span>' + esc(l.name) + '</span>' + (isNew ? '<em>New</em>' : '') + '</a>';
        return '<span class="hl-chip is-soon">' + glyph + '<span>' + esc(l.name) + '</span><em>Soon</em></span>';
      }).join('');
      if (strip.innerHTML !== stripHTML) strip.innerHTML = stripHTML;   // baked in at build when unchanged
      strip.hidden = false;
    }
    var btn = document.getElementById('hero-lists-btn');
    if (btn && live.length){
      btn.textContent = 'Explore ' + (live.length > 1 ? 'the lists' : live[0].name) + ' \u2193';
      btn.setAttribute('data-list', (live[featuredIndex()] || live[0]).id); btn.hidden = false;
    }
    renderRings();
    document.querySelectorAll('[data-list]').forEach(function(el){
      el.addEventListener('click', function(){
        var i = live.findIndex(function(l){ return l.id === el.getAttribute('data-list'); });
        if (i > -1 && i !== active) select(i, false);
      });
    });
  }

  /* ---------- hero: one ring of 30 marks per list, around the radar ----------
     Each mark is a company. The sweep lights the marks as it passes, so the
     lists read as part of the radar rather than something stuck on top of it.
     Live lists are bright and clickable; "soon" lists are faint outlines. */
  function renderRings(){
    var radar = document.querySelector('.radar');
    if (!radar) return;
    var baked = document.getElementById('radar-rings');
    if (baked){ wireRings(baked); return; }     // drawn at build time by scripts/bake.js
    var rings = LISTS.filter(function(l){ return l.status === 'live' || l.status === 'soon'; });
    if (!rings.length) return;
    var SWEEP = 5.5;                               // seconds, matches .sweep in styles.css
    var sweepEl = radar.querySelector('.sweep');
    var anim = sweepEl && sweepEl.getAnimations ? sweepEl.getAnimations()[0] : null;
    var elapsed = anim && anim.currentTime != null ? (anim.currentTime / 1000) % SWEEP : 0;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'radar-rings'); svg.id = 'radar-rings';
    svg.setAttribute('viewBox', '-64 -64 128 128');
    svg.setAttribute('aria-hidden', 'false');
    var html = '';
    rings.forEach(function(l, k){
      var r = 54.5 + k * 4.4, isLive = l.status === 'live';
      var cos = (l.companies || []).slice().sort(function(a, b){ return a.name.localeCompare(b.name); });
      var n = 30, marks = '';
      for (var i = 0; i < n; i++){
        var deg = i * 360 / n + 3;                 // start just past twelve o'clock
        var a = (deg - 90) * Math.PI / 180;
        var x1 = Math.cos(a) * (r - 1.3), y1 = Math.sin(a) * (r - 1.3);
        var x2 = Math.cos(a) * (r + 1.3), y2 = Math.sin(a) * (r + 1.3);
        var delay = (deg / 360) * SWEEP - elapsed;
        var nm = isLive && cos[i] ? cos[i].name : '';
        marks += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" style="animation-delay:' + delay.toFixed(3) + 's">' +
                 (nm ? '<title>' + esc(nm) + ' · ' + esc(l.name) + '</title>' : '') + '</line>';
      }
      html += '<g class="rr ' + (isLive ? 'is-live' : 'is-soon') + '" style="--ink:' + esc(isLive ? (l.heroInk || '#00E64A') : '#636261') + '" data-list="' + esc(l.id) + '">' +
                '<circle r="' + r + '" class="rr-track"/>' +
                '<g class="rr-marks">' + marks + '</g>' +
              '</g>';
    });
    svg.innerHTML = html;
    radar.appendChild(svg);
    // a quiet legend under the radar names each ring, inner to outer
    var wrap = radar.parentNode;
    var leg = document.createElement('div');
    leg.className = 'rr-legend';
    leg.innerHTML = rings.map(function(l, k){
      var isLive = l.status === 'live';
      var label = '<i style="--ink:' + esc(isLive ? (l.heroInk || '#00E64A') : '#636261') + '"></i>' + esc(l.name) + (isLive ? '' : ' <em>soon</em>');
      return isLive ? '<a href="#lists" data-list="' + esc(l.id) + '">' + label + '</a>' : '<span>' + label + '</span>';
    }).join('') + '<span class="rr-note">one mark per company</span>';
    wrap.appendChild(leg);
    wireRings(svg);
  }
  function wireRings(svg){
    svg.querySelectorAll('.rr.is-live').forEach(function(g){
      g.addEventListener('click', function(){
        var i = live.findIndex(function(l){ return l.id === g.getAttribute('data-list'); });
        if (i > -1 && i !== active) select(i, false);
        document.getElementById('lists').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- the deck of stamp cards ---------- */
  function renderDeck(){
    var deck = document.getElementById('ls-deck');
    deck.innerHTML = live.map(function(l, i){
      return '<button type="button" class="ls-card" data-i="' + i + '" aria-label="Show ' + esc(l.name) + '" tabindex="-1">' +
               stampSVG(l) +
             '</button>';
    }).join('');
    deck.querySelectorAll('.ls-card').forEach(function(card){
      card.addEventListener('click', function(){
        var i = +card.getAttribute('data-i');
        if (i !== active) select(i, true);
      });
    });
    placeDeck();
  }
  function placeDeck(){
    var cards = document.querySelectorAll('#ls-deck .ls-card'), n = live.length;
    cards.forEach(function(card, i){
      var depth = (i - active + n) % n;                     // 0 = front
      card.style.setProperty('--depth', depth);
      card.classList.toggle('is-front', depth === 0);
      card.setAttribute('aria-hidden', depth === 0 ? 'true' : 'false');
      card.tabIndex = depth === 0 ? -1 : 0;
    });
    document.getElementById('ls-deck').style.setProperty('--n', n);
  }
  function hit(){
    if (reduced) return;
    var front = document.querySelector('#ls-deck .ls-card.is-front');
    if (!front) return;
    front.classList.remove('hit'); void front.offsetWidth; front.classList.add('hit');
  }

  /* ---------- switcher (only when there is more than one live list) ---------- */
  function renderSwitch(){
    var sw = document.getElementById('ls-switch'), tabs = document.getElementById('ls-tabs');
    if (live.length < 2){ sw.hidden = true; tabs.hidden = true; return; }
    tabs.innerHTML = live.map(function(l, i){
      return '<button type="button" role="tab" class="ls-tab" id="ls-tab-' + esc(l.id) + '" aria-controls="ls-panel" data-i="' + i + '" style="--ink:' + esc(l.ink) + '">' + esc(l.name) + '</button>';
    }).join('');
    tabs.querySelectorAll('.ls-tab').forEach(function(b){
      b.addEventListener('click', function(){ select(+b.getAttribute('data-i'), true); });
      b.addEventListener('keydown', function(e){
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var i = (active + (e.key === 'ArrowRight' ? 1 : -1) + live.length) % live.length;
        select(i, true); tabs.querySelectorAll('.ls-tab')[i].focus();
      });
    });
    sw.querySelector('.ls-prev').addEventListener('click', function(){ select((active - 1 + live.length) % live.length, true); });
    sw.querySelector('.ls-next').addEventListener('click', function(){ select((active + 1) % live.length, true); });
    sw.hidden = false; tabs.hidden = false;
  }

  /* ---------- one list: intro, criteria and rows ---------- */
  function renderList(){
    var l = live[active];
    section.style.setProperty('--ink', l.ink);
    document.getElementById('lists-title').textContent = l.name;
    document.getElementById('ls-tagline').textContent = l.tagline || '';
    document.getElementById('ls-intro').textContent = l.intro || '';
    document.getElementById('ls-criteria-list').innerHTML = (l.criteria || []).map(function(c){ return '<li>' + esc(c) + '</li>'; }).join('');
    document.getElementById('ls-criteria').hidden = !(l.criteria || []).length;
    document.getElementById('ls-edition').textContent = [l.edition, l.next].filter(Boolean).join(' · ');
    // aiboomi.org-style slider bars: thin bars, the active one widens
    var dots = document.getElementById('ls-dots');
    if (dots){
      if (dots.children.length !== live.length){
        dots.innerHTML = live.map(function(x, i){ return '<button type="button" class="ls-dot" data-i="' + i + '" aria-label="Show ' + esc(x.name) + '"></button>'; }).join('');
        dots.querySelectorAll('.ls-dot').forEach(function(d){ d.addEventListener('click', function(){ select(+d.dataset.i, true); }); });
      }
      dots.querySelectorAll('.ls-dot').forEach(function(d, i){
        d.classList.toggle('on', i === active);
        if (i === active) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }
    document.querySelectorAll('#ls-tabs .ls-tab').forEach(function(b, i){
      b.setAttribute('aria-selected', i === active ? 'true' : 'false');
      b.tabIndex = i === active ? 0 : -1;
    });
    var panel = document.getElementById('ls-panel');
    panel.setAttribute('aria-labelledby', live.length > 1 ? 'ls-tab-' + l.id : 'lists-title');
    // the category column fits the longest label, so every chip stays on one line
    var longest = l.companies.reduce(function(m, c){ return Math.max(m, String(c.sector || '').length); }, 0);
    section.style.setProperty('--cat-w', Math.ceil(longest * 7.1 + 22) + 'px');
    var rows = l.companies.slice().sort(function(a, b){ return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }); });
    document.getElementById('ls-rows').innerHTML = rows.map(function(c, i){
      var pid = 'ls-' + l.id + '-' + i;
      var prof = c.profile ? '<button type="button" class="ls-profile" data-n="' + esc(c.profile) + '">Read the AIRadar profile <span aria-hidden="true">&rarr;</span></button>' : '';
      // the company's own site, shown as a clean domain (coderabbit.ai, not https://www.coderabbit.ai/)
      var site = '';
      if (c.site && /^https?:\/\//.test(c.site)){
        var dom = c.site.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
        site = '<a class="ls-site" href="' + esc(c.site) + '" target="_blank" rel="noopener">Visit ' + esc(dom) + ' <span aria-hidden="true">&#8599;</span></a>';
      }
      var links = (site || prof) ? '<div class="ls-links">' + site + prof + '</div>' : '';
      return '<li class="ls-item">' +
        '<button type="button" class="ls-row" aria-expanded="false" aria-controls="' + pid + '" data-meta="' + esc([c.founded, c.sector, c.base].join('  ·  ')) + '">' +
          '<span class="ls-co"><span class="ls-name">' + esc(c.name) + '</span><span class="ls-founders">' + esc(founders(c.founders)) + '</span></span>' +
          '<span class="ls-yr"><span class="ls-k">Founded</span>' + esc(c.founded) + '</span>' +
          '<span class="ls-sec"><span class="ls-k">Category</span><span class="ls-chip">' + esc(c.sector) + '</span></span>' +
          '<span class="ls-base"><span class="ls-k">Base</span>' + esc(c.base) + '</span>' +
          '<span class="ls-plus" aria-hidden="true"></span>' +
        '</button>' +
        '<div class="ls-more" id="' + pid + '" role="region" aria-label="About ' + esc(c.name) + '"><div class="ls-more-in">' +
          '<p>' + esc(c.about) + '</p>' + links +
        '</div></div>' +
      '</li>';
    }).join('');
  }

  function select(i, animate){
    active = i; placeDeck(); renderList(); renderPosts();
    if (animate) hit();
  }

  /* ---------- row behaviour: one open at a time ---------- */
  function wireRows(){
    var box = document.getElementById('ls-rows');
    box.addEventListener('click', function(e){
      var p = e.target.closest('.ls-profile');
      if (p){ if (window.AIR_openByN) window.AIR_openByN(p.getAttribute('data-n')); return; }
      var row = e.target.closest('.ls-row');
      if (!row) return;
      var open = row.getAttribute('aria-expanded') === 'true';
      box.querySelectorAll('.ls-row[aria-expanded="true"]').forEach(function(r){
        r.setAttribute('aria-expanded', 'false'); r.parentNode.classList.remove('is-open');
      });
      if (!open){ row.setAttribute('aria-expanded', 'true'); row.parentNode.classList.add('is-open'); }
    });
  }


  /* ---------- the launch posts under the list: LinkedIn on the left, X on the right ----------
     Both are the platforms' own embeds, so the text, reactions, reposts and comment counts stay live
     and a click opens the post. They change with the list. Until an embed loads (or if a browser
     blocks it), a plain card in the page's own style links to the post instead. */
  var postsSeen = false, xReady = null, postsFor = null;
  var canEmbed = (function(){ try { return window.top === window.self; } catch(e){ return false; } })();
  function loadX(){
    if (xReady) return xReady;
    xReady = new Promise(function(res, rej){
      if (window.twttr && window.twttr.widgets) return res(window.twttr);
      var sc = document.createElement('script');
      sc.src = 'https://platform.x.com/widgets.js'; sc.async = true; sc.charset = 'utf-8';
      sc.onload = function(){ window.twttr && window.twttr.ready ? window.twttr.ready(res) : rej(); };
      sc.onerror = rej;
      document.head.appendChild(sc);
    });
    return xReady;
  }
  function fallback(label, text, href, excerpt){
    return '<a class="ls-post-fallback" href="' + esc(href) + '" target="_blank" rel="noopener">' +
      '<span class="ls-post-who"><img class="ls-post-av" src="assets/avinash.jpg" alt="" width="40" height="40" loading="lazy"><span><strong>Avinash Raghava</strong><small>CEO, AIBoomi</small></span></span>' +
      (excerpt ? '<span class="ls-post-quote">' + esc(excerpt) + '</span>' : '') +
      '<span>' + esc(text) + '</span><b>' + esc(label) + ' &#8599;</b></a>';
  }
  function renderPosts(){
    var box = document.getElementById('ls-posts');
    if (!box) return;
    var l = live[active], p = l && l.posts;
    if (!p || !(p.linkedin || p.x)){ box.hidden = true; postsFor = null; return; }
    box.hidden = false; box.classList.toggle('is-cards', !canEmbed);
    document.getElementById('ls-posts-date').textContent = p.date || '';
    if (!postsSeen || postsFor === l.id) return;      // embeds load once the block is near the screen
    postsFor = l.id;
    var liUrl = 'https://www.linkedin.com/feed/update/' + p.linkedin + '/';
    var xUrl = 'https://x.com/avinashraghava/status/' + p.x;
    var li = document.getElementById('ls-li'), xb = document.getElementById('ls-x');
    document.getElementById('ls-li-open').href = liUrl;
    document.getElementById('ls-x-open').href = xUrl;
    // LinkedIn
    li.classList.remove('is-loaded');
    li.innerHTML = fallback('Read on LinkedIn', 'See the reactions and comments on LinkedIn.', liUrl, p.excerpt);
    // inside a preview frame (e.g. a review tool) the platforms refuse to embed, so keep the cards
    if (!canEmbed){ xb.innerHTML = fallback('Read on X', 'See the likes, reposts and replies on X.', xUrl, p.excerpt); return; }
    var fr = document.createElement('iframe');
    fr.src = 'https://www.linkedin.com/embed/feed/update/' + p.linkedin + '?collapsed=1';
    fr.title = l.name + ' launch post on LinkedIn'; fr.loading = 'lazy'; fr.setAttribute('allowfullscreen', '');
    fr.addEventListener('load', function(){ li.classList.add('is-loaded'); });
    li.appendChild(fr);
    // X
    xb.classList.remove('is-loaded');
    xb.innerHTML = fallback('Read on X', 'See the likes, reposts and replies on X.', xUrl, p.excerpt);
    var slot = document.createElement('div'); slot.className = 'ls-post-embed'; xb.appendChild(slot);
    var want = l.id;
    if (!canEmbed) return;
    loadX().then(function(tw){
      if (postsFor !== want) return;
      return tw.widgets.createTweet(p.x, slot, { theme: 'dark', conversation: 'none', dnt: true, align: 'center' });
    }).then(function(el){ if (el && postsFor === want) xb.classList.add('is-loaded'); }).catch(function(){});
  }
  function watchPosts(){
    var box = document.getElementById('ls-posts');
    if (!box) return;
    var go = function(){ if (!postsSeen){ postsSeen = true; renderPosts(); } };
    if ('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){ if (es.some(function(e){ return e.isIntersecting; })){ go(); io.disconnect(); } }, { rootMargin: '600px 0px' });
      io.observe(box);
    } else go();
  }

  // the list marked "featured" in lists.json (usually the newest launch) is the one the section opens on
  function featuredIndex(){ var f = live.findIndex(function(l){ return l.featured; }); return f > -1 ? f : 0; }

  function start(data){
    LISTS = (data && data.lists) || [];
    live = LISTS.filter(function(l){ return l.status === 'live' && (l.companies || []).length; });
    if (!section) return;
    if (!live.length){ section.hidden = true; return; }
    renderDeck(); renderSwitch(); renderList(); wireRows(); renderHero(); renderPosts(); watchPosts();
    section.hidden = false;
    // open straight onto a list from a link such as /#lists/emerging-30 (old -25 links still work)
    var m = location.hash.match(/^#lists\/([\w-]+)/);
    if (m){ var want = m[1].replace(/-25$/, '-30'); var j = live.findIndex(function(l){ return l.id === want; }); if (j > 0) select(j, false); }
    else if (featuredIndex() > 0) select(featuredIndex(), false);
    // the stamp lands the first time the section scrolls into view
    if ('IntersectionObserver' in window){
      var io = new IntersectionObserver(function(es){
        es.forEach(function(en){ if (en.isIntersecting && !seenOnce){ seenOnce = true; hit(); io.disconnect(); } });
      }, { threshold: .35 });
      io.observe(document.getElementById('ls-deck'));
    }
  }

  if (window.AIR_LISTS_INLINE) start(window.AIR_LISTS_INLINE);
  else fetch('data/lists.json').then(function(r){ return r.ok ? r.json() : null; }).then(start).catch(function(){ if (section) section.hidden = true; });
})();
