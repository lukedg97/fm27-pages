/* D3 engine for the club analysis sites (built by build_site.py; one site per save, configured by data/<save>/site.json).
   Reads window.DATA ({meta, rows}) and window.THEMES ({light, dark}); light/dark toggle, hash routing, keys 1-6, T, Ctrl+K / "/".
   Rules from the data-visualization skill: top right is good and bottom left is bad (all x axes run low to high = worse to better,
   ranked lists put the best first), square bar corners, data in monospace (CSS classes .num/.val/.cellv/.ax text).
   Chart structure follows the Observable D3 gallery bar-chart and scatterplot patterns (https://observablehq.com/@d3/gallery);
   the code is written for this site. */
(function () {
  'use strict';
  const D = window.DATA.rows, META = window.DATA.meta, GROUPS = META.groups;
  let T = window.THEMES[document.documentElement.dataset.theme];
  const NEG = { pl: true, hl: true }; // formula inputs that count against a player: fewer is better
  /* one small line icon per page, drawn like the chart it opens (currentColor, 24 x 24) */
/* 10_icons.js: Page and category icons. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.)
   One solid weight throughout (gallery NI-3). A football subject is drawn as the football thing (NI-6); a page that is
   a chart is drawn as that chart in miniature (NI-8). */
  const ico = body => '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" fill-rule="evenodd" aria-hidden="true">' + body + '</svg>';
  const ICONS = (() => {
    const P = (d, o) => '<path d="' + d + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    const S = (d, w, o) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 2.2) + '" stroke-linecap="round" stroke-linejoin="round"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    const B = (x, y, w, h, o) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    const D = (x, y, r, o) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 2) + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
    /* a circle as a path piece, so a solid shape can have holes */
    const O = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z';
    const SHIELD = 'M12 2l8 2.800V11c0 5-3.500 9-8 11-4.500-2-8-6-8-11V4.800z';
    const SHIRT = 'M8.500 3L2.500 6.500l2 4.500 2-.8V21h11V10.200l2 .8 2-4.500L15.500 3c-.5 1.600-1.800 2.500-3.5 2.500S9 4.600 8.500 3z';
    const axes = S('M4 3.500V20h16.500');
    /* the pitch faded, with one area of it solid: the position groups */
    const zone = (...r) => B(4, 2, 16, 20, .28) + r.map(a => B(...a)).join('');
    const cells = [4, 10, 16].map((y, r) => [3.500, 9.700, 15.900].map((x, c) => B(x, y - .5, 4.600, 4.600, [[1, .4, .65], [.4, 1, .4], [.65, .4, 1]][r][c])).join('')).join('');
    const raw = {
      /* categories */
      'g-Club': P('M3 21.500V13c3-2 6-3 9-3s6 1 9 3v8.500h-4V17H7v4.500z') + S('M12 9V3', 1.8) + P('M12 2.500L18 4.800 12 7z'),
      'g-Players': P(SHIRT),
      'g-Positions': P('M6 2h12a2 2 0 0 1 2 2v7h-5.100a3 3 0 0 0-5.800 0H4V4a2 2 0 0 1 2-2zM4 13h5.100a3 3 0 0 0 5.800 0H20v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z') + D(12, 12, 1.500),
      'g-Play': P(O(12, 12, 10) + 'M12 7.500l4.300 3.100-1.650 5.100h-5.300L7.700 10.600z'),
      'g-Scatter': S('M3 12h18M12 3v18', 1.6, .45) + D(17, 7, 2.800) + D(7, 8.500, 2) + D(8, 17, 2.200) + D(17, 16, 1.700),
      'g-Manage': P('M7 4h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z' + O(15, 10, 2.200) + 'M8 14.200l1.200-1.200 1.300 1.300 1.300-1.300 1.200 1.200-1.300 1.300 1.300 1.300-1.200 1.200-1.300-1.300-1.300 1.300-1.200-1.200 1.300-1.300z') + B(9, 2, 6, 3.500),
      'g-About': P('M2 7.500h13a7 7 0 1 1-6.500 9.600L2 13.500z' + O(15, 14.500, 2.600)) + S('M11 4.500V2M15 4.500L17 2.500M7 4.500L5 2.500', 1.8),
      /* club */
      team: B(3.500, 3.500, 8, 8) + B(12.500, 3.500, 8, 8, .4) + B(3.500, 12.500, 8, 8, .4) + B(12.500, 12.500, 8, 8, .65),
      teams: B(12, 3.500, 8, 3.400) + B(7, 8.200, 5, 3.400, .45) + B(12, 12.900, 5.500, 3.400) + B(4, 17.600, 8, 3.400, .45) + B(11.300, 2, 1.400, 20),
      teamgrid: B(3.500, 3, 17, 3.400) + [9, 15].map((y, r) => [3.500, 9.700, 15.900].map((x, c) => B(x, y, 4.600, 4.600, (r + c) % 2 ? .4 : .75)).join('')).join(''),
      clubcmp: B(3, 4, 8, 3.600) + B(6, 10.200, 5, 3.600) + B(4.500, 16.400, 6.500, 3.600) + B(13, 4, 5, 3.600, .45) + B(13, 10.200, 8, 3.600, .45) + B(13, 16.400, 4, 3.600, .45),
      style: P('M12 2.500l9.500 7-3.600 11.500H6.100L2.500 9.500z', .3) + P('M12 6l5.500 5-3 6.500H9L7 10z'),
      luck: axes + S('M6 18L19 5', 1.4, .5) + D(9, 10, 2.400) + D(15.500, 14.500, 2.400) + D(18, 8, 1.800),
      trends: S('M3.500 17l5-6 4 3L19 6', 2.800) + D(19.500, 5.500, 3) + S('M3.500 21h17', 1.600, .4),
      /* players */
      overview: [4.500, 10, 15.500, 21].map((y, i) => D(4.500, y - 1.500, 2) + B(9, y - 3, 12, 3, i % 2 ? .55 : 1)).join(''),
      pprof: D(12, 7.500, 4.800) + P('M3.500 21.500c0-5.500 3.800-8 8.500-8s8.500 2.500 8.500 8z'),
      plcmp: D(8.500, 8, 4) + P('M1.500 21c0-4.500 3-7 7-7s7 2.500 7 7z') + D(17.500, 9, 3, .5) + P('M16.500 14c3.500.3 6 2.800 6 7h-5c0-3-.3-5-1-7z', .5),
      rankings: B(3, 4, 18, 3.800) + B(3, 10.100, 13, 3.800, .7) + B(3, 16.200, 8, 3.800, .4),
      grid: cells,
      profiles: B(3, 4, 18, 3.600, .3) + B(3, 4, 11, 3.600) + B(3, 10.200, 18, 3.600, .3) + B(3, 10.200, 15, 3.600) + B(3, 16.400, 18, 3.600, .3) + B(3, 16.400, 7, 3.600),
      age: S('M3 20c4 0 4.500-13 9-13s5 8 9 9', 2.400) + S('M12 7v13', 1.400, .45) + D(12, 7, 2.600),
      /* positions */
      'grp-st': zone([8.500, 3, 7, 5.500]),
      'grp-wide-am': zone([4.800, 4, 4, 9], [15.200, 4, 4, 9]),
      'grp-cm-dm': zone([7.500, 9, 9, 7]),
      'grp-fb-wb': zone([4.800, 11.500, 4, 9], [15.200, 11.500, 4, 9]),
      'grp-cb': zone([7.500, 15, 9, 4.500]),
      'grp-gk': zone([8.500, 18, 7, 3.200]),
      replacement: S('M3 12h18', 1.400, .5) + S('M12 4v16', 1.600) + D(5.500, 12, 2) + D(9, 12, 1.600, .55) + D(15.500, 12, 1.600, .55) + D(19, 12, 2.600),
      keepers: S('M3 6h18M3 12h18M3 18h18', 1.400, .4) + D(16.500, 6, 2.700) + D(8.500, 12, 2.700) + D(13, 18, 2.700),
      /* play: scoring (ball in the net), creating (pass to a runner), preventing (the wall), keeper (glove) */
      'cat-gs': S('M3 20V5h18v15', 2.200) + S('M7.500 5v15M16.500 5v15M3 10h18M3 15h18', .9, .4) + D(12, 16, 4),
      'cat-gc': D(5, 18.500, 3) + S('M6.500 14C8 7.500 12 6 17.500 7.500', 2.200) + P('M15.500 3l6.500 5.500-7.500 3z') + D(18.500, 18.500, 3, .45),
      'cat-gp': [5, 12, 19].map(x => D(x, 6.500, 2.600) + B(x - 3, 10.500, 6, 11)).join(''),
      'cat-gg': P('M7 22v-4l-3.500-5.500c-.8-1.600 1.400-2.700 2.400-1.400L8 13.500V5a1.400 1.400 0 0 1 2.800 0v5h.4V3.200a1.400 1.400 0 0 1 2.800 0V10h.4V4.200a1.400 1.400 0 0 1 2.800 0V10.500h.4V7a1.400 1.400 0 0 1 2.8 0v9.500l-2 3V22z'),
      attacking: P('M12 6l7 8h-4.200v8H9.2v-8H5z') + B(3, 2, 18, 2.600),
      buildup: S('M5.500 17.500l6-7 7-5.500', 1.600, .55) + D(5, 18, 3) + D(12, 10, 3) + D(19, 5, 3),
      pressing: D(12, 12, 3.200) + P('M2 8l5 4-5 4zM22 8l-5 4 5 4zM8 2l4 5 4-5zM8 22l4-5 4 5z'),
      defending: P(SHIELD),
      /* scatter */
      compare: axes + D(8.500, 15.500, 2) + D(12, 12.500, 2) + D(14, 9, 2) + D(18.500, 6, 2.800),
      prevscore: axes + D(8.500, 6.500, 2.800) + D(11.500, 11, 2) + D(15, 12.500, 2) + D(18.500, 16, 2),
      midfield: D(6.500, 16.500, 3) + D(11.500, 6.500, 3.500) + D(18, 14, 4) + D(18.500, 4.500, 1.800, .55) + D(12.500, 19.500, 1.800, .55),
      cost: axes + P(O(15, 9, 6) + 'M16.800 6.400c-2-1-3.800.2-3.800 1.900v.4h-1v1.400h1v1l-1 1.100h6v-1.500h-3.400v-.6h2.200V8.700h-2.200v-.5c0-.9.9-1.200 1.600-.7z'),
      xychart: axes + D(8.500, 15.500, 2) + D(11.500, 11, 2) + S('M17 4v8M13 8h8', 2.400),
      /* manage */
      tactic: P('M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z' + O(12, 6.500, 1.800) + O(8, 11.500, 1.800) + O(16, 11.500, 1.800) + O(8, 17, 1.800) + O(16, 17, 1.800)),
      needs: B(3, 11, 4, 10, .45) + B(10, 6, 4, 15) + B(17, 13, 4, 8, .45) + D(12, 3, 2),
      targets: P(O(12, 12, 8.500) + O(12, 12, 6)) + D(12, 12, 2.800) + S('M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4', 1.800),
      contracts: P('M5 2h10l5 5v15H5zM8 10.500v1.800h9v-1.800zM8 14.500v1.800h9v-1.800zM8 18.500v1.500h5v-1.500z'),
      /* a mark that something needs a look: the Squad Planner position header's statuses */
      alert: P('M10.300 3.200a2 2 0 0 1 3.400 0l8.500 14.600a2 2 0 0 1-1.700 3H3.500a2 2 0 0 1-1.700-3zM10.700 8.500l.3 6.500h2l.3-6.500z' + O(12, 17.800, 1.500)),
      /* about */
      war: B(3, 14, 4, 7) + B(8.500, 9, 4, 5, .6) + B(14, 5, 4, 4, .6) + B(19, 5, 3, 16),
      method: P(O(12, 12, 10) + O(12, 7.400, 1.600) + 'M10.600 10.500h2.800v7.200h-2.800z')
    };
    const out = {};
    Object.keys(raw).forEach(k => { out[k] = ico(raw[k]); });
    return out;
  })();
/* 12_page_tables.js: Page list, navigation sections, club and league row sets. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const SUBP = [['cat-gs', 'Scoring Breakdown'], ['cat-gc', 'Creating Breakdown'], ['cat-gp', 'Preventing Breakdown'], ['cat-gg', 'Keeper Breakdown'],
                ['grp-st', 'ST Breakdown'], ['grp-wide-am', 'Wide/AM Breakdown'], ['grp-cm-dm', 'CM/DM Breakdown'], ['grp-fb-wb', 'FB/WB Breakdown'], ['grp-cb', 'CB Breakdown'], ['grp-gk', 'GK Breakdown']]
    .map(p => [p[0], p[1], ICONS[p[0]], true]);
  /* Navigation order and sections. Breakdown pages are shown as compact chips (categories, then position groups). */
  const TOPD = { team: 'Team Overview', teams: 'Team Bars', teamgrid: 'Team Percentile Grid', clubcmp: 'Club Comparison', plcmp: 'Player Comparison', overview: 'Squad', pprof: 'Player Profile', attacking: 'Attacking', buildup: 'Build-Up', pressing: 'Pressing', defending: 'Defending', xychart: 'Chart Builder', rankings: 'Ranked Bars', grid: 'Percentile Grid', profiles: 'Profile Bars', compare: 'Creating vs Scoring', prevscore: 'Preventing vs Scoring', midfield: 'Creating vs Preventing',
    replacement: 'Replacement Strips', tactic: 'Tactic', needs: 'Squad Planner', targets: 'Targets', contracts: 'Our Contracts', style: 'Team Style', luck: 'Goals vs Expected', age: 'Age and Development', trends: 'Trends', keepers: 'Keeper Dots', cost: 'Wage vs Contribution', war: 'WAR Explanation', method: 'Method' };
  /* Sorted by subject (gallery IA-2): each section answers "what is this page about". Team Overview stays first, as the page the site opens on. */
  const NAVSEC = [['Club', ['team', 'teams', 'teamgrid', 'clubcmp', 'style', 'luck', 'trends']], ['Players', ['overview', 'pprof', 'plcmp', 'rankings', 'grid', 'profiles', 'age']],
    ['Positions', ['grp-st', 'grp-wide-am', 'grp-cm-dm', 'grp-fb-wb', 'grp-cb', 'grp-gk', 'replacement', 'keepers']], ['Play', ['cat-gs', 'cat-gc', 'cat-gp', 'cat-gg', 'attacking', 'buildup', 'pressing', 'defending']],
    ['Scatter', ['compare', 'prevscore', 'midfield', 'cost', 'xychart']], ['Manage', ['tactic', 'needs', 'targets', 'contracts']], ['About', ['war', 'method']]];
  const SUBM = {}; SUBP.forEach(p => { SUBM[p[0]] = p; });
  const PAGES = [].concat(...NAVSEC.map(sc => sc[1].map(id => SUBM[id] || [id, TOPD[id], ICONS[id], false])));
  const TOPP = PAGES.filter(p => !p[3]);
  const CLUB = D.filter(r => r.club);
  const LEAGUE = D.filter(r => r.eligible);
/* 14_ui_data.js: Components: data helpers (percentiles, storage). (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* pctRank(pool, r, get, lower): midrank percentile 0-100 of r among the OTHER members of pool by get(q). lower = true when fewer is better. An empty pool gives 50. */
  const pctRank = (pool, r, get, lower) => { const a = pool.filter(q => q !== r); if (!a.length) return 50; const x = get(r), p = 100 * (a.filter(q => get(q) < x).length + 0.5 * a.filter(q => get(q) === x).length) / a.length; return lower ? 100 - p : p; };
  /* grpPct(r, field): percentile of a player's field within league players of the same position group. posPct(r): the overall position percentile (r.pct, or Goals Above Replacement when unset). */
  const grpPct = (r, f) => pctRank(LEAGUE.filter(q => q.grp === r.grp), r, q => q[f]);
  const posPct = r => r.pct == null ? grpPct(r, 'gar') : r.pct;
  /* store: localStorage that never throws (storage may be blocked for local files). get/set hold JSON, getStr/setStr hold a plain string. */
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (err) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (err) { /* ignore */ } },
    getStr: k => { try { return localStorage.getItem(k); } catch (err) { return null; } },
    setStr: (k, v) => { try { localStorage.setItem(k, v); } catch (err) { /* ignore */ } } };
/* 15_ui_controls.js: Components: the logic behind the filters (position groups, single choices, shared option lists). (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* Position filter: st.grp is 'All' or a comma list of groups. A plain click picks one group; shift-click adds or removes groups. */
  const POSTIP = 'Click for one group; hold Shift and click to add or remove groups';
  const grpHas = (st, g) => st.grp === 'All' || st.grp.split(',').includes(g);
  const grpOn = (st, g) => g === 'All' ? st.grp === 'All' : st.grp !== 'All' && st.grp.split(',').includes(g);
  const grpPick = (st, g, shift) => { if (g === 'All') { st.grp = 'All'; return; } if (!shift) { st.grp = g; return; }
    const cur = st.grp === 'All' ? [] : st.grp.split(','), i = cur.indexOf(g); if (i >= 0) cur.splice(i, 1); else cur.push(g);
    st.grp = cur.length ? GROUPS.filter(q => cur.includes(q)).join(',') : 'All'; };
  const attrSync = (v, attr, st, key) => v.querySelectorAll('[data-' + attr + ']').forEach(b => b.classList.toggle('on', b.dataset[attr] === st[key]));
  const attrBind = (v, attr, st, key, after) => v.querySelectorAll('[data-' + attr + ']').forEach(b => b.addEventListener('click', () => { st[key] = b.dataset[attr]; after(); }));
  const DOTX = [{ k: 'low', label: 'Low minutes', opts: [['show', 'Show'], ['hide', 'Hide']] }, { k: 'size', label: 'Dot size', opts: [['min', 'Minutes'], ['fix', 'Fixed']] }];
  const SYMX = { k: 'axis', label: 'Axis scale', opts: [['lin', 'Linear'], ['sym', 'Compressed']] };
/* 16_ui_page.js: Components: page scaffolds and legends. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* ph(title, sub, extraHtml): page heading. pageHtml(cls, title, sub, body, extraHtml): a whole page; */
  const ph = (title, sub, extra, under) => '<div class="ph">' + (under ? '<div class="ph-t"><h1>' + title + '</h1>' + under + '</div>' : '<h1>' + title + '</h1>') + '<span class="sub">' + sub + '</span>' + (extra || '') + '</div>';
  const pageHtml = (cls, title, sub, body, extra) => '<div class="' + cls + '">' + ph(title, sub, extra) + (body || '') + '</div>';
  /* The page legend builds itself. A page puts an empty autoLegend() in its heading; after drawing, buildLegend(view) fills it with the key of every component found on the page.
     A new component that needs explaining gets one entry here: [selector that shows it is in use, its key]. */
  const autoLegend = () => '<div class="lgd" data-auto></div>';
  const dotKey = () => '<div class="dot-key">' + [['me', esc(META.club)], ['club', 'Other clubs'], ['mid', 'Middle half of the league'], ['avg', 'League average']]
    .map(([k, n]) => '<span><i class="k-' + k + '"></i>' + n + '</span>').join('') + '</div>';
  const tierKey = () => '<div class="tkey">' + ['Critical', 'Weak', 'Average', 'Good', 'Elite'].map(tierChip).join('') + '</div>';
  const LEGENDS = [['.dot-strip', dotKey], ['.dot-strip, .tier-large, .tier-value, .qt', tierKey]];
  const buildLegend = root => root.querySelectorAll('.lgd[data-auto]').forEach(el => { el.innerHTML = LEGENDS.filter(([sel]) => root.querySelector(sel)).map(([, key]) => key()).join(''); });
  /* fillCard(cls): the card that fills the page and holds one chart host (.chart), list host (.stc, .profgrid, .cmw) or document (.doc). */
  const fillCard = (cls, inner) => '<div class="card fill"><div class="' + cls + '">' + (inner || '') + '</div></div>';
  /* Legends: grpLegend() = the position colours; tierRamp() = the ramp strip of the five team tiers (the quality ramp strip is rampStrip(), in 32). */
  const grpLegend = () => legend(GROUPS.map(gn => [gn, grpColor(gn)]));
  const tierRamp = () => '<div class="rampk"><span class="rl">Critical</span><div class="rb">' + ['Critical', 'Weak', 'Average', 'Good', 'Elite'].map(n => '<i style="background:' + TQ(n).bg + '" title="' + n + '"></i>').join('') + '</div><span class="rl">Elite</span></div>';
/* 17_ui_axes.js: Components: chart axes. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* axisX(g, axis, y, keepLine, pad): bottom axis at y (d3 axis already given its ticks); no tick marks; the domain line is removed unless keepLine (then class axl). axisY(g, axis, x): left axis at x, always with the axl line. */
  const axisX = (g, ax, y, keepLine, pad) => { const a = g.append('g').attr('class', 'ax').attr('transform', 'translate(0,' + y + ')').call(ax.tickSize(0).tickPadding(pad == null ? 8 : pad)); const d = a.select('.domain'); if (keepLine) d.attr('class', 'axl'); else d.remove(); return a; };
  const axisY = (g, ax, x) => { const a = g.append('g').attr('class', 'ax').attr('transform', 'translate(' + x + ',0)').call(ax.tickSize(0).tickPadding(8)); a.select('.domain').attr('class', 'axl'); return a; };
/* 18_lineup_model.js: The committed squad plan (starting XI, tiers, cover, position groups) and its effects on site data. */
  const lineupKey = 'club-lineup:' + META.club;
  const playerId = r => r.id || r.name;
  const canMoveGroup = (r, group) => GROUPS.includes(group) && (group === 'GK') === (r.grp === 'GK');
  const savedLineup = store.get(lineupKey) || {};
  /* Plan format 3: xi (player id per tactic slot), tiers (bench | deep | others | out for non-starters), cover (positions per player),
     benchSlots, backups (target per group), groups (starters playing outside their export group), tacticSig. Older formats are read once and converted. */
  function migratePlan(s) {
    if (s.version === 3) return s;
    const lanes = { backups: 'bench', others: 'others', injured: 'out' };
    const tiers = Object.fromEntries(Object.entries(s.reserves || {}).filter(([, l]) => lanes[l]).map(([id, l]) => [id, lanes[l]]));
    return { version: 3, xi: Array.isArray(s.tactic?.starterIds) ? s.tactic.starterIds : null,
      legacyStarters: Array.isArray(s.starters) ? s.starters : null, legacyPositions: s.positions || {}, tiers, cover: s.exactCover || {},
      benchSlots: s.benchSlots, backups: s.slots ? Object.fromEntries(Object.entries(s.slots).map(([g, p]) => [g, p[1]])) : null, groups: s.groups || {} };
  }
  const savedPlan = migratePlan(savedLineup);
  const planHasData = Boolean(savedPlan.xi || savedPlan.legacyStarters || Object.keys(savedPlan.tiers || {}).length);
  const clubById = id => CLUB.find(r => playerId(r) === id);
  const automaticXI = rows => {
    const byMinutes = rows.slice().sort((a, b) => b.min - a.min || a.name.localeCompare(b.name));
    return byMinutes.filter(r => r.grp === 'GK').slice(0, 1)
      .concat(byMinutes.filter(r => r.grp !== 'GK').slice(0, 10));
  };
  const validXI = rows => rows.length === 11 && rows.filter(r => r.grp === 'GK').length === 1;
  const availableForXI = r => savedPlan.tiers?.[playerId(r)] !== 'out';
  const plannedXI = (savedPlan.xi || savedPlan.legacyStarters || []).map(clubById).filter(r => r && availableForXI(r));
  const manualXI = validXI(plannedXI) ? plannedXI : [];
  const hasManualXI = manualXI.length === 11;
  const garFields = { gs: 'score', gc: 'create', gp: 'prevent', gg: 'gk' };
  const roundGar = x => Math.round(x * 1e6) / 1e6;
  const xiComponents = xs => Object.fromEntries(Object.entries(garFields).map(([k, field]) => [k, d3.sum(xs, r => r[field])]));

  /* Raw per-90 sums of each club's eleven (ours: the committed plan, others: highest-minute keeper and ten outfielders). Callers centre them. */
  function lineupTeamRows(ourXI) {
    const starters = ourXI && validXI(ourXI) ? ourXI : hasManualXI ? manualXI : automaticXI(CLUB.filter(availableForXI));
    return META.teams.map(t => {
      let xi = t.club ? xiComponents(starters) : t.xi;
      if (!xi) return null;
      /* no keeper in the export: the eleventh man is a replacement-level one */
      const assumed = !t.club && xi.n === 10 && keeperGap(t) > 0, rep = META.repl.GK;
      if (assumed) xi = { n: 11, gs: xi.gs + rep.score, gc: xi.gc + rep.create, gp: xi.gp + rep.prevent, gg: xi.gg + rep.gk };
      return { team: t.team, club: t.club, assumed, n: t.club ? starters.length : xi.n, gs: xi.gs, gc: xi.gc, gp: xi.gp, gg: xi.gg,
        lineup: t.club ? (ourXI ? 'Draft lineup' : hasManualXI ? 'Chosen lineup' : 'Highest-minute lineup') : 'Estimated lineup' };
    }).filter(Boolean);
  }

  function applyPositionGroups() {
    const moves = CLUB.flatMap(r => {
      const group = savedPlan.groups?.[playerId(r)];
      if (!canMoveGroup(r, group) || group === r.grp) return [];
      return [{ r, from: r.grp, to: group }];
    });
    if (!moves.length) return;
    const team = META.teams.find(t => t.club);
    const history = META.trends;
    const minutes = history.minutes || {};
    const historyTotals = history.points.map((_, i) => d3.sum(Object.values(minutes), ms => ms[i]));
    moves.forEach(({ r, from, to }) => {
      const oldRep = META.repl[from], newRep = META.repl[to], weight = r.min / 90;
      for (const [key, field] of Object.entries(garFields)) {
        const change = oldRep[field] - newRep[field];
        team.raw_groups[from][key] -= r[field] * weight;
        team.raw_groups[to][key] += r[field] * weight;
        team.gcomp[from][key] -= r[key] * weight;
        team.rep[key] -= change * weight;
        team[key] += change * weight;
        r[key] = roundGar(r[key] + change);
        team.gcomp[to][key] += r[key] * weight;
      }
      team.groups[from] -= r.cum;
      const change = oldRep.total - newRep.total;
      r.gar = roundGar(r.gar + change);
      r.cum = roundGar(r.gar * weight);
      team.groups[to] += r.cum;
      team.total += change * weight;
      r.exportGroup = from;
      r.grp = to;
      r.pos = to;
      r.rp = false;
      const series = history.players.find(p => p.name === r.name);
      if (series) {
        series.grp = to;
        series.gar = series.gar.map(x => x == null ? null : roundGar(x + change));
      }
      (minutes[r.name] || []).forEach((m, i) => {
        if (historyTotals[i] && history.club[i] != null) history.club[i] += change * m * 11 / historyTotals[i];
      });
    });
    refreshPositionPercentiles(new Set(moves.flatMap(m => [m.from, m.to])));
    for (const [line, groups] of Object.entries({ def: ['CB', 'FB/WB'], mid: ['CM/DM'], att: ['Wide/AM', 'ST'] })) {
      team[line] = positionLineStyle(CLUB.filter(r => groups.includes(r.grp)), team.sty);
    }
  }

  function refreshPositionPercentiles(affected) {
    affected.forEach(group => {
      const pool = LEAGUE.filter(r => r.grp === group);
      D.filter(r => r.grp === group).forEach(r => {
        r.ngroup = pool.length;
        r.rank = 1 + pool.filter(q => q.gar > r.gar).length;
        for (const [key, field] of Object.entries({ pct: 'gar', ps: 'score', pc: 'create', pp: 'prevent' })) {
          r[key] = pool.some(q => q !== r) ? pctRank(pool, r, q => q[field]) : null;
        }
        if (r.club || r.eligible) {
          r.ip = Object.fromEntries(Object.keys(r.inp).map(k =>
            [k, pool.some(q => q !== r) ? pctRank(pool, r, q => q.inp[k], NEG[k]) : null]));
        }
      });
    });
  }

  function positionLineStyle(rows, fields) {
    const minutes = d3.sum(rows, r => r.min);
    if (!minutes) return null;
    const total = k => rows.some(r => r.att[k] != null) ? d3.sum(rows, r => r.att[k] * r.min / 90) : null;
    const ratios = { sa: ['sot', 'sh', 100], xgs: ['xg', 'sh', 1], lsp: ['ls', 'sh', 100],
      pp: ['pc', 'pa', 100], cp: ['cc', 'ca', 100], ps: ['pc2', 'pa2', 100], hp: ['hw', 'aa', 100] };
    return Object.fromEntries(Object.keys(fields).map(k => {
      if (ratios[k]) {
        const [a, b, scale] = ratios[k], top = total(a), bottom = total(b);
        return [k, top == null || !bottom ? null : scale * top / bottom];
      }
      const value = total(k);
      return [k, value == null ? null : value * 90 / minutes];
    }));
  }

  applyPositionGroups();
/* 18_ui_tiles.js: Components: coloured tiles. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* tierTd(pc, txt, tt, cls): table cell coloured by the quality ramp for percentile pc (a dash when null); tt = tooltip key; cls = extra class (pass '' to keep the trailing space the grids use). */
  const tierTd = (pc, txt, tt, cls) => { const c = cls === undefined ? '' : ' ' + cls; if (pc == null) return '<td class="sqn mute' + c + '">&ndash;</td>'; const t = qTier(pc); return '<td class="sqn fill' + c + '" data-tt="' + tt + '" style="background:' + t.bg + ';color:' + t.fg + '">' + txt + '</td>'; };
  /* tierTag(t, innerHtml, attrs): the small coloured tier tag (.qt) for a tier t (qTier/teamTier result); attrs is raw attribute text such as ' data-ctip="..."'. */
  const tierTag = (t, inner, attrs) => '<span class="qt" style="background:' + t.bg + ';color:' + t.fg + '"' + (attrs || '') + '>' + inner + '</span>';
  /* tierLarge(o, note): the large percentile (.tier-large): one block in the tier colour, the tier name over a line such as the rank, the percentile in a well beside them.
     o = { t: tier, p: percentile, tip: optional tooltip html }; null draws a dash. */
  const tierLarge = (o, note) => o ? '<span class="tier-large" style="--tier:' + o.t.bg + ';--tier-ink:' + o.t.fg + '"' + (o.tip ? ' data-ctip="' + esc(o.tip) + '"' : '') + '><b>' + o.t.name + '</b>' +
    (note ? '<small>' + note + '</small>' : '') + '<span class="num">' + Math.round(o.p) + '</span></span>' : '&ndash;';
  /* tierValue(o, value, rank): the large value-and-percentile (.tier-value), one block in the tier colour: the tier name, the raw value and the percentile in a well.
     With a rank (PV-10) the name and rank sit left of the value; without one (PV-12) the name sits over the value. o as for tierLarge; null draws a dash. */
  const tierValue = (o, value, rank) => o ? '<span class="tier-value' + (rank ? ' ranked' : '') + '" style="--tier:' + o.t.bg + ';--tier-ink:' + o.t.fg + '"' + (o.tip ? ' data-ctip="' + esc(o.tip) + '"' : '') + '><b>' + o.t.name + '</b>' +
    (rank ? '<small>' + rank + '</small>' : '') + '<strong>' + value + '</strong><span class="num">' + Math.round(o.p) + '</span></span>' : '&ndash;';
  /* tierRow(o, value, label): the value-and-percentile sized for a table row (.tier-value.row), laid out like the ranked form: tier name over a few words (the group it is ranked in), the raw value, the percentile in a well. */
  const tierRow = (o, value, label) => '<span class="tier-value row" style="--tier:' + o.t.bg + ';--tier-ink:' + o.t.fg + '"><b>' + o.t.name + '</b><small>' + label + '</small><strong>' + value + '</strong><span class="num">' + Math.round(o.p) + '</span></span>';
  /* numWell(text): a number in a table cell, in a well (.value.in-well). Give every value in a column the same decimals: right justified, the points then line up. */
  const numWell = h => '<span class="value in-well">' + h + '</span>';
  /* numBar(text, share, o): a number well with a gauge beside it, for any figure in a table. share = how full, 0 to 1 (value over the column's largest, or a percentile / 100).
     o = { shape: 'thermometer' (else a short bar), colour (else neutral), tip: tooltip html }. */
  const numBar = (text, share, o = {}) => '<span class="num-bar' + (o.shape ? ' ' + o.shape : '') + '" style="--p:' + (100 * Math.max(0, Math.min(1, share || 0))).toFixed(0) + '%' + (o.colour ? ';--tier:' + o.colour : '') + '"' + (o.tip ? ' data-ctip="' + esc(o.tip) + '"' : '') + '><i></i>' + numWell(text) + '</span>';
  /* Header sorting of a library .table (TH2-1): sortKey(key, label, first) is the pill in a <th>; first = the direction of its first click (1 lowest first, -1 highest).
     tableSort(table, key, dir, onSort) sorts the body rows by their data-<key> numbers (rows without one go last) and binds the headings; the chosen heading again reverses; onSort(key, dir) follows a choice. */
  const sortKey = (k, label, first) => '<button type="button" class="k" data-k="' + k + '" data-first="' + first + '">' + label + '</button>';
  /* superHead(label, inner): a super label over several header keys (.th-super), for one <th> */
  const superHead = (label, inner) => '<span class="th-super"><b>' + label + '</b><span>' + inner + '</span></span>';
  const tableSort = (tb, key, dir, onSort) => {
    const draw = () => { const body = tb.tBodies[0]; [...body.rows].sort((a, b) => (!(key in a.dataset) - !(key in b.dataset)) || (a.dataset[key] - b.dataset[key]) * dir).forEach(r => body.appendChild(r));
      tb.querySelectorAll('th .k').forEach(b => { const on = b.dataset.k === key; b.classList.toggle('on', on); b.classList.toggle('asc', on && dir > 0); if (!on) b.classList.remove('opened');
        b.closest('th').setAttribute('aria-sort', on ? (dir > 0 ? 'ascending' : 'descending') : 'none'); }); };
    tb.tHead.addEventListener('click', ev => { const b = ev.target.closest('.k'); if (!b) return; const was = key; dir = b.dataset.k === key ? -dir : +b.dataset.first; key = b.dataset.k; draw();
      if (was !== key) { b.style.setProperty('--x', ev.detail ? (ev.clientX - b.getBoundingClientRect().left) + 'px' : '50%'); b.classList.add('opened'); }
      if (onSort) onSort(key, dir); });
    draw();
  };
  /* growCells(table): the text of a library .table grows to fill its row. The row's largest item (a large percentile, a bar) sets the height; buttons and number wells
     take that height with one text size down each column, and one width per column. Nothing grows where the rows are stacked (narrow cards), and it shrinks back before the table would run over. */
  const growCells = tb => {
    let seen = '';
    const run = () => {
      const box = tb.parentElement, key = box.clientWidth + 'x' + box.clientHeight;
      if (!tb.isConnected || key === seen) return; seen = key;
      tb.classList.remove('grown');
      if (getComputedStyle(tb).display !== 'table') return;
      const inner = [...tb.tBodies[0].rows].map(r => { const c = r.cells[0], s = getComputedStyle(c); return r.getBoundingClientRect().height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - 1; });
      let h = Math.floor(Math.min(...inner, 49)), px = Math.min(20, Math.round(h * 0.4));
      if (px <= 13) return;
      tb.classList.add('grown');
      const fit = () => { tb.style.setProperty('--grow', px + 'px'); tb.style.setProperty('--grow-h', Math.min(h, Math.round(px * 2.45)) + 'px'); };
      /* a box that scrolls is meant to be taller than itself, so only its width can be run over; a cell's content must also fit its own column */
      const scrolls = /auto|scroll/.test(getComputedStyle(box).overflowY);
      const over = () => tb.offsetWidth > box.clientWidth + 1 || (!scrolls && box.scrollHeight > box.clientHeight + 1) ||
        [...tb.querySelectorAll('td > :only-child')].some(c => { const s = getComputedStyle(c.parentElement); return c.offsetWidth > c.parentElement.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1; });
      for (fit(); px > 13 && over(); fit()) px--;
      if (over()) tb.classList.remove('grown');
    };
    new ResizeObserver(() => requestAnimationFrame(run)).observe(tb.parentElement);
    document.fonts.ready.then(() => { seen = ''; run(); });
  };
  /* every library table grows by itself; no page has to ask */
  const autoGrow = () => document.querySelectorAll('table.table:not(.tipt):not([data-grow])').forEach(t => { if (t.tBodies.length && t.tBodies[0].rows.length) { t.dataset.grow = ''; growCells(t); } });
  new MutationObserver(() => requestAnimationFrame(autoGrow)).observe(document.body, { childList: true, subtree: true });
  /* evenCols(table, lead, marks, min): the same size for every tile column of a grid. lead = widths of the label columns (px); marks = one entry per tile column: the group's colour when it starts a group
     (an empty 12px gap with a thin bar of that colour is added on top, so its tile is as wide as the others), else false; min = smallest tile, below which the grid scrolls sideways. Call after drawing and when the width changes. */
  const evenCols = (tb, lead, marks, min) => {
    const pe = tb.parentElement, ps = getComputedStyle(pe), avail = Math.floor(Math.min(pe.clientWidth, pe.getBoundingClientRect().width) - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight));
    const sp = parseFloat(getComputedStyle(tb).borderSpacing) || 0, gaps = 12 * marks.filter(Boolean).length, fixed = d3.sum(lead) + sp * (lead.length + marks.length + 1) + gaps;
    const w = Math.max(min, Math.floor((avail - fixed) / marks.length)), cg = document.createElement('colgroup'), left = Math.max(0, Math.floor(avail - fixed - w * marks.length)); lead = [lead[0] + left].concat(lead.slice(1));
    cg.innerHTML = lead.concat(marks.map(m => w + (m ? 12 : 0))).map(x => '<col style="width:' + x + 'px">').join('');
    tb.querySelectorAll('colgroup').forEach(c => c.remove()); tb.prepend(cg); tb.style.tableLayout = 'fixed'; tb.style.width = fixed + left + w * marks.length + 'px';
    const cs = marks.filter(Boolean); tb.querySelectorAll('thead tr:nth-child(2) th.gb').forEach((c, i) => c.style.setProperty('--gc', cs.filter(q => q !== 'transparent')[i])); tb.querySelectorAll('tbody tr').forEach(r => r.querySelectorAll('td.gb').forEach((c, i) => c.style.setProperty('--gc', cs[i])));
  };
  /* evenRows(table, n, room, min, max): the same height for all n rows so that the table fills room px exactly. The rows take --rh; the few px that do not divide go to the heading (--hx). */
  const evenRows = (tb, n, room, min, max) => {
    const set = (rh, hx) => { tb.style.setProperty('--rh', rh + 'px'); tb.style.setProperty('--hx', hx + 'px'); };
    const gap = () => Math.floor(room - tb.getBoundingClientRect().height + 0.01);
    /* two-line names can hold a row open at first, so step towards the answer */
    let rh = min; set(rh, 0); for (let k = 0; k < 6; k++) { const d = Math.floor(gap() / n); if (!d) break; const next = Math.max(min, Math.min(max, rh + d)); if (next === rh) break; rh = next; set(rh, 0); }
    set(rh, rh === max ? 0 : Math.max(0, Math.min(n, gap()))); };
  const GRPCOL = id => T.palette[{ gs: 'score', gc: 'create', gp: 'prevent', gg: 'keeper' }[id]];
  /* Short names of the formula inputs, for narrow columns. */
  const INSHORT = { score: 'Goals', xa: 'Exp. Assists', pr: 'Prog. Passes', drb: 'Dribbles', pw: 'Poss. Won', tck: 'Tackles', hw: 'Headers Won', clr: 'Clears', blk: 'Blocks', pl: 'Poss. Lost', hl: 'Headers Lost',xgp: 'xG Prev.' };
/* 19_ui_card.js: Components: the content card and the stat tile. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* card(o): every content card. Header: o.title on the left, o.link = { go, text } on the right (go = page id; a quaternary button, the only part that is clickable), o.hint under it,
     then o.filters and o.sort (each filterBar html) and o.legend. A filter, sort or legend goes in the card when it affects only that card, at the top of the page when it affects several.
     Content is anchored to an edge: o.left, o.right, o.bottom, with o.fill taking the space between left and right, or o.body for one block that fills the card.
     The anchors respond to the card's own width, not the screen's: fill drops below in a medium card, right drops under left in a narrow one. o.cls adds a class.
     o.snap = 'page' (this card plus the page title, see cardPage), 'full', '3/4', '2/3', '1/2', '1/3' or '1/4': on phones and tablets the card takes that share of the screen under the top bar and scrolling snaps to it
     (classes cd-snap and snap-full, snap-1-2 ...); gaps are allowed for, so shares that add up to one fill the screen exactly. A card with more content grows. No effect on desktop. */
  /* rotateHint(what): a slim line for phones held upright, saying what turning the phone sideways adds ("all 15 columns"). Only where landscape really shows more. In a card use the option o.rotate = what. */
  const rotateHint = what => '<div class="rot"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="13" rx="1.6"/><path d="M9 20.5h10.4a1.6 1.6 0 0 0 1.6-1.6v-4.8a1.6 1.6 0 0 0-1.6-1.6H14"/><path d="M15 4.5a5 5 0 0 1 4.5 4.5M17.6 7.4l1.9 1.9 1.7-2.1"/></svg><span>Turn your phone sideways to see ' + what + '</span></div>';
  const card = o => {
    const slot = (k, html) => html == null ? '' : '<div class="cd-' + k + '">' + html + '</div>';
    const link = o.link ? '<a class="button quaternary cd-go" href="#'+ o.link.go + '" aria-label="' + esc(String(o.title).replace(/<[^>]*>/g, '') + ': ' + o.link.text) + '"><span>' + o.link.text + '</span> &rsaquo;</a>' : '';
    const row = slot('left', o.left) + slot('fill', o.fill) + slot('right', o.right);
    return '<div class="card cd' + (o.snap ? ' cd-snap snap-' + o.snap.replace('/', '-') : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>' + (o.title || link ? '<div class="cd-head"><h2>' + (o.title || '') + '</h2>' + link + '</div>' : '') +
      (o.hint ? '<p class="cd-hint">' + o.hint + '</p>' : '') + (o.filters || o.sort || o.legend || o.rotate ? '<div class="cd-ctl">' + (o.filters || '') + (o.sort ? '<div class="cd-sort">' + o.sort + '</div>' : '') + (o.legend ? '<div class="cd-lgd">' + o.legend + '</div>' : '') + (o.rotate ? rotateHint(o.rotate) : '') + '</div>' : '') + (row ? '<div class="cd-row">' + row + '</div>' : '') + slot('body', o.body) + slot('bottom', o.bottom) + '</div>';
  };
  /* cardPage(title, sub, cards): a page made of cards, each given as card() options. The title is always at the top of the page. If the first card has snap: 'page', on phones it and the title
     fill one screen together (wrapped in .scr, which vanishes on desktop). A card on its own usually needs no title. */
  const cardPage = (title, sub, cards) => { const own = cards[0].snap === 'page', html = cards.map(card); return '<div class="page cards">' + (own ? '<section class="scr">' : '') + ph(title, sub) + html[0] + (own ? '</section>' : '') + html.slice(1).join('') + '</div>'; };
  /* snapGroup(html, cls): several cards that share one phone screen and snap as one; put the page heading in the first group. On desktop the wrapper vanishes (display: contents), so the page's own grid still applies. */
  const snapGroup = (html, cls) => '<section class="scr sg' + (cls ? ' ' + cls : '') + '">' + html + '</section>';
  const snapBox = el => el.closest('.snap-page') ? el.closest('.scr') : el.closest('.cd-snap');
  /* snapRoom(el): height left for el inside its snap card, so a chart that sets its own height can fit the card's share of the screen; 0 when the card is not in snap mode. */
  const snapRoom = el => { const b = snapBox(el); if (!b || getComputedStyle(b).scrollSnapAlign === 'none') return 0;
    const cs = getComputedStyle(el.closest('.card')), foot = parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth);
    return parseFloat(getComputedStyle(b).minHeight) - (el.getBoundingClientRect().top - b.getBoundingClientRect().top) - foot; };
  /* fitText(el, min, max): the largest text size (px, half steps) at which el's snap card still fits its share of the screen. Outside snap mode the size is left to the CSS. */
  const fitText = (el, min, max) => { const b = snapBox(el); el.style.fontSize = ''; if (!b || !snapRoom(el)) return;
    const room = parseFloat(getComputedStyle(b).minHeight) + 1; let px = max; do { el.style.fontSize = px + 'px'; px -= 0.5; } while (b.offsetHeight > room && px >= min); };
  /* cardW(el): the content width of el's card, the same width the container queries in the CSS see. Use it, not the screen, to choose a narrow layout. */
  const cardW = el => { const c = el.closest('.card'), s = getComputedStyle(c); return c.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); };
  /* statTile(o): a card for one team figure. o = { title, value, tier, rank, strip, link, wide }: the value and percentile block (tier and rank; see tierValue), strip along the bottom. The wide card is filled with the tier colour, strip under the figures (SW-9, figures as SW2-5). */
  const statTile = o => card({ title: o.title, link: o.link, cls: 'st' + (o.wide ? ' st-wide' + (o.tier ? ' tinted' : '') : ''), style: o.wide && o.tier ? '--tier:' + o.tier.t.bg + ';--tier-ink:' + o.tier.t.fg : '', left: o.tier ? tierValue(o.tier, o.value, o.rank) + tierValue(o.tier, o.value) : '<span class="st-v num">' + o.value + '</span>', [o.wide ? 'fill' : 'bottom']: o.strip });
/* 20_value_money.js: Wage, Value for Money and tooltip text for wages. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* ---------- shared helpers: percentile within position group (others only), wage and Value for Money ---------- */
  const kfmt = x => '$' + d3.format(',.0f')(x / 1000) + 'K';
  const wageMid = r => r.wlo == null ? null : (r.wlo + r.whi) / 2;
  /* Value for Money. Dividing contribution by wage breaks for players at or below replacement (a bad player on a big wage looks better than the same player on a small one), so it is a subtraction instead:
     value = (contribution above the league average) minus (wage above the league average x an exchange rate). The rate is the spread of contribution divided by the spread of wage, so one standard
     deviation of wage cancels one standard deviation of contribution. More contribution always helps, a higher wage always hurts, at every level. */
  const VPOOL = LEAGUE.filter(q => q.wlo != null), wU = r => wageMid(r) / 10000;
  const V_MW = d3.mean(VPOOL, wU), V_MG = d3.mean(VPOOL, q => q.gar), V_RATE = d3.deviation(VPOOL, q => q.gar) / d3.deviation(VPOOL, wU);
  const vfmCost = r => wageMid(r) == null ? null : V_RATE * (wU(r) - V_MW), vfmGain = r => r.gar - V_MG;
  const vfm = r => wageMid(r) == null ? null : vfmGain(r) - vfmCost(r);
  const VFMPOOL = VPOOL.map(vfm);
  const vfmPct = r => { const w = vfm(r); if (w == null) return null; const o = VFMPOOL.slice(); if (LEAGUE.includes(r)) { const i = o.findIndex(x => Math.abs(x - w) < 1e-12); if (i >= 0) o.splice(i, 1); } return o.length ? 100 * (o.filter(x => x < w).length + 0.5 * o.filter(x => x === w).length) / o.length : 50; };
  const wageLine = r => r.wlo == null ? '&ndash;' : (r.whi !== r.wlo ? kfmt(r.wlo) + ' to ' + kfmt(r.whi) : kfmt(r.wlo));
  function wageTip(r) { const wp = vfmPct(r), wt = qTier(wp), gain = vfmGain(r), cost = vfmCost(r), v = vfm(r), dm = wageMid(r) - V_MW * 10000;
    return tipBox(Object.assign(playerHead(r), { hero: v == null ? '' : tipHero(s2(v), { t: wt, p: wp }, 'of ' + VFMPOOL.length + ' players'), scale: v == null ? '' : tipBar(wp, wt), lead: 'Value for Money', table: true, rows: [{ n: 'Above Replacement per 90', v: s2(r.gar) },
      { n: 'Wage a year' + (r.whi !== r.wlo ? ' (midpoint of ' + kfmt(r.wlo) + ' to ' + kfmt(r.whi) + ')' : ''), v: kfmt(wageMid(r)) }, { n: 'Contribution beyond the league average', v: s2(gain) },
      { n: 'Cost of the wage beyond the league average', v: s2(-cost) }] })) +
      '<div class="tn"><b>How it is calculated</b><br>1. Goals Above Replacement per 90 = weighted scoring, creating, preventing (or keeper) contribution, minus the replacement level of the player&#39;s position group. The league average for players with a wage is ' + s2(V_MG) + '.<br>' +
      '2. The wage is compared with the league average of ' + kfmt(V_MW * 10000) + ' a year (the midpoint if the export gives a range). The player is ' + kfmt(Math.abs(dm)) + (dm >= 0 ? ' above' : ' below') + ' it.<br>' +
      '3. Exchange rate: ' + V_RATE.toFixed(3) + ' goals per 90 for each $10K, the spread of contribution divided by the spread of wage, so one standard deviation of wage cancels one standard deviation of contribution.<br>' +
      '4. Value = step 1 beyond average minus the wage difference times the rate. Positive means better value than the average player; it works the same above and below replacement, which a ratio (contribution divided by wage) does not.<br>' +
      '5. Rank against all ' + VFMPOOL.length + ' eligible league players who have a wage, all positions together (the position adjustment is already inside step 1). Tier: <b>' + wt.name + '</b>, ' + nthP(wp) + ' percentile.<br>' +
      'It is a per 90 rate, so different minutes compare fairly. It does not include transfer fee or contract length.</div>'; }
/* 21_ui_dropdown.js: Components: the dropdown menu and its items. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* dropdown({ k, label, opts: [[value, text]...] }): a labelled menu button showing the current choice, with its list. dropItem(value, text): one row of the list, ticked when chosen; value null makes a heading. */
  const dropItem = (value, text) => value == null ? '<li class="dd-g" role="presentation">' + text + '</li>' : '<li class="dd-i" role="option" tabindex="-1" data-v="' + value + '"><span>' + text + '</span></li>';
  const dropdown = o => '<div class="dd" data-dd="' + o.k + '"><button type="button" class="dd-t" aria-haspopup="listbox" aria-expanded="false"><small>' + o.label + '</small><b></b></button>' +
    '<ul class="dd-l" role="listbox" aria-label="' + o.label + '" hidden>' + o.opts.map(q => dropItem(q[0], q[1])).join('') + '</ul></div>';
  /* dropSet(el, value): show value as chosen. dropBind(el, pick): open, close, arrow keys, Escape and outside taps; pick(value) runs when an item is chosen. */
  const dropSet = (el, value) => { let txt = ''; el.querySelectorAll('.dd-i').forEach(i => { const on = i.dataset.v === value; i.setAttribute('aria-selected', on); if (on) txt = i.innerHTML; }); el.querySelector('b').innerHTML = txt || 'Several'; };
  const dropOpen = (el, on) => { el.querySelector('.dd-l').hidden = !on; el.querySelector('.dd-t').setAttribute('aria-expanded', on); };
  const dropBind = (el, pick) => {
    const btn = el.querySelector('.dd-t'), items = [...el.querySelectorAll('.dd-i')], isOpen = () => btn.getAttribute('aria-expanded') === 'true';
    const open = () => { dropOpen(el, true); (items.find(i => i.getAttribute('aria-selected') === 'true') || items[0]).focus({ preventScroll: true }); };
    const choose = i => { dropOpen(el, false); btn.focus({ preventScroll: true }); pick(i.dataset.v); };
    btn.addEventListener('click', () => { if (isOpen()) dropOpen(el, false); else open(); });
    items.forEach(i => i.addEventListener('click', () => choose(i)));
    el.addEventListener('keydown', ev => {
      const n = items.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
      if (step) { ev.preventDefault(); if (isOpen()) items[(n + step + items.length) % items.length].focus(); else open(); }
      else if (isOpen() && ev.key === 'Escape') { dropOpen(el, false); btn.focus(); }
      else if (n >= 0 && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); choose(items[n]); }
      else return;
      ev.stopPropagation();
    });
    el.addEventListener('focusout', ev => { if (!el.contains(ev.relatedTarget)) dropOpen(el, false); });
  };
  document.addEventListener('pointerdown', ev => document.querySelectorAll('.dd').forEach(el => { if (!el.contains(ev.target)) dropOpen(el, false); }));
/* 22_format_tooltip.js: Number formats, escaping, storage keys. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const COMPS = [['gs', 'Scoring', 'score'], ['gc', 'Creating', 'create'], ['gp', 'Preventing', 'prevent'], ['gg', 'Goalkeeping', 'keeper']];
  const view = document.getElementById('view'), tip = document.getElementById('tip'), info = document.getElementById('info');
  const f2 = d3.format('.2f'), s2 = d3.format('+.2f'), f0 = d3.format(',.0f');
  let observers = [];

  /* ---------- helpers ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => '<span class="num">' + v + '</span>';
  const last = n => n.split(' ').slice(-1)[0];
  /* saved choices are per club, so two saved sites opened from the same folder never share them */
  const LSK = k => k + ':' + META.club;
  function rowHtml(r) {
    return tipBox(Object.assign(playerHead(r), { rows: [{ n: 'Contribution per 90', v: f2(r.total) }, { n: 'Scoring', v: s2(r.gs) }, { n: 'Creating', v: s2(r.gc) }, { n: 'Preventing', v: s2(r.gp) }].concat(r.gg ? [{ n: 'Keeper', v: s2(r.gg) }] : [],
      [{ n: 'Above Replacement per 90', v: s2(r.gar), tot: true }, { n: 'Over the season', v: s2(r.cum) }], r.pct == null ? [] : [{ n: 'Percentile in ' + esc(r.grp), v: Math.round(r.pct) + ' (' + r.rank + ' of ' + r.ngroup + ')' }]) }));
  }
  /* Player tooltip as a bar breakdown that adds up to the bar in the list. Category key k: weighted value per 90 of each input, then the
     group's replacement level taken off, ending on the category above replacement (the number on the list bar). No key: the categories
     (each already above replacement), ending on the player's total above replacement. Bar colour = the percentile ramp, where the player
     ranks among league players of the same position group on that line. */
/* 23_ui_filters.js: Components: the filter bar under a page heading. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* filterBar(st, filters, legendHtml): the controls that filter or sort a page. filters = [{ k, label, opts: [[value, text]...], multi, tip }]; the choice is kept in st[k].
     Wide: labelled button groups on one line with the legend at the end. Narrow (by the bar's own width): one dropdown per filter, side by side; a bar with three choices or fewer in all keeps its buttons.
     Works at the top of a page or in a card's filters slot; several bars may share one st.
     multi (position groups): st[k] is 'All' or a comma list and shift-click adds groups; the menus pick one. Returns { html, bind(v, after) }; after(k) runs on each change. */
  const POSF = { k: 'grp', label: 'Position', opts: ['All'].concat(GROUPS).map(g => [g, g]), multi: true, tip: POSTIP };
  let fbN = 0;
  /* Extra keys of a filter: menu = always a dropdown (long lists such as clubs or stats); phone = the dropdown only, for phones, where the wide page offers the choice another way
     (phone: 'up' = only while the phone is upright, when sideways shows everything).
     On a phone the first two filters show; the rest sit behind a small More button, which carries a dot when one of them is not at its first choice. */
  const FBMORE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h3M13 17h7"/><circle cx="16" cy="7" r="2.6"/><circle cx="10" cy="17" r="2.6"/></svg>';
  /* one listener for every More box: one per draw would keep every old page in memory */
  document.addEventListener('pointerdown', ev => document.querySelectorAll('.fb-more').forEach(box => { if (!box.contains(ev.target)) { box.lastElementChild.hidden = true; box.firstElementChild.setAttribute('aria-expanded', false); } }));
  const filterBar = (st, filters, lgd) => {
    const id = 'fb' + (++fbN), few = d3.sum(filters, f => f.menu || f.phone ? 9 : f.opts.length) <= 3, first = filters.map(f => st[f.k]);
    const isOn = (f, val) => f.multi ? grpOn(st, val) : st[f.k] === val, dd = f => dropdown(f).replace('class="dd"', 'class="dd' + (f.menu ? ' always' : '') + (f.phone === 'up' ? ' up' : '') + '"');
    const group = f => f.menu || f.phone ? '' : '<div class="ctl fb-b" role="group" aria-label="' + f.label + '"' + (f.tip ? ' title="' + f.tip + '"' : '') + '><span class="cl">' + f.label + '</span>' +
      f.opts.map(q => '<button type="button" data-f="' + f.k + '" data-v="' + q[0] + '">' + q[1] + '</button>').join('') + '</div>';
    const head = filters.length > 3 || (filters.length === 3 && filters[0].phone) ? 2 : filters.length, more = filters.slice(head);
    const html = '<div class="fb' + (few ? ' fb-few' : '') + '" id="' + id + '"><div class="ctlrow">' + filters.slice(0, head).map(f => group(f) + dd(f)).join('') + more.map(group).join('') +
      (more.length ? '<div class="fb-more"><button type="button" class="dd-t" aria-expanded="false" aria-label="More options">' + FBMORE + '</button><div class="fb-pop" hidden>' + more.map(dd).join('') + '</div></div>' : '') +
      (lgd ? '<div class="lgd">' + lgd + '</div>' : '') + '</div></div>';
    const bind = (v, after) => {
      const bar = v.querySelector('#' + id), get = k => filters.find(f => f.k === k), box = bar.querySelector('.fb-more');
      const sync = () => {
        bar.querySelectorAll('button[data-f]').forEach(b => { const on = isOn(get(b.dataset.f), b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        bar.querySelectorAll('.dd').forEach(d => dropSet(d, st[d.dataset.dd]));
        if (box) box.classList.toggle('set', more.some(f => st[f.k] !== first[filters.indexOf(f)])); };
      const set = (k, val, shift) => { if (get(k).multi) grpPick(st, val, shift); else st[k] = val; sync(); after(k); };
      bar.addEventListener('click', ev => { const b = ev.target.closest('button[data-f]'); if (b) set(b.dataset.f, b.dataset.v, ev.shiftKey); });
      bar.querySelectorAll('.dd').forEach(d => dropBind(d, val => set(d.dataset.dd, val, false)));
      if (box) { const b = box.firstElementChild, pop = b.nextElementSibling, show = on => { pop.hidden = !on; b.setAttribute('aria-expanded', on); };
        b.addEventListener('click', () => show(pop.hidden)); box.addEventListener('keydown', ev => { if (ev.key === 'Escape') show(false); });
      }
      sync();
    };
    return { html, bind, sync: v => v.querySelectorAll('#' + id + ' .dd').forEach(d => dropSet(d, st[d.dataset.dd])) };
  };
/* 24_chart_basics.js: Player bars, mount, svg, grid lines, legend, group colour. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const nthP = v => { const n = Math.round(v); return n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'); };
  function playerBars(r, k) {
    const pool = LEAGUE.filter(q => q.grp === r.grp), rp = META.repl[r.grp];
    const pc = f => pctRank(pool, r, q => q[f]);
    const CN = { gs: ['Scoring', 'score'], gc: ['Creating', 'create'], gp: ['Preventing', 'prevent'], gg: ['Keeper', 'gk'] };
    let rows, title, note;
    if (k) { const cat = CN[k]; title = cat[0] + ' per 90 minutes';
      rows = SUBS[k].map(q => ({ n: q[0] + (q[2] !== 1 ? ' <span class="w">&times;' + q[2] + '</span>' : ''), d: r.inp[q[1]] * q[2], p: r.ip && r.ip[q[1]] != null ? r.ip[q[1]] : null }));
      rows.push({ n: 'Replacement level (' + esc(r.grp) + ')', d: -rp[cat[1]], p: null });
      rows.push({ n: cat[0] + ' above replacement', d: r[k], p: pc(k), tot: true });
      note = 'Weighted goals per 90 minutes. The replacement level of the position group is taken off, which leaves the number on the bar.'; }
    else { title = 'Goals Above Replacement per 90 minutes';
      rows = ['gs', 'gc', 'gp'].concat(r.grp === 'GK' ? ['gg'] : []).map(c => ({ n: CN[c][0], d: r[c], p: pc(c) }));
      rows.push({ n: 'Above Replacement', d: r.gar, p: r.pct == null ? pc('gar') : r.pct, tot: true });
      note = 'Each category is already above the replacement level of the position group; they add up to the total.'; }
    rows.forEach(x => { const t = x.p == null ? null : qTier(x.p); x.c = t ? t.bg : 'var(--dim)'; x.tag = t ? tipTag(t, x.p) : ''; });
    /* the total is the answer: it heads the tooltip, large, and the table holds its parts */
    const tot = rows.pop(), tt = qTier(tot.p), among = pool.length + ' ' + esc(r.grp);
    return tipBox(Object.assign(playerHead(r), { hero: tipHero(s2(tot.d), { t: tt, p: tot.p }, (k ? 'above replacement &middot; ' : '') + 'of ' + among), scale: tipBar(tot.p, tt), lead: title, rows, table: true,
      note: note + ' Colours: where the player ranks among ' + pool.length + ' league ' + esc(r.grp) + ' players on that line (percentile ramp).' }));
  }
  function hover(sel) { sel.on('mousemove', (ev, d) => showTip(ev, rowHtml(d))).on('mouseleave', hideTip); }
  function mount(el, draw) {
    const run = () => { if (el.clientWidth > 60 && el.clientHeight > 60) draw(el); };
    run();
    /* the web font can change how text above wraps, and so the room a chart has: draw again once it is in */
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (el.isConnected) run(); });
    const ro = new ResizeObserver(run); ro.observe(el); observers.push(ro);
  }
  function svgIn(el) {
    el.innerHTML = '';
    return d3.select(el).append('svg').attr('viewBox', [0, 0, el.clientWidth, el.clientHeight]).attr('role', 'img');
  }
  function gridLines(g, scale, a1, a2, b1, b2, vertical, ticks) {
    if (T.grid === 'none') return;
    (ticks || scale.ticks(6)).forEach(t => {
      const p = scale(t);
      g.append('line').attr('class', 'grid' + (T.grid === 'dash' ? ' dash' : ''))
        .attr(vertical ? 'x1' : 'y1', p).attr(vertical ? 'x2' : 'y2', p)
        .attr(vertical ? 'y1' : 'x1', vertical ? b1 : a1).attr(vertical ? 'y2' : 'x2', vertical ? b2 : a2);
    });
  }
  function legend(items) {
    return '<div class="legend">' + items.map(i => '<span><i style="background:' + i[1] + '"></i>' + i[0] + '</span>').join('') + '</div>';
  }
  function compLegend(rows) {
    const hasGk = rows.some(r => r.gg);
    return legend(COMPS.filter(c => c[2] !== 'keeper' || hasGk).map(c => [c[1], T.palette[c[2]]]));
  }
  const jit = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ((h >>> 0) % 1000) / 500 - 1; };
  const grpColor = g => T.cat[GROUPS.indexOf(g) % T.cat.length];

  /* ---------- charts ---------- */
  /* Diverging stacked bars: components above replacement; positives stack right of zero, negatives left. Right = better, best first. */
/* 25_ui_tooltip.js: Components: the tooltip (or bottom sheet on touch) and its contents. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* Details box. showTip(ev, html) follows the mouse; after a touch it opens as a sheet along the bottom of the screen instead. The sheet stays until it is closed:
     the close button, a tap outside, a swipe down or Escape. hideTip() is for the mouse leaving a mark and leaves an open sheet alone; closeTip() always closes. */
  let touchy = false, sheetAt = 0;
  ['pointerover', 'pointerdown'].forEach(n => document.addEventListener(n, ev => { touchy = ev.pointerType !== 'mouse'; }, true));
  const tipVeil = document.createElement('div'); tipVeil.id = 'tipveil'; document.body.appendChild(tipVeil);
  const isSheet = () => tip.classList.contains('sheet');
  function closeTip() { tip.classList.remove('sheet'); tipVeil.classList.remove('on'); tip.style.opacity = 0; }
  /* the tap that opens the sheet also sends a click a moment later, which must not close it */
  tipVeil.addEventListener('click', () => { if (Date.now() - sheetAt > 400) closeTip(); });
  tip.addEventListener('click', ev => { if (ev.target.closest('.tip-x') && Date.now() - sheetAt > 400) closeTip(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && isSheet()) closeTip(); });
  let swipeY = null;
  tip.addEventListener('touchstart', ev => { swipeY = tip.scrollTop <= 0 ? ev.touches[0].clientY : null; }, { passive: true });
  tip.addEventListener('touchmove', ev => { if (isSheet() && swipeY != null && ev.touches[0].clientY - swipeY > 60) closeTip(); }, { passive: true });
  function showTip(ev, html) {
    if (info) info.innerHTML = html;
    if (touchy) {
      if (!isSheet()) sheetAt = Date.now();
      tip.innerHTML = '<div class="tip-h"></div><button type="button" class="tip-x" aria-label="Close">&times;</button>' + html;
      tip.classList.add('sheet'); tipVeil.classList.add('on'); tip.scrollTop = 0; tip.style.left = tip.style.top = ''; tip.style.opacity = 1; return;
    }
    if (isSheet()) closeTip();
    tip.innerHTML = html; tip.style.opacity = 1; moveTip(ev);
  }
  function moveTip(ev) {
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(ev.clientX + 14, innerWidth - w - 8)) + 'px';
    tip.style.top = Math.max(8, Math.min(ev.clientY + 14, innerHeight - h - 8)) + 'px';
  }
  function hideTip() { if (!isSheet()) tip.style.opacity = 0; }

  /* tipLink(text, page, selector): a link inside a tooltip to a page, scrolled to selector there. It works in the touch sheet; a mouse tooltip follows the pointer and cannot be clicked, so there the words name the page instead. */
  const tipLink = (text, page, sel) => '<a class="tp-a" href="#' + page + '" data-to="' + sel + '">' + text + ' &rsaquo;</a><span class="tp-n">See ' + pageName(page) + ' for how it works.</span>';
  const pageName = id => { const p = PAGES.find(q => q[0] === id); return p ? p[1] : id; };
  tip.addEventListener('click', ev => { const a = ev.target.closest('.tp-a'); if (!a) return; ev.preventDefault(); closeTip(); location.hash = a.getAttribute('href').slice(1);
    setTimeout(() => { const e = view.querySelector(a.dataset.to); if (e) e.scrollIntoView({ block: 'start' }); }, 350); });
  /* tipHero(value, tier, aside): the answer of a tooltip, large: the figure and its percentile in one block (tier = { t, p }, see tierValue) with a few words such as the rank. */
  const tipHero = (value, tier, aside) => '<div class="tp-h">' + tierValue(tier, value, aside) + '</div>';
  /* tipBox(o): the contents of a tooltip. o = { title, sub, hero, scale, lead, rows, max, note, table }: name, muted line, tipHero and tipBar html, heading of the rows, rows for tipRow, scale of the bars, small print.
     tipRow(r, max): one line, r = { n: label, v: text shown, d: number drawn as a bar either side of zero (none = no bar), c: bar colour, t: tier text, tot: total line, left: bar starts at the left edge }. */
  const tipRow = (r, max) => '<div class="pf tbr' + (r.tot ? ' tot' : '') + (r.d == null ? ' nob' : '') + '"><span>' + r.n + '</span>' +
    (r.d == null ? '' : '<div class="trk">' + (r.left ? '' : '<u></u>') + '<i style="background:' + (r.c || 'var(--dim)') + ';' + (r.left ? 'left:0;width:' : r.d >= 0 ? 'left:50%;width:' : 'right:50%;width:') + (Math.min(1, Math.abs(r.d) / (r.max || max)) * (r.left ? 100 : 50)) + '%"></i></div>') +
    '<span class="num">' + (r.v == null ? s2(r.d) : r.v) + '</span>' + (r.t != null ? '<em class="tt">' + r.t + '</em>' : '') + '</div>';
  const tipRows = (rows, max) => { const m = max || Math.max(0.01, ...rows.map(r => Math.abs(r.d || 0))); return '<div class="tb">' + rows.map(r => tipRow(r, m)).join('') + '</div>'; };
  /* the same rows as library parts: a .table, each bar the from-the-middle .value-bar in the colour r.c. tipBar(p, t): the long .value-bar at percentile p in tier t's colour. */
  /* tipTag(tier, p): a row's percentile as a tag, for r.tag */
  const tipTag = (t, p) => '<span class="value tag" style="--tier:' + t.bg + ';--tier-ink:' + t.fg + '">' + t.name + ' ' + nthP(p) + '</span>';
  const tipTable = (rows, max) => { const m = max || Math.max(0.01, ...rows.map(r => Math.abs(r.d || 0))), bars = rows.some(r => r.d != null), tags = rows.some(r => r.tag);
    return '<table class="table tipt' + (tags ? ' tags' : '') + '"><tbody>' + rows.map(r => '<tr' + (r.tot ? ' class="tot"' : '') + '><td>' + r.n + '</td>' + (bars ? '<td class="bar">' + (r.d == null ? '' :
      '<span class="value-bar middle' + (r.d < 0 ? ' neg' : '') + '" style="--p:' + (50 + r.d / m * 50) + '%;--tier:' + (r.c || 'var(--dim)') + '"><i></i></span>') + '</td>' : '') + '<td>' + (v => !v || /[a-z]{2}/i.test(v) ? v : numWell(v))(String(r.v == null ? s2(r.d) : r.v)) + '</td>' + (tags ? '<td class="tg">' + (r.tag || '') + '</td>' : '') + '</tr>').join('') + '</tbody></table>'; };
  const tipBar = (p, t) => '<span class="value-bar long thick" style="--p:' + Math.max(2, p).toFixed(1) + '%;--tier:' + t.bg + '"><i></i></span>';
  const tipBox = o => '<div class="tp">' + (o.title ? '<div class="tp-t">' + o.title + '</div>' : '') + (o.sub ? '<div class="tp-s">' + o.sub + '</div>' : '') + (o.hero || '') + (o.scale || '') + (o.lead ? '<div class="tp-l">' + o.lead + '</div>' : '') +
    (o.rows ? (o.table ? tipTable : tipRows)(o.rows, o.max) : '') + (o.note ? '<div class="tn">' + o.note + '</div>' : '') + '</div>';
  /* playerHead(r): the title and muted line every player tooltip starts with. */
  const playerHead = r => ({ title: esc(r.name), sub: esc(r.team) + ' &middot; ' + esc(r.pos) + ' &middot; ' + num(f0(r.min)) + ' min' + (r.low ? ' (low minutes)' : '') });
/* 26_div_bars.js: Grouped horizontal bars with category splits. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function divBars(el, rows, grouped, tf) {
    /* in a snap card that shares a scrolling page (the breakdowns on a phone) a long list makes the card taller, so only the page scrolls; elsewhere the list scrolls inside its card */
    const cd = el.closest('.ovb .cd-snap'), grow = !!cd && getComputedStyle(cd).scrollSnapAlign !== 'none'; if (grow) el.style.height = '';
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    /* narrow: short name labels, percentile as a coloured value, no captions */
    const nw = W < 560 || H < 340, labW = nw ? (tf ? 122 : 128) : Math.max(250, Math.min(300, W * 0.26)), m = nw ? { t: 2, r: 56, b: 22, l: labW + 4 } : { t: tf ? 26 : 8, r: 70, b: 44, l: tf ? labW + 136 : labW };
    const items = [];
    if (grouped) {
      GROUPS.forEach(g => {
        const rs = rows.filter(r => r.grp === g).sort((a, b) => b.gar - a.gar);
        if (rs.length) { items.push({ t: 'head', g, n: rs.length }); rs.forEach(r => items.push({ t: 'row', r })); }
      });
    } else rows.forEach(r => items.push({ t: 'row', r }));
    const n = items.length, step = nw && !tf ? Math.max(17, Math.min(40, (H - m.t - m.b) / n)) : tf ? Math.max(nw ? 38 : 46, Math.min(66, (H - m.t - m.b) / n)) : Math.min(grouped ? 40 : 66, (H - m.t - m.b) / n);
    el.style.overflowY = !grow && m.t + n * step + m.b > H + 1 ? 'auto' : ''; if (grow && m.t + n * step + m.b > H + 1) el.style.height = Math.ceil(m.t + n * step + m.b) + 'px';
    if ((tf || nw) && m.t + n * step + m.b > H + 1) { const nh = m.t + n * step + m.b; svg.attr('viewBox', [0, 0, W, nh]).style('height', nh + 'px'); }
    let lo = 0, hi = 0;
    rows.forEach(r => { let p = 0, q = 0; COMPS.forEach(c => { const v = r[c[0]]; if (v >= 0) p += v; else q += v; }); hi = Math.max(hi, p); lo = Math.min(lo, q); });
    const pad = (hi - lo) * 0.08 || 0.1;
    const x = d3.scaleLinear().domain([lo - pad, hi + pad]).range([m.l, W - m.r]);
    const g = svg.append('g');
    if (tf && !nw) g.append('text').attr('class', 'sub').attr('x', labW + 69).attr('y', 12).attr('text-anchor', 'middle').text('POSITION PERCENTILE');
    gridLines(g, x, 0, 0, m.t, m.t + n * step, true);
    axisX(g, d3.axisBottom(x).ticks(W < 620 ? 3 : 6), m.t + n * step + (nw ? 0 : 4), false);
    if (!nw) g.append('text').attr('class', 'axt').attr('x', W - m.r).attr('y', m.t + n * step + 42).attr('text-anchor', 'end').text('Goals Above Replacement per 90 (right is better)');
    g.append('line').attr('class', 'zero').attr('x1', x(0)).attr('x2', x(0)).attr('y1', m.t).attr('y2', m.t + n * step);
    items.forEach((it, i) => {
      const y = m.t + i * step;
      if (it.t === 'head') {
        g.append('text').attr('class', 'head').attr('x', 0).attr('y', y + step * 0.68).style('font-size', nw ? '11px' : null).text(it.g + (nw ? '' : ' (' + it.n + ')'));
        g.append('line').attr('class', 'headline').attr('x1', m.l - 4).attr('x2', W - m.r).attr('y1', y + step * 0.5).attr('y2', y + step * 0.5);
        return;
      }
      const r = it.r, bh = step * T.barH, by = y + (step - bh) / 2;
      const row = g.append('g').datum(r);
      row.append('rect').attr('x', 0).attr('y', y).attr('width', W).attr('height', step).attr('fill', 'transparent');
      { const lx = tf ? 0 : m.l - 10, an = tf ? 'start' : 'end', two = step >= (nw ? 34 : 28), nm = nw && r.name.length > 16 ? r.name[0] + '. ' + last(r.name) : r.name;
        row.append('text').attr('class', 'lab').attr('x', lx).attr('y', y + step / 2 - (two ? 7 : 0)).attr('dy', '.35em').attr('text-anchor', an).style('font-weight', 700).style('font-size', nw ? (two ? '13px' : '12px') : two ? '15px' : null).text(nm + (r.low ? ' *' : '') + (two || nw ? '' : '  ' + f0(r.min) + ' min'));
        if (two) row.append('text').attr('class', 'sub').attr('x', lx).attr('y', y + step / 2 + 10).attr('dy', '.35em').attr('text-anchor', an).style('font-size', '11.5px').style('font-weight', 700).style('fill', 'var(--mute)').text(nw ? (r.club ? r.pos + ' \u00b7 ' + f0(r.min) + ' min' : r.team) : r.pos + ' \u00b7 ' + r.team + ' \u00b7 ' + f0(r.min) + ' min'); }
      let pos = 0, neg = 0;
      COMPS.forEach(c => {
        const v = r[c[0]]; if (!v) return;
        const a = v >= 0 ? pos : neg + v, b = v >= 0 ? pos + v : neg;
        row.append('rect').attr('class', 'bar').attr('x', x(a)).attr('y', by).attr('width', Math.max(0, x(b) - x(a))).attr('height', bh).attr('rx', 0).attr('fill', T.palette[c[2]]);
        if (v >= 0) pos += v; else neg += v;
      });
      if (nw) { const t = r.pct == null ? null : qTier(r.pct), bh2 = Math.min(22, step - 3); row.append('rect').attr('x', W - 52).attr('y', y + (step - bh2) / 2).attr('width', 52).attr('height', bh2).attr('fill', t ? t.bg : 'none');
        row.append('text').attr('class', 'cellv').attr('x', W - 7).attr('y', y + step / 2).attr('dy', '.35em').attr('text-anchor', 'end').attr('fill', t ? t.fg : 'var(--ink)').style('font-size', '12px').text(s2(r.gar)); }
      else row.append('text').attr('class', 'val').attr('x', x(Math.max(pos, 0)) + 8).attr('y', y + step / 2).attr('dy', '.35em').text(s2(r.gar));
      if (tf && !nw && r.pct != null) { const t = qTier(r.pct), cx = labW + 4, lbl = nthP(r.pct) + ' in ' + r.grp;
        row.append('rect').attr('x', cx).attr('y', y + step / 2 - 10).attr('width', 130).attr('height', 20).attr('fill', t.bg);
        row.append('text').attr('class', 'cellv').attr('x', cx + 65).attr('y', y + step / 2).attr('dy', '.35em').attr('text-anchor', 'middle').attr('fill', t.fg).style('font-size', '11.5px').text(lbl); }
      const bars = nw ? row : row.selectAll('.bar'); (tf ? bars.on('mousemove', ev => showTip(ev, tf(r))).on('mouseleave', hideTip) : bars.on('mousemove', ev => showTip(ev, rowHtml(r))).on('mouseleave', hideTip));
    });
    svg.attr('aria-label', 'Goals Above Replacement per 90 by player, split by component');
  }

  /* Percentile grid for club players. Colour: quality ramp, high percentile = good end. Totals and minutes carry no good/bad meaning, so no fill. */
  /* PERCENTILE RAMP (percentile tiers; build_tier_colours.py, set M2). The top seven tiers are the in-game attribute colours; four new bottom tiers
     (Lacking, Weak, Failing, Critical) run Material blue-greys, then Red 900 and Red A700, clear of Elite gold. Five percentile points per attribute value:
     a percentile at or above `floor` takes the tier. */
/* 27_ui_table.js: Components: the phone table. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* phoneTable(host, o): a sortable table for upright phones: names on the left, a few equal columns on the right, heading always in view while the list scrolls inside its card.
     o = { rows, name(r) => [text, small text], cols: [[key, heading, cell(r) => td html, value(r)]...], st: { key, dir }, group(r) => heading or null (rows stay together under it), color(group), mine(r), empty }.
     Tapping a heading sorts by it, tapping again turns the order round. Returns the rows as shown; each tr carries data-i, its place in them. */
  function phoneTable(host, o) {
    const st = o.st, val = st.key === 'name' ? r => o.name(r)[0] : (o.cols.find(c => c[0] === st.key) || o.cols[0])[3];
    const cmp = (a, b) => { const x = val(a), y = val(b); if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.dir; };
    const gi = r => o.group ? o.order.indexOf(o.group(r)) : 0, rs = o.rows.slice().sort((a, b) => gi(a) - gi(b) || cmp(a, b));
    const th = (k, t, c) => '<th data-k="' + k + '" class="' + (c || '') + (k === st.key ? ' on' : '') + '">' + t + (k === st.key ? (st.dir < 0 ? ' \u25BC' : ' \u25B2') : '') + '</th>'; let prev = null;
    host.innerHTML = '<table class="sq sq2 tg tgn numt pht"><thead><tr>' + th('name', o.head || 'Player', 'l') + o.cols.map(c => th(c[0], c[1])).join('') + '</tr></thead><tbody>' + rs.map((r, i) => { const n = o.name(r), g = o.group ? o.group(r) : null, h = o.group && g !== prev; prev = g;
      return (h ? '<tr class="ghead"><td colspan="' + (o.cols.length + 1) + '" style="--gc:' + o.color(g) + '"><b>' + esc(g) + '</b><span>' + rs.filter(q => o.group(q) === g).length + '</span></td></tr>' : '') +
        '<tr data-i="' + i + '"' + (o.mine && o.mine(r) ? ' class="mine"' : '') + '><td class="l"><b>' + n[0] + '</b>' + (n[1] ? '<small>' + n[1] + '</small>' : '') + '</td>' + o.cols.map(c => c[2](r)).join('') + '</tr>'; }).join('') +
      (rs.length ? '' : '<tr><td colspan="' + (o.cols.length + 1) + '" class="pht0">' + (o.empty || 'Nothing matches.') + '</td></tr>') + '</tbody></table>';
    evenCols(host.firstElementChild, [Math.round(host.clientWidth * (o.lead || 0.36))], o.cols.map(() => false), 30);
    host.querySelectorAll('th[data-k]').forEach(e => e.addEventListener('click', () => { const k = e.dataset.k; if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = k === 'name' ? 1 : -1; } o.redraw(); }));
    return rs;
  }
  /* numTd(html): a plain number cell for it. */
  const numTd = h => '<td class="sqn nr">' + (h == null ? '&ndash;' : h) + '</td>';
/* 30_quality_tiers.js: Percentile ramp, club tiers on a bell curve, tier text and curve. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const QUALITY = [
    { floor: 95, name: 'Elite',       bg: 'rgb(255,193,7)',    fg: 'rgb(17,21,26)' },
    { floor: 85, name: 'Outstanding', bg: 'rgb(104,40,194)',   fg: 'rgb(250,252,255)' },
    { floor: 75, name: 'Very Good',   bg: 'rgb(27,94,32)',     fg: 'rgb(250,252,255)' },
    { floor: 65, name: 'Good',        bg: 'rgb(56,142,60)',    fg: 'rgb(250,252,255)' },
    { floor: 55, name: 'Average',     bg: 'rgb(129,199,132)',  fg: 'rgb(17,21,26)' },
    { floor: 45, name: 'Competent',   bg: 'rgb(245,247,250)',  fg: 'rgb(17,21,26)' },
    { floor: 35, name: 'Reasonable',  bg: 'rgb(190,195,203)',  fg: 'rgb(17,21,26)' },
    { floor: 25, name: 'Lacking',     bg: 'rgb(144,164,174)',  fg: 'rgb(17,21,26)' },
    { floor: 15, name: 'Weak',        bg: 'rgb(84,110,122)',   fg: 'rgb(250,252,255)' },
    { floor: 5,  name: 'Failing',     bg: 'rgb(183,28,28)',    fg: 'rgb(250,252,255)' },
    { floor: -1, name: 'Critical',    bg: 'rgb(213,0,0)',      fg: 'rgb(250,252,255)' }
  ];
  const qTier = p => { const q = Math.max(0, Math.min(100, p)); return QUALITY.find(t => q >= t.floor); };
  /* Team percentile proxy. With only a handful of clubs a rank percentile takes a handful of values and ignores distance, so the clubs are
     placed on a fitted bell curve instead: robust centre and spread (median and MAD), and a Student-t curve with n-1 degrees of freedom and the
     prediction scale s*sqrt(1+1/n), which keeps the tails honest for a small n. The proxy percentile is the curve's CDF at the club's value. */
  function lgam(z) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = z, t = z + 5.5; t -= (z + 0.5) * Math.log(t); let s_ = 1.000000000190015; for (let j = 0; j < 6; j++) s_ += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s_ / z); }
  function betacf(a, b, x) { const qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-300) d = 1e-300; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < 1e-300) d = 1e-300; c = 1 + aa / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function betai(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  const tCdf = (t, v) => { const p = 0.5 * betai(v / 2, 0.5, v / (v + t * t)); return t > 0 ? 1 - p : p; };
  function teamZ(x, vals) { const n = vals.length, med = d3.median(vals), mad = d3.median(vals.map(v => Math.abs(v - med))) * 1.4826, sd = mad > 1e-9 ? mad : (d3.deviation(vals) || 1); return (x - med) / (sd * Math.sqrt(1 + 1 / n)); }
  const teamPct = (x, vals) => vals.length < 3 ? 50 : 100 * tCdf(teamZ(x, vals), vals.length - 1);
  /* five club tiers cut from the same ramp: roughly z of 1.5, 0.5, -0.5 and -1.5 on the fitted curve */
  const TQ = n => QUALITY.find(t => t.name === n);
  const teamTier = p => p >= 93 ? TQ('Elite') : p >= 69 ? TQ('Good') : p >= 31 ? TQ('Average') : p >= 7 ? TQ('Weak') : TQ('Critical');
  const TIERCUT = [['Elite', 93], ['Good', 69], ['Average', 31], ['Weak', 7], ['Critical', 0]];
  const tInv = (p, v) => { let lo = -60, hi = 60; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (tCdf(m, v) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
  /* Hover text for any club tier colour: this club's numbers on the fitted curve and a short version of the method. */
  function tierTip(x, vals, rank, unit, who, what) {
    const n = vals.length, med = d3.median(vals), z = teamZ(x, vals), p = teamPct(x, vals), t = teamTier(p);
    return tipBox({ title: esc(who || META.club), sub: [what, unit].filter(Boolean).join(', '), hero: tipHero(s2(x), { t, p }, nthP(rank) + ' of ' + n + ' clubs'),
      scale: tipBar(p, t), table: true, rows: [{ n: 'Middle club', v: s2(med) }, { n: 'Difference', v: s2(+x.toFixed(2) - +med.toFixed(2)) }, { n: 'Difference in spreads (z)', v: s2(z) }],
      note: 'The tier comes from a bell curve fitted to the ' + n + ' clubs, so gaps count and not just rank. ' + tipLink('How club tiers work', 'teams', '.tiers') });
  }
  const tierChip = n => { const t = TQ(n); return '<span class="value tag" style="--tier:' + t.bg + ';--tier-ink:' + t.fg + '">' + n + '</span>'; };
  function tierText(vals, label) {
    const n = vals.length, med = d3.median(vals), mad = d3.median(vals.map(q => Math.abs(q - med))) * 1.4826, df = n - 1, zc = TIERCUT.slice(0, 4).map(c => tInv(c[1] / 100, df) * mad * Math.sqrt(1 + 1 / n) + med);
    return '<p><b>The problem.</b> A rank ignores the gaps: 1st to 2nd counts the same whether they are level or far apart.</p>' +
      '<p><b>The fix.</b> A bell curve is fitted to the ' + n + ' clubs on the chosen sort (' + label + '). Its centre is the middle club, <b>' + s2(med) + '</b>, and its spread is <b>' + f2(mad) + '</b>, measured so one extreme club cannot stretch it.</p>' +
      '<p><b>z</b> is how far a club sits from the centre: (value &minus; centre) &divide; (spread &times; &radic;(1 + 1/' + n + ')). With so few clubs the curve has wide tails (Student-t), so outliers are not overstated.</p>' +
      '<p><b>Tiers.</b> ' + ['Elite', 'Good', 'Average', 'Weak'].map((n, i) => tierChip(n) + ' above ' + s2(zc[i]) + ' (' + TIERCUT[i][1] + (TIERCUT[i][1] % 10 === 3 ? 'rd' : TIERCUT[i][1] % 10 === 1 ? 'st' : 'th') + (i ? '' : ' percentile') + '), ').join('') + tierChip('Critical') + ' below that.</p>';
  }
  function tierCurve(el, vals, rows) {
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, n = vals.length, df = n - 1, m = { t: 8, r: 16, b: 34, l: 16 };
    const x = d3.scaleLinear().domain([-3.6, 3.6]).range([m.l, W - m.r]), pdf = z => Math.exp(lgam((df + 1) / 2) - lgam(df / 2)) / Math.sqrt(df * Math.PI) * Math.pow(1 + z * z / df, -(df + 1) / 2), ymax = pdf(0) * 1.4;
    const y = d3.scaleLinear().domain([0, ymax]).range([H - m.b, m.t]), g = svg.append('g');
    const cuts = TIERCUT.slice(0, 4).map(c => tInv(c[1] / 100, df)), edges = [-3.6].concat(cuts.slice().reverse(), [3.6]), names = ['Critical', 'Weak', 'Average', 'Good', 'Elite'];
    names.forEach((nm, i) => { const t = TQ(nm), a = Math.max(-3.6, edges[i]), b = Math.min(3.6, edges[i + 1]);
      g.append('rect').attr('x', x(a)).attr('y', m.t).attr('width', Math.max(0, x(b) - x(a))).attr('height', H - m.b - m.t).attr('fill', t.bg).attr('opacity', 0.22);
      g.append('text').attr('class', 'sub').attr('x', (x(a) + x(b)) / 2).attr('y', m.t + 12).attr('text-anchor', 'middle').style('font-size', '11px').text(nm); });
    g.append('path').attr('d', d3.line().x(z => x(z)).y(z => y(pdf(z)))(d3.range(-3.6, 3.61, 0.05))).attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 1.6).style('pointer-events', 'none');
    g.append('line').attr('class', 'zero').attr('x1', x(0)).attr('x2', x(0)).attr('y1', m.t).attr('y2', H - m.b);
    axisX(g, d3.axisBottom(x).tickValues([-3, -2, -1, 0, 1, 2, 3]).tickFormat(d => d3.format('+d')(d).replace('+0', '0').replace('-', '\u2212')), H - m.b, true, 6);
    g.append('text').attr('class', 'axt').attr('x', (m.l + W - m.r) / 2).attr('y', H - 4).attr('text-anchor', 'middle').text('z: distance from the middle club (right is better)');
    const pts = rows.map(r => ({ r, z: Math.max(-3.5, Math.min(3.5, teamZ(r.v, vals))) })), by = H - m.b - 5;
    g.append('g').selectAll(null).data(pts).join('circle').attr('cx', d => x(d.z)).attr('cy', d => y(pdf(d.z))).attr('r', d => d.r.club ? 7 : 4.6).attr('fill', d => d.r.club ? 'var(--ink)' : teamTier(teamPct(d.r.v, vals)).bg || 'var(--dim)')
      .attr('stroke', 'var(--ink)').attr('stroke-width', d => d.r.club ? 2 : 1).style('pointer-events', 'none');
    const ex = [pts.reduce((a, b) => b.z > a.z ? b : a), pts.reduce((a, b) => b.z < a.z ? b : a), pts.find(d => d.r.club)].filter(Boolean);
    [...new Set(ex)].forEach(d => g.append('text').attr('class', 'sub').attr('x', x(d.z) + (x(d.z) > W - 90 ? 8 : x(d.z) < 90 ? -8 : 0)).attr('y', y(pdf(d.z)) - 11).attr('text-anchor', x(d.z) > W - 90 ? 'end' : x(d.z) < 90 ? 'start' : 'middle').style('font-size', '11px').style('font-weight', d.r.club ? 700 : 400).attr('fill', 'var(--ink)').text(d.r.team));
    svg.style('cursor', 'default').on('mousemove', ev => { const [mx, my] = d3.pointer(ev, svg.node()); let hit = null, hd = 1e9; pts.forEach(d => { const dist = Math.hypot(mx - x(d.z), my - y(pdf(d.z))); if (dist < 12 && dist < hd) { hit = d; hd = dist; } });
      if (hit) showTip(ev, tierTip(hit.r.v, vals, 1 + vals.filter(q => q > hit.r.v).length, 'per 990 minutes', hit.r.team)); else hideTip(); }).on('mouseleave', hideTip);
    svg.attr('aria-label', 'Bell curve fitted to the clubs, with tier bands and each club marked');
  }
  /* any element with data-ctip shows its text as a tooltip (used by the club tier chips). data-htip is the same for a mouse only: a heading that sorts must not open a sheet when tapped */
  let ctipOn = false;
  document.addEventListener('mousemove', ev => { const c = ev.target.closest && ev.target.closest(touchy ? '[data-ctip]' : '[data-ctip],[data-htip]'); if (c && !c.closest('.spdragging')) { showTip(ev, c.dataset.ctip || c.dataset.htip); ctipOn = true; } else if (ctipOn) { hideTip(); ctipOn = false; } });
  const qBand = i => { const t = QUALITY[i]; return i === 0 ? 'p95+' : i === QUALITY.length - 1 ? 'under p5' : 'p' + t.floor + '-' + (QUALITY[i - 1].floor - 1); };


  /* Percentile grid for club players. Colour: quality ramp, high percentile = good end. Totals and minutes carry no good/bad meaning, so no fill. */

  /* Scatter: creating (x) against scoring (y), both above replacement per 90; top right is best. */
  /* Creating against scoring (both above replacement, per 90). Top right is good, bottom left is bad. st = { grp: 'All' | group, col: 'pct' | 'grp' }. */
  /* Name placement shared by the dot charts. pts: [{cx, cy, rr, text, w}] (w = priority, biggest first). o: { bounds: {x0,x1,y0,y1}, fixed: boxes to avoid, league: boxes of small dots to avoid lightly }.
     Every spot on three rings around the dot is scored (overlaps, out of bounds, distance); the cheapest wins, with a leader line when it is not touching the dot. */
/* 32_labels_controls.js: Label placement, ramp strip, scales and ticks. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function placeNames(g, pts, o) {
    const b = o.bounds, h = 14, bx = d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr });
    const ovl = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
    const order = pts.slice().sort((p, q) => q.w - p.w), obs = order.map(d => ({ d, b: bx(d) })), placed = (o.fixed || []).slice(), lg = o.league || [];
    const DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 1], [-1, -1], [-1, 1]], clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    order.forEach(d => {
      const w = d.text.length * 7 + 8; let best = null;
      [4, 22, 42].forEach((gap, ri) => DIRS.forEach((dv, di) => {
        const ln = Math.hypot(dv[0], dv[1]), nx = dv[0] / ln, ny = dv[1] / ln, px = d.cx + nx * (d.rr + gap), py = d.cy + ny * (d.rr + gap);
        const bb = { x: dv[0] > 0 ? px : dv[0] < 0 ? px - w : px - w / 2, y: dv[1] > 0 ? py : dv[1] < 0 ? py - h : py - h / 2, w, h };
        let c = ri * 15 + di * 1.5;
        if (bb.x < b.x0 || bb.x + bb.w > b.x1 || bb.y < b.y0 || bb.y + bb.h > b.y1) c += 1000;
        c += 300 * placed.filter(q => ovl(q, bb)).length + 200 * obs.filter(q => q.d !== d && ovl(q.b, bb)).length + 6 * lg.filter(q => ovl(q, bb)).length;
        if (!best || c < best.c) best = { c, bb, ri, nx, ny };
      }));
      placed.push(best.bb);
      if (best.ri > 0) g.append('line').attr('x1', d.cx + best.nx * d.rr).attr('y1', d.cy + best.ny * d.rr).attr('x2', clamp(d.cx, best.bb.x, best.bb.x + best.bb.w)).attr('y2', clamp(d.cy, best.bb.y, best.bb.y + best.bb.h)).attr('stroke', 'var(--mute)').attr('stroke-width', 0.8).attr('opacity', 0.8).style('pointer-events', 'none');
      g.append('text').attr('class', 'ptl').attr('x', best.bb.x + 3).attr('y', best.bb.y + h / 2).attr('dy', '.35em').attr('paint-order', 'stroke').attr('stroke', 'var(--panel)').attr('stroke-width', 3).attr('stroke-linejoin', 'round').style('pointer-events', 'none').text(d.text);
    });
  }
  const rampStrip = () => '<div class="rampk"><span class="rl">Critical</span><div class="rb">' + QUALITY.slice().reverse().map((t, k) => '<i style="background:' + (t.bg || 'var(--dim)') + '" title="' + t.name + ' (' + qBand(QUALITY.length - 1 - k) + ' percentile)"></i>').join('') + '</div><span class="rl">Elite</span></div>';
  const AXN = { gs: 'Scoring', gc: 'Creating', gp: 'Preventing' }, AXV = { gs: 'scores', gc: 'creates', gp: 'prevents' };
  /* Linear or symmetric-log scale (linear near zero, compressed further out) with nice ends, and ticks that suit the symmetric one. */
  const mkScale = (lo, hi, sym, range, c) => (sym ? d3.scaleSymlog().constant(c || 0.1) : d3.scaleLinear()).domain([lo, hi]).nice().range(range);
  const symFmt = t => d3.format('~g')(t).replace('-', '\u2212');
  const symTicks = (sc, minAbs) => { const d = sc.domain(), a = Math.min(...d), b = Math.max(...d); return [-100, -50, -20, -10, -5, -2, -1, -0.5, -0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].filter(t => t >= a - 1e-9 && t <= b + 1e-9 && (!minAbs || t === 0 || Math.abs(t) >= minAbs)); };
/* 34_scatter.js: Creating vs Scoring style scatter. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function scatter(el, st) {
    const XK = st.x, YK = st.y;
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    const nw = W < 560 || H < 340, m = nw ? { t: 8, r: 10, b: 42, l: 44 } : { t: 18, r: 30, b: 50, l: 62 };
    const keep = r => st.low !== 'hide' || !r.low, sym = st.axis === 'sym';
    const pool = LEAGUE.concat(CLUB).filter(keep), ex = d3.extent(pool, r => r[XK]), ey = d3.extent(pool, r => r[YK]);
    const x = mkScale(Math.min(ex[0], -0.05), Math.max(ex[1], 0.05), sym, [m.l, W - m.r]);
    const y = mkScale(Math.min(ey[0], -0.05), Math.max(ey[1], 0.05), sym, [H - m.b, m.t]);
    const xt = sym ? symTicks(x).filter(t => !nw || t === 0 || Math.abs(t) >= 0.1) : null, yt = sym ? symTicks(y) : null;
    const rad = st.size === 'fix' ? () => 9 : d3.scaleSqrt().domain([0, d3.max(D, r => r.min)]).range([5, Math.min(22, W / 40, H / 24)]);
    const inG = r => grpHas(st, r.grp);
    const fillOf = r => st.col === 'grp' ? grpColor(r.grp) : qTier(r.pct == null ? 50 : r.pct).bg;
    const g = svg.append('g');
    /* quadrants: good corner tinted with the ramp's good end, bad corner with its bad end */
    g.append('rect').attr('x', x(0)).attr('y', m.t).attr('width', Math.max(0, W - m.r - x(0))).attr('height', Math.max(0, y(0) - m.t)).attr('fill', qTier(70).bg).attr('opacity', 0.10);
    g.append('rect').attr('x', m.l).attr('y', y(0)).attr('width', Math.max(0, x(0) - m.l)).attr('height', Math.max(0, H - m.b - y(0))).attr('fill', qTier(10).bg).attr('opacity', 0.10);
    gridLines(g, x, 0, 0, m.t, H - m.b, true, xt);
    gridLines(g, y, m.l, W - m.r, 0, 0, false, yt);
    axisX(g, (sym ? d3.axisBottom(x).tickValues(xt).tickFormat(symFmt) : d3.axisBottom(x).ticks(nw ? 4 : 7)), H - m.b, true);
    axisY(g, (sym ? d3.axisLeft(y).tickValues(yt).tickFormat(symFmt) : d3.axisLeft(y).ticks(7)), m.l);
    g.append('text').attr('class', 'axt').attr('x', (m.l + W - m.r) / 2).attr('y', H - 10).attr('text-anchor', 'middle').text(AXN[XK] + ' above replacement per 90 (right is better' + (sym && !nw ? ', compressed scale' : '') + ')');
    g.append('text').attr('class', 'axt').attr('transform', 'rotate(-90)').attr('x', -(m.t + H - m.b) / 2).attr('y', nw ? 10 : 16).attr('text-anchor', 'middle').text(AXN[YK] + ' above replacement per 90 (up is better' + (sym && !nw ? ', compressed scale' : '') + ')');
    g.append('line').attr('class', 'zero').attr('x1', x(0)).attr('x2', x(0)).attr('y1', m.t).attr('y2', H - m.b);
    g.append('line').attr('class', 'zero').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0));
    g.append('text').attr('class', 'sub').attr('x', x(0) + 5).attr('y', H - m.b - 6).text(nw ? '' : 'replacement level');
    const club = CLUB.filter(inG).filter(keep), cnt = f => club.filter(f).length;
    const corner = (t, n, ax, ay, anchor) => g.append('text').attr('class', 'sub').attr('x', ax).attr('y', ay).attr('text-anchor', anchor).style('opacity', 0.9).style('font-size', '12px').text(t + ' \u00B7 ' + n + (nw ? '' : n === 1 ? ' club player' : ' club players'));
    const xv = AXV[XK], yv = AXV[YK], cap = t => t[0].toUpperCase() + t.slice(1);
    corner(nw ? 'Both' : cap(yv) + ' and ' + xv, cnt(r => r[XK] >= 0 && r[YK] >= 0), W - m.r - 6, m.t + 14, 'end');
    corner(nw ? cap(yv) + ' only' : cap(yv) + ', ' + xv + ' little', cnt(r => r[XK] < 0 && r[YK] >= 0), m.l + 6, m.t + 14, 'start');
    corner(nw ? cap(xv) + ' only' : cap(xv) + ', ' + yv + ' little', cnt(r => r[XK] >= 0 && r[YK] < 0), W - m.r - 6, H - m.b - 8, 'end');
    corner('Neither', cnt(r => r[XK] < 0 && r[YK] < 0), m.l + 6, H - m.b - 8, 'start');
    /* every point in one list, biggest first, so the smallest are drawn last (on top) and stay reachable */
    const all = LEAGUE.filter(r => !r.club).map(r => ({ r, club: false, rr: 3.6, cx: x(r[XK]), cy: y(r[YK]), on: inG(r) }))
      .concat(club.map(r => ({ r, club: true, rr: rad(r.min), cx: x(r[XK]), cy: y(r[YK]), on: true })));
    all.sort((p, q) => q.rr - p.rr || (p.club ? -1 : 1));
    g.append('g').selectAll(null).data(all).join('circle').attr('class', d => d.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => d.club ? fillOf(d.r) : null).attr('stroke', d => d.club ? 'var(--ink)' : null).attr('stroke-width', d => d.club ? 1.4 : null)
      .attr('fill-opacity', d => d.club && d.r.low ? 0.75 : null).style('opacity', d => d.club ? null : (d.on ? 1 : 0.12)).style('pointer-events', 'none');
    placeNames(g, all.filter(d => d.club && !(nw && d.r.low)).map(d => ({ cx: d.cx, cy: d.cy, rr: d.rr, text: last(d.r.name) + (d.r.low ? ' *' : ''), w: d.r.min })), {
      bounds: { x0: m.l + 2, x1: W - 4, y0: 2, y1: H - m.b + 16 }, league: all.filter(d => !d.club && d.on).map(d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr })),
      fixed: [{ x: m.l + 6, y: m.t + 2, w: nw ? 96 : 230, h: 16 }, { x: W - m.r - (nw ? 102 : 236), y: m.t + 2, w: nw ? 96 : 230, h: 16 }, { x: m.l + 6, y: H - m.b - 20, w: nw ? 96 : 230, h: 16 }, { x: W - m.r - (nw ? 102 : 236), y: H - m.b - 20, w: nw ? 96 : 230, h: 16 }, { x: x(0) + 5, y: H - m.b - 18, w: 110, h: 14 }] });
    /* hover: one handler on the whole chart. A dot is hit within 4px of its edge; where several overlap, the smallest wins, so small dots inside big bubbles can be reached */
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [mx, my] = d3.pointer(ev, svg.node());
      let hit = null, hd = 0;
      all.forEach(d => { if (!d.on) return; const dist = Math.hypot(mx - d.cx, my - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      if (hit) { ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer'); showTip(ev, playerBars(hit.r, null)); }
      else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); hideTip(); });
    svg.attr('aria-label', 'Scatter of ' + AXN[XK] + ' against ' + AXN[YK] + ' above replacement; club players coloured by ' + (st.col === 'grp' ? 'position group' : 'position percentile') + ', size is minutes');
  }

  /* Replacement level: every eligible league player's contribution per 90 by position group, the replacement line for that group, club players marked. */
/* 35_replacement.js: Replacement strips. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function replacement(el, st) {
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    const nw = W < 560, sh = !nw && H < 330, m = sh ? { t: 0, r: 10, b: 24, l: 78 } : nw ? { t: 0, r: 6, b: 24, l: 4 } : { t: 24, r: 30, b: 46, l: 232 };
    const gsel = GROUPS.filter(q => grpHas(st, q)).reverse(), gar = st.view === 'gar';
    const val = r => gar ? r.gar : r.total, repv = gn => gar ? 0 : META.repl[gn].total;
    const pools = gsel.map(gn => D.filter(r => r.grp === gn && (r.eligible || r.club || r.rp)));
    const vs = pools.flat().map(val).concat(gsel.map(repv)), ext = d3.extent(vs), pad = (ext[1] - ext[0]) * 0.04;
    const x = d3.scaleLinear().domain([ext[0] - pad, ext[1] + pad]).nice().range([m.l, W - m.r]), per = st.axis === 'per';
    const xs = {}; gsel.forEach((gn, gi) => { if (!per) { xs[gn] = x; return; } const e = d3.extent(pools[gi].map(val).concat([repv(gn)])), pd = (e[1] - e[0]) * 0.04 || 0.05; xs[gn] = d3.scaleLinear().domain([e[0] - pd, e[1] + pd]).nice().range([m.l, W - m.r]); });
    const bh = (H - m.t - m.b) / gsel.length, g = svg.append('g');
    if (!per) { gridLines(g, x, 0, 0, m.t, H - m.b, true);
      axisX(g, d3.axisBottom(x).ticks(nw ? 5 : 8), H - m.b + (nw || sh ? 0 : 4), false); }
    if (!nw && !sh) g.append('text').attr('class', 'axt').attr('x', W - m.r).attr('y', H - 8).attr('text-anchor', 'end').text((gar ? 'Goals Above Replacement per 90' : 'Contribution per 90') + ' (right is better' + (per ? '; each group has its own scale' : '') + ')');
    const all = [], nameLayers = [];
    gsel.forEach((gn, gi) => {
      const top = m.t + gi * bh, lab = nw ? 20 : 0, cy = top + lab + (bh - lab) / 2, rp = META.repl[gn], x = xs[gn], rx = x(repv(gn)), pool = pools[gi], maxOff = Math.max(4, (bh - lab) / 2 - (nw || sh ? 5 : 9));
      g.append('rect').attr('x', m.l).attr('y', top + 1).attr('width', Math.max(0, rx - m.l)).attr('height', bh - 2).attr('fill', qTier(10).bg).attr('opacity', 0.10);
      g.append('rect').attr('x', rx).attr('y', top + 1).attr('width', Math.max(0, W - m.r - rx)).attr('height', bh - 2).attr('fill', qTier(70).bg).attr('opacity', 0.10);
      if (per) { gridLines(g, x, 0, 0, top, top + bh, true); const tf = x.tickFormat(8); x.ticks(nw ? 4 : 8).forEach(t => g.append('text').attr('class', 'sub').attr('x', x(t)).attr('y', top + bh - 4).attr('text-anchor', 'middle').style('font-size', '10px').style('opacity', 0.85).text(tf(t).replace('-', '\u2212'))); }
      g.append('line').attr('class', 'headline').attr('x1', 0).attr('x2', W - m.r).attr('y1', top + bh).attr('y2', top + bh);
      const nl = pool.filter(r => !r.club).length, nc = pool.filter(r => r.club).length, below = pool.filter(r => r.club && r.gar < 0).length;
      if (nw) { g.append('text').attr('class', 'head').attr('x', 4).attr('y', top + 15).text(gn); g.append('text').attr('class', 'sub').attr('x', W - 6).attr('y', top + 15).attr('text-anchor', 'end').text(below + ' of our ' + nc + ' below \u00B7 line ' + f2(gar ? 0 : rp.total)); }
      else if (sh) g.append('text').attr('class', 'head').attr('x', 0).attr('y', cy + 5).text(gn);
      else { g.append('text').attr('class', 'head').attr('x', 0).attr('y', cy - 17).text(gn);
      g.append('text').attr('class', 'sub').attr('x', 0).attr('y', cy - 2).text(nl + ' league \u00B7 ' + nc + ' club \u00B7 ' + below + ' club below');
      g.append('text').attr('class', 'sub').attr('x', 0).attr('y', cy + 13).text('replacement ' + f2(rp.total) + (rp.n ? ' (' + rp.n + ' players' + (rp.window ? ', ' + rp.window.replace(' minutes', ' min') : '') + ')' : '')); }
      g.append('line').attr('class', 'zero').attr('x1', rx).attr('x2', rx).attr('y1', top + lab + 3).attr('y2', top + bh - 3);
      if (!nw && !sh) g.append('text').attr('class', 'sub').attr('x', rx + 4).attr('y', top + 13).text('replacement level');
      /* swarm: club dots first on the centre line, league dots dodge around them */
      const pts = pool.map(r => ({ r, club: !!r.club, rr: r.club ? (nw || sh ? 6 : 7) : nw || sh ? 3 : 3.6, cx: x(val(r)), cy })).sort((p, q) => (q.club - p.club) || p.cx - q.cx), done = [];
      pts.forEach(d => {
        const free = yy => !done.some(q => Math.hypot(q.cx - d.cx, q.cy - yy) < q.rr + d.rr + 0.6);
        let placedOk = false;
        for (let k = 0; k < 600; k++) { const off = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.6; if (Math.abs(off) > maxOff) break; if (free(cy + off)) { d.cy = cy + off; placedOk = true; break; } }
        if (!placedOk) d.cy = cy + jit(d.r.name) * maxOff;
        done.push(d);
      });
      all.push(...pts);
      nameLayers.push([pts, top, rx]);
    });
    /* biggest first so the smallest end up on top */
    all.sort((p, q) => q.rr - p.rr || (p.club ? -1 : 1));
    g.append('g').selectAll(null).data(all).join('circle').attr('class', d => d.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => d.club ? qTier(d.r.pct == null ? 50 : d.r.pct).bg : null).attr('stroke', d => d.club || d.r.rp ? 'var(--ink)' : null).attr('stroke-width', d => d.club ? 1.4 : d.r.rp ? 1.2 : null)
      .attr('fill-opacity', d => d.club && d.r.low ? 0.75 : null).style('opacity', d => d.club ? null : 1).style('pointer-events', 'none');
    nameLayers.forEach(([pts, top, rx]) => placeNames(g, pts.filter(d => d.club && !((nw || sh) && d.r.low)).map(d => ({ cx: d.cx, cy: d.cy, rr: d.rr, text: last(d.r.name) + (d.r.low ? ' *' : ''), w: d.r.min })), {
      bounds: { x0: m.l + 2, x1: W - 4, y0: top + (nw ? 20 : 2), y1: top + bh - 2 }, league: pts.filter(d => !d.club).map(d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr })),
      fixed: nw || sh ? [] : [{ x: rx + 4, y: top + 2, w: 112, h: 14 }] }));
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [mx, my] = d3.pointer(ev, svg.node()); let hit = null, hd = 0;
      all.forEach(d => { const dist = Math.hypot(mx - d.cx, my - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      if (hit) { ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer'); showTip(ev, playerBars(hit.r, null)); }
      else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); hideTip(); });
    svg.attr('aria-label', 'Contribution per 90 by position group with the replacement level of each group');
  }

  /* Player profiles: percentile on each input of the formula for each club player, bars coloured with the percentile ramp. */
  const INPUTS = [['score', 'Goals'], ['xa', 'Expected assists'], ['pr', 'Progressive passes'], ['drb', 'Dribbles'], ['pl', 'Possession lost'], ['pw', 'Possessions won'],
/* 36_inputs_profile.js: Input lists and the player profile card. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
                  ['tck', 'Tackles'], ['hw', 'Headers won'], ['clr', 'Clearances'], ['blk', 'Shots blocked'], ['hl', 'Headers lost']];
  const GK_INPUTS = [['xgp', 'Expected goals prevented']];
  /* One input of the formula for one player: the value per 90, the league median and best for the position group, and the tier. */
  const INLAB = {}; INPUTS.concat(GK_INPUTS).forEach(q => { INLAB[q[0]] = q[1]; });
  function inputTip(r, k) {
    const pool = LEAGUE.filter(q => q.grp === r.grp && q.inp && q.inp[k] != null).map(q => q.inp[k]).sort((a, b) => a - b), pc = r.ip[k], t = qTier(pc);
    const md = pool.length ? (pool.length % 2 ? pool[(pool.length - 1) / 2] : (pool[pool.length / 2 - 1] + pool[pool.length / 2]) / 2) : null;
    return tipBox(Object.assign(playerHead(r), { lead: INLAB[k] + ' per 90 minutes', rows: [{ n: 'This player', v: f2(r.inp[k]) }, { n: 'League ' + esc(r.grp) + ' median', v: md == null ? '&ndash;' : f2(md) },
      { n: 'League ' + esc(r.grp) + ' best', v: pool.length ? f2(pool[pool.length - 1]) : '&ndash;' }],
      note: '<b>' + t.name + '</b>, ' + nthP(pc) + ' percentile among ' + pool.length + ' league ' + esc(r.grp) + ' players with ' + f0(META.min_minutes) + '+ minutes.' }));
  }
  /* Player profile card: title card with the overall percentile chip, then each category's inputs as percentile bars (tick = 50th), the per 90 value in grey. */
  function profileCard(r, mode) {
    const all = mode === 'all';
    const BL = all ? arSets(r).map(b => ({ n: b[0], ins: b[1] })) : r.grp === 'GK' ? [{ id: 'gg', n: 'Keeper', ins: GK_INPUTS }] : [{ id: 'gs', n: 'Scoring', ins: INPUTS.slice(0, 1) }, { id: 'gc', n: 'Creating', ins: INPUTS.slice(1, 5) }, { id: 'gp', n: 'Preventing', ins: INPUTS.slice(5) }];
    const nw = innerWidth < 600, W = nw ? 332 : 430, lw = nw ? 126 : 150, bw = nw ? 122 : 170, rh = nw ? 22 : 21, hh = 24, rows = []; let y = 0;
    BL.forEach(b => { rows.push({ t: 'h', b, y }); y += hh; b.ins.forEach(it => { rows.push({ t: 'r', it, y }); y += rh; }); y += 6; });
    const H = y, pt = qTier(r.pct == null ? 50 : r.pct), card = d3.create('div').attr('class', 'pcard');
    card.append('div').attr('class', 'ph2').html('<span class="pt"><b>' + esc(r.name) + (r.low ? ' *' : '') + '</b><small>' + esc(r.pos) + ' &middot; ' + esc(r.team) + ' &middot; ' + f0(r.min) + ' min</small></span>' +
      '<span class="pcc" style="background:' + pt.bg + ';color:' + pt.fg + '" title="' + pt.name + '">' + nthP(r.pct == null ? 50 : r.pct) + ' <small>in ' + esc(r.grp) + '</small></span>');
    const svg = card.append('svg').attr('viewBox', [0, 0, W, H]).attr('width', '100%').attr('role', 'img').style('margin-top', '10px');
    rows.forEach(q => {
      if (q.t === 'h' && all) { svg.append('text').attr('class', 'sub').attr('x', 0).attr('y', q.y + 15).style('letter-spacing', '.08em').text(q.b.n.toUpperCase()); return; }
      if (q.t === 'h') {
        const cp = grpPct(r, q.b.id), ct = qTier(cp);
        svg.append('text').attr('class', 'sub').attr('x', 0).attr('y', q.y + 15).style('letter-spacing', '.08em').text(q.b.n.toUpperCase());
        svg.append('rect').attr('x', lw).attr('y', q.y + 3).attr('width', 64).attr('height', 17).attr('fill', ct.bg);
        svg.append('text').attr('class', 'cellv').attr('x', lw + 32).attr('y', q.y + 12).attr('dy', '.35em').attr('text-anchor', 'middle').attr('fill', ct.fg).style('font-size', '11.5px').text(nthP(cp));
        return;
      }
      const k = q.it[0], a = all ? arStat(r, k) : null, p = all ? a.pct : r.ip && r.ip[k] != null ? r.ip[k] : null, t = p == null ? null : qTier(p), yy = q.y;
      svg.append('text').attr('class', 'lab').attr('x', lw - 8).attr('y', yy + rh / 2).attr('dy', '.35em').attr('text-anchor', 'end').style('font-size', '12px').text(q.it[1]);
      svg.append('rect').attr('x', lw).attr('y', yy + 3).attr('width', bw).attr('height', rh - 6).attr('fill', 'var(--dim)').attr('opacity', 0.12);
      if (p != null) svg.append('rect').attr('x', lw).attr('y', yy + 3).attr('width', bw * p / 100).attr('height', rh - 6).attr('fill', t.bg || 'var(--dim)').attr('stroke', 'rgba(127,127,127,.55)').attr('stroke-width', 0.6);
      svg.append('line').attr('class', 'zero').attr('x1', lw + bw / 2).attr('x2', lw + bw / 2).attr('y1', yy + 1).attr('y2', yy + rh - 1);
      svg.append('text').attr('class', 'cellv').attr('x', lw + bw + 34).attr('y', yy + rh / 2).attr('dy', '.35em').attr('text-anchor', 'end').attr('fill', 'var(--ink)').text(p == null ? '\u2013' : Math.round(p));
      svg.append('text').attr('class', 'cellv').attr('x', W - 2).attr('y', yy + rh / 2).attr('dy', '.35em').attr('text-anchor', 'end').attr('fill', 'var(--mute)').text(all ? a.txt : r.inp && r.inp[k] != null ? f2(r.inp[k]) : '');
      if (p != null) svg.append('rect').attr('x', lw).attr('y', yy).attr('width', bw).attr('height', rh).attr('fill', 'transparent').on('mousemove', ev => showTip(ev, all ? arTip(r, k, q.it[1]) : inputTip(r, k))).on('mouseleave', hideTip);
    });
    const ap = r.grp === 'GK' ? [] : (all ? [].concat(...AROUND.map(b => b[1])).map(i => [i[1], arStat(r, i[0]).pct]).filter(i => i[1] != null) : INPUTS.filter(i => r.ip && r.ip[i[0]] != null).map(i => [i[1], r.ip[i[0]]])).sort((a, b) => b[1] - a[1]);
    if (ap.length > 1) card.append('div').attr('class', 'ft').html('Best: <b>' + ap[0][0] + '</b> (' + nthP(ap[0][1]) + ') &middot; Weakest: <b>' + ap[ap.length - 1][0] + '</b> (' + nthP(ap[ap.length - 1][1]) + ')');
    return card.node();
  }

  /* Teams: Goals Above Replacement split by component, one row per club. Percentile = position on a bell curve fitted to the clubs (see teamPct).
     st = { mode: 'total' | 'p90' (scaled to 990 minutes), sort: 'total' | 'gs' | 'gc' | 'gp' | 'gg' }. */
/* 37_allround.js: Component: the all-round player profile (twelve export figures as percentiles in the position group, whatever the position). (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* [stat key (META.att), label]. Keepers have their own set. Fewer-is-better comes from the stat's own flag, so a longer bar is always better. */
  const AROUND = [['Attacking', [['gl', 'Goals'], ['sh', 'Shots'], ['xa', 'Expected assists'], ['ca', 'Crosses attempted']]],
    ['With the Ball', [['dr', 'Dribbles'], ['pr', 'Progressive passes'], ['pa', 'Passes attempted'], ['pl', 'Possession lost']]],
    ['Without the Ball', [['pw', 'Possessions won'], ['pa2', 'Pressures attempted'], ['tk', 'Tackles'], ['aa', 'Aerial challenges']]]];
  const AROUND_GK = [['Keeping', [['xgp', 'Goals prevented'], ['sv', 'Saves'], ['svp', 'Save %'], ['gcn', 'Goals conceded']]],
    ['With the Ball', [['pa', 'Passes attempted'], ['pp', 'Pass completion %'], ['pr', 'Progressive passes'], ['pl', 'Possession lost']]]];
  const arSets = r => r.grp === 'GK' ? AROUND_GK : AROUND;
  /* one figure of one player: value, percentile (bar length), pool and whether fewer is better. 'xgp' is the only one that is not a stat-page figure. */
  function arStat(r, k) {
    const meta = META.att.find(m => m[0] === k), lower = !!(meta && meta[6]), get = k === 'xgp' ? q => q.inp ? q.inp.xgp : null : q => q.att ? q.att[k] : null;
    const pool = LEAGUE.filter(q => q.grp === r.grp && get(q) != null), v = get(r);
    return { v, pool, get, lower, pct: v == null ? null : pctRank(pool, r, get, lower), txt: v == null ? '\u2013' : meta && meta[4] === 'p' ? Math.round(v) + '%' : v.toFixed(meta ? meta[3] : 2) };
  }
  function arTip(r, k, label) {
    const a = arStat(r, k), vs = a.pool.map(a.get), fmt = x => x == null ? '&ndash;' : k === 'svp' || k === 'pp' ? Math.round(x) + '%' : x.toFixed(2), t = qTier(a.pct);
    return tipBox(Object.assign(playerHead(r), { lead: label + (k === 'svp' || k === 'pp' ? '' : ' per 90 minutes'), rows: [{ n: 'This player', v: a.txt }, { n: 'League ' + esc(r.grp) + ' median', v: fmt(d3.median(vs)) },
      { n: 'League ' + esc(r.grp) + ' ' + (a.lower ? 'lowest' : 'highest'), v: fmt(a.lower ? d3.min(vs) : d3.max(vs)) }],
      note: '<b>' + t.name + '</b>, ' + nthP(a.pct) + ' percentile.' + (a.lower ? ' Fewer is better.' : '') }));
  }
  /* the choice of profile, shared by Player Profile and Player Comparison */
  const arMode = { m: ['pizza', 'all', 'gar'].includes(store.getStr(LSK('profile'))) ? store.getStr(LSK('profile')) : 'pizza' };
  const arSave = () => store.setStr(LSK('profile'), arMode.m);
  const arFilter = () => filterBar(arMode, [{ k: 'm', label: 'Profile', opts: [['pizza', 'Pizza'], ['all', 'Bars'], ['gar', 'Rating Inputs']] }]);
  /* Player Comparison has no pizza: both all-round choices are its bars */
  const arCmp = () => { const st = { m: arMode.m === 'gar' ? 'gar' : 'all' }; return { st, fb: filterBar(st, [{ k: 'm', label: 'Profile', opts: [['all', 'All-Round'], ['gar', 'Rating Inputs']] }]) }; };
  /* pizzaCard(r): the same figures as a pizza chart. One slice each, its length the percentile, its colour the quality ramp; the outer arc groups the slices; raw values round the rim. */
  function pizzaCard(r) {
    const sets = arSets(r), items = [].concat(...sets.map((s, gi) => s[1].map(i => ({ k: i[0], label: i[1], gi }))));
    const nw = innerWidth < 600, W = nw ? 340 : 440, H = nw ? 350 : 420, R = nw ? 96 : 126, r0 = 24, step = 2 * Math.PI / items.length;
    const card = d3.create('div').attr('class', 'pcard pizza'), svg = card.append('svg').attr('viewBox', [0, 0, W, H]).attr('width', '100%').attr('role', 'img').attr('aria-label', r.name + ': percentiles in the position group');
    const g = svg.append('g').attr('transform', 'translate(' + W / 2 + ',' + (H - 22) / 2 + ')'), rad = p => r0 + (R - r0) * p / 100, arc = d3.arc();
    [25, 50, 75, 100].forEach(p => g.append('circle').attr('r', rad(p)).attr('fill', 'none').attr('stroke', 'var(--line)').attr('stroke-width', p === 50 ? 2 : 1).attr('stroke-dasharray', p === 50 ? '4 3' : null));
    const badges = [];
    items.forEach((it, i) => {
      const a = arStat(r, it.k), a0 = i * step, mid = a0 + step / 2, sn = Math.sin(mid), cs = -Math.cos(mid), t = a.pct == null ? null : qTier(a.pct), part = o => arc({ innerRadius: r0, outerRadius: o, startAngle: a0 + 0.012, endAngle: a0 + step - 0.012 });
      g.append('path').attr('d', part(R)).attr('fill', 'var(--dim)').attr('opacity', 0.1);
      if (t) { g.append('path').attr('d', part(Math.max(r0 + 2, rad(a.pct)))).attr('fill', t.bg || 'var(--dim)'); badges.push({ sn, cs, at: Math.max(r0 + 12, rad(a.pct) - 11), pct: Math.round(a.pct), t }); }
      /* name (split over two lines when long) and value outside the rim */
      const words = it.label.split(' '), lines = it.label.length > 12 && words.length > 1 ? [words[0], words.slice(1).join(' ')] : [it.label], lh = nw ? 11.5 : 13, n = lines.length + 1;
      const x = sn * (R + 12), y = cs * (R + 14), anchor = sn > 0.2 ? 'start' : sn < -0.2 ? 'end' : 'middle', top = y - (cs < -0.5 ? (n - 1) * lh : cs > 0.5 ? 0 : (n - 1) * lh / 2);
      lines.concat([a.txt]).forEach((s, j) => g.append('text').attr('class', j === lines.length ? 'cellv' : 'lab').attr('x', x).attr('y', top + j * lh).attr('dy', '.35em').attr('text-anchor', anchor)
        .attr('fill', j === lines.length ? 'var(--mute)' : 'var(--ink)').style('font-size', (nw ? 10 : 11.5) + 'px').text(s));
      g.append('path').attr('d', part(R + 4)).attr('fill', 'transparent').on('mousemove', ev => showTip(ev, arTip(r, it.k, it.label))).on('mouseleave', hideTip);
    });
    badges.forEach(b => { const x = b.sn * b.at, y = b.cs * b.at, w = String(b.pct).length * 6.5 + 7;
      g.append('rect').attr('x', x - w / 2).attr('y', y - 8).attr('width', w).attr('height', 16).attr('rx', 8).attr('fill', b.t.bg || 'var(--dim)').attr('stroke', 'var(--panel)').attr('stroke-width', 1.5).style('pointer-events', 'none');
      g.append('text').attr('class', 'cellv').attr('x', x).attr('y', y).attr('dy', '.35em').attr('text-anchor', 'middle').attr('fill', b.t.fg).style('font-size', '10px').style('font-weight', 700).style('pointer-events', 'none').text(b.pct); });
    g.append('circle').attr('r', r0 - 2).attr('fill', grpColor(r.grp));
    g.append('text').attr('text-anchor', 'middle').attr('dy', '.35em').attr('fill', '#0a2540').style('font', '700 11px var(--font)').text(r.grp === 'Wide/AM' ? 'W/AM' : r.grp);
    /* the groups: an arc round the outside of the slices, keyed underneath */
    let at = 0; const cols = sets.map((s, gi) => T.cat[[3, 1, 2][gi % 3]]);
    sets.forEach((s, gi) => { g.append('path').attr('d', arc({ innerRadius: R + 3, outerRadius: R + 6, startAngle: at * step + 0.03, endAngle: (at + s[1].length) * step - 0.03 })).attr('fill', cols[gi]); at += s[1].length; });
    card.append('div').attr('class', 'pzk').html(sets.map((s, gi) => '<span><i style="background:' + cols[gi] + '"></i>' + s[0] + '</span>').join('') + '<span>Dashed ring = 50th</span>');
    return card.node();
  }
/* 38_teams_keepers.js: Keeper dots. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* Keepers: expected goals prevented per 90, best first, one row per keeper. Replacement line with the same red/green tint as the strips; dots coloured by percentile among eligible league keepers. st = { view: 'raw' | 'gar' }. */
  function keepers(el, st) {
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, gar = st.view === 'gar';
    const rows = D.filter(r => r.grp === 'GK' && (r.eligible || r.club) && r.xgp != null && (st.low !== 'hide' || !r.low)).sort((a, b) => b.xgp - a.xgp), rv = META.repl.GK.gk;
    const val = r => gar ? r.xgp - rv : r.xgp, zero = gar ? 0 : rv, nw = W < 620 || H < 330, cw = nw ? 0 : 300;
    const m = nw ? { t: 2, r: 74, b: 24, l: 132 } : { t: 30, r: 60, b: 48, l: cw + 148 };
    const n = Math.max(rows.length, 1), step = Math.min(88, (H - m.t - m.b) / n);
    const ext = d3.extent(rows.map(val).concat([zero]));
    const x = d3.scaleLinear().domain([Math.min(ext[0], zero - 0.05), Math.max(ext[1], zero + 0.05)]).nice().range([m.l, W - m.r]);
    const rad = st.size === 'fix' ? () => Math.min(8, step / 2.4) : d3.scaleSqrt().domain([0, d3.max(rows, r => r.min)]).range([5, Math.min(14, step / 2.1)]);
    const g = svg.append('g'), rx = x(zero), bot = m.t + n * step;
    if (!nw) g.append('text').attr('class', 'sub').attr('x', 0).attr('y', 14).text('KEEPER');
    if (!nw) g.append('text').attr('class', 'sub').attr('x', cw + 6).attr('y', 14).text('PERCENTILE AMONG LEAGUE KEEPERS');
    g.append('rect').attr('x', m.l).attr('y', m.t).attr('width', Math.max(0, rx - m.l)).attr('height', n * step).attr('fill', qTier(10).bg).attr('opacity', 0.10);
    g.append('rect').attr('x', rx).attr('y', m.t).attr('width', Math.max(0, W - m.r - rx)).attr('height', n * step).attr('fill', qTier(70).bg).attr('opacity', 0.10);
    gridLines(g, x, 0, 0, m.t, bot, true);
    axisX(g, d3.axisBottom(x).ticks(nw ? 3 : 7), bot + (nw ? 0 : 4), false);
    if (!nw) g.append('text').attr('class', 'axt').attr('x', W - m.r).attr('y', bot + 36).attr('text-anchor', 'end').text((gar ? 'Expected goals prevented above replacement per 90' : 'Expected goals prevented per 90') + ' (right is better); dot size = ' + (st.size === 'fix' ? 'fixed' : 'minutes'));
    g.append('line').attr('class', 'zero').attr('x1', rx).attr('x2', rx).attr('y1', m.t).attr('y2', bot);
    if (!nw) g.append('text').attr('class', 'sub').attr('x', rx + 4).attr('y', m.t + 12).text('replacement level');
    const pts = [];
    rows.forEach((r, i) => {
      const cy = m.t + i * step + step / 2, ip = r.ip && r.ip.xgp != null ? r.ip.xgp : null, t = ip == null ? null : qTier(ip);
      if (r.club) g.append('rect').attr('x', 0).attr('y', cy - step / 2).attr('width', W).attr('height', step).attr('fill', 'var(--dim)').attr('opacity', 0.14);
      g.append('line').attr('class', 'headline').attr('x1', 0).attr('x2', nw ? W : W - m.r).attr('y1', cy + step / 2).attr('y2', cy + step / 2);
      g.append('text').attr('x', 0).attr('y', nw && step < 30 ? cy + 5 : cy - 3).attr('fill', 'var(--ink)').style('font-size', nw ? '13px' : '14.5px').style('font-weight', r.club ? 700 : 600).text(r.name + (r.low ? ' *' : ''));
      g.append('text').attr('class', 'sub').attr('x', 0).attr('y', cy + 13).style('font-weight', 700).text(nw ? (step < 30 ? '' : r.team) : r.pos + ' \u00B7 ' + r.team + ' \u00B7 ' + f0(r.min) + ' min');
      if (nw) { g.append('rect').attr('x', W - 62).attr('y', cy - Math.min(24, step - 3) / 2).attr('width', 62).attr('height', Math.min(24, step - 3)).attr('fill', t ? t.bg : 'none').attr('stroke', t ? null : 'var(--line)');
        g.append('text').attr('class', 'cellv').attr('x', W - 10).attr('y', cy).attr('dy', '.35em').attr('text-anchor', 'end').attr('fill', t ? t.fg : 'var(--ink)').style('font-size', '13px').text(s2(val(r))); }
      else if (t) { g.append('rect').attr('x', cw + 6).attr('y', cy - 11).attr('width', 136).attr('height', 22).attr('fill', t.bg || 'var(--dim)');
        g.append('text').attr('class', 'cellv').attr('x', cw + 74).attr('y', cy).attr('dy', '.35em').attr('text-anchor', 'middle').attr('fill', t.fg || 'var(--ink)').style('font-size', '12px').text(t.name + ' \u00B7 ' + nthP(ip)); }
      pts.push({ r, cx: x(val(r)), cy, rr: rad(r.min), t });
    });
    pts.sort((p, q) => q.rr - p.rr);
    g.append('g').selectAll(null).data(pts).join('circle').attr('class', d => d.r.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => !d.r.eligible ? 'none' : d.r.club ? (d.t ? d.t.bg : T.palette.score) : null).style('stroke', d => d.r.club || !d.r.eligible ? 'var(--ink)' : null)
      .style('stroke-width', d => !d.r.eligible ? '2px' : d.r.club ? '1.4px' : null).style('opacity', 1).style('pointer-events', 'none');
    if (!nw) pts.forEach(d => g.append('text').attr('class', 'val').attr('x', d.cx + d.rr + 8).attr('y', d.cy).attr('dy', '.35em').style('pointer-events', 'none').text(s2(val(d.r))));
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [mx, my] = d3.pointer(ev, svg.node()); let hit = null, hd = 0;
      pts.forEach(d => { const dist = Math.hypot(mx - d.cx, my - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      if (hit) { ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer'); showTip(ev, playerBars(hit.r, null)); }
      else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); hideTip(); });
    svg.attr('aria-label', 'Goalkeepers ranked by expected goals prevented per 90');
  }

  /* Tooltip for the wage chart: what the player costs, what they give, and how that compares, then the category split. */
/* 40_cost_war.js: Wage vs contribution, WAR parts, waterfall, replacement strip. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function costTip(r) {
    const pool = LEAGUE.filter(q => q.wlo != null), gpool = pool.filter(q => q.grp === r.grp), w = wageMid(r), ww = vfm(r), wp = vfmPct(r);
    const mx = f => Math.max(0.0001, ...pool.map(q => Math.abs(f(q)))), others = gpool.filter(q => q !== r);
    const medG = others.length ? d3.median(others, wageMid) : null, cheaper = others.length ? 100 * others.filter(q => wageMid(q) > w).length / others.length : null;
    const row = (n, d, v, c, t, max, tot) => tipRow({ n, d, v, c, t, max, tot });
    const pt = qTier(r.pct == null ? 50 : r.pct), wt = qTier(wp), tiers = x => qTier(x);
    const cats = ['gs', 'gc', 'gp'].concat(r.grp === 'GK' ? ['gg'] : []).map(c => { const p = grpPct(r, c), t = tiers(p); return row({ gs: 'Scoring', gc: 'Creating', gp: 'Preventing', gg: 'Keeper' }[c], r[c], s2(r[c]), t.bg, t.name + ', ' + nthP(p) + ' percentile', 0.6); });
    return tipBox(Object.assign(playerHead(r), { lead: 'Cost against contribution' })) +
      '<div class="tb">' +
      row('Above Replacement per 90', r.gar, s2(r.gar), pt.bg, pt.name + ', ' + nthP(r.pct == null ? 50 : r.pct) + ' percentile in position', mx(q => q.gar)) +
      tipRow({ n: 'Wage a year', d: w, max: 2 * (medG || w), left: true, v: kfmt(w), t: cheaper == null ? '' : 'cheaper than ' + Math.round(cheaper) + '% of league ' + esc(r.grp) + 's' }) +
      row('Value for Money', ww, s2(ww), wt.bg, wt.name + ', ' + nthP(wp) + ' percentile in the league', mx(vfm), true) + '</div>' +
      '<div class="tn">' + (r.club ? 'Our wage, exact' : 'Scouting estimate: ' + wageLine(r) + ', midpoint plotted') + (medG != null ? ' &middot; league ' + esc(r.grp) + ' median ' + kfmt(medG) + ' (' + (w >= medG ? Math.round((w / medG - 1) * 100) + '% above' : Math.round((1 - w / medG) * 100) + '% below') + ')' : '') +
      '<br>The wage is ' + kfmt(Math.abs(w - V_MW * 10000)) + (w >= V_MW * 10000 ? ' above' : ' below') + ' the league average (' + kfmt(V_MW * 10000) + '), which at the league exchange rate ' + (w >= V_MW * 10000 ? 'costs ' : 'saves ') + Math.abs(vfmCost(r)).toFixed(2) + ' goals per 90, against ' + s2(vfmGain(r)) + ' contributed beyond the average player. Value for Money ' + s2(ww) + '.</div>' +
      tipBox({ lead: 'Where the contribution comes from' }) + '<div class="tb">' + cats.join('') + '</div>' +
      '<div class="tn">Colours: percentile ramp, within the position group (above replacement and categories) or across the league (Value for Money). The wage bar is plain: the tick marks the league median wage for the position group.</div>';
  }
  /* Cost: Goals Above Replacement per 90 against annual wage. Cheaper is to the right so that top right is best.
     st = { grp, col: 'pct' | 'ww' | 'grp' }. Straight lines show constant Value for Money (contribution beyond the league average, minus the wage cost at the league exchange rate). */
  function cost(el, st) {
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    const nw = W < 560 || H < 340, m = nw ? { t: 8, r: 10, b: 42, l: 44 } : { t: 18, r: 30, b: 50, l: 62 };
    const all = D.filter(r => r.wlo != null && (r.eligible || r.club) && (st.low !== 'hide' || !r.low));
    const ex = d3.extent(all, r => r.wlo), ex2 = d3.extent(all, r => r.whi), ey = d3.extent(all, r => r.gar), wmax = Math.max(ex2[1], ex[1]), wmin = Math.min(ex[0], ex2[0]), lgS = st.scale === 'log';
    const x = (lgS ? d3.scaleLog().domain([wmax, Math.max(wmin, 1000)]) : d3.scaleLinear().domain([wmax, wmin])).nice().range([m.l, W - m.r]);
    const xt = lgS ? [1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5, 2e5, 5e5].filter(t => t >= Math.min(...x.domain()) * 0.999 && t <= Math.max(...x.domain()) * 1.001) : null;
    const y = d3.scaleLinear().domain([Math.min(ey[0], -0.05), Math.max(ey[1], 0.05)]).nice().range([H - m.b, m.t]);
    const rad = st.size === 'fix' ? () => 9 : d3.scaleSqrt().domain([0, d3.max(all, r => r.min)]).range([5, Math.min(22, W / 40, H / 24)]);
    const inG = r => grpHas(st, r.grp);
    const fillOf = r => st.col === 'grp' ? grpColor(r.grp) : st.col === 'ww' ? (vfmPct(r) == null ? 'var(--dim)' : qTier(vfmPct(r)).bg) : qTier(r.pct == null ? 50 : r.pct).bg;
    const g = svg.append('g'), mw = d3.median(all.filter(r => !r.club), wageMid), xm = x(mw), y0 = y(0);
    g.append('rect').attr('x', xm).attr('y', m.t).attr('width', Math.max(0, W - m.r - xm)).attr('height', Math.max(0, y0 - m.t)).attr('fill', qTier(70).bg).attr('opacity', 0.10);
    g.append('rect').attr('x', m.l).attr('y', y0).attr('width', Math.max(0, xm - m.l)).attr('height', Math.max(0, H - m.b - y0)).attr('fill', qTier(10).bg).attr('opacity', 0.10);
    gridLines(g, x, 0, 0, m.t, H - m.b, true, xt); gridLines(g, y, m.l, W - m.r, 0, 0, false);
    axisX(g, (lgS ? d3.axisBottom(x).tickValues(xt) : d3.axisBottom(x).ticks(nw ? 4 : 7)).tickFormat(v => '$' + d3.format('.0f')(v / 1000) + 'K'), H - m.b, true);
    axisY(g, d3.axisLeft(y).ticks(7), m.l);
    g.append('text').attr('class', 'axt').attr('x', (m.l + W - m.r) / 2).attr('y', H - 10).attr('text-anchor', 'middle').text(nw ? 'Annual wage (cheaper to the right)' : 'Annual wage, midpoint of the range shown' + (lgS ? ', log scale' : '') + ' (cheaper is to the right)');
    g.append('text').attr('class', 'axt').attr('transform', 'rotate(-90)').attr('x', -(m.t + H - m.b) / 2).attr('y', nw ? 10 : 16).attr('text-anchor', 'middle').text('Goals Above Replacement per 90 (up is better)');
    g.append('line').attr('class', 'zero').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y0).attr('y2', y0);
    g.append('line').attr('class', 'zero').attr('x1', xm).attr('x2', xm).attr('y1', m.t).attr('y2', H - m.b).style('stroke-dasharray', '4 4');
    g.append('text').attr('class', 'sub').attr('x', xm + 5).attr('y', m.t + 32).text(nw ? '' : 'league median wage ' + kfmt(mw));
    /* value-for-money lines: contribution that the wage is worth. k = 0 is the league-average value; each line above is that much better */
    const dom = x.domain(), yd = y.domain();
    [[0, 'average value'], [0.15, '+0.15'], [0.3, '+0.30']].forEach(([k, lab]) => {
      const w0 = dom[1], w1 = dom[0], ws = d3.range(0, 81).map(i => lgS ? w0 * Math.pow(w1 / w0, i / 80) : w0 + (w1 - w0) * i / 80), ptsK = ws.map(w => [x(w), y(V_MG + k + V_RATE * (w / 10000 - V_MW))]).filter(q => q[1] >= m.t && q[1] <= H - m.b);
      if (ptsK.length < 2) return;
      g.append('path').attr('d', d3.line()(ptsK)).attr('fill', 'none').attr('stroke', 'var(--mute)').attr('stroke-width', k === 0 ? 1.3 : 1).attr('stroke-dasharray', '2 5').attr('opacity', k === 0 ? 0.9 : 0.7).style('pointer-events', 'none');
      const lp = ptsK.reduce((a_, q) => q[0] < a_[0] ? q : a_, ptsK[0]);
      g.append('text').attr('class', 'sub').attr('x', lp[0] - 6).attr('y', lp[1] + 4).attr('text-anchor', 'end').style('opacity', 0.85).text(nw ? '' : lab);
    });
    const club = all.filter(r => r.club && inG(r)), cnt = f => club.filter(f).length, cheap = r => wageMid(r) <= mw;
    const corner = (t, n, ax, ay, anchor) => g.append('text').attr('class', 'sub').attr('x', ax).attr('y', ay).attr('text-anchor', anchor).style('opacity', 0.9).style('font-size', '12px').text(t + ' \u00B7 ' + n + (nw ? '' : n === 1 ? ' club player' : ' club players'));
    corner(nw ? 'Cheap, good' : 'Cheap and above replacement', cnt(r => cheap(r) && r.gar >= 0), W - m.r - 6, m.t + 14, 'end');
    corner(nw ? 'Costly, good' : 'Expensive, above replacement', cnt(r => !cheap(r) && r.gar >= 0), m.l + 6, m.t + 14, 'start');
    corner(nw ? 'Cheap, poor' : 'Cheap, below replacement', cnt(r => cheap(r) && r.gar < 0), W - m.r - 6, H - m.b - 8 - (nw ? 0 : 16), 'end');
    corner(nw ? 'Costly, poor' : 'Expensive and below replacement', cnt(r => !cheap(r) && r.gar < 0), m.l + 6, H - m.b - 8, 'start');
    const pts = all.filter(r => r.club ? inG(r) : true).map(r => ({ r, club: r.club, rr: r.club ? rad(r.min) : 3.6, cx: x(wageMid(r)), cy: y(r.gar), on: inG(r) }))
      .sort((p, q) => q.rr - p.rr || (p.club ? -1 : 1));
    const rangeG = g.append('g').style('pointer-events', 'none');
    g.append('g').selectAll(null).data(pts).join('circle').attr('class', d => d.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => d.club ? fillOf(d.r) : null).style('stroke', d => d.club ? 'var(--ink)' : null).style('stroke-width', d => d.club ? '1.4px' : null)
      .attr('fill-opacity', d => d.club && d.r.low ? 0.75 : null).style('opacity', d => d.club ? null : (d.on ? 1 : 0.12)).style('pointer-events', 'none');
    placeNames(g, pts.filter(d => d.club && !(nw && d.r.low)).map(d => ({ cx: d.cx, cy: d.cy, rr: d.rr, text: last(d.r.name) + (d.r.low ? ' *' : ''), w: d.r.min })), {
      bounds: { x0: m.l + 2, x1: W - 4, y0: 2, y1: H - m.b + 16 }, league: pts.filter(d => !d.club && d.on).map(d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr })),
      fixed: nw ? [{ x: m.l + 6, y: m.t + 2, w: 96, h: 16 }, { x: W - m.r - 96, y: m.t + 2, w: 96, h: 16 }, { x: m.l + 6, y: H - m.b - 20, w: 96, h: 16 }, { x: W - m.r - 96, y: H - m.b - 20, w: 96, h: 16 }] : [{ x: m.l + 6, y: m.t + 2, w: 240, h: 16 }, { x: W - m.r - 246, y: m.t + 2, w: 240, h: 16 }, { x: m.l + 6, y: H - m.b - 20, w: 260, h: 16 }, { x: W - m.r - 246, y: H - m.b - 36, w: 240, h: 16 }, { x: xm + 5, y: m.t + 20, w: 170, h: 14 }] });
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [mx, my] = d3.pointer(ev, svg.node()); let hit = null, hd = 0;
      pts.forEach(d => { if (!d.on) return; const dist = Math.hypot(mx - d.cx, my - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      rangeG.selectAll('*').remove();
      if (hit) {
        ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer');
        if (hit.r.whi !== hit.r.wlo) rangeG.append('line').attr('x1', x(hit.r.wlo)).attr('x2', x(hit.r.whi)).attr('y1', hit.cy).attr('y2', hit.cy).attr('stroke', 'var(--ink)').attr('stroke-width', 2).attr('opacity', 0.8);
        showTip(ev, costTip(hit.r));
      } else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); rangeG.selectAll('*').remove(); hideTip(); });
    svg.attr('aria-label', 'Goals Above Replacement per 90 against annual wage; cheaper is to the right');
  }

  /* WAR explanation: formula for one player, shown as a table, a waterfall and the replacement set of the player's position group. */
  const WEIGHTS = { pr: 0.025, drb: 0.025, pw: 0.01, tck: 0.01, hw: 0.005, clr: 0.005, blk: 0.005, pl: 0.01, hl: 0.01 };
  function warParts(r) {
    const i = r.inp, rp = META.repl[r.grp];
    const sc = i.score, cr = (i.pr + i.drb) * WEIGHTS.pr + i.xa - i.pl * WEIGHTS.pl, pv = (i.pw + i.tck) * WEIGHTS.pw + (i.hw + i.clr + i.blk) * WEIGHTS.hw - i.hl * WEIGHTS.hl, gk = r.grp === 'GK' ? i.xgp : 0;
    return { sc, cr, pv, gk, total: sc + cr + pv + gk, rp };
  }
  function waterfall(el, r) {
    const P = warParts(r), svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    const steps = [['Scoring', P.sc, 'score'], ['Creating', P.cr, 'create'], ['Preventing', P.pv, 'prevent']];
    if (r.grp === 'GK') steps.push(['Keeper', P.gk, 'keeper']);
    const rows = []; let acc = 0;
    steps.forEach(s_ => { rows.push({ l: s_[0], a: acc, b: acc + s_[1], v: s_[1], c: T.palette[s_[2]] }); acc += s_[1]; });
    rows.push({ l: 'Contribution per 90', a: 0, b: acc, v: acc, c: 'var(--ink)', tot: true });
    rows.push({ l: 'Replacement level', a: acc, b: acc - P.rp.total, v: -P.rp.total, c: 'var(--dim)' });
    rows.push({ l: 'Above Replacement per 90', a: 0, b: acc - P.rp.total, v: acc - P.rp.total, c: 'var(--ink)', tot: true });
    const m = { t: 6, r: 70, b: 30, l: 190 }, n = rows.length, step = (H - m.t - m.b) / n, bh = step * 0.6;
    const vals = rows.flatMap(q => [q.a, q.b, 0]), x = d3.scaleLinear().domain([Math.min(...vals), Math.max(...vals)]).nice().range([m.l, W - m.r]);
    const g = svg.append('g');
    gridLines(g, x, 0, 0, m.t, m.t + n * step, true);
    axisX(g, d3.axisBottom(x).ticks(6), m.t + n * step + 4, false);
    g.append('line').attr('class', 'zero').attr('x1', x(0)).attr('x2', x(0)).attr('y1', m.t).attr('y2', m.t + n * step);
    rows.forEach((q, k) => {
      const y = m.t + k * step + (step - bh) / 2, x0 = Math.min(x(q.a), x(q.b)), w = Math.abs(x(q.b) - x(q.a));
      g.append('text').attr('class', 'lab').attr('x', m.l - 10).attr('y', y + bh / 2).attr('dy', '.35em').attr('text-anchor', 'end').style('font-weight', q.tot ? 700 : 400).text(q.l);
      g.append('rect').attr('class', 'bar').attr('x', x0).attr('y', y).attr('width', Math.max(w, 1)).attr('height', bh).attr('rx', 0).attr('fill', q.c);
      if (k < rows.length - 1 && !q.tot || k === rows.length - 2) { /* connector to the next bar */ }
      g.append('text').attr('class', 'val').attr('x', Math.max(x(q.a), x(q.b)) + 8).attr('y', y + bh / 2).attr('dy', '.35em').text(s2(q.v));
    });
    g.append('text').attr('class', 'axt').attr('x', W - m.r).attr('y', H - 4).attr('text-anchor', 'end').text('Goals per 90 (right is better)');
    svg.attr('aria-label', 'Waterfall from the three contribution parts to Goals Above Replacement');
  }
  function replStrip(el, r) {
    const rp = META.repl[r.grp], svg = svgIn(el), W = el.clientWidth, H = el.clientHeight;
    const pool = D.filter(q => q.grp === r.grp && (q.eligible || q.rp));
    const m = { t: 22, r: 24, b: 40, l: 24 };
    const ext = d3.extent(pool.concat([r]), q => q.total), x = d3.scaleLinear().domain([Math.min(ext[0], rp.total) , Math.max(ext[1], rp.total)]).nice().range([m.l, W - m.r]);
    const cy = (m.t + H - m.b) / 2, g = svg.append('g');
    gridLines(g, x, 0, 0, m.t, H - m.b, true);
    axisX(g, d3.axisBottom(x).ticks(8), H - m.b + 4, false);
    g.append('text').attr('class', 'axt').attr('x', W - m.r).attr('y', H - 4).attr('text-anchor', 'end').text('Contribution per 90, ' + r.grp + ' (right is better)');
    g.selectAll(null).data(pool.filter(q => !q.rp && q.name !== r.name)).join('circle').attr('class', 'ldot').attr('cx', q => x(q.total)).attr('cy', q => cy + jit(q.name) * (H - m.t - m.b) * 0.38).attr('r', 3.6).call(hover);
    g.selectAll(null).data(pool.filter(q => q.rp && q.name !== r.name)).join('circle').attr('cx', q => x(q.total)).attr('cy', q => cy + jit(q.name) * (H - m.t - m.b) * 0.38).attr('r', 5)
      .attr('fill', 'none').attr('stroke', T.palette.score).attr('stroke-width', 2).call(hover);
    g.append('line').attr('class', 'zero').attr('x1', x(rp.total)).attr('x2', x(rp.total)).attr('y1', m.t).attr('y2', H - m.b).attr('stroke-dasharray', '4 3');
    g.append('text').attr('class', 'ptl').attr('x', x(rp.total)).attr('y', m.t - 8).attr('text-anchor', 'middle').text('replacement ' + f2(rp.total));
    const me = g.append('g').datum(r);
    me.append('circle').attr('class', 'dot').attr('cx', x(r.total)).attr('cy', cy).attr('r', 8).attr('fill', 'var(--ink)');
    me.append('text').attr('class', 'ptl').attr('x', x(r.total)).attr('y', cy - 14).attr('text-anchor', 'middle').text(last(r.name));
    hover(me);
    svg.attr('aria-label', 'League players in the position group, with the replacement set ringed and the chosen player marked');
  }

  /* ---------- pages ---------- */
/* 42_models_dotpage.js: Team model, dot pages and the pair pages. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const med = a => d3.median(a);
  const TEAM_METHOD = 'Raw player contributions weighted by minutes, scaled to 990 club player-minutes and compared with the league average. Incomplete exports can affect estimates.';
  const TEAM_KEEPER_NOTE = ' Where the export holds too few goalkeeper minutes for a club, a league replacement-level keeper fills the gap and the club is marked *.';
  /* minutes of goalkeeping missing from the export: what would make the keeper one of eleven. 0 when the club's keepers cover its matches. */
  const keeperGap = t => t.keeper_covered || t.keeper_minutes >= 0.8 * t.minutes / 11 ? 0 : Math.max(0, (t.minutes - t.keeper_minutes) / 10 - t.keeper_minutes);
  /* a club's name, marked when part of its figures is an assumed keeper */
  const clubName = t => t.team + (t.assumed ? ' *' : '');
  const TEAM_GROUP_NOTE = ' Groups use best positions or saved assignments and the whole club&rsquo;s minutes.';
  /* A team page's subtitle: one short line, with the full working behind a disclosure. */
  const teamSub = extra => 'Against the league average, weighted by minutes. <details class="how"><summary>How this is worked out</summary><p>' + TEAM_METHOD + (extra || '') + '</p></details>';
  const TEAM_KEYS = ['gs', 'gc', 'gp', 'gg'];
  const teamValue = x => x == null ? '&ndash;' : s2(x);
  const slug = g => g.toLowerCase().replace('/', '-');

  function centerTeamComponents(rows) {
    const means = Object.fromEntries(TEAM_KEYS.map(k => [k, d3.mean(rows, t => t[k])]));
    return rows.map(t => {
      const row = { ...t };
      TEAM_KEYS.forEach(k => { row[k] = t[k] == null ? null : t[k] - means[k]; });
      row.total = TEAM_KEYS.some(k => row[k] == null) ? null : d3.sum(TEAM_KEYS, k => row[k]);
      return row;
    });
  }

  function teamModel() {
    const raw = META.teams.map(t => {
      /* a missing keeper is taken to be a replacement-level one for the minutes not in the export */
      const gap = keeperGap(t), rep = META.repl.GK, w = gap / 90, factor = 990 / (t.minutes + gap), keeper = t.keeper_covered || gap > 0;
      const add = { gs: rep.score * w, gc: rep.create * w, gp: rep.prevent * w, gg: rep.gk * w };
      const wi = Object.fromEntries(Object.entries(t.wi).map(([k, value]) => [k, value * factor]));
      wi.xgp = keeper ? (t.wi_gk + add.gg) * factor : null;
      const gc2 = Object.fromEntries(GROUPS.map(g => [g, Object.fromEntries(TEAM_KEYS.map(k =>
        [k, g !== 'GK' ? t.raw_groups[g][k] * factor : k === 'gg' && !keeper ? null : (t.raw_groups[g][k] + add[k]) * factor]))]));
      const categories = Object.fromEntries(Object.entries(SUBS).map(([k, inputs]) =>
        [k, k === 'gg' ? wi.xgp : d3.sum(inputs, ([, input]) => wi[input]) + add[k] * factor]));
      return { team: t.team, club: t.club, assumed: gap > 0, n: t.n, minutes: t.minutes + gap, wi, gc2, ...categories };
    });
    const byGroup = Object.fromEntries(GROUPS.map(g => [g, centerTeamComponents(raw.map(t => t.gc2[g]))]));
    const TM = centerTeamComponents(raw).map((t, i) => {
      const gc2 = Object.fromEntries(GROUPS.map(g => [g, byGroup[g][i]]));
      const groups = Object.fromEntries(GROUPS.map(g => [g, gc2[g].total]));
      return { ...t, gc2, groups };
    });
    const me = TM.find(t => t.club), N = TM.length;
    const pool = fn => TM.filter(t => fn(t) != null);
    const rank = (fn, t = me) => fn(t) == null ? null : 1 + pool(fn).filter(q => fn(q) > fn(t)).length;
    const nth = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
    const rankText = fn => rank(fn) == null ? 'Unavailable' : nth(rank(fn)) + ' of ' + pool(fn).length;
    const unit = 'per 990 player-minutes';
    const strip = (fn, w, h) => {
      const clubs = pool(fn), vs = clubs.map(fn), mn = Math.min(...vs, 0), mx = Math.max(...vs, 0);
      const pad = (mx - mn) * 0.04 || 0.05, lo = mn - pad, hi = mx + pad;
      const pc = x => ((x - lo) / (hi - lo) * 100).toFixed(2) + '%';
      const dot = t => {
        const x = fn(t), tr = teamTier(teamPct(x, vs));
        return '<i class="sd' + (t.club ? ' me' : '') + '" style="left:' + pc(x) + (t.club ? ';--c:' : ';background:') + tr.bg + '" data-tip="' + esc(tierTip(x, vs, rank(fn, t), unit, clubName(t))) + '"></i>';
      };
      /* the library's dot strip (77_components.css): channel, a slab over the middle half of the league, zero mark, one dot a club, ours an arrow; sdw and sd are what the pages' layout and tooltips look for */
      const sorted = vs.slice().sort((a, b) => a - b), q = f => sorted[Math.round(f * (sorted.length - 1))];
      const mid = '<em style="left:' + pc(q(0.25)) + ';width:' + ((q(0.75) - q(0.25)) / (hi - lo) * 100).toFixed(2) + '%"></em>';
      return '<div class="dot-strip sdw" style="height:' + h + 'px">' + mid + '<s style="left:' + pc(0) + '"></s>' + clubs.map(dot).join('') + '</div>';
    };
    /* the dot strip's legend: one a page, wherever strips are shown */
    const qlarge = (rk, fn) => {
      if (rk == null) return null;
      const vs = pool(fn).map(fn), p = teamPct(fn(me), vs);
      return { t: teamTier(p), p, tip: tierTip(fn(me), vs, rk, unit) };
    };
    return { TM, N, me, ord: rank, rankText, nth, strip, qlarge, pool };
  }
  const SUBS = { gs: [['Goals', 'score', 1]], gc: [['Expected assists', 'xa', 1], ['Progressive passes', 'pr', 0.025], ['Dribbles', 'drb', 0.025], ['Possession lost', 'pl', -0.01]],
    gp: [['Possessions won', 'pw', 0.01], ['Tackles', 'tck', 0.01], ['Headers won', 'hw', 0.005], ['Clearances', 'clr', 0.005], ['Shots blocked', 'blk', 0.005], ['Headers lost', 'hl', -0.01]], gg: [['Expected goals prevented', 'xgp', 1]] };
  /* Page shell shared by the dot charts: position filter, colour switch, ramp or group legend. o = { title, sub, cols: [[key, label]], draw(el, st) }. */
  function dotPage(v, o) {
    const st = { grp: 'All', col: o.cols[0][0] }, ex = o.extras || [];
    ex.forEach(e => { st[e.k] = e.opts[0][0]; });
    const fb = filterBar(st, [POSF, { k: 'col', label: 'Colour', opts: o.cols }].concat(ex));
    v.innerHTML = cardPage(o.title, o.sub, [{ snap: 'page', filters: fb.html, legend: rampStrip(), cls: 'fill', body: '<div class="chart"></div>' }]);
    const ch = v.querySelector('.chart'), lg = v.querySelector('.cd-lgd');
    const again = () => { lg.innerHTML = st.col === 'grp' ? grpLegend() : rampStrip(); o.draw(ch, st); };
    fb.bind(v, again);
    mount(ch, el => o.draw(el, st));
  }
  function pairPage(v, xk, yk) {
    dotPage(v, { title: AXN[xk] + ' vs ' + AXN[yk], cols: [['pct', 'Percentile'], ['grp', 'Position']], extras: [SYMX].concat(DOTX), draw: (el, st) => scatter(el, Object.assign({ x: xk, y: yk }, st)),
      sub: 'Top right is best. Big dots are our players, sized by minutes; small grey dots are the rest of the league.' });
  }
  /* Trends: cumulative Goals Above Replacement per 90 of each club player after each archived league match, plus the club total per 990 minutes. */
/* 44_trend_age.js: Trends and Age and Development charts. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function trendChart(el, st) {
    const TR = META.trends, svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, nw = W < 560 || H < 340, m = nw ? { l: 42, r: W < 560 ? 74 : 96, t: 20, b: 22 } : { l: 56, r: 150, t: 22, b: 46 }, n = TR.points.length;
    const ph_ = Math.round((H - m.t - m.b) * 0.24), gap = H < 340 ? 22 : nw ? 30 : 46, top2 = m.t + ph_ + gap, h2 = H - m.b - top2;
    const x = d3.scalePoint().domain(d3.range(n)).range([m.l, W - m.r]).padding(0.02), g = svg.append('g');
    const pls = TR.players.filter(p => grpHas(st, p.grp) && (st.who === 'all' || p.min[p.min.length - 1] >= META.min_minutes));
    const ys = pls.flatMap(p => p.gar.filter(z => z != null)).concat([0]), e = d3.extent(ys), pd = (e[1] - e[0]) * 0.06 || 0.05;
    const y = d3.scaleLinear().domain([e[0] - pd, e[1] + pd]).nice().range([top2 + h2, top2]);
    const cv = TR.club.filter(z => z != null).concat([0]), ce = d3.extent(cv), cp = (ce[1] - ce[0]) * 0.15 || 0.05;
    const yc = d3.scaleLinear().domain([ce[0] - cp, ce[1] + cp]).nice().range([m.t + ph_, m.t]);
    const ax = (sc, a, b) => { sc.ticks(Math.max(2, Math.min(5, Math.round(Math.abs(sc.range()[0] - sc.range()[1]) / 26)))).forEach(tk => { g.append('line').attr('class', 'grid').attr('x1', m.l).attr('x2', W - m.r).attr('y1', sc(tk)).attr('y2', sc(tk)); g.append('text').attr('class', 'sub').attr('x', m.l - 8).attr('y', sc(tk)).attr('dy', '.35em').attr('text-anchor', 'end').style('font-size', '11px').text(d3.format('+.2f')(tk).replace('-', '\u2212').replace('+0.00', '0.00')); });
      g.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', sc(0)).attr('y2', sc(0)).attr('stroke', 'var(--ink)').attr('opacity', .55); };
    ax(yc); ax(y);
    g.append('text').attr('class', 'sub').attr('x', m.l).attr('y', m.t - 8).style('font-weight', 700).style('fill', 'var(--ink)').text(nw ? 'Club, per 990 minutes' : 'Club: Goals Above Replacement per 990 minutes');
    g.append('text').attr('class', 'sub').attr('x', m.l).attr('y', top2 - 10).style('font-weight', 700).style('fill', 'var(--ink)').text(nw ? 'Players, per 90 (0 = replacement level)' : 'Players: Goals Above Replacement per 90, cumulative (0 = replacement level)');
    TR.points.forEach((p, i) => { g.append('text').attr('class', 'sub').attr('x', x(i)).attr('y', H - m.b + (nw ? 16 : 18)).attr('text-anchor', 'middle').style('font-size', '11.5px').text(nw ? p.label.replace('Match ', 'M') : p.label);
      g.append('text').attr('class', 'sub').attr('x', x(i)).attr('y', H - m.b + 33).attr('text-anchor', 'middle').style('font-size', '10.5px').style('opacity', .75).text(nw ? '' : f0(p.minutes) + ' min'); });
    const cl = d3.line().defined(z => z != null).x((z, i) => x(i)).y(z => yc(z));
    g.append('path').attr('class', 'trl').attr('d', cl(TR.club)).attr('stroke', 'var(--ink)').style('stroke-width', 2.6);
    TR.club.forEach((z, i) => { if (z != null) g.append('circle').attr('class', 'trd').attr('cx', x(i)).attr('cy', yc(z)).attr('r', 4).attr('fill', 'var(--ink)'); });
    const last = TR.club[TR.club.length - 1]; if (last != null) g.append('text').attr('class', 'trn').attr('x', W - m.r + 10).attr('y', yc(last)).attr('dy', '.35em').attr('fill', 'var(--ink)').text(s2(last) + ' now');
    const pg = g.append('g'), lines = [];
    pls.forEach(p => { const col = grpColor(p.grp), pts = p.gar.map((z, i) => z == null ? null : [x(i), y(z), z, i]);
      const ln = pg.append('path').attr('class', 'trl').attr('d', d3.line().defined(q => q != null)(pts)).attr('stroke', col); const ds = pts.filter(q => q).map(q => pg.append('circle').attr('class', 'trd').attr('cx', q[0]).attr('cy', q[1]).attr('r', 3).attr('fill', col));
      lines.push({ p, pts, ln, ds, col }); });
    /* end labels, pushed apart so they do not overlap */
    const ends = lines.map(l => { const q = l.pts.filter(z => z).slice(-1)[0]; return { l, y: q[1], x: q[0] }; }).sort((a, b) => a.y - b.y);
    const eg = Math.min(13, Math.max(9.5, (h2 + 30) / Math.max(1, ends.length)));
    for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < eg) ends[k].y = ends[k - 1].y + eg;
    const over = ends.length ? ends[ends.length - 1].y - (top2 + h2) : 0; if (over > 0) ends.forEach(d => { d.y -= over; });
    ends.forEach(d => { d.l.lab = g.append('text').attr('class', 'trn').attr('x', d.x + 8).attr('y', d.y).attr('dy', '.35em').attr('fill', d.l.col).text(d.l.p.name.split(' ').slice(-1)[0]); });
    const hl = k => lines.forEach((l, i) => { const on = k == null || k === i; l.ln.style('opacity', on ? 1 : 0.15).style('stroke-width', k === i ? 3.4 : 2); l.ds.forEach(d => d.style('opacity', on ? 1 : 0.15)); l.lab.style('opacity', on ? 1 : 0.2); });
    g.append('rect').attr('class', 'trh').attr('x', m.l - 10).attr('y', top2 - 4).attr('width', W - m.l - m.r + 20).attr('height', h2 + 8)
      .on('mousemove', ev => { const [mx, my] = d3.pointer(ev, g.node()); let best = null;
        lines.forEach((l, li) => l.pts.forEach(q => { if (!q) return; const d = Math.hypot(q[0] - mx, q[1] - my); if (d < 16 && (!best || d < best.d)) best = { d, li, q, l }; }));
        if (!best) { hl(null); hideTip(); return; } hl(best.li); const i = best.q[3], pv = best.l.pts.slice(0, i).filter(z => z).slice(-1)[0];
        showTip(ev, tipBox({ title: esc(best.l.p.name), sub: best.l.p.grp + ' &middot; after ' + TR.points[i].label.toLowerCase() + ' &middot; ' + f0(best.l.p.min[i]) + ' min', rows: [{ n: 'Above Replacement per 90', v: s2(best.q[2]) }].concat(pv ? [{ n: 'Change since the match before', v: s2(best.q[2] - pv[2]) }] : []) })); })
      .on('mouseleave', () => { hl(null); hideTip(); });
  }
  /* Age and Development: contribution against age. Club players are the big labelled dots, league players the small grey ones; the dashed line is the league median by age. */
  function ageChart(el, st) {
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, nw = W < 560 || H < 340, m = nw ? { t: 8, r: 10, b: 38, l: 44 } : { t: 20, r: 30, b: 50, l: 62 }, pct = st.meas === 'pct';
    const yv = r => pct ? (posPct(r)) : r.gar, keep = r => st.low !== 'hide' || !r.low;
    const inA = r => st.ages === 'all' || (st.ages === 'u21' ? r.age <= 21 : st.ages === 'mid' ? r.age >= 22 && r.age <= 28 : r.age >= 29);
    const pool = LEAGUE.concat(CLUB).filter(r => r.age != null && keep(r) && inA(r)), ea = d3.extent(pool, r => r.age), ey = pct ? [0, 100] : d3.extent(pool, yv);
    const x = d3.scaleLinear().domain([ea[0] - 1, ea[1] + 1]).range([m.l, W - m.r]), py = (ey[1] - ey[0]) * 0.05;
    const y = d3.scaleLinear().domain(pct ? [-2, 102] : [Math.min(ey[0], -0.05) - py, Math.max(ey[1], 0.05) + py]).range([H - m.b, m.t]);
    const rad = st.size === 'fix' ? () => 9 : d3.scaleSqrt().domain([0, d3.max(D, r => r.min)]).range([5, Math.min(22, W / 40, H / 24)]);
    const inG = r => grpHas(st, r.grp), fillOf = r => st.col === 'grp' ? grpColor(r.grp) : qTier(r.pct == null ? 50 : r.pct).bg;
    const g = svg.append('g');
    if (ea[0] <= 21) g.append('rect').attr('x', x(ea[0] - 1)).attr('y', m.t).attr('width', Math.max(0, x(21.5) - x(ea[0] - 1))).attr('height', H - m.b - m.t).attr('fill', 'var(--ink)').attr('opacity', 0.05);
    if (ea[0] <= 21) g.append('text').attr('class', 'sub').attr('x', x(ea[0] - 1) + 8).attr('y', m.t + 14).text(nw ? '21 and under' : 'Youth: 21 and under');
    gridLines(g, x, 0, 0, m.t, H - m.b, true, d3.range(Math.ceil(x.domain()[0]), x.domain()[1], nw ? 4 : 2));
    gridLines(g, y, m.l, W - m.r, 0, 0, false);
    axisX(g, d3.axisBottom(x).tickValues(d3.range(Math.ceil(x.domain()[0]), x.domain()[1], nw ? 4 : 2)), H - m.b, true);
    axisY(g, d3.axisLeft(y).ticks(7), m.l);
    g.append('text').attr('class', 'axt').attr('x', (m.l + W - m.r) / 2).attr('y', H - 10).attr('text-anchor', 'middle').text('Age');
    g.append('text').attr('class', 'axt').attr('transform', 'rotate(-90)').attr('x', -(m.t + H - m.b) / 2).attr('y', nw ? 10 : 16).attr('text-anchor', 'middle').text(pct ? 'Position percentile (up is better)' : 'Goals Above Replacement per 90 (up is better)');
    const ref = pct ? 50 : 0; g.append('line').attr('class', 'zero').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(ref)).attr('y2', y(ref));
    g.append('text').attr('class', 'sub').attr('x', W - m.r - 6).attr('y', y(ref) - 5).attr('text-anchor', 'end').text(pct ? 'median player' : 'replacement level');
    /* league median by age: window of two years either side, at least six players */
    const lg = LEAGUE.filter(r => r.age != null && keep(r) && inG(r) && inA(r)), med = d3.range(Math.ceil(ea[0]), ea[1] + 1).map(a => { const w = lg.filter(r => Math.abs(r.age - a) <= 2); return w.length >= 6 ? [a, d3.median(w, yv)] : null; }).filter(q => q);
    if (med.length > 1) { g.append('path').attr('d', d3.line().x(q => x(q[0])).y(q => y(q[1]))(med)).attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).attr('stroke-dasharray', '6 5').attr('opacity', 0.7).style('pointer-events', 'none');
      g.append('text').attr('class', 'sub').attr('x', x(med[med.length - 1][0]) + 6).attr('y', y(med[med.length - 1][1])).attr('dy', '.35em').text(nw ? '' : 'league median'); }
    const club = CLUB.filter(r => r.age != null && inG(r) && keep(r) && inA(r));
    const all = LEAGUE.filter(r => !r.club && r.age != null && keep(r) && inA(r)).map(r => ({ r, club: false, rr: 3.6, cx: x(r.age), cy: y(yv(r)), on: inG(r) }))
      .concat(club.map(r => ({ r, club: true, rr: rad(r.min), cx: x(r.age), cy: y(yv(r)), on: true })));
    all.sort((p, q) => q.rr - p.rr || (p.club ? -1 : 1));
    g.append('g').selectAll(null).data(all).join('circle').attr('class', d => d.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => d.club ? fillOf(d.r) : null).attr('stroke', d => d.club ? 'var(--ink)' : null).attr('stroke-width', d => d.club ? 1.4 : null)
      .attr('fill-opacity', d => d.club && d.r.low ? 0.75 : null).style('opacity', d => d.club ? (inA(d.r) ? null : 0.3) : (d.on ? 1 : 0.12)).style('pointer-events', 'none');
    placeNames(g, all.filter(d => d.club && inA(d.r) && !(nw && d.r.low)).map(d => ({ cx: d.cx, cy: d.cy, rr: d.rr, text: last(d.r.name) + (d.r.low ? ' *' : ''), w: d.r.min })), {
      bounds: { x0: m.l + 2, x1: W - 4, y0: 2, y1: H - m.b + 16 }, league: all.filter(d => !d.club && d.on).map(d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr })), fixed: [] });
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [mx, my] = d3.pointer(ev, svg.node()); let hit = null, hd = 0;
      all.forEach(d => { if (!d.on) return; const dist = Math.hypot(mx - d.cx, my - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      if (hit) { ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer'); showTip(ev, '<b>Age ' + hit.r.age + '</b>' + (hit.r.exp ? ' &middot; contract to ' + hit.r.exp : '') + '<br>' + playerBars(hit.r, null)); }
      else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); hideTip(); });
  }
  /* Stat pages (Attacking, Build-Up): raw per 90 figures, not Goals Above Replacement. A metric list on the left, ranked bars on the right.
     Bars are in the position-group colour, a tick marks the league median of the player's own position group, and the tile is the percentile among league players of that group (the percentile ramp; for "fewer is better" figures the percentile is turned round so high is always good). */
/* 46_stat_page.js: Stat pages (Attacking, Build-Up, Pressing, Defending). (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function statPage(v, page, title, sub) {
    const MS = META.att.filter(m => m[5] === page);
    if (!MS.length) { v.innerHTML = '<div class="page k">' + ph(title, 'These figures are not in the export', '') + '</div>'; return; }
    const key = 'stat-' + page; let k0 = MS[0][0], sc0 = 'club';
    const sv = store.get(key); if (sv && MS.some(m => m[0] === sv.k)) { k0 = sv.k; sc0 = sv.sc === 'league' ? 'league' : 'club'; }
    /* by, dir: the chosen column heading; dir 0 = the stat's best first */
    const st = { k: k0, sc: sc0, grp: 'All', by: 'val', dir: 0 };
    const secs = []; MS.forEach(m => { if (!secs.includes(m[2])) secs.push(m[2]); });
    /* wide: the stats are a list beside the table; phones: the first dropdown */
    const fb = filterBar(st, [{ k: 'k', label: 'Stat', opts: secs.flatMap(sec => [[null, sec]].concat(MS.filter(m => m[2] === sec).map(m => [m[0], m[1]]))), phone: true }, POSF,
      { k: 'sc', label: 'Show', opts: [['club', esc(META.club) + ' Players'], ['league', 'League Top 25']] }]);
    v.innerHTML = cardPage(title, sub, [{ snap: 'page', filters: fb.html, cls: 'fill', body: '<div class="stw"><div class="stm">' + secs.map(sec => '<div class="sth">' + sec + '</div>' + MS.filter(m => m[2] === sec).map(m => '<button class="stb" data-k="' + m[0] + '">' + m[1] + '</button>').join('')).join('') + '</div><div class="stt ptw"></div></div>' }]);
    const host = v.querySelector('.stt');
    const fmt = (m, x) => x == null ? '\u2013' : (m[4] === 'p' ? Math.round(x) + '%' : x.toFixed(m[3]));
    const poolOf = (m, g) => LEAGUE.filter(q => q.grp === g && q.att && q.att[m[0]] != null);
    const medOf = (m, g) => { const a = poolOf(m, g).map(q => q.att[m[0]]); return a.length ? d3.median(a) : null; };
    const pctIn = (m, r, pool) => pctRank(pool, r, q => q.att[m[0]], m[6]);
    const pctOf = (m, r) => pctIn(m, r, poolOf(m, r.grp)), pctAll = (m, r) => pctIn(m, r, LEAGUE.filter(q => q.att && q.att[m[0]] != null));
    const draw = () => {
      const m = MS.find(q => q[0] === st.k), best = m[6] ? 1 : -1;
      attrSync(v, 'k', st, 'k');
      if (st.by === 'val') st.dir = st.dir || best;
      const has = r => r.att && r.att[m[0]] != null && grpHas(st, r.grp);
      let rows = (st.sc === 'club' ? CLUB.filter(has) : LEAGUE.filter(has)).sort((a, b) => (a.att[m[0]] - b.att[m[0]]) * best || b.min - a.min);
      if (st.sc === 'league') rows = rows.slice(0, 25);
      const mx = Math.max(0.0001, d3.max(rows, r => r.att[m[0]]) || 0, d3.max(rows, r => medOf(m, r.grp)) || 0), az = rows.map(r => r.name).sort((a, b) => a.localeCompare(b));
      const share = x => (100 * Math.max(0, Math.min(1, x / mx))).toFixed(1) + '%';
      /* the mini tier badge (MN-1): a percentile on its tier colour */
      const badge = p => { const t = qTier(p); return '<span class="value in-well tiered" style="--tier:' + t.bg + ';--tier-ink:' + t.fg + '">' + Math.round(p) + '</span>'; };
      /* the bar is in the colour of the percentile in the position */
      const tr = (r, i) => { const val = r.att[m[0]], md = medOf(m, r.grp), pc = pctOf(m, r), pa = pctAll(m, r);
        /* a fewer-is-better bar runs from the right */
        return '<tr class="' + (st.sc === 'league' && r.club ? 'mine' : '') + (r.low ? ' low' : '') + '" data-i="' + i + '" data-name="' + az.indexOf(r.name) + '" data-min="' + r.min + '" data-val="' + val + '" data-pa="' + pa + '" data-pc="' + pc + '">' +
          '<td class="nm"><b>' + esc(r.name) + (r.low ? '&nbsp;*' : '') + '</b><small>' + esc(r.pos) + (st.sc === 'league' ? ' &middot; ' + esc(r.team) : '') + ' &middot; ' + f0(r.min) + ' min</small></td>' +
          '<td class="vb"><span class="value-bar long thick' + (md == null ? '' : ' marked') + (m[6] ? ' rtl' : '') + '" style="--p:' + share(val) + (md == null ? '' : ';--m:' + share(md)) + ';--tier:' + qTier(pc).bg + '"><i></i></span></td>' +
          '<td class="raw">' + numWell(fmt(m, val)) + '</td><td class="pc">' + badge(pa) + '</td><td class="pc">' + badge(pc) + '</td></tr>'; };
      /* players under the minutes mark keep their own group at the foot; a heading sorts both */
      const full = rows.filter(r => !r.low), low = rows.filter(r => r.low), body = list => '<tbody>' + list.map(r => tr(r, rows.indexOf(r))).join('') + '</tbody>';
      const sep = '<tbody class="sep"><tr><th colspan="5">Under ' + f0(META.min_minutes) + ' minutes (small samples, read with care)</th></tr></tbody>';
      const cols = '<colgroup><col class="nm"><col><col class="raw"><col class="pc"><col class="pc"></colgroup>', two = (l, s) => '<span class="lg">' + l + '</span><span class="sm">' + s + '</span>';
      host.innerHTML = '<table class="table ptb">' + cols + '<thead><tr><th class="nm">' + sortKey('name', 'Player', 1) + sortKey('min', two('Minutes', 'Min'), -1) + '</th>' +
        '<th class="vb"><b>' + esc(m[1]) + (m[4] === 'p' ? '' : ' ' + two('per 90 minutes', 'per 90')) + (m[6] ? ' &middot; fewer is better' : '') + '</b><small>Tick = league median of the position group</small></th>' +
        '<th class="raw">' + sortKey('val', 'Value', best) + '</th><th class="pc">' + sortKey('pa', two('League', 'Lge'), -1) + '</th><th class="pc">' + sortKey('pc', two('Position', 'Pos'), -1) + '</th></tr></thead></table>' +
        '<div class="plist sc"><table class="table ptb">' + cols + (!rows.length ? '<tbody><tr><td class="nm" colspan="5">No players match.</td></tr></tbody>' : (full.length ? body(full) : '') + (low.length ? sep + body(low) : '')) + '</table></div>';
      const head = host.firstElementChild, box = host.lastElementChild, table = box.firstElementChild;
      [...table.tBodies].filter(b => !b.classList.contains('sep')).forEach(b => tableSort({ tHead: head.tHead, tBodies: [b], querySelectorAll: q => head.querySelectorAll(q) }, st.by, st.dir, (k, d) => { st.by = k; st.dir = d; }));
      /* the headline is the figure and its percentile in the position, which colours the row's bar */
      const rowTip = r => { const p = pctOf(m, r), t = qTier(p), pa = pctAll(m, r);
        return tipBox(Object.assign(playerHead(r), { hero: tipHero(fmt(m, r.att[m[0]]), { t, p }, m[1] + (m[4] === 'p' ? '' : ' per 90') + ' &middot; in ' + esc(r.grp)), scale: tipBar(p, t), table: true,
          rows: [{ n: 'League ' + esc(r.grp) + ' median', v: fmt(m, medOf(m, r.grp)) }, { n: 'League percentile', v: '', tag: tipTag(qTier(pa), pa) }], note: m[6] ? 'Fewer is better.' : '' })); };
      table.querySelectorAll('tr[data-i]').forEach(x => { const r = rows[+x.dataset.i];
        x.addEventListener('mousemove', ev => showTip(ev, rowTip(r)));
        x.addEventListener('mouseleave', hideTip); });
      /* rows fade out under the headings as well as at the foot */
      box.addEventListener('scroll', () => box.style.setProperty('--top', Math.min(14, box.scrollTop) + 'px'), { passive: true });
      store.set(key, { k: st.k, sc: st.sc });
    };
    fb.bind(v, () => draw()); attrBind(v, 'k', st, 'k', () => { if (st.by === 'val') st.dir = 0; fb.sync(v); draw(); });
    draw();
  }
  /* Chart Builder: any two stats from the Stats pages on the two axes. Dots are players: club players big and labelled (size = minutes), league players small grey.
     Up and right are always good, so a "fewer is better" figure runs backwards on its axis. Dashed lines are the league medians of the chosen position groups. */
/* 48_xy_chart.js: Chart Builder scatter. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  function xyChart(el, st) {
    const MS = META.att, mx = MS.find(q => q[0] === st.x), my = MS.find(q => q[0] === st.y);
    const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, nw = W < 560 || H < 340, m = nw ? { t: 8, r: 10, b: 42, l: 44 } : { t: 20, r: 30, b: 54, l: 66 };
    const keep = r => st.low !== 'hide' || !r.low, inG = r => grpHas(st, r.grp), ok = r => r.att && r.att[st.x] != null && r.att[st.y] != null;
    const pool = LEAGUE.concat(CLUB.filter(r => !r.eligible)).filter(r => ok(r) && keep(r) && inG(r));
    const ext = (k, mm) => { const e = d3.extent(pool, r => r.att[k]), pad = (e[1] - e[0]) * 0.06 || 0.5; return [mm[4] === 'p' ? Math.max(0, e[0] - pad) : Math.min(0, e[0] - pad < 0 && e[0] >= 0 ? 0 : e[0] - pad), e[1] + pad]; };
    const ex = ext(st.x, mx), ey = ext(st.y, my);
    const x = d3.scaleLinear().domain(mx[6] ? [ex[1], ex[0]] : ex).range([m.l, W - m.r]), y = d3.scaleLinear().domain(my[6] ? [ey[1], ey[0]] : ey).range([H - m.b, m.t]);
    const rad = st.size === 'fix' ? () => 9 : d3.scaleSqrt().domain([0, d3.max(D, r => r.min)]).range([5, Math.min(22, W / 40, H / 24)]);
    const g = svg.append('g'), fmt = (mm, v) => mm[4] === 'p' ? Math.round(v) + '%' : v.toFixed(mm[3] > 1 ? 1 : mm[3]);
    const lg = pool.filter(r => r.eligible);
    const mdx = lg.length ? d3.median(lg, r => r.att[st.x]) : null, mdy = lg.length ? d3.median(lg, r => r.att[st.y]) : null;
    if (mdx != null && mdy != null) {
      const good = (a, mm, sc) => mm[6] ? [m.l, Math.max(0, sc(a) - m.l)] : [sc(a), 0];
      g.append('rect').attr('x', x(mdx) > W / 2 && mx[6] ? m.l : x(mdx)).attr('y', m.t).attr('width', mx[6] ? Math.max(0, x(mdx) - m.l) : Math.max(0, W - m.r - x(mdx))).attr('height', my[6] ? Math.max(0, H - m.b - y(mdy)) : Math.max(0, y(mdy) - m.t)).attr('fill', qTier(70).bg).attr('opacity', 0).style('display', 'none');
    }
    gridLines(g, x, 0, 0, m.t, H - m.b, true); gridLines(g, y, m.l, W - m.r, 0, 0, false);
    axisX(g, d3.axisBottom(x).ticks(nw ? 5 : 7), H - m.b, true);
    axisY(g, d3.axisLeft(y).ticks(7), m.l);
    g.append('text').attr('class', 'axt').attr('x', (m.l + W - m.r) / 2).attr('y', H - 12).attr('text-anchor', 'middle').text(mx[1].replace(' (km)', '') + (mx[4] === 'p' ? '' : ' per 90') + (mx[6] ? (nw ? ' (reversed: fewer is better)' : ' (fewer is better, so the axis is reversed)') : ' (right is better)'));
    g.append('text').attr('class', 'axt').attr('transform', 'rotate(-90)').attr('x', -(m.t + H - m.b) / 2).attr('y', nw ? 10 : 16).attr('text-anchor', 'middle').text(my[1].replace(' (km)', '') + (my[4] === 'p' ? '' : ' per 90') + (my[6] ? (nw ? ' (reversed)' : ' (fewer is better, so the axis is reversed)') : ' (up is better)'));
    if (mdx != null) { g.append('line').attr('x1', x(mdx)).attr('x2', x(mdx)).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '6 5').attr('opacity', 0.55);
      g.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(mdy)).attr('y2', y(mdy)).attr('stroke', 'var(--ink)').attr('stroke-dasharray', '6 5').attr('opacity', 0.55);
      g.append('text').attr('class', 'sub').attr('x', x(mdx) + 5).attr('y', H - m.b - 6).text('league median'); }
    const club = CLUB.filter(r => ok(r) && keep(r) && inG(r));
    const all = LEAGUE.filter(r => !r.club && ok(r) && keep(r) && inG(r)).map(r => ({ r, club: false, rr: 3.6, cx: x(r.att[st.x]), cy: y(r.att[st.y]) }))
      .concat(club.map(r => ({ r, club: true, rr: rad(r.min), cx: x(r.att[st.x]), cy: y(r.att[st.y]) })));
    all.sort((a, b) => b.rr - a.rr || (a.club ? -1 : 1));
    g.append('g').selectAll(null).data(all).join('circle').attr('class', d => d.club ? 'dot' : 'ldot').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr)
      .attr('fill', d => d.club ? grpColor(d.r.grp) : null).attr('stroke', d => d.club ? 'var(--ink)' : null).attr('stroke-width', d => d.club ? 1.4 : null)
      .attr('fill-opacity', d => d.club && d.r.low ? 0.7 : null).style('pointer-events', 'none');
    placeNames(g, all.filter(d => d.club).map(d => ({ cx: d.cx, cy: d.cy, rr: d.rr, text: last(d.r.name) + (d.r.low ? ' *' : ''), w: d.r.min })), {
      bounds: { x0: m.l + 2, x1: W - 4, y0: 2, y1: H - m.b + 16 }, league: all.filter(d => !d.club).map(d => ({ x: d.cx - d.rr, y: d.cy - d.rr, w: 2 * d.rr, h: 2 * d.rr })), fixed: [] });
    const ring = g.append('circle').attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2).style('display', 'none').style('pointer-events', 'none');
    svg.style('cursor', 'default').on('mousemove', ev => {
      const [px, py] = d3.pointer(ev, svg.node()); let hit = null, hd = 0;
      all.forEach(d => { const dist = Math.hypot(px - d.cx, py - d.cy); if (dist <= d.rr + 4 && (!hit || d.rr < hit.rr || (d.rr === hit.rr && dist < hd))) { hit = d; hd = dist; } });
      if (hit) { const r = hit.r; ring.style('display', null).attr('cx', hit.cx).attr('cy', hit.cy).attr('r', hit.rr + 3); svg.style('cursor', 'pointer');
        const pct = (mm, pl) => nthP(pctRank(pl, r, q => q.att[mm[0]], mm[6]));
        showTip(ev, tipBox(Object.assign(playerHead(r), { rows: [mx, my].flatMap(mm => { const pl = LEAGUE.filter(q => q.att && q.att[mm[0]] != null);
          return [{ n: '<b>' + mm[1] + '</b>', v: fmt(mm, r.att[mm[0]]) }, { n: 'League percentile', v: pct(mm, pl) }, { n: esc(r.grp) + ' percentile', v: pct(mm, pl.filter(q => q.grp === r.grp)) }]; }) }))); }
      else { ring.style('display', 'none'); svg.style('cursor', 'default'); hideTip(); }
    }).on('mouseleave', () => { ring.style('display', 'none'); hideTip(); });
    svg.attr('aria-label', 'Scatter of ' + mx[1] + ' against ' + my[1]);
  }
/* 49_page_registry.js: PAGE registry. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* Every page is a function PAGE.<id>(view) defined in the 5x files that follow. */
  const PAGE = {};
/* 50_page_team_war.js: Pages: Team Overview, breakdown detail, WAR Explanation. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.team = function (v) {
      /* Team Overview: club scorecard. Tier tiles and dots use the club tier colours (bell curve fitted to the clubs, see Team Bars). */
      const { me, ord, rankText, qlarge, strip, pool } = teamModel();
      const KP = [['Contribution vs League Average', t => t.total, 'teams', 'Team Bars'], ['Scoring', t => t.gs, 'cat-gs', 'Breakdown'], ['Creating', t => t.gc, 'cat-gc', 'Breakdown'], ['Preventing', t => t.gp, 'cat-gp', 'Breakdown'], ['Keeper', t => t.gg, 'cat-gg', 'Breakdown']];
      const kp = KP.map(k => ({ name: k[0], val: k[1](me), rk: ord(k[1]), fn: k[1], go: k[2], link: k[3] }));
      const tile = (k, wide) => statTile({ title: k.name, value: teamValue(k.val), tier: qlarge(k.rk, k.fn), rank: rankText(k.fn), strip: strip(k.fn, 0, 24), link: { go: k.go, text: k.link }, wide });
      const tiles = tile(kp[0], true) + '<div class="ovk4">' + kp.slice(1).map(k => tile(k)).join('') + '</div>';
      const pfRows = [['Scoring', 'gs', 'score'], ['Creating', 'gc', 'create'], ['Preventing', 'gp', 'prevent'], ['Keeper', 'gg', 'keeper']]
        .map(([n, k, color]) => ({ n, k, d: me[k], c: T.palette[color] }));
      const totD = me.total;
      const breakdown = k => {
        const cat = pfRows.find(r => r.k === k);
        const rows = SUBS[k].map(([name, input]) => {
          const fn = t => t.wi[input];
          return { n: name, d: fn(me) == null ? null : fn(me) - d3.mean(pool(fn), fn), c: fn(me) == null ? null : tierOf(fn).bg };
        }).filter(r => r.d != null);
        if (cat.d != null) rows.push({ n: 'Difference from league average', d: cat.d, c: tierOf(t => t[k]).bg, tot: true });
        return tipBox({ title: cat.n + ' Against the League Average', rows, table: true, note: TEAM_METHOD });
      };
      const tierOf = f => { const vs = pool(f).map(f); return teamTier(teamPct(f(me), vs)); };
      const paint = t => '--tier:' + t.bg + ';--tier-ink:' + t.fg;
      /* the library's from-the-middle bar: its length is the difference from the league average, its colour the club's tier */
      const mx = Math.max(0.01, Math.abs(totD), ...pfRows.map(r => Math.abs(r.d)));
      const bar = (d, f) => d == null ? '' : '<span class="value-bar middle thick fill' + (d < 0 ? ' neg' : '') + '" style="--p:' + (50 + d / mx * 50) + '%;' + paint(tierOf(f)) + '"><i></i></span>';
      const go = (to, html) => '<button type="button" class="button quaternary" data-go="' + to + '">' + html + ' &rsaquo;</button>';
      /* the figure and the club's percentile on it; null draws a dash */
      const badge = (f, d) => d == null ? '&ndash;' : tierValue(qlarge(ord(f), f), teamValue(d));
      const row = (attrs, name, d, f) => '<tr' + attrs + '><td>' + name + '</td><td class="bar">' + bar(d, f) + '</td><td>' + badge(f, d) + '</td></tr>';
      const barRows = '<table class="table ovt"><tbody>' + pfRows.map(r => row(' data-k="' + r.k + '"', go('cat-' + r.k, r.n), r.d, t => t[r.k])).join('') +
        row(' class="tot"', 'Total contribution', totD, t => t.total) + '</tbody></table>';
      const grpRows = GROUPS.slice().reverse().map((g, i) => { const f = t => t.groups[g], rk = ord(f), q = qlarge(rk, f); return '<tr data-pos="' + i + '" data-value="' + f(me) + '"' + (q ? ' data-pct="' + q.p + '"' : '') + '><td>' + go('grp-' + slug(g), g) + '</td><td>' + tierValue(q, teamValue(f(me)), rankText(f)) + (q ? tierValue(q, teamValue(f(me))) : '') + '</td><td class="all">' + strip(f, 0, 22) + '</td></tr>'; }).join('');
      v.innerHTML = '<div class="page" style="grid-template-rows:auto auto auto 1fr;grid-template-columns:minmax(0,1fr)">' + snapGroup(
        ph('Team Overview', teamSub(TEAM_KEEPER_NOTE),
          autoLegend()) + tiles, 'ovs') +
        '<div class="ovb">' + card({ snap: 'full', title: esc(META.club) + ' Against the League Average', hint: 'Each part uses the same league benchmark for every club.', body: barRows }) +
        card({ snap: 'full', title: 'By Position Group', hint: 'Contribution versus the league average for each position group. Zero is the league average.',
          body: '<table class="table ovt grp"><thead><tr><th>' + sortKey('pos', 'Group', 1) + '</th><th class="two">' + sortKey('value', 'Value', -1) + sortKey('pct', 'Percentile', -1) + '</th><th class="all">All Clubs</th></tr></thead><tbody>' + grpRows + '</tbody></table>' }) + '</div></div>';
      const pg = v.firstElementChild;
      tableSort(pg.querySelector('.ovt.grp'), 'pos', 1);
      pg.addEventListener('mousemove', ev => { const d = ev.target.closest && ev.target.closest('.sd'); const pf = ev.target.closest && ev.target.closest('.value-bar') && ev.target.closest('tr[data-k]'); if (pf) showTip(ev, breakdown(pf.dataset.k)); else if (d) showTip(ev, d.dataset.tip); else hideTip(); });
      pg.addEventListener('mouseleave', hideTip);
      pg.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('[data-go]'); if (l) location.hash = l.dataset.go; });
  };
  /* a breakdown's player list, a library table. o = { parts: the columns that make up the total, [{ head, short, title, get, show }]; adj, pct, raw: the player's adjusted total, its percentile
     in the position and the unadjusted total; mine: mark our rows (the league list); team: show each player's club } */
  /* the stats that make up each category, short enough for a column heading */
  const STAT_HEAD = { score: 'Goals', xa: 'xA', pr: 'Prog', drb: 'Drib', pw: 'Poss', tck: 'Tkl', hw: 'Head', clr: 'Clr', blk: 'Blk', pl: 'Lost', hl: 'HdL', xgp: 'xGP' };
  function playerList(host, rows, o) {
      const az = rows.map(r => r.name).sort((a, b) => a.localeCompare(b)), parts = o.parts;
      /* a thermometer beside each part: the player's percentile for it in the position, in that percentile's colour */
      const pools = {}, pool = g => pools[g] || (pools[g] = LEAGUE.filter(q => q.grp === g));
      const statCells = r => parts.map(q => { const p = pctRank(pool(r.grp), r, q.get, q.low), t = qTier(p), v = q.show(q.get(r));
        const tip = tipBox(Object.assign(playerHead(r), { hero: tipHero(v, { t, p }, q.title + ' &middot; in ' + esc(r.grp)), scale: tipBar(p, t) }));
        return '<td class="st">' + numBar(v, p / 100, { shape: 'thermometer', colour: t.bg, tip }) + '</td>'; }).join('');
      const tr = (r, i) => { const p = o.pct(r), t = qTier(p);
        return '<tr' + (o.mine && r.club ? ' class="mine"' : '') + ' data-i="' + i + '" data-name="' + az.indexOf(r.name) + '" data-pct="' + p + '" data-adj="' + o.adj(r) + '" data-raw="' + o.raw(r) + '"' + parts.map((q, i) => ' data-s' + i + '="' + q.get(r) + '"').join('') + '>' +
          '<td class="nm"><b>' + esc(r.name) + (r.low ? '&nbsp;*' : '') + '</b><small>' + esc(r.pos) + (o.team ? ' &middot; ' + esc(r.team) : '') + ' &middot; ' + f0(r.min) + ' min</small></td>' +
          statCells(r) + '<td class="tv">' + tierRow({ t, p }, s2(o.adj(r)), esc(r.grp)) + '</td><td class="raw">' + numWell(s2(o.raw(r))) + '</td></tr>'; };
      /* two tables with the same column widths: the headings sit outside the scrolling box, so a row can never pass behind them, however fast it is scrolled */
      const th = (cls, key, label, first) => '<th class="' + cls + '">' + (key ? sortKey(key, label, first) : '') + '</th>', two = (l, s) => '<span class="lg">' + l + '</span><span class="sm">' + s + '</span>';
      host.innerHTML = '<table class="table ptb"><thead><tr>' + th('nm', 'name', 'Player', 1) + parts.map((q, i) => '<th class="st" data-htip="' + esc(tipBox({ note: q.title })) + '">' + sortKey('s' + i, q.short ? two(q.head, q.short) : q.head, q.low ? 1 : -1) + '</th>').join('') + '<th class="tv">' + superHead('Position Group', sortKey('adj', two('Adjusted', 'Adj'), -1) + sortKey('pct', two('Percentile', 'Pct'), -1)) + '</th>' + th('raw', 'raw', 'Raw', -1) +
        '</tr></thead></table><div class="plist sc"><table class="table ptb"><tbody>' + rows.map(tr).join('') + '</tbody></table></div>';
      /* the narrow layouts come in one, three and five columns */
      /* more than five stats need a wide window to sit side by side; narrower, the two lists stand one above the other (css/79_breakdown.css) */
      host.classList.add('n' + (parts.length === 4 ? 5 : parts.length));
      if (parts.length > 5) host.closest('.page').classList.add('tallp');
      const head = host.firstElementChild, box = host.lastElementChild, body = box.firstElementChild;
      [...body.tBodies[0].rows].forEach(x => { x._row = rows[+x.dataset.i]; });
      tableSort({ tHead: head.tHead, tBodies: body.tBodies, querySelectorAll: q => head.querySelectorAll(q) }, 'adj', -1);
      /* rows fade out under the headings as well as at the foot */
      box.addEventListener('scroll', () => box.style.setProperty('--top', Math.min(14, box.scrollTop) + 'px'), { passive: true });
  }
  PAGE.detail = function (v, kind, key) {
      const M = teamModel(), { me, ord, rankText, qlarge, strip } = M, back = '<a class="button quaternary ph-back" href="#team">&lsaquo; Team Overview</a>';
      const CAT = { gs: ['Scoring', 'score', 'Goals scored.'], gc: ['Creating', 'create', 'xA + 0.025 × (progressive passes + dribbles), less 0.01 × possession lost.'], gp: ['Preventing', 'prevent', '0.01 × (possession wins + tackles) + 0.005 × (headers won + clearances + shots blocked), less 0.01 × headers lost.'], gg: ['Keeper', 'keeper', 'Expected goals prevented.'] };
      const summary = (title, val, rk, fn) => statTile({ title, value: teamValue(val), tier: qlarge(rk, fn), rank: rankText(fn), strip: strip(fn, 0, 24), wide: true });
      const small = (title, fn, go) => { const rk = ord(fn); return statTile({ title, value: teamValue(fn(me)), tier: qlarge(rk, fn), rank: rankText(fn), strip: strip(fn, 0, 24), link: go ? { go, text: 'Breakdown' } : null }); };
      const first = (title, sub, sum, tiles) => snapGroup(ph(title, sub, autoLegend(), back) + sum + '<div class="ovk4 n' + tiles.length + '">' + tiles.join('') + '</div>', 'ovs brk');
      const PG = '<div class="page" style="grid-template-rows:auto auto auto minmax(0,1fr);grid-template-columns:minmax(0,1fr)">';
      const tip = pg => { pg.addEventListener('mousemove', ev => { if (ev.target.closest && ev.target.closest('.chart')) return; const d = ev.target.closest && ev.target.closest('.sd'), r = ev.target.closest && ev.target.closest('.tier-value') && ev.target.closest('tr[data-i]');
          if (r) showTip(ev, playerBars(r._row, pg._k)); else if (d) showTip(ev, d.dataset.tip); else hideTip(); });
        pg.addEventListener('mouseleave', hideTip);
        pg.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('[data-go]'); if (l) location.hash = l.dataset.go; }); };
      if (kind === 'cat') {
        const c = CAT[key], k = key, subs = SUBS[k];
        const pool = r => k !== 'gg' || r.grp === 'GK';
        const RAW = { gs: 'score', gc: 'create', gp: 'prevent', gg: 'gk' };
        const ours = CLUB.filter(pool).sort((a, b) => b[k] - a[k]), all80 = LEAGUE.filter(pool).sort((a, b) => b[k] - a[k]), n80 = all80.filter(r => grpPct(r, k) >= 80).length, lead = all80.slice(0, Math.max(10, n80)), filled = lead.length > n80;
        v.innerHTML = PG + first(c[0] + ' Breakdown', c[2] + ' ' + teamSub(k === 'gg' ? TEAM_KEEPER_NOTE : ''),
            summary(c[0] + ' vs League Average', me[k], ord(t => t[k]), t => t[k]), subs.map(q => small(q[0] + (q[2] !== 1 ? '<i class="wt"> &times;' + q[2] + '</i>' : ''), t => t.wi[q[1]]))) +
          '<div class="ovb lists">' + card({ snap: 'full', title: esc(META.club) + ' Players', hint: 'Stats and totals per 90; Adjusted is above the position group\'s replacement level. Colours are percentiles in the position; * = under ' + f0(META.min_minutes) + ' minutes.', cls: 'dlist', body: '<div class="ptw" id="pl1"></div>' }) +
          card({ snap: 'full', title: 'Best in the League', hint: filled ? 'The top ' + lead.length + ' on this measure. Ours are the pressed-in rows.' : 'Everyone at or above the 80th percentile of their position. Ours are the pressed-in rows.', cls: 'dlist', body: '<div class="ptw" id="pl2"></div>' }) + '</div></div>';
        const list = { adj: r => r[k], pct: r => grpPct(r, k), raw: r => r[RAW[k]], parts: subs.map(q => ({ head: STAT_HEAD[q[1]], title: q[0] + ' per 90' + (q[2] !== 1 ? ', counts &times;' + q[2] : ''),
          get: r => r.inp[q[1]], low: NEG[q[1]], show: x => k === 'gg' ? s2(x) : x.toFixed(2) })) };
        playerList(v.querySelector('#pl1'), ours, list);
        playerList(v.querySelector('#pl2'), lead, Object.assign({ mine: true, team: true }, list));
        v.firstElementChild._k = k; tip(v.firstElementChild); return;
      }
      /* position group */
      const g = GROUPS.find(x => slug(x) === key);
      const fnG = t => t.groups[g], rkG = ord(fnG), comps = ['gs', 'gc', 'gp'].concat(g === 'GK' ? ['gg'] : []);
      const ours = CLUB.filter(r => r.grp === g).sort((a, b) => b.gar - a.gar), lead = LEAGUE.filter(r => r.grp === g).sort((a, b) => b.gar - a.gar);
      v.innerHTML = PG + first(g + ' Breakdown', teamSub(TEAM_GROUP_NOTE + (g === 'GK' ? TEAM_KEEPER_NOTE : '')),
          summary(g + ' vs League Average', fnG(me), rkG, fnG), comps.map(cc => small(CAT[cc][0], t => t.gc2[g][cc], 'cat-' + cc))) +
        '<div class="ovb lists">' + card({ snap: 'full', title: esc(META.club) + ' ' + g + ' Players', hint: 'Categories and Raw per 90; Adjusted is Goals Above Replacement. Colours are percentiles in the position; * = under ' + f0(META.min_minutes) + ' minutes.', cls: 'dlist', body: '<div class="ptw" id="pl1"></div>' }) +
        card({ snap: 'full', title: 'Best ' + g + ' Players in the League', hint: lead.length + ' players with ' + f0(META.min_minutes) + '+ minutes. Ours are the pressed-in rows.', cls: 'dlist', body: '<div class="ptw" id="pl2"></div>' }) + '</div></div>';
      /* the categories stand where a category page has its stats, before their total */
      const FIELD = { gs: ['score', 'Score'], gc: ['create', 'Create'], gp: ['prevent', 'Prev'], gg: ['gk', 'GK'] };
      const list = { adj: r => r.gar, pct: posPct, raw: r => d3.sum(comps, c => r[FIELD[c][0]]), parts: comps.map(c => ({ head: CAT[c][0], short: FIELD[c][1], title: CAT[c][0] + ' per 90, before replacement level',
        get: r => r[FIELD[c][0]], show: s2 })) };
      playerList(v.querySelector('#pl1'), ours, list);
      playerList(v.querySelector('#pl2'), lead, Object.assign({ mine: true, team: true }, list));
      tip(v.firstElementChild);
  };
/* 51_page_war.js: WAR Explanation: the two equations, how replacement level is picked, and the four categories with their weights. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  PAGE.war = function (v) {
      const CATS = [
        { name: 'Scoring', tag: 'Goals scored', parts: [['Goals', '1']],
          why: 'A goal is worth a whole goal, so every other weight is a fraction of it.' },
        { name: 'Creating', tag: 'Chances made and play moved forward', parts: [['Expected assists', '1.000'], ['Progressive passes', '0.025'], ['Dribbles', '0.025'], ['Possession lost', '&minus;0.010']],
          why: 'Expected assists measure the chance made; passes and dribbles are small steps towards one, and losing the ball undoes them.' },
        { name: 'Preventing', tag: 'Ball won, chances stopped', parts: [['Possessions won', '0.010'], ['Tackles', '0.010'], ['Headers won', '0.005'], ['Clearances', '0.005'], ['Shots blocked', '0.005'],
          ['Headers lost', '&minus;0.010']],
          why: 'Winning the ball and stopping shots count for; a lost header counts against in full.' },
        { name: 'Keeper', tag: 'Goalkeepers only', parts: [['Expected goals prevented', '1']],
          why: 'Goals conceded against the goals the shots should have scored.' }
      ];
      const box = c => '<div class="card wxk"><h2>' + c.name + '</h2><p class="wxg">' + c.tag + '</p><table class="table"><tbody>' +
        c.parts.map(q => '<tr><td>' + numWell('&times;' + q[1]) + '</td><td>' + q[0] + '</td></tr>').join('') + '</tbody></table><p class="wxf">' + c.why + '</p></div>';
      const term = (n, sub, res) => '<div class="wxt' + (res ? ' res' : ' well') + '"><b>' + n + '</b><small>' + sub + '</small></div>', op = o => '<i class="wxo">' + o + '</i>';
      const brace = '<svg class="wxbr" viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 1.5 Q12 1.5 12 16 V36 Q12 50 22.5 50 Q12 50 12 64 V84 Q12 98.5 2 98.5" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
      /* how the level was picked, read from what the build did for each position group */
      const groups = Object.keys(META.repl), byQuarter = g => /quarter/.test(META.repl[g].window);
      const windowed = groups.filter(g => !byQuarter(g) && META.repl[g].n), quarter = groups.filter(byQuarter);
      const how = '<p class="wxn"><b>How replacement level is picked:</b> ' +
        (windowed.length ? 'the average contribution of the players in the position group with ' + META.repl[windowed[0]].window +
          (/pro-rated/.test(META.repl[windowed[0]].method) ? ' (from 450 minutes of a full season, pro-rated, up to one third of the minutes available)' : '') + '. A group with too few of them takes' : 'each position group takes') +
        ' the lowest quarter of its rated players by total' + (quarter.length ? ' (now: ' + quarter.join(', ') + ')' : '') + '. ' +
        'They are picked by minutes played, not by how well they played: when they do about as well as the regulars, the level is high and most regulars show below zero. Percentiles within a position do not change.</p>';
      v.innerHTML = '<div class="page slide wxp">' + ph('WAR Explanation', 'A player\'s contribution is the sum of four categories, each weighted by how much a goal is worth, per 90 minutes; Value for Money then sets it against the wage') +
        '<div class="wxe"><div class="card wxq"><div class="wxl">' + term('Goals Above Replacement', 'per 90, from the equation below') + op('&minus;') + term('League Average', s2(V_MG) + ' per 90, players with a wage') + op('&minus;') +
        term('Wage Cost', '(wage &minus; ' + kfmt(V_MW * 10000) + ' average) &times; ' + V_RATE.toFixed(3) + ' goals per 90 for each $10K') + op('=') +
        term('Value for Money', 'per 90; subtracted, not divided, so the wage always counts against', true) + '</div></div>' +
        '<div class="card wxq"><div class="wxl"><div class="wxbk"><span>Scoring</span><span>Creating</span><span>Preventing</span><span>Keeper<small>goalkeepers only</small></span></div>' + brace +
        term('Contribution', 'total of the four, per 90 minutes') + op('&minus;') + term('Replacement Level', 'average of replacement-level players in the same position group') +
        op('=') + term('Goals Above Replacement', 'per 90; &times; minutes &divide; 90 for the total', true) + '</div>' + how + '</div></div>' +
        '<div class="wxc">' + CATS.map(box).join('') + '</div>' +
        '<div class="credit">Formula and weights from <a href="https://www.youtube.com/@mustermannfm" target="_blank" rel="noopener noreferrer">MustermannFM</a>\'s WAR series on YouTube. He sets the rates for each league; this site uses one set. The series has not converted to wins so far, so this site follows the source and stays in goals.</div></div>';
  };
/* 52_page_overview.js: Pages: Squad, Ranked Bars, Percentile Grid, pair pages. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.overview = function (v) {
      /* Squad breakdown: every club player with minutes, one row each, sortable. Percentiles are within the player's own position group. */
      const rows = CLUB.slice().sort((a, b) => b.gar - a.gar), K4 = ['gs', 'gc', 'gp', 'gg'];
      /* column heading, then the short one for a narrow table */
      const KN = { gs: ['Scoring', 'Score'], gc: ['Creating', 'Create'], gp: ['Preventing', 'Prev'], gg: ['Keeper', 'GK'] };
      rows.forEach(r => { r._pg = posPct(r); K4.forEach(c => { r['_p' + c] = r.grp !== 'GK' && c === 'gg' ? null : grpPct(r, c); }); r._wage = r.wlo == null ? null : (r.wlo + r.whi) / 2; });
      const kf = x => '$' + d3.format(',.0f')(x / 1000) + 'K', wageTxt = r => r.whi !== r.wlo ? kf(r.wlo) + ' to ' + kf(r.whi) : kf(r.wlo);
      const wk = vfm, wpc = vfmPct;
      /* a player on no wage is the best value there is: above every paid one, best Above Replacement first [user] */
      const wkSort = r => wk(r) == null ? 1e6 + r.gar : wk(r);
      let key = 'gar', dir = -1, cur = rows;
      const st = { view: 'sum', ord: 'all' }, pst = { key: 'gar', dir: -1 };
      const fb = filterBar(st, [{ k: 'view', label: 'Show', opts: [['sum', 'Summary'], ['cat', 'Categories']] , phone: 'up' }, { k: 'ord', label: 'Order', opts: [['all', 'All Together'], ['grp', 'By Position']], phone: 'up' }]);
      v.innerHTML = cardPage('Squad', 'Every ' + esc(META.club) + ' player with minutes. Colours are percentiles within the position; * = under ' + f0(META.min_minutes) + ' minutes.', [{ snap: 'page', filters: fb.html, rotate: 'it all at once', cls: 'fill tgrid sqd', body: '<div class="sqh"></div>' }]);
      const host = v.querySelector('.sqh');
      let nar = false;
      const wide$ = r => { const w = wk(r); return tierTd(w == null ? null : wpc(r), s2(w), 'ww', ''); };
      const PC = { sum: [['pg', 'Percentile', r => tierTd(r._pg, Math.round(r._pg), 'gar', ''), r => r._pg], ['gar', 'Above Repl.', r => numTd(s2(r.gar)), r => r.gar], ['wage', 'Wage', r => numTd(r._wage == null ? null : kf(r._wage)), r => r._wage], ['ww', 'Value', wide$, wkSort]],
        cat: K4.map(c => [c, { gs: 'Score', gc: 'Create', gp: 'Prevent', gg: 'Keeper' }[c], r => tierTd(r['_p' + c], s2(r[c]), c, ''), r => r['_p' + c] == null ? null : r[c]]) };
      let box = null;
      const drawPhone = () => { cur = phoneTable(box, { rows,name: r => [esc(r.name) + (r.low ? ' *' : ''), esc(r.pos) + ' &middot; ' + f0(r.min) + ' min'], cols: PC[st.view], st: pst, redraw: drawPhone, order: GROUPS.slice().reverse(), color: grpColor, group: st.ord === 'grp' ? r => r.grp : null }); };
      /* the wide table, as Team Bars does it: the net figure as a from-the-middle bar, each category a number with a small bar under it, on one scale for the four */
      const az = rows.map(r => r.name).sort((a, b) => a.localeCompare(b));
      const scale = vals => { const m = (Math.max(0, ...vals.map(Math.abs)) || 0.1) * 1.04; return d3.scaleLinear().domain([-m, m]).range([0, 100]); };
      const net = scale(rows.map(r => r.gar)), parts = scale(rows.flatMap(r => K4.filter(c => r['_p' + c] != null).map(c => r[c])));
      const two = (l, s) => '<span class="lg">' + l + '</span><span class="sm">' + s + '</span>';
      const catCell = (r, c) => r['_p' + c] == null ? '<td class="st">&ndash;</td>' : '<td class="st" data-tt="' + c + '"><span class="sqv">' + numWell(s2(r[c])) + teamBar(parts, r[c], qTier(r['_p' + c]), '') + '</span></td>';
      const tr = (r, i) => { const t = qTier(r._pg), w = wk(r), wt = w == null ? null : qTier(wpc(r));
        return '<tr data-i="' + i + '" data-name="' + az.indexOf(r.name) + '" data-min="' + r.min + '" data-grp="' + GROUPS.indexOf(r.grp) + '" data-adj="' + r.gar + '" data-pct="' + r._pg + '"' +
          K4.map(c => r['_p' + c] == null ? '' : ' data-' + c + '="' + r[c] + '"').join('') + (r._wage == null ? '' : ' data-wage="' + r._wage + '"') + ' data-ww="' + wkSort(r) + '">' +
          '<td class="nm"><b>' + esc(r.name) + (r.low ? '&nbsp;*' : '') + '</b><small>' + esc(r.pos) + ' &middot; ' + f0(r.min) + ' min</small></td>' +
          '<td class="tv" data-tt="gar">' + tierRow({ t, p: r._pg }, s2(r.gar), esc(r.grp)) + '</td>' +
          '<td class="bars" data-tt="gar">' + teamBar(net, r.gar, t, ' thick') + '</td>' +
          K4.map(c => catCell(r, c)).join('') +
          '<td class="wg">' + (r.wlo == null ? '&ndash;' : numWell(wageTxt(r))) + '</td>' +
          '<td class="vm">' + (w == null ? '&ndash;' : '<span class="value in-well tiered" data-tt="ww" style="--tier:' + wt.bg + ';--tier-ink:' + wt.fg + '">' + s2(w) + '</span>') + '</td></tr>'; };
      const drawWide = () => {
        cur = rows;
        const th = (cls, inner) => '<th class="' + cls + '">' + inner + '</th>';
        /* two tables with the same column widths: the headings sit outside the scrolling box */
        box.innerHTML = '<table class="table ptb"><thead><tr>' + th('nm', sortKey('name', 'Player', 1) + sortKey('min', two('Minutes', 'Min'), -1)) +
          th('tv', superHead('Position Group', sortKey('grp', 'Pos', -1) + sortKey('adj', two('Adjusted', 'Adj'), -1) + sortKey('pct', 'Pct', -1))) + th('bars', two('Above Replacement per 90', 'Above Repl.')) +
          K4.map(c => th('st', sortKey(c, two(KN[c][0], KN[c][1]), -1))).join('') + th('wg', sortKey('wage', two('Wage p/a', 'Wage'), -1)) + th('vm', sortKey('ww', two('Value for Money', 'Value'), -1)) +
          '</tr></thead></table><div class="plist sc"><table class="table ptb"><tbody>' + rows.map(tr).join('') + '</tbody></table></div>';
        const head = box.firstElementChild, list = box.lastElementChild, body = list.firstElementChild;
        tableSort({ tHead: head.tHead, tBodies: body.tBodies, querySelectorAll: q => head.querySelectorAll(q) }, key, dir, (k, d) => { key = k; dir = d; });
        list.addEventListener('scroll', () => list.style.setProperty('--top', Math.min(14, list.scrollTop) + 'px'), { passive: true });
      };
      /* each layout draws into a box of its own: only the phone's list is itself the scrolling box */
      const draw = () => { host.innerHTML = '<div class="' + (nar ? 'sqs sc' : 'ptw sqt') + '"></div>'; box = host.firstElementChild; if (nar) drawPhone(); else drawWide(); };
      host.addEventListener('mousemove', ev => { const el = ev.target.closest && ev.target.closest('[data-tt]'); if (!el) { hideTip(); return; } const r = cur[+el.closest('tr').dataset.i], t = el.dataset.tt;
        showTip(ev, t === 'gar' ? playerBars(r, null) : t === 'ww' ? wageTip(r) : playerBars(r, t)); });
      host.addEventListener('mouseleave', hideTip);
      fb.bind(v, () => { if (st.view === 'cat' && !K4.includes(pst.key) && pst.key !== 'name') pst.key = 'gs'; if (st.view === 'sum' && K4.includes(pst.key)) pst.key = 'gar'; draw(); });
      let w0 = 0; const fit = el => { if (el.clientWidth === w0) return; w0 = el.clientWidth; nar = cardW(el) <= 620; draw(); }; fit(host); mount(host, fit);
  };
  PAGE.rankings = function (v) {
      const st = { ord: 'grp' }, fb = filterBar(st, [{ k: 'ord', label: 'Order', opts: [['grp', 'By Position'], ['all', 'All Together']] }]);
      v.innerHTML = cardPage('Ranked Bars', 'Goals Above Replacement per 90 for every ' + esc(META.club) + ' player, best first. Right is better; * = under ' + f0(META.min_minutes) + ' minutes.', [{ snap: 'page', filters: fb.html, legend: compLegend(CLUB), cls: 'fill', body: '<div class="chart"></div>' }]);
      const ch = v.querySelector('.chart'), draw = el => divBars(el, st.ord === 'grp' ? CLUB : CLUB.slice().sort((a, b) => b.gar - a.gar), st.ord === 'grp');
      fb.bind(v, () => draw(ch)); mount(ch, draw);
  };
  PAGE.grid = function (v) {
      /* Percentile grid: every club player against league players of the same position group, on each category and each input of the formula. */
      const rows = CLUB.slice(), BLOCKS = [
        { id: 'gs', n: 'Scoring', ins: [['score', 'Goals']] },
        { id: 'gc', n: 'Creating', ins: [['xa', 'Expected assists'], ['pr', 'Progressive passes'], ['drb', 'Dribbles'], ['pl', 'Possession lost']] },
        { id: 'gp', n: 'Preventing', ins: INPUTS.slice(5) },
        { id: 'gg', n: 'Keeper', ins: [['xgp', 'Expected goals prevented']] }];
      const applies = (r, k) => k === 'xgp' ? r.grp === 'GK' : r.grp !== 'GK';
      rows.forEach(r => { r._pg = posPct(r); BLOCKS.forEach(b => { r['_c' + b.id] = r.grp !== 'GK' && b.id === 'gg' ? null : grpPct(r, b.id); }); });
      const val = (r, key) => { const [t, k] = key.split(':'); if (t === 'c') return r['_c' + k]; if (t === 'i') return applies(r, k) && r.ip && r.ip[k] != null ? r.ip[k] : null; return null; };
      const chip = (r, pc, txt, tt, cls) => tierTd(pc, txt, tt, cls);
      let key = 'grp', dir = -1, cur = rows, tight = false;
      const st = { view: 'all', ord: 'grp' }, pst = { key: 'pg', dir: -1 };
      const fb = filterBar(st, [{ k: 'view', label: 'Show', opts: [['all', 'All Categories']].concat(BLOCKS.map(b => [b.id, b.n + ' in Detail'])), phone: 'up' }, { k: 'ord', label: 'Order', opts: [['grp', 'By Position'], ['all', 'All Together']], phone: 'up' }]);
      v.innerHTML = cardPage('Percentile Grid', 'Every ' + esc(META.club) + ' player against league players in the same position. Choose a heading to sort, or a cell for the numbers.', [{ snap: 'page', filters: fb.html, legend: rampStrip(), rotate: 'every column', cls: 'fill tgrid', body: '<div class="sqs sc"></div>' }]);
      const host = v.querySelector('.sqs');
      let nar = false; const pcTd = (r, k) => { const p = val(r, k); return tierTd(p, Math.round(p || 0), k, ''); };
      const drawPhone = () => { const cols = st.view === 'all' ? [['pg', 'Overall', r => tierTd(r._pg, Math.round(r._pg), 'gar', ''), r => r._pg]].concat(BLOCKS.map(b => ['c:' + b.id, { gs: 'Score', gc: 'Create', gp: 'Prevent', gg: 'Keeper' }[b.id], r => pcTd(r, 'c:' + b.id), r => val(r, 'c:' + b.id)]))
          : BLOCKS.filter(b => b.id === st.view).flatMap(b => [['c:' + b.id, 'Overall', r => pcTd(r, 'c:' + b.id), r => val(r, 'c:' + b.id)]].concat(b.ins.map(q => ['i:' + q[0], INSHORT[q[0]], r => pcTd(r, 'i:' + q[0]), r => val(r, 'i:' + q[0])])));
        cur = phoneTable(host, { rows, name: r => [esc(r.name) + (r.low ? ' *' : ''), esc(r.pos) + ' &middot; ' + f0(r.min) + ' min'], cols, lead: st.view === 'gp' ? 0.29 : 0.33, st: pst, redraw: drawPhone, order: GROUPS.slice().reverse(), color: grpColor, group: st.ord === 'grp' ? r => r.grp : null }); };
      const draw = () => { if (nar) { drawPhone(); return; }
        const cmp = (x, y) => {
          if (key === 'name') return dir * x.name.localeCompare(y.name);
          if (key === 'min') return dir * (x.min - y.min);
          if (key === 'grp') return dir * (GROUPS.indexOf(x.grp) - GROUPS.indexOf(y.grp)) || y.gar - x.gar;
          if (key === 'pg') return dir * (x._pg - y._pg);
          const a = val(x, key), b = val(y, key); if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1; return dir * (a - b) || y.gar - x.gar; };
        const rs = cur = rows.slice().sort(cmp);
        const ar = k => k === key ? (dir < 0 ? ' \u25BC' : ' \u25B2') : '', on = k => k === key ? 'on' : '';
        const sp = (k, t) => '<span data-k="' + k + '" class="' + on(k) + '">' + t + ar(k) + '</span>';
        const th = (k, t, c) => '<th data-k="' + k + '" class="' + (c || '') + ' ' + on(k) + '">' + t + ar(k) + '</th>';
        let h1 = '<tr><th rowspan="2" class="two l">' + sp('name', 'Player') + '<span class="sep">/</span>' + sp('min', 'Minutes') + '</th><th rowspan="2" class="two">' + sp('grp', 'Position') + '<span class="sep">/</span>' + sp('pg', 'Percentile') + '</th>', h2 = '<tr>';
        BLOCKS.forEach(b => { h1 += '<th colspan="' + (b.ins.length + 1) + '" class="gh gb" style="--gc:' + T.palette[{ gs: 'score', gc: 'create', gp: 'prevent', gg: 'keeper' }[b.id]] + '">' + b.n + '</th>'; h2 += th('c:' + b.id, tight ? 'All' : 'Overall', 'gb') + b.ins.map(q => th('i:' + q[0], tight ? INSHORT[q[0]] : q[1])).join(''); });
        h1 += '</tr>'; h2 += '</tr>';
        let prev = null;
        host.innerHTML = '<table class="sq sq2 numt evg pgrid"><thead>' + h1 + h2 + '</thead><tbody>' + rs.map((r, i) => { const pt = qTier(r._pg), sep = key === 'grp' && prev !== r.grp; prev = r.grp;
          return (sep ? '<tr class="ghead"><td colspan="' + (2 + BLOCKS.length + d3.sum(BLOCKS, b => b.ins.length)) + '" style="--gc:' + grpColor(r.grp) + '"><b>' + esc(r.grp) + '</b><span>' + rs.filter(q => q.grp === r.grp).length + ' players</span></td></tr>' : '') + '<tr data-i="' + i + '"><td class="l"><span class="pn">' + esc(r.name) + (r.low ? ' *' : '') + '<small>' + esc(r.pos) + ' &middot; ' + f0(r.min) + ' min</small></span></td>' +
            '<td class="sqn fill" data-tt="gar" style="background:' + pt.bg + ';color:' + pt.fg + '"><b>' + nthP(r._pg) + '</b><small>in ' + esc(r.grp) + '</small></td>' +
            BLOCKS.map(b => chip(r, r['_c' + b.id], Math.round(r['_c' + b.id] || 0), 'c:' + b.id, 'gb') + b.ins.map(q => { const pc = val(r, 'i:' + q[0]); return chip(r, pc, Math.round(pc || 0), 'i:' + q[0], ''); }).join('')).join('') + '</tr>'; }).join('') + '</tbody></table>';
        evenCols(host.firstElementChild, [host.clientWidth < 900 ? 128 : 185, host.clientWidth < 900 ? 70 : 112], BLOCKS.flatMap(b => [GRPCOL(b.id)].concat(b.ins.map(() => false))), 28);
        host.querySelectorAll('[data-k]').forEach(e => e.addEventListener('click', () => { const k = e.dataset.k; if (key === k) dir = -dir; else { key = k; dir = k === 'name' ? 1 : -1; } draw(); }));
      };
      host.addEventListener('mousemove', ev => { const el = ev.target.closest && ev.target.closest('[data-tt]'); if (!el) { hideTip(); return; } const r = cur[+el.closest('tr').dataset.i], t = el.dataset.tt;
        showTip(ev, t === 'gar' ? playerBars(r, null) : t.startsWith('c:') ? playerBars(r, t.slice(2)) : inputTip(r, t.slice(2))); });
      host.addEventListener('mouseleave', hideTip);
      fb.bind(v, () => { pst.key = st.view === 'all' ? 'pg' : 'c:' + st.view; pst.dir = -1; draw(); });
      let wide = 0; const fit = el => { if (el.clientWidth === wide) return; wide = el.clientWidth; nar = cardW(el) <= 620; tight = wide < 1250; draw(); }; fit(host); mount(host, fit);
  };
  PAGE.compare = function (v) { pairPage(v, 'gc', 'gs'); };
  PAGE.prevscore = function (v) { pairPage(v, 'gp', 'gs'); };
  PAGE.midfield = function (v) { pairPage(v, 'gc', 'gp'); };
/* 53_tactic_roles.js: the roles FM27 allows at each position, per phase, in the game's dropdown order.
   Source: football-knowledge/roles/base_list.json (user's in-game dropdowns, 2026-12-12). The full names are the game's.
   Codes are short labels for the pitch; CHF, CHM, WFD, IW, W, MPM, WB, NCB, BGK, PFB, SCB, CCB, WCM, PCM, TW and CFD are the game's own
   (roles/role_codes.md), the rest are this site's abbreviations. */
  const R = (code, name) => [code, name];
  const ROLE_SETS = {
    GK: { ip: [R('GK', 'Goalkeeper'), R('BGK', 'Ball-Playing Goalkeeper'), R('NGK', 'No-Nonsense Goalkeeper')],
      oop: [R('GK', 'Goalkeeper'), R('SK', 'Sweeper Keeper'), R('LGK', 'Line-Holding Goalkeeper')] },
    'D(C)': { ip: [R('CB', 'Centre-Back'), R('ACB', 'Advanced Centre-Back'), R('BCB', 'Ball-Playing Centre-Back'), R('NCB', 'No-Nonsense Centre-Back'),
      R('WCB', 'Wide Centre-Back'), R('OCB', 'Overlapping Centre-Back')],
      oop: [R('CB', 'Centre-Back'), R('SCB', 'Stopping Centre-Back'), R('CCB', 'Covering Centre-Back'), R('WCB', 'Wide Centre-Back'),
        R('SWCB', 'Stopping Wide Centre-Back'), R('CWCB', 'Covering Wide Centre-Back')] },
    'D(L/R)': { ip: [R('FB', 'Full-Back'), R('WB', 'Wing-Back'), R('IWB', 'Inside Wing-Back'), R('IFB', 'Inside Full-Back'), R('PWB', 'Playmaking Wing-Back')],
      oop: [R('FB', 'Full-Back'), R('PFB', 'Pressing Full-Back'), R('HFB', 'Holding Full-Back')] },
    'WB(L/R)': { ip: [R('WB', 'Wing-Back'), R('AWB', 'Advanced Wing-Back'), R('IWB', 'Inside Wing-Back'), R('PWB', 'Playmaking Wing-Back')],
      oop: [R('WB', 'Wing-Back'), R('PRWB', 'Pressing Wing-Back'), R('HWB', 'Holding Wing-Back')] },
    DM: { ip: [R('DM', 'Defensive Midfielder'), R('DLP', 'Deep-Lying Playmaker'), R('BBM', 'Box-To-Box Midfielder'), R('HB', 'Half Back'), R('BBP', 'Box-To-Box Playmaker')],
      oop: [R('DM', 'Defensive Midfielder'), R('DDM', 'Dropping Defensive Midfielder'), R('PDM', 'Pressing Defensive Midfielder'),
        R('SDM', 'Screening Defensive Midfielder'), R('WDM', 'Wide Covering Defensive Midfielder')] },
    'M(C)': { ip: [R('CM', 'Central Midfielder'), R('AM', 'Attacking Midfielder'), R('AP', 'Advanced Playmaker'), R('WMC', 'Wide Central Midfielder'),
      R('CHM', 'Channel Midfielder'), R('MPM', 'Midfield Playmaker')],
      oop: [R('CM', 'Central Midfielder'), R('PCM', 'Pressing Central Midfielder'), R('SCM', 'Screening Central Midfielder'), R('WCM', 'Wide Covering Central Midfielder')] },
    'M(L/R)': { ip: [R('WMF', 'Wide Midfielder'), R('W', 'Winger'), R('PW', 'Playmaking Winger'), R('IW', 'Inside Winger')],
      oop: [R('WMF', 'Wide Midfielder'), R('TWM', 'Tracking Wide Midfielder'), R('WOM', 'Wide Outlet Wide Midfielder')] },
    'AM(C)': { ip: [R('AM', 'Attacking Midfielder'), R('AP', 'Advanced Playmaker'), R('FR', 'Free Role'), R('SS', 'Second Striker'), R('CHM', 'Channel Midfielder')],
      oop: [R('AM', 'Attacking Midfielder'), R('TAM', 'Tracking Attacking Midfielder'), R('OAM', 'Central Outlet Attacking Midfielder'),
        R('SOAM', 'Splitting Outlet Attacking Midfielder')] },
    'AM(L/R)': { ip: [R('W', 'Winger'), R('IF', 'Inside Forward'), R('PW', 'Playmaking Winger'), R('WFD', 'Wide Forward'), R('IW', 'Inside Winger')],
      oop: [R('W', 'Winger'), R('TW', 'Tracking Winger'), R('IOW', 'Inside Outlet Winger'), R('WOW', 'Wide Outlet Winger')] },
    ST: { ip: [R('DLF', 'Deep-Lying Forward'), R('CF', 'Centre Forward'), R('TF', 'Target Forward'), R('P', 'Poacher'), R('CHF', 'Channel Forward'), R('F9', 'False Nine')],
      oop: [R('CFD', 'Centre Forward'), R('TCF', 'Tracking Centre Forward'), R('COF', 'Central Outlet Centre Forward'), R('SOF', 'Splitting Outlet Centre Forward')] }
  };
  /* Which role set a pitch position uses. */
  const roleSetOf = code => code === 'GK' ? 'GK' : /^D[LR]$/.test(code) ? 'D(L/R)' : /^DC/.test(code) ? 'D(C)' : /^WB/.test(code) ? 'WB(L/R)'
    : /^DM/.test(code) ? 'DM' : /^M[LR]$/.test(code) ? 'M(L/R)' : /^MC/.test(code) ? 'M(C)' : /^AM[LR]$/.test(code) ? 'AM(L/R)'
    : /^AMC/.test(code) ? 'AM(C)' : 'ST';
  const rolesFor = (code, phase) => ROLE_SETS[roleSetOf(code)][phase];
  const roleAllowed = (code, phase, role) => rolesFor(code, phase).some(([c]) => c === role);
  const roleName = (code, phase, role) => (rolesFor(code, phase).find(([c]) => c === role) || [])[1];
  /* Short notes on what each role does, by phase and the game's full name. Source: the Idea column of football-knowledge/roles/*.md. */
  const ROLE_NOTES = {
    ip: {
      "Centre-Back": "Balanced default",
      "Advanced Centre-Back": "Steps into a DM-type spot in build-up",
      "Ball-Playing Centre-Back": "Line-breaking passes, carries forward",
      "No-Nonsense Centre-Back": "Clears danger, no risky passes",
      "Wide Centre-Back": "Width and recycling, outer CB of a back three",
      "Overlapping Centre-Back": "Overlaps into wide areas",
      "Full-Back": "Balanced; supports attack with overlaps",
      "Wing-Back": "Covers the whole flank, overlaps",
      "Inside Wing-Back": "Moves centrally to support passing",
      "Inside Full-Back": "Tucks in next to the CBs in build-up",
      "Playmaking Wing-Back": "Passing hub from wide; through balls and crosses",
      "Advanced Wing-Back": "Stays high and wide from the start",
      "Defensive Midfielder": "Shields the back line, passes simply",
      "Deep-Lying Playmaker": "Starts attacks from deep with precise passing",
      "Box-To-Box Midfielder": "Covers the whole pitch, arrives late in attack",
      "Half Back": "Drops between the centre-backs in build-up",
      "Box-To-Box Playmaker": "Creative box-to-box; drops deep then pushes on",
      "Central Midfielder": "Balanced; supports defence and attack",
      "Attacking Midfielder": "Works between the lines, finds space role)",
      "Advanced Playmaker": "Creates in high central areas role)",
      "Wide Central Midfielder": "Works wide in a midfield trio, helps build-up",
      "Channel Midfielder": "Underlapping runs into the wide channels",
      "Midfield Playmaker": "Creative link, dictates tempo",
      "Wide Midfielder": "Plays deeper in a flat midfield, delivers crosses",
      "Winger": "Stretches play, beats the full-back, crosses",
      "Playmaking Winger": "Starts wide, drifts inside to create",
      "Inside Winger": "Moves into central areas",
      "Free Role": "Roams creatively, disrupts shape",
      "Second Striker": "Runs in from deep to score",
      "Inside Forward": "Cuts inside to attack central space and score",
      "Wide Forward": "Wide attacker making runs into the box",
      "Deep-Lying Forward": "Links midfield and attack, holds up and distributes",
      "Centre Forward": "Classic No. 9, leads the line",
      "Target Forward": "Physical presence and aerial threat",
      "Poacher": "Stays central, lives on the last defender",
      "Channel Forward": "High-energy runner into the wide channels",
      "False Nine": "Drops deep, creates space and chances",
      "Goalkeeper": "Balanced; distribution follows team strategy",
      "Ball-Playing Goalkeeper": "Joins build-up like an outfield player",
      "No-Nonsense Goalkeeper": "Safety first, avoids risky distribution",
    },
    oop: {
      "Centre-Back": "Balanced, wins the ball",
      "Stopping Centre-Back": "Steps out early to challenge",
      "Covering Centre-Back": "Holds the line, covers behind",
      "Wide Centre-Back": "Outer CB, balanced",
      "Stopping Wide Centre-Back": "Outer CB, aggressive, steps out",
      "Covering Wide Centre-Back": "Outer CB, cautious, covers",
      "Full-Back": "Balanced",
      "Pressing Full-Back": "Steps up to press wide players high",
      "Holding Full-Back": "Stays deeper while the team presses",
      "Wing-Back": "Balanced",
      "Pressing Wing-Back": "Presses wide players high up the pitch",
      "Holding Wing-Back": "Stays deeper while the team presses",
      "Defensive Midfielder": "Balanced screen",
      "Dropping Defensive Midfielder": "Drops into the back line under pressure",
      "Pressing Defensive Midfielder": "Steps forward to press high",
      "Screening Defensive Midfielder": "Holds the central zone, cuts passing lanes",
      "Wide Covering Defensive Midfielder": "Shifts wide to cover the full-backs",
      "Central Midfielder": "Balanced",
      "Pressing Central Midfielder": "Steps up to press high",
      "Screening Central Midfielder": "Blocks the central zone, cuts passing lanes",
      "Wide Covering Central Midfielder": "Shifts wide to protect the flank",
      "Wide Midfielder": "Balanced",
      "Tracking Wide Midfielder": "Drops deep to defend, tracks the full-back",
      "Wide Outlet Wide Midfielder": "Stays high as a counter-attack outlet, little defending",
      "Attacking Midfielder": "Balanced",
      "Tracking Attacking Midfielder": "Drops deep to help defend",
      "Central Outlet Attacking Midfielder": "Stays high centrally as an outlet, little defending",
      "Splitting Outlet Attacking Midfielder": "Stays high and goes wide on counters",
      "Winger": "Balanced",
      "Tracking Winger": "Drops deep for defensive cover",
      "Inside Outlet Winger": "Stays high, moves inside on counters, little defending",
      "Wide Outlet Winger": "Stays high and wide as an outlet, no defending",
      "Centre Forward": "Balanced",
      "Tracking Centre Forward": "Drops deep to help defend",
      "Central Outlet Centre Forward": "Stays high centrally as an outlet, little defending",
      "Splitting Outlet Centre Forward": "Stays high and drifts wide on counters",
      "Goalkeeper": "Protects the goal, makes saves",
      "Sweeper Keeper": "Comes off the line to intercept",
      "Line-Holding Goalkeeper": "Stays in the box, on the line",
    },
  };
  const roleNote = (code, phase, role) => ROLE_NOTES[phase][roleName(code, phase, role)] || '';
/* 53_squad_tactic.js: Positions, the pitch drawing and the saved tactic shape (positions and roles in both phases; never players). */
  const POSITIONS = {
    GK: ['Goalkeeper', 'GK', 50, 92],
    DL: ['Left-back', 'FB/WB', 12, 77], DCL: ['Left centre-back', 'CB', 33, 77],
    DC: ['Centre-back', 'CB', 50, 77], DCR: ['Right centre-back', 'CB', 67, 77],
    DR: ['Right-back', 'FB/WB', 88, 77], WBL: ['Left wing-back', 'FB/WB', 12, 63], WBR: ['Right wing-back', 'FB/WB', 88, 63],
    DMCL: ['Left defensive midfield', 'CM/DM', 33, 62], DM: ['Defensive midfield', 'CM/DM', 50, 62],
    DMCR: ['Right defensive midfield', 'CM/DM', 67, 62],
    ML: ['Left midfield', 'Wide/AM', 12, 49], MCL: ['Left central midfield', 'CM/DM', 33, 49],
    MC: ['Central midfield', 'CM/DM', 50, 49], MCR: ['Right central midfield', 'CM/DM', 67, 49], MR: ['Right midfield', 'Wide/AM', 88, 49],
    AML: ['Left attacking midfield', 'Wide/AM', 12, 33], AMCL: ['Left central attacking midfield', 'Wide/AM', 32, 33],
    AMC: ['Attacking midfield', 'Wide/AM', 50, 33], AMCR: ['Right central attacking midfield', 'Wide/AM', 68, 33],
    AMR: ['Right attacking midfield', 'Wide/AM', 88, 33],
    STL: ['Left striker', 'ST', 32, 14], ST: ['Striker', 'ST', 50, 14], STR: ['Right striker', 'ST', 68, 14]
  };
  const positionGroup = code => POSITIONS[code]?.[1];
  const phaseNames = { ip: 'In Possession', oop: 'Out of Possession' };
  const playerDisplayName = name => {
    const parts = name.trim().split(/\s+/);
    let surname = parts.length - 1;
    if (surname > 1 && /^(?:jr\.?|sr\.?|ii|iii|iv)$/i.test(parts[surname])) surname--;
    while (surname > 1 && /^(?:da|de|del|den|der|di|dos|du|la|van|von)$/i.test(parts[surname - 1])) surname--;
    return surname ? parts.slice(surname).join(' ') + ', ' + parts.slice(0, surname).join(' ') : name;
  };
  const surnameOf = name => playerDisplayName(name).split(',')[0];
  const pitchPoint = code => {
    const [, g, x, y] = POSITIONS[code];
    return '--x:' + x + '%;--y:' + y + '%;--position-color:' + grpColor(g);
  };
  const pitchLines = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" class="sppitch-lines">' +
    '<path d="M2 2H98V98H2Z M2 50H98 M24 2V16H76V2 M24 98V84H76V98 M39 2V7H61V2 M39 98V93H61V98"/>' +
    '<ellipse cx="50" cy="50" rx="12" ry="9"/><circle cx="50" cy="50" r=".5"/></svg>';

  const tacticKey = 'club-tactic:' + META.club;
  const buildTactic = (name, lines) => ({
    name, slots: lines.map(([ip, ipRole, oop, oopRole]) => ({
      ip: { position: ip, role: ipRole }, oop: { position: oop || ip, role: oopRole || ipRole } }))
  });
  function defaultTactic() {
    if (META.club === 'Greenock Morton') return buildTactic('4-2-4 Wing Press', [
      ['GK', 'GK'], ['DL', 'WB', 'DL', 'FB'], ['DCL', 'CB'], ['DCR', 'CB'], ['DR', 'WB', 'DR', 'FB'],
      ['DMCL', 'DLP', 'DMCL', 'SDM'], ['DMCR', 'DM'],
      ['AML', 'WFD', 'ML', 'WMF'], ['AMC', 'SS', 'AMC', 'OAM'], ['AMR', 'IW', 'MR', 'WMF'], ['ST', 'DLF', 'ST', 'TCF']]);
    return buildTactic('4-1-4-1', [
      ['GK', 'GK'], ['DL', 'FB'], ['DCL', 'CB'], ['DCR', 'CB'], ['DR', 'FB'],
      ['DM', 'DM'], ['MCL', 'CM'], ['MCR', 'CM'], ['ML', 'WMF'], ['MR', 'WMF'], ['ST', 'CF', 'ST', 'CFD']]);
  }

  /* Problems that stop a tactic being committed; an empty list means it is valid. */
  function tacticProblems(t) {
    const out = [];
    if (!t.name.trim()) out.push('Enter a tactic name.');
    if (t.slots.length !== 11) out.push('A tactic needs eleven positions.');
    for (const [phase, label] of Object.entries(phaseNames)) {
      const codes = t.slots.map(s => s[phase].position);
      if (codes.filter(c => c === 'GK').length !== 1 || codes[0] !== 'GK') out.push(label + ': exactly one goalkeeper, in the first slot.');
      if (new Set(codes).size !== codes.length) out.push(label + ': two slots share a position.');
      if (codes.some(c => !POSITIONS[c])) out.push(label + ': unknown position.');
      if (t.slots.some(s => !String(s[phase].role || '').trim())) out.push(label + ': every slot needs a role.');
      t.slots.forEach(s => { if (POSITIONS[s[phase].position] && s[phase].role && !roleAllowed(s[phase].position, phase, s[phase].role)) out.push(label + ': ' + s[phase].role + ' is not a role at ' + s[phase].position + '.'); });
    }
    return out;
  }
  function loadTactic(saved) {
    const clean = saved && Array.isArray(saved.slots) && {
      name: typeof saved.name === 'string' ? saved.name : '',
      slots: saved.slots.map(s => Object.fromEntries(Object.keys(phaseNames).map(p =>
        [p, { position: s?.[p]?.position, role: typeof s?.[p]?.role === 'string' ? s[p].role : '' }])))
    };
    /* Roles saved before the game's role lists were used fall back to the position's first role. */
    if (clean) clean.slots.forEach(s => Object.keys(phaseNames).forEach(p => {
      if (POSITIONS[s[p].position] && !roleAllowed(s[p].position, p, s[p].role)) s[p].role = rolesFor(s[p].position, p)[0][0];
    }));
    return clean && !tacticProblems(clean).length ? clean : defaultTactic();
  }
  /* The committed tactic: its own key, else the one the older planner stored inside the lineup. */
  const committedTactic = loadTactic(store.get(tacticKey) || savedLineup.tactic);
  const tacticSig = t => t.slots.map(s => s.ip.position + '/' + s.oop.position).join(',');
  const slotGroup = (t, n) => positionGroup(t.slots[n].ip.position);
  const slotMoves = slot => slot.ip.position !== slot.oop.position;
  const slotLabel = slot => slot.ip.position + (slotMoves(slot) ? '\u2192' + slot.oop.position : '');
  const slotRoles = slot => slot.ip.role === slot.oop.role ? slot.ip.role : slot.ip.role + ' / ' + slot.oop.role;
/* 54_page_repl_teams.js: Pages: Replacement Strips, Profile Bars. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.replacement = function (v) {
      const st = { grp: 'All', view: 'raw', axis: 'shared' };
      const fb = filterBar(st, [POSF, { k: 'view', label: 'Scale', opts: [['raw', 'Total'], ['gar', 'Above Replacement']] }, { k: 'axis', label: 'Axis', opts: [['shared', 'Shared'], ['per', 'Per Group']] }]);
      v.innerHTML = cardPage('Replacement Strips', 'Players right of the line beat a replacement. Big dots are ours; ringed ones set the replacement level.', [{ snap: 'page', filters: fb.html, legend: rampStrip(), cls: 'fill', body: '<div class="chart"></div>' }]);
      const ch = v.querySelector('.chart'); fb.bind(v, () => replacement(ch, st)); mount(ch, el => replacement(el, st));
  };
  PAGE.profiles = function (v) {
      const st = { grp: 'All', sort: 'pos' };
      const fb = filterBar(st, [POSF, { k: 'sort', label: 'Sort', opts: [['pos', 'Position'], ['pct', 'Percentile'], ['min', 'Minutes'], ['name', 'Name']] }], rampStrip());
      v.innerHTML = '<div class="page k pfpg">' + ph('Profile Bars', 'Each input as a percentile in the position. The line is the 50th; the grey number is per 90; * = under ' + f0(META.min_minutes) + ' minutes.') + fb.html + fillCard('profgrid') + '</div>';
      const host = v.querySelector('.profgrid');
      const draw = () => {
        const rs = CLUB.filter(r => grpHas(st, r.grp)).sort((a, b) => st.sort === 'name' ? a.name.localeCompare(b.name) : st.sort === 'min' ? b.min - a.min : st.sort === 'pct' ? (b.pct == null ? 50 : b.pct) - (a.pct == null ? 50 : a.pct) : (GROUPS.indexOf(b.grp) - GROUPS.indexOf(a.grp)) || b.gar - a.gar);
        host.innerHTML = ''; rs.forEach(r => host.appendChild(profileCard(r))); host.scrollTop = 0;
      };
      fb.bind(v, draw); draw();
  };
/* 54_page_team_bars.js: Page: Team Bars, a library table with from-the-middle bars, then how the club tiers work. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope. Components: see ../AGENTS.md.) */
  /* per 990 minutes from actual minutes, or the eleven of each club's lineup */
  const teamBarRows = mode => mode === 'xi' ? centerTeamComponents(lineupTeamRows().filter(t => t.n === 11)) : teamModel().TM;
  /* the value columns: key, heading, name in text */
  const TBCOLS = [['total', 'Total', 'Contribution vs League Average'], ['gs', 'Scoring', 'Scoring'], ['gc', 'Creating', 'Creating'], ['gp', 'Preventing', 'Preventing'], ['gg', 'Keeper', 'Goalkeeping']];
  const teamBarUnit = mode => mode === 'xi' ? 'per starting XI match' : 'per 990 minutes';
  const teamBarVals = (all, k) => all.flatMap(t => t[k] == null ? [] : [t[k]]);
  const teamBarRank = (vals, x) => 1 + vals.filter(v => v > x).length;
  /* club r on column k against the others: what tierValue and tierLarge take, with its tooltip */
  const teamBarQ = (all, r, k, unit) => {
    const vals = teamBarVals(all, k), p = teamPct(r[k], vals), rank = teamBarRank(vals, r[k]);
    return { t: teamTier(p), p, rank: nthP(rank) + ' of ' + vals.length, tip: tierTip(r[k], vals, rank, unit, clubName(r), TBCOLS.find(c => c[0] === k)[2]) };
  };
  /* the total, in both forms of the block: ranked on a wide card, tier over value on a narrow one */
  const teamBarTotal = (all, r, unit) => { if (r.total == null) return tierValue(null); const q = teamBarQ(all, r, 'total', unit); return tierValue(q, s2(r.total), q.rank) + tierValue(q, s2(r.total)); };
  const teamBarTip = (all, r, unit) => {
    const vals = teamBarVals(all, 'total'), p = r.total == null ? null : teamPct(r.total, vals), t = p == null ? null : teamTier(p);
    return tipBox({ title: esc(clubName(r)), sub: 'Contribution vs League Average ' + unit,
      hero: t ? tipHero(s2(r.total), { t, p }, nthP(teamBarRank(vals, r.total)) + ' of ' + vals.length + ' clubs') : '', scale: t ? tipBar(p, t) : '', table: true,
      rows: COMPS.filter(c => r[c[0]] != null).map(c => ({ n: c[1], d: r[c[0]], c: T.palette[c[2]] })),
      note: r.lineup ? (r.club ? 'Sum of the eleven players&rsquo; per-90 rates from Squad Planner.' : 'Sum of the per-90 rates of the highest-minute keeper and ten highest-minute outfield players.') :
        'Scaled to 990 minutes so clubs with different minutes compare.' });
  };
  /* from-the-middle scales, the same size either side of zero: one for the totals (and the ticks under them), one shared by the four categories */
  const teamBarScale = (all, keys, compressed) => {
    const m = (Math.max(0, ...keys.flatMap(k => teamBarVals(all, k).map(Math.abs))) || 0.1) * 1.04;
    const x = (compressed ? d3.scaleSymlog().constant(compressed) : d3.scaleLinear()).domain([-m, m]).range([0, 100]);
    return { x, ticks: compressed ? symTicks(x, 0.2) : x.ticks(5), fmt: compressed ? symFmt : x.tickFormat(5) };
  };
  /* a figure as a .value-bar.middle in the tier colour of its percentile */
  const teamBar = (x, v, tier, cls) => '<span class="value-bar middle' + (cls || '') + (v < 0 ? ' neg' : '') + '" style="--p:' + x(v).toFixed(2) + '%;--tier:' + tier.bg + '"><i></i></span>';
  function teamTable(all, st) {
    const unit = teamBarUnit(st.mode), sym = st.axis === 'sym' ? 1 : 0, sc = teamBarScale(all, ['total'], sym), parts = teamBarScale(all, TBCOLS.slice(1).map(c => c[0]), sym);
    const cell = (r, k) => { const q = teamBarQ(all, r, k, unit); return '<span data-ctip="' + esc(q.tip) + '">' + numWell(s2(r[k])) + teamBar(parts.x, r[k], q.t) + '</span>'; };
    const head = '<tr><th>Club</th><th class="v tier">' + sortKey('total', 'Value', -1) + sortKey('pct', 'Percentile', -1) + '</th><th class="bars">Total against the league</th>' + TBCOLS.slice(1).map(c => '<th class="v">' + sortKey(c[0], c[1], -1) + '</th>').join('') + '</tr>';
    const rows = all.map((r, i) => '<tr' + (r.club ? ' class="mine"' : '') + ' data-i="' + i + '"' + TBCOLS.map(c => r[c[0]] == null ? '' : ' data-' + c[0] + '="' + r[c[0]] + '"').join('') + (r.total == null ? '' : ' data-pct="' + teamBarQ(all, r, 'total', unit).p + '"') + '>' +
      '<td><b>' + esc(clubName(r)) + '</b><small>' + (r.lineup || r.n + ' players &middot; ' + f0(r.minutes) + ' min') + '</small></td><td class="tier">' + teamBarTotal(all, r, unit) + '</td>' +
      '<td class="bars" data-ctip="' + esc(teamBarTip(all, r, unit)) + '">' + (r.total == null ? '' : teamBar(sc.x, r.total, teamBarQ(all, r, 'total', unit).t, ' thick')) + '</td>' +
      TBCOLS.slice(1).map(c => '<td class="v" data-col="' + c[0] + '">' + (r[c[0]] == null ? '&ndash;' : cell(r, c[0])) + '</td>').join('') + '</tr>').join('');
    const axis = '<tr><td></td><td class="tier"></td><td class="bars"><div class="tb-axis">' + sc.ticks.map(t => '<span style="left:' + sc.x(t) + '%">' + sc.fmt(t).replace('-', '\u2212') + '</span>').join('') + '</div></td>' +
      TBCOLS.slice(1).map(c => '<td class="v" data-col="' + c[0] + '"></td>').join('') + '</tr>';
    return '<table class="table tbt"><thead>' + head + '</thead><tbody>' + rows + '</tbody><tfoot>' + axis + '</tfoot></table>';
  }
  PAGE.teams = function (v) {
      const st = { mode: store.getStr(LSK('team-bars-lineup')) === 'xi' ? 'xi' : 'p90', sort: 'total', dir: -1, axis: 'lin' };
      const controls = filterBar(st, [
        { k: 'mode', label: 'Players', opts: [['p90', 'All Team Minutes'], ['xi', 'Starting Lineup']] },
        { k: 'axis', label: 'Bar axis', opts: [['lin', 'Linear'], ['sym', 'Compressed']] }
      ]);
      v.innerHTML = cardPage('Team Bars', teamSub(TEAM_KEEPER_NOTE + ' Starting lineups compare the sum of eleven raw per-90 rates with the average lineup.'),
        [{ title: 'Contribution vs League Average', hint: '<span class="team-scope"></span>', filters: controls.html, legend: autoLegend(), cls: 'fill tbars', snap: 'page', body: '<div class="tbw"></div>' },
        { title: 'How Club Tiers Work', snap: 'full', cls: 'tiers', body: '<div class="tierg"><div class="tierw"></div><div class="chart tcv"></div></div>' }]);
      const host = v.querySelector('.tbw'), cv = v.querySelector('.tcv'), tx = v.querySelector('.tierw'), scope = v.querySelector('.team-scope');
      let all = [];
      /* the Total column sorts by its value or its percentile: the figure behind either is the total */
      const column = () => st.sort === 'pct' ? 'total' : st.sort;
      const curve = () => {
        const label = TBCOLS.find(c => c[0] === column())[1].toLowerCase(), rr = all.filter(t => t[column()] != null).map(t => ({ team: clubName(t), club: t.club, v: t[column()] }));
        const vals = rr.map(q => q.v);
        if (rr.length < 3) {
          tx.textContent = 'At least three clubs are needed for the tier curve.';
          cv.replaceChildren();
          return;
        }
        tx.innerHTML = tierText(vals, label + ', ' + (st.mode === 'xi' ? 'starting XI per match' : 'per 990 minutes'));
        if (cv.clientWidth > 60 && cv.clientHeight > 60) tierCurve(cv, vals, rr);
        fitText(tx, 12, 17);
      };
      /* the column a narrow card shows follows the sort */
      const follow = tb => tb.querySelectorAll('td.v').forEach(c => c.classList.toggle('cur', c.dataset.col === column()));
      const draw = () => {
        all = teamBarRows(st.mode);
        scope.textContent = st.mode === 'xi' ?
          (hasManualXI ? 'Your XI from Squad Planner.' : 'Your highest-minute XI (none committed in Squad Planner).') +
          ' Other XIs estimated by minutes.' + (all.length < META.teams.length ? ' Incomplete XIs omitted.' : '') :
          'Actual minutes, scaled to 990 per team match. Each bar takes the tier colour of its own figure.';
        if (all.some(t => t.assumed)) scope.textContent += ' * No goalkeeper in the export: a league replacement-level keeper is assumed.';
        if (!all.length) { host.innerHTML = '<p class="hint">No clubs have enough data for this measure.</p>'; curve(); return; }
        host.innerHTML = teamTable(all, st);
        const tb = host.firstElementChild;
        tableSort(tb, st.sort, st.dir, (key, dir) => { st.sort = key; st.dir = dir; follow(tb); curve(); });
        follow(tb);
        buildLegend(v);
        curve();
      };
      controls.bind(v, () => { store.setStr(LSK('team-bars-lineup'), st.mode); draw(); });
      draw();
      if (document.fonts) document.fonts.ready.then(() => { if (tx.isConnected) fitText(tx, 12, 17); });
      mount(cv, curve);
  };
/* 55_squad_board.js: where every player is on the Squad Planner, the only record of it: a starter per tactic slot, up to two covers
   per slot, the bench, and the statuses set by hand. A player in none of the first three is in the pool. A cover who is also
   on the bench is that position's designated backup; only starters and designated backups count in the figures. */
  const COVER_SLOTS = 2;
  /* Statuses set by hand, [badge, name, set]: a player has at most one of each set (availability now, plans for next season).
     Injured is also read from the export; taking it off by hand lasts until the export shows a different injury. */
  const DESIGNATIONS = { injured: ['INJ', 'Injured', 'now'], suspended: ['SUS', 'Suspended', 'now'], leaving: ['LVG', 'Leaving', 'next'], resigning: ['RSG', 'Re-signing', 'next'] };
  /* Statuses read from the export: shown in the legend and on the card, never dragged. */
  const DATA_STATUSES = { expiring: ['EXP', 'Expiring'], onloan: ['LOAN', 'Loan'], tlisted: ['TL', 'Transfer Listed'], llisted: ['LL', 'Loan Listed'] };
  const injuryNote = r => r.inj ? ': ' + r.inj + (r.injd ? ' (' + r.injd.replace(/^\w+day /, 'since ') + ')' : '') : '';
  const desigBadge = (kind, of) => '<span class="spdes ' + kind + '" data-desig="' + kind + '"' + (of == null ? '' : ' data-of="' + of + '"') + ' data-htip="' +
    DESIGNATIONS[kind][1] + (kind === 'injured' && of != null ? esc(injuryNote(CLUB[of])) : '') + '">' + DESIGNATIONS[kind][0] + '</span>';
  function squadBoard(startEmpty) {
    const published = META.planner; // the save's default setup, used until the visitor changes something
    const plan = squadPlan(), tactic = plan.tactic, size = tactic.slots.length, key = LSK('squad-board');
    const idx = id => CLUB.findIndex(r => playerId(r) === id), id = i => playerId(CLUB[i]);
    const all = CLUB.map((_, i) => i);
    let xi, cover, bench, flags, order; // order: per player, their positions on the pitch, first assigned first
    const spotsOf = i => tactic.slots.map((_, k) => k).filter(k => xi[k] === i || cover[k].includes(i));
    /* Drop positions a player has left and add new ones at the end. Positions that arrive together (a setup saved without
       an order) go starting first, then their own position group. */
    const settle = () => {
      order = Object.fromEntries(all.flatMap(i => {
        const now = spotsOf(i), kept = (order[i] || []).filter(k => now.includes(k));
        const rank = k => xi[k] === i ? 0 : slotGroup(tactic, k) === homeGroup(CLUB[i]) ? 1 : 2;
        return now.length ? [[i, kept.concat(now.filter(k => !kept.includes(k)).sort((a, b) => rank(a) - rank(b)))]] : [];
      }));
    };
    const clear = () => { xi = Array(size).fill(null); cover = Array.from({ length: size }, () => []); bench = bench.map(() => null); };
    const known = v => { const i = v == null ? -1 : idx(v); return i < 0 ? null : i; };
    const read = saved => {
      flags = {};
      xi = xi.map((_, k) => known(saved.xi?.[k]));
      cover = cover.map((_, k) => (saved.cover?.[k] || []).map(known).filter(i => i != null && i !== xi[k]).slice(0, COVER_SLOTS));
      bench = bench.map((_, n) => { const i = known(saved.bench?.[n]); return xi.includes(i) ? null : i; });
      Object.entries(saved.flags || {}).forEach(([p, kind]) => { const list = [].concat(kind).filter(k => DESIGNATIONS[k] || String(k).startsWith('fit:')); if (known(p) != null && list.length) flags[known(p)] = list; });
      order = Object.fromEntries(Object.entries(saved.order || {}).filter(([p]) => known(p) != null).map(([p, list]) => [known(p), list]));
      settle();
    };
    const byId = map => Object.fromEntries(Object.entries(map).map(([i, v]) => [id(+i), v]));
    const state = () => ({ xi: xi.map(i => i == null ? null : id(i)), cover: cover.map(c => c.map(id)), bench: bench.map(i => i == null ? null : id(i)),
      flags: byId(flags), order: byId(order) });
    (function load() {
      const saved = store.get(key), places = parseInt(store.getStr(LSK('squad-bench-slots')), 10);
      bench = Array(Number.isInteger(places) ? places : (!saved && published?.benchSlots) || plan.benchSlots()).fill(null);
      flags = {};
      order = {};
      clear();
      if (saved || published) read(saved || published);
      else if (!startEmpty) xi = xi.map((_, k) => plan.playerAt(k));
      settle();
    })();
    /* Undo and redo last for the browser tab's session: each change keeps the state before it. */
    const HISTORY = LSK('squad-history');
    let past = [], future = [], last = JSON.stringify(state());
    try { ({ past, future } = JSON.parse(sessionStorage.getItem(HISTORY)) || { past, future }); } catch (err) { /* start a new history */ }
    const keep = () => { try { sessionStorage.setItem(HISTORY, JSON.stringify({ past, future })); } catch (err) { /* memory only */ } };
    const save = () => {
      settle();
      const now = state(), text = JSON.stringify(now);
      store.set(key, now);
      if (text === last) return;
      past = past.concat(last).slice(-100);
      future = [];
      last = text;
      keep();
    };
    const step = (from, to) => {
      if (!from.length) return;
      const saved = JSON.parse(from.pop());
      to.push(last);
      bench = Array(saved.bench.length).fill(null);
      read(saved);
      last = JSON.stringify(state());
      store.set(key, state());
      store.setStr(LSK('squad-bench-slots'), String(bench.length));
      keep();
    };

    const fitMark = i => 'fit:' + (CLUB[i].injd || CLUB[i].inj); // the export's injury, taken off by hand
    const inSet = (k, set) => Boolean(DESIGNATIONS[k]) && DESIGNATIONS[k][2] === set;
    const flagsOf = i => {
      const kept = flags[i] || [], set = kept.filter(k => DESIGNATIONS[k]);
      if (CLUB[i].inj && !kept.includes(fitMark(i)) && !set.some(k => inSet(k, 'now'))) set.unshift('injured');
      return set;
    };
    const unavailable = i => flagsOf(i).some(kind => DESIGNATIONS[kind][2] === 'now');
    const inPool = i => !xi.includes(i) && !bench.includes(i) && !cover.some(c => c.includes(i));
    const designated = (i, k) => cover[k].includes(i) && bench.includes(i);
    const without = (k, i) => { cover[k] = cover[k].filter(j => j !== i); };
    const offBench = i => { const n = bench.indexOf(i); if (n >= 0) bench[n] = null; };

    /* Take player i from where it is dragged from. */
    function lift(i, from) {
      if (from.zone === 'start') xi[from.pos] = null;
      else if (from.zone === 'cover') without(from.pos, i);
      else if (from.zone === 'bench') offBench(i);
    }
    /* Drop player i from "from" ({zone, pos}) onto "to" ({zone, pos, n}). copy (shift held) keeps the original place. Returns '' or why not. */
    function move(i, from, to, copy) {
      const name = surnameOf(CLUB[i].name);
      if (to.zone === 'pool') { lift(i, from); save(); return ''; }
      if (to.zone === 'bench') {
        if (xi.includes(i) && from.zone !== 'start') return name + ' is a starter.';
        let n = to.n != null ? to.n : bench.indexOf(null);
        if (!bench.length || n < 0) return 'The bench is full.';
        const was = bench.indexOf(i);
        if (from.zone === 'start') xi[from.pos] = null;
        if (was >= 0) bench[was] = bench[n];
        bench[n] = i;
        save();
        return '';
      }
      const k = to.pos;
      if (!plan.fits(i, k)) return name + ' cannot play ' + slotLabel(tactic.slots[k]) + '.';
      if (xi[k] == null || to.zone === 'start') {
        if (xi[k] === i) return '';
        const old = xi[k], at = xi.indexOf(i);
        if (!copy) lift(i, from);
        if (at >= 0) xi[at] = null;
        without(k, i);
        offBench(i);
        xi[k] = i;
        let said = '';
        if (old != null && !cover[k].includes(old)) {
          if (cover[k].length < COVER_SLOTS) cover[k].push(old);
          else said = 'Cover is full: ' + surnameOf(CLUB[old].name) + ' left the position.';
        }
        save();
        return said;
      }
      if (xi[k] === i) return '';
      if (!cover[k].includes(i)) {
        if (cover[k].length >= COVER_SLOTS) return 'All ' + COVER_SLOTS + ' cover slots are full.';
        cover[k].push(i);
      }
      if (!copy && (from.zone === 'start' || (from.zone === 'cover' && from.pos !== k))) lift(i, from);
      save();
      return '';
    }

    const figures = rep => {
      const mean = list => list.length ? d3.mean(list, i => pctAt(CLUB[i], rep.g)) : null;
      return { ...rep, deep: [], inXI: [], startPct: mean(rep.starters), backPct: mean(rep.bench) };
    };
    function report(g, slots, target, slot) {
      const starters = slots.map(k => xi[k]).filter(i => i != null);
      const covers = [...new Set(slots.flatMap(k => cover[k]))];
      const named = [...new Set(slots.flatMap(k => cover[k].filter(i => designated(i, k))))];
      /* injured and suspended players still count: taking them out of the XI or the bench is the user's call */
      return figures({ g, slots, slot, n: slot ? slots[0] : undefined, target, starters, bench: named, backups: covers, out:[...new Set(starters.concat(covers))].filter(unavailable) });
    }
    return {
      tactic, move, unavailable, designated,
      primaryOf: i => order[i]?.[0], playerAt: k => xi[k],covers: k => cover[k], benchAt: n => bench[n], benchSlots: () => bench.length,
      tier: i => xi.includes(i) ? 'xi' : bench.includes(i) ? 'bench' : 'others', slotOf: i => xi.indexOf(i),
      groupOf: i => xi.includes(i) ? slotGroup(tactic, xi.indexOf(i)) : homeGroup(CLUB[i]), cover: () => [],
      flags: flagsOf,
      /* changes is [[player, kind, on], ...], taken as one step; a status replaces the other one of its set */
      setFlags(changes) {
        changes.forEach(([i, kind, on]) => {
          const fromExport = kind === 'injured' && Boolean(CLUB[i].inj);
          let list = (flags[i] || []).filter(k => on ? !inSet(k, DESIGNATIONS[kind][2]) : k !== kind);
          if (on && fromExport) list = list.filter(k => k !== fitMark(i));
          else if (on) list.push(kind);
          else if (fromExport) list.push(fitMark(i));
          if (list.length) flags[i] = list; else delete flags[i];
        });
        save();
      },
      undo: () => step(past, future), redo: () => step(future, past), canUndo: () => past.length > 0, canRedo: () => future.length > 0,
      pool: () => all.filter(inPool),
      groupReport: g => report(g, tactic.slots.map((_, k) => k).filter(k => slotGroup(tactic, k) === g), plan.target(g)),
      slotReport: k => report(slotGroup(tactic, k), [k], 0, tactic.slots[k]),
      setBenchSlots(n) {
        n = Math.max(0, Math.min(CLUB.length, n));
        while (bench.length > n) { const gap = bench.lastIndexOf(null); bench.splice(gap >= 0 ? gap : bench.length - 1, 1); }
        while (bench.length < n) bench.push(null);
        store.setStr(LSK('squad-bench-slots'), String(n));
        save();
      },
      reset() { clear(); save(); },
      /* Make this the club's plan (format 3, read by 18_lineup_model.js): the starters then drive the team figures across the site. */
      commit() {
        if (xi.some(i => i == null)) return 'Fill all eleven starting slots before committing.';
        const tiers = {}, covers = {};
        all.forEach(i => {
          if (xi.includes(i)) return;
          tiers[id(i)] = unavailable(i) ? 'out' : bench.includes(i) ? 'bench' : cover.some(c => c.includes(i)) ? 'deep' : 'others';
        });
        cover.forEach((c, k) => c.forEach(i => { (covers[id(i)] = covers[id(i)] || []).push(tactic.slots[k].ip.position); }));
        const next = { version: 3, xi: xi.map(id), tiers, cover: covers, benchSlots: bench.length,
          backups: Object.fromEntries(GROUPS.map(g => [g, plan.target(g)])),
          groups: Object.fromEntries(xi.flatMap((i, k) => slotGroup(tactic, k) !== homeGroup(CLUB[i]) ? [[id(i), slotGroup(tactic, k)]] : [])),
          tacticSig: tacticSig(tactic) };
        if (!store.get(tacticKey)) store.set(tacticKey, { name: tactic.name, slots: tactic.slots });
        store.set(lineupKey, next);
        return JSON.stringify(store.get(lineupKey)) === JSON.stringify(next) ? '' : 'Your browser could not save the plan.';
      },
      exportSetup: () => ({
        format: 'fm27-squad-planner', version: 5, club: META.club, sourceExport: META.export, draft: true,
        tactic: { name: tactic.name, slots: tactic.slots }, benchSlots: bench.length,
        players: all.map(i => ({ id: id(i), name: CLUB[i].name, tier: xi.includes(i) ? 'xi' : bench.includes(i) ? 'bench' : 'others',
          slot: xi.includes(i) ? tactic.slots[xi.indexOf(i)].ip.position : null, designations: flagsOf(i),
          cover: cover.flatMap((c, k) => c.includes(i) ? [tactic.slots[k].ip.position] : []), designatedFor: cover.flatMap((_, k) => designated(i, k) ? [tactic.slots[k].ip.position] : []) }))
      })
    };
  }
/* 55_squad_plan.js: Squad Planner draft: starter per tactic slot; everyone else is in the pool,
   bench size and backup targets per group. Commit stores plan format 3 (18_lineup_model.js). */
  const TIER_NAMES = { xi: 'Starting XI', bench: 'Bench', deep: 'Deep cover', others: 'Others', out: 'Unavailable' };
  const homeGroup = r => r.exportGroup || r.grp;
  const planSlots = () => META.slots || { GK: [1, 1], CB: [2, 1], 'FB/WB': [2, 2], 'CM/DM': [2, 2], 'Wide/AM': [3, 2], ST: [1, 1] };
  /* First-run XI for the Morton save (its tactic at the time the planner was built), used only when nothing is saved. */
  const SEED_XI = META.club === 'Greenock Morton' ? ['Elyh Harrison', 'Calvin Okike', 'Phil Croker', 'Christopher Cupps', 'Cammy Ballantyne',
    'MacKenzie Carse', 'Iain Wilson', 'Michael Garrity', 'Callum Sandilands', 'Grant Savoury', 'Zach Robinson'] : [];
  const byMinutes = (a, b) => CLUB[b].min - CLUB[a].min || CLUB[a].name.localeCompare(CLUB[b].name);

  function squadPlan(tactic = committedTactic) {
    const n11 = tactic.slots.length, idx = id => CLUB.findIndex(r => playerId(r) === id);
    const fits = (i, n) => i >= 0 && canMoveGroup(CLUB[i], slotGroup(tactic, n));
    const tierOf = i => savedPlan.tiers?.[playerId(CLUB[i])];
    const xi0 = Array(n11).fill(null);
    const place = (n, i) => {
      if (xi0[n] == null && fits(i, n) && !xi0.includes(i) && tierOf(i) !== 'out') xi0[n] = i;
    };
    if (savedPlan.xi) savedPlan.xi.slice(0, n11).forEach((id, n) => id && place(n, idx(id)));
    else if (savedPlan.legacyStarters) {
      const pool = savedPlan.legacyStarters.map(idx).filter(i => i >= 0);
      const tries = [(i, n) => savedPlan.legacyPositions?.[playerId(CLUB[i])] === tactic.slots[n].ip.position,
        (i, n) => homeGroup(CLUB[i]) === slotGroup(tactic, n), () => true];
      tries.forEach(test => tactic.slots.forEach((_, n) => { const i = pool.find(j => !xi0.includes(j) && fits(j, n) && test(j, n)); if (i != null) place(n, i); }));
    } else if (!planHasData && SEED_XI.length === n11) SEED_XI.forEach((name, n) => place(n, CLUB.findIndex(r => r.name === name)));
    if (!planHasData) tactic.slots.forEach((_, n) => {
      const order = CLUB.map((_, i) => i).sort(byMinutes);
      place(n, order.find(i => !xi0.includes(i) && homeGroup(CLUB[i]) === slotGroup(tactic, n)) ?? -1);
    });

    const targets0 = Object.fromEntries(GROUPS.map(g => [g, Number.isInteger(savedPlan.backups?.[g]) ? savedPlan.backups[g] : (planSlots()[g] || [0, 0])[1]]));
    const bench0 = Number.isInteger(savedPlan.benchSlots) ? savedPlan.benchSlots : d3.sum(GROUPS, g => targets0[g]);

    let s;
    const reset = () => { s = { xi: xi0.slice(), benchSlots: bench0, targets: { ...targets0 } }; };
    reset();
    const base = JSON.stringify(s);
    const slotOf = i => s.xi.indexOf(i);
    const groupOf = i => slotOf(i) >= 0 ? slotGroup(tactic, slotOf(i)) : homeGroup(CLUB[i]);
    const starters = () => s.xi.filter(i => i != null).map(i => CLUB[i]);
    /* Where a player is follows from the placements alone, so nobody can count somewhere they are not shown. The page has no bench or
       cover placements yet; when it does, they are added here as their own slot lists. */
    const tierOfPlayer = i => slotOf(i) >= 0 ? 'xi' : 'others';
    const benchCount = () => 0;

    function start(i, n) {
      if (!fits(i, n) || s.xi[n] === i) return false;
      const from = slotOf(i);
      if (from >= 0) s.xi[from] = s.xi[n];
      s.xi[n] = i;
      return true;
    }
    const coversGroup = () => false;
    function snapshot() {
      const id = i => playerId(CLUB[i]);
      return {
        version: 3, xi: s.xi.map(i => i == null ? null : id(i)),
        tiers: {}, cover: {},
        benchSlots: s.benchSlots, backups: { ...s.targets },
        groups: Object.fromEntries(s.xi.flatMap((i, n) => i != null && slotGroup(tactic, n) !== homeGroup(CLUB[i]) ? [[id(i), slotGroup(tactic, n)]] : [])),
        tacticSig: tacticSig(tactic)
      };
    }
    return {
      tactic, start, coversGroup, slotOf, groupOf, starters, benchCount, fits,
      playerAt: n => s.xi[n], tier: tierOfPlayer, cover: () => [],
      clear() { s.xi.fill(null); }, benchSlots: () => s.benchSlots, target: g => s.targets[g],
      startersNeeded: g => tactic.slots.filter((_, n) => slotGroup(tactic, n) === g).length,
      setTarget(g, d) { s.targets[g] = Math.max(0, Math.min(6, s.targets[g] + d)); },
      adjustBench(d) { s.benchSlots = Math.max(0, Math.min(CLUB.length, s.benchSlots + d)); },
      changed: () => JSON.stringify(s) !== base,
      cancel: reset,
      /* Committed plan whose slots no longer match the tactic: the slot numbers whose positions changed. */
      changedSlots: () => {
        if (!savedPlan.tacticSig || savedPlan.tacticSig === tacticSig(tactic)) return [];
        const old = savedPlan.tacticSig.split(',');
        return tactic.slots.flatMap((slot, n) => old[n] === slot.ip.position + '/' + slot.oop.position ? [] : [n]);
      },
      commit() {
        if (s.xi.some(i => i == null)) return 'Fill all eleven starting slots before committing.';
        if (benchCount() > s.benchSlots) return 'The bench holds ' + benchCount() + ' players but has ' + s.benchSlots + ' places.';
        const next = snapshot();
        if (!store.get(tacticKey)) store.set(tacticKey, { name: tactic.name, slots: tactic.slots });
        store.set(lineupKey, next);
        if (JSON.stringify(store.get(lineupKey)) !== JSON.stringify(next)) return 'Your browser could not save the plan.';
        location.reload();
        return '';
      },
      exportSetup: () => ({
        format: 'fm27-squad-planner', version: 3, club: META.club, sourceExport: META.export, draft: JSON.stringify(s) !== base,
        tactic: { name: tactic.name, slots: tactic.slots }, benchSlots: s.benchSlots, backupTargets: { ...s.targets },
        players: CLUB.map((r, i) => ({ id: playerId(r), name: r.name, tier: tierOfPlayer(i), slot: slotOf(i) >= 0 ? tactic.slots[slotOf(i)].ip.position : null,
          group: groupOf(i), cover: [] }))
      })
    };
  }

  /* After a tactic change, keep each committed starter in its slot and move their stored group to the slot's new group. */
  function regroupPlan(tactic) {
    if (savedLineup.version !== 3) return;
    const groups = {};
    (savedPlan.xi || []).forEach((id, n) => {
      const r = clubById(id), g = n < tactic.slots.length ? slotGroup(tactic, n) : null;
      if (r && g && g !== homeGroup(r) && canMoveGroup(r, g)) groups[id] = g;
    });
    store.set(lineupKey, { ...savedLineup, groups });
  }

  function downloadSquadSetup(setup) {
    const blob = new Blob([JSON.stringify(setup, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    const club = setup.club.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    link.href = url;
    link.download = club + '-squad-planner' + (setup.draft ? '-draft' : '') + '.json';
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
/* 56_page_grid_needs.js: Pages: Team Percentile Grid, Positional Needs, Targets. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.teamgrid = function (v) {
      /* Team Percentile Grid: every club on each category and each input of the formula, filled with the club tier colour (bell curve fitted to the clubs, see teamPct). */
      const BLOCKS = [
        { id: 'gs', n: 'Scoring', ins: [['score', 'Goals']] },
        { id: 'gc', n: 'Creating', ins: [['xa', 'Expected assists'], ['pr', 'Progressive passes'], ['drb', 'Dribbles'], ['pl', 'Possession lost']] },
        { id: 'gp', n: 'Preventing', ins: INPUTS.slice(5) },
        { id: 'gg', n: 'Keeper', ins: [['xgp', 'Expected goals prevented']] }];
      const st = { view: 'all' };
      const rows = () => teamModel().TM.map(t => {
        const v = Object.fromEntries(['total', ...TEAM_KEYS].map(k => ['c:' + k, t[k]]));
        Object.entries(t.wi).forEach(([k, value]) => { v['i:' + k] = value; });
        return { ...t, v };
      });
      const SL = { 'c:total': 'Contribution vs League Average', 'c:gs': 'Scoring', 'c:gc': 'Creating', 'c:gp': 'Preventing', 'c:gg': 'Keeper' }; BLOCKS.forEach(b => b.ins.forEach(q => { SL['i:' + q[0]] = q[1]; }));
      let key = 'c:total', dir = -1, cur = [], nar = null, tight = false;
      /* Narrow cards show one group of columns at a time (st.view); wide ones show them all and hide the choice. */
      const fb = filterBar(st, [{ k: 'view', label: 'Show', opts: [['all', 'All Categories']].concat(BLOCKS.map(b => [b.id, b.n + ' in Detail'])) }]);
      const NCOL = () => st.view === 'all' ? [['c:total', 'Total']].concat(BLOCKS.map(b => ['c:' + b.id, b.id === 'gp' ? 'Prevent' : b.id === 'gc' ? 'Create' : b.id === 'gs' ? 'Score' : b.n])) : BLOCKS.filter(b => b.id === st.view).flatMap(b => [['c:' + b.id, 'Overall']].concat(b.ins.map(q => ['i:' + q[0], INSHORT[q[0]]])));
      v.innerHTML = cardPage('Team Percentile Grid', teamSub(TEAM_KEEPER_NOTE + ' Input columns show percentiles for the weighted actions.'), [{ snap: 'page', filters: fb.html, legend: tierRamp(), rotate: 'all 18 columns', cls: 'fill tgrid', body: '<div class="sqs"></div>' }]);
      const host = v.querySelector('.sqs');
      const draw = () => {
        const R = rows(), N = R.length, col = k => R.flatMap(r => r.v[k] == null ? [] : [r.v[k]]), cells = {};
        R.forEach(r => { Object.keys(r.v).forEach(k => { if (!cells[k]) { const vals = col(k); cells[k] = vals; } }); });
        const pc = (r, k) => teamPct(r.v[k], cells[k]), rank = (r, k) => 1 + R.filter(q => q.v[k] > r.v[k]).length;
        const cmp = (a, b) => key === 'name' ? dir * a.team.localeCompare(b.team) : key === 'min' ? dir * (a.minutes - b.minutes) : a.v[key] == null ? (b.v[key] == null ? 0 : 1) : b.v[key] == null ? -1 : dir * (a.v[key] - b.v[key]);
        const rs = cur = R.slice().sort(cmp);
        const ar = k => k === key ? (dir < 0 ? ' \u25BC' : ' \u25B2') : '', on = k => k === key ? 'on' : '';
        const sp = (k, t) => '<span data-k="' + k + '" class="' + on(k) + '">' + t + ar(k) + '</span>', th = (k, t, c) => '<th data-k="' + k + '" class="' + (c || '') + ' ' + on(k) + '">' + t + ar(k) + '</th>';
        let h1 = '<tr><th rowspan="2" class="two l">' + sp('name', 'Club') + '<span class="sep">/</span>' + sp('min', 'Minutes') + '</th><th rowspan="2" class="' + on('c:total') + '" data-k="c:total">' + (tight ? 'Total' : 'Contribution vs League Average') + ar('c:total') + '</th>', h2 = '<tr>';
        BLOCKS.forEach(b => { h1 += '<th colspan="' + (b.ins.length + 1) + '" class="gh gb" style="--gc:' + T.palette[{ gs: 'score', gc: 'create', gp: 'prevent', gg: 'keeper' }[b.id]] + '">' + b.n + '</th>'; h2 += th('c:' + b.id, tight ? 'All' : 'Overall', 'gb') + b.ins.map(q => th('i:' + q[0], tight ? INSHORT[q[0]] : q[1])).join(''); });
        h1 += '</tr>'; h2 += '</tr>';
        const cell = (r, k, cls) => { if (r.v[k] == null) return '<td class="sqn">&ndash;</td>'; const p = pc(r, k), t = teamTier(p); return '<td class="sqn fill ' + (cls || '') + '" data-tt="' + k + '" style="background:' + t.bg + ';color:' + t.fg + '">' + Math.round(p) + '</td>'; };
        if (nar) {
          const cols = NCOL();
          host.innerHTML = '<table class="sq sq2 tg tgn numt"><thead><tr>' + th('name', 'Club', 'l') + cols.map(q => th(q[0], q[1])).join('') + '</tr></thead><tbody>' +
            rs.map((r, i) => '<tr data-i="' + i + '"' + (r.club ? ' class="mine"' : '') + '><td class="l">' + esc(clubName(r)) + '</td>' + cols.map(q => cell(r, q[0])).join('') + '</tr>').join('') + '</tbody></table>';
        } else host.innerHTML = '<table class="sq sq2 tg numt evg"><thead>' + h1 + h2 + '</thead><tbody>' + rs.map((r, i) => '<tr data-i="' + i + '"' + (r.club ? ' class="mine"' : '') + '><td class="l"><span class="pn">' + esc(clubName(r)) + '<small>' + r.n + ' players &middot; ' + f0(r.minutes) + ' min</small></span></td>' + cell(r, 'c:total', 'gb') +
          BLOCKS.map(b => cell(r, 'c:' + b.id, 'gb') + b.ins.map(q => cell(r, 'i:' + q[0])).join('')).join('') + '</tr>').join('') + '</tbody></table>';
        host.querySelectorAll('[data-k]').forEach(e => e.addEventListener('click', () => { const k = e.dataset.k; if (key === k) dir = -dir; else { key = k; dir = k === 'name' ? 1 : -1; } draw(); }));
        /* on phones the rows share the height that is left, whatever way the phone is held */
        const room = snapRoom(host), tb = host.firstElementChild; tb.classList.toggle('fit', room > 0);
        if (room) { tb.classList.toggle('tgs', !nar); tb.classList.toggle('low', (room - 60) / N < 39); }
        if (nar) evenCols(tb, [Math.round(host.clientWidth * 0.27)], NCOL().map(() => false), 30);
        else evenCols(tb, [room ? 134 : tight ? 160 : 200], ['transparent'].concat(BLOCKS.flatMap(b => [GRPCOL(b.id)].concat(b.ins.map(() => false)))), 28);
        if (room) evenRows(tb, N, room, 15, 90);
        else { tb.classList.add('fitd'); evenRows(tb, N, host.clientHeight - 2, 40, 96); }
        host._ctx = { R, cells, rank };
      };
      host.addEventListener('mousemove', ev => { const el = ev.target.closest && ev.target.closest('[data-tt]'); if (!el) { hideTip(); return; } const r = cur[+el.closest('tr').dataset.i], k = el.dataset.tt, cx = host._ctx;
        showTip(ev, tierTip(r.v[k], cx.cells[k], cx.rank(r, k), 'per 990 minutes', clubName(r), SL[k])); });
      host.addEventListener('mouseleave', hideTip);
      fb.bind(v, () => { key = st.view === 'all' ? 'c:total' : 'c:' + st.view; dir = -1; draw(); });
      let size = ''; mount(host, el => { const s = el.clientWidth + 'x' + innerHeight + (document.fonts ? document.fonts.status : ''); if (s === size) return; size = s; const cw = cardW(el); nar = cw <= 620; tight = cw < 970; draw(); });
  };
  PAGE.targets = function (v) {
      /* Targets: league players for the club to look at, with availability (transfer list, loan list), cost, wage, wage demand and contract. */
      const st = { grp: 'All', avail: 'listed', age: 'all', key: 'pct', dir: -1 };
      const AGES = [['all', 'All Ages', () => true], ['u21', '21 and Under', a => a <= 21], ['mid', '22 to 28', a => a >= 22 && a <= 28], ['old', '29 and Over', a => a >= 29]];
      const expTxt = r => r.exp || '&ndash;';
      const money = x => x == null ? null : x >= 1e6 ? '$' + d3.format('.1f')(x / 1e6) + 'M' : '$' + d3.format('.1f')(x / 1000) + 'K';  /* one decimal always, so a column lines up */
      const rng = (lo, hi) => lo == null ? null : (hi != null && hi !== lo ? money(lo) + ' to ' + money(hi) : money(lo));
      const pool = D.filter(r => !r.club && (r.eligible || r.ts === 'Listed' || r.ls === 'Listed' || r.ending));
      pool.forEach(r => { r._pc = posPct(r); r._v = vfm(r); r._vp = vfmPct(r); r._cost = r.ts === 'Listed' && r.asklo != null ? r.asklo : r.tvlo != null ? r.tvlo : null; });
      const isT = r => r.ts === 'Listed', isL = r => r.ls === 'Listed';
      const AV = [['listed', 'Transfer or Loan Listed', r => isT(r) || isL(r)], ['transfer', 'Transfer Listed', isT], ['loan', 'Loan Listed', isL], ['ending', 'Contract Ends This Season', r => r.ending], ['any', 'Any Player', () => true]];
      const dem = r => r.wdlo == null ? '' : '<small>asks ' + rng(r.wdlo, r.wdhi) + '</small>';
      const avl = r => (isT(r) ? '<span class="avl t">Transfer Listed</span>' : '') + (isL(r) ? '<span class="avl l">Loan Listed</span>' : '') + (r.ls === 'Unavailable' && !isL(r) ? '<span class="avl n">Loan Unavailable</span>' : '') + (r.nfs ? '<span class="avl n">Not for Sale</span>' : '') + (r.ol ? '<span class="avl n">On Loan From ' + esc(r.ol) + '</span>' : '');
      const costTxt = r => isT(r) && r.asklo != null ? '<b>' + rng(r.asklo, r.askhi) + '</b><small>asking price</small>' : r.tvlo != null ? rng(r.tvlo, r.tvhi) + '<small>transfer value</small>' : r.nfs ? '&ndash;' : '<span class="mute">Unknown</span>';
      Object.assign(st, { view: 'sum' }); const pst = { key: 'pct', dir: -1 };
      const fb = filterBar(st, [{ k: 'view', label: 'Show', opts: [['sum', 'Rating and Cost'], ['deal', 'Wage and Contract']], phone: 'up' }, POSF, { k: 'avail', label: 'Availability', opts: AV.map(a => [a[0], a[1]]) }, { k: 'age', label: 'Age', opts: AGES.map(a => [a[0], a[1]]) }]);
      v.innerHTML = cardPage('Targets', 'League players by position percentile, with availability, cost and wage. Value for Money sets contribution against wage.', [{ snap: 'page', filters: fb.html, legend: rampStrip(), rotate: 'it all at once', cls: 'fill tgts', body: '<div class="sqs sc"></div>' }]);
      const host = v.querySelector('.sqs'); let cur = [];
      let nar = false;
      const draw = () => {
        const f = AV.find(a => a[0] === st.avail)[2], okAge = AGES.find(a => a[0] === st.age)[2], rows = pool.filter(r => grpHas(st, r.grp) && f(r) && (st.age === 'all' || (r.age != null && okAge(r.age))));
        if (nar) { const C = { sum: [['pct', 'Percentile', r => tierTd(r._pc, Math.round(r._pc), 'p', ''), r => r._pc], ['vfm', 'Value', r => tierTd(r._vp, s2(r._v), 'v', ''), r => r._v], ['cost', 'Cost', r => numTd(r._cost == null ? null : money(r._cost) + '<small>' + (isT(r) && r.asklo != null ? 'asking' : 'from') + '</small>'), r => r._cost == null ? null : -r._cost]],
            deal: [['wage', 'Wage', r => numTd(r.wlo == null ? null : money(wageMid(r))), r => wageMid(r)], ['dem', 'Wants', r => numTd(r.wdlo == null ? null : money(r.wdlo) + '<small>to ' + money(r.wdhi) + '</small>'), r => r.wdlo], ['exp', 'Ends', r => numTd(r.exp || null), r => r.exp]] };
          if (!C[st.view].some(c => c[0] === pst.key) && pst.key !== 'name') { pst.key = C[st.view][0][0]; pst.dir = -1; }
          cur = phoneTable(host, { rows, name: r => [esc(r.name) + (r.eligible ? '' : ' *'), [isT(r) ? 'For sale' : '', isL(r) ? 'Loan' : ''].filter(Boolean).concat(esc(r.pos), r.age == null ? [] : r.age).join(' &middot; ')], cols: C[st.view], st: pst, redraw: draw, lead: host.clientWidth < 310 ? 0.37 : 0.42, empty: 'No players match these filters.' }); return; }
        const kf = { name: r => r.name, age: r => r.age, pct: r => r._pc, vfm: r => r._v, wage: r => wageMid(r), exp: r => r.exp, cost: r => r._cost }[st.key];
        const cmp = (a, b) => { const x = kf(a), y = kf(b); if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1; return (typeof x === 'string' ? st.dir * x.localeCompare(y) : st.dir * (x - y)) || b._pc - a._pc; };
        const rs = cur = rows.slice().sort(cmp);
        const ar = k => k === st.key ? (st.dir < 0 ? ' \u25BC' : ' \u25B2') : '', on = k => k === st.key ? 'on' : '';
        const th = (k, t, c) => '<th data-k="' + k + '" class="' + (c || '') + ' ' + on(k) + '">' + t + ar(k) + '</th>';
        const tile = (pc, tt, i, txt) => tierTd(pc, txt, tt);
        host.innerHTML = '<table class="sq sq2 tg tgt"><thead><tr>' + th('name', 'Player', 'l') + th('age', 'Age', 'nr') + th('pct', 'Position Percentile', 'nr') + th('vfm', 'Value for Money', 'nr') + th('wage', 'Wage a Year', 'nr') + th('exp', 'Contract Ends') + th('av', 'Availability', 'l') + th('cost', 'Cost', 'nr') + '</tr></thead><tbody>' +
          (rs.length ? rs.map((r, i) => '<tr data-i="' + i + '"><td class="l"><span class="pn">' + esc(r.name) + (r.eligible ? '' : ' *') + '<small>' + esc(r.pos) + ' &middot; ' + esc(r.team) + ' &middot; ' + f0(r.min) + ' min</small></span></td>' +
            '<td class="sqn tp nr">' + (r.age == null ? '&ndash;' : r.age) + '</td>' + tile(r._pc, 'p', i, nthP(r._pc)) + tile(r._vp, 'v', i, r._v == null ? '' : s2(r._v) + ' <small>' + nthP(r._vp) + '</small>') +
            '<td class="sqn tp nr">' + (r.wlo == null ? '&ndash;' : money(wageMid(r))) + dem(r) + '</td><td class="sqn tp">' + expTxt(r) + (r.ct === 'Month To Month' ? '<small>month to month</small>' : '') + '</td><td class="l tp avc">' + (avl(r) || '<span class="mute">&ndash;</span>') + '</td><td class="sqn tp nr">' + costTxt(r) + '</td></tr>').join('') :
            '<tr><td colspan="8" class="mute tp" style="padding:24px">No players match these filters.</td></tr>') + '</tbody></table>';
        host.querySelectorAll('[data-k]').forEach(e => e.addEventListener('click', () => { const k = e.dataset.k; if (k === 'av') return; if (st.key === k) st.dir = -st.dir; else { st.key = k; st.dir = k === 'name' || k === 'exp' || k === 'age' || k === 'wage' || k === 'cost' ? 1 : -1; } draw(); }));
      };
      host.addEventListener('mousemove', ev => { const el = ev.target.closest && ev.target.closest('[data-tt]'); if (!el) { hideTip(); return; } const r = cur[+el.closest('tr').dataset.i]; showTip(ev, el.dataset.tt === 'v' ? wageTip(r) : playerBars(r, null)); });
      host.addEventListener('mouseleave', hideTip);
      fb.bind(v, draw); let w0 = 0; const fit = el => { if (el.clientWidth === w0) return; w0 = el.clientWidth; nar = cardW(el) <= 620; draw(); }; fit(host); mount(host, fit);
  };
/* 56_squad_eval.js: Squad Planner evaluation: a player's percentile in any position group, the per-group needs report,
   the draft XI against the league's lineups (centred, 42_models_dotpage.js) and the plan checks. */
  /* Position percentile in group g. In the player's own group it is posPct; elsewhere their GAR moves by the difference in replacement level. */
  function pctAt(r, g) {
    if (g === r.grp) return posPct(r);
    const pool = LEAGUE.filter(q => q.grp === g);
    return pool.length ? pctRank(pool, { gar: r.gar + META.repl[r.grp].total - META.repl[g].total }, q => q.gar) : null;
  }

  function groupReport(plan, g) {
    const all = CLUB.map((r, i) => i);
    const natural = i => homeGroup(CLUB[i]) === g;
    const cand = tier => all.filter(i => plan.tier(i) === tier && (natural(i) || plan.coversGroup(i, g)))
      .sort((a, b) => Number(natural(b)) - Number(natural(a)) || (pctAt(CLUB[b], g) ?? 0) - (pctAt(CLUB[a], g) ?? 0));
    const slots = plan.tactic.slots.map((_, n) => n).filter(n => slotGroup(plan.tactic, n) === g);
    const starters = slots.filter(n => plan.playerAt(n) != null).map(n => plan.playerAt(n));
    const bench = cand('bench'), deep = cand('deep');
    const inXI = all.filter(i => plan.tier(i) === 'xi' && plan.groupOf(i) !== g && plan.coversGroup(i, g));
    const backups = bench.concat(deep, inXI);
    const others = all.filter(i => plan.tier(i) === 'others' && natural(i)).sort((a, b) => CLUB[b].min - CLUB[a].min);
    const out = all.filter(i => plan.tier(i) === 'out' && natural(i));
    const mean = list => list.length ? d3.mean(list, i => pctAt(CLUB[i], g)) : null;
    const target = plan.target(g), missStart = slots.length - starters.length, missBack = Math.max(0, target - backups.length);
    const flags = [];
    if (missStart) flags.push(missStart + ' starting slot' + (missStart > 1 ? 's' : '') + ' empty');
    if (missBack) flags.push(missBack + ' backup' + (missBack > 1 ? 's' : '') + ' short');
    if (target && !bench.length && backups.length) flags.push('No bench cover');
    if (backups.length && backups.every(i => inXI.includes(i))) flags.push('Covered only by starters');
    const startPct = mean(starters), backPct = mean(bench.concat(deep));
    return { g, slots, starters, bench, deep, inXI, backups, others, out, target, missing: missStart + missBack, flags,
      startPct, backPct, drop: startPct != null && backPct != null ? startPct - backPct : null,
      top: LEAGUE.filter(r => r.grp === g && !r.club).sort((a, b) => b.gar - a.gar).slice(0, 3) };
  }

  /* One tactic slot as a row of the same shape as a group row: its starter, and the group's players who can cover it
     (their group, or a cover position set on this slot's in or out of possession position). */
  function slotReport(plan, n, rep) {
    const slot = plan.tactic.slots[n], codes = [slot.ip.position, slot.oop.position], i = plan.playerAt(n);
    const can = j => j !== i && (homeGroup(CLUB[j]) === rep.g || plan.cover(j).some(p => codes.includes(p)));
    const bench = rep.bench.filter(can), deep = rep.deep.filter(can), inXI = rep.inXI.filter(can), backups = bench.concat(deep, inXI);
    const mean = list => list.length ? d3.mean(list, j => pctAt(CLUB[j], rep.g)) : null;
    const startPct = i == null ? null : pctAt(CLUB[i], rep.g), backPct = mean(bench.concat(deep));
    const flags = (i == null ? ['Starter empty'] : []).concat(backups.length ? [] : ['No cover']);
    return { ...rep, n, slot, slots: [n], starters: i == null ? [] : [i], bench, deep, inXI, backups, others: rep.others.filter(can), out: rep.out.filter(can),
      target: 0, missing: (i == null) + !backups.length, flags, startPct, backPct, drop: startPct != null && backPct != null ? startPct - backPct : null };
  }

  /* Draft XI as raw per-90 sums against other clubs' estimated lineups, centred on the average complete lineup. */
  function xiReport(plan) {
    const xs = plan.starters();
    if (!validXI(xs)) return null;
    const rows = centerTeamComponents(lineupTeamRows(xs).filter(t => t.n === 11));
    const me = rows.find(t => t.club);
    const part = k => {
      const vals = rows.flatMap(t => t[k] == null ? [] : [t[k]]);
      if (me[k] == null) return { k, v: null };
      return { k, v: me[k], rank: 1 + vals.filter(x => x > me[k]).length, n: vals.length, tier: teamTier(teamPct(me[k], vals)) };
    };
    return { parts: ['gs', 'gc', 'gp', 'gg', 'total'].map(part), n: rows.length };
  }

  function planChecks(plan, reports) {
    const out = [], names = list => list.map(i => surnameOf(CLUB[i].name)).join(', ');
    const empty = plan.tactic.slots.flatMap((s, n) => plan.playerAt(n) == null ? [s.ip.position] : []);
    if (empty.length) out.push({ bad: true, text: 'Empty starting slots: ' + empty.join(', ') + '.' });
    if (plan.benchCount() > plan.benchSlots()) out.push({ bad: true, text: 'Bench over its limit: ' + plan.benchCount() + ' players for ' + plan.benchSlots() + ' places.' });
    const benchGK = CLUB.some((r, i) => plan.tier(i) === 'bench' && (homeGroup(r) === 'GK'));
    if (!benchGK) out.push({ bad: true, text: 'No goalkeeper on the bench.' });
    const moved = plan.changedSlots();
    if (moved.length) out.push({ bad: true, text: 'The tactic changed since this plan was committed. Check the starters at ' +
      moved.map(n => slotLabel(plan.tactic.slots[n])).join(', ') + '.' });
    const sole = CLUB.map((_, i) => i).filter(i => plan.tier(i) === 'xi' && reports.filter(rep => rep.backups.length === 1 && rep.backups[0] === i).length >= 2);
    if (sole.length) out.push({ bad: true, text: names(sole) + (sole.length > 1 ? ' are' : ' is') + ' the only cover for two or more groups while starting.' });
    const uncovered = reports.filter(rep => !rep.backups.length && rep.target).map(rep => rep.g);
    if (uncovered.length) out.push({ bad: true, text: 'No cover at all: ' + uncovered.join(', ') + '.' });
    const away = plan.tactic.slots.flatMap((_, n) => { const i = plan.playerAt(n); return i != null && homeGroup(CLUB[i]) !== slotGroup(plan.tactic, n) ? [i] : []; });
    if (away.length) out.push({ bad: false, text: 'Starting outside their export position group: ' + names(away) + ' (marked *).' });
    return out;
  }
/* 56_squad_strength.js: the Squad Planner row header figures. Strength weights each player by expected minutes: per slot the
   starter 85%, the first backup 12%, the second 3% (an estimate until it is measured from the league exports). An empty share
   counts as the league's worst value (percentile 0, the group's lowest GAR/90), so a missing player is worse than a weak one.
   A player with too few minutes counts as replacement level.
   The gap is against the median of the other clubs, with their players in minutes order taking the same shares. */
  const SHARE = [0.85, 0.12, 0.03];
  /* Not ours to count on next season: the contract is ending, the player is only here on loan, is transfer listed or is marked
     as leaving. Marking a player as re-signing overrides all of these. */
  const leaving = (plan, i) => {
    const r = CLUB[i], set = plan.flags ? plan.flags(i) : [];
    return !set.includes('resigning') && (set.includes('leaving') || r.ending || Boolean(r.ol) || r.ts === 'Listed');
  };
  const garFloor = g => d3.min(LEAGUE.filter(r => r.grp === g && r.gar != null), r => r.gar) ?? 0;
  const replacementPct = g => pctRank(LEAGUE.filter(q => q.grp === g && q.eligible), { gar: 0 }, q => q.gar);
  /* starters and backups are lists of player rows, best backups first; k slots */
  function shareStrength(starters, backups, k, g, pct) {
    const floor = garFloor(g), w = [], put = (r, s) => w.push({ r, s });
    for (let n = 0; n < k; n++) put(starters[n], SHARE[0]);
    for (let n = 0; n < 2 * k; n++) put(backups[n], n < k ? SHARE[1] : SHARE[2]);
    const tot = d3.sum(w, x => x.s), replacement = replacementPct(g);
    /* too few minutes to judge (r.low): a player all the same, so league replacement level, which is 0 GAR/90 */
    return { str: d3.sum(w, x => x.s * (!x.r ? 0 : x.r.low ? replacement : pct(x.r) ?? 0)) / tot,
      gar: d3.sum(w, x => x.s * (!x.r ? floor : x.r.low ? 0 : x.r.gar ?? floor)) / tot };
  }
  const medianCache = new Map();
  function leagueMedian(g, k) {
    const key = g + '|' + k;
    if (!medianCache.has(key)) {
      const teams = d3.groups(LEAGUE.filter(r => r.grp === g && !r.club), r => r.team);
      medianCache.set(key, d3.median(teams, ([, rs]) => {
        const by = rs.slice().sort((a, b) => b.min - a.min);
        return shareStrength(by.slice(0, k), by.slice(k).sort((a, b) => (posPct(b) ?? 0) - (posPct(a) ?? 0)), k, g, posPct).str;
      }) ?? 50);
    }
    return medianCache.get(key);
  }
  /* Header figures and statuses (worst first, wording set by the user) for a group row or a position row. */
  function rowHeader(plan, rep) {
    const g = rep.g, k = rep.slots.length, P = i => CLUB[i], at = r => r.low ? null : pctAt(r, g);
    const starters = rep.slots.map(n => plan.playerAt(n)).filter(i => i != null).map(P); // the injured count too, until taken out by hand
    const backs = rep.bench.map(P).sort((a, b) => (at(b) ?? -1) - (at(a) ?? -1));
    const s = shareStrength(starters, backs, k, g, at), med = leagueMedian(g, k);
    const deep = rep.bench.concat(rep.deep), miss = k - starters.length, flags = [];
    if (miss) flags.push(miss > 1 ? 'No Starters' : 'No Starter');
    if (rep.slot && !rep.backups.length) flags.push('No Cover');
    if (!rep.slot && rep.bench.length < rep.target) flags.push('Not Enough Backup');
    if (rep.backups.length && !rep.bench.length && (rep.slot || rep.target)) flags.push('No Bench Cover');
    if (rep.backups.length && rep.backups.every(i => plan.slotOf(i) >= 0)) flags.push('Covered Only By Starters');
    if (rep.out.length) flags.push(rep.out.length + ' Unavailable');
    const exp = rep.starters.concat(deep).filter(i => leaving(plan, i)).length;
    if (exp) flags.push(exp + ' Expiring');
    if (deep.length && deep.every(i => CLUB[i].low)) flags.push('Backups Unproven');
    const mean = list => list.length && list.some(i => !CLUB[i].low) ? d3.mean(list.filter(i => !CLUB[i].low), i => CLUB[i].gar) : null;
    return { str: Math.round(s.str), gap: Math.round(s.str - med), garW: s.gar, flags,
      startGar: starters.length ? d3.sum(starters, r => r.gar ?? 0) : null, backGar: mean(deep), fewBack: deep.length > 0 && deep.every(i => CLUB[i].low) };
  }
  const statusSev = f => /No Starter|No Cover/.test(f) ? 1 : /Not Enough|No Bench|Only By/.test(f) ? 2 : /Unavailable|Expiring/.test(f) ? 3 : 4;
/* 57_page_squad_planner.js: Squad Planner page, being rebuilt in stages: group headers, the positions laid out as a pitch (header,
   starter, two covers), the bench and the pool. Placements live in 55_squad_board.js; dragging in 57_squad_dnd.js. */
  PAGE.needs = function (v) {
    const board = squadBoard(META.club === 'Greenock Morton'); // for now Morton starts with everyone in the pool
    const item = (badge, name) => '<span class="splg">' + badge + name + '</span>';
    const legend = '<span class="spkey"><span class="splgset" aria-label="Statuses from the export">' +
      Object.entries(DATA_STATUSES).map(([k, [short, name]]) => item('<span class="spdes ' + k + '">' + short + '</span>', name)).join('') +
      '</span><span class="splgset drag" aria-label="Drag one of these onto a player, drag it off to remove">' +
      Object.keys(DESIGNATIONS).map(k => item(desigBadge(k), DESIGNATIONS[k][1])).join('') + '</span></span><span class="spmsg" role="status"></span>';
    v.innerHTML = '<div class="page sppg">' + ph('Squad Planner', '', legend + '<span class="sphdacts"><button type="button" class="spbtn" data-undo>Undo</button><button type="button" class="spbtn" data-redo>Redo</button><button type="button" class="spbtn" data-reset>Reset</button><button type="button" class="spbtn primary" data-commit>Commit</button><button type="button" class="spbtn" data-export>Export setup</button><a class="spbtn" href="#targets">Find targets</a></span>') +
      '<div class="spsplit"><section class="spmainsec" aria-label="Main"><div class="sprows"><div class="spgcol"></div><div class="spfield"></div></div></section>' +
      '<div class="spcol"><section class="spbenchsec" aria-label="Bench"></section><section class="sppoolsec" data-zone="pool" aria-label="Pool"></section></div></div></div>';
    const page = v.querySelector('.sppg'), main = v.querySelector('.spmainsec'), rows = main.firstChild;
    const phoneMq = matchMedia('(max-width:900px), (max-width:1000px) and (max-height:500px) and (orientation:landscape)');

    const drawBench = () => {
      const n = board.benchSlots();
      v.querySelector('.spbenchsec').innerHTML = '<div class="spbenchhd"><span>Bench</span><span class="spbench" role="group" aria-label="Bench slots"><button type="button" data-bench="-1" aria-label="Fewer bench slots">&minus;</button>' +
        '<b class="num">' + n + '</b><button type="button" data-bench="1" aria-label="More bench slots">+</button></span></div><ol class="spslots">' +
        Array.from({ length: n }, (_, k) => { const i = board.benchAt(k); return '<li data-zone="bench" data-n="' + k + '" aria-label="Bench slot ' + (k + 1) + '">' + (i == null ? '' : spChip(board, i, homeGroup(CLUB[i]), 'bench')) + '</li>'; }).join('') + '</ol>';
    };
    const drawMain = () => {
      rows.querySelector('.spgcol').innerHTML = ['ST', 'Wide/AM', 'CM/DM', 'FB/WB', 'CB', 'GK'].filter(g => GROUPS.includes(g)).map(g => rowHeaderHtml(board, board.groupReport(g))).join('');
      const unit = rep => {
        const k = rep.n, i = board.playerAt(k), slot = board.tactic.slots[k], covers = board.covers(k);
        return '<div class="spline" data-zone="head" data-pos="' + k + '">' + positionHeaderHtml(board, rep) +
          '<div data-zone="start">' + (i == null ? spNeed(slotLabel(slot), k) : spChip(board, i, rep.g, slotLabel(slot), k)) + '</div>' +
          '<ol class="spcovers" aria-label="Cover for ' + esc(slotLabel(slot)) + '">' + Array.from({ length: COVER_SLOTS }, (_, c) =>
            '<li data-zone="cover">' + (covers[c] == null ? '' : spMc(board, covers[c], board.designated(covers[c], k), k)) + '</li>').join('') + '</ol></div>';
      };
      const list = board.tactic.slots.map((_, k) => board.slotReport(k));
      rows.querySelector('.spfield').innerHTML = pitchLines(list).map(line => '<div class="sppline' + (line.wide ? ' wide' : '') + (line.flank ? ' flank' : '') + '">' + line.reps.map(unit).join('') + '</div>').join('');
    };
    /* Lines from attack (top) to goalkeeper, each running left to right. */
    const pitchLines = list => {
      const code = rep => board.tactic.slots[rep.n].ip.position;
      const line = c => c === 'GK' ? 7 : /^ST/.test(c) ? 0 : /^AM/.test(c) ? 1 : /^DM/.test(c) ? 3 : /^M/.test(c) ? 2 : /^WB/.test(c) ? 4 : /^D(L|R)$/.test(c) ? 5 : 6;
      const across = c => /CL$/.test(c) ? 1 : /CR$/.test(c) ? 3 : /L$/.test(c) ? 0 : /R$/.test(c) ? 4 : 2;
      return d3.range(8).map(y => {
        const reps = list.filter(r => line(code(r)) === y).sort((a, b) => across(code(a)) - across(code(b)));
        const outer = r => across(code(r)) === 0 || across(code(r)) === 4;
        return { reps, wide: reps.some(outer), flank: reps.every(outer) };
      }).filter(l => l.reps.length);
    };
    /* The pool holds everyone not placed anywhere, best GAR first. */
    const drawPool = () => {
      const order = board.pool().sort((a, b) => Number(CLUB[a].low) - Number(CLUB[b].low) || (CLUB[b].gar ?? -9) - (CLUB[a].gar ?? -9));
      v.querySelector('.sppoolsec').innerHTML = '<div class="spbenchhd"><span>Pool</span><span class="num">' + order.length + '</span></div><div class="spmcs">' + order.map(i => spMc(board, i)).join('') + '</div>';
    };
    /* Desktop: where the group headers go (left column, or along the top in one or two rows) is whichever lets the cards be largest. */
    /* A line with only wide positions can also be tucked between its neighbours, when nothing collides. */
    const PLACES = [0, 6, 3].flatMap(cols => [false, true].map(tuck => ({ cols, tuck })));
    const place = ({ cols, tuck }) => { rows.classList.toggle('top', cols > 0); rows.classList.toggle('tuck', tuck); rows.style.setProperty('--gc', cols || 1); };
    const clear = () => {
      const b = [...rows.querySelectorAll('.spfield .spline')].map(e => e.getBoundingClientRect()), f = rows.querySelector('.spfield').getBoundingClientRect();
      return b.every((r, i) => r.top >= f.top - 1 && r.bottom <= f.bottom + 1 && b.every((q, j) => i >= j || r.right + 4 < q.left || q.right + 4 < r.left || r.bottom + 2 < q.top || q.bottom + 2 < r.top));
    };
    const largest = () => {
      const fits = px => { rows.style.fontSize = px + 'px'; return rows.scrollHeight <= rows.clientHeight + 1 && rows.scrollWidth <= rows.clientWidth + 1 && clear(); };
      let lo = 6, hi = 32;
      for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      return Math.floor(lo * 4) / 4;
    };
    /* Then the group headers grow into whatever room is left, without taking any from the cards or passing their text size. */
    const growGroups = () => {
      const col = rows.querySelector('.spgcol'), head = col.querySelector('.sphd'), card = rows.querySelector('.spfield .spcard');
      if (!head || !card) return;
      const fits = px => { rows.style.setProperty('--gp', px + 'px'); return col.scrollHeight <= col.clientHeight + 1 && col.scrollWidth <= col.clientWidth + 1 && rows.scrollHeight <= rows.clientHeight + 1 && rows.scrollWidth <= rows.clientWidth + 1 && clear(); };
      let lo = parseFloat(getComputedStyle(head).fontSize), hi = parseFloat(getComputedStyle(card).fontSize);
      for (let k = 0; k < 7; k++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      rows.style.setProperty('--gp', Math.floor(lo * 4) / 4 + 'px');
    };
    const fit = () => {
      rows.style.fontSize = '';
      rows.style.removeProperty('--gp');
      place(PLACES[0]);
      fitSide();
      if (!phoneMq.matches && rows.clientHeight) {
        let best = null;
        PLACES.forEach(at => { place(at); const px = largest(); if (!best || px > best.px) best = { at, px }; });
        place(best.at);
        rows.style.fontSize = best.px + 'px';
        growGroups();
      }
      fitStatus(rows);
    };
    /* Bench and pool: shrink their text (and so the column) until every slot and pool card is inside without scrolling. */
    const side = v.querySelector('.spcol');
    /* A short window puts the bench in two columns rather than shrinking its text out of reading size. */
    const fitSide = () => {
      side.style.fontSize = '';
      side.classList.remove('two');
      if (phoneMq.matches || !side.clientHeight) return;
      const fits = () => { const list = side.querySelector('.spmcs'); return side.scrollHeight <= side.clientHeight + 1 && list.scrollHeight <= list.clientHeight + 1; };
      const shrink = floor => {
        side.style.fontSize = '';
        let px = parseFloat(getComputedStyle(side).fontSize);
        while (!fits() && px > floor) side.style.fontSize = (px -= .25) + 'px';
        return fits();
      };
      if (!shrink(8)) { side.classList.add('two'); shrink(6); }
    };
    const history = () => { v.querySelector('[data-undo]').disabled = !board.canUndo(); v.querySelector('[data-redo]').disabled = !board.canRedo(); };
    const redraw = () => { drawBench(); drawMain(); drawPool(); history(); fit(); };
    drawBench(); drawMain(); drawPool(); history();
    new ResizeObserver(() => { if (rows.isConnected) fit(); }).observe(main);

    page.addEventListener('click', e => {
      const b = e.target.closest('[data-bench]');
      if (b) { board.setBenchSlots(board.benchSlots() + +b.dataset.bench); redraw(); }
      else if (e.target.closest('[data-undo]')) { board.undo(); redraw(); }
      else if (e.target.closest('[data-redo]')) { board.redo(); redraw(); }
      else if (e.target.closest('[data-reset]')) { board.reset(); redraw(); }
      else if (e.target.closest('[data-commit]')) {
        const why = board.commit();
        if (why) say(why);
        else { sessionStorage.setItem('spcommitted', '1'); location.reload(); } // team figures are worked out at load
      }
      else if (e.target.closest('[data-export]')) downloadSquadSetup(board.exportSetup());
    });
    let hush = 0;
    const say = text => {
      const msg = v.querySelector('.spmsg');
      msg.textContent = text;
      clearTimeout(hush);
      if (text) hush = setTimeout(() => { msg.textContent = ''; }, 3500);
    };
    bindSquadDrag(page, board, redraw, say);
    if (sessionStorage.getItem('spcommitted')) { sessionStorage.removeItem('spcommitted'); say('Plan committed.'); }
  };
/* 57_page_tactic.js: Tactic page. Defines the shape only: eleven slots, each with a position and a role in both phases. Players are assigned in Squad Planner. */
  PAGE.tactic = function (v) {
    const base = JSON.stringify(committedTactic);
    let t = structuredClone(committedTactic);
    v.innerHTML = '<div class="page sppg sptactic">' +
      ph('Tactic', 'Positions and roles in and out of possession. Drag a player to move them; tap one to pick a role. Players are picked in <a href="#needs">Squad Planner</a>.') +
      '<div class="sptools"><label class="spname">Tactic name <input data-name type="text" maxlength="60"></label></div>' +
      '<div class="sppending" hidden><span>Unsaved tactic changes</span><button type="button" class="spbtn primary" data-commit>Commit</button>' +
      '<button type="button" class="spbtn" data-cancel>Cancel</button></div><ul class="spchecks" hidden></ul>' +
      '<div class="spbody spmorph"><aside class="spside"><span class="spphase" role="group" aria-label="Phase shown">' +
      '<button type="button" data-show="ip" aria-pressed="true">In possession</button><button type="button" data-show="oop" aria-pressed="false">Out of possession</button></span>' +
      '<div class="spshape"></div><ul class="spmoves"></ul><span class="splegend"><i></i>Moves between phases <i class="dot"></i>Role changes</span></aside>' +
      '<div class="spboards"><div class="sppitch" aria-label="Tactic shape">' + pitchLines + '</div></div></div>' +
      '<dialog class="spdialog" aria-labelledby="sp-tactic-title"><div class="spdlg"></div>' +
      '<form method="dialog"><button type="submit" class="spbtn">Close</button></form></dialog></div>';
    const boards = v.querySelector('.spboards'), pending = v.querySelector('.sppending'), checks = v.querySelector('.spchecks');
    const name = v.querySelector('[data-name]'), dialog = v.querySelector('.spdialog'), dlg = dialog.querySelector('.spdlg');
    name.value = t.name;
    const changed = () => JSON.stringify(t) !== base;
    function status(extra) {
      const probs = tacticProblems(t).concat(extra || []);
      pending.hidden = !changed();
      checks.hidden = !probs.length || !changed();
      checks.innerHTML = probs.map(p => '<li class="bad">' + esc(p) + '</li>').join('');
    }
    let show = 'ip';
    const pitch = v.querySelector('.sppitch'), shapeEl = v.querySelector('.spshape'), movesEl = v.querySelector('.spmoves');
    const shapeOf = phase => {
      const rows = {};
      t.slots.forEach(s => { const c = s[phase].position; if (c !== 'GK') rows[POSITIONS[c][3]] = (rows[POSITIONS[c][3]] || 0) + 1; });
      return Object.keys(rows).map(Number).sort((a, b) => b - a).map(y => rows[y]).join('-');
    };
    const INK_DARK = { GK: 1, 'FB/WB': 1, 'CM/DM': 1 };
    const spotStyle = code => pitchPoint(code) + ';--disc-ink:' + (INK_DARK[POSITIONS[code][1]] ? '#0f1b2d' : '#fff');
    const roleLabel = (s, ph) => '<abbr>' + esc(s[ph].role || '?') + '</abbr><b>' + esc(roleName(s[ph].position, ph, s[ph].role) || s[ph].role || '?') + '</b>';
    function place() {
      const other = show === 'ip' ? 'oop' : 'ip';
      t.slots.forEach((slot, n) => {
        const el = pitch.querySelector('[data-slot="' + n + '"]'), p = slot[show];
        el.parentElement.setAttribute('style', spotStyle(p.position));
        el.parentElement.classList.toggle('rolechg', !slotMoves(slot) && slot.ip.role !== slot.oop.role);
        el.dataset.phase = show;
        el.setAttribute('aria-label', 'Edit ' + phaseNames[show] + ' ' + POSITIONS[p.position][0] + ', role ' + (p.role || 'not set'));
        el.innerHTML = '<strong>' + esc(p.role || '?') + '</strong><span>' + p.position + '</span>';
      });
      pitch.querySelector('.spghosts').innerHTML = '<defs><marker id="sp-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerUnits="userSpaceOnUse" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L6 3L0 6z" fill="#d9a04a"/></marker></defs>' +
        t.slots.filter(slotMoves).map(s => {
        const [, , xo, yo] = POSITIONS[s[other].position];
        const [fx, fy] = POSITIONS[s.oop.position].slice(2), [tx, ty] = POSITIONS[s.ip.position].slice(2);
        const k = 0.28, sx = fx + (tx - fx) * k, sy = fy + (ty - fy) * k, ex = tx - (tx - fx) * k, ey = ty - (ty - fy) * k;
        return '<line x1="' + sx + '" y1="' + sy + '" x2="' + ex + '" y2="' + ey + '" marker-end="url(#sp-arrow)"/><ellipse cx="' + xo + '" cy="' + yo + '" rx="4.6" ry="3"/>';
      }).join('');
      shapeEl.innerHTML = ['ip', 'oop'].map(ph => '<b class="' + (ph === show ? 'on' : '') + '">' + shapeOf(ph) + '</b>').join('<i>\u2192</i>');
      const mini = (s, ph) => {
        const o = ph === 'ip' ? 'oop' : 'ip', moved = slotMoves(s), rc = s.ip.role !== s.oop.role;
        if (!moved && !rc) return '<span class="spmini same" title="Same in both phases">=</span>';
        return '<span class="spmini" title="' + phaseNames[o] + ': ' + esc(roleName(s[o].position, o, s[o].role) || s[o].role || '?') + ' at ' + s[o].position + '"><i>' + (o === 'ip' ? 'In' : 'Out') + '</i>' +
          (moved ? '<em class="spmpos">' + s[o].position + '</em>' : '') + (rc ? '<b class="spmrole">' + esc(s[o].role || '?') + '</b>' : '') + '</span>';
      };
      const html = '<li class="spmhd">' + phaseNames[show] + '</li>' + t.slots.map((s, n) =>
        '<li' + (slotMoves(s) || s.ip.role !== s.oop.role ? ' class="chg"' : '') + ' style="--i:' + n + '"><button type="button" data-slot="' + n + '" style="--position-color:' + grpColor(POSITIONS[s[show].position][1]) + '">' +
        '<em class="sppos">' + s[show].position + '</em><span class="sptext"><span class="sprl"><b class="sprtile">' + roleLabel(s, show) + '</b>' + mini(s, show) + '</span>' +
        '<small>' + esc(roleNote(s[show].position, show, s[show].role)) + '</small></span></button></li>').join('');
      tacticListSwap(movesEl, html, movesEl._show && movesEl._show !== show);
      movesEl._show = show;
      v.querySelectorAll('.spphase [data-show]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.show === show)));
    }
    function draw() {
      pitch.querySelectorAll('.spspot').forEach(e => e.remove());
      if (!pitch.querySelector('.spghosts')) pitch.insertAdjacentHTML('beforeend', '<svg class="spghosts" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>');
      pitch.insertAdjacentHTML('beforeend', t.slots.map((slot, n) =>
        '<div class="spspot' + (slotMoves(slot) ? ' moved' : '') + '"><button type="button" data-slot="' + n + '"></button></div>').join(''));
      place();
      status();
    }
    let noClick = false;
    const after = n => { draw(); boards.querySelector('.spspot [data-slot="' + n + '"]')?.focus({ preventScroll: true }); };
    bindTacticDrag(pitch, {
      phase: () => show, slots: () => t.slots, redraw: draw,
      suppressClick: () => { noClick = true; setTimeout(() => { noClick = false; }, 0); },
      move: (n, code) => { moveTacticSlot(t.slots, n, show, code); after(n); }
    });
    v.querySelector('.spmorph').addEventListener('click', e => {
      const b = e.target.closest('[data-slot]');
      if (!b || noClick) return;
      const phase = show, n = +b.dataset.slot;
      tacticRoleMenu(dlg, {
        phase, n, slot: t.slots[n],
        onRole: role => { t.slots[n][phase].role = role; dialog.close(); after(n); },
        onPosition: code => { moveTacticSlot(t.slots, n, phase, code); dialog.close(); after(n); }
      });
      dialog.showModal();
    });
    v.querySelector('.spphase').addEventListener('click', e => {
      const b = e.target.closest('[data-show]');
      if (b && b.dataset.show !== show) { show = b.dataset.show; place(); }
    });
    name.addEventListener('input', () => { t.name = name.value; status(); });
    pending.querySelector('[data-cancel]').addEventListener('click', () => { t = structuredClone(committedTactic); name.value = t.name; draw(); });
    pending.querySelector('[data-commit]').addEventListener('click', () => {
      t.name = t.name.trim();
      if (tacticProblems(t).length) { status(); return; }
      const next = { name: t.name, slots: t.slots };
      store.set(tacticKey, next);
      if (JSON.stringify(store.get(tacticKey)) !== JSON.stringify(next)) { status(['Your browser could not save the tactic.']); return; }
      regroupPlan(t);
      location.reload();
    });
    const body = v.querySelector('.spmorph');
    new ResizeObserver(() => {
      const r = body.getBoundingClientRect();
      body.style.setProperty('--pw', Math.max(0, Math.min(r.width - Math.max(300, r.width * .42) - 32, r.height * 68 / 105)) + 'px');
    }).observe(body);
    draw();
  };
/* 57_squad_card.js: the Squad Planner player card. It describes the player only (never where they are placed), keeps one fixed shape,
   and is the drag item. A player shown in a group other than their own uses the same card. */
  const garPctCache = new Map();
  /* Raw GAR per 90 against every league player with enough minutes, not only the player's position group. */
  const garPct = r => {
    if (r.low || r.gar == null) return null;
    if (!garPctCache.has(r)) garPctCache.set(r, pctRank(LEAGUE.filter(q => !q.low && q.gar != null), r, q => q.gar));
    return garPctCache.get(r);
  };
  const cardExpiry = r => r.ct === 'Month To Month' ? 'Monthly' : r.exp || '&ndash;';
  const cardChip = (p, txt, cls, tip) => p == null ? '<b class="value in-well v few ' + cls + '" data-htip="' + tip + '">few</b>' :
    '<b class="value in-well tiered v ' + cls + '" data-htip="' + tip + '" style="--tier:' + qTier(p).bg + ';--tier-ink:' + qTier(p).fg + '">' + txt + '</b>';
  /* A label on the card, the library's tag; colours that carry meaning are given as the tier. */
  const cardTag = (text, bg, fg, tip) => '<span class="value tag" style="--tier:' + bg + ';--tier-ink:' + fg + '"' + (tip ? ' data-htip="' + tip + '"' : '') + '>' + text + '</span>';
  /* Player i as a card rated for group g. note and drop are placement facts: they go to the label and the drop target, not onto the card. */
  function spChip(plan, i, g, note, drop) {
    const r = CLUB[i], [sur, first] = playerDisplayName(r.name).split(', ');
    const gp = r.low ? null : pctAt(r, g), ga = garPct(r);
    /* Best position first, then everywhere the game says the player can play. */
    const pos = '<i class="b">' + esc(r.pos || '&ndash;') + '</i>' + (r.posall && r.posall !== r.pos ? '<i data-htip="Can play ' + esc(r.posall) + '">' + esc(r.posall.replace(/ \(/g, '(').replace(/, /g, ' ')) + '</i>' : '');
    const tag = r.ts === 'Listed' ? cardTag('TL', 'rgb(144,164,174)', '#11151a', 'Transfer listed') : r.ls === 'Listed' ? cardTag('LL', 'rgb(128,222,234)', '#11151a', 'Loan listed') : '';
    const set = plan.flags ? plan.flags(i) : [], ending = r.ending && !set.includes('resigning');
    /* A loan and a contract running out are labels; any other date is plain text. */
    const deal = r.ol ? cardTag('Loan', 'rgb(41,182,246)', '#11151a', 'On loan from ' + esc(r.ol)) : ending ? cardTag(cardExpiry(r), 'rgb(190,195,203)', '#11151a') : '<span>' + cardExpiry(r) + '</span>';
    const mins = f0(r.min) + ' min';
    return '<button type="button" class="player-card spcard' +(plan.tier(i) === 'out' ? ' out' : '') + '" data-player="' + i + '" data-g="' + esc(g) + '"' +
      (drop != null ? ' data-drop-slot="' + drop + '"' : '') + ' aria-label="' + esc(r.name + ', ' + note.replace(/<[^>]+>/g, '')) + '">' +
      '<span class="nm"><b>' + esc(sur) + '</b>' + (first ? '<span>, ' + esc(first) + '</span>' : '') + '</span>' +
      cardChip(gp, gp == null ? '' : Math.round(gp), 'gp', r.low ? 'Too few minutes for a reliable percentile' : 'Percentile in ' + esc(g)) +
      cardChip(ga, r.gar == null ? '' : (r.gar >= 0 ? '+' : '&minus;') + Math.abs(r.gar).toFixed(2), 'gar', 'GAR per 90, coloured by percentile across the whole league') +
      '<span class="l gpl">' + esc(g) + ' %</span><span class="l garl">GAR/90</span>' +
      '<span class="pos' + ((r.posall || '').length > 16 ? ' long' : '') + '">' + pos + '</span>' +
      '<span class="meta">' + (r.age == null ? '&ndash;' : r.age + ' yrs') + ' &middot; ' + (r.low ? cardTag(mins, 'rgb(183,28,28)', '#fafcff', 'Too few minutes for a reliable percentile') : mins) + '</span>' +
      '<span class="ct">' + deal + tag + set.map(kind => desigBadge(kind, i)).join('') + '</span></button>';
  }
  /* Small card for the pool and cover slots: surname, GAR per 90 (coloured as on the full card) and any status set by hand.
     designated is true or false in a cover slot (true: on the bench) and left out in the pool. A cover who neither starts
     nor sits on the bench is outside the match day squad, so the card sits sunken.
     A player's primary position is the first one on the pitch they were put in. In any other they get the turned corner
     with the primary one on it. The bench does not count: a backup belongs there. k is the cover slot's position. */
  function spMc(board, i, designated, k) {
    const r = CLUB[i], ga = garPct(r), set = board.flags(i);
    const slots = board.tactic.slots, first = board.primaryOf(i);
    /* sunken: not in the match day squad, which is the starting XI and the bench */
    const outside = designated === false && !slots.some((_, n) => board.playerAt(n) === i);
    const from = k != null && first != null && first !== k ? slots[first].ip.position : '';
    return'<button type="button" class="player-card mini spmc' +(outside ? ' off-bench' : '') +(board.unavailable(i) ? ' out' : '') + (from ? ' covering' + (from.length > 3 ? ' wide' : '') + '" data-from="' + esc(from) : '') + '" data-player="' + i + '" aria-label="' + esc(r.name) + (designated ? ', designated backup' : '') + (from ? ', covering, primary position ' + esc(from) : '') + '"><b class="nm">' + esc(surnameOf(r.name)) + '</b><span class="mcv">' +
      set.map(kind => desigBadge(kind, i)).join('') + cardChip(ga, r.gar == null ? '' : (r.gar >= 0 ? '+' : '&minus;') + Math.abs(r.gar).toFixed(2), 'gar', '') + '</span></button>';
  }
/* 57_squad_dnd.js: pointer drag and drop for the Squad Planner (mouse, pen and touch). Players ([data-player]) are dragged as their full
   card; designations ([data-desig]) are dragged from the legend onto a player, or off a player to remove them. */
  function bindSquadDrag(host, board, redraw, say) {
    const zoneOf = el => {
      const z = el && host.contains(el) ? el.closest('[data-zone]') : null;
      if (!z) return null;
      const line = z.closest('[data-pos]');
      return { el: z, zone: z.dataset.zone, pos: line ? +line.dataset.pos : null, n: z.dataset.n == null ? null : +z.dataset.n };
    };
    /* The element of list under the pointer, or else the nearest one within reach, so a near miss still lands. */
    const nearest = (list, x, y, reach) => {
      let best = null, far = reach;
      list.forEach(el => {
        const r = el.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (d < far || (d === 0 && !best)) { best = el; far = d; }
      });
      return best;
    };
    /* Drop targets are whole areas: a position block (its starter card means "start", everywhere else in it means "cover"), a bench slot, the pool. */
    const targetAt = (x, y) => {
      const el = nearest(host.querySelectorAll('.spfield [data-pos], [data-zone="bench"], .sppoolsec'), x, y, 32);
      if (!el) return null;
      if (!el.dataset.pos) return zoneOf(el);
      const start = el.querySelector('[data-zone="start"]'), pos = +el.dataset.pos;
      return nearest([start], x, y, 1) ? { el: start, zone: 'start', pos, n: null } : { el, zone: 'head', pos, n: null };
    };
    const playerAt = (x, y) => nearest(host.querySelectorAll('[data-player]'), x, y, 12);
    /* The text size of the starter cards on screen, so a hovered or dragged card is exactly their size. */
    const cardSize = () => getComputedStyle(host.querySelector('.spfield .spcard')).fontSize;
    host.addEventListener('dragstart', e => e.preventDefault());
    host.addEventListener('pointerdown', down => {
      const badge = down.target.closest('[data-desig]'), el = badge || down.target.closest('[data-player]');
      if (!el || down.button !== 0) return;
      down.preventDefault();
      const i = badge ? (badge.dataset.of == null ? null : +badge.dataset.of) : +el.dataset.player, from = zoneOf(el);
      let ghost = null, over = null;
      const mark = t => { if (over === t) return; over?.classList.remove('spover'); over = t; over?.classList.add('spover'); };
      const move = e => {
        if (e.pointerId !== down.pointerId) return;
        if (!ghost) {
          if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) return;
          closeTip();
          const box = document.createElement('div');
          box.innerHTML = badge ? desigBadge(badge.dataset.desig) : spChip(board, i, homeGroup(CLUB[i]), '');
          ghost = box.firstChild;
          ghost.classList.add('spghost');
          if (!badge) ghost.style.fontSize = cardSize();
          ghost.removeAttribute('data-player');
          host.append(ghost);
          host.classList.add('spdragging');
          if (!badge) el.classList.add('splifted');
        }
        ghost.style.left = e.clientX + 'px';
        ghost.style.top = e.clientY + 'px';
        mark(badge ? playerAt(e.clientX, e.clientY) : targetAt(e.clientX, e.clientY)?.el || null);
      };
      const end = e => {
        if (e.pointerId !== down.pointerId) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        mark(null);
        if (!ghost) return;
        ghost.remove();
        host.classList.remove('spdragging');
        el.classList.remove('splifted');
        if (e.type === 'pointercancel') return;
        if (badge) {
          const on = playerAt(e.clientX, e.clientY), j = on ? +on.dataset.player : null;
          if (j != null && j === i) return;
          board.setFlags([[i, badge.dataset.desig, false], [j, badge.dataset.desig, true]].filter(c => c[0] != null));
          say('');
        } else {
          const to = targetAt(e.clientX, e.clientY);
          if (!to) return;
          say(board.move(i, from || { zone: 'pool' }, to, e.shiftKey));
        }
        redraw();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    });
    /* Hovering a mini card shows the full card. */
    let tipped = false;
    host.addEventListener('mousemove', e => {
      const m = host.classList.contains('spdragging') ? null : e.target.closest('.spmc');
      if (m) {
        const line = m.closest('[data-pos]'), i = +m.dataset.player;
        showTip(e, '<div class="spcardtip" style="--pc-size:' + cardSize() + '">' + spChip(board, i, line ? slotGroup(board.tactic, +line.dataset.pos) : homeGroup(CLUB[i]), '') + '</div>');
        tipped = true;
      } else if (tipped) { hideTip(); tipped = false; }
    });
    host.addEventListener('mouseleave', () => { if (tipped) { hideTip(); tipped = false; } });
  }
/* 57_squad_header.js: the Squad Planner's group header (two card rows tall) and position header, the library's .group-header and
   .position-header. The group header's name has a link to Targets; strength in the top right corner with the gap to the league median under it;
   statuses one per line, as many as fit, then an ellipsis (hover lists all); a table of starters and backups: percentile and GAR/90. */
  /* A figure on the header: in its tier colour, or a plain well when there is no percentile to colour it. */
  const hdValue = (v, txt, cls) => v == null ? '<b class="value in-well na ' + cls + '">' + txt + '</b>' :
    '<b class="value in-well tiered ' + cls + '" style="--tier:' + qTier(v).bg + ';--tier-ink:' + qTier(v).fg + '">' + txt + '</b>';
  const g2 = v => v == null ? '&ndash;' : (v >= 0 ? '+' : '&minus;') + Math.abs(v).toFixed(2);
  const gapText = gap => (gap > 0 ? '+' : gap < 0 ? '&minus;' : '&plusmn;') + Math.abs(gap);
  /* The gap to the median on the tier ramp: four points of ramp for each point of gap. */
  const gapPct = gap => Math.max(0, Math.min(99, 50 + gap * 4));
  const statusTip = (name, flags) => tipBox({ title: esc(name), sub: flags.length + ' status' + (flags.length > 1 ? 'es' : ''), lead: flags.map(f => esc(f)).join('<br>') });
  const strengthTip = (name, h, lead) => tipBox({ title: esc(name) + ' strength', hero: tipHero(gapText(h.gap), { t: qTier(h.str), p: h.str }, 'vs league median'), scale: tipBar(h.str, qTier(h.str)), lead,
    note: 'Weighted by expected minutes: starter 85%, first backup 12%, second 3%. An empty place counts as the league&rsquo;s worst, a player with too few minutes as replacement level.' });
  const targetsLink = '<a class="tg" href="#targets" data-htip="Find targets" aria-label="Find targets">&#8981;</a>';
  const gapBlock = h => '<span class="gpc">' + hdValue(gapPct(h.gap), gapText(h.gap), '') + '<small>vs median</small></span>';
  function rowHeaderHtml(plan, rep) {
    const h = rowHeader(plan, rep), nm = rep.slot ? slotLabel(rep.slot) : rep.g, few = h.fewBack ? 'few' : '&ndash;';
    const pct = (v, txt, cls) => hdValue(v, v == null ? txt : Math.round(v), 'c ' + cls);
    return '<div class="group-header sphd">' +
      '<span class="nm">' + esc(nm) + targetsLink + '</span>' +
      '<span class="sbox" data-ctip="' + esc(strengthTip(nm, h)) + '">' + hdValue(h.str, h.str, 'S') + gapBlock(h) + '</span>' +
      '<span class="sttm"' + (h.flags.length ? ' data-ctip="' + esc(statusTip(nm, h.flags)) + '"' : '') + '>' +
      h.flags.map(f => '<span class="sv' + statusSev(f) + '">' + esc(f) + '</span>').join('') + '<i class="more" hidden>&hellip;</i></span>' +
      (rep.slot ? '<span class="rl">' + esc(rep.g) + ' &middot; ' + esc(slotRoles(rep.slot)) + '</span>' : '') +
      '<span class="tl h1">%</span><span class="tl h2">GAR/90</span>' +
      '<span class="tl st">' + (rep.slot ? 'Starter' : 'Starters') + '</span>' + pct(rep.startPct, '&ndash;', 'sc') +
      hdValue(null, g2(h.startGar), 'x sg') +
      '<span class="tl bkl">Backups</span>' + pct(h.fewBack ? null : rep.backPct, few, 'bc') +
      hdValue(null, h.backGar == null ? few : g2(h.backGar), 'x bg') + '</div>';
  }
  /* The short statuses of rowHeader written out in full, for where there is room: [pattern, sentence]. */
  const STATUS_LONG = [
    [/^No Starters?$/, () => 'No starter is picked'],
    [/^No Cover$/, () => 'No cover is picked'],
    [/^No Bench Cover$/, () => 'None of the cover is on the bench'],
    [/^Covered Only By Starters$/, () => 'All of the cover is already starting elsewhere'],
    [/^(\d+) Unavailable$/, n => n + (n === '1' ? ' player is' : ' players are') + ' injured or suspended'],
    [/^(\d+) Expiring$/, n => n + (n === '1' ? ' player' : ' players') + ' may not be here next season'],
    [/^Backups Unproven$/, () => 'No backup has played enough minutes to be rated']];
  const statusLong = f => { for (const [re, say] of STATUS_LONG) { const m = re.exec(f); if (m) return say(m[1]); } return f; };
  /* Position header: the card's width, joined to the top of the player card. Name, a mark when there is any status, and the
     strength as the large percentile. Statuses and backups are in the header's tooltip. */
  function positionHeaderHtml(plan, rep) {
    const h = rowHeader(plan, rep), nm = slotLabel(rep.slot), flags = h.flags.map(statusLong);
    const backs = h.fewBack ? 'too few minutes to rate' : rep.backPct == null ? 'none on the bench' : Math.round(rep.backPct) + ' &middot; ' + g2(h.backGar) + ' GAR/90';
    const tip = strengthTip(nm, h, 'Backups <b>' + backs + '</b>' + flags.map(f => '<br>' + esc(f)).join(''));
    return '<div class="position-header sphd bar" data-ctip="' + esc(tip) + '">' +
      '<span class="nm">' + esc(nm).replace(/\u2192.*/, '<i class="to">$&</i>') + '</span>' +
      (flags.length ? '<span class="st" role="img" aria-label="' + esc(flags.join(', ')) + '">' + ICONS.alert + '</span>' : '') +
      tierLarge({ t: qTier(h.str), p: h.str }, gapText(h.gap) + ' vs median') + '</div>';
  }
  /* One status per line beside the strength box, as many as fit above the table; an ellipsis line when some are left over. */
  function fitStatus(root) {
    root.querySelectorAll('.sphd .sttm').forEach(b => {
      const hd = b.closest('.sphd'), box = hd.querySelector('.sbox'), more = b.querySelector('.more'), it = [...b.querySelectorAll(':scope>span')];
      b.style.paddingRight = (box.getBoundingClientRect().width + 6) + 'px';
      more.hidden = true; it.forEach(e => { e.hidden = false; });
      if (!it.length) return;
      const lim = Math.min(...[...hd.querySelectorAll('.h1,.rl')].map(e => e.getBoundingClientRect().top)) - 2;
      const fits = () => it.concat(more).every(e => e.hidden || e.getBoundingClientRect().bottom <= lim);
      if (fits()) return;
      more.hidden = false;
      for (let k = it.length - 1; k > 0; k--) { it[k].hidden = true; if (fits()) break; }
    });
  }
/* 57_squad_views.js: Squad Planner rows: by position group (main) or by tactic position, a setting of the one planner page. Markup only; events live in the page. */
  const spNeed = (text, n) => n == null ? '<span class="player-card spcard need">' + cardTag('Need ' + text, 'rgb(183,28,28)', '#fafcff') + '<small>no player</small></span>' :
    '<button type="button" class="player-card spcard need" data-need-slot="' + n + '" data-drop-slot="' + n + '">' + cardTag('Need ' + text, 'rgb(183,28,28)', '#fafcff') + '<small>drag a player</small></button>';
  const coverNote = (plan, i, g) => {
    const codes = plan.cover(i).filter(p => positionGroup(p) === g);
    return codes.length && homeGroup(CLUB[i]) !== g ? 'covers ' + codes.join(' ') : f0(CLUB[i].min) + ' min';
  };
  const spBlock = (label, count, tier, g, body) => '<div class="spblk"' + (tier ? ' data-drop-tier="' + tier + '" data-g="' + esc(g) + '"' : '') + '>' +
    '<div class="spcap">' + label + (count == null ? '' : ' <span class="num">' + count + '</span>') + '</div><div class="spchips">' + (body || '<span class="spnone">&ndash;</span>') + '</div></div>';
  const listingTags = r => (r.ts === 'Listed' ? ' &middot; <em>Transfer Listed</em>' : r.ls === 'Listed' ? ' &middot; <em>Loan Listed</em>' : '');

  function needsRow(plan, rep) {
    const g = rep.g;
    const stepper = '<span class="spstep" title="How many backups this group should have"><span>Target</span><button type="button" data-target="' + esc(g) + '" data-d="-1" aria-label="Fewer ' + esc(g) + ' backups">&minus;</button>' +
      '<b class="num">' + rep.target + '</b><button type="button" data-target="' + esc(g) + '" data-d="1" aria-label="More ' + esc(g) + ' backups">+</button></span>';
    const starters = rep.slots.map(n => {
      const i = plan.playerAt(n), slot = plan.tactic.slots[n];
      return i == null ? spNeed(slotLabel(slot), n) : spChip(plan, i, g, slotLabel(slot) + ' &middot; ' + esc(slotRoles(slot)), n);
    }).join('');
    const short = rep.slot ? 0 : Math.max(0, rep.target - rep.backups.length);
    const bench = rep.bench.map(i => spChip(plan, i, g, coverNote(plan, i, g))).join('') + Array.from({ length: short }, () => spNeed('Backup')).join('');
    return '<div class="sprow" data-group="' + esc(g) + '">' + '<div class="spmain">' + rowHeaderHtml(plan, rep) +
      spBlock('Starters', rep.starters.length + '/' + rep.slots.length, null, g, starters) + '</div>' +
      '<div class="spsquad">' +
      spBlock('Bench', rep.bench.length + (rep.slot ? '' : '</span>' + stepper + '<span>'), 'bench', g, bench) +
      spBlock('Deep cover', rep.deep.length, 'deep', g, rep.deep.map(i => spChip(plan, i, g, coverNote(plan, i, g))).join('')) +
      (rep.inXI.length ? spBlock('Starter cover', rep.inXI.length, null, g, rep.inXI.map(i => spChip(plan, i, g, 'in XI &middot; ' + slotLabel(plan.tactic.slots[plan.slotOf(i)]))).join('')) : '') +
      spBlock('Others', rep.others.length, 'others', g, rep.others.map(i => spChip(plan, i, g, f0(CLUB[i].min) + ' min')).join('')) +
      (rep.out.length ? spBlock('Unavailable', rep.out.length, 'out', g, rep.out.map(i => spChip(plan, i, g, 'unavailable')).join('')) : '') + '</div>' +
      '<div class="sptop"><div class="spcap">Best in the league</div><div class="spchips">' + rep.top.map((r, q) => {
        const t = qTier(posPct(r));
        return '<span class="spchip lg" data-league="' + esc(g) + ':' + q + '"><b class="sprt" style="background:' + t.bg + ';color:' + t.fg + '">' + nthP(posPct(r)) + '</b>' +
          '<span class="nm">' + esc(surnameOf(r.name)) + '</span><small>' + esc(r.team) + (r.wlo != null ? ' &middot; ' + kfmt(wageMid(r)) : '') + listingTags(r) + '</small></span>';
      }).join('') + '</div></div></div>';
  }

  /* byPos: one row per tactic slot instead of per group; same row shape, columns and sort. */
  function needsView(plan, reports, sort, byPos) {
    const base = byPos ? plan.tactic.slots.map((_, n) => slotReport(plan, n, reports.find(r => r.g === slotGroup(plan.tactic, n)))) : reports;
    const rows = base.slice().sort((a, b) => sort === 'need' ? (b.missing - a.missing) || (rowHeader(plan, a).str - rowHeader(plan, b).str) : (byPos ? a.n - b.n : GROUPS.indexOf(a.g) - GROUPS.indexOf(b.g)));
    const how = esc(rampStrip() + '<br>' + '<b>Strength</b> weights players by expected minutes: per place the starter 85%, first backup 12%, second 3%; an empty place counts as the league&rsquo;s worst, a player with too few minutes as replacement level. The gap compares it with the median of the other clubs. Percentiles follow the draft.');
    return '<div class="spneeds"><div class="sphead"><span class="sphow" data-ctip="' + how + '">' + 'Main &#9432;</span><span>Bench</span><span>Best in the league</span></div>' + rows.map(rep => needsRow(plan, rep)).join('') + '</div>';
  }
/* 57_tactic_input.js: Tactic page input. Drag a disc to a position (mouse or touch); tap a disc for the role menu. */
  /* Move slot n to position code in one phase; a slot already there takes the old spot. In possession, an out-of-possession spot that matched follows along. */
  function moveTacticSlot(slots, n, phase, code) {
    const slot = slots[n], old = slot[phase].position;
    if (old === code) return;
    const swap = (ph, from, to) => {
      const clash = slots.find((s, k) => k !== n && s[ph].position === to);
      if (clash) clash[ph].position = from;
      slot[ph].position = to;
    };
    if (phase === 'ip' && slot.oop.position === old) swap('oop', old, code);
    swap(phase, old, code);
    /* A role the new position does not offer falls back to the position's first role, as in the game. */
    for (const s of slots) for (const ph of ['ip', 'oop'])
      if (!roleAllowed(s[ph].position, ph, s[ph].role)) s[ph].role = rolesFor(s[ph].position, ph)[0][0];
  }

  function bindTacticDrag(pitch, ctx) {
    let drag = null;
    const targets = document.createElement('div');
    targets.className = 'sptargets';
    targets.hidden = true;
    pitch.appendChild(targets);
    const nearest = (x, y, gk) => {
      let best = null, d = Infinity;
      for (const [code, [, , px, py]] of Object.entries(POSITIONS)) {
        if ((code === 'GK') !== gk) continue;
        const dd = (px - x) ** 2 + ((py - y) * 105 / 68) ** 2;
        if (dd < d) { d = dd; best = code; }
      }
      return best;
    };
    pitch.addEventListener('pointerdown', e => {
      const b = e.target.closest('.spspot [data-slot]');
      if (!b || e.button > 0) return;
      drag = { b, n: +b.dataset.slot, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, code: null };
    });
    pitch.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
        drag.on = true;
        drag.b.setPointerCapture(drag.id);
        const phase = ctx.phase(), taken = new Set(ctx.slots().map(s => s[phase].position));
        targets.innerHTML = Object.entries(POSITIONS).filter(([code]) => (code === 'GK') === (drag.n === 0)).map(([code, [, , x, y]]) =>
          '<span data-code="' + code + '" class="' + (taken.has(code) ? 'taken' : '') + '" style="--x:' + x + '%;--y:' + y + '%">' + code + '</span>').join('');
        targets.hidden = false;
        drag.b.parentElement.classList.add('dragging');
      }
      const r = pitch.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
      drag.b.parentElement.style.setProperty('--x', x + '%');
      drag.b.parentElement.style.setProperty('--y', y + '%');
      drag.code = nearest(x, y, drag.n === 0);
      targets.querySelectorAll('span').forEach(s => s.classList.toggle('near', s.dataset.code === drag.code));
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.on) return;
      targets.hidden = true;
      d.b.parentElement.classList.remove('dragging');
      ctx.suppressClick();
      if (e.type === 'pointerup' && d.code) ctx.move(d.n, d.code);
      else ctx.redraw();
    };
    pitch.addEventListener('pointerup', end);
    pitch.addEventListener('pointercancel', end);
  }

  /* Role menu: the roles the game offers at this position in this phase, plus a position list for keyboards. */
  function tacticRoleMenu(dlg, { phase, n, slot, onRole, onPosition }) {
    const cur = slot[phase], [label] = POSITIONS[cur.position];
    const opts = Object.entries(POSITIONS).filter(([code]) => (code === 'GK') === (n === 0)).map(([code, [l]]) => [code, code + ' \u00B7 ' + l]);
    dlg.innerHTML = '<h2 id="sp-tactic-title">' + esc(cur.position + ' \u00B7 ' + label) + ' <small>' + phaseNames[phase] + '</small></h2>' +
      '<h3>Role</h3><div class="sproles">' + rolesFor(cur.position, phase).map(([code, name]) =>
        '<button type="button" class="' + (code === cur.role ? 'on' : '') + '" data-pick="' + code + '"><b>' + esc(name) + '</b><span>' + code + '</span></button>').join('') + '</div>' +
      '<h3>Position</h3>' + dropdown({ k: 'tactic-position', label: 'Position', opts }) +
      '<p class="hint">You can also drag the disc on the pitch. A slot already in that position swaps places.</p>';
    dlg.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => onRole(b.dataset.pick)));
    const dd = dlg.querySelector('.dd');
    dropSet(dd, cur.position);
    dropBind(dd, value => onPosition(value));
  }

  /* tacticListSwap(list, html, animate): puts html into the Tactic change list. On a phase switch the mini pairs dip out and the main tiles fade,
     then the new phase fades in and its mini pairs slide in from the left. A newer call cancels a swap still running. */
  function tacticListSwap(list, html, animate) {
    const token = list._swap = (list._swap || 0) + 1;
    const main = '.sppos,.sprtile>*,.spmoves small', ease = 'cubic-bezier(.3,.7,.2,1)';
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches || !list.querySelector('.spmini')) { list.innerHTML = html; return; }
    const outs = [];
    list.querySelectorAll('button[data-slot]').forEach((b, i) => {
      const o = { duration: 140, delay: i * 25, fill: 'forwards' }, m = b.querySelector('.spmini');
      if (m) outs.push(m.animate([{ opacity: getComputedStyle(m).opacity, transform: 'none' }, { opacity: 0, transform: 'translateY(6px)' }], o).finished);
      b.querySelectorAll(main).forEach(e => outs.push(e.animate([{ opacity: 1 }, { opacity: 0 }], o).finished));
    });
    Promise.all(outs).catch(() => {}).then(() => {
      if (list._swap !== token) return;
      list.innerHTML = html;
      list.querySelectorAll('button[data-slot]').forEach(b => {
        b.querySelectorAll(main).forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'backwards' }));
        const m = b.querySelector('.spmini');
        if (m) m.animate([{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: getComputedStyle(m).opacity, transform: 'none' }], { duration: 260, delay: 160, easing: ease, fill: 'backwards' });
      });
    });
  }
/* 58_page_trends_stats.js: Pages: Trends, Age and Development, Chart Builder, stat pages. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.trends = function (v) {
      if (META.trends.points.length < 2) { v.innerHTML = '<div class="page k">' + ph('Trends', 'Needs at least two archived league matches', '') + '<div class="card"><p class="hint" style="padding:18px">There is no history to draw yet. After each league match, copy that match&rsquo;s club export into the save&rsquo;s archive folder as <b>archive/league_match&lt;N&gt;/</b> and rebuild: every archived match becomes one point on the lines.</p></div></div>'; return; }
      const st = { grp: 'All', who: 'reg' };
      const fb = filterBar(st, [POSF, { k: 'who', label: 'Players', opts: [['reg', f0(META.min_minutes) + '+ Min'], ['all', 'All Players']] }]);
      v.innerHTML = cardPage('Trends', 'Goals Above Replacement after each archived league match. It is cumulative, so early points jump about.', [{ snap: 'page', filters: fb.html, legend: grpLegend(), cls: 'fill', body: '<div class="chart"></div>' }]);
      const ch = v.querySelector('.chart'); fb.bind(v, () => trendChart(ch, st)); mount(ch, el => trendChart(el, st));
  };
  PAGE.age = function (v) {
      dotPage(v, { title: 'Age and Development', cols: [['pct', 'Percentile'], ['grp', 'Position']],
        extras: [{ k: 'meas', label: 'Measure', opts: [['gar', 'Above Replacement'], ['pct', 'Position Percentile']] }, { k: 'ages', label: 'Ages', opts: [['all', 'All'], ['u21', '21 and Under'], ['mid', '22 to 28'], ['old', '29 and Over']] }].concat(DOTX),
        draw: (el, st) => ageChart(el, st),
        sub: 'Higher is better. Big dots are our players, sized by minutes; the dashed line is the league median at each age.' });
  };
  PAGE.xychart = function (v) {
      const MS = META.att; if (!MS.length) { v.innerHTML = '<div class="page k">' + ph('Chart Builder', 'These figures are not in the export', '') + '</div>'; return; }
      const st = { x: 'sh', y: 'xa', grp: 'All', low: 'hide', size: 'min' };
      const sv = store.get('xychart'); if (sv) { if (MS.some(q => q[0] === sv.x)) st.x = sv.x; if (MS.some(q => q[0] === sv.y)) st.y = sv.y; ['low', 'size'].forEach(k => { if (sv[k]) st[k] = sv[k]; }); if (sv.grp) st.grp = sv.grp; }
      if (!MS.some(q => q[0] === st.x)) st.x = MS[0][0]; if (!MS.some(q => q[0] === st.y)) st.y = MS[1][0];
      const stats = ['att', 'bu', 'pr', 'df'].flatMap(pg => { const ms = MS.filter(q => q[5] === pg); return ms.length ? [[null, ({ att: 'Attacking', bu: 'Build-Up', pr: 'Pressing', df: 'Defending' })[pg]]].concat(ms.map(q => [q[0], esc(q[1])])) : []; });
      const fb = filterBar(st, [{ k: 'x', label: 'Across', opts: stats, menu: true }, { k: 'y', label: 'Up', opts: stats, menu: true }, POSF, { k: 'low', label: 'Low minutes', opts: [['hide', 'Hide'], ['show', 'Show']] }, { k: 'size', label: 'Dot size', opts: [['min', 'Minutes'], ['fix', 'Fixed']] }]);
      v.innerHTML = cardPage('Chart Builder', 'Pick any two figures from the Stats pages. Up and right are always better; dashed lines are the league medians.', [{ snap: 'page', filters: fb.html, legend: grpLegend(), cls: 'fill xyc', body: '<button type="button" class="swapb" title="Swap the two axes">Swap Axes</button><div class="chart"></div>' }]);
      const ch = v.querySelector('.chart'), draw = () => { store.set('xychart', st); xyChart(ch, st); };
      fb.bind(v, draw); v.querySelector('.swapb').onclick = () => { const t = st.x; st.x = st.y; st.y = t; fb.sync(v); draw(); };
      mount(ch, () => draw());
  };
  PAGE.pressing = function (v) { statPage(v, 'pr', 'Pressing', 'Pressures and winning the ball back, per 90 minutes. The tick is the league median for the position; * = under ' + f0(META.min_minutes) + ' minutes.'); };
  PAGE.defending = function (v) { statPage(v, 'df', 'Defending', 'Tackling, blocking, clearing and aerial duels, per 90 minutes. The tick is the league median for the position; * = under ' + f0(META.min_minutes) + ' minutes.'); };
  PAGE.attacking = function (v) { statPage(v, 'att', 'Attacking', 'Shooting, chance creation and carrying, per 90 minutes. The tick is the league median for the position; * = under ' + f0(META.min_minutes) + ' minutes.'); };
  PAGE.buildup = function (v) { statPage(v, 'bu', 'Build-Up', 'Progression, passing and ball security, per 90 minutes. The tick is the league median for the position; * = under ' + f0(META.min_minutes) + ' minutes.'); };
/* 60_page_profile_compare.js: Pages: Player Profile, Club and Player Comparison. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.pprof = function (v) {
      /* Player Profile: one club player at a time. List on the left, then the title card with percentile tiles, the input percentiles, the contribution bars and the season trend. */
      const rs = CLUB.slice().sort((a, b) => GROUPS.indexOf(b.grp) - GROUPS.indexOf(a.grp) || b.min - a.min);
      let cur = 0; try { const sv = sessionStorage.getItem('pprof-i'); if (sv != null && rs[+sv]) cur = +sv; } catch (err) { /* ignore */ }
      const st = { i: String(cur) }; let gprev = null;
      const fb = filterBar(st, [{ k: 'i', label: 'Player', phone: true, opts: rs.flatMap((r, i) => { const h = r.grp !== gprev ? [[null, r.grp]] : [], p = posPct(r); gprev = r.grp; return h.concat([[String(i), esc(r.name) + (r.low ? ' *' : '') + ' ' + tierTag(qTier(p), '<span class="num">' + Math.round(p) + '</span>')]]); }) }]);
      v.innerHTML = '<div class="page ppg2">' + snapGroup(ph('Player Profile', 'One ' + esc(META.club) + ' player at a time. Tiles are percentiles against league players in the same position; * = under ' + f0(META.min_minutes) + ' minutes.') +
        '<div class="ppick">' + fb.html + '</div><div class="card ppl"></div><div class="ppA"></div>') + '<div class="ppB"></div></div>';
      const lst = v.querySelector('.ppl'), pA = v.querySelector('.ppA'), pB = v.querySelector('.ppB'), det = v.firstElementChild;
      const tile = (lab, pc, tt) => { const t = qTier(pc); return '<div class="ppt"' + (tt ? ' data-tt="' + tt + '"' : '') + ' style="background:' + t.bg + ';color:' + t.fg + '"><small>' + lab + '</small><b class="num">' + nthP(pc) + '</b></div>'; };
      const drawList = () => { let prev = null; lst.innerHTML = rs.map((r, i) => { const pc = posPct(r), t = qTier(pc), h = r.grp !== prev ? '<div class="ppg"><i style="background:' + grpColor(r.grp) + '"></i>' + r.grp + '</div>' : ''; prev = r.grp;
        return h + '<div class="ppi' + (i === cur ? ' on' : '') + '" data-i="' + i + '"><span class="pn">' + esc(r.name) + (r.low ? ' *' : '') + '<small>' + esc(r.pos) + ' &middot; ' + f0(r.min) + ' min</small></span><b class="num" style="background:' + t.bg + ';color:' + t.fg + '">' + Math.round(pc) + '</b></div>'; }).join(''); };
      const drawDetail = () => { const r = rs[cur], pc = posPct(r), vp = vfmPct(r), tr = META.trends.players.find(q => q.name === r.name);
        const cats = r.grp === 'GK' ? [['Keeper', 'gg']] : [['Scoring', 'gs'], ['Creating', 'gc'], ['Preventing', 'gp']];
        pA.innerHTML = '<div class="card ppc"><div class="ppn"><h2>' + esc(r.name) + (r.low ? ' *' : '') + '</h2><span>' + esc(r.pos) + ' &middot; ' + esc(r.team) + ' &middot; ' + f0(r.min) + ' min' + (r.age != null ? ' &middot; age ' + r.age : '') + '</span>' +
          '<span class="ppf">' + (r.wlo != null ? 'Wage ' + wageLine(r) : 'Wage unknown') + (r.exp ? ' &middot; contract to ' + r.exp : '') + '</span></div>' +
          '<div class="ppts">' + tile('Position Percentile', pc, 'p') + cats.map(c => tile(c[0], grpPct(r, c[1]), 'c:' + c[1])).join('') + (vp == null ? '' : tile('Value for Money', vp, 'v')) + '<div class="ppt ppv"><small>Above Replacement per 90</small><b class="num">' + s2(r.gar) + '</b></div></div></div><div class="card pptr"><h2>This Season</h2><p class="hint">Goals Above Replacement per 90 after each league match.</p><div class="chart"></div></div>';
        pB.innerHTML = '<div class="card ppin cd-snap snap-1-2"></div><div class="card ppbars cd-snap snap-1-2"><h2>Goals Above Replacement per 90</h2><div class="ppbx"></div></div>';
        const pin = det.querySelector('.ppin'), mf = arFilter(), pbox = document.createElement('div'); pin.innerHTML = mf.html; pin.appendChild(pbox);
        const prof = () => { pbox.innerHTML = ''; pbox.appendChild(arMode.m === 'pizza' ? pizzaCard(r) : profileCard(r, arMode.m)); }; mf.bind(pin, () => { arSave(); prof(); }); prof();
        const bx = det.querySelector('.ppbx'), tmp = document.createElement('div'); tmp.innerHTML = playerBars(r, null); bx.innerHTML = [...tmp.querySelectorAll('.tb, .tn')].map(e => e.outerHTML).join('');
        const ch = det.querySelector('.pptr .chart');
        if (!tr || META.trends.points.length < 2) ch.innerHTML = '<p class="hint">No archived history for this player.</p>'; else mount(ch, el => { const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, m = { l: 44, r: 16, t: 12, b: 34 }, n = META.trends.points.length;
          const x = d3.scalePoint().domain(d3.range(n)).range([m.l, W - m.r]).padding(0.08), vs = tr.gar.filter(z => z != null).concat([0]), e = d3.extent(vs), pd = (e[1] - e[0]) * 0.15 || 0.05, y = d3.scaleLinear().domain([e[0] - pd, e[1] + pd]).nice().range([H - m.b, m.t]), g = svg.append('g');
          y.ticks(4).forEach(tk => { g.append('line').attr('class', 'grid').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(tk)).attr('y2', y(tk)); g.append('text').attr('class', 'sub').attr('x', m.l - 6).attr('y', y(tk)).attr('dy', '.35em').attr('text-anchor', 'end').style('font-size', '10.5px').text(d3.format('+.2f')(tk).replace('-', '\u2212').replace('+0.00', '0.00')); });
          g.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', 'var(--ink)').attr('opacity', .55);
          META.trends.points.forEach((q, i) => g.append('text').attr('class', 'sub').attr('x', x(i)).attr('y', H - 12).attr('text-anchor', 'middle').style('font-size', '10.5px').text(q.label.replace('Match ', 'M')));
          const pts = tr.gar.map((z, i) => z == null ? null : [x(i), y(z), z, i]); g.append('path').attr('d', d3.line().defined(q => q != null)(pts)).attr('fill', 'none').attr('stroke', grpColor(r.grp)).attr('stroke-width', 2.4);
          pts.filter(q => q).forEach(q => g.append('circle').attr('cx', q[0]).attr('cy', q[1]).attr('r', 4).attr('fill', grpColor(r.grp)).on('mousemove', ev => showTip(ev, tipBox({ title: META.trends.points[q[3]].label, sub: f0(tr.min[q[3]]) + ' min played', rows: [{ n: 'Above Replacement per 90', v: s2(q[2]) }] }))).on('mouseleave', hideTip)); }); };
      const choose = i => { cur = i; st.i = String(i); try { sessionStorage.setItem('pprof-i', cur); } catch (err) { /* ignore */ } fb.sync(v); drawList(); drawDetail(); };
      fb.bind(v, () => choose(+st.i));
      lst.addEventListener('click', ev => { const it = ev.target.closest && ev.target.closest('.ppi'); if (!it) return; choose(+it.dataset.i); });
      det.addEventListener('mousemove', ev => { const t = ev.target.closest && ev.target.closest('[data-tt]'); if (!t) return; const r = rs[cur], k = t.dataset.tt; showTip(ev, k === 'v' ? wageTip(r) : k === 'p' ? playerBars(r, null) : playerBars(r, k.slice(2))); });
      det.addEventListener('mouseleave', hideTip); det.addEventListener('mouseover', ev => { if (!(ev.target.closest && ev.target.closest('[data-tt], .trk, circle, .pcard svg'))) hideTip(); });
      drawList(); drawDetail();
  };
  PAGE.clubcmp = function (v) {
      /* Club Comparison: two clubs side by side, every line as a tier tile on the same bell-curve method as Team Bars. */
      const mdl = teamModel(), TM = mdl.TM, me = mdl.me, others = TM.filter(t => !t.club).sort((a, b) => (b.total ?? -Infinity) - (a.total ?? -Infinity));
      const st = { a: me.team, b: others[0]?.team || me.team };
      const sv = store.get(LSK('clubcmp')); if (sv) ['a', 'b'].forEach(w => { if (TM.some(t => t.team === sv[w])) st[w] = sv[w]; });
      const tot = TM.flatMap(t => t.total == null ? [] : [t.total]), clubs = TM.slice().sort((a, b) => (b.total ?? -Infinity) - (a.total ?? -Infinity)).map(t => { if (t.total == null) return [esc(t.team), esc(t.team)]; const p = teamPct(t.total, tot), tr = teamTier(p); return [esc(t.team), esc(clubName(t)) + ' ' + tierTag(tr, '<span class="num">' + Math.round(p) + '</span>')]; });
      const fb = filterBar(st, [{ k: 'a', label: 'Club', opts: clubs, menu: true }, { k: 'b', label: 'Against', opts: clubs, menu: true }]);
      v.innerHTML = cardPage('Club Comparison', teamSub(TEAM_KEEPER_NOTE + TEAM_GROUP_NOTE), [{ snap: 'page', filters: fb.html, cls: 'fill cmcard', body: '<div class="cmw sc"></div>' }]);
      const rowsDef = [['Contribution vs League Average', t => t.total, 1], ['Scoring', t => t.gs, 0], ['Creating', t => t.gc, 0], ['Preventing', t => t.gp, 0], ['Keeper', t => t.gg, 0]].concat(GROUPS.slice().reverse().map(g => [g, t => t.groups[g], 2]));
      const draw = () => {
        const A = TM.find(t => t.team === st.a), B = TM.find(t => t.team === st.b);
        const tl = (t, val, nm) => { if (val(t) == null) return ''; const vs = mdl.pool(val).map(val), pc = teamPct(val(t), vs), tr = teamTier(pc), rk = 1 + TM.filter(u => val(u) > val(t)).length; return tierTag(tr, '<em>' + tr.name + '</em><span class="num">' + Math.round(pc) + '</span>', ' data-ctip="' + esc(tierTip(val(t), vs, rk, 'per 990 player-minutes', clubName(t), nm)) + '"'); };
        /* the bar points to the club that is ahead and takes that club's tier colour */
        const leadCol = (val, t) => val(A) == null || val(B) == null ? 'transparent' : teamTier(teamPct(val(t), mdl.pool(val).map(val))).bg;
        const mx = Math.max(0.01, ...rowsDef.map(d => d[1](A) == null || d[1](B) == null ? 0 : Math.abs(d[1](A) - d[1](B))));
        v.querySelector('.cmw').innerHTML = '<div class="cmr cmh"><span></span><span class="cma">' + esc(clubName(A)) + '</span><span></span><span class="cmb">' + esc(clubName(B)) + '</span></div>' + rowsDef.map(d => { const a = d[1](A), b = d[1](B), df = a == null || b == null ? 0 : a - b;
          return (d[2] === 2 && d === rowsDef[5] ? '<div class="cmg">Position Groups</div>' : '') + '<div class="cmr cmclub' + (d[2] === 1 ? ' cmt' : '') + '"><span class="cml">' + d[0] + '</span><span class="cma">' + tl(A, d[1], d[0]) + '<b class="num">' + teamValue(a) + '</b></span>' +
            '<span class="cmd"><u></u><i style="' + (df >= 0 ? 'right:50%;width:' : 'left:50%;width:') + (Math.abs(df) / mx * 50) + '%;background:' + leadCol(d[1], df >= 0 ? A : B) + '"></i></span><span class="cmb"><b class="num">' + teamValue(b) + '</b>' + tl(B, d[1], d[0]) + '</span></div>'; }).join('');
      };
      fb.bind(v, () => { store.set(LSK('clubcmp'), st); draw(); }); draw();
  };
  PAGE.plcmp = function (v) {
      /* Player Comparison: any two league players. Tiles first, then every input as a percentile against its own position group. */
      const pool = D.filter(r => r.eligible || r.club).slice().sort((a, b) => GROUPS.indexOf(b.grp) - GROUPS.indexOf(a.grp) || a.name.localeCompare(b.name));
      const mine = CLUB.slice().sort((a, b) => b.min - a.min), st = { a: pool.indexOf(mine[0]), b: pool.indexOf(pool.filter(r => !r.club && r.grp === mine[0].grp).sort((a, b) => b.gar - a.gar)[0]) };
      const fl = { q: '', g: 'All', club: 'All', age: 'all' }, key = r => r.name + '|' + r.team;
      { const sv = store.get(LSK('plcmp'));
        if (sv) { ['a', 'b'].forEach(w => { const i = pool.findIndex(r => key(r) === sv[w]); if (i >= 0) st[w] = i; }); if (sv.fl) Object.keys(fl).forEach(k => { if (sv.fl[k]) fl[k] = sv.fl[k]; }); } }
      const save = () => store.set(LSK('plcmp'), { a: key(pool[st.a]), b: key(pool[st.b]), fl });
      const pick = (w, label) => '<button type="button" class="dd-t pkb" data-w="' + w + '" aria-haspopup="dialog"><small>' + label + '</small><b></b></button>';
      const cmpv = arCmp(), mf = cmpv.fb;
      v.innerHTML = cardPage('Player Comparison', 'Any two players, each against league players in their own position. Longer bars are better.', [{ snap: 'page', filters: '<div class="pick2">' + pick('a', 'Player') + pick('b', 'Against') + '</div>' + mf.html, cls: 'fill cmcard', body: '<div class="cmw sc"></div>' }]);
      /* player picker: a panel with search, filters and a sortable list */
      const fb = filterBar(fl, [{ k: 'g', label: 'Position', opts: ['All'].concat(GROUPS).map(g => [g, g]), menu: true }, { k: 'club', label: 'Club', opts: [['All', 'All Clubs']].concat([...new Set(pool.map(r => r.team))].sort().map(t => [esc(t), esc(t)])), menu: true }, { k: 'age', label: 'Age', opts: [['all', 'All Ages'], ['u21', '21 and Under'], ['mid', '22 to 28'], ['old', '29 and Over']], menu: true }]);
      const veil = document.createElement('div'); veil.className = 'pkv'; veil.hidden = true;
      veil.innerHTML = '<div class="pkp" role="dialog" aria-label="Choose a player"><div class="pkh"><input type="search" placeholder="Search players" aria-label="Search players"><button type="button" class="tip-x" aria-label="Close">&times;</button></div>' + fb.html + '<div class="sqs sc"></div></div>';
      v.firstElementChild.appendChild(veil);
      const host = veil.querySelector('.sqs'), qin = veil.querySelector('input'), sr = { key: 'pct', dir: -1 }; let open = null, hits = [];
      const okF = r => (!fl.q || r.name.toLowerCase().includes(fl.q)) && (fl.g === 'All' || r.grp === fl.g) && (fl.club === 'All' || esc(r.team) === fl.club) && (fl.age === 'all' || (r.age != null && (fl.age === 'u21' ? r.age <= 21 : fl.age === 'mid' ? r.age >= 22 && r.age <= 28 : r.age >= 29)));
      const list = () => { hits = phoneTable(host, { rows: pool.filter(okF), name: r => [esc(r.name) + (r.low ? ' *' : ''), r.grp + ' &middot; ' + esc(r.team)], cols: [['pct', 'Percentile', r => tierTd(posPct(r), Math.round(posPct(r)), '', ''), r => posPct(r)], ['gar', 'Above Repl.', r => numTd(s2(r.gar)), r => r.gar], ['min', 'Minutes', r => numTd(f0(r.min)), r => r.min], ['age', 'Age', r => numTd(r.age), r => r.age]],
        st: sr, redraw: list, lead: 0.4, mine: r => r === pool[st[open]], empty: 'No players match.' }); };
      const names = () => v.querySelectorAll('.pkb').forEach(b => { const r = pool[st[b.dataset.w]]; b.querySelector('b').innerHTML = esc(r.name); });
      const show = w => { open = w; veil.hidden = w == null; if (w != null) { qin.value = fl.q; list(); } };
      v.querySelectorAll('.pkb').forEach(b => b.addEventListener('click', () => show(b.dataset.w)));
      veil.addEventListener('click', ev => { if (ev.target === veil || ev.target.closest('.pkh .tip-x')) show(null); });
      veil.addEventListener('keydown', ev => { if (ev.key === 'Escape') show(null); ev.stopPropagation(); });
      host.addEventListener('click', ev => { const tr = ev.target.closest('tr[data-i]'); if (!tr) return; st[open] = pool.indexOf(hits[+tr.dataset.i]); show(null); names(); save(); draw(); });
      qin.addEventListener('input', () => { fl.q = qin.value.trim().toLowerCase(); list(); });
      fb.bind(v, () => { save(); list(); }); mf.bind(v, () => { arMode.m = cmpv.st.m === 'gar' ? 'gar' : 'pizza'; arSave(); draw(); }); names();
      const draw = () => {
        const A = pool[st.a], B = pool[st.b], gk = A.grp === 'GK' && B.grp === 'GK', both = A.grp === B.grp || !(A.grp === 'GK' || B.grp === 'GK');
        const pc = r => posPct(r), tile = (r, p) => { const t = qTier(p); return tierTag(t, '<em>' + t.name + '</em><span class="num">' + Math.round(p) + '</span>'); };
        const cats = gk ? [['Keeper', 'gg', GK_INPUTS]] : (A.grp === 'GK' || B.grp === 'GK') ? [] : [['Scoring', 'gs', INPUTS.slice(0, 1)], ['Creating', 'gc', INPUTS.slice(1, 5)], ['Preventing', 'gp', INPUTS.slice(5)]];
        const bar = (r, k, left) => { const p = r.ip && r.ip[k] != null ? r.ip[k] : null, t = p == null ? null : qTier(p); return '<span class="cmbar' + (left ? ' l' : '') + '"><u></u>' + (p == null ? '' : '<i style="width:' + p + '%;background:' + t.bg + '" data-ctip="' + esc(inputTip(r, k)) + '"></i>') + '</span>'; };
        const head = r => '<div class="cmp2"><b>' + esc(r.name) + (r.low ? ' *' : '') + '</b><small>' + esc(r.pos) + ' &middot; ' + esc(r.team) + ' &middot; ' + f0(r.min) + ' min' + (r.age != null ? ' &middot; age ' + r.age : '') + '</small></div>';
        const vv = (r, k) => r.inp && r.inp[k] != null ? f2(r.inp[k]) : '\u2013';
        const abar = (r, k, label, left) => { const a = arStat(r, k), t = a.pct == null ? null : qTier(a.pct); return '<span class="cmbar' + (left ? ' l' : '') + '"><u></u>' + (t ? '<i style="width:' + a.pct + '%;background:' + t.bg + '" data-ctip="' + esc(arTip(r, k, label)) + '"></i>' : '') + '</span>'; };
        const around = !both ? '' : arSets(A).map(s => '<div class="cmg">' + s[0] + '</div>' + s[1].map(i => '<div class="cmr cmi"><span class="cml">' + i[1] + '</span><span class="cma">' + abar(A, i[0], i[1], true) + '<b class="num">' + arStat(A, i[0]).txt + '</b></span><span class="cmd"></span><span class="cmb"><b class="num">' + arStat(B, i[0]).txt + '</b>' + abar(B, i[0], i[1], false) + '</span></div>').join('')).join('');
        v.querySelector('.cmw').innerHTML = '<div class="cmr cmh"><span></span><span class="cma">' + head(A) + '</span><span></span><span class="cmb">' + head(B) + '</span></div>' +
          '<div class="cmr cmt"><span class="cml">Position Percentile</span><span class="cma">' + tile(A, pc(A)) + '<b class="num">' + s2(A.gar) + '</b></span><span class="cmd"></span><span class="cmb"><b class="num">' + s2(B.gar) + '</b>' + tile(B, pc(B)) + '</span></div>' +
          (cmpv.st.m === 'all' ? around : '') + (cmpv.st.m === 'all' ? [] : cats).map(c => '<div class="cmr cmc"><span class="cml">' + c[0] + '</span><span class="cma">' + tile(A, grpPct(A, c[1])) + '<b class="num">' + s2(A[c[1]]) + '</b></span><span class="cmd"></span><span class="cmb"><b class="num">' + s2(B[c[1]]) + '</b>' + tile(B, grpPct(B, c[1])) + '</span></div>' +
            c[2].map(i => '<div class="cmr cmi"><span class="cml">' + i[1] + '</span><span class="cma">' + bar(A, i[0], true) + '<b class="num">' + vv(A, i[0]) + '</b></span><span class="cmd"></span><span class="cmb"><b class="num">' + vv(B, i[0]) + '</b>' + bar(B, i[0], false) + '</span></div>').join('')).join('') +
          ((cmpv.st.m === 'all' ? both : cats.length) ? '' : '<p class="hint">Categories and inputs are only compared between two players of the same kind (outfield or goalkeeper).</p>');
      };
      draw();
  };
/* 62_page_keepers_cost.js: Pages: Keeper Dots, Wage vs Contribution, Method. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  PAGE.keepers = function (v) {
      const st = { view: 'raw', low: 'show', size: 'min' };
      const fb = filterBar(st, [{ k: 'view', label: 'Scale', opts: [['raw', 'Per 90'], ['gar', 'Above Replacement']] }].concat(DOTX));
      v.innerHTML = cardPage('Keeper Dots', 'Expected goals prevented per 90, best first. Right is better; * = under ' + f0(META.min_minutes) + ' minutes.', [{ snap: 'page', filters: fb.html, legend: rampStrip(), cls: 'fill', body: '<div class="chart"></div>' }]);
      const ch = v.querySelector('.chart'); fb.bind(v, () => keepers(ch, st)); mount(ch, el => keepers(el, st));
  };
  PAGE.cost = function (v) {
      dotPage(v, { title: 'Wage vs Contribution', cols: [['pct', 'Percentile'], ['ww', 'Value for Money'], ['grp', 'Position']], extras: [{ k: 'scale', label: 'Wage scale', opts: [['lin', 'Linear'], ['log', 'Log']] }].concat(DOTX), draw: cost,
        sub: 'Top right is best: more contribution, less wage. Dotted lines are equal Value for Money; other clubs\' wages are estimates.' });
  };
  PAGE.method = function (v) {
      /* one card per section, with a menu that jumps to a section */
      const box = document.createElement('div'); box.innerHTML = META.method_html; const secs = [];
      [...box.childNodes].forEach(n => { if (n.nodeName === 'H2') secs.push([n.textContent, []]); else if (secs.length) secs[secs.length - 1][1].push(n); else if (n.textContent.trim()) secs.push(['Introduction', [n]]); });
      const st = { s: '0' }, fb = filterBar(st, [{ k: 's', label: 'Jump to', opts: secs.map((q, i) => [String(i), esc(q[0])]), menu: true }]);
      v.innerHTML = '<div class="page k mthp">' + ph('Method', 'How the numbers are built and what they cannot tell you.') + fb.html + '<div class="mth">' + secs.map((q, i) => card({ title: esc(q[0]), cls: 'doc m' + i, body: '' })).join('') + '</div></div>';
      secs.forEach((q, i) => v.querySelector('.m' + i + ' .cd-body').append(...q[1]));
      fb.bind(v, () => v.querySelector('.m' + st.s).scrollIntoView({ block: 'start' }));
  };
/* 63_page_style_luck.js: Pages: Goals vs Expected, Our Contracts. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const signed = x => x == null ? '&ndash;' : (x > 0.05 ? '+' : x < -0.05 ? '\u2212' : '') + Math.abs(x).toFixed(1);
  const one = x => x == null ? '&ndash;' : x.toFixed(1);
  /* a list card filled by the phone table, on every screen size */
  const listIn = (v, sel, o) => { const host = v.querySelector(sel), draw = () => phoneTable(host, Object.assign({ redraw: draw, lead: host.clientWidth < 420 ? 0.4 : 0.36 }, o())); let w0 = 0;
    mount(host, el => { if (el.clientWidth !== w0) { w0 = el.clientWidth; draw(); } }); return draw; };

  PAGE.luck = function (v) {
      /* Goals vs Expected: is a result run the play, or the finishing and keeping? Season totals from the players in the export. */
      const TM = META.teams, dfor = t => t.gf == null || t.xg == null ? null : t.gf - t.xg, dag = t => t.ga == null || t.xga == null ? null : t.xga - t.ga;
      const tone = (t, f) => { const x = f(t); if (x == null) return numTd(null); const pool = TM.filter(u => f(u) != null); return tierTd(pctRank(pool, t, f), signed(x), '', ''); };
      const club = { name: t => [esc(t.team), num(one(t.minutes / 990)) + ' matches'], head: 'Club', mine: t => t.club };
      const card1 = (title, hint, cls) => ({ title, hint, cls: 'fill', snap: 'full', body: '<div class="sqs sc ' + cls + '"></div>' });
      v.innerHTML = pageHtml('page k lkpg', 'Goals vs Expected', 'Season totals for every club, all competitions in the export. A plus is better than the chances suggest; it tends to even out.',
        '<div class="trio">' + [card1('Scoring', 'Goals scored minus expected goals (xG).', 'lk1'), card1('Conceding', 'Expected goals against minus goals conceded. Against is estimated from the keepers; a dash means the export is short of that club\'s keeper minutes.', 'lk2'),
          card1(esc(META.club) + ' Finishing', 'Goals minus expected goals, player by player.', 'lk3')].map(card).join('') + '</div>');
      const s1 = { key: 'd', dir: -1 }, s2_ = { key: 'd', dir: -1 }, s3 = { key: 'd', dir: -1 };
      listIn(v, '.lk1', () => Object.assign({ rows: TM, st: s1, cols: [['g', 'Goals', t => numTd(t.gf == null ? null : Math.round(t.gf)), t => t.gf], ['x', 'xG', t => numTd(one(t.xg)), t => t.xg], ['d', '+/\u2212', t => tone(t, dfor), dfor]] }, club));
      listIn(v, '.lk2', () => Object.assign({ rows: TM, st: s2_, cols: [['g', 'Against', t => numTd(t.ga == null ? null : Math.round(t.ga)), t => t.ga], ['x', 'xG Ag.', t => numTd(one(t.xga)), t => t.xga], ['d', '+/\u2212', t => tone(t, dag), dag]] }, club));
      const mine = CLUB.filter(r => r.xg != null && r.grp !== 'GK'), goals = r => r.score * r.min / 90, xg = r => r.xg * r.min / 90;
      listIn(v, '.lk3', () => ({ rows: mine, st: s3, mine: () => false, name: r => [esc(r.name), r.grp + ' &middot; ' + num(f0(r.min)) + ' min'],
        cols: [['g', 'Goals', r => numTd(Math.round(goals(r))), goals], ['x', 'xG', r => numTd(one(xg(r))), xg], ['d', '+/\u2212', r => numTd(signed(goals(r) - xg(r))), r => goals(r) - xg(r)]] }));
  };

  PAGE.contracts = function (v) {
      /* Our Contracts: who runs out when. Players without a minute are not in the site's data. */
      const st = { key: 'exp', dir: 1 };
      v.innerHTML = cardPage('Our Contracts', 'Soonest first. A dot marks a deal that ends this season or runs month to month. Only players with minutes are listed; * = under ' + f0(META.min_minutes) + ' minutes.',
        [{ snap: 'page', legend: rampStrip(), cls: 'fill', body: '<div class="sqs sc ct1"></div>' }]);
      listIn(v, '.ct1', () => ({ rows: CLUB, st, mine: () => false, name: r => [(r.ending ? '\u25CF ' : '') + esc(r.name) + (r.low ? ' *' : ''), r.grp + (r.age == null ? '' : ' &middot; age ' + r.age) + ' &middot; ' + num(f0(r.min)) + ' min'],
        cols: [['exp', 'Ends', r => numTd(r.ct === 'Month To Month' ? 'Monthly' : r.exp || null), r => r.ct === 'Month To Month' ? '0' : r.exp],
          ['wage', 'Wage', r => numTd(r.wlo == null ? null : '$' + (wageMid(r) / 1000).toFixed(1) + 'K'), r => r.wlo == null ? null : wageMid(r)], ['pct', 'Percentile', r => tierTd(posPct(r), Math.round(posPct(r)), '', ''), posPct]] }));
  };
/* 64_page_team_style.js: Page: Team Style. Everything comes from the newest export: what each club's players do, added up. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* section, then [key (team sty), label, decimals, kind]: 'v' = how much it is done (neither good nor bad), 'q' = more is better, 'l' = fewer is better */
  const STYLE = [['Shooting and Chances', [['sh', 'Shots', 1, 'q'], ['xg', 'Expected goals', 2, 'q'], ['xgs', 'xG per shot', 2, 'q'], ['sa', 'Shots on target %', 0, 'q'], ['lsp', 'Shots from outside the box %', 0, 'v'], ['kp', 'Key passes', 1, 'q'], ['ch', 'Chances created', 1, 'q'], ['xa', 'Expected assists', 2, 'q']]],
    ['Passing', [['pa', 'Passes attempted', 0, 'v'], ['pp', 'Pass completion %', 1, 'q'], ['pr', 'Progressive passes', 1, 'q'], ['pl', 'Possession lost', 1, 'l']]],
    ['Out Wide and Carrying', [['ca', 'Crosses attempted', 1, 'v'], ['cp', 'Cross accuracy %', 0, 'q'], ['dr', 'Dribbles', 1, 'v'], ['sp', 'Sprints', 1, 'v'], ['di', 'Distance (km)', 1, 'v']]],
    ['Pressing and Winning the Ball', [['pa2', 'Pressures attempted', 1, 'v'], ['ps', 'Pressure success %', 1, 'q'], ['pw', 'Possessions won', 1, 'q'], ['it', 'Interceptions', 1, 'v'], ['tk', 'Tackles', 1, 'v']]],
    ['Defending the Box and the Air', [['cl', 'Clearances', 1, 'v'], ['sb', 'Shots blocked', 1, 'v'], ['aa', 'Aerial challenges', 1, 'v'], ['hp', 'Header success %', 1, 'q']]]];
  /* the word beside a rank where there is no better or worse: how much of it the club does against the others */
  const muchWord = p => p >= 93 ? 'Very High' : p >= 69 ? 'High' : p >= 31 ? 'Typical' : p >= 7 ? 'Low' : 'Very Low';
  const STYLEQ = [].concat(...STYLE.map(s => s[1]));
  /* style map: [id, menu text, across, up, what the top right means] */
  const SMAPS = [['pp', 'Passing and Pressing', 'pa', 'pa2', 'Top right: keeps the ball and presses'], ['ps', 'Progression and Security', 'pr', 'pl', 'Top right: moves it forward and keeps it'],
    ['ch', 'Shot Volume and Quality', 'sh', 'xgs', 'Top right: many shots, good ones'], ['wd', 'Crossing and Dribbling', 'ca', 'dr', 'Top right: both crosses and runs'], ['wb', 'Winning the Ball', 'pa2', 'pw', 'Top right: presses a lot, wins it a lot']];
  PAGE.style = function (v) {
      const st = { who: 'sty', vs: 'avg' }, mp = { m: 'pp' }, mine = META.teams.find(t => t.club);
      const saved = store.get(LSK('style')); if (saved) { if (['sty', 'def', 'mid', 'att'].includes(saved.who)) st.who = saved.who; if (SMAPS.some(q => q[0] === saved.m)) mp.m = saved.m; }
      const get = k => t => t[st.who] ? t[st.who][k] : null, pool = k => META.teams.filter(t => get(k)(t) != null), qOf = k => STYLEQ.find(q => q[0] === k);
      const fmt = (q, x) => x == null ? '&ndash;' : x.toFixed(q[2]);
      const avg = k => d3.mean(pool(k), get(k)), other = () => META.teams.find(t => t.team === st.vs);
      const them = k => st.vs === 'avg' ? avg(k) : get(k)(other()), themName = () => st.vs === 'avg' ? 'League' : other().team;
      const rank = (q, t) => { const x = get(q[0])(t); return x == null ? null : 1 + pool(q[0]).filter(u => q[3] === 'l' ? get(q[0])(u) < x : get(q[0])(u) > x).length; };
      const colour = q => q[3] === 'v' ? null : qTier(pctRank(pool(q[0]), mine, get(q[0]), q[3] === 'l'));
      const fb = filterBar(st, [{ k: 'who', label: 'Players', opts: [['sty', 'Whole Team'], ['def', 'Defenders'], ['mid', 'Midfield'], ['att', 'Attack']] },
        { k: 'vs', label: 'Against', opts: [['avg', 'League Average']].concat(META.teams.filter(t => !t.club).map(t => [esc(t.team), esc(t.team)])), menu: true }]);
      const fbm = filterBar(mp, [{ k: 'm', label: 'Map', opts: SMAPS.map(q => [q[0], q[1]]), menu: true }]);
      v.innerHTML = pageHtml('page k stpg', 'Team Style', 'What each club does, from this export. Whole Team is per match; the lines are one player of that line per 90 minutes.',
        fb.html + '<div class="stg">' + card({ title: 'Style Profile', hint: 'Each dot is a club; further right is more. Ours is the large dot, coloured where there is a better and worse. Tap a line for every club.', cls: 'fill stprof', snap: 'full', body: '<div class="syl sc"></div>' }) +
        '<div class="stside">' + card({ title: 'What Stands Out', hint: 'Where we differ most from the league, measured against how far the clubs spread.', cls: 'sto', body: '<div class="syo"></div>' }) +
        card({ title: 'Style Map', filters: fbm.html, cls: 'fill stmap', snap: 'full', body: '<div class="chart sym"></div>' }) + '</div></div>');
      const list = v.querySelector('.syl'), out = v.querySelector('.syo'), map = v.querySelector('.sym');
      const drawList = () => {
        list.innerHTML = '<div class="syr syh"><span></span><b class="syk">Rank</b><span></span><b>Ours</b><b>' + esc(themName()) + '</b></div>' + STYLE.map(sec => '<div class="sys">' + sec[0] + '</div>' + sec[1].map(q => {
          const vals = pool(q[0]).map(get(q[0])); if (!vals.length) return '';
          const lo = d3.min(vals), hi = d3.max(vals), x = y => (hi > lo ? 3 + 94 * (y - lo) / (hi - lo) : 50).toFixed(1) + '%', me = get(q[0])(mine), c = colour(q), rk = rank(q, mine);
          return '<div class="syr" data-k="' + q[0] + '"><span class="syn">' + q[1] + '</span>' + '<b class="num syk"' + (c && c.bg ? ' style="background:' + c.bg + ';color:' + c.fg + '"' : '') + '>' + (rk == null ? '&ndash;' : '<span>' + (c ? c.name : muchWord(pctRank(pool(q[0]), mine, get(q[0])))) + '</span><em>' + nthP(rk) + '</em>') + '</b>' + '<span class="syt"><u></u>' + pool(q[0]).filter(t => !t.club && t.team !== st.vs).map(t => '<i style="left:' + x(get(q[0])(t)) + '"></i>').join('') +
            (them(q[0]) == null ? '' : '<em style="left:' + x(them(q[0])) + '"></em>') + (me == null ? '' : '<i class="me" style="left:' + x(me) + (c && c.bg ? ';background:' + c.bg : '') + '"></i>') + '</span>' +
            '<b class="num">' + fmt(q, me) + '</b><b class="num syx">' + fmt(q, them(q[0])) + '</b></div>';
        }).join('')).join('');
      };
      const drawOut = () => {
        const zs = STYLEQ.filter(q => get(q[0])(mine) != null && pool(q[0]).length > 2).map(q => ({ q, z: teamZ(get(q[0])(mine), pool(q[0]).map(get(q[0]))) }));
        const line = o => { const q = o.q, me = get(q[0])(mine), m = avg(q[0]), good = q[3] === 'v' ? '' : (q[3] === 'l') === (o.z < 0) ? 'up' : 'dn';
          return '<li class="' + good + '"><span>' + q[1] + '</span><b class="num">' + fmt(q, me) + '</b><small class="num">league ' + fmt(q, m) + '</small></li>'; };
        const hi = zs.filter(o => o.z > 0).sort((a, b) => b.z - a.z).slice(0, 4), lo = zs.filter(o => o.z < 0).sort((a, b) => a.z - b.z).slice(0, 4);
        out.innerHTML = '<div><h3>Well Above the League</h3><ul>' + hi.map(line).join('') + '</ul></div><div><h3>Well Below the League</h3><ul>' + lo.map(line).join('') + '</ul></div>';
      };
      const drawMap = el => {
        const m = SMAPS.find(q => q[0] === mp.m), a = qOf(m[2]), b = qOf(m[3]), rows = META.teams.filter(t => get(a[0])(t) != null && get(b[0])(t) != null);
        const svg = svgIn(el), W = el.clientWidth, H = el.clientHeight, mg = { l: 48, r: 16, t: 22, b: 40 }, g = svg.append('g');
        const scale = (q, range) => { const e = d3.extent(rows, get(q[0])), pad = (e[1] - e[0]) * 0.12 || 1; return d3.scaleLinear().domain(q[3] === 'l' ? [e[1] + pad, e[0] - pad] : [e[0] - pad, e[1] + pad]).range(range); };
        const x = scale(a, [mg.l, W - mg.r]), y = scale(b, [H - mg.b, mg.t]);
        axisX(g, d3.axisBottom(x).ticks(W < 420 ? 4 : 6), H - mg.b, true); axisY(g, d3.axisLeft(y).ticks(5), mg.l);
        const ax = d3.mean(rows, get(a[0])), ay = d3.mean(rows, get(b[0]));
        g.append('line').attr('class', 'zero').attr('x1', x(ax)).attr('x2', x(ax)).attr('y1', mg.t).attr('y2', H - mg.b).attr('stroke-dasharray', '3 3');
        g.append('line').attr('class', 'zero').attr('y1', y(ay)).attr('y2', y(ay)).attr('x1', mg.l).attr('x2', W - mg.r).attr('stroke-dasharray', '3 3');
        g.append('text').attr('class', 'axt').attr('x', W - mg.r).attr('y', H - 6).attr('text-anchor', 'end').text(a[1] + ' \u2192');
        g.append('text').attr('class', 'axt').attr('x', 4).attr('y', 12).text('\u2191 ' + b[1] + (b[3] === 'l' ? ' (fewer is higher)' : ''));
        const pts = rows.map(t => ({ t, cx: x(get(a[0])(t)), cy: y(get(b[0])(t)), rr: t.club ? 8 : 5, w: t.club ? 2 : 1, text: t.team.replace(/ (United|Athletic|Rovers|Thistle|CT|IF)$/, '') }));
        g.selectAll('circle.p').data(pts).join('circle').attr('class', 'p').attr('cx', d => d.cx).attr('cy', d => d.cy).attr('r', d => d.rr).attr('fill', d => d.t.club ? 'var(--accent)' : 'var(--dim)')
          .on('mousemove', (ev, d) => showTip(ev, tipBox({ title: esc(d.t.team), rows: [{ n: a[1], v: fmt(a, get(a[0])(d.t)) }, { n: b[1], v: fmt(b, get(b[0])(d.t)) }] }))).on('mouseleave', hideTip);
        placeNames(g, pts, { bounds: { x0: mg.l, y0: mg.t, x1: W - 2, y1: H - mg.b } });
        svg.attr('aria-label', m[4]);
      };
      const tipFor = ev => { const row = ev.target.closest && ev.target.closest('.syr[data-k]'); if (!row) { hideTip(); return; } const q = qOf(row.dataset.k);
        showTip(ev, tipBox({ title: q[1], sub: q[3] === 'l' ? 'Fewest first' : 'Most first', rows: pool(q[0]).slice().sort((s, t) => (q[3] === 'l' ? 1 : -1) * (get(q[0])(s) - get(q[0])(t))).map(t => ({ n: esc(t.team), v: fmt(q, get(q[0])(t)), tot: t.club })) })); };
      list.addEventListener('mousemove', tipFor); list.addEventListener('click', tipFor); list.addEventListener('mouseleave', hideTip);
      const save = () => store.set(LSK('style'), { who: st.who, m: mp.m });
      const redrawMap = () => { if (map.clientWidth > 60 && map.clientHeight > 60) drawMap(map); };
      fb.bind(v, () => { save(); drawList(); drawOut(); redrawMap(); }); fbm.bind(v, () => { save(); redrawMap(); });
      drawList(); drawOut(); mount(map, drawMap);
  };
/* 65_nav_rail.js: The sidebar (gallery NR-4, captioned rail): one captioned icon per page group in #nav, and a flyout
   listing that group's pages. On a phone #nav is the menu drawer, holding the same rail.
   (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  const navRail = () => {
    const nav = document.getElementById('nav');
    if (!nav) return;
    const here = () => (PAGES.find(p => '#' + p[0] === location.hash) || PAGES[0])[0];
    const fly = document.createElement('div');
    nav.innerHTML = NAVSEC.map((g, i) => '<button type="button" data-g="' + i + '" aria-haspopup="true" aria-expanded="false">' + ICONS['g-' + g[0]] + '<span>' + g[0] + '</span></button>').join('');
    fly.id = 'railfly';
    fly.hidden = true;
    document.body.appendChild(fly);
    const buttons = [...nav.children];
    let open = null, timer = 0;

    const mark = () => buttons.forEach((b, i) => b.classList.toggle('on', NAVSEC[i][1].includes(here())));
    const close = () => {
      clearTimeout(timer);
      if (open === null) return;
      buttons[open].setAttribute('aria-expanded', 'false');
      open = null;
      fly.hidden = true;
    };
    const show = i => {
      clearTimeout(timer);
      if (open === i) return;
      close();
      open = i;
      fly.innerHTML = '<h4>' + NAVSEC[i][0] + '</h4>' + NAVSEC[i][1].map(id => { const p = PAGES.find(q => q[0] === id);
        return '<a href="#' + id + '"' + (id === here() ? ' class="on" aria-current="page"' : '') + '><span class="ic">' + p[2] + '</span>' + p[1].replace(' Breakdown', '') + '</a>'; }).join('');
      fly.hidden = false;
      buttons[i].setAttribute('aria-expanded', 'true');
      /* level with its button, but never off the screen */
      const at = buttons[i].getBoundingClientRect();
      fly.style.left = Math.min(nav.getBoundingClientRect().right + 6, innerWidth - fly.offsetWidth - 8) + 'px';
      fly.style.top = Math.max(8, Math.min(at.top, innerHeight - fly.offsetHeight - 8)) + 'px';
    };
    /* a short grace, so the pointer can cross the gap to the flyout */
    const later = () => { clearTimeout(timer); timer = setTimeout(close, 220); };

    nav.addEventListener('pointerover', ev => { const b = ev.target.closest('button[data-g]'); if (b && ev.pointerType === 'mouse') show(+b.dataset.g); });
    [nav, fly].forEach(x => x.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') later(); }));
    fly.addEventListener('pointerenter', () => clearTimeout(timer));
    nav.addEventListener('click', ev => {
      const b = ev.target.closest('button[data-g]');
      if (!b) return;
      const i = +b.dataset.g;
      /* a finger or the keyboard toggles; a mouse has opened it already by pointing */
      if (open === i && ev.pointerType !== 'mouse') return close();
      show(i);
      if (ev.detail === 0) fly.querySelector('a').focus();
    });
    /* choosing a page, the current one included, also puts the phone drawer away */
    fly.addEventListener('click', ev => { if (!ev.target.closest('a')) return; close(); document.body.classList.remove('open'); const m = document.getElementById('burger'); if (m) m.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('pointerdown', ev => { if (!nav.contains(ev.target) && !fly.contains(ev.target)) close(); });
    document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || open === null) return; const b = buttons[open]; close(); b.focus(); });
    addEventListener('resize', close);
    addEventListener('hashchange', () => { mark(); close(); });
    mark();
  };
  navRail();
/* 69_theme_spread.js: The theme effect: the new colours spread from the theme button as a soft-edged liquid blob. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */
  /* Each blob is drawn and blurred once, as a small picture, and used as a mask. The animation only scales it, so every screen frame is new and nothing is re-blurred (see test/fps_test.js). */
  const SPREAD = { size: 640, blur: 7 /* softness of the edge */, ms: 900, slowMs: 3600 };
  const blobPictures = new Map();
  /* two unlike outlines: growing at different speeds, their union keeps changing shape */
  const blobPicture = seed => {
    if (!blobPictures.has(seed)) {
      let n = seed; const rnd = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
      const phase = [rnd() * 7, rnd() * 7, rnd() * 7], half = SPREAD.size / 2, reach = half - SPREAD.blur * 2;
      const c = document.createElement('canvas'); c.width = c.height = SPREAD.size;
      const k = c.getContext('2d'); k.filter = 'blur(' + SPREAD.blur + 'px)'; k.beginPath();
      for (let i = 0; i <= 360; i++) { const a = i / 180 * Math.PI, r = reach * (1 + .13 * Math.sin(3 * a + phase[0]) + .08 * Math.sin(5 * a + phase[1]) + .045 * Math.sin(9 * a + phase[2])) / 1.26;
        k[i ? 'lineTo' : 'moveTo'](half + Math.cos(a) * r, half + Math.sin(a) * r); }
      k.fill(); blobPictures.set(seed, 'url(' + c.toDataURL() + ')');
    }
    return blobPictures.get(seed);
  };
  /* mask keyframes growing both blobs from (x, y) until they cover the screen, whose farthest corner is 'far' away */
  const spreadFrames = (x, y, far) => {
    const solid = (SPREAD.size / 2 - SPREAD.blur * 4) / (SPREAD.size / 2) * .62, urls = blobPicture(5) + ',' + blobPicture(17);
    const layer = r => { const d = r * 2 / solid; return [d.toFixed(1) + 'px ' + d.toFixed(1) + 'px', (x - d / 2).toFixed(1) + 'px ' + (y - d / 2).toFixed(1) + 'px']; };
    return Array.from({ length: 33 }, (_, i) => { const t = i / 32, a = layer(far * t * t * (3 - 2 * t)), b = layer(far * (1 - Math.pow(1 - t, 3)) * .86);
      return { maskImage: urls, maskRepeat: 'no-repeat', maskSize: a[0] + ',' + b[0], maskPosition: a[1] + ',' + b[1] }; });
  };
  /* runs apply(), which switches the colours, inside the effect; returns the view transition, or null where there is none */
  const themeSpread = (apply, slow) => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(); return null; }
    /* from the button's centre, also for the T key */
    const b = document.getElementById('themebtn'), box = b && b.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth / 2, y = box ? box.top + box.height / 2 : innerHeight / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => document.documentElement.animate(spreadFrames(x, y, far), { duration: slow ? SPREAD.slowMs : SPREAD.ms, easing: 'linear', pseudoElement: '::view-transition-new(root)' }))
      .catch(() => { /* skipped, for instance by a second switch: the theme is already set */ });
    return vt;
  };
  /* draw the pictures ahead of the first click */
  setTimeout(() => [5, 17].forEach(seed => { const img = new Image(); img.src = blobPicture(seed).slice(4, -1); if (img.decode) img.decode().catch(() => {}); }), 600);
/* 70_shell.js: Navigation, routing, theme, command palette, keys; closes the IIFE. (A fragment of the site engine: build_site.py joins the files in name order; they share one scope.) */

  /* ---------- navigation, theme, keys (the sidebar itself is built in 65_nav_rail.js) ---------- */
  const subHash = () => { const m = /^#(cat|grp)-(.+)$/.exec(location.hash || ''); return m ? [m[1], m[2]] : null; };
  const cur = () => Math.max(0, PAGES.findIndex(p => p[0] === (location.hash || '#' + PAGES[0][0]).slice(1)));
  function route() {
    const idx = cur();
    observers.forEach(o => o.disconnect()); observers = [];
    document.body.classList.remove('open');
    view.dataset.pg = PAGES[idx][3] && subHash() ? 'detail' : PAGES[idx][0];
    const crumb = document.getElementById('crumb'); if (crumb) crumb.textContent = PAGES[idx][1];
    document.title = PAGES[idx][1] + ' · ' + META.club + ' analyst';
    closeTip();
    const sh = subHash();
    if (sh && PAGES[idx][3]) PAGE.detail(view, sh[0], sh[1]); else PAGE[PAGES[idx][0]](view);
    buildLegend(view);
  }
  const go = i => { location.hash = PAGES[(i + PAGES.length) % PAGES.length][0]; };
  /* The theme changes everywhere at once and the new colours spread across the screen from the theme button (69_theme_spread.js). Fading parts one by one left the pinned header and footer of the sidebar out of step with the rest. */
  function setTheme(name, slow) {
    const root = document.documentElement, apply = () => {
      root.classList.add('swapping'); root.dataset.theme = name; T = window.THEMES[name];
      store.setStr('salt-theme', name);
      const b = document.getElementById('themebtn'); if (b) b.setAttribute('aria-pressed', name === 'dark');
      route();
      /* the page is redrawn in the new colours, not arrived at: no slide-in */
      if (view.firstElementChild) view.firstElementChild.style.animation = 'none';
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('swapping')));
    };
    const vt = themeSpread(apply, slow);
    if (vt) holdPointer(vt);
  }
  /* While the screen is a snapshot nothing under the mouse can be hit, so the theme button would lose its hand cursor, hover look and clicks. Stand in for them until the effect ends. */
  let pointer = null, swap = null;
  const onBtn = () => { const b = document.getElementById('themebtn'); if (!b || !pointer) return false; const r = b.getBoundingClientRect(); return pointer[0] >= r.left && pointer[0] <= r.right && pointer[1] >= r.top && pointer[1] <= r.bottom; };
  const showPointer = () => { const over = !!swap && onBtn(), b = document.getElementById('themebtn'); document.documentElement.style.cursor = over ? 'pointer' : ''; if (b) b.classList.toggle('held', over); };
  const holdPointer = vt => { swap = vt; showPointer(); vt.finished.finally(() => { if (swap === vt) { swap = null; showPointer(); } }); };
  addEventListener('pointermove', ev => { pointer = ev.pointerType === 'mouse' ? [ev.clientX, ev.clientY] : null; if (swap) showPointer(); }, true);
  addEventListener('pointerdown', ev => { pointer = ev.pointerType === 'mouse' ? [ev.clientX, ev.clientY] : null; }, true);
  /* a second click during the effect lands on the page itself: pass it to the button */
  addEventListener('click', ev => { if (swap && !held && ev.target === document.documentElement) { pointer = [ev.clientX, ev.clientY]; if (onBtn()) toggleTheme(); } });
  const toggleTheme = slow => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', slow === true);
  /* easter egg: hold the theme button and the effect plays in slow motion. The click that follows the hold is swallowed. */
  let holdTimer = 0, held = false;
  const dropHold = () => clearTimeout(holdTimer);
  addEventListener('pointerdown', ev => { dropHold(); held = false; if (ev.button === 0 && ev.target.closest && ev.target.closest('#themebtn')) holdTimer = setTimeout(() => { held = true; toggleTheme(true); }, 500); }, true);
  ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, dropHold, true));
  document.addEventListener('contextmenu', ev => { if (ev.target.closest && ev.target.closest('#themebtn')) ev.preventDefault(); });
  /* open the menu drawer on narrow screens */
  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => document.body.classList.toggle(b.dataset.toggle)));
  /* Menu drawer (phones): a heading with a close button; also closes on a tap outside, on Escape, and on choosing a page, the current one included. */
  const navEl = document.getElementById('nav'), burger = document.getElementById('burger'), closeMenu = () => { document.body.classList.remove('open'); if (burger) burger.setAttribute('aria-expanded', 'false'); };
  navEl.insertAdjacentHTML('afterbegin', '<div class="navtop"><b>Menu</b><button type="button" class="tip-x" aria-label="Close menu">&times;</button></div>');
  navEl.addEventListener('click', ev => { if (ev.target.closest('.navtop button')) closeMenu(); });
  document.getElementById('scrim').addEventListener('click', closeMenu);
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') closeMenu(); });
  if (burger) burger.addEventListener('click', () => { navEl.scrollTop = 0; burger.setAttribute('aria-expanded', document.body.classList.contains('open')); });
  document.body.classList.add('noanim');
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('noanim')));
  const tb = document.getElementById('themebtn'); if (tb) tb.addEventListener('click', () => { if (!held) toggleTheme(); held = false; });
  const pal = document.getElementById('palette');
  function drawPal(q) {
    const hits = PAGES.filter(p => p[1].toLowerCase().includes(q.toLowerCase()));
    pal.querySelector('ul').innerHTML = hits.map((p, i) => '<li class="' + (i === 0 ? 'sel' : '') + '" data-p="' + p[0] + '"><span>' + p[2] + '</span> ' + p[1] + '</li>').join('') || '<li class="none">No match</li>';
  }
  function openPal() { if (!pal) return; pal.classList.add('show'); const i = pal.querySelector('input'); i.value = ''; drawPal(''); i.focus(); }
  const closePal = () => { if (pal) pal.classList.remove('show'); };
  if (pal) {
    pal.addEventListener('click', e => { if (e.target === pal) closePal(); const li = e.target.closest('li[data-p]'); if (li) { location.hash = li.dataset.p; closePal(); } });
    const i = pal.querySelector('input');
    i.addEventListener('input', () => drawPal(i.value));
    i.addEventListener('keydown', e => { if (e.key === 'Enter') { const s = pal.querySelector('li.sel'); if (s) { location.hash = s.dataset.p; closePal(); } } });
  }
  document.querySelectorAll('[data-open-pal]').forEach(b => b.addEventListener('click', openPal));
  addEventListener('hashchange', route);
  /* touch: a tap outside the charts closes any open tooltip (there is no mouse-leave on a phone) */
  addEventListener('keydown', e => {
    const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); openPal(); return; }
    if (e.key === 'Escape') { closePal(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 't' || e.key === 'T') { toggleTheme(); return; }
    if (/^[1-9]$/.test(e.key)) { const t = TOPP[+e.key - 1]; if (t) go(PAGES.indexOf(t)); }
    if (e.key === 'ArrowRight') go(cur() + 1);
    if (e.key === 'ArrowLeft') go(cur() - 1);
  });
  route();
})();
/* The scrollbar component and what else a .scroll box needs. It is drawn here, not by the browser: Firefox cannot
   restyle its scrollbars and lets Windows hide them. Every .scroll or .scrollbar box loses its own bar and gets
   .sb (the well) beside it, holding <u> (the stretch already passed) and <i> (the pill).
   Also: --fade while more lies below, and data-under / --cut on table rows passing under the sticky headings. */
(() => {
  const AXES = {
    v: { pos: 'scrollTop', all: 'scrollHeight', seen: 'clientHeight', len: 'height', at: 'top', point: 'clientY', over: 'overflowY' },
    h: { pos: 'scrollLeft', all: 'scrollWidth', seen: 'clientWidth', len: 'width', at: 'left', point: 'clientX', over: 'overflowX' }
  };
  const MIN = 34;

  const under = el => {
    const head = el.querySelector('thead');
    if (!head) return;
    const edge = head.getBoundingClientRect().bottom;
    el.querySelectorAll('tbody tr').forEach(row => {
      const cut = edge - row.getBoundingClientRect().top;
      if (el.scrollTop > 0 && cut > 0) { row.style.setProperty('--cut', cut + 'px'); row.dataset.under = ''; }
      else if ('under' in row.dataset) { delete row.dataset.under; row.style.removeProperty('--cut'); }
    });
  };

  /* every attached box, behind one window listener: a listener per box would keep dropped pages in memory */
  const live = new Set();
  addEventListener('resize', () => live.forEach(f => f()));

  const attach = el => {
    if (el.dataset.sb !== undefined) return;
    el.dataset.sb = '';
    /* the box the bar is placed in: a wrapper with display: contents has none of its own */
    let host = el.parentNode;
    while (getComputedStyle(host).display === 'contents') host = host.parentNode;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    const bars = Object.entries(AXES).map(([axis, a]) => {
      const bar = document.createElement('div');
      bar.className = 'sb ' + axis;
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<u></u><i></i>';
      el.parentNode.insertBefore(bar, el.nextSibling);
      let grab = null;
      bar.addEventListener('pointerdown', ev => {
        ev.preventDefault();
        const track = bar.getBoundingClientRect(), pill = bar.lastChild.getBoundingClientRect();
        /* on the well: jump so the pill is centred under the pointer, then drag from there */
        if (ev.target !== bar.lastChild) el[a.pos] = (ev[a.point] - track[a.at] - pill[a.len] / 2) / (track[a.len] - pill[a.len]) * (el[a.all] - el[a.seen]);
        grab = { at: ev[a.point], from: el[a.pos], per: (el[a.all] - el[a.seen]) / Math.max(1, track[a.len] - pill[a.len]) };
        bar.setPointerCapture(ev.pointerId);
        bar.classList.add('held');
      });
      bar.addEventListener('pointermove', ev => { if (grab) el[a.pos] = grab.from + (ev[a.point] - grab.at) * grab.per; });
      ['pointerup', 'pointercancel'].forEach(t => bar.addEventListener(t, () => { grab = null; bar.classList.remove('held'); }));
      bar.addEventListener('wheel', ev => { ev.preventDefault(); el.scrollBy(ev.deltaX, ev.deltaY * (ev.deltaMode ? 16 : 1)); }, { passive: false });
      return { axis, a, bar };
    });

    const draw = () => {
      const style = getComputedStyle(el), box = el.getBoundingClientRect(), from = host.getBoundingClientRect();
      const left = box.left - from.left - host.clientLeft + host.scrollLeft, top = box.top - from.top - host.clientTop + host.scrollTop;
      const head = el.querySelector('thead'), headH = head ? head.offsetHeight : 0;
      const wanted = axis => { const a = AXES[axis]; return box.height > 0 && style[a.over] !== 'hidden' && (style[a.over] === 'scroll' || el[a.all] > el[a.seen] + 1); };
      const show = { v: wanted('v'), h: wanted('h') };
      el.classList.toggle('has-v', show.v);
      el.classList.toggle('has-h', show.h);
      bars.forEach(({ axis, a, bar }) => {
        bar.style.display = show[axis] ? '' : 'none';
        if (!show[axis]) return;
        const wide = parseFloat(getComputedStyle(bar).getPropertyValue('--sb-w')) || 6;
        if (axis === 'v') Object.assign(bar.style, { left: left + el.offsetWidth - wide + 'px', top: top + headH + 'px', width: wide + 'px', height: el.offsetHeight - headH - (show.h ? wide + 2 : 0) + 'px' });
        else Object.assign(bar.style, { left: left + 'px', top: top + el.offsetHeight - wide + 'px', width: el.offsetWidth - (show.v ? wide + 2 : 0) + 'px', height: wide + 'px' });
        const [done, pill] = bar.children, track = parseFloat(bar.style[a.len]), more = el[a.all] - el[a.seen];
        pill.style.display = done.style.display = more > 1 ? '' : 'none';
        if (more <= 1) return;
        const size = Math.min(track, Math.max(MIN, track * el[a.seen] / el[a.all])), at = (track - size) * Math.min(1, el[a.pos] / more);
        pill.style[a.len] = size + 'px';
        pill.style[a.at] = at + 'px';
        done.style[a.len] = at > 0 ? at + size / 2 + 'px' : '0px';
      });
      el.style.setProperty('--fade', Math.max(0, Math.min(28, el.scrollHeight - el.clientHeight - el.scrollTop)) + 'px');
      under(el);
    };

    /* a page that redraws drops its boxes: let go of them */
    const redraw = () => { if (el.isConnected) return draw(); size.disconnect(); changes.disconnect(); live.delete(redraw); bars.forEach(b => b.bar.remove()); };
    const size = new ResizeObserver(redraw);
    [el, host, el.firstElementChild].forEach(x => x && size.observe(x));
    el.addEventListener('scroll', draw, { passive: true });
    const changes = new MutationObserver(redraw);
    /* class too: a folding group changes the height of the content without adding or removing anything */
    changes.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    live.forEach(f => f());   /* drops the boxes a redrawn page has left behind */
    live.add(redraw);
    /* only while the page is still loading: after that the event never comes, and the listener would keep a dropped box alive */
    if (document.readyState !== 'complete') addEventListener('load', redraw, { once: true });
    if (document.fonts) document.fonts.ready.then(draw);
    draw();
  };

  document.querySelectorAll('.scroll, .scrollbar').forEach(attach);
  window.scrollbars = attach;
})();
/* The segmented control's wells (F2-5, merged groove). One well is drawn for each unbroken run of chosen segments, not
   one per segment, so a run has no seams and its ends stay rounded while they move. Pages only toggle .on on the
   buttons; this watches for that and animates:
   - choosing grows the well out of a chosen neighbour, in from both if between two, otherwise from the pointer;
   - deselecting shrinks it back into what stays chosen beside it (pulling apart if it was in the middle of a run),
     otherwise toward the new choice, or to the pointer. */
(() => {
  const OPEN = 320, CLOSE = 260;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const easeOut = t => 1 - (1 - t) ** 3;
  const easeBoth = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

  const attach = box => {
    if (box.dataset.wells !== undefined) return;
    box.dataset.wells = '';
    const buttons = () => [...box.querySelectorAll(':scope > button')];
    /* per segment: the stretches of it that are filled, as fractions of its width */
    const state = new Map(), layer = [];
    let click = null, frame = 0;
    box.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (b) click = { b, x: ev.detail ? ev.clientX : null };
    }, true);

    const now = (s, at) => {
      if (!s.from) return s.pieces;
      const t = Math.min(1, (at - s.start) / s.time);
      if (t >= 1) { s.pieces = s.to.filter(p => p[1] > p[0]); s.from = null; return s.pieces; }
      const k = s.ease(t);
      return s.from.map((p, i) => [p[0] + (s.to[i][0] - p[0]) * k, p[1] + (s.to[i][1] - p[1]) * k]);
    };

    const draw = () => {
      const at = performance.now(), runs = [];
      let moving = false;
      buttons().forEach(b => {
        const s = state.get(b);
        if (!s) return;
        const pieces = now(s, at);
        b.classList.toggle('drawing', !!s.from);
        moving = moving || !!s.from;
        pieces.forEach(([l, r]) => { if (r > l) runs.push({ top: b.offsetTop, h: b.offsetHeight, l: b.offsetLeft + l * b.offsetWidth, r: b.offsetLeft + r * b.offsetWidth }); });
      });
      runs.sort((a, b) => a.top - b.top || a.l - b.l);
      const merged = [];
      runs.forEach(x => {
        const last = merged[merged.length - 1];
        if (last && last.top === x.top && x.l <= last.r + .75) last.r = Math.max(last.r, x.r);
        else merged.push(x);
      });
      while (layer.length < merged.length) {
        const i = document.createElement('i');
        i.className = 'seg-well';
        i.setAttribute('aria-hidden', 'true');
        box.appendChild(i);
        layer.push(i);
      }
      layer.forEach((el, n) => {
        const m = merged[n];
        el.style.display = m ? '' : 'none';
        /* a sliver on its way out fades rather than showing as a hard line */
        if (m) Object.assign(el.style, { left: m.l + 'px', top: m.top + 'px', width: m.r - m.l + 'px', height: m.h + 'px', opacity: Math.min(1, (m.r - m.l) / 18) });
      });
      frame = moving ? requestAnimationFrame(draw) : 0;
    };

    let chosen = new Set(buttons().filter(b => b.classList.contains('on')));
    chosen.forEach(b => state.set(b, { pieces: [[0, 1]] }));

    const changed = () => {
      const all = buttons(), next = new Set(all.filter(b => b.classList.contains('on')));
      const at = performance.now();
      const kept = b => !!b && chosen.has(b) && next.has(b);
      all.forEach((b, n) => {
        const was = chosen.has(b), is = next.has(b);
        if (was === is) return;
        const s = state.get(b) || { pieces: [] };
        state.set(b, s);
        let from = now(s, at).map(p => [...p]), to;
        const rect = b.getBoundingClientRect();
        const pointer = click && click.x !== null ? Math.max(0, Math.min(1, (click.x - rect.left) / rect.width)) : .5;
        const before = is ? kept(all[n - 1]) : next.has(all[n - 1]), after = is ? kept(all[n + 1]) : next.has(all[n + 1]);
        if (is) {
          if (!from.length) {
            if (before && after) from = [[0, 0], [1, 1]];
            else { const x = before ? 0 : after ? 1 : click && click.b === b ? pointer : .5; from = [[x, x]]; }
          }
          to = from.length > 1 ? [[0, .5], [.5, 1]] : [[0, 1]];
        } else if (before && after) {
          if (from.length < 2) from = [[0, .5], [.5, 1]];
          to = [[0, 0], [1, 1]];
        } else {
          /* toward the neighbour that stays, else toward where the choice went, else to the pointer */
          const picked = click && click.b !== b && next.has(click.b) ? (all.indexOf(click.b) > n ? 1 : 0) : pointer;
          const x = before ? 0 : after ? 1 : picked;
          to = from.map(() => [x, x]);
        }
        Object.assign(s, { from, to, start: at, time: still.matches ? 1 : is ? OPEN : CLOSE, ease: is ? easeOut : easeBoth });
      });
      chosen = next;
      if (!frame) draw();
    };

    new MutationObserver(records => { if (records.some(r => r.target.tagName === 'BUTTON')) changed(); })
      .observe(box, { subtree: true, attributes: true, attributeFilter: ['class'] });
    const size = new ResizeObserver(() => { if (!frame) draw(); });
    [box, ...buttons()].forEach(x => size.observe(x));
    draw();
  };

  document.querySelectorAll('.segmented').forEach(attach);
  window.segmentedWells = attach;
})();
/* Connects the component library's scripts (library/scroll.js, library/segmented.js, added to engine.js before this file)
   to the site's pages, which are redrawn as they are used: new filter groups and scrolling boxes are picked up as they
   appear. */
(() => {
  const SCROLLERS = '.sc, .cd-body .stc, .ppl, .ppd, .profgrid, .doc, .war, .mth, .dd-l';
  let queued = false;
  const scan = () => {
    queued = false;
    document.querySelectorAll('.ctl').forEach(c => { if (c.querySelector(':scope > button')) window.segmentedWells(c); });
    document.querySelectorAll('table.sq th.on:not(.two)').forEach(th => {
      if (th.querySelector(':scope > .sortpill')) return;
      const pill = document.createElement('span');
      pill.className = 'sortpill';
      pill.append(...th.childNodes);
      th.append(pill);
    });
    document.querySelectorAll(SCROLLERS).forEach(x => { if (x.dataset.sb === undefined && /auto|scroll/.test(getComputedStyle(x).overflowY)) window.scrollbars(x); });
  };
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', soon);
  /* the sidebar's and menus' wells open from where the pointer is; from the keyboard, from the middle */
  addEventListener('pointerdown', ev => { const b = ev.target.closest('.keyflat, .dd-i'); if (b) b.style.setProperty('--x', ev.clientX - b.getBoundingClientRect().left + 'px'); }, true);
  addEventListener('keydown', ev => { const b = ev.target.closest && ev.target.closest('.keyflat, .dd-i'); if (b) b.style.removeProperty('--x'); }, true);
  soon();
})();
