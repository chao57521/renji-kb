/* ============================================================
   人纪经方 · 知识库  —  应用逻辑（原生 JS，无外部依赖）
   数据：window.APP_META / DATA_FORMULAS / DATA_SHANGHAN / DATA_JINGUI
        / DATA_CASES / DATA_EPISODES / （按需懒加载）DATA_QUOTES
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     0. 数据与索引
     ------------------------------------------------------------ */
  var META = window.APP_META || {};
  var SH = window.DATA_SHANGHAN || { chapters: [], clauses: [] };
  var JG = window.DATA_JINGUI || { chapters: [], clauses: [] };
  var FMD = window.DATA_FORMULAS || { groups: [], formulas: [] };
  var CS = window.DATA_CASES || { cats: [], structured: [], narrative: [] };
  var EP = window.DATA_EPISODES || { books: [] };

  var FORMS = FMD.formulas || [];
  var STRUCT = CS.structured || [];
  var NARR = CS.narrative || [];
  var T2S = META.t2s || {};

  var FBY = new Map(), SHN = new Map(), JGI = new Map(), SHCH = new Map(), JGCH = new Map(), STBY = new Map(), NBY = new Map();
  FORMS.forEach(function (f) { FBY.set(f.id, f); });
  SH.clauses.forEach(function (c) { SHN.set(c.n, c); });
  JG.clauses.forEach(function (c) { JGI.set(c.i, c); });
  SH.chapters.forEach(function (c) { SHCH.set(c.id, c); });
  JG.chapters.forEach(function (c) { JGCH.set(c.id, c); });
  STRUCT.forEach(function (c) { STBY.set(c.id, c); });
  NARR.forEach(function (c) { NBY.set(c.id, c); });

  var BOOK_SHORT = { '01-shanghan': '伤', '02-jinkui': '金', '03-bencao': '本', '04-neijing': '内', '05-zhongjing': '仲', '06-zhenjiu': '针' };
  var BOOK_NAME = { '01-shanghan': '伤寒论', '02-jinkui': '金匮要略', '03-bencao': '神农本草经', '04-neijing': '黄帝内经', '05-zhongjing': '仲景心法', '06-zhenjiu': '针灸大成' };

  var SIX = ['太阳', '阳明', '少阳', '太阴', '少阴', '厥阴'];

  /* 金匮篇 → 章节简介（列表卡片用） */
  var JG_DESC = {
    jg01: '上工治未病，见肝之病知肝传脾；脏腑经络先后、病因三因。',
    jg02: '刚痉柔痉、湿痹、中暍；栝蒌桂枝汤、葛根汤、麻黄加术汤。',
    jg03: '百合病、狐惑病、阴阳毒；百合地黄汤、甘草泻心汤、升麻鳖甲汤。',
    jg04: '疟病脉证并治；鳖甲煎丸、白虎加桂枝汤、蜀漆散。',
    jg05: '中风历节；侯氏黑散、风引汤、桂枝芍药知母汤、乌头汤。',
    jg06: '血痹虚劳；黄芪桂枝五物汤、小建中汤、肾气丸、酸枣仁汤。',
    jg07: '肺痿肺痈咳嗽上气；甘草干姜汤、射干麻黄汤、葶苈大枣泻肺汤。',
    jg08: '奔豚气；奔豚汤、桂枝加桂汤、茯苓桂枝甘草大枣汤。',
    jg09: '胸痹心痛短气；栝蒌薤白白酒汤、栝蒌薤白半夏汤、枳实薤白桂枝汤。',
    jg10: '腹满寒疝宿食；厚朴七物汤、大建中汤、大黄附子汤、乌头煎。',
    jg11: '五脏风寒积聚；旋覆花汤、麻子仁丸、甘姜苓术汤（肾着）。',
    jg12: '痰饮咳嗽；苓桂术甘汤、甘遂半夏汤、十枣汤、小青龙汤。',
    jg13: '消渴小便不利淋；肾气丸、五苓散、文蛤散、栝蒌瞿麦丸。',
    jg14: '水气病；越婢汤、防己黄芪汤、防己茯苓汤、桂枝去芍药加麻黄细辛附子汤。',
    jg15: '黄疸病；茵陈蒿汤、栀子大黄汤、茵陈五苓散、硝石矾石散。',
    jg16: '惊悸吐衄下血胸满瘀血；桂枝救逆汤、柏叶汤、黄土汤、泻心汤。',
    jg17: '呕吐哕下利；吴茱萸汤、小半夏汤、大半夏汤、白头翁汤。',
    xu: '霍乱与阴阳易差后劳复（金匮课堂续讲伤寒篇）。',
    jg18: '疮痈肠痈浸淫病；大黄牡丹汤、薏苡附子败酱散、王不留行散。',
    jg19: '趺蹶手指臂肿转筋狐疝蛔虫病；鸡屎白散、蜘蛛散、甘草粉蜜汤。',
    jg20: '妇人妊娠病；桂枝茯苓丸、胶艾汤、当归芍药散、当归贝母苦参丸。',
    jg21: '妇人产后病；小柴胡汤、大承气汤、竹叶汤、竹皮大丸。',
    jg22: '妇人杂病；半夏厚朴汤、甘麦大枣汤、温经汤、肾气丸。',
    jg23: '阴阳易差后劳复；烧裈散、枳实栀子豉汤、牡蛎泽泻散、竹叶石膏汤。'
  };

  /* ------------------------------------------------------------
     1. 基础工具
     ------------------------------------------------------------ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtSec(s) {
    s = Math.max(0, Math.round(+s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(sec);
  }
  function fmtRange(start, end) {
    var a = fmtSec(start).replace(/^00:/, ''), b = fmtSec(end).replace(/^00:/, '');
    return a + '–' + b;
  }
  function normQuery(q) {
    return Array.from(String(q == null ? '' : q)).map(function (ch) { return T2S[ch] || ch; }).join('');
  }
  function termList(q) {
    return normQuery(q).toLowerCase().split(/\s+/).filter(Boolean);
  }
  function hits(text, terms) {
    if (!terms.length) return true;
    var t = String(text || '').toLowerCase();
    for (var i = 0; i < terms.length; i++) { if (t.indexOf(terms[i]) < 0) return false; }
    return true;
  }
  function hitCount(text, terms) {
    var t = String(text || '').toLowerCase(), n = 0;
    terms.forEach(function (w) { if (t.indexOf(w) >= 0) n++; });
    return n;
  }
  function stripRich(raw) {
    return String(raw == null ? '' : raw)
      .replace(/\*\*/g, '').replace(/`/g, '').replace(/^#{1,4}\s*/gm, '')
      .replace(/\|/g, ' ').replace(/[-*•]\s+/g, '').replace(/\s+/g, ' ').trim();
  }
  function excerpt(raw, n) {
    var s = stripRich(raw);
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function hl(text, terms) {
    var s = esc(text == null ? '' : text);
    (terms || []).forEach(function (w) {
      if (!w) return;
      try {
        var re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        s = s.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
      } catch (e) { /* ignore */ }
    });
    return s;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function dayOfYear() {
    var d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  /* ------------------------------------------------------------
     2. 方名变体 / 高亮 / 遮挡
     ------------------------------------------------------------ */
  var VARIANT_LIST = [];
  (function () {
    var seen = {};
    function add(v, fid) { if (v && !seen[v + '|' + fid]) { seen[v + '|' + fid] = 1; VARIANT_LIST.push([v, fid]); } }
    FORMS.forEach(function (f) {
      var vs = [f.name];
      vs.push(f.name.replace(/黄芪/g, '黄耆'));
      vs.push(f.name.replace(/栝蒌/g, '瓜蒌'));
      vs.push(f.name.replace(/栝蒌/g, '栝楼'));
      if (f.name === '赤豆当归散') vs.push('赤小豆当归散');
      if (f.name === '桂枝去芍药加麻黄细辛附子汤') vs.push('桂甘姜枣麻辛附子汤');
      vs.forEach(function (v) { add(v, f.id); });
    });
    VARIANT_LIST.sort(function (a, b) { return b[0].length - a[0].length; });
  })();

  function findSpans(raw, allowSet) {
    var spans = [];
    for (var k = 0; k < VARIANT_LIST.length; k++) {
      var v = VARIANT_LIST[k][0], fid = VARIANT_LIST[k][1];
      if (allowSet && !allowSet.has(fid)) continue;
      var start = 0;
      while (true) {
        var i = raw.indexOf(v, start);
        if (i < 0) break;
        var j = i + v.length, overlap = false;
        for (var s = 0; s < spans.length; s++) {
          if (!(j <= spans[s].a || i >= spans[s].b)) { overlap = true; break; }
        }
        if (!overlap) spans.push({ a: i, b: j, fid: fid });
        start = i + 1;
      }
    }
    spans.sort(function (a, b) { return a.a - b.a; });
    return spans;
  }

  function decorateText(raw, restrictIds) {
    var text = String(raw == null ? '' : raw);
    var allow = restrictIds ? new Set(restrictIds) : null;
    var spans = findSpans(text, allow);
    if (!spans.length) return esc(text).replace(/\n/g, '<br>');
    var out = '', pos = 0;
    spans.forEach(function (s) {
      out += esc(text.slice(pos, s.a));
      var f = FBY.get(s.fid);
      out += '<a class="fx" href="#/formula/' + encodeURIComponent(s.fid) + '" title="查看经方：' + esc(f ? f.name : '') + '">' + esc(text.slice(s.a, s.b)) + '</a>';
      pos = s.b;
    });
    out += esc(text.slice(pos));
    return out.replace(/\n/g, '<br>');
  }

  function blankFormulas(raw, ids) {
    var text = String(raw == null ? '' : raw);
    var spans = findSpans(text, new Set(ids || []));
    if (!spans.length) return esc(text).replace(/\n/g, '<br>');
    var out = '', pos = 0;
    spans.forEach(function (s) {
      out += esc(text.slice(pos, s.a)) + '<span class="blank">？</span>';
      pos = s.b;
    });
    out += esc(text.slice(pos));
    return out.replace(/\n/g, '<br>');
  }

  /* ------------------------------------------------------------
     3. 富文本渲染（倪师解读：段落 / 列表 / 引用 / 表格 / 加粗）
     ------------------------------------------------------------ */
  function inlineMd(s) {
    var t = esc(s);
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    return t;
  }
  function splitTableRow(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (s) { return s.trim(); });
  }
  function richText(raw) {
    var src = String(raw == null ? '' : raw).replace(/\r/g, '');
    if (!src.trim()) return '';
    var lines = src.split('\n'), out = [], i = 0;
    function isTableStart(k) {
      return /^\s*\|.*\|\s*$/.test(lines[k] || '') && k + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[k + 1] || '');
    }
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (isTableStart(i)) {
        var rows = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i++; }
        var head = splitTableRow(rows[0]);
        var html = '<div style="overflow-x:auto"><table><thead><tr>' + head.map(function (c) { return '<th>' + inlineMd(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
        for (var r = 2; r < rows.length; r++) {
          html += '<tr>' + splitTableRow(rows[r]).map(function (c) { return '<td>' + inlineMd(c) + '</td>'; }).join('') + '</tr>';
        }
        html += '</tbody></table></div>';
        out.push(html); continue;
      }
      if (/^\s*#{1,4}\s+/.test(line)) { out.push('<h4>' + inlineMd(line.replace(/^\s*#{1,4}\s+/, '')) + '</h4>'); i++; continue; }
      if (/^\s*[-*•]\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) { items.push('<li>' + inlineMd(lines[i].replace(/^\s*[-*•]\s+/, '')) + '</li>'); i++; }
        out.push('<ul>' + items.join('') + '</ul>'); continue;
      }
      if (/^\s*\d+[.)、]\s*/.test(line)) {
        var oitems = [];
        while (i < lines.length && /^\s*\d+[.)、]\s*/.test(lines[i])) { oitems.push('<li>' + inlineMd(lines[i].replace(/^\s*\d+[.)、]\s*/, '')) + '</li>'); i++; }
        out.push('<ol>' + oitems.join('') + '</ol>'); continue;
      }
      if (/^\s*>\s?/.test(line)) {
        var buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(inlineMd(lines[i].replace(/^\s*>\s?/, ''))); i++; }
        out.push('<blockquote>' + buf.join('<br>') + '</blockquote>'); continue;
      }
      var para = [line]; i++;
      while (i < lines.length && lines[i].trim() && !isTableStart(i) && !/^\s*(#{1,4}\s|[-*•]\s|\d+[.)、]\s|>)/.test(lines[i])) { para.push(lines[i]); i++; }
      out.push('<p>' + para.map(inlineMd).join('<br>') + '</p>');
    }
    return out.join('');
  }

  /* ------------------------------------------------------------
     4. 学习进度（localStorage）
     ------------------------------------------------------------ */
  var STORE = 'renji_progress_v1';
  function defaultProg() { return { sh: {}, jg: {}, fm: {}, quiz: { rounds: 0, total: 0, correct: 0, best: 0 } }; }
  var PROG = (function () {
    try {
      var p = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (p && typeof p === 'object') {
        var d = defaultProg();
        d.sh = p.sh || {}; d.jg = p.jg || {}; d.fm = p.fm || {};
        d.quiz = Object.assign(d.quiz, p.quiz || {});
        return d;
      }
    } catch (e) { /* ignore */ }
    return defaultProg();
  })();
  function saveProg() { try { localStorage.setItem(STORE, JSON.stringify(PROG)); } catch (e) { /* ignore */ } }
  function masteryState(kind, key) { return PROG[kind][key] || ''; }
  function cycleMastery(kind, key) {
    var cur = PROG[kind][key] || '';
    var next = cur === '' ? 'mastered' : (cur === 'mastered' ? 'learning' : '');
    if (next) PROG[kind][key] = next; else delete PROG[kind][key];
    saveProg();
  }
  function masteryText(kind, key) {
    var s = PROG[kind][key] || '';
    if (s === 'mastered') return '已掌握';
    if (s === 'learning') return '需复习';
    return kind === 'fm' ? '标记掌握' : '标记已学';
  }
  function masteryBtnHtml(kind, key) {
    var s = PROG[kind][key] || '';
    return '<button type="button" class="mastery-btn" data-mastery="' + kind + '" data-key="' + esc(key) + '" data-state="' + s + '">' + masteryText(kind, key) + '</button>';
  }
  function masteredCount(kind) {
    var o = PROG[kind] || {}, n = 0;
    Object.keys(o).forEach(function (k) { if (o[k] === 'mastered') n++; });
    return n;
  }
  function updateTopStat() {
    var el = $('#topbar-stat'); if (!el) return;
    var total = SH.clauses.length + JG.clauses.length + FORMS.length;
    var n = masteredCount('sh') + masteredCount('jg') + masteredCount('fm');
    el.innerHTML = '已掌握 <b>' + n + '</b> / ' + total;
    el.title = '伤寒论 ' + masteredCount('sh') + '/' + SH.clauses.length + ' · 金匮 ' + masteredCount('jg') + '/' + JG.clauses.length + ' · 经方 ' + masteredCount('fm') + '/' + FORMS.length;
  }
  function refreshMasteryBtns(kind, key) {
    $$('[data-mastery="' + kind + '"]').forEach(function (b) {
      if (String(b.dataset.key) !== String(key)) return;
      var s = PROG[kind][key] || '';
      b.dataset.state = s;
      b.textContent = masteryText(kind, key);
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  /* ------------------------------------------------------------
     5. 视频：播放弹窗 / 懒加载语料
     ------------------------------------------------------------ */
  var quotesLoading = false, quoteCallbacks = [];
  function ensureQuotes(cb) {
    if (window.DATA_QUOTES) { if (cb) cb(window.DATA_QUOTES.quotes || []); return; }
    if (cb) quoteCallbacks.push(cb);
    if (quotesLoading) return;
    quotesLoading = true;
    var s = document.createElement('script');
    s.src = 'data/quotes.js';
    s.onload = function () {
      quotesLoading = false;
      var qs = (window.DATA_QUOTES && window.DATA_QUOTES.quotes) || [];
      quoteCallbacks.splice(0).forEach(function (f) { try { f(qs); } catch (e) { console.error(e); } });
    };
    s.onerror = function () {
      quotesLoading = false;
      quoteCallbacks.splice(0).forEach(function (f) { try { f(null); } catch (e) { console.error(e); } });
    };
    document.body.appendChild(s);
  }

  /* 后台为某集绑定了自有视频地址（source_type=direct）时，优先使用自有片源播放 */
  function findDirectEpisode(bvid) {
    var books = EP.books || [];
    for (var i = 0; i < books.length; i++) {
      var eps = books[i].episodes || [];
      for (var j = 0; j < eps.length; j++) {
        var e = eps[j];
        if (e.bvid === bvid && e.source_type === 'direct' && e.video_url) return e;
      }
    }
    return null;
  }
  function openPlayer(bvid, sec, label) {
    var modal = $('#player-modal'); if (!modal) return;
    sec = +sec || 0;
    $('#player-title').textContent = label ? '倪师原声 · ' + label : '倪师原声讲解';
    var direct = findDirectEpisode(bvid);
    if (direct) {
      $('#player-bili').href = direct.video_url;
      $('#player-bili').textContent = '新窗口播放';
      $('#player-box').innerHTML = '<video id="modal-video" controls playsinline preload="metadata" src="' + esc(direct.video_url) + '"></video>';
      var mv = $('#modal-video');
      if (mv) {
        mv.addEventListener('loadedmetadata', function () { try { if (sec > 0) mv.currentTime = sec; } catch (e) { /* ignore */ } });
        var pp = mv.play(); if (pp && pp.catch) pp.catch(function () { /* 浏览器可能禁止自动播放 */ });
      }
      $('#player-foot').innerHTML = '<span>时间点 ' + fmtSec(sec) + ' · 自有片源</span><span>该集已由管理员绑定自有视频地址，直接从本站片源播放。</span>';
    } else {
      $('#player-bili').href = 'https://www.bilibili.com/video/' + bvid + '?t=' + sec;
      $('#player-bili').textContent = '在 B 站打开本段';
      $('#player-box').innerHTML = '<iframe src="https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(bvid) + '&p=1&t=' + sec + '&autoplay=1&high_quality=1&danmaku=0" allowfullscreen scrolling="no" frameborder="0"></iframe>';
      $('#player-foot').innerHTML = '<span>时间点 ' + fmtSec(sec) + ' · 视频号 ' + esc(bvid) + '</span><span>视频版权归原权利人所有，本站不存储视频文件。</span><span>若无法播放，请点击右上角「在 B 站打开本段」。</span>';
    }
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll');
  }
  function closePlayer() {
    var modal = $('#player-modal'); if (!modal) return;
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    $('#player-box').innerHTML = '';
    document.body.classList.remove('no-scroll');
  }

  /* 条文内嵌判语：[ep, sec, t_hms, bvid, quote] */
  function clauseQuoteRow(q, bookShort) {
    var label = bookShort + pad2(q[0]) + ' · ' + q[2];
    return '<div class="quote-row">' +
      '<button type="button" class="quote-play" data-play="' + esc(q[3]) + '" data-t="' + q[1] + '" data-label="' + esc(label) + '"><span class="tri">▶</span>' + esc(q[2]) + '</button>' +
      '<div class="quote-main"><div class="quote-text">' + esc(q[4]) + '</div>' +
      '<div class="quote-meta"><span class="quote-ep">' + esc(label) + '</span><span>点击左侧时间点，可回放倪师原声</span></div></div></div>';
  }
  /* 全量语料：[book, ep, bvid, t_hms, sec, section, h2, h3, quote] */
  function fullQuoteRow(q, terms) {
    var label = (BOOK_SHORT[q[0]] || '') + pad2(q[1]) + ' · ' + (q[6] || '');
    var text = terms && terms.length ? hl(q[8], terms) : esc(q[8]);
    return '<div class="quote-row">' +
      '<button type="button" class="quote-play" data-play="' + esc(q[2]) + '" data-t="' + q[4] + '" data-label="' + esc(label + ' · ' + q[3]) + '"><span class="tri">▶</span>' + esc(q[3]) + '</button>' +
      '<div class="quote-main"><div class="quote-text">' + text + '</div>' +
      '<div class="quote-meta"><span class="quote-ep">' + esc(label) + '</span></div></div></div>';
  }

  function epLinks(bookId, eps) {
    if (!eps || !eps.length) return '<span class="small muted">暂无对应课程集</span>';
    return eps.map(function (ep) {
      return '<a class="ep-link" href="#/videos?book=' + bookId + '&ep=' + ep + '">' + BOOK_SHORT[bookId] + pad2(ep) + '</a>';
    }).join('');
  }

  /* ------------------------------------------------------------
     6. 通用组件
     ------------------------------------------------------------ */
  function pageHead(title, sub, seal) {
    return '<div class="page-head"><div><div class="h1">' + title + '</div><div class="ph-sub">' + sub + '</div></div>' + (seal ? '<span class="ph-seal">' + seal + '</span>' : '') + '</div>';
  }
  function crumb(parts) {
    return '<div class="crumb">' + parts.map(function (p, i) {
      var s = p.href ? '<a href="' + p.href + '">' + p.label + '</a>' : '<span>' + p.label + '</span>';
      return (i ? '<span class="sep">/</span>' : '') + s;
    }).join('') + '</div>';
  }
  function notFound(msg, backHref) {
    return '<div class="empty" style="padding:54px 20px"><div class="h2" style="margin-bottom:8px">' + esc(msg || '未找到内容') + '</div><div class="small muted" style="margin-bottom:16px">链接可能已失效，或该条目不在当前知识库范围内。</div><a class="btn btn-primary" href="' + (backHref || '#/') + '">返回</a></div>';
  }
  function miniFormulaHtml(f) {
    if (!f) return '';
    var state = masteryState('fm', f.id);
    return '<a class="mini-formula" href="#/formula/' + encodeURIComponent(f.id) + '">' +
      '<div class="mf-main"><div class="mf-name">' + esc(f.name) + '</div>' +
      '<div class="mf-sub">' + esc(excerpt(f.indication || f.explanation, 44)) + '</div>' +
      '<div class="mf-tags"><span class="tag tag-jade">' + esc(f.meridian || '—') + '</span><span class="tag">' + esc(f.group) + '</span>' + (state ? '<span class="mastery-dot ' + state + '"></span>' : '') + '</div></div></a>';
  }
  function outcomeLabel(o) {
    return o === 'good' ? '好转 / 有效' : (o === 'unknown' ? '结果未知' : (o === 'bad' ? '情况不佳' : '原始记录'));
  }
  function outcomePill(o) {
    return '<span class="outcome ' + (o || 'neutral') + '">' + outcomeLabel(o) + '</span>';
  }
  function formulaChips(ids) {
    if (!ids || !ids.length) return '';
    return ids.slice(0, 4).map(function (id) {
      var f = FBY.get(id); if (!f) return '';
      return '<a class="tag tag-red fm-chip" href="#/formula/' + encodeURIComponent(id) + '">' + esc(f.name) + '</a>';
    }).join('');
  }
  function getChapterOfSh(c) { return SHCH.get(c.chapterId) || { name: c.chapterId, short: c.chapterId, meridian: c.meridian }; }

  /* ------------------------------------------------------------
     7. 页面：总览
     ------------------------------------------------------------ */
  var MER_GROUPS = [
    { name: '太阳', chs: ['taiyang-shang', 'taiyang-zhong', 'taiyang-xia'], desc: '表证初起，脉浮，头项强痛而恶寒', eg: '桂枝汤 · 麻黄汤 · 小青龙汤' },
    { name: '阳明', chs: ['yangming'], desc: '胃家实，身热汗自出，不恶寒反恶热', eg: '白虎汤 · 承气汤类 · 茵陈蒿汤' },
    { name: '少阳', chs: ['shaoyang'], desc: '口苦咽干目眩，寒热往来，胸胁苦满', eg: '小柴胡汤 · 大柴胡汤' },
    { name: '太阴', chs: ['taiyin'], desc: '腹满而吐，食不下，自利益甚', eg: '理中丸 · 桂枝加芍药汤' },
    { name: '少阴', chs: ['shaoyin'], desc: '脉微细，但欲寐，心肾阳衰', eg: '四逆汤 · 真武汤 · 黄连阿胶汤' },
    { name: '厥阴', chs: ['jueyin'], desc: '寒热错杂，消渴，气上撞心', eg: '乌梅丸 · 当归四逆汤' }
  ];
  function merCount(m) {
    var n = 0; m.chs.forEach(function (id) { var ch = SHCH.get(id); if (ch) n += ch.range[1] - ch.range[0] + 1; }); return n;
  }

  function renderHome() {
    var st = META.stats || {};
    var seed = dayOfYear();
    var dailyClause = SH.clauses[(seed * 7) % SH.clauses.length];
    var dailyFormula = FORMS[(seed * 11 + 3) % FORMS.length];
    var casePool = STRUCT.filter(function (c) { return c.id > 1 && c.diagnosis && c.formulaText && c.formulaText.length > 2; });
    var dailyCase = casePool[(seed * 13 + 5) % casePool.length];
    var dch = getChapterOfSh(dailyClause);
    var merHtml = MER_GROUPS.map(function (m) {
      var n = merCount(m), pct = Math.round(n / 178 * 100);
      return '<a class="mer-card" href="#/shanghan?mer=' + encodeURIComponent(m.name) + '">' +
        '<span class="mc-bg">' + m.name.charAt(0) + '</span>' +
        '<div class="mc-name">' + m.name + '病</div>' +
        '<div class="mc-count">' + n + ' 条条文</div>' +
        '<div class="mc-desc">' + esc(m.desc) + '</div>' +
        '<div class="mc-bar"><i style="width:' + Math.max(8, pct) + '%"></i></div>' +
        '</a>';
    }).join('');

    var modules = [
      ['伤', '', '伤寒论', '398 条 · 10 篇', '宋本 398 条，按太阳上中下、阳明、少阳、太阴、少阴、厥阴、霍乱、阴阳易归类；每条配原文、倪师解读与视频判语。', '#/shanghan'],
      ['金', 'jade', '金匮要略', (st.jgClauses || 408) + ' 条 · 23 篇', '脏腑经络先后至妇人杂病，附续伤寒篇与差后劳复；按 23 篇归类，条文配倪师逐条讲解。', '#/jingui'],
      ['方', 'gold', '经方集', (st.formulas || 314) + ' 首 · ' + (st.formulaGroups || 19) + ' 类', '按解表、清热、温里、补益等 19 类归方；含组成、原方剂量、临床参考、方义与条文·医案互链。', '#/formulas'],
      ['案', 'blue', '医案库', (st.structuredCases || 1257) + ' + ' + (st.narrativeCases || 243) + ' 例', '1257 例结构化医案（诊断/病机/方药/结果）+ 243 例分类叙事医案，可按病类、方剂检索。', '#/cases'],
      ['课', 'jade', '视频课', (st.episodes || 117) + ' 集 · ' + (st.books || 6) + ' 部', '人纪六部 117 集，19,294 条逐句原声判语精确到秒，点击即可回放倪师原话。', '#/videos'],
      ['析', '', '辨证分析', '症状 → 方证 · 配伍 · 依据', '输入症状，按六经八纲辨析病机，推演方证与中药配伍思路、配伍结果，并附条文 · 倪师解读 · 医案依据。', '#/analyze'],
      ['学', '', '学习中心', '背诵 · 自测 · 进度', '条文挖空闪卡、方剂闪卡、十题自测（条文填空 / 组成归属 / 六经归属 / 医案用方 / 主治），进度保存在本机。', '#/learn']
    ].map(function (m) {
      return '<a class="card card-hover module-card" href="' + m[5] + '">' +
        '<span class="module-ico ' + m[1] + '">' + m[0] + '</span>' +
        '<div class="module-body"><div class="mt">' + m[2] + ' <small>' + m[3] + '</small></div><div class="md">' + m[4] + '</div></div></a>';
    }).join('');

    var paths = [
      ['01', '针灸大成', '先明经络腧穴', '#/videos?book=06-zhenjiu', (st.books ? '44 集' : '')],
      ['02', '黄帝内经', '阴阳五行·藏象', '#/videos?book=04-neijing', '19 集'],
      ['03', '神农本草经', '药性·气味·主治', '#/videos?book=03-bencao', '14 集'],
      ['04', '伤寒论', '六经辨证 · 398 条', '#/shanghan', '398 条'],
      ['05', '金匮要略', '杂病辨治 · 23 篇', '#/jingui', (st.jgClauses || 408) + ' 条']
    ].map(function (p) {
      return '<a class="path-step" href="' + p[3] + '"><div class="ps-no">STEP ' + p[0] + '</div><div class="ps-name">' + p[1] + '</div><div class="ps-sub">' + p[2] + ' · ' + p[4] + '</div></a>';
    }).join('');

    var heroPh = (window.matchMedia && window.matchMedia('(max-width:760px)').matches)
      ? '搜条文、方剂、医案、原声…'
      : '搜一条条文、一首方、一个医案或一句原声… 如：小柴胡汤';
    return '' +
      '<section class="hero">' +
        '<div class="hero-top"><div class="hero-main">' +
          '<div class="hero-kicker">倪海厦 · 人纪经方知识库</div>' +
          '<h1 class="hero-title">溯源<em>伤寒金匮</em>，跟读倪师<em>人纪</em></h1>' +
          '<p class="hero-desc">把经方、条文、医案与 19,294 条原声判语汇成一座可查询、可背诵、可回放的中医知识库。每一条讲解都能定位到 B 站原视频的那一秒。</p>' +
          '<div class="hero-quote">「中医很简单，就是阴阳气血。你搞懂了，一通百通。」—— 倪海厦</div>' +
        '</div><div class="hero-seal">人纪<br>经方</div></div>' +
        '<form class="hero-search" id="hero-search-form" autocomplete="off"><input id="hero-search-input" type="search" placeholder="' + heroPh + '"><button class="btn btn-primary" type="submit">开始检索</button></form>' +
        '<div class="hero-sugg"><span>试试：</span><a href="#/analyze">辨证分析</a><a href="#/search?q=小柴胡汤">小柴胡汤</a><a href="#/search?q=太阳病">太阳病</a><a href="#/search?q=失眠">失眠</a><a href="#/search?q=乳癌">乳癌</a><a href="#/search?q=附子">附子</a></div>' +
        '<div class="hero-stats">' +
          '<div class="hs-item"><div class="hs-num">' + (st.shClauses || 398) + '</div><div class="hs-label"><b>伤寒论</b>条文</div></div>' +
          '<div class="hs-item"><div class="hs-num">' + (st.jgClauses || 408) + '</div><div class="hs-label"><b>金匮要略</b>条文</div></div>' +
          '<div class="hs-item"><div class="hs-num">' + (st.formulas || 314) + '</div><div class="hs-label"><b>经方</b>分类收录</div></div>' +
          '<div class="hs-item"><div class="hs-num">' + ((st.structuredCases || 1257) + (st.narrativeCases || 243)) + '</div><div class="hs-label"><b>医案</b>结构化 + 叙事</div></div>' +
          '<div class="hs-item"><div class="hs-num">' + (st.quotes || 19294).toLocaleString('en-US') + '</div><div class="hs-label"><b>原声判语</b> · ' + (st.episodes || 117) + ' 集</div></div>' +
        '</div>' +
      '</section>' +

      '<section class="section"><div class="section-head"><div class="section-title">六经辨证</div><span class="section-sub">点击任一经，查看对应条文与经方</span><span class="sh-line"></span><a class="link-more" href="#/shanghan">全部条文 →</a></div>' +
        '<div class="mer-grid">' + merHtml + '</div></section>' +

      '<section class="section"><div class="section-head"><div class="section-title">今日三读</div><span class="section-sub">一日一条 · 一日一方 · 一日一案</span><span class="sh-line"></span></div>' +
        '<div class="daily-grid">' +
          '<div class="card daily-card"><div class="dc-kicker">今日条文 · 第 ' + dailyClause.n + ' 条</div><div class="dc-title">' + esc(dch.name) + '</div><div class="dc-body">' + decorateText(dailyClause.text, dailyClause.formulas) + '</div>' +
            '<div class="dc-foot">' + (dailyClause.quotes.length ? '<button type="button" class="quote-play" data-play="' + esc(dailyClause.quotes[0][3]) + '" data-t="' + dailyClause.quotes[0][1] + '" data-label="伤' + pad2(dailyClause.quotes[0][0]) + ' · ' + esc(dailyClause.quotes[0][2]) + '"><span class="tri">▶</span>听倪师原声</button>' : '') +
            '<a class="link-more" href="#/shanghan/' + dailyClause.n + '">看完整解读 →</a></div></div>' +
          '<div class="card daily-card"><div class="dc-kicker">今日经方</div><div class="dc-title">' + esc(dailyFormula.name) + '</div><div class="dc-body">' + esc(excerpt(dailyFormula.indication || dailyFormula.explanation, 96)) + '</div>' +
            '<div class="dc-foot"><span class="tag tag-red">' + esc(dailyFormula.group) + '</span><span class="tag tag-jade">' + esc(dailyFormula.meridian) + '</span><a class="link-more" href="#/formula/' + encodeURIComponent(dailyFormula.id) + '">看方解 →</a></div></div>' +
          '<div class="card daily-card"><div class="dc-kicker">今日医案 · #' + dailyCase.id + '</div><div class="dc-title">' + esc(dailyCase.diagnosis) + '</div><div class="dc-body">' + esc(excerpt(dailyCase.formulaText, 74)) + '</div>' +
            '<div class="dc-foot">' + formulaChips(dailyCase.formulas) + '<a class="link-more" href="#/case/s/' + dailyCase.id + '">读全案 →</a></div></div>' +
        '</div></section>' +

      '<section class="section"><div class="section-head"><div class="section-title">知识库分区</div><span class="section-sub">经方 · 条文 · 医案 · 视频 · 学习</span><span class="sh-line"></span></div>' +
        '<div class="module-grid">' + modules + '</div></section>' +

      '<section class="section"><div class="section-head"><div class="section-title">倪师推荐学习顺序</div><span class="section-sub">针灸 → 黄帝内经 → 神农本草经 → 伤寒论 → 金匮要略</span><span class="sh-line"></span></div>' +
        '<div class="path-list">' + paths + '</div></section>';
  }

  /* ------------------------------------------------------------
     8. 页面：伤寒论
     ------------------------------------------------------------ */
  function shFiltered() {
    var f = PS.shList, terms = termList(f.kw), mer = f.mer;
    return SH.clauses.filter(function (c) {
      var ch = getChapterOfSh(c);
      if (f.ch !== 'all' && c.chapterId !== f.ch) return false;
      if (mer && c.meridian !== mer) return false;
      if (!terms.length) return true;
      var fnames = c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      var hay = c.n + ' ' + c.text + ' ' + c.explanation + ' ' + fnames + ' ' + ch.name + ' ' + ch.meridian;
      return hits(hay, terms);
    });
  }
  function shItemHtml(c) {
    var ch = getChapterOfSh(c);
    var state = masteryState('sh', c.n);
    var preview = excerpt(c.explanation, 96);
    return '<article class="clause-card">' +
      '<a class="card-cover" href="#/shanghan/' + c.n + '" aria-label="查看伤寒论第' + c.n + '条"></a>' +
      '<div class="clause-no"><b>' + c.n + '</b><small>条</small></div>' +
      '<div class="clause-body">' +
        '<div class="clause-meta"><span class="tag tag-red">' + esc(ch.name) + '</span><span class="tag tag-jade">' + esc(c.meridian) + '</span>' +
          (c.quotes.length ? '<span class="tag">原声 ' + c.quotes.length + '</span>' : '') +
          (c.formulas.length ? '<span class="tag">经方 ' + c.formulas.length + '</span>' : '') + '</div>' +
        '<div class="clause-text">' + decorateText(c.text, c.formulas) + '</div>' +
        (preview ? '<div class="clause-preview">' + esc(preview) + '</div>' : '') +
        '<div class="clause-foot"><span>点击卡片查看倪师解读</span><span class="dot">·</span><a class="link-more" href="#/shanghan/' + c.n + '">查看解读 →</a></div>' +
      '</div>' +
      (state ? '<span class="mastery-dot ' + state + '" title="' + (state === 'mastered' ? '已掌握' : '需复习') + '"></span>' : '') +
      '</article>';
  }
  function shListHtml() {
    var arr = shFiltered();
    if (!arr.length) return '<div class="empty">没有找到匹配的条文。试试更换关键词，或切换到「全部」。</div>';
    return '<div class="list-summary"><span>共 <b>' + arr.length + '</b> 条</span>' + (PS.shList.mer ? '<span class="tag tag-jade">' + esc(PS.shList.mer) + '病</span>' : '') + (PS.shList.ch !== 'all' && SHCH.get(PS.shList.ch) ? '<span class="tag">' + esc(SHCH.get(PS.shList.ch).name) + '</span>' : '') + (PS.shList.kw ? '<span class="tag tag-gold">筛选：' + esc(PS.shList.kw) + '</span>' : '') + '</div>' +
      '<div class="clause-list">' + arr.map(shItemHtml).join('') + '</div>';
  }
  function renderShList(q) {
    var ch = q.get('ch') || 'all';
    var mer = q.get('mer') || '';
    var kw = q.get('kw') || '';
    PS.shList = { ch: ch, mer: mer, kw: kw };
    var chapters = SH.chapters.filter(function (c) { return !mer || c.meridian === mer; });
    if (ch !== 'all' && !chapters.some(function (c) { return c.id === ch; })) ch = 'all';
    PS.shList.ch = ch;
    var pills = '<a class="pill ' + (ch === 'all' ? 'active' : '') + '" href="#/shanghan' + (mer ? '?mer=' + encodeURIComponent(mer) : '') + '">全部<small>' + chapters.reduce(function (n, c) { return n + c.range[1] - c.range[0] + 1; }, 0) + '</small></a>';
    chapters.forEach(function (c) {
      pills += '<a class="pill ' + (ch === c.id ? 'active' : '') + '" href="#/shanghan?ch=' + c.id + (mer ? '&mer=' + encodeURIComponent(mer) : '') + '">' + esc(c.short) + '<small>' + (c.range[1] - c.range[0] + 1) + '</small></a>';
    });
    var activeCh = ch !== 'all' ? SHCH.get(ch) : null;
    return pageHead('伤寒论', '宋本 398 条 · 按六经与篇章归类。每条含原文、倪师逐条解读、相关经方与原声判语。', '六经辨证') +
      (mer ? '<div class="banner"><span>当前按 <b>' + esc(mer) + '病</b> 筛选</span><a href="#/shanghan">清除筛选</a></div>' : '') +
      '<div class="chapter-strip">' + pills + '</div>' +
      (activeCh ? '<div class="chapter-intro"><b>' + esc(activeCh.name) + '</b> · 第 ' + activeCh.range[0] + '–' + activeCh.range[1] + ' 条<br>' + esc(activeCh.desc) + '</div>' : '') +
      '<div class="toolbar"><input id="sh-filter" class="field grow" type="search" placeholder="在条文内筛选：条号、症状、方名、脏腑…（如：汗出 恶风 / 小柴胡）" value="' + esc(kw) + '"></div>' +
      '<div id="sh-list">' + shListHtml() + '</div>';
  }

  function renderShDetail(n) {
    var c = SHN.get(n);
    if (!c) return notFound('未找到《伤寒论》第 ' + n + ' 条', '#/shanghan');
    var ch = getChapterOfSh(c);
    var fcards = c.formulas.length ? c.formulas.map(function (id) { return miniFormulaHtml(FBY.get(id)); }).join('') : '<div class="small muted">本条未直接对应经方。</div>';
    var quotes = c.quotes.length ? c.quotes.map(function (q) { return clauseQuoteRow(q, '伤'); }).join('') :
      '<div class="empty" style="padding:16px">本条暂无逐句原声判语，可观看「' + esc(ch.name) + '」课程视频。</div>';
    var prev = n > 1 ? SHN.get(n - 1) : null, next = n < 398 ? SHN.get(n + 1) : null;
    var relatedCases = [];
    c.formulas.forEach(function (fid) {
      STRUCT.forEach(function (sc) { if (sc.formulas.indexOf(fid) >= 0 && relatedCases.length < 4 && relatedCases.indexOf(sc) < 0) relatedCases.push(sc); });
    });
    var caseHtml = relatedCases.length ? relatedCases.map(function (sc) {
      return '<a class="clause-mini" href="#/case/s/' + sc.id + '"><div class="cm-head"><span class="tag tag-gold">医案 #' + sc.id + '</span><span class="tag">' + esc(sc.cat) + '</span></div><div class="cm-text">' + esc(sc.diagnosis || sc.pathogenesis || '（未载）') + ' · ' + esc(excerpt(sc.formulaText, 40)) + '</div></a>';
    }).join('') : '<div class="small muted">暂无关联医案。</div>';

    return crumb([{ label: '伤寒论', href: '#/shanghan' }, { label: '第 ' + n + ' 条' }]) +
      '<div class="detail-grid"><div class="detail-main">' +
        '<div class="orig-card">' +
          '<div class="orig-title-bar"><span class="ot-no">第 ' + c.n + ' 条</span><span class="ot-name">' + esc(ch.name) + '</span><span class="tag tag-jade">' + esc(c.meridian) + '病</span></div>' +
          '<div class="orig-label"><span class="tag tag-red">伤寒论 · 原文</span><span class="tag">宋本</span>' + (c.quotes.length ? '<span class="tag tag-gold">倪师原声 ' + c.quotes.length + ' 条</span>' : '') + '</div>' +
          '<div class="orig-text">' + decorateText(c.text, c.formulas) + '</div>' +
          '<div class="orig-actions">' + masteryBtnHtml('sh', c.n) + '<span class="small muted">点击方名可查看经方详情</span></div>' +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">倪师解读</div>' +
          (c.explanation ? '<div class="rich">' + richText(c.explanation) + '</div>' : '<div class="empty" style="padding:16px">本条为宋本原文补足（第 391–398 条），知识库未单独收录倪师逐条释义。可参考「霍乱病 / 阴阳易差后劳复」篇课程视频，或翻阅《伤寒论》相关讲义。</div>') +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">倪师原声讲解<span class="pt-more">' + c.quotes.length + ' 条判语 · 点击回放</span></div>' +
          '<div class="quote-list">' + quotes + '</div>' +
          '<div class="orig-actions" style="margin-top:12px"><span class="small muted">本篇课程：</span><div class="ep-links">' + epLinks('01-shanghan', ch.episodes) + '</div></div>' +
        '</div>' +
        '<div class="prev-next">' +
          (prev ? '<a href="#/shanghan/' + prev.n + '">上一条 · 第 ' + prev.n + ' 条<span>' + esc(excerpt(prev.text, 26)) + '</span></a>' : '<a class="disabled"></a>') +
          (next ? '<a class="next" href="#/shanghan/' + next.n + '">下一条 · 第 ' + next.n + ' 条<span>' + esc(excerpt(next.text, 26)) + '</span></a>' : '<a class="disabled"></a>') +
        '</div>' +
      '</div><aside class="detail-aside">' +
        '<div class="panel"><div class="panel-title">相关经方</div>' + fcards + '</div>' +
        '<div class="panel"><div class="panel-title">相关医案</div>' + caseHtml + '</div>' +
        '<div class="panel"><div class="panel-title">学习状态</div><div class="small muted" style="margin-bottom:8px">标记后可在「学习中心」查看进度，也可在闪卡中重点复习未掌握条目。</div>' + masteryBtnHtml('sh', c.n) + '</div>' +
      '</aside></div>';
  }

  /* ------------------------------------------------------------
     9. 页面：金匮要略
     ------------------------------------------------------------ */
  function jgChaptersWithClauses() {
    return JG.chapters.filter(function (c) { return c.clauseCount > 0; });
  }
  function jgClausesOf(chId) {
    return JG.clauses.filter(function (c) { return c.chapterId === chId; });
  }
  function jgItemHtml(c) {
    var ch = JGCH.get(c.chapterId) || { name: c.chapterId };
    var state = masteryState('jg', c.i);
    var preview = excerpt(c.explanation, 96);
    return '<article class="clause-card">' +
      '<a class="card-cover" href="#/jingui/' + c.i + '" aria-label="查看金匮要略条文"></a>' +
      '<div class="clause-no"><b>' + c.seq + '</b><small>篇内</small></div>' +
      '<div class="clause-body">' +
        '<div class="clause-meta"><span class="tag tag-red">' + esc(ch.short || ch.name) + '</span>' +
          (c.quotes.length ? '<span class="tag tag-gold">原声 ' + c.quotes.length + '</span>' : '') +
          (c.formulas.length ? '<span class="tag">经方 ' + c.formulas.length + '</span>' : '') + '</div>' +
        '<div class="clause-text">' + decorateText(c.text, c.formulas) + '</div>' +
        (preview ? '<div class="clause-preview">' + esc(preview) + '</div>' : '') +
        '<div class="clause-foot"><span>点击卡片查看倪师解读</span><span class="dot">·</span><a class="link-more" href="#/jingui/' + c.i + '">查看解读 →</a></div>' +
      '</div>' +
      (state ? '<span class="mastery-dot ' + state + '"></span>' : '') +
      '</article>';
  }
  function jgChapterGridHtml() {
    var chapters = jgChaptersWithClauses();
    return '<div class="jg-chapter-grid">' + chapters.map(function (c) {
      var label = c.id === 'xu' ? '续' : pad2(c.no);
      return '<a class="card card-hover jg-chapter-card" href="#/jingui?ch=' + c.id + '">' +
        '<span class="jno">' + label + '</span><div style="flex:1;min-width:0">' +
        '<div class="jname">' + esc(c.short) + '</div>' +
        '<div class="jmeta">' + c.clauseCount + ' 条条文 · 视频 ' + (c.episodes.length ? c.episodes.map(function (e) { return '金' + pad2(e); }).join(' / ') : '—') + '</div>' +
        '<div class="jdesc">' + esc(JG_DESC[c.id] || c.intro || '') + '</div></div></a>';
    }).join('') + '</div>';
  }
  function jgChapterClauseListHtml(chId, kw) {
    var terms = termList(kw);
    var arr = jgClausesOf(chId).filter(function (c) {
      if (!terms.length) return true;
      var fn = c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      return hits(c.text + ' ' + c.explanation + ' ' + fn + ' ' + c.seq, terms);
    });
    if (!arr.length) return '<div class="empty">本篇没有匹配「' + esc(kw) + '」的条文。</div>';
    return '<div class="list-summary"><span>共 <b>' + arr.length + '</b> 条</span>' + (kw ? '<span class="tag tag-gold">筛选：' + esc(kw) + '</span>' : '') + '</div><div class="clause-list">' + arr.map(jgItemHtml).join('') + '</div>';
  }
  function renderJgList(q) {
    var chId = q.get('ch') || '';
    if (chId && !JGCH.get(chId)) chId = '';
    PS.jgList = { chId: chId };
    var pills = '<a class="pill ' + (!chId ? 'active' : '') + '" href="#/jingui">篇章总览</a>' + JG.chapters.map(function (c) {
      return '<a class="pill ' + (chId === c.id ? 'active' : '') + '" href="#/jingui?ch=' + c.id + '">' + esc(c.short) + '<small>' + c.clauseCount + '</small></a>';
    }).join('');
    var body;
    if (chId) {
      var ch = JGCH.get(chId), label = ch.id === 'xu' ? '续' : pad2(ch.no);
      body = '<div class="crumb" style="margin-top:12px"><a href="#/jingui">篇章总览</a><span class="sep">/</span><span>' + esc(ch.short) + '</span></div>' +
        '<div class="chapter-intro"><b>' + esc(ch.name) + '</b> · ' + (ch.clauseCount ? ch.clauseCount + ' 条' : '篇章导语') +
          (ch.intro ? '<div style="margin-top:6px">' + esc(excerpt(ch.intro, 220)) + '</div>' : '') + '</div>' +
        (ch.clauseCount ? '<div class="toolbar"><input id="jg-filter" class="field grow" type="search" placeholder="在「' + esc(ch.short) + '」内筛选：症状、方名、关键词…"></div><div id="jg-clause-list">' + jgChapterClauseListHtml(chId, '') + '</div>' :
          '<div class="empty">本篇为课程导言，无独立条文。请从上方选择其他篇章，或观看「金匮要略」课程视频。</div>');
      PS.jgList.chId = chId;
    } else {
      body = jgChapterGridHtml();
    }
    return pageHead('金匮要略', (META.stats ? META.stats.jgClauses : 408) + ' 条 · 23 篇（附前言与续伤寒篇）。按篇归类，每条配原文、倪师解读、相关经方与原声判语。', '杂病辨治') +
      '<div class="chapter-strip">' + pills + '</div>' + body;
  }

  function renderJgDetail(i) {
    var c = JGI.get(i);
    if (!c) return notFound('未找到该条《金匮要略》条文', '#/jingui');
    var ch = JGCH.get(c.chapterId) || { name: c.chapterId, short: c.chapterId, episodes: [] };
    var fcards = c.formulas.length ? c.formulas.map(function (id) { return miniFormulaHtml(FBY.get(id)); }).join('') : '<div class="small muted">本条未直接对应经方。</div>';
    var quotes = c.quotes.length ? c.quotes.map(function (q) { return clauseQuoteRow(q, '金'); }).join('') :
      '<div class="empty" style="padding:16px">本条暂无逐句原声判语，可观看「' + esc(ch.short) + '」篇课程视频。</div>';
    var sorted = JG.clauses.slice().sort(function (a, b) { return a.i - b.i; });
    var pos = sorted.findIndex(function (x) { return x.i === c.i; });
    var prev = pos > 0 ? sorted[pos - 1] : null, next = pos < sorted.length - 1 ? sorted[pos + 1] : null;
    var relatedNarr = NARR.filter(function (n) { return n.formulas.some(function (fid) { return c.formulas.indexOf(fid) >= 0; }); }).slice(0, 3);
    var narrHtml = relatedNarr.length ? relatedNarr.map(function (n) {
      return '<a class="clause-mini" href="#/case/n/' + n.id + '"><div class="cm-head"><span class="tag tag-gold">医案 ' + n.id + '</span><span class="tag">' + esc(n.disease || n.cat) + '</span></div><div class="cm-text">' + esc(n.title) + '</div></a>';
    }).join('') : '<div class="small muted">暂无关联叙事医案。</div>';

    return crumb([{ label: '金匮要略', href: '#/jingui' }, { label: ch.short, href: '#/jingui?ch=' + ch.id }, { label: '篇内第 ' + c.seq + ' 条' }]) +
      '<div class="detail-grid"><div class="detail-main">' +
        '<div class="orig-card">' +
          '<div class="orig-title-bar"><span class="ot-no" style="font-size:20px">' + (ch.id === 'xu' ? '续伤寒篇' : '第' + cnNum(ch.no) + '篇') + '</span><span class="ot-name">' + esc(ch.short) + '</span><span class="tag tag-jade">篇内第 ' + c.seq + ' 条</span></div>' +
          '<div class="orig-label"><span class="tag tag-red">金匮要略 · 原文</span>' + (c.quotes.length ? '<span class="tag tag-gold">倪师原声 ' + c.quotes.length + ' 条</span>' : '') + '</div>' +
          '<div class="orig-text">' + decorateText(c.text, c.formulas) + '</div>' +
          '<div class="orig-actions">' + masteryBtnHtml('jg', c.i) + '<span class="small muted">点击方名可查看经方详情</span></div>' +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">倪师解读</div>' +
          (c.explanation ? '<div class="rich">' + richText(c.explanation) + '</div>' : '<div class="empty" style="padding:16px">本条暂无讲解文本。</div>') +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">倪师原声讲解<span class="pt-more">' + c.quotes.length + ' 条判语 · 点击回放</span></div>' +
          '<div class="quote-list">' + quotes + '</div>' +
          '<div class="orig-actions" style="margin-top:12px"><span class="small muted">本篇课程：</span><div class="ep-links">' + epLinks('02-jinkui', ch.episodes) + '</div></div>' +
        '</div>' +
        '<div class="prev-next">' +
          (prev ? '<a href="#/jingui/' + prev.i + '">上一篇段 · ' + esc((JGCH.get(prev.chapterId) || {}).short || '') + ' 第 ' + prev.seq + ' 条<span>' + esc(excerpt(prev.text, 24)) + '</span></a>' : '<a class="disabled"></a>') +
          (next ? '<a class="next" href="#/jingui/' + next.i + '">下一篇段 · ' + esc((JGCH.get(next.chapterId) || {}).short || '') + ' 第 ' + next.seq + ' 条<span>' + esc(excerpt(next.text, 24)) + '</span></a>' : '<a class="disabled"></a>') +
        '</div>' +
      '</div><aside class="detail-aside">' +
        '<div class="panel"><div class="panel-title">相关经方</div>' + fcards + '</div>' +
        '<div class="panel"><div class="panel-title">相关医案</div>' + narrHtml + '</div>' +
        '<div class="panel"><div class="panel-title">学习状态</div><div class="small muted" style="margin-bottom:8px">标记后可在「学习中心」查看进度。</div>' + masteryBtnHtml('jg', c.i) + '</div>' +
      '</aside></div>';
  }
  function cnNum(n) {
    var d = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n <= 10) return n === 10 ? '十' : d[n];
    if (n < 20) return '十' + (n % 10 ? d[n % 10] : '');
    if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '');
    return String(n);
  }

  /* ------------------------------------------------------------
     10. 页面：经方
     ------------------------------------------------------------ */
  function formulaCardHtml(f) {
    var state = masteryState('fm', f.id);
    var herbs = f.components.map(function (c) { return c.name; }).join(' · ');
    return '<article class="card card-hover formula-card">' +
      '<a class="card-cover" href="#/formula/' + encodeURIComponent(f.id) + '" aria-label="查看经方 ' + esc(f.name) + '"></a>' +
      '<div class="fc-top"><div class="fc-name">' + esc(f.name) + '</div>' + (state ? '<span class="mastery-dot ' + state + '" style="margin-left:auto;position:relative;z-index:2"></span>' : '') + '</div>' +
      '<div class="fc-tags"><span class="tag tag-red">' + esc(f.group) + '</span><span class="tag tag-jade">' + esc(f.meridian || '未分经') + '</span>' + (f.category && f.category !== f.group ? '<span class="tag">' + esc(f.category) + '</span>' : '') + '</div>' +
      '<div class="fc-ind">' + esc(f.indication || f.explanation) + '</div>' +
      '<div class="fc-herbs"><b>组成</b>　' + esc(herbs || '—') + '</div>' +
      '<div class="fc-foot"><span>相关条文 ' + (f.shLinks.length + f.jgLinks.length) + '</span><span>·</span><span>医案 ' + f.caseCount + '</span><span class="fc-cases">' + f.components.length + ' 味</span></div>' +
      '</article>';
  }
  function formulaListHtml() {
    var s = PS.fList, terms = termList(s.kw);
    var arr = FORMS.filter(function (f) {
      if (s.g !== 'all' && f.group !== s.g) return false;
      if (!terms.length) return true;
      var hay = [f.name, f.alias, f.meridian, f.category, f.group, f.indication, f.explanation, f.dosage, f.contraindication].concat(f.components.map(function (c) { return c.name + ' ' + (c.role || ''); })).join(' ');
      return hits(hay, terms);
    });
    if (!arr.length) return '<div class="empty">没有找到匹配的经方。可尝试减少关键词或切换分类。</div>';
    return '<div class="list-summary"><span>共 <b>' + arr.length + '</b> 首</span>' + (s.g !== 'all' ? '<span class="tag tag-red">' + esc(s.g) + '</span>' : '') + (s.kw ? '<span class="tag tag-gold">筛选：' + esc(s.kw) + '</span>' : '') + '</div>' +
      '<div class="grid g3">' + arr.map(formulaCardHtml).join('') + '</div>';
  }
  function renderFormulas(q) {
    var g = q.get('g') || 'all', kw = q.get('kw') || '';
    PS.fList = { g: g, kw: kw };
    var counts = {};
    FORMS.forEach(function (f) { counts[f.group] = (counts[f.group] || 0) + 1; });
    var groups = (FMD.groups || []).filter(function (gr) { return counts[gr]; });
    var pills = '<a class="pill ' + (g === 'all' ? 'active' : '') + '" href="#/formulas">全部<small>' + FORMS.length + '</small></a>' + groups.map(function (gr) {
      return '<a class="pill ' + (g === gr ? 'active' : '') + '" href="#/formulas?g=' + encodeURIComponent(gr) + '">' + esc(gr) + '<small>' + counts[gr] + '</small></a>';
    }).join('');
    return pageHead('经方集', FORMS.length + ' 首经方与经验方，按 ' + groups.length + ' 个方剂类别归类；含组成、原方剂量、临床参考、方义、主治禁忌，并与条文、医案、原声讲解互链。', '经方') +
      '<div class="chapter-strip">' + pills + '</div>' +
      '<div class="toolbar"><input id="fm-filter" class="field grow" type="search" placeholder="筛选方名、药味、主治、六经…（如：桂枝 芍药 / 少阳 / 失眠）" value="' + esc(kw) + '"></div>' +
      '<div id="fm-list">' + formulaListHtml() + '</div>';
  }

  function renderFormulaDetail(id) {
    var f = FBY.get(id);
    if (!f) return notFound('未找到该经方', '#/formulas');
    var comps = f.components.length ? f.components.map(function (c) {
      return '<tr><td class="herb">' + esc(c.name) + '</td><td class="dose">' + esc(c.dosage || '—') + '</td><td class="clinic">' + esc(c.clinical || '—') + '</td><td class="role">' + esc(c.role || '—') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="muted">原资料未载组成。</td></tr>';
    var related = [];
    f.shLinks.forEach(function (n) { related.push({ type: 'sh', key: n }); });
    f.jgLinks.forEach(function (i) { related.push({ type: 'jg', key: i }); });
    function relMini(r) {
      var c = r.type === 'sh' ? SHN.get(r.key) : JGI.get(r.key);
      if (!c) return '';
      var href = r.type === 'sh' ? '#/shanghan/' + c.n : '#/jingui/' + c.i;
      var label = r.type === 'sh' ? '伤寒 · 第 ' + c.n + ' 条' : '金匮 · ' + ((JGCH.get(c.chapterId) || {}).short || '') + ' 第 ' + c.seq + ' 条';
      return '<a class="clause-mini" href="' + href + '"><div class="cm-head"><span class="tag ' + (r.type === 'sh' ? 'tag-red' : 'tag-jade') + '">' + label + '</span></div><div class="cm-text">' + esc(c.text) + '</div></a>';
    }
    var relVisible = related.slice(0, 8).map(relMini).join('');
    var relMore = related.slice(8).map(relMini).join('');
    var relHtml = related.length ? relVisible + (related.length > 8 ? '<details class="more-block"><summary>展开其余 ' + (related.length - 8) + ' 条相关条文</summary>' + relMore + '</details>' : '') : '<div class="small muted">本方未直接索引到伤寒 / 金匮条文，可参考组成与主治。</div>';
    var sc = STRUCT.filter(function (c) { return c.formulas.indexOf(f.id) >= 0; });
    var nc = NARR.filter(function (c) { return c.formulas.indexOf(f.id) >= 0; });
    var scCards = sc.slice(0, 5).map(function (c) {
      return '<a class="clause-mini" href="#/case/s/' + c.id + '"><div class="cm-head"><span class="tag tag-gold">医案 #' + c.id + '</span><span class="tag">' + esc(c.cat) + '</span>' + outcomePill(c.outcome) + '</div><div class="cm-text">' + esc(c.diagnosis || '（未载诊断）') + ' · ' + esc(excerpt(c.formulaText, 46)) + '</div></a>';
    }).join('');
    var ncCards = nc.slice(0, 4).map(function (c) {
      return '<a class="clause-mini" href="#/case/n/' + c.id + '"><div class="cm-head"><span class="tag tag-gold">叙事 ' + c.id + '</span><span class="tag">' + esc(c.cat) + '</span></div><div class="cm-text">' + esc(c.title) + '</div></a>';
    }).join('');
    var caseHtml = (sc.length ? '<div class="small muted" style="margin:2px 0 6px">结构化医案 ' + sc.length + ' 例' + (sc.length > 5 ? '（展示前 5 例）' : '') + '</div>' + scCards : '') +
      (nc.length ? '<div class="small muted" style="margin:8px 0 6px">叙事医案 ' + nc.length + ' 例</div>' + ncCards : '') +
      (!sc.length && !nc.length ? '<div class="small muted">暂未在医案库中检索到直接使用本方的记录。</div>' : '') +
      ((sc.length || nc.length) ? '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="link-more" href="#/cases?tab=struct&fid=' + encodeURIComponent(f.id) + '">在医案库筛选本方 →</a><a class="link-more" href="#/cases?tab=narr&fid=' + encodeURIComponent(f.id) + '">叙事医案 →</a></div>' : '');
    var kwHtml = (f.keywords && f.keywords.length) ? f.keywords.map(function (k) { return '<span class="tag">' + esc(k) + '</span>'; }).join('') : '<span class="small muted">—</span>';

    return crumb([{ label: '经方集', href: '#/formulas' }, { label: f.group, href: '#/formulas?g=' + encodeURIComponent(f.group) }, { label: f.name }]) +
      '<div class="detail-grid"><div class="detail-main">' +
        '<div class="orig-card">' +
          '<div class="orig-title-bar"><span class="ot-no" style="font-size:28px;letter-spacing:2px">' + esc(f.name) + '</span>' + (f.alias ? '<span class="tag">' + esc(f.alias) + '</span>' : '') + '</div>' +
          '<div class="orig-label"><span class="tag tag-red">' + esc(f.group) + '</span><span class="tag tag-jade">' + esc(f.meridian || '未分经') + '</span><span class="tag">' + esc(f.category) + '</span><span class="tag tag-gold">' + f.components.length + ' 味药</span></div>' +
          '<div class="formula-intro">' + esc(excerpt(f.indication || f.explanation, 120)) + '</div>' +
          '<div class="orig-actions">' + masteryBtnHtml('fm', f.id) + '<span class="small muted">掌握后可在学习中心查看进度</span></div>' +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">方剂组成<span class="pt-more">原方剂量 · 临床参考 · 方义</span></div>' +
          '<div style="overflow-x:auto"><table class="comp-table"><thead><tr><th>药味</th><th>原方剂量</th><th>临床参考</th><th>功用 / 方义</th></tr></thead><tbody>' + comps + '</tbody></table></div>' +
          '<div class="small muted" style="margin-top:8px">「原方剂量」保留经典原文；「临床参考」为倪师讲义 / 现代临床应用参考，须由执业中医师辨证加减，切勿自行照搬。</div>' +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">主治与方解</div>' +
          '<dl class="kv"><dt>主治</dt><dd>' + (f.indication ? esc(f.indication) : '—') + '</dd>' +
          '<dt>方解</dt><dd>' + (f.explanation ? richText(f.explanation) : '—') + '</dd>' +
          '<dt>煎服法</dt><dd>' + (f.dosage || f.preparation ? esc([f.dosage, f.preparation].filter(Boolean).join('　')) : '—') + '</dd>' +
          '<dt>注意禁忌</dt><dd>' + (f.contraindication ? esc(f.contraindication) : '—') + '</dd>' +
          '<dt>关键词</dt><dd>' + kwHtml + '</dd></dl>' +
        '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">相关条文<span class="pt-more">伤寒 ' + f.shLinks.length + ' 条 · 金匮 ' + f.jgLinks.length + ' 条</span></div>' + relHtml + '</div>' +
        '<div class="panel" style="margin-top:16px"><div class="panel-title">倪师原声提及<span class="pt-more">自动检索 19,294 条判语</span></div><div id="fm-quotes"><div class="loading-line">正在检索引文…</div></div></div>' +
      '</div><aside class="detail-aside">' +
        '<div class="panel"><div class="panel-title">相关医案</div>' + caseHtml + '</div>' +
        '<div class="panel"><div class="panel-title">配伍速览</div><div class="small" style="line-height:1.95;color:var(--ink-2)">' +
          (f.components.length ? f.components.map(function (c) { return '<div><b class="serif">' + esc(c.name) + '</b> <span class="muted">' + esc(c.dosage || '') + '</span>' + (c.role ? ' <span class="tag">' + esc(c.role) + '</span>' : '') + '</div>'; }).join('') : '<span class="muted">—</span>') +
        '</div></div>' +
      '</aside></div>';
  }

  function loadFormulaQuotes(f) {
    var box = $('#fm-quotes'); if (!box || !f) return;
    ensureQuotes(function (qs) {
      box = $('#fm-quotes'); if (!box) return;
      if (!qs) { box.innerHTML = '<div class="empty" style="padding:14px">语料文件加载失败，请确认 data/quotes.js 可访问。</div>'; return; }
      var variants = [f.name];
      if (f.name.indexOf('黄芪') >= 0) variants.push(f.name.replace(/黄芪/g, '黄耆'));
      if (f.name.indexOf('栝蒌') >= 0) { variants.push(f.name.replace(/栝蒌/g, '瓜蒌')); variants.push(f.name.replace(/栝蒌/g, '栝楼')); }
      if (f.name === '赤豆当归散') variants.push('赤小豆当归散');
      if (f.name === '桂枝去芍药加麻黄细辛附子汤') variants.push('桂甘姜枣麻辛附子汤');
      var out = [];
      for (var i = 0; i < qs.length && out.length < 12; i++) {
        var q = qs[i], hay = q[8] + ' ' + (q[6] || '');
        for (var k = 0; k < variants.length; k++) { if (hay.indexOf(variants[k]) >= 0) { out.push(q); break; } }
      }
      if (!out.length) { box.innerHTML = '<div class="small muted">语料中暂未检索到直接提及「' + esc(f.name) + '」的原声判语；可参考上方相关条文中的逐条讲解。</div>'; return; }
      box.innerHTML = '<div class="small muted" style="margin-bottom:8px">检索到提及本方的原声判语，展示前 ' + out.length + ' 条（按课程顺序）：</div><div class="quote-list">' + out.map(function (q) { return fullQuoteRow(q, null); }).join('') + '</div>';
    });
  }

  /* ------------------------------------------------------------
     11. 页面：医案库
     ------------------------------------------------------------ */
  var STRUCT_CATS = CS.cats || [];
  function getFilteredCases() {
    var st = PS.cases, terms = termList(st.kw);
    if (st.tab === 'narr') {
      return NARR.filter(function (c) {
        if (st.cat !== 'all' && c.cat !== st.cat) return false;
        if (st.fid && c.formulas.indexOf(st.fid) < 0) return false;
        if (!terms.length) return true;
        var hay = c.title + ' ' + c.disease + ' ' + c.six + ' ' + c.cat + ' ' + c.content + ' ' + c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
        return hits(hay, terms);
      });
    }
    var rank = function (c) { return (c.diagnosis || c.pathogenesis || c.formulaText || c.comment || c.result || c.western || c.principle || c.advice) ? 0 : 1; };
    return STRUCT.filter(function (c) {
      if (st.cat !== 'all' && c.cat !== st.cat) return false;
      if (st.fid && c.formulas.indexOf(st.fid) < 0) return false;
      if (!terms.length) return true;
      var hay = [c.id, c.date, c.patient, c.diagnosis, c.pathogenesis, c.western, c.formulaText, c.acupuncture, c.principle, c.result, c.advice, c.comment, c.cat].join(' ') + ' ' + c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      return hits(hay, terms);
    }).sort(function (a, b) { return rank(a) - rank(b); });
  }
  function structCardHtml(c) {
    return '<article class="card card-hover case-card">' +
      '<a class="card-cover" href="#/case/s/' + c.id + '" aria-label="查看医案 #' + c.id + '"></a>' +
      '<div class="cc-top"><span class="cc-id">#' + c.id + '</span><span class="tag tag-red">' + esc(c.cat) + '</span>' + outcomePill(c.outcome) + '<span class="small muted">' + esc([c.date, c.patient].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="cc-diag">' + esc(c.diagnosis || '（原表未载诊断）') + '</div>' +
      (c.pathogenesis ? '<div class="cc-row"><b>病机</b>　' + esc(c.pathogenesis) + '</div>' : '') +
      (c.formulaText ? '<div class="cc-row"><b>方药</b>　' + esc(c.formulaText) + '</div>' : '') +
      '<div class="cc-foot">' + formulaChips(c.formulas) + '<a class="link-more" href="#/case/s/' + c.id + '">读全案 →</a></div>' +
      '</article>';
  }
  function narrCardHtml(c) {
    return '<article class="card card-hover case-card">' +
      '<a class="card-cover" href="#/case/n/' + c.id + '" aria-label="查看叙事医案 ' + esc(c.title) + '"></a>' +
      '<div class="cc-top"><span class="cc-id">叙事 ' + c.id + '</span><span class="tag tag-red">' + esc(c.cat) + '</span>' + (c.six ? '<span class="tag tag-jade">' + esc(c.six) + '</span>' : '') + '<span class="small muted">' + esc([c.date, c.disease].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="cc-diag">' + esc(c.title) + '</div>' +
      '<div class="cc-row">' + esc(excerpt(c.content, 120)) + '</div>' +
      '<div class="cc-foot">' + formulaChips(c.formulas) + '<span class="small muted">' + (c.full ? '全文 ' : '摘要 ') + c.chars + ' 字</span><a class="link-more" href="#/case/n/' + c.id + '">读全文 →</a></div>' +
      '</article>';
  }
  function casePagerHtml(total, page, pageSize) {
    var pages = Math.max(1, Math.ceil(total / pageSize));
    if (pages <= 1) return '';
    var st = PS.cases, html = '';
    function link(p, label, cur) {
      if (cur) return '<span class="cur">' + label + '</span>';
      return '<a href="#/cases?tab=' + st.tab + '&cat=' + encodeURIComponent(st.cat) + (st.fid ? '&fid=' + encodeURIComponent(st.fid) : '') + (st.kw ? '&kw=' + encodeURIComponent(st.kw) : '') + '&page=' + p + '" data-case-page="' + p + '">' + label + '</a>';
    }
    html += page > 1 ? link(page - 1, '‹ 上一页', false) : '';
    var arr = [1, pages];
    for (var k = page - 2; k <= page + 2; k++) if (k > 1 && k < pages) arr.push(k);
    arr = Array.from(new Set(arr)).sort(function (a, b) { return a - b; });
    var last = 0;
    arr.forEach(function (p) {
      if (last && p - last > 1) html += '<span class="gap">…</span>';
      html += link(p, String(p), p === page);
      last = p;
    });
    html += page < pages ? link(page + 1, '下一页 ›', false) : '';
    return html;
  }
  function updateCasesView() {
    var st = PS.cases; if (!st) return;
    var arr = getFilteredCases();
    var pages = Math.max(1, Math.ceil(arr.length / st.pageSize));
    if (st.page > pages) st.page = pages;
    if (st.page < 1) st.page = 1;
    var slice = arr.slice((st.page - 1) * st.pageSize, st.page * st.pageSize);
    var listEl = $('#case-list'), pagerEl = $('#case-pager'), countEl = $('#case-count');
    if (countEl) countEl.innerHTML = '共 <b>' + arr.length + '</b> 例' + (st.kw ? ' · 筛选「' + esc(st.kw) + '」' : '');
    if (listEl) listEl.innerHTML = slice.length ? '<div class="case-list">' + slice.map(st.tab === 'narr' ? narrCardHtml : structCardHtml).join('') + '</div>' : '<div class="empty">没有找到匹配的医案。试试减少关键词或切换病类。</div>';
    if (pagerEl) pagerEl.innerHTML = casePagerHtml(arr.length, st.page, st.pageSize);
  }
  function renderCasesPage(q) {
    var tab = q.get('tab') === 'narr' ? 'narr' : 'struct';
    var cat = q.get('cat') || 'all';
    var fid = q.get('fid') || '';
    var kw = q.get('kw') || '';
    var page = parseInt(q.get('page') || '1', 10) || 1;
    var fobj = fid ? FBY.get(fid) : null;
    if (fid && !fobj) fid = '';
    PS.cases = { tab: tab, cat: cat, fid: fid, kw: kw, page: page, pageSize: tab === 'narr' ? 20 : 30 };
    var data = tab === 'narr' ? NARR : STRUCT;
    var counts = { all: data.length };
    data.forEach(function (c) { counts[c.cat] = (counts[c.cat] || 0) + 1; });
    var cats = (CS.cats || []).filter(function (c) { return counts[c]; });
    function linkWith(over) {
      var o = Object.assign({ tab: tab, cat: cat, fid: fid, page: 1 }, over);
      var s = '#/cases?tab=' + o.tab + '&cat=' + encodeURIComponent(o.cat);
      if (o.fid) s += '&fid=' + encodeURIComponent(o.fid);
      if (o.page && o.page !== 1) s += '&page=' + o.page;
      return s;
    }
    var catPills = '<a class="pill ' + (cat === 'all' ? 'active' : '') + '" href="' + linkWith({ cat: 'all' }) + '">全部<small>' + data.length + '</small></a>' + cats.map(function (c) {
      return '<a class="pill ' + (cat === c ? 'active' : '') + '" href="' + linkWith({ cat: c }) + '">' + esc(c) + '<small>' + counts[c] + '</small></a>';
    }).join('');
    var banner = fobj ? '<div class="banner"><span>当前筛选：含方剂 <b>' + esc(fobj.name) + '</b> 的医案</span><a href="' + linkWith({ fid: '', cat: 'all' }) + '">清除筛选</a><a href="#/formula/' + encodeURIComponent(fobj.id) + '">查看该方 →</a></div>' : '';
    return pageHead('医案库', '1257 例结构化医案 + 243 例分类叙事医案。按病类、方剂、关键词检索，点击卡片读全案。医案仅供学习，不构成用药建议。', '临证医案') +
      '<div class="case-tabs">' +
        '<a class="case-tab ' + (tab === 'struct' ? 'active' : '') + '" href="#/cases?tab=struct">结构化医案 <small>' + STRUCT.length + ' 例 · 诊断/病机/方药/结果</small></a>' +
        '<a class="case-tab ' + (tab === 'narr' ? 'active' : '') + '" href="#/cases?tab=narr">叙事医案 <small>' + NARR.length + ' 例 · 全文 / 摘要</small></a>' +
      '</div>' + banner +
      '<div class="chapter-strip wrap">' + catPills + '</div>' +
      '<div class="toolbar"><input id="case-search" class="field grow" type="search" placeholder="搜索诊断、症状、病机、方名、患者、日期…" value="' + esc(kw) + '"><span class="small muted" id="case-count"></span></div>' +
      '<div id="case-list"></div><div class="pager" id="case-pager"></div>';
  }

  function renderCaseDetail(kind, idStr) {
    var id = parseInt(idStr, 10) || 0;
    if (kind === 's') {
      var c = STBY.get(id);
      if (!c) return notFound('未找到该结构化医案', '#/cases');
      var fields = [
        ['主要诊断', 'diagnosis'], ['中医病因分析（关键病机）', 'pathogenesis'], ['西医背景与观点', 'western'],
        ['具体方剂剂量 / 治疗组成', 'formulaText'], ['针灸方案', 'acupuncture'], ['中医治疗方法（原则）', 'principle'],
        ['疗程 / 结果', 'result'], ['生活医嘱', 'advice'], ['倪海厦核心观点 / 评论', 'comment']
      ];
      var fieldsHtml = fields.map(function (f) {
        var val = c[f[1]] || '';
        if (!val) return '';
        var extra = f[1] === 'result' ? ' ' + outcomePill(c.outcome) : '';
        return '<div class="field"><div class="field-label">' + f[0] + extra + '</div><div class="field-body' + (f[1] === 'formulaText' ? ' quote-style' : '') + '">' + esc(val) + '</div></div>';
      }).join('') || '<div class="empty">此条医案在原表中为空占位行（无文字记录）。</div>';
      var fcards = c.formulas.length ? c.formulas.map(function (fid) { return miniFormulaHtml(FBY.get(fid)); }).join('') : '<div class="small muted">原表未明确对应到知识库中的经方（可能为「经方处方未公开」或加减方）。</div>';
      var same = STRUCT.filter(function (x) { return x.cat === c.cat && x.id !== c.id && x.diagnosis; }).slice(0, 6);
      var sameHtml = same.map(function (x) {
        return '<a class="clause-mini" href="#/case/s/' + x.id + '"><div class="cm-head"><span class="tag tag-gold">#' + x.id + '</span>' + outcomePill(x.outcome) + '</div><div class="cm-text">' + esc(x.diagnosis) + ' · ' + esc(excerpt(x.formulaText, 36)) + '</div></a>';
      }).join('');
      var prev = STBY.get(id - 1), next = STBY.get(id + 1);
      return crumb([{ label: '医案库', href: '#/cases' }, { label: '结构化医案' }, { label: '#' + c.id }]) +
        '<div class="detail-grid"><div class="detail-main">' +
          '<div class="orig-card"><div class="orig-title-bar"><span class="ot-no" style="font-size:22px">医案 #' + c.id + '</span><span class="ot-name">' + esc(c.diagnosis || '未载诊断') + '</span></div>' +
            '<div class="orig-label"><span class="tag tag-red">' + esc(c.cat) + '</span>' + outcomePill(c.outcome) + (c.date ? '<span class="tag">' + esc(c.date) + '</span>' : '') + (c.patient ? '<span class="tag">' + esc(c.patient) + '</span>' : '') + '</div>' +
            (c.formulaText ? '<div class="formula-intro">' + esc(excerpt(c.formulaText, 110)) + '</div>' : '') +
            '<div class="orig-actions"><span class="small muted">数据来自原表「倪海厦医师医案合并蒸馏表格（全量结构化版）」· 仅供学习研究</span></div>' +
          '</div>' +
          '<div class="panel case-detail" style="margin-top:16px"><div class="panel-title">全案记录</div>' + fieldsHtml + '</div>' +
          '<div class="prev-next">' +
            (prev ? '<a href="#/case/s/' + prev.id + '">上一案 · #' + prev.id + '<span>' + esc(prev.diagnosis || '（未载）') + '</span></a>' : '<a class="disabled"></a>') +
            (next ? '<a class="next" href="#/case/s/' + next.id + '">下一案 · #' + next.id + '<span>' + esc(next.diagnosis || '（未载）') + '</span></a>' : '<a class="disabled"></a>') +
          '</div>' +
        '</div><aside class="detail-aside">' +
          '<div class="panel"><div class="panel-title">涉及经方</div>' + fcards + '</div>' +
          '<div class="panel"><div class="panel-title">同类医案<span class="pt-more"><a href="#/cases?tab=struct&cat=' + encodeURIComponent(c.cat) + '">全部</a></span></div>' + (sameHtml || '<div class="small muted">暂无同类记录。</div>') + '</div>' +
        '</aside></div>';
    }
    if (kind === 'n') {
      var n = NBY.get(id);
      if (!n) return notFound('未找到该叙事医案', '#/cases?tab=narr');
      var paras = String(n.content || '').split(/\n+/).filter(function (p) { return p.trim(); }).map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join('');
      var nf = n.formulas.length ? n.formulas.map(function (fid) { return miniFormulaHtml(FBY.get(fid)); }).join('') : '<div class="small muted">未从文本中匹配到知识库经方。</div>';
      var sameN = NARR.filter(function (x) { return x.cat === n.cat && x.id !== n.id; }).slice(0, 6).map(function (x) {
        return '<a class="clause-mini" href="#/case/n/' + x.id + '"><div class="cm-head"><span class="tag tag-gold">叙事 ' + x.id + '</span><span class="tag">' + esc(x.cat) + '</span></div><div class="cm-text">' + esc(x.title) + '</div></a>';
      }).join('');
      var pn = NBY.get(n.id - 1), nn = NBY.get(n.id + 1);
      return crumb([{ label: '医案库', href: '#/cases?tab=narr' }, { label: '叙事医案' }, { label: '#' + n.id }]) +
        '<div class="detail-grid"><div class="detail-main">' +
          '<div class="orig-card"><div class="orig-title-bar"><span class="ot-no" style="font-size:20px">叙事 ' + n.id + '</span><span class="ot-name">' + esc(n.title) + '</span></div>' +
            '<div class="orig-label"><span class="tag tag-red">' + esc(n.cat) + '</span>' + (n.date ? '<span class="tag">' + esc(n.date) + '</span>' : '') + (n.disease ? '<span class="tag tag-gold">' + esc(n.disease) + '</span>' : '') + (n.six ? '<span class="tag tag-jade">' + esc(n.six) + '</span>' : '') + '<span class="tag">' + (n.full ? '全文' : '摘要') + ' · ' + n.chars + ' 字</span></div>' +
            (n.full ? '' : '<div class="banner" style="margin:8px 0 0"><span>本条为摘要（原全文较长，知识库未收录全文）；可参考原资料库 cases/ 目录。</span></div>') +
          '</div>' +
          '<div class="panel" style="margin-top:16px"><div class="panel-title">医案正文</div><div class="narr-content">' + (paras || '<p class="muted">暂无正文。</p>') + '</div></div>' +
          '<div class="prev-next">' +
            (pn ? '<a href="#/case/n/' + pn.id + '">上一案 · ' + pn.id + '<span>' + esc(pn.title) + '</span></a>' : '<a class="disabled"></a>') +
            (nn ? '<a class="next" href="#/case/n/' + nn.id + '">下一案 · ' + nn.id + '<span>' + esc(nn.title) + '</span></a>' : '<a class="disabled"></a>') +
          '</div>' +
        '</div><aside class="detail-aside">' +
          '<div class="panel"><div class="panel-title">相关内容</div>' + nf + '</div>' +
          '<div class="panel"><div class="panel-title">同类叙事医案</div>' + (sameN || '<div class="small muted">暂无。</div>') + '</div>' +
        '</aside></div>';
    }
    return notFound('未找到该医案', '#/cases');
  }

  /* ------------------------------------------------------------
     12. 页面：视频课
     ------------------------------------------------------------ */
  function epGridHtml(book, curEp) {
    return '<div class="ep-grid">' + book.episodes.map(function (e) {
      var topics = e.sections.map(function (s) { return s.topic; }).filter(Boolean).slice(0, 2).join(' / ');
      var direct = e.source_type === 'direct' && e.video_url;
      return '<a class="ep-card' + (curEp === e.ep ? ' cur' : '') + '" href="#/videos?book=' + book.id + '&ep=' + e.ep + '">' +
        '<div class="ec-top"><span class="ec-no">第 ' + pad2(e.ep) + ' 集</span><span class="ec-cnt">' + e.count + ' 条</span></div>' +
        '<div class="ec-bvid">' + esc(direct ? '自有片源' : e.bvid) + '</div><div class="ec-topic">' + esc(topics || '（本集共 ' + e.sections.length + ' 个小节）') + '</div></a>';
    }).join('') + '</div>';
  }
  function secChipsHtml(ep) {
    var secs = ep.sections.slice().sort(function (a, b) { return a.n - b.n; });
    if (!secs.length) return '';
    return '<div class="chapter-bar" id="chapter-bar" aria-label="小节导航">' + secs.map(function (s) {
      return '<button type="button" class="sec-chip" data-seek="' + (s.start || 0) + '" data-end="' + (s.end || 0) + '" data-chap="' + s.n + '" title="定位到本节：' + esc((s.start ? fmtRange(s.start, s.end) : '') + ' §' + s.n + ' ' + (s.topic || '')) + '">' +
        '<span class="sc-t">' + (s.start ? fmtRange(s.start, s.end) : '—') + '</span><span class="sc-n">§' + s.n + '</span><span class="sc-name">' + esc(s.topic || ('第 ' + s.n + ' 节')) + '</span></button>';
    }).join('') + '</div>';
  }
  function directControlsHtml() {
    return '<div class="vctrl" id="vctrl">' +
      '<button type="button" class="vbtn" data-vctrl="toggle" id="v-toggle" title="播放 / 暂停">▶ 播放</button>' +
      '<button type="button" class="vbtn" data-vctrl="back" title="后退 15 秒">−15s</button>' +
      '<button type="button" class="vbtn" data-vctrl="fwd" title="前进 30 秒">+30s</button>' +
      '<button type="button" class="vbtn" data-vctrl="rate" id="v-rate" title="切换播放速度">1×</button>' +
      '<span class="vctrl-cur" id="player-cur-sec">点击判语或小节可跳转</span>' +
      '</div>';
  }
  function renderVideos(q) {
    var bookId = q.get('book') || '01-shanghan';
    var book = EP.books.filter(function (b) { return b.id === bookId; })[0] || EP.books[0];
    var epNo = q.get('ep') ? parseInt(q.get('ep'), 10) : null;
    var tParam = q.get('t') ? parseInt(q.get('t'), 10) || 0 : 0;
    var ep = epNo ? book.episodes.filter(function (e) { return e.ep === epNo; })[0] : null;
    PS.videos = { bookId: book.id, epNo: ep ? ep.ep : null };
    var tabs = EP.books.map(function (b) {
      return '<a class="book-tab ' + (b.id === book.id ? 'active' : '') + '" href="#/videos?book=' + b.id + '">' + esc(b.name) + '<small>' + b.episodeCount + ' 集 · ' + b.quoteCount + ' 条</small></a>';
    }).join('');
    var head = pageHead('视频课', '人纪六部 117 集课程索引。逐句原声判语带 B 站视频时间戳，点击即可定位回放；本站不存储视频文件。', '人纪原声');
    var body;
    if (ep) {
      var isDirect = ep.source_type === 'direct' && ep.video_url;
      var src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(ep.bvid) + '&p=1&t=' + tParam + '&autoplay=0&high_quality=1&danmaku=0';
      var frameHtml = isDirect
        ? '<video id="main-player" data-bvid="' + esc(ep.bvid) + '" data-t="' + tParam + '" data-direct="1" controls playsinline preload="metadata" src="' + esc(ep.video_url) + '"></video>'
        : '<iframe id="main-player" data-bvid="' + esc(ep.bvid) + '" src="' + src + '" allowfullscreen scrolling="no" frameborder="0"></iframe>';
      var openHtml = isDirect
        ? '<a class="btn btn-sm btn-ghost" href="' + esc(ep.video_url) + '" target="_blank" rel="noopener">新窗口播放</a>'
        : '<a class="btn btn-sm btn-ghost" href="https://www.bilibili.com/video/' + esc(ep.bvid) + '?t=' + Math.max(0, tParam) + '" target="_blank" rel="noopener">在 B 站打开</a>';
      var idx = book.episodes.map(function (e) { return e.ep; }).indexOf(ep.ep);
      var prevEp = idx > 0 ? book.episodes[idx - 1] : null;
      var nextEp = idx >= 0 && idx < book.episodes.length - 1 ? book.episodes[idx + 1] : null;
      var jumpHtml = '<select class="ep-jump" id="ep-jump" aria-label="切换到其他集数">' + book.episodes.map(function (e) {
        return '<option value="' + e.ep + '"' + (e.ep === ep.ep ? ' selected' : '') + '>第 ' + pad2(e.ep) + ' 集</option>';
      }).join('') + '</select>';
      body = '<div class="video-layout">' +
        '<div class="video-main">' +
          '<div class="card player-card">' +
            '<div class="player-frame-wrap' + (isDirect ? ' is-direct' : '') + '">' + frameHtml + '</div>' +
            '<div class="player-bar">' +
              '<span class="pb-title">' + esc(book.name) + ' · 第 ' + pad2(ep.ep) + ' 集</span>' +
              '<span class="pb-src' + (isDirect ? ' direct' : '') + '">' + (isDirect ? '自有片源' : 'B 站嵌入') + '</span>' +
              '<span class="pb-now" id="player-now" title="当前定位时间">' + fmtSec(tParam) + '</span>' +
              '<div class="pb-actions">' +
                (prevEp ? '<a class="btn btn-sm btn-ghost" id="ep-prev" href="#/videos?book=' + book.id + '&ep=' + prevEp.ep + '" title="上一集：' + esc(prevEp.label) + '">← 上一集</a>' : '') +
                (nextEp ? '<a class="btn btn-sm btn-ghost" id="ep-next" href="#/videos?book=' + book.id + '&ep=' + nextEp.ep + '" title="下一集：' + esc(nextEp.label) + '">下一集 →</a>' : '') +
                jumpHtml + openHtml + '<a class="btn btn-sm btn-ghost" href="#/videos?book=' + book.id + '">目录</a>' +
              '</div>' +
            '</div>' +
            (isDirect ? directControlsHtml() : '<div class="player-tip">点击右侧「判语」或下方「小节导航」即可定位播放时间。B 站嵌入播放器每次跳转会重新载入；若播放器未显示，请点「在 B 站打开」到原站观看。</div>') +
            secChipsHtml(ep) +
            '<div class="player-info"><div class="pi-title">' + esc(book.name) + ' · ' + esc(ep.label) + ' · ' + esc(isDirect ? '自有片源' : ep.bvid) + '</div>' +
              '<div class="pi-meta">本集收录 ' + ep.count + ' 条原声判语 · ' + ep.sections.length + ' 个讲解小节 · 点击判语跳到对应时间点，再点一次播放即可跟读。</div></div>' +
          '</div>' +
          '<div class="section ep-section"><div class="section-head"><div class="section-title">本课程全部集数</div><span class="section-sub">' + esc(book.name) + ' 共 ' + book.episodeCount + ' 集</span><span class="sh-line"></span></div>' + epGridHtml(book, ep.ep) + '</div>' +
        '</div>' +
        '<aside class="panel video-side">' +
          '<div class="panel-title">本集小节与原声判语<span class="pt-more" id="ep-quote-count">加载中…</span></div>' +
          '<div class="quote-tools"><input id="quote-filter" class="quote-filter" type="search" placeholder="搜索本集判语关键词…" autocomplete="off" aria-label="搜索本集判语"><button type="button" class="qt-btn" id="quote-collapse" title="展开或收起本集全部判语">收起</button></div>' +
          '<div id="ep-quotes" class="side-scroll"><div class="loading-line">正在载入 19,294 条人纪语料…</div></div>' +
        '</aside>' +
      '</div>';
    } else {
      body = '<div class="card" style="padding:16px 18px;margin-bottom:16px"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div><div class="card-title">' + esc(book.name) + '</div><div class="card-sub">' + book.episodeCount + ' 集 · ' + book.quoteCount + ' 条原声判语 · 点击集数进入播放与逐句跟读</div></div><div class="ep-links" style="margin-left:auto">' + (book.episodes[0] ? '<a class="btn btn-sm btn-primary" href="#/videos?book=' + book.id + '&ep=' + book.episodes[0].ep + '">从第 01 集开始</a>' : '') + '</div></div></div>' + epGridHtml(book, null);
    }
    return head + '<div class="book-tabs">' + tabs + '</div>' + body +
      '<div class="note-box vid-note">视频课索引来自开源语料库 nihai-renji-corpus（CC BY-NC-SA 4.0）。视频文件未随本站分发，内嵌播放调用 B 站官方播放器并跳转原视频；视频著作权归原权利人所有。若部分课程在原平台已下架，播放器可能无法显示。</div>';
  }

  function fillEpQuotes() {
    var v = PS.videos; if (!v || !v.epNo) return;
    var box = $('#ep-quotes'); if (!box) return;
    ensureQuotes(function (qs) {
      box = $('#ep-quotes'); if (!box) return;
      var cur = PS.videos;
      if (!cur || !cur.epNo) return;
      if (!qs) { box.innerHTML = '<div class="empty" style="padding:14px">语料加载失败，请确认 data/quotes.js 可访问。</div>'; return; }
      var book = EP.books.filter(function (b) { return b.id === cur.bookId; })[0];
      var ep = book && book.episodes.filter(function (e) { return e.ep === cur.epNo; })[0];
      if (!ep) return;
      var list = qs.filter(function (q) { return q[0] === cur.bookId && q[1] === cur.epNo; });
      var bySec = {};
      list.forEach(function (q) { (bySec[q[5]] = bySec[q[5]] || []).push(q); });
      var secs = ep.sections.slice().sort(function (a, b) { return a.n - b.n; });
      var cnt = $('#ep-quote-count');
      if (cnt) cnt.dataset.label = list.length + ' 条判语 · ' + secs.length + ' 小节';
      if (cnt) cnt.textContent = cnt.dataset.label;
      if (!list.length) { box.innerHTML = '<div class="empty" style="padding:14px">本集暂无逐句判语。</div>'; return; }
      var html = '';
      secs.forEach(function (s) {
        var arr = bySec[s.n] || [];
        var title = s.topic || ('第 ' + s.n + ' 节');
        html += '<div class="sec-group" data-sec="' + s.n + '">' +
          '<div class="sec-head"><button type="button" class="sec-btn" data-seek="' + (s.start || 0) + '" data-chap="' + s.n + '"><span class="sb-time">' + (s.start ? fmtRange(s.start, s.end) : '—') + '</span><span class="sb-topic">§' + s.n + ' ' + esc(title) + '</span><span class="sb-cnt">' + (arr.length || s.q || 0) + ' 条</span></button>' +
          '<button type="button" class="sec-toggle" data-toggle-sec="' + s.n + '" title="展开 / 收起本节判语" aria-label="展开或收起本节判语">▾</button></div>';
        arr.forEach(function (q) {
          html += '<button type="button" class="qrow" data-seek="' + q[4] + '" data-sec="' + s.n + '"><span class="qt">' + esc(q[3]) + '</span><span class="qq">' + esc(q[8]) + '</span></button>';
        });
        html += '</div>';
      });
      // 未归入 sections 的判语（比较时统一转字符串，避免数字/字符串不相等导致重复显示）
      var extra = list.filter(function (q) { return !secs.some(function (s) { return String(s.n) === String(q[5]); }); });
      if (extra.length) {
        html += '<div class="sec-group" data-sec="extra"><div class="sec-head"><div class="sec-btn"><span class="sb-topic">其他判语</span><span class="sb-cnt">' + extra.length + ' 条</span></div></div>';
        extra.forEach(function (q) { html += '<button type="button" class="qrow" data-seek="' + q[4] + '" data-sec="extra"><span class="qt">' + esc(q[3]) + '</span><span class="qq">' + esc(q[8]) + '</span></button>'; });
        html += '</div>';
      }
      box.innerHTML = html;
      var f = $('#quote-filter');
      if (f && f.value) applyQuoteFilter(f.value);
      var mv = $('#main-player');
      var t0 = mv ? +mv.dataset.t || 0 : 0;
      if (t0 > 0) highlightAt(t0, false);
      else highlightAt(0, false);
    });
  }

  function applyQuoteFilter(kw) {
    var box = $('#ep-quotes'); if (!box) return;
    kw = String(kw || '').trim().toLowerCase();
    var terms = kw ? kw.split(/\s+/).filter(Boolean) : [];
    var total = 0, shown = 0;
    $$('.qrow', box).forEach(function (row) {
      total++;
      var hit = !terms.length || terms.every(function (w) { return row.textContent.toLowerCase().indexOf(w) >= 0; });
      row.classList.toggle('hide', !hit);
      if (hit) shown++;
    });
    $$('.sec-group', box).forEach(function (g) {
      var rows = $$('.qrow', g);
      if (!rows.length) { g.classList.toggle('hide', terms.length > 0); return; }
      var vis = rows.filter(function (r) { return !r.classList.contains('hide'); }).length;
      g.classList.toggle('hide', terms.length > 0 && vis === 0);
    });
    var cnt = $('#ep-quote-count');
    if (cnt) {
      if (terms.length) cnt.textContent = '匹配 ' + shown + ' / ' + total + ' 条';
      else if (cnt.dataset.label) cnt.textContent = cnt.dataset.label;
    }
  }

  function scrollWithin(box, el) {
    var br = box.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (er.top < br.top + 6 || er.bottom > br.bottom - 6) {
      box.scrollTop += (er.top - br.top) - box.clientHeight / 2 + er.height / 2;
    }
  }

  function highlightAt(sec, scroll) {
    sec = Math.max(0, +sec || 0);
    var activeChap = '';
    $$('#chapter-bar .sec-chip').forEach(function (c) {
      var st = +c.dataset.seek || 0, en = +c.dataset.end || 0;
      var on = sec >= st && (!en || sec < en);
      c.classList.toggle('active', on);
      if (on) activeChap = c.dataset.chap;
    });
    var box = $('#ep-quotes');
    if (box) {
      $$('.sec-btn[data-chap]', box).forEach(function (b) { b.classList.toggle('active', b.dataset.chap === activeChap); });
      var best = null, bestT = -1;
      $$('.qrow', box).forEach(function (r) {
        if (r.classList.contains('hide')) return;
        var t = +r.dataset.seek;
        if (t <= sec + 0.4 && t >= bestT) { bestT = t; best = r; }
      });
      $$('.qrow.active', box).forEach(function (r) { if (r !== best) r.classList.remove('active'); });
      if (best) {
        best.classList.add('active');
        if (scroll) scrollWithin(box, best);
      }
    }
    var cue = $('#player-cur-sec');
    if (cue && activeChap) {
      var chip = $('#chapter-bar .sec-chip[data-chap="' + activeChap + '"]');
      var nm = chip ? chip.querySelector('.sc-name') : null;
      cue.textContent = '正在播放 §' + activeChap + (nm ? ' ' + nm.textContent : '');
    }
  }

  function seekMain(sec) {
    var el = $('#main-player'); if (!el) return;
    sec = Math.max(0, +sec || 0);
    if (el.tagName === 'VIDEO') {
      try { el.currentTime = sec; } catch (e) { /* ignore */ }
      var pr = el.play(); if (pr && pr.catch) pr.catch(function () { /* ignore */ });
    } else {
      var bvid = el.dataset.bvid;
      el.src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(bvid) + '&p=1&t=' + sec + '&autoplay=1&high_quality=1&danmaku=0';
    }
    var now = $('#player-now'); if (now) now.textContent = fmtSec(sec);
    highlightAt(sec, false);
  }

  var videoTrackLast = 0;
  function bindVideoUI(v) {
    var rateBtn = $('#v-rate'), toggleBtn = $('#v-toggle');
    function syncPlayBtn() { if (toggleBtn) toggleBtn.textContent = v.paused ? '▶ 播放' : '⏸ 暂停'; }
    v.addEventListener('play', syncPlayBtn);
    v.addEventListener('pause', syncPlayBtn);
    v.addEventListener('ended', function () { syncPlayBtn(); });
    v.addEventListener('timeupdate', function () {
      var t = v.currentTime || 0;
      if (t >= videoTrackLast && t - videoTrackLast < 0.4) return;
      videoTrackLast = t;
      var now = $('#player-now'); if (now) now.textContent = fmtSec(t);
      highlightAt(t, true);
    });
    v.addEventListener('ratechange', function () { if (rateBtn) rateBtn.textContent = String(Math.round((v.playbackRate || 1) * 100) / 100) + '×'; });
    var initT = +v.dataset.t || 0;
    if (initT > 0) { var now0 = $('#player-now'); if (now0) now0.textContent = fmtSec(initT); highlightAt(initT, false); }
    syncPlayBtn();
  }

  function bindQuoteTools() {
    var f = $('#quote-filter');
    if (f) f.addEventListener('input', function () { applyQuoteFilter(f.value); });
    var tgl = $('#quote-collapse');
    if (tgl) tgl.addEventListener('click', function () {
      var box = $('#ep-quotes'); if (!box) return;
      var anyOpen = $$('.sec-group', box).some(function (g) { return !g.classList.contains('collapsed'); });
      $$('.sec-group', box).forEach(function (g) { g.classList.toggle('collapsed', anyOpen); });
      tgl.textContent = anyOpen ? '展开' : '收起';
    });
    var j = $('#ep-jump');
    if (j) j.addEventListener('change', function () {
      var b = PS.videos && PS.videos.bookId; if (b) location.hash = '#/videos?book=' + b + '&ep=' + j.value;
    });
  }

  /* ------------------------------------------------------------
     13. 页面：学习中心
     ------------------------------------------------------------ */
  var LEARN_TABS = [['flash-sh', '条文闪卡·伤寒', ''], ['flash-jg', '条文闪卡·金匮', ''], ['flash-fm', '方剂闪卡', ''], ['quiz', '自测检验', '10题'], ['progress', '学习进度', '']];

  function flashScopeOptions(tab) {
    if (tab === 'flash-sh') {
      return '<option value="all">全部伤寒论条文（398 条）</option>' + SH.chapters.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '（' + (c.range[1] - c.range[0] + 1) + ' 条）</option>'; }).join('');
    }
    if (tab === 'flash-jg') {
      return '<option value="all">全部金匮要略条文（' + JG.clauses.length + ' 条）</option>' + jgChaptersWithClauses().map(function (c) { return '<option value="' + c.id + '">' + esc(c.short) + '（' + c.clauseCount + ' 条）</option>'; }).join('');
    }
    var counts = {}; FORMS.forEach(function (f) { counts[f.group] = (counts[f.group] || 0) + 1; });
    return '<option value="all">全部经方（' + FORMS.length + ' 首）</option>' + (FMD.groups || []).filter(function (g) { return counts[g]; }).map(function (g) { return '<option value="' + esc(g) + '">' + esc(g) + '（' + counts[g] + ' 首）</option>'; }).join('');
  }
  function learnTabHtml(tab) {
    if (tab === 'flash-sh' || tab === 'flash-jg' || tab === 'flash-fm') {
      return '<div class="flash-toolbar"><label>背诵范围</label><select id="flash-scope" class="field">' + flashScopeOptions(tab) + '</select><button type="button" class="btn btn-primary btn-sm" id="flash-start">开始背诵</button></div>' +
        '<div class="flash-stage" id="flash-stage"><div class="empty" style="padding:46px 20px"><div class="h2" style="margin-bottom:6px">' + (tab === 'flash-fm' ? '方剂闪卡' : '条文闪卡') + '</div><div class="small">选择范围后点击「开始背诵」。' + (tab === 'flash-fm' ? '正面只给方名，先回忆组成与主治，再翻面核对。' : '正面会遮住方名，先回忆横线处应为何方，再翻面对照原文与解读。') + '</div></div></div>';
    }
    if (tab === 'quiz') {
      return '<div class="quiz-wrap" id="quiz-wrap"><div class="quiz-intro" id="quiz-area"><h3>十题自测 · 检验经方与条文功底</h3>' +
        '<p>每轮随机生成 10 道题，覆盖条文填空、方剂组成、六经归属、医案用方、方剂主治五类。作答后会给出解析与原文链接，成绩与错题仅保存在本机。</p>' +
        '<div class="quiz-type-grid"><div class="qt-item"><b>条文填空</b>给出伤寒条文，选出横线处的方剂</div><div class="qt-item"><b>方剂组成</b>给出三味药，判断属于哪首方</div><div class="qt-item"><b>六经归属</b>给出条文原文，判断所属六经</div><div class="qt-item"><b>医案用方</b>根据诊断与病机，选出核心方剂</div><div class="qt-item"><b>方剂主治</b>给出方名，选出对应主治要点</div><div class="qt-item"><b>即时解析</b>每题作答后显示答案、出处与跳转链接</div></div>' +
        '<button type="button" class="btn btn-primary btn-lg" id="quiz-start">开始自测</button></div></div>';
    }
    return learnProgressHtml();
  }
  function learnProgressHtml() {
    var masteredSh = masteredCount('sh'), masteredJg = masteredCount('jg'), masteredFm = masteredCount('fm');
    var qz = PROG.quiz || { rounds: 0, total: 0, correct: 0, best: 0 };
    var acc = qz.total ? Math.round(qz.correct / qz.total * 100) : 0;
    function pct(a, b) { return b ? Math.min(100, Math.round(a / b * 100)) : 0; }
    var learningSh = Object.keys(PROG.sh).filter(function (k) { return PROG.sh[k] === 'learning'; }).length;
    var learningJg = Object.keys(PROG.jg).filter(function (k) { return PROG.jg[k] === 'learning'; }).length;
    var learningFm = Object.keys(PROG.fm).filter(function (k) { return PROG.fm[k] === 'learning'; }).length;
    // 已掌握条文按篇列链接
    function masteredList(kind) {
      return Object.keys(PROG[kind]).filter(function (k) { return PROG[kind][k] === 'mastered'; }).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    }
    var msh = masteredList('sh');
    var mshHtml = msh.length ? '<div class="pill-row" style="margin-top:6px">' + msh.slice(0, 120).map(function (n) { return '<a class="pill" href="#/shanghan/' + n + '">第 ' + n + ' 条</a>'; }).join('') + (msh.length > 120 ? '<span class="small muted">…等共 ' + msh.length + ' 条</span>' : '') + '</div>' : '<div class="small muted">还没有已掌握的伤寒条文。去条文闪卡里背几条吧。</div>';
    return '<div class="progress-cols">' +
      '<div class="progress-col"><div class="pc-title">伤寒论条文</div><div class="pc-num">' + masteredSh + ' <small>/ ' + SH.clauses.length + ' 条</small></div><div class="pc-bar"><i style="width:' + pct(masteredSh, SH.clauses.length) + '%"></i></div><div class="pc-sub">已掌握 ' + masteredSh + ' · 需复习 ' + learningSh + ' · 待学习 ' + (SH.clauses.length - masteredSh - learningSh) + '</div></div>' +
      '<div class="progress-col"><div class="pc-title">金匮要略条文</div><div class="pc-num">' + masteredJg + ' <small>/ ' + JG.clauses.length + ' 条</small></div><div class="pc-bar"><i style="width:' + pct(masteredJg, JG.clauses.length) + '%"></i></div><div class="pc-sub">已掌握 ' + masteredJg + ' · 需复习 ' + learningJg + ' · 待学习 ' + (JG.clauses.length - masteredJg - learningJg) + '</div></div>' +
      '<div class="progress-col"><div class="pc-title">经方卡片</div><div class="pc-num">' + masteredFm + ' <small>/ ' + FORMS.length + ' 首</small></div><div class="pc-bar"><i style="width:' + pct(masteredFm, FORMS.length) + '%"></i></div><div class="pc-sub">已掌握 ' + masteredFm + ' · 需复习 ' + learningFm + ' · 待学习 ' + (FORMS.length - masteredFm - learningFm) + '</div></div>' +
      '</div>' +
      '<div class="grid g2" style="margin-bottom:14px">' +
        '<div class="card"><div class="card-title">自测成绩</div><div class="pc-num serif" style="font-size:32px;color:var(--red);font-weight:700">' + acc + '%</div><div class="small muted">累计作答 ' + qz.total + ' 题 · 正确 ' + qz.correct + ' 题 · 完成 ' + qz.rounds + ' 轮 · 单轮最佳 ' + qz.best + '/10</div><div style="margin-top:10px"><a class="btn btn-sm btn-primary" href="#/learn?tab=quiz">去自测</a></div></div>' +
        '<div class="card"><div class="card-title">已掌握的伤寒条文</div>' + mshHtml + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-title" style="margin-bottom:6px">数据与隐私</div><div class="small muted" style="line-height:1.9">学习进度仅保存在当前浏览器的 localStorage（键名 renji_progress_v1），不会上传服务器。清除浏览器数据或更换设备后将不可恢复。</div><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-sm" id="reset-progress">清空学习进度</button><a class="btn btn-sm btn-ghost" href="#/learn?tab=flash-sh">去背诵</a></div></div>';
  }

  function renderLearn(q) {
    var tab = q.get('tab') || 'flash-sh';
    if (LEARN_TABS.every(function (t) { return t[0] !== tab; })) tab = 'flash-sh';
    var tabs = LEARN_TABS.map(function (t) {
      return '<a class="learn-tab ' + (tab === t[0] ? 'active' : '') + '" href="#/learn?tab=' + t[0] + '">' + t[1] + (t[2] ? '<small>' + t[2] + '</small>' : '') + '</a>';
    }).join('');
    return pageHead('学习中心', '用闪卡背诵条文与方剂，用十题自测检验掌握程度；所有进度仅保存在本机浏览器。', '学而时习') +
      '<div class="learn-tabs">' + tabs + '</div>' +
      '<div id="learn-body">' + learnTabHtml(tab) + '</div>';
  }

  /* ---------- 闪卡 ---------- */
  function startFlash(tab) {
    var scopeEl = $('#flash-scope'); var scope = scopeEl ? scopeEl.value : 'all';
    var items;
    if (tab === 'flash-sh') items = SH.clauses.filter(function (c) { return scope === 'all' || c.chapterId === scope; }).map(function (c) { return { kind: 'sh', c: c }; });
    else if (tab === 'flash-jg') items = JG.clauses.filter(function (c) { return scope === 'all' || c.chapterId === scope; }).map(function (c) { return { kind: 'jg', c: c }; });
    else items = FORMS.filter(function (f) { return scope === 'all' || f.group === scope; }).map(function (f) { return { kind: 'fm', f: f }; });
    if (!items.length) { var stage0 = $('#flash-stage'); if (stage0) stage0.innerHTML = '<div class="empty">该范围内暂无可背诵条目。</div>'; return; }
    PS.flash = { tab: tab, items: items, idx: 0, revealed: false, known: 0, again: 0 };
    renderFlashCard();
  }
  function flashCardHtml() {
    var f = PS.flash, item = f.items[f.idx], total = f.items.length;
    var kind, key, state, kicker, front, back, hint;
    if (item.kind === 'fm') {
      var fm = item.f; kind = 'fm'; key = fm.id; state = masteryState('fm', key);
      kicker = '<span class="tag tag-red">' + esc(fm.group) + '</span><span class="tag tag-jade">' + esc(fm.meridian || '未分经') + '</span>' + (fm.category && fm.category !== fm.group ? '<span class="tag">' + esc(fm.category) + '</span>' : '');
      front = '<div class="fc-q fm-name">' + esc(fm.name) + '</div><div class="fc-hint">说出组成、主治与方义</div>';
      var compText = fm.components.map(function (c) { return esc(c.name) + (c.dosage ? ' <span class="muted">' + esc(c.dosage) + '</span>' : ''); }).join('　');
      back = '<div class="fa-title">组成</div><div class="fa-text" style="font-size:16.5px;line-height:1.9">' + (compText || '—') + '</div>' +
        '<div class="fa-title" style="margin-top:10px">主治</div><div class="fa-rich">' + esc(fm.indication || '—') + '</div>' +
        (fm.explanation ? '<div class="fa-rich" style="margin-top:6px">' + esc(excerpt(fm.explanation, 190)) + '</div>' : '') +
        '<div class="fa-tags"><span class="tag tag-red">' + esc(fm.group) + '</span><span class="tag tag-jade">' + esc(fm.meridian) + '</span><a class="link-more" href="#/formula/' + encodeURIComponent(fm.id) + '">查看完整方解 →</a></div>';
      hint = '先回忆，再翻面';
    } else {
      var c = item.c; kind = item.kind; key = kind === 'sh' ? c.n : c.i; state = masteryState(kind, key);
      var ch = kind === 'sh' ? getChapterOfSh(c) : (JGCH.get(c.chapterId) || {});
      kicker = '<span class="tag tag-red">' + esc(kind === 'sh' ? ch.name : (ch.short || '金匮')) + '</span><span>' + (kind === 'sh' ? '第 ' + c.n + ' 条' : '篇内第 ' + c.seq + ' 条') + '</span>' + (kind === 'sh' ? '<span class="tag tag-jade">' + esc(c.meridian) + '病</span>' : '');
      front = (c.formulas.length
        ? '<div class="fc-q">' + blankFormulas(c.text, c.formulas) + '</div><div class="fc-hint">横线处是题干涉及的方剂，先回忆方名再翻面</div>'
        : '<div class="fc-q" style="font-size:21px">' + esc(c.text) + '</div><div class="fc-hint">本条不含具体方名，熟读原文并回忆倪师解读</div>');
      back = '<div class="fa-title">原文</div><div class="fa-text">' + decorateText(c.text, c.formulas) + '</div>' +
        (c.explanation ? '<div class="fa-rich" style="margin-top:8px">' + esc(excerpt(c.explanation, 220)) + '</div>' : '') +
        '<div class="fa-tags">' + (c.formulas.map(function (id) { var ff = FBY.get(id); return ff ? '<a class="tag tag-red" href="#/formula/' + encodeURIComponent(id) + '">' + esc(ff.name) + '</a>' : ''; }).join('')) +
        '<a class="link-more" href="' + (kind === 'sh' ? '#/shanghan/' + c.n : '#/jingui/' + c.i) + '">查看完整解读 →</a></div>';
      hint = c.formulas.length ? '遮住方名，回忆横线处' : '熟读原文';
    }
    var pct = Math.round(f.idx / total * 100);
    return '<div class="flash-progress"><span>' + (f.idx + 1) + ' / ' + total + '</span><div class="fp-bar"><i style="width:' + pct + '%"></i></div><span>记住 ' + f.known + ' · 再看 ' + f.again + '</span></div>' +
      '<div class="flash-card">' +
        '<div class="fc-kicker">' + kicker + (state ? '<span class="tag ' + (state === 'mastered' ? 'tag-jade' : 'tag-gold') + '">' + (state === 'mastered' ? '已掌握' : '需复习') + '</span>' : '') + '<span class="small muted" style="margin-left:auto">' + esc(hint) + '</span></div>' +
        front +
        '<div class="flash-answer" id="flash-answer" style="display:' + (f.revealed ? 'block' : 'none') + '">' + back + '</div>' +
        '<div class="flash-actions">' +
          (!f.revealed
            ? '<button type="button" class="btn btn-primary btn-lg" id="flash-show">显示答案</button>'
            : '<button type="button" class="btn btn-lg" id="flash-again">还没记住</button><button type="button" class="btn btn-jade btn-lg" id="flash-known">记住了</button>') +
          '<span class="fa-tip">' + (f.revealed ? '按真实记忆情况选择，进度自动保存' : '先在心里作答，再翻面核对') + '</span>' +
        '</div>' +
      '</div>' +
      '<div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><span class="small muted">当前范围：' + total + ' 条 · 学习状态会同步到条文与方剂页面</span><a class="link-more" href="' + (item.kind === 'fm' ? '#/formula/' + encodeURIComponent(item.f.id) : (item.kind === 'sh' ? '#/shanghan/' + item.c.n : '#/jingui/' + item.c.i)) + '">查看详情 →</a></div>';
  }
  function bindFlashStage() {
    var show = $('#flash-show'); if (show) show.onclick = function () { PS.flash.revealed = true; renderFlashCard(); };
    var known = $('#flash-known');
    if (known) known.onclick = function () {
      var f = PS.flash, item = f.items[f.idx], kind = item.kind, key = kind === 'fm' ? item.f.id : (kind === 'sh' ? item.c.n : item.c.i);
      PROG[kind][key] = 'mastered'; saveProg(); f.known++; f.idx++; f.revealed = false; renderFlashCard(); updateTopStat();
    };
    var again = $('#flash-again');
    if (again) again.onclick = function () {
      var f = PS.flash, item = f.items[f.idx], kind = item.kind, key = kind === 'fm' ? item.f.id : (kind === 'sh' ? item.c.n : item.c.i);
      PROG[kind][key] = 'learning'; saveProg(); f.again++; f.idx++; f.revealed = false; renderFlashCard(); updateTopStat();
    };
  }
  function renderFlashCard() {
    var stage = $('#flash-stage'), f = PS.flash; if (!stage || !f) return;
    if (f.idx >= f.items.length) {
      stage.innerHTML = '<div class="flash-done"><div class="fd-ico">毕</div><div class="fd-title">本轮背诵完成</div><div class="fd-sub">共 ' + f.items.length + ' 条 · 记住 ' + f.known + ' 条 · 需复习 ' + f.again + ' 条</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="btn btn-primary" id="flash-restart">再来一轮</button><a class="btn" href="#/learn?tab=progress">查看学习进度</a><a class="btn btn-ghost" href="' + (f.tab === 'flash-fm' ? '#/learn?tab=quiz' : '#/learn?tab=quiz') + '">去自测检验</a></div></div>';
      var r = $('#flash-restart'); if (r) r.onclick = function () { startFlash(f.tab); };
      return;
    }
    stage.innerHTML = flashCardHtml();
    bindFlashStage();
  }

  /* ---------- 自测 ---------- */
  function pickFormulaInText(c) {
    var best = null;
    for (var k = 0; k < VARIANT_LIST.length; k++) {
      var v = VARIANT_LIST[k][0], fid = VARIANT_LIST[k][1];
      if (c.formulas.indexOf(fid) < 0) continue;
      if (c.text.indexOf(v) >= 0 && (!best || v.length > best.v.length)) best = { v: v, fid: fid };
    }
    return best;
  }
  function blankAt(text, variant) {
    var i = text.indexOf(variant); if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<span class="blank">？</span>' + esc(text.slice(i + variant.length));
  }
  function uniquePush(arr, item) { if (item) arr.push(item); }
  function distractors(allNames, correct, n, preferGroup) {
    var pool = allNames.filter(function (x) { return x !== correct; });
    var pref = preferGroup ? pool.filter(preferGroup) : [];
    var rest = pool.filter(function (x) { return pref.indexOf(x) < 0; });
    var picked = shuffle(pref).slice(0, n);
    if (picked.length < n) picked = picked.concat(shuffle(rest).slice(0, n - picked.length));
    return picked;
  }
  function buildQuiz() {
    var qs = [];
    var used = {};
    function addQ(q) { if (!q) return; var k = q.type + '|' + stripRich(q.body || q.prompt).slice(0, 60); if (used[k]) return; used[k] = 1; qs.push(q); }
    function optSet(correct, distract) {
      var arr = shuffle([correct].concat(distract));
      return { options: arr, answer: arr.indexOf(correct) };
    }
    var allNames = FORMS.map(function (f) { return f.name; });

    function makeBlank() {
      var pool = SH.clauses.filter(function (c) { return c.formulas.length && pickFormulaInText(c); });
      for (var t = 0; t < 20; t++) {
        var c = pool[Math.floor(Math.random() * pool.length)], hit = pickFormulaInText(c); if (!hit) continue;
        var f = FBY.get(hit.fid); if (!f) continue;
        var sameMer = function (name) { var x = FORMS.filter(function (z) { return z.name === name; })[0]; return x && x.meridian === f.meridian; };
        var ds = distractors(allNames, f.name, 3, sameMer);
        if (ds.length < 3) ds = distractors(allNames, f.name, 3, null);
        var os = optSet(f.name, ds);
        return { type: 'blank', prompt: '条文填空', body: '《伤寒论》第 ' + c.n + ' 条：' + blankAt(c.text, hit.v), options: os.options, answer: os.answer,
          explain: '正确答案：<b>' + esc(f.name) + '</b>。原文见《伤寒论》第 ' + c.n + ' 条（' + esc(getChapterOfSh(c).name) + '）。' + esc(excerpt(c.explanation, 80)), link: { href: '#/shanghan/' + c.n, text: '查看第 ' + c.n + ' 条' } };
      }
      return null;
    }
    function makeComp() {
      var pool = FORMS.filter(function (f) { return f.components.length >= 3; });
      for (var t = 0; t < 20; t++) {
        var f = pool[Math.floor(Math.random() * pool.length)];
        var comps = shuffle(f.components).slice(0, 3).map(function (c) { return c.name; });
        var sameGroup = function (name) { var x = FORMS.filter(function (z) { return z.name === name; })[0]; return x && x.group === f.group; };
        var ds = distractors(allNames, f.name, 3, sameGroup);
        if (ds.length < 3) ds = distractors(allNames, f.name, 3, null);
        var os = optSet(f.name, ds);
        return { type: 'comp', prompt: '方剂组成', body: '药物组成：' + esc(comps.join('、')) + '。<br>这组药物见于哪一首方？', options: os.options, answer: os.answer,
          explain: '正确答案：<b>' + esc(f.name) + '</b>。全方共 ' + f.components.length + ' 味：' + esc(f.components.map(function (c) { return c.name; }).join('、')) + '。主治：' + esc(excerpt(f.indication, 60)), link: { href: '#/formula/' + encodeURIComponent(f.id), text: '查看 ' + f.name } };
      }
      return null;
    }
    function makeSix() {
      var pool = SH.clauses.filter(function (c) { return SIX.indexOf(c.meridian) >= 0 && c.text.length > 8; });
      for (var t = 0; t < 20; t++) {
        var c = pool[Math.floor(Math.random() * pool.length)];
        var os = shuffle(SIX);
        return { type: 'six', prompt: '六经归属', body: '《伤寒论》第 ' + c.n + ' 条：' + decorateText(c.text, []), options: os, answer: os.indexOf(c.meridian),
          explain: '正确答案：<b>' + c.meridian + '病</b>。本条属 ' + esc(getChapterOfSh(c).name) + '。', link: { href: '#/shanghan/' + c.n, text: '查看第 ' + c.n + ' 条' } };
      }
      return null;
    }
    function makeCase() {
      var pool = STRUCT.filter(function (c) { return c.id > 1 && c.formulas.length === 1 && c.diagnosis && c.diagnosis.length < 24 && c.formulaText && c.formulaText.length < 90 && c.formulaText.indexOf('未公开') < 0; });
      if (!pool.length) return null;
      for (var t = 0; t < 20; t++) {
        var c = pool[Math.floor(Math.random() * pool.length)];
        var f = FBY.get(c.formulas[0]); if (!f) continue;
        // 确保方名确实出现在原方药字段中，避免歧义
        var mention = false;
        for (var k = 0; k < VARIANT_LIST.length; k++) { if (VARIANT_LIST[k][1] === f.id && c.formulaText.indexOf(VARIANT_LIST[k][0]) >= 0) { mention = true; break; } }
        if (!mention) continue;
        var sameGroup = function (name) { var x = FORMS.filter(function (z) { return z.name === name; })[0]; return x && x.group === f.group; };
        var ds = distractors(allNames, f.name, 3, sameGroup);
        if (ds.length < 3) ds = distractors(allNames, f.name, 3, null);
        var os = optSet(f.name, ds);
        return { type: 'case', prompt: '医案用方', body: '医案 #' + c.id + '：' + esc(c.diagnosis) + (c.pathogenesis ? '；' + esc(excerpt(c.pathogenesis, 46)) : '') + '。<br>倪师在这个医案中主要使用了哪一首方？', options: os.options, answer: os.answer,
          explain: '正确答案：<b>' + esc(f.name) + '</b>。原案方药记录：' + esc(excerpt(c.formulaText, 70)), link: { href: '#/case/s/' + c.id, text: '查看医案 #' + c.id } };
      }
      return null;
    }
    function makeInd() {
      var pool = FORMS.filter(function (f) { return f.indication && f.indication.length >= 6 && f.indication.length <= 60; });
      for (var t = 0; t < 20; t++) {
        var f = pool[Math.floor(Math.random() * pool.length)];
        var others = shuffle(FORMS.filter(function (x) { return x.id !== f.id && x.indication && x.indication.length >= 6 && x.indication.length <= 60; })).slice(0, 3).map(function (x) { return x.indication; });
        if (others.length < 3) continue;
        var os = optSet(f.indication, others);
        return { type: 'ind', prompt: '方剂主治', body: '「' + esc(f.name) + '」的主治要点是？', options: os.options, answer: os.answer,
          explain: '正确答案：<b>' + esc(f.name) + '</b> —— ' + esc(f.indication) + '。' + esc(excerpt(f.explanation, 60)), link: { href: '#/formula/' + encodeURIComponent(f.id), text: '查看 ' + f.name } };
      }
      return null;
    }
    var pattern = shuffle(['blank', 'comp', 'six', 'case', 'ind', 'blank', 'comp', 'six', 'ind', 'blank', 'comp', 'case']);
    var makers = { blank: makeBlank, comp: makeComp, six: makeSix, case: makeCase, ind: makeInd };
    pattern.forEach(function (type) { if (qs.length < 10) addQ(makers[type]()); });
    // 补足到 10 题
    var extra = ['blank', 'comp', 'ind', 'six', 'case'];
    var guard = 0;
    while (qs.length < 10 && guard < 40) { var ty = extra[guard % extra.length]; addQ(makers[ty]()); guard++; }
    return qs.slice(0, 10);
  }
  function quizIntroRestore() {
    var wrap = $('#quiz-wrap'); if (!wrap) return;
    var html = '<div class="quiz-intro" id="quiz-area"><h3>十题自测 · 检验经方与条文功底</h3><p>每轮随机生成 10 道题，覆盖条文填空、方剂组成、六经归属、医案用方、方剂主治五类。作答后会给出解析与原文链接。</p><button type="button" class="btn btn-primary btn-lg" id="quiz-start">开始自测</button></div>';
    wrap.innerHTML = html;
    var b = $('#quiz-start'); if (b) b.onclick = startQuiz;
  }
  function startQuiz() {
    PS.quizQ = buildQuiz();
    PS.quiz = { i: 0, answers: [], finished: false };
    if (!PS.quizQ.length) { toast('题库生成失败，请刷新重试'); return; }
    renderQuizQuestion();
  }
  function quizTypeName(t) { return { blank: '条文填空', comp: '方剂组成', six: '六经归属', case: '医案用方', ind: '方剂主治' }[t] || '自测'; }
  function renderQuizQuestion() {
    var area = $('#quiz-area'); if (!area || !PS.quiz) return;
    var Q = PS.quizQ[PS.quiz.i], picked = PS.quiz.answers[PS.quiz.i], answered = picked !== undefined;
    var correctCount = PS.quiz.answers.reduce(function (n, v, i) { return n + (v === PS.quizQ[i].answer ? 1 : 0); }, 0);
    var letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    var opts = Q.options.map(function (o, i) {
      var cls = 'quiz-opt';
      if (answered) { if (i === Q.answer) cls += ' correct'; else if (i === picked) cls += ' wrong'; }
      return '<button type="button" class="' + cls + '" data-quiz-opt="' + i + '"' + (answered ? ' disabled' : '') + '><span class="qo-key">' + letters[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');
    area.innerHTML = '<div class="quiz-head"><span class="qh-count">第 ' + (PS.quiz.i + 1) + ' / ' + PS.quizQ.length + ' 题 · ' + quizTypeName(Q.type) + '</span><span class="qh-score">当前答对 ' + correctCount + ' 题</span></div>' +
      '<div class="quiz-bar"><i style="width:' + Math.round((PS.quiz.i + (answered ? 1 : 0)) / PS.quizQ.length * 100) + '%"></i></div>' +
      '<div class="quiz-card"><div class="qc-type">' + quizTypeName(Q.type) + '</div><div class="qc-prompt">' + Q.prompt + '</div><div class="qc-body">' + Q.body + '</div>' +
      '<div class="quiz-opts">' + opts + '</div>' +
      (answered ? '<div class="quiz-exp">' + (picked === Q.answer ? '<b>回答正确。</b> ' : '<b>回答有误。</b> ') + Q.explain + (Q.link ? ' <a class="link-more" href="' + Q.link.href + '">' + esc(Q.link.text) + ' →</a>' : '') + '</div>' : '') +
      '</div>' +
      '<div class="quiz-actions">' + (answered ? '<button type="button" class="btn btn-primary btn-lg" data-quiz-next="1">' + (PS.quiz.i === PS.quizQ.length - 1 ? '查看成绩' : '下一题 →') + '</button>' : '<span class="small muted" style="align-self:center">点击选项作答，作答后立即显示解析</span>') + '</div>';
  }
  function answerQuiz(opt) {
    if (!PS.quiz || PS.quiz.finished) return;
    if (PS.quiz.answers[PS.quiz.i] !== undefined) return;
    var Q = PS.quizQ[PS.quiz.i];
    PS.quiz.answers[PS.quiz.i] = opt;
    PROG.quiz.total++;
    if (opt === Q.answer) PROG.quiz.correct++;
    saveProg();
    renderQuizQuestion();
  }
  function nextQuiz() {
    if (!PS.quiz || PS.quiz.finished) return;
    if (PS.quiz.answers[PS.quiz.i] === undefined) return;
    if (PS.quiz.i < PS.quizQ.length - 1) { PS.quiz.i++; renderQuizQuestion(); }
    else finishQuiz();
  }
  function finishQuiz() {
    if (PS.quiz.finished) return;
    PS.quiz.finished = true;
    var score = PS.quiz.answers.reduce(function (n, v, i) { return n + (v === PS.quizQ[i].answer ? 1 : 0); }, 0);
    PROG.quiz.rounds++; if (score > PROG.quiz.best) PROG.quiz.best = score; saveProg(); updateTopStat();
    var wrongs = PS.quizQ.filter(function (Q, i) { return PS.quiz.answers[i] !== Q.answer; });
    var area = $('#quiz-area'); if (!area) return;
    var msg = score >= 9 ? '功底扎实，可以进入下一轮条文背诵。' : (score >= 7 ? '掌握不错，错题再对照原文巩固一下。' : (score >= 5 ? '基础尚可，建议回到闪卡把相关条文再过一遍。' : '别急，先读条文与方解，再用闪卡记忆后重测。'));
    area.innerHTML = '<div class="quiz-result"><div class="qr-score">' + score + '<small> / 10</small></div><div class="qr-title">' + (score >= 8 ? '答得不错' : (score >= 5 ? '继续用功' : '需要再巩固')) + '</div><div class="qr-sub">' + msg + '</div>' +
      (wrongs.length ? '<div class="quiz-wrong-list">' + wrongs.map(function (Q) {
        return '<div class="qw"><b>错题 · ' + quizTypeName(Q.type) + '</b>：' + esc(stripRich(Q.body)).slice(0, 80) + '…<br>正确答案：' + esc(Q.options[Q.answer]) + (Q.link ? ' · <a class="link-more" href="' + Q.link.href + '">' + esc(Q.link.text) + '</a>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-lg" id="quiz-restart">再来一组</button><a class="btn btn-lg" href="#/learn?tab=progress">查看学习进度</a><a class="btn btn-lg btn-ghost" href="#/learn?tab=flash-sh">去背诵闪卡</a></div></div>';
    var b = $('#quiz-restart'); if (b) b.onclick = startQuiz;
  }

  function initLearn() {
    var q = parseRoute().q, tab = q.get('tab') || 'flash-sh';
    if (tab === 'quiz') { var b = $('#quiz-start'); if (b) b.onclick = startQuiz; }
    else if (tab === 'progress') { var r = $('#reset-progress'); if (r) r.onclick = function () { if (confirm('确定清空全部学习进度吗？此操作不可撤销。')) { PROG = defaultProg(); saveProg(); updateTopStat(); render(); toast('学习进度已清空'); } }; }
    else {
      var bs = $('#flash-start'); if (bs) bs.onclick = function () { startFlash(tab); };
    }
  }

  /* ------------------------------------------------------------
     14. 页面：全局搜索
     ------------------------------------------------------------ */
  var HOT = ['小柴胡汤', '桂枝汤', '太阳病', '少阴病', '失眠', '乳癌', '肝癌', '附子', '半夏泻心汤', '真武汤', '炙甘草汤', '当归四逆汤'];
  function renderSearch(q) {
    var raw = q.get('q') || '';
    var terms = termList(raw);
    PS.search = { raw: raw, terms: terms };
    var hero = '<div class="search-hero"><div class="sr-title">全局检索</div>' +
      '<form class="search-form" id="search-page-form" autocomplete="off"><input id="search-page-input" type="search" value="' + esc(raw) + '" placeholder="搜条文、方剂、医案、原声判语… 多个词用空格分隔（同时包含）"><button class="btn btn-primary" type="submit">检索</button></form>' +
      '<div class="search-sugg"><span>热门：</span>' + HOT.map(function (h) { return '<a href="#/search?q=' + encodeURIComponent(h) + '">' + h + '</a>'; }).join('') + '</div></div>';
    if (!terms.length) {
      return '<div class="search-wrap">' + hero +
        '<div class="about-grid"><div class="card"><div class="card-title" style="margin-bottom:8px">可以搜什么？</div><div class="grid g2">' +
          [['条文', '输入方名、症状或条号，如「汗出 恶风」「第 12 条」', '#/shanghan'], ['经方', '方名、药味、主治、六经，如「桂枝 芍药」「少阳」', '#/formulas'], ['医案', '诊断、病机、方名、患者，如「乳癌」「失眠」', '#/cases'], ['原声判语', '倪师原话全文检索，定位到秒并回放', '#/videos']].map(function (x) { return '<a class="clause-mini" href="' + x[2] + '"><div class="cm-head"><span class="tag tag-red">' + x[0] + '</span></div><div class="cm-text">' + x[1] + '</div></a>'; }).join('') +
        '</div></div><div class="card"><div class="card-title" style="margin-bottom:8px">搜索说明</div><div class="small" style="line-height:2;color:var(--ink-2)">· 支持简体 / 繁体（自动转为简体匹配）<br>· 多个关键词用空格分开，表示「同时包含」<br>· 结果按 条文 / 经方 / 医案 / 原声 分组<br>· 原声检索首次使用会载入约 2.4 MB 语料，请稍候</div></div></div></div>';
    }
    var sections = [];
    // 伤寒条文
    var shRes = SH.clauses.map(function (c) {
      var ch = getChapterOfSh(c);
      var fnames = c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      var hay = c.n + ' ' + c.text + ' ' + c.explanation + ' ' + fnames + ' ' + ch.name + ' ' + c.meridian;
      if (!hits(hay, terms)) return null;
      var score = hitCount(c.text, terms) * 10 + hitCount(fnames, terms) * 4 + hitCount(c.explanation, terms) * 2;
      return { c: c, ch: ch, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.c.n - b.c.n; });
    sections.push(searchGroup('伤寒论条文', shRes.length, shRes.map(function (r) {
      return '<a class="search-result" href="#/shanghan/' + r.c.n + '"><div class="sr-top"><span class="tag tag-red">第 ' + r.c.n + ' 条</span><span class="tag">' + esc(r.ch.name) + '</span></div>' +
        '<div class="sr-title" style="font-family:var(--serif)">' + hl(r.c.text, terms) + '</div>' +
        (r.c.explanation ? '<div class="sr-text">' + hl(excerpt(r.c.explanation, 110), terms) + '</div>' : '') + '</a>';
    }), 8, null));
    // 金匮条文
    var jgRes = JG.clauses.map(function (c) {
      var ch = JGCH.get(c.chapterId) || { short: '' };
      var fnames = c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      var hay = c.text + ' ' + c.explanation + ' ' + fnames + ' ' + ch.short + ' ' + ch.name;
      if (!hits(hay, terms)) return null;
      var score = hitCount(c.text, terms) * 10 + hitCount(fnames, terms) * 4 + hitCount(c.explanation, terms) * 2;
      return { c: c, ch: ch, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.c.i - b.c.i; });
    sections.push(searchGroup('金匮要略条文', jgRes.length, jgRes.map(function (r) {
      return '<a class="search-result" href="#/jingui/' + r.c.i + '"><div class="sr-top"><span class="tag tag-jade">' + esc(r.ch.short) + ' · 第 ' + r.c.seq + ' 条</span></div>' +
        '<div class="sr-title" style="font-family:var(--serif)">' + hl(r.c.text, terms) + '</div>' +
        (r.c.explanation ? '<div class="sr-text">' + hl(excerpt(r.c.explanation, 110), terms) + '</div>' : '') + '</a>';
    }), 8, null));
    // 经方
    var fmRes = FORMS.map(function (f) {
      var hay = [f.name, f.alias, f.meridian, f.category, f.group, f.indication, f.explanation, f.contraindication, f.dosage].concat(f.components.map(function (c) { return c.name + ' ' + (c.role || ''); })).join(' ');
      if (!hits(hay, terms)) return null;
      var score = (hits(f.name, terms) ? 20 : 0) + hitCount(f.indication, terms) * 4 + hitCount(f.components.map(function (c) { return c.name; }).join(' '), terms) * 3;
      return { f: f, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
    sections.push(searchGroup('经方', fmRes.length, fmRes.map(function (r) {
      var f = r.f;
      return '<a class="search-result" href="#/formula/' + encodeURIComponent(f.id) + '"><div class="sr-top"><span class="tag tag-red">' + hl(f.name, terms) + '</span><span class="tag tag-jade">' + esc(f.meridian) + '</span><span class="tag">' + esc(f.group) + '</span></div>' +
        '<div class="sr-text">' + hl(excerpt(f.indication || f.explanation, 100), terms) + '</div>' +
        '<div class="sr-text small muted" style="margin-top:2px">组成：' + hl(f.components.map(function (c) { return c.name; }).join('、'), terms) + '</div></a>';
    }), 9, null));
    // 结构化医案
    var scRes = STRUCT.filter(function (c) {
      var hay = [c.id, c.date, c.patient, c.diagnosis, c.pathogenesis, c.western, c.formulaText, c.result, c.comment, c.cat].join(' ') + ' ' + c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      return hits(hay, terms);
    });
    sections.push(searchGroup('结构化医案', scRes.length, scRes.map(function (c) {
      return '<a class="search-result" href="#/case/s/' + c.id + '"><div class="sr-top"><span class="tag tag-gold">医案 #' + c.id + '</span><span class="tag tag-red">' + esc(c.cat) + '</span>' + outcomePill(c.outcome) + '<span class="small muted">' + esc(c.date || '') + '</span></div>' +
        '<div class="sr-title">' + hl(c.diagnosis || '（未载诊断）', terms) + '</div>' +
        '<div class="sr-text">' + hl(excerpt([c.pathogenesis, c.formulaText].filter(Boolean).join(' · '), 110), terms) + '</div></a>';
    }), 8, null));
    // 叙事医案
    var ncRes = NARR.filter(function (c) {
      var hay = [c.id, c.title, c.date, c.disease, c.six, c.cat, c.content].join(' ') + ' ' + c.formulas.map(function (id) { return (FBY.get(id) || {}).name || ''; }).join(' ');
      return hits(hay, terms);
    });
    sections.push(searchGroup('叙事医案', ncRes.length, ncRes.map(function (c) {
      return '<a class="search-result" href="#/case/n/' + c.id + '"><div class="sr-top"><span class="tag tag-gold">叙事 ' + c.id + '</span><span class="tag tag-red">' + esc(c.cat) + '</span>' + (c.six ? '<span class="tag tag-jade">' + esc(c.six) + '</span>' : '') + '</div>' +
        '<div class="sr-title">' + hl(c.title, terms) + '</div><div class="sr-text">' + hl(excerpt(c.content, 110), terms) + '</div></a>';
    }), 6, null));

    var totalSync = shRes.length + jgRes.length + fmRes.length + scRes.length + ncRes.length;
    return '<div class="search-wrap">' + hero +
      '<div class="search-meta">关键词「<b>' + esc(raw) + '</b>」：同步命中 <b>' + totalSync + '</b> 条（条文 ' + shRes.length + ' · 金匮 ' + jgRes.length + ' · 经方 ' + fmRes.length + ' · 结构化医案 ' + scRes.length + ' · 叙事医案 ' + ncRes.length + '）</div>' +
      sections.join('') +
      '<section class="search-group"><div class="sg-head"><h3>倪师原声判语</h3><span class="sg-count" id="quote-count">加载中…</span></div><div id="search-quotes"><div class="loading-line">正在载入人纪全量语料（19,294 条），首次检索需稍候…</div></div></section>' +
      '</div>';
  }
  function searchGroup(title, count, items, topN, emptyHtml) {
    if (!count) return '';
    var head = '<div class="sg-head"><h3>' + title + '</h3><span class="sg-count">共 ' + count + ' 条</span></div>';
    if (count <= topN) return '<section class="search-group">' + head + items.join('') + '</section>';
    var first = items.slice(0, topN).join('');
    var rest = items.slice(topN).join('');
    return '<section class="search-group">' + head + first + '<details class="more-block"><summary>展开其余 ' + (count - topN) + ' 条</summary>' + rest + '</details></section>';
  }
  function initSearch() {
    var form = $('#search-page-form');
    if (form) form.onsubmit = function (e) { e.preventDefault(); var v = ($('#search-page-input').value || '').trim(); location.hash = v ? '#/search?q=' + encodeURIComponent(v) : '#/search'; };
    var s = PS.search; if (!s || !s.terms.length) return;
    ensureQuotes(function (qs) {
      var box = $('#search-quotes'), cnt = $('#quote-count'); if (!box) return;
      if (!qs) { if (cnt) cnt.textContent = '语料加载失败'; box.innerHTML = '<div class="empty">未能加载 data/quotes.js，请确认文件存在。</div>'; return; }
      var terms = s.terms, res = [];
      for (var i = 0; i < qs.length; i++) {
        var q = qs[i];
        var hay = q[8] + ' ' + (q[6] || '') + ' ' + (BOOK_NAME[q[0]] || '');
        if (hits(hay, terms)) res.push(q);
      }
      if (cnt) cnt.textContent = '共 ' + res.length + ' 条' + (res.length > 40 ? ' · 展示前 40 条' : '');
      if (!res.length) { box.innerHTML = '<div class="empty" style="padding:14px">原声语料中未找到含「' + esc(s.raw) + '」的判语。</div>'; return; }
      box.innerHTML = '<div class="quote-list">' + res.slice(0, 40).map(function (q) { return fullQuoteRow(q, terms); }).join('') + '</div>' +
        (res.length > 40 ? '<div class="small muted" style="margin-top:8px">共命中 ' + res.length + ' 条，仅展示前 40 条；可用更具体的关键词缩小范围。</div>' : '');
    });
  }

  /* ------------------------------------------------------------
     15. 页面：关于与来源
     ------------------------------------------------------------ */
  function renderAbout() {
    var st = META.stats || {};
    var srcHtml = (META.sources || []).map(function (s) {
      return '<div class="src-card"><div class="sc-name"><a href="' + s.url + '" target="_blank" rel="noopener">' + esc(s.name) + '</a></div>' +
        '<div class="sc-meta"><span class="tag tag-gold">' + esc(s.license) + '</span></div><div class="sc-use">' + esc(s.use) + '</div></div>';
    }).join('');
    return pageHead('关于与数据来源', '本知识库由开源社区数据整合构建，是一个可离线运行的静态学习网站；不设后端、不收集个人信息。', '开源共建') +
      '<div class="about-grid"><div>' +
        '<div class="card"><div class="card-title" style="margin-bottom:8px">这个知识库是怎么来的</div>' +
          '<p style="font-size:13.5px;line-height:1.9;color:var(--ink-2);margin:0 0 10px">项目从 GitHub 上筛选并跑通了「倪海厦经方 / 医案」方向的 Agent Skill：以 <b>jangviktor-web/nihaixia</b> 为主体提供 314 首经方、1257 例结构化医案、243 例叙事医案与条文倪师解读；用 <b>cszzy/nihai-renji-corpus</b> 的 19,294 条逐句判语把每一句讲解锚定到 B 站视频的秒级时间戳；再以宋本《伤寒论》398 条与《金匮要略》23 篇为骨架重组归类，形成「条文 ↔ 经方 ↔ 医案 ↔ 原声视频」四向互链的网页知识库。</p>' +
          '<p style="font-size:13.5px;line-height:1.9;color:var(--ink-2);margin:0">选型时还考察了 JuneYaooo/nihaisha-nishi-tcm（课程检索 / 板书截图索引）、9527qingfeng/hantang-nihaixia-follower（人纪讲义）、Lance-myk 等视频合集仓库。出于版权与仓库体积考虑，最终只引入开放许可的结构化数据；视频一律不下载、不转存，仅通过 B 站官方播放器嵌入并跳转原视频。</p>' +
        '</div>' +
        '<div class="card" style="margin-top:14px"><div class="card-title" style="margin-bottom:10px">数据来源</div>' + srcHtml + '</div>' +
        '<div class="card" style="margin-top:14px"><div class="card-title" style="margin-bottom:10px">构建流程</div><ol class="pipeline">' +
          '<li><b>技能验证：</b>克隆 nihaixia Skill，运行 <code>python3 scripts/nishi_retrieve.py "小柴胡汤什么时候用"</code>，确认其检索器可返回讲义片段、方剂库与医案上下文。</li>' +
          '<li><b>数据清洗：</b><code>build/build_data.py</code> 解析 314 首经方、伤寒 398 条（1–390 取开源整理本，391–398 据公版宋本原文补足）、金匮 408 条（按 24 个篇章分组，含前言与续伤寒篇）。</li>' +
          '<li><b>关联构建：</b>按原方剂索引（0 基 s / j 链接）叠加原文最长匹配，建立方剂 ↔ 伤寒 / 金匮条文的双向链接；按方名把 19,294 条原声判语挂到条文与方剂；医案按方名自动挂接经方并归类到 13 个病类。</li>' +
          '<li><b>静态发布：</b>数据写为按需加载的 <code>data/*.js</code>（约 7 MB，原声语料 2.4 MB 懒加载），纯前端路由渲染，file:// 或任意静态服务器均可打开。</li>' +
          '<li><b>学习功能：</b>条文挖空闪卡、方剂闪卡、十题自测（条文填空 / 组成归属 / 六经归属 / 医案用方 / 主治）、进度统计，全部基于 localStorage。</li>' +
        '</ol></div>' +
        '<div class="note-box" style="margin-top:14px"><b>重要声明</b><br>' + esc(META.disclaimer || '') + '</div>' +
      '</div><aside class="detail-aside">' +
        '<div class="panel"><div class="panel-title">收录规模</div><div class="about-stat-grid">' +
          '<div class="about-stat"><div class="as-n">' + (st.shClauses || 398) + '</div><div class="as-l">伤寒论条文（10 篇）</div></div>' +
          '<div class="about-stat"><div class="as-n">' + (st.jgClauses || 408) + '</div><div class="as-l">金匮要略条文（23 篇）</div></div>' +
          '<div class="about-stat"><div class="as-n">' + (st.formulas || 314) + '</div><div class="as-l">经方与经验方（' + (st.formulaGroups || 19) + ' 类）</div></div>' +
          '<div class="about-stat"><div class="as-n">' + (st.structuredCases || 1257) + '</div><div class="as-l">结构化医案</div></div>' +
          '<div class="about-stat"><div class="as-n">' + (st.narrativeCases || 243) + '</div><div class="as-l">叙事医案（' + (st.narrativeFull || NARR.filter(function (c) { return c.full; }).length) + ' 例全文）</div></div>' +
          '<div class="about-stat"><div class="as-n">' + (st.quotes || 19294).toLocaleString('en-US') + '</div><div class="as-l">原声判语 · ' + (st.episodes || 117) + ' 集 · ' + (st.books || 6) + ' 部</div></div>' +
        '</div></div>' +
        '<div class="panel"><div class="panel-title">覆盖情况与边界</div><div class="small" style="line-height:2;color:var(--ink-2)">' +
          '· 伤寒论 ' + (st.shWithQuotes || 218) + ' 条有逐句原声（第 1–380 条中），其余条文可看篇章课程视频；<br>' +
          '· 金匮要略 ' + (st.jgWithQuotes || 146) + ' 条按方名匹配到逐句原声，其余按篇看课程视频；<br>' +
          '· 第 391–398 条为宋本原文补足，暂无倪师逐条释义文本；<br>' +
          '· 医案方剂对应基于文本匹配，可能漏链或把附方一并关联；<br>' +
          '· 金匮个别条文原文存在传抄异体字，保留原资料用字。' +
        '</div></div>' +
        '<div class="panel"><div class="panel-title">运行与后台</div><div class="small" style="line-height:2;color:var(--ink-2)">本站由自有后端（Python 标准库 + SQLite）提供服务，全部知识数据存于服务器 <code>db/kb.sqlite</code>，由 <code>server.py</code> 动态生成页面数据；管理员可从 <code>/admin</code> 登录后台维护条文、经方、医案与视频片源。原有 <code>renji-kb</code> 纯静态版本仍可离线双击打开。</div></div>' +
      '</aside></div>';
  }

  /* ------------------------------------------------------------
     16. 导航与路由
     ------------------------------------------------------------ */
  var NAV = [
    { group: '研习', items: [['home', '总', '总览', '#/', ''], ['shanghan', '伤', '伤寒论', '#/shanghan', '398'], ['jingui', '金', '金匮要略', '#/jingui', '408'], ['formulas', '方', '经方集', '#/formulas', '314'], ['cases', '案', '医案库', '#/cases', '1500'], ['videos', '课', '视频课', '#/videos', '117']] },
    { group: '工具', items: [['analyze', '析', '辨证分析', '#/analyze', ''], ['learn', '学', '学习中心', '#/learn', ''], ['search', '搜', '全局搜索', '#/search', ''], ['about', '源', '关于与来源', '#/about', '']] }
  ];
  function buildNav() {
    var nav = $('#main-nav'); if (!nav) return;
    nav.innerHTML = NAV.map(function (g) {
      return '<div class="nav-group-title">' + g.group + '</div>' + g.items.map(function (it) {
        return '<a class="nav-item" data-nav="' + it[0] + '" href="' + it[3] + '"><span class="nav-glyph">' + it[1] + '</span><span>' + it[2] + '</span>' + (it[4] ? '<span class="nav-count">' + it[4] + '</span>' : '') + '</a>';
      }).join('');
    }).join('');
  }
  function setActiveNav(key) {
    $$('#main-nav .nav-item').forEach(function (a) { a.classList.toggle('active', a.dataset.nav === key); });
  }
  var TITLES = { home: '总览', shanghan: '伤寒论', jingui: '金匮要略', formulas: '经方集', formula: '经方详情', cases: '医案库', case: '医案详情', videos: '视频课', analyze: '辨证分析', learn: '学习中心', search: '全局搜索', about: '关于与来源' };
  function parseRoute() {
    var h = location.hash || '#/';
    h = h.replace(/^#\/?/, '');
    var qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var qs = qi >= 0 ? h.slice(qi + 1) : '';
    var seg;
    try { seg = path.split('/').filter(Boolean).map(decodeURIComponent); } catch (e) { seg = path.split('/').filter(Boolean); }
    return { seg: seg, q: new URLSearchParams(qs) };
  }
  var PS = {};
  function render() {
    PS = {};
    var r = parseRoute(), seg = r.seg, q = r.q;
    var page = seg[0] || 'home';
    var html, navKey = page;
    switch (page) {
      case 'home': html = renderHome(); break;
      case 'shanghan': html = seg[1] ? renderShDetail(parseInt(seg[1], 10)) : renderShList(q); break;
      case 'jingui': html = (seg[1] !== undefined && seg[1] !== '') ? renderJgDetail(parseInt(seg[1], 10)) : renderJgList(q); break;
      case 'formulas': html = renderFormulas(q); break;
      case 'formula': html = renderFormulaDetail(seg[1] || ''); break;
      case 'cases': html = renderCasesPage(q); break;
      case 'case': html = renderCaseDetail(seg[1] || '', seg[2] || ''); break;
      case 'videos': html = renderVideos(q); break;
      case 'analyze': html = (window.RenjiAnalyzer ? window.RenjiAnalyzer.render() : '<div class="empty" style="padding:40px">辨证分析模块加载失败，请刷新重试。</div>'); break;
      case 'learn': html = renderLearn(q); break;
      case 'search': html = renderSearch(q); break;
      case 'about': html = renderAbout(); break;
      default: html = notFound('页面不存在', '#/'); page = 'home';
    }
    var app = $('#app');
    app.innerHTML = '<div class="page">' + html + '</div>';
    if (page === 'formula') navKey = 'formulas';
    if (page === 'case') navKey = 'cases';
    setActiveNav(navKey);
    var tt = $('#topbar-title'); if (tt) tt.textContent = TITLES[page] || '人纪经方';
    var sb = $('#sidebar'), mk = $('#sidebar-mask');
    if (sb) sb.classList.remove('open'); if (mk) mk.classList.remove('show');
    window.scrollTo(0, 0);
    afterRender(page, seg, q);
    updateTopStat();
  }

  function bindSearchInput(id, fn) {
    var el = document.getElementById(id); if (!el) return;
    var timer = null;
    el.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { fn(el.value); }, 70); });
  }

  function afterRender(page, seg, q) {
    switch (page) {
      case 'home':
        var hf = $('#hero-search-form');
        if (hf) hf.onsubmit = function (e) { e.preventDefault(); var v = ($('#hero-search-input').value || '').trim(); location.hash = v ? '#/search?q=' + encodeURIComponent(v) : '#/search'; };
        break;
      case 'shanghan':
        if (!seg[1]) bindSearchInput('sh-filter', function (v) { PS.shList.kw = v; var box = $('#sh-list'); if (box) box.innerHTML = shListHtml(); });
        break;
      case 'jingui':
        if (!seg[1]) {
          bindSearchInput('jg-filter', function (v) { var box = $('#jg-clause-list'); if (box && PS.jgList) box.innerHTML = jgChapterClauseListHtml(PS.jgList.chId, v); });
        }
        break;
      case 'formulas':
        bindSearchInput('fm-filter', function (v) { PS.fList.kw = v; var box = $('#fm-list'); if (box) box.innerHTML = formulaListHtml(); });
        break;
      case 'formula':
        loadFormulaQuotes(FBY.get(seg[1] || ''));
        break;
      case 'cases':
        var st = PS.cases;
        if (st) {
          bindSearchInput('case-search', function (v) { st.kw = v; st.page = 1; updateCasesView(); });
          updateCasesView();
        }
        break;
      case 'videos':
        var mv = document.getElementById('main-player');
        if (mv && mv.tagName === 'VIDEO') {
          var initT = +mv.dataset.t || 0;
          mv.addEventListener('loadedmetadata', function () { try { if (initT > 0) mv.currentTime = initT; } catch (e) { /* ignore */ } });
          mv.addEventListener('canplay', function () { if (initT > 0) { var p = mv.play(); if (p && p.catch) p.catch(function () { /* ignore */ }); } }, { once: true });
          bindVideoUI(mv);
        }
        bindQuoteTools();
        if (PS.videos && PS.videos.epNo) fillEpQuotes();
        break;
      case 'analyze':
        if (window.RenjiAnalyzer) window.RenjiAnalyzer.init(seg, q);
        break;
      case 'learn':
        initLearn();
        break;
      case 'search':
        initSearch();
        break;
    }
  }

  /* ------------------------------------------------------------
     17. 全局事件
     ------------------------------------------------------------ */
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-close-player]')) { closePlayer(); return; }
      var pl = t.closest('[data-play]');
      if (pl) { e.preventDefault(); openPlayer(pl.dataset.play, +pl.dataset.t || 0, pl.dataset.label || ''); return; }
      var mb = t.closest('[data-mastery]');
      if (mb) {
        e.preventDefault();
        var kind = mb.dataset.mastery, key = mb.dataset.key;
        // 数字型 key 与对象键字符串保持一致
        cycleMastery(kind, key);
        refreshMasteryBtns(kind, key);
        updateTopStat();
        toast(masteryText(kind, key) === '已掌握' ? '已标记为掌握' : (masteryText(kind, key) === '需复习' ? '已标记为需复习' : '已取消标记'));
        return;
      }
      var tgl = t.closest('[data-toggle-sec]');
      if (tgl) {
        e.preventDefault();
        var grp = tgl.closest('.sec-group');
        if (grp) { var col = grp.classList.toggle('collapsed'); tgl.textContent = col ? '▸' : '▾'; }
        return;
      }
      var vc = t.closest('[data-vctrl]');
      if (vc) {
        e.preventDefault();
        var vid = $('#main-player');
        if (vid && vid.tagName === 'VIDEO') {
          var act = vc.dataset.vctrl;
          if (act === 'toggle') {
            if (vid.paused) { var pr0 = vid.play(); if (pr0 && pr0.catch) pr0.catch(function () {}); } else vid.pause();
          } else if (act === 'back') {
            try { vid.currentTime = Math.max(0, (vid.currentTime || 0) - 15); } catch (err) { /* ignore */ }
          } else if (act === 'fwd') {
            try { vid.currentTime = (vid.currentTime || 0) + 30; } catch (err) { /* ignore */ }
          } else if (act === 'rate') {
            var rates = [1, 1.25, 1.5, 1.75, 2, 0.75], curRate = +vid.playbackRate || 1;
            var nxRate = rates[(rates.indexOf(curRate) + 1) % rates.length];
            vid.playbackRate = nxRate; vc.textContent = nxRate + '×';
            toast('播放速度 ' + nxRate + '×');
          }
        }
        return;
      }
      var sk = t.closest('[data-seek]');
      if (sk) {
        e.preventDefault();
        seekMain(+sk.dataset.seek);
        if (sk.classList.contains('qrow')) { $$('.qrow.active').forEach(function (x) { x.classList.remove('active'); }); sk.classList.add('active'); }
        return;
      }
      var cp = t.closest('[data-case-page]');
      if (cp && PS.cases) {
        e.preventDefault();
        PS.cases.page = +cp.dataset.casePage || 1;
        // 同步地址栏，便于刷新/分享（不触发 hashchange 重复渲染）
        try { history.replaceState(null, '', cp.getAttribute('href')); } catch (err) { /* ignore */ }
        updateCasesView();
        var cl = $('#case-list'); if (cl && cl.scrollIntoView) cl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var qo = t.closest('[data-quiz-opt]');
      if (qo && PS.quiz) { answerQuiz(+qo.dataset.quizOpt); return; }
      var qn = t.closest('[data-quiz-next]');
      if (qn && PS.quiz) { nextQuiz(); return; }
      // 整卡可点：点击卡片空白处（非内部链接 / 按钮 / 选中文字）进入卡片详情
      var card = t.closest('.clause-card, .formula-card, .case-card');
      if (card && !t.closest('a, button, input, select, textarea, label, [data-seek], [data-play], [data-mastery], [data-case-page], [data-quiz-opt], [data-quiz-next], [data-vctrl], [data-qsec]')) {
        var selected = window.getSelection ? String(window.getSelection()) : '';
        var cov = card.querySelector('.card-cover[href]');
        if (cov && !selected) { location.hash = cov.getAttribute('href'); return; }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if ($('#player-modal').classList.contains('open')) closePlayer(); }
      if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement && document.activeElement.tagName) || '')) {
        e.preventDefault();
        var gs = $('#global-search'); if (gs) gs.focus();
      }
    });
    var gform = $('#global-search-form');
    if (gform) gform.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ($('#global-search').value || '').trim();
      location.hash = v ? '#/search?q=' + encodeURIComponent(v) : '#/search';
    });
    var menu = $('#menu-btn'), mask = $('#sidebar-mask');
    if (menu) menu.addEventListener('click', function () { var sb = $('#sidebar'); if (sb) sb.classList.toggle('open'); if (mask) mask.classList.toggle('show'); });
    if (mask) mask.addEventListener('click', function () { var sb = $('#sidebar'); if (sb) sb.classList.remove('open'); mask.classList.remove('show'); });
    window.addEventListener('hashchange', render);
  }

  /* ------------------------------------------------------------
     18. 启动
     ------------------------------------------------------------ */
  if (!window.APP_META || !window.DATA_SHANGHAN || !window.DATA_JINGUI || !window.DATA_FORMULAS || !window.DATA_CASES || !window.DATA_EPISODES) {
    var appBox = document.getElementById('app');
    if (appBox) {
      appBox.innerHTML = '<div class="boot-error"><h2 style="margin:0 0 8px;font-size:20px">知识库数据加载不完整</h2>' +
        '<p style="margin:0 0 14px;color:#4b4438">请检查网络后点击重试；若使用局域网地址，请确认手机与电脑在同一 Wi-Fi（不要使用 127.0.0.1 或 localhost），外网访问请使用公网分享链接。</p>' +
        '<button type="button" class="btn btn-primary" onclick="location.reload()">重新加载</button></div>';
    }
    return;
  }
  buildNav();
  bindGlobal();
  if (!location.hash) { try { history.replaceState(null, '', '#/'); } catch (e) { /* ignore */ } }
  render();
  // 调试入口（便于核对数据加载）
  window.RenjiKB = { meta: META, stats: function () { return META.stats; }, version: '1.0.0' };
})();
