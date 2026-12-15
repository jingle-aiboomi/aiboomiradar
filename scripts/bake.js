#!/usr/bin/env node
/* Writes the current numbers straight into index.html so the page is right
   the moment it opens, before any script or data file has loaded.
   Reads only the committed data/companies.json. Never fails a deploy. */
const fs = require('fs'), path = require('path');
try {
  const root = path.join(__dirname, '..');
  const file = path.join(root, 'index.html');
  const data = JSON.parse(fs.readFileSync(path.join(root, 'data/companies.json'), 'utf8'));
  let html = fs.readFileSync(file, 'utf8');

  // same founder count as app.js
  const set = new Set();
  data.forEach(c => (c.founders || '').split(/,|\band\b|&/).forEach(f => {
    f = f.trim(); if (f.length > 2) set.add(f.toLowerCase());
  }));

  const put = (id, val) => {
    const re = new RegExp('(<[a-z0-9]+[^>]*\\bid="' + id + '"[^>]*>)([^<]*)(<)', 'i');
    if (!re.test(html)) { console.warn('[bake] #' + id + ' not found, skipped'); return; }
    html = html.replace(re, (m, a, old, z) => a + val + z);
  };
  put('stat-startups', data.length);
  put('stat-founders', set.size);
  html = html.replace(/(<[a-z0-9]+[^>]*\bid="radar-sub"[^>]*>[^<]*?)\d+( and counting)/i, '$1' + data.length + '$2');

  // page copy from data/content.json, rendered the same way app.js renders it,
  // so the script finds nothing to change and the hero never repaints
  try {
    const C = JSON.parse(fs.readFileSync(path.join(root, 'data/content.json'), 'utf8'));
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const md = s => {
      s = esc(s);
      s = s.replace(/\[([^\]]+)\]\((mailto:[^)\s]+|https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/==([^=]+)==/g, '<span class="hl">$1</span>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return s;
    };
    let n = 0;
    const open = /<([a-z0-9]+)\b[^>]*\bdata-c="([^"]+)"[^>]*>/gi;
    let m, out = '', last = 0;
    while ((m = open.exec(html))) {
      const tag = m[1].toLowerCase(), key = m[2], v = C[key];
      const start = m.index + m[0].length;
      // find the matching close tag, allowing nested tags of the same name
      const re = new RegExp('<(/?)' + tag + '\\b[^>]*>', 'gi'); re.lastIndex = start;
      let depth = 1, t, end = -1;
      while ((t = re.exec(html))) { depth += t[1] ? -1 : 1; if (!depth) { end = t.index; break; } }
      if (end < 0 || typeof v !== 'string' || !v.trim()) continue;
      out += html.slice(last, start) + md(v); last = end; open.lastIndex = end; n++;
    }
    html = out + html.slice(last);
    console.log('[bake] copy: ' + n + ' blocks from content.json');
  } catch (e) { console.warn('[bake] copy skipped: ' + e.message); }

  // the "30 lists" chip row and hero button, so they are in place before any
  // script runs and nothing in the hero moves when lists.js takes over
  try {
    const L = JSON.parse(fs.readFileSync(path.join(root, 'data/lists.json'), 'utf8'));
    const lists = (L.lists || L).filter(l => l.status === 'live' || l.status === 'soon');
    const live = lists.filter(l => l.status === 'live');
    const src = fs.readFileSync(path.join(root, 'lists.js'), 'utf8');
    const g = src.slice(src.indexOf('var STAMP_GLYPHS'));
    const GLY = new Function(g.slice(0, g.indexOf('};') + 2) + ' return STAMP_GLYPHS;')();
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (lists.length) {
      const strip = '<span class="hl-label">// THE 30 LISTS</span>' + lists.map(l => {
        const glyph = '<svg viewBox="-40 -40 80 80" aria-hidden="true" style="color:currentColor">' + (GLY[(l.stamp || {}).glyph] || GLY.anchor) + '</svg>';
        return l.status === 'live'
          ? '<a class="hl-chip is-live" href="#lists" data-list="' + esc(l.id) + '">' + glyph + '<span>' + esc(l.name) + '</span>' + ((l.featured || !live.some(x => x.featured)) ? '<em>New</em>' : '') + '</a>'
          : '<span class="hl-chip is-soon">' + glyph + '<span>' + esc(l.name) + '</span><em>Soon</em></span>';
      }).join('');
      html = html.replace(/<div class="hero-lists" id="hero-lists" hidden><\/div>/, '<div class="hero-lists" id="hero-lists">' + strip + '</div>');
    }
    if (live.length) {
      const label = 'Explore ' + (live.length > 1 ? 'the lists' : live[0].name) + ' \u2193';
      html = html.replace(/<a class="btn btn-line" href="#lists" id="hero-lists-btn" hidden>[^<]*<\/a>/,
        '<a class="btn btn-line" href="#lists" id="hero-lists-btn" data-list="' + esc((live.find(x => x.featured) || live[0]).id) + '">' + label + '</a>');
    }
    // rings of 30 marks around the radar, and the legend under it, drawn here so
    // the radar sits in its final place from the first frame (lists.js only wires them up)
    if (lists.length) {
      const SWEEP = 5.5;
      let svg = '';
      lists.forEach((l, k) => {
        const r = 54.5 + k * 4.4, isLive = l.status === 'live';
        const cos = (l.companies || []).slice().sort((a, b) => a.name.localeCompare(b.name));
        let marks = '';
        for (let i = 0; i < 30; i++) {
          const deg = i * 360 / 30 + 3, a = (deg - 90) * Math.PI / 180;
          const x1 = Math.cos(a) * (r - 1.3), y1 = Math.sin(a) * (r - 1.3), x2 = Math.cos(a) * (r + 1.3), y2 = Math.sin(a) * (r + 1.3);
          const nm = isLive && cos[i] ? cos[i].name : '';
          marks += '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" style="animation-delay:' + ((deg / 360) * SWEEP).toFixed(3) + 's">' +
                   (nm ? '<title>' + esc(nm) + ' · ' + esc(l.name) + '</title>' : '') + '</line>';
        }
        const ink = isLive ? (l.heroInk || '#00E64A') : '#636261';
        svg += '<g class="rr ' + (isLive ? 'is-live' : 'is-soon') + '" style="--ink:' + esc(ink) + '" data-list="' + esc(l.id) + '"><circle r="' + r + '" class="rr-track"/><g class="rr-marks">' + marks + '</g></g>';
      });
      const legend = lists.map(l => {
        const isLive = l.status === 'live', ink = isLive ? (l.heroInk || '#00E64A') : '#636261';
        const label = '<i style="--ink:' + esc(ink) + '"></i>' + esc(l.name) + (isLive ? '' : ' <em>soon</em>');
        return isLive ? '<a href="#lists" data-list="' + esc(l.id) + '">' + label + '</a>' : '<span>' + label + '</span>';
      }).join('') + '<span class="rr-note">one mark per company</span>';
      const anchor = '<div class="radar-contacts" id="radar-contacts"></div>\n        </div>';
      if (html.includes(anchor) && !html.includes('id="radar-rings"')) {
        html = html.replace(anchor, '<div class="radar-contacts" id="radar-contacts"></div>\n          <svg class="radar-rings" id="radar-rings" viewBox="-64 -64 128 128" aria-hidden="false">' + svg + '</svg>\n        </div>\n        <div class="rr-legend">' + legend + '</div>');
      }
    }
    console.log('[bake] hero lists strip: ' + lists.length + ' lists');
  } catch (e) { console.warn('[bake] lists strip skipped: ' + e.message); }

  fs.writeFileSync(file, html);
  console.log('[bake] index.html: ' + data.length + ' startups, ' + set.size + ' founders');
} catch (e) {
  console.warn('[bake] skipped: ' + e.message);
}
