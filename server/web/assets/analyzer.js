/* ============================================================
   辨证分析模块 · 引擎与界面
   纯前端运行：症状识别 → 六经/八纲定位 → 方证匹配 → 配伍思路/结果 → 判断依据
   数据：RenjiAzData（词典/本草）、RenjiAzRules（方证规则）、DATA_SHANGHAN/JINGUI/FORMULAS/CASES
   ============================================================ */
window.RenjiAnalyzer = (function () {
  'use strict';

  var D = window.RenjiAzData || {};
  var RULES = (window.RenjiAzRules || []).slice();
  var SYMS = D.SYMPTOMS || [];
  var HERB = D.HERB_NOTES || {};
  var EXAMPLES = D.EXAMPLES || [];
  var RED_FLAGS = D.RED_FLAGS || [];
  var GROUPS = D.GROUPS || [];
  var SIX = ['太阳', '少阳', '阳明', '太阴', '少阴', '厥阴'];

  var SH = window.DATA_SHANGHAN || { chapters: [], clauses: [] };
  var JG = window.DATA_JINGUI || { chapters: [], clauses: [] };
  var FM = window.DATA_FORMULAS || { formulas: [] };
  var CS = window.DATA_CASES || { structured: [], narrative: [] };

  var SYM = {}, MER_INFO = {}, FBY = {}, SHBY = {}, JGBY = {}, JGCH = {};
  var TERMS = null, AUTOS = null;
  var state = { text: '', selected: {}, res: null, viewId: null, root: null, textEl: null, resEl: null };

  SYMS.forEach(function (s) { SYM[s.k] = s; });
  (D.MERIDIANS || []).forEach(function (m) { MER_INFO[m.name] = m; });
  (FM.formulas || []).forEach(function (f) { FBY[f.id] = f; });
  (SH.clauses || []).forEach(function (c) { SHBY[c.n] = c; });
  (JG.clauses || []).forEach(function (c) { JGBY[c.i] = c; });
  (JG.chapters || []).forEach(function (c) { JGCH[c.id] = c; });

  /* ------------------------------------------------------------
     工具
     ------------------------------------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function excerpt(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    return s.slice(0, n) + '…';
  }
  function firstSentence(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    var m = s.split(/[。；;！!]/)[0];
    return excerpt(m || s, 56);
  }
  function toast(msg) {
    var t = document.getElementById('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }
  function splitMer(str) {
    var out = [];
    SIX.forEach(function (n) { if (String(str || '').indexOf(n) !== -1) out.push(n); });
    return out;
  }
  function labelsOf(hits) {
    return (hits || []).map(function (h) { var s = SYM[h.k]; return s ? s.l : h.k; });
  }

  /* ------------------------------------------------------------
     症状识别（最长词优先 + 字符遮罩）
     ------------------------------------------------------------ */
  function getTerms() {
    if (TERMS) return TERMS;
    TERMS = [];
    SYMS.forEach(function (s) {
      (s.t || []).forEach(function (t) { if (t && t.length) TERMS.push({ t: t, k: s.k }); });
    });
    TERMS.sort(function (a, b) { return b.t.length - a.t.length; });
    return TERMS;
  }
  function extractKeys(text) {
    var s = String(text || '');
    var res = { keys: {}, hits: {} };
    var used = [];
    for (var i = 0; i < s.length; i++) used.push(false);
    getTerms().forEach(function (it) {
      var from = 0, idx;
      while ((idx = s.indexOf(it.t, from)) !== -1) {
        var free = true;
        for (var j = idx; j < idx + it.t.length; j++) { if (used[j]) { free = false; break; } }
        if (free) {
          for (var k = idx; k < idx + it.t.length; k++) used[k] = true;
          res.keys[it.k] = true;
          if (!res.hits[it.k]) res.hits[it.k] = [];
          if (res.hits[it.k].indexOf(it.t) === -1) res.hits[it.k].push(it.t);
        }
        from = idx + it.t.length;
      }
    });
    return res;
  }
  function mergedKeys(text, selected) {
    var ex = extractKeys(text);
    var keys = {}, hits = {};
    Object.keys(ex.keys).forEach(function (k) { keys[k] = true; hits[k] = ex.hits[k].slice(); });
    Object.keys(selected || {}).forEach(function (k) {
      if (!SYM[k] || !selected[k]) return;
      keys[k] = true;
      if (!hits[k]) hits[k] = [];
    });
    return { keys: keys, hits: hits };
  }

  /* ------------------------------------------------------------
     自动方证规则（未收录于核心规则的方剂，按主治/关键词生成较粗的匹配项）
     ------------------------------------------------------------ */
  function buildAutos() {
    if (AUTOS) return AUTOS;
    AUTOS = [];
    var curated = {};
    RULES.forEach(function (r) { curated[r.id] = 1; });
    (FM.formulas || []).forEach(function (f) {
      if (curated[f.id]) return;
      var ind = f.indication || '';
      if (!ind) return;
      var ex = extractKeys(ind + '。' + (f.keywords || []).join('，'));
      var ks = Object.keys(ex.keys);
      if (ks.length < 2) return;
      var key = {};
      ks.forEach(function (k) { key[k] = 2; });
      var main = extractKeys(ind.slice(0, 30));
      Object.keys(main.keys).forEach(function (k) { key[k] = 3; });
      AUTOS.push({
        id: f.id, pat: f.name + '证', path: firstSentence(f.explanation || ind),
        method: (f.category ? '依方证：' + f.category : '依方证主治'), tongue: '', pulse: '', modern: '',
        key: key, sec: {}, bad: {}, logic: f.explanation || '', pairs: [], diff: [], auto: true, sh: [], jg: []
      });
    });
    return AUTOS;
  }

  /* ------------------------------------------------------------
     评分
     ------------------------------------------------------------ */
  function evalRule(rule, keys) {
    var f = FBY[rule.id]; if (!f) return null;
    var key = rule.key || {}, sec = rule.sec || {}, bad = rule.bad || {};
    var hitW = 0, keyTotal = 0, secW = 0, secTotal = 0, badW = 0;
    var keyHits = [], secHits = [], badHits = [], missing = [];
    Object.keys(key).forEach(function (k) {
      var w = +key[k] || 0; if (w <= 0) return;
      keyTotal += w;
      if (keys[k]) { hitW += w; keyHits.push({ k: k, w: w }); }
      else missing.push({ k: k, w: w });
    });
    if (!keyHits.length) return null;
    Object.keys(sec).forEach(function (k) {
      var w = +sec[k] || 0; if (w <= 0) return;
      secTotal += w;
      if (keys[k]) { secW += w; secHits.push({ k: k, w: w }); }
    });
    Object.keys(bad).forEach(function (k) {
      var w = +bad[k] || 0; if (w <= 0) return;
      if (keys[k]) { badW += w; badHits.push({ k: k, w: w }); }
    });
    var raw = hitW + 0.35 * secW - 1.5 * badW;
    if (raw <= 0.8) return null;
    if (rule.auto && (keyHits.length < 2 || raw < 2.4)) return null;
    var denom = Math.max(1, keyTotal + 0.35 * secTotal);
    var fit = Math.max(0, Math.min(1, raw / denom));
    if (rule.auto) { raw *= 0.72; fit *= 0.85; }
    keyHits.sort(function (a, b) { return b.w - a.w; });
    secHits.sort(function (a, b) { return b.w - a.w; });
    badHits.sort(function (a, b) { return b.w - a.w; });
    missing.sort(function (a, b) { return b.w - a.w; });
    return { rule: rule, f: f, raw: raw, fit: fit, keyHits: keyHits, secHits: secHits, badHits: badHits, missing: missing, hitW: hitW, keyTotal: keyTotal };
  }

  function calcEight(keys, view) {
    function has(k) { return !!keys[k]; }
    var mer = splitMer(view.f.meridian);
    var labels = [];
    var biao = false, li = false;
    mer.forEach(function (m) { if (m === '太阳') biao = true; else if (m === '少阳') { /* 半表半里 */ } else li = true; });
    var biaoWord = mer.indexOf('少阳') !== -1 && !li ? '半表半里（少阳）' : (biao && li ? '表里同病' : (biao ? '表（太阳）' : (mer.indexOf('少阳') !== -1 ? '半表半里兼里' : '里')));
    var biaoWhy = (biao ? '表证线索：' + (['aversion_cold', 'aversion_wind', 'no_sweat', 'sweat', 'pulse_float', 'pulse_tense', 'pulse_slow', 'head_neck_stiff', 'body_ache', 'nose'].filter(has).map(function (k) { return SYM[k].l; }).join('、') || '恶寒发热等') : '')
      + (li ? '　里证线索：' + (['constipation', 'abdominal_pain_refuse', 'abdominal_full', 'diarrhea', 'nausea', 'thirst_big', 'cold_limbs', 'drowsy', 'bitter_mouth', 'edema'].filter(has).map(function (k) { return SYM[k].l; }).join('、') || '里位症状') : '');
    if (mer.indexOf('少阳') !== -1) biaoWhy = ('少阳半表半里：' + (['bitter_mouth', 'dry_throat', 'dizziness', 'alt_fever_chills', 'hypochondriac'].filter(has).map(function (k) { return SYM[k].l; }).join('、') || '枢机不利') + (biaoWhy ? '　' + biaoWhy : ''));

    var coldK = ['aversion_cold', 'cold_limbs', 'cold_body', 'no_thirst', 'diarrhea_undigested', 'tongue_pale', 'pulse_slow', 'urine_clear', 'drool', 'sputum_thin', 'pulse_deep'];
    var heatK = ['thirst_big', 'no_cold', 'urine_yellow', 'tongue_red', 'tongue_yellow', 'pulse_fast', 'sore_throat', 'sputum_thick', 'bitter_mouth', 'vexed', 'hot_limbs', 'tidal_fever', 'constipation'];
    var cold = 0, heat = 0, coldL = [], heatL = [];
    function pushU(arr, k) { var l = SYM[k].l; if (arr.indexOf(l) === -1) arr.push(l); }
    coldK.forEach(function (k) { if (has(k)) { cold += 1.5; pushU(coldL, k); } });
    heatK.forEach(function (k) { if (has(k)) { heat += 1.5; pushU(heatL, k); } });
    if (mer.indexOf('阳明') !== -1) heat += 2;
    if (mer.indexOf('太阴') !== -1 || mer.indexOf('少阴') !== -1) cold += 2;
    var hanre, hanreWhy;
    var biaoHR = (mer.indexOf('太阳') !== -1 && has('fever') && (has('aversion_cold') || has('aversion_wind')) && cold < 4.5 && heat < 4.5 && !has('alt_fever_chills'));
    if (biaoHR) {
      hanre = has('aversion_cold') ? '恶寒发热（表证）' : '发热恶风（表证）';
      hanreWhy = '邪在肌表，正邪相争：' + [has('aversion_cold') ? '恶寒' : '恶风', '发热'].concat(coldL.concat(heatL).filter(function (x) { return x !== '恶寒' && x !== '恶风'; })).slice(0, 4).join('、');
    }
    else if (cold >= 2 && heat >= 2 && coldL.length && heatL.length && cold / heat > 0.62 && heat / cold > 0.62) { hanre = '寒热错杂'; hanreWhy = '寒象：' + coldL.slice(0, 3).join('、') + '；热象：' + heatL.slice(0, 3).join('、'); }
    else if (heatL.length && !coldL.length) { hanre = '偏热'; hanreWhy = '热象：' + heatL.slice(0, 4).join('、'); }
    else if (coldL.length && !heatL.length) { hanre = '偏寒'; hanreWhy = '寒象：' + coldL.slice(0, 4).join('、'); }
    else if (cold > heat + 1) { hanre = '偏寒'; hanreWhy = '合方证偏温，寒象不显'; }
    else if (heat > cold + 1) { hanre = '偏热'; hanreWhy = '合方证偏清，热象不显'; }
    else { hanre = '寒热不显'; hanreWhy = coldL.concat(heatL).slice(0, 4).join('、') || '寒热线索不足'; }

    var xuK = ['fatigue', 'sweat', 'pulse_fine', 'pulse_slow', 'tongue_pale', 'emaciation', 'palpitation', 'diarrhea', 'night_sweat', 'drowsy', 'urine_clear'];
    var shiK = ['no_sweat', 'pulse_tense', 'abdominal_pain_refuse', 'constipation', 'delirium', 'sputum_thick', 'pulse_flood', 'chest_full_pain', 'dysentery', 'jaundice', 'edema', 'lower_abdomen_mass'];
    var xu = 0, shi = 0, xuL = [], shiL = [];
    xuK.forEach(function (k) { if (has(k)) { xu += 1.5; xuL.push(SYM[k].l); } });
    shiK.forEach(function (k) { if (has(k)) { shi += 1.5; shiL.push(SYM[k].l); } });
    if (mer.indexOf('少阴') !== -1 || mer.indexOf('太阴') !== -1) xu += 1.5;
    var xushi, xushiWhy;
    if (xu >= 2 && shi >= 2 && xu / shi > 0.62 && shi / xu > 0.62) { xushi = '虚实夹杂'; xushiWhy = '正虚：' + xuL.slice(0, 3).join('、') + '；邪实：' + shiL.slice(0, 3).join('、'); }
    else if (xu > shi + 1) { xushi = '偏虚'; xushiWhy = xuL.length ? '虚象：' + xuL.slice(0, 4).join('、') : '主方证偏补'; }
    else if (shi > xu + 1) { xushi = '偏实'; xushiWhy = shiL.length ? '实象：' + shiL.slice(0, 4).join('、') : '主方证偏攻'; }
    else { xushi = '虚实不显'; xushiWhy = xuL.concat(shiL).slice(0, 4).join('、') || '虚实线索不足'; }

    return [
      { name: '表里', val: biaoWord, why: biaoWhy },
      { name: '寒热', val: hanre, why: hanreWhy },
      { name: '虚实', val: xushi, why: xushiWhy }
    ];
  }

  function calcMeridians(keys, cands) {
    var m = {};
    SIX.forEach(function (n) { m[n] = 0; });
    Object.keys(keys).forEach(function (k) {
      var s = SYM[k]; if (!s || !s.mer) return;
      s.mer.forEach(function (n) { if (m[n] !== undefined) m[n] += 1.4; });
    });
    (cands || []).forEach(function (c) {
      if (c.raw <= 0) return;
      var ms = splitMer(c.f.meridian); if (!ms.length) return;
      var w = Math.max(0, c.raw) * (c.rule.auto ? 0.3 : 0.7) / ms.length;
      ms.forEach(function (n) { m[n] += w; });
    });
    var total = 0; SIX.forEach(function (n) { total += m[n]; });
    var list = SIX.map(function (n) { return { name: n, score: m[n], pct: total > 0 ? Math.round(m[n] / total * 100) : 0 }; });
    list.sort(function (a, b) { return b.score - a.score; });
    var comb = '';
    if (list[1] && list[0].score > 0 && list[1].pct >= 28 && list[1].score >= list[0].score * 0.55) {
      comb = '兼见「' + list[1].name + '」证候，可考虑「' + list[0].name + list[1].name + '合病/并病」思路：先抓「' + list[0].name + '」主证，再兼顾「' + list[1].name + '」；具体先后缓急仍需四诊合参。';
    }
    return { list: list, comb: comb };
  }

  /* ------------------------------------------------------------
     核心分析
     ------------------------------------------------------------ */
  function analyzeText(text, selected) {
    var mk = mergedKeys(text, selected);
    var keys = mk.keys, hits = mk.hits;
    var allRules = RULES.concat(buildAutos());
    var cands = [];
    allRules.forEach(function (r) {
      var c = evalRule(r, keys);
      if (c) cands.push(c);
    });
    cands.forEach(function (c) { c.score = c.raw * (0.55 + 0.45 * c.fit); });
    cands.sort(function (a, b) {
      if (Math.abs(b.score - a.score) > 0.01) return b.score - a.score;
      if (a.rule.auto !== b.rule.auto) return a.rule.auto ? 1 : -1;
      return b.fit - a.fit;
    });
    var top = cands.slice(0, 4);
    var reds = [];
    var scan = String(text || '');
    Object.keys(selected || {}).forEach(function (k) { if (selected[k] && SYM[k]) scan += ' ' + SYM[k].t[0] + ' ' + SYM[k].l; });
    RED_FLAGS.forEach(function (r) { if (r.re.test(scan)) reds.push(r.label); });
    if (hits['loss_blood_acute']) reds.push('吐血/咳血/便血等出血表现');
    if (hits['cold_limbs'] && hits['big_sweat'] && (hits['pulse_fine'] || hits['drowsy'])) reds.push('四肢厥冷、大汗不止、脉微，疑阳气欲脱');
    // 去重
    reds = reds.filter(function (x, i) { return reds.indexOf(x) === i; });

    var res = { text: String(text || ''), keys: keys, hits: hits, cands: top, primary: top[0] || null, redFlags: reds };
    if (res.primary) {
      res.eight = calcEight(keys, res.primary);
      res.mer = calcMeridians(keys, top);
    } else {
      res.eight = null;
      res.mer = calcMeridians(keys, []);
    }
    return res;
  }

  /* ------------------------------------------------------------
     条文 / 医案 / 药味 辅助
     ------------------------------------------------------------ */
  function autoRuleFor(id) {
    var r = RULES.filter(function (x) { return x.id === id; })[0];
    if (r) return r;
    var a = buildAutos().filter(function (x) { return x.id === id; })[0];
    return a || null;
  }
  function textMentions(text, f) {
    var names = [f.name].concat(String(f.alias || '').split(/[,，、]/)).filter(Boolean);
    for (var i = 0; i < names.length; i++) { if (text.indexOf(names[i]) !== -1) return true; }
    return false;
  }
  function clauseRefs(rule, f) {
    var sh = [], jg = [], seen = {};
    function addSh(n) { if (seen['s' + n]) return; var c = SHBY[n]; if (!c) return; seen['s' + n] = 1; sh.push(c); }
    function addJg(n) { if (seen['j' + n]) return; var c = JGBY[n]; if (!c) return; seen['j' + n] = 1; jg.push(c); }
    if (rule.sh && rule.sh.length) rule.sh.forEach(addSh);
    else (f.shLinks || []).forEach(function (n) { var c = SHBY[n]; if (c && textMentions(c.text || '', f)) addSh(n); });
    if (rule.jg && rule.jg.length) rule.jg.forEach(addJg);
    else (f.jgLinks || []).forEach(function (n) { var c = JGBY[n]; if (c && textMentions(c.text || '', f)) addJg(n); });
    return { sh: sh.slice(0, 3), jg: jg.slice(0, 2) };
  }
  function caseStats(fid) {
    var list = (CS.structured || []).filter(function (c) { return c.formulas && c.formulas.indexOf(fid) !== -1; });
    var s = { list: list, total: list.length, good: 0, bad: 0, unknown: 0, neutral: 0 };
    list.forEach(function (c) {
      if (c.outcome === 'good') s.good++;
      else if (c.outcome === 'bad') s.bad++;
      else if (c.outcome === 'unknown') s.unknown++;
      else s.neutral++;
    });
    s.list.sort(function (a, b) { return (a.outcome === 'good' ? 0 : 1) - (b.outcome === 'good' ? 0 : 1) || a.id - b.id; });
    return s;
  }
  function outcomeLabel(o) {
    return o === 'good' ? '好转/痊愈' : o === 'bad' ? '不佳' : o === 'unknown' ? '未知' : '未载';
  }
  function toxList(f) {
    var strong = ['生附子', '附子', '乌头', '细辛', '麻黄', '甘遂', '大戟', '芫花', '巴豆', '水蛭', '虻虫', '硫磺', '朱砂', '雄黄', '生半夏'];
    var out = [];
    (f.components || []).forEach(function (c) {
      strong.forEach(function (s) { if (String(c.name).indexOf(s) !== -1 && out.indexOf(c.name) === -1) out.push(c.name); });
    });
    return out;
  }
  function formulaLink(f, cls) {
    return '<a class="' + (cls || '') + '" href="#/formula/' + encodeURIComponent(f.id) + '">' + esc(f.name) + '</a>';
  }

  /* ------------------------------------------------------------
     结果 HTML
     ------------------------------------------------------------ */
  function symHitChip(h) { return '<span class="az-sym hit">' + esc(SYM[h.k].l) + '</span>'; }
  function symBadChip(h) { return '<span class="az-sym conflict">' + esc(SYM[h.k].l) + '</span>'; }
  function symMissChip(h) { return '<button type="button" class="az-sym miss" data-az-follow="' + h.k + '">＋ ' + esc(SYM[h.k].l) + '</button>'; }

  function redFlagHtml(res) {
    if (!res.redFlags || !res.redFlags.length) return '';
    return '<div class="az-redflag" role="alert"><div class="az-rf-title">⚠️ 急重症提醒</div><p>你的描述中出现：<b>' + esc(res.redFlags.join('；'))
      + '</b>。这类表现可能对应急危重症，请<strong>立即前往医院急诊或拨打 120</strong>，不要等待本站分析，也不要自行用中药处理。</p></div>';
  }

  function emptyHintHtml() {
    return '<div class="az-empty"><div class="az-empty-seal">析</div><div><b>填好症状后点「开始分析」</b><p>也可以直接点上面的示例，或展开「四诊点选补充」。分析会给出：辨证与病症定位 → 中药配伍思路 → 配伍结果 → 判断依据（条文 / 倪师解读 / 医案）。</p></div></div>';
  }

  function noMatchHtml(res) {
    var hitLabels = Object.keys(res.hits).map(function (k) { return SYM[k].l; });
    var quick = ['aversion_cold', 'fever', 'no_sweat', 'sweat', 'thirst', 'bitter_mouth', 'constipation', 'diarrhea', 'cough', 'insomnia', 'cold_limbs', 'fatigue'];
    return '<div class="az-card az-nomatch"><div class="az-ct">未匹配到明确方证</div>'
      + (hitLabels.length ? '<p>已识别症状：' + hitLabels.map(function (l) { return '<span class="az-sym hit">' + esc(l) + '</span>'; }).join('') + '，但证据不足以指向某首经方。</p>' : '<p>未能从输入中识别出具体中医症状。请换一种说法，或直接点选下方常见症状。</p>')
      + '<p class="az-note">建议补充：寒热、有汗无汗、口渴、大便、小便、手足温度、舌象、脉象——或从下方点选：</p>'
      + '<div class="az-follow-btns">' + quick.map(function (k) { return '<button type="button" class="az-sym miss" data-az-follow="' + k + '">＋ ' + esc(SYM[k].l) + '</button>'; }).join('') + '</div>'
      + '</div>';
  }

  function mainCardHtml(res, view) {
    var rule = view.rule, f = view.f, pct = Math.round(view.fit * 100);
    var conf = view.fit >= 0.62 ? ['高', '证据较充分'] : (view.fit >= 0.4 ? ['中', '证据中等，可作参考'] : ['低', '证据偏少，仅作初步方向']);
    var isPrimary = view === res.primary;
    var ms = splitMer(f.meridian);
    var html = '<section class="az-card az-main">';
    html += '<div class="az-main-top"><div class="az-main-tags">'
      + ms.map(function (m) { return '<span class="tag tag-red">' + esc(m) + '病</span>'; }).join('')
      + (res.eight ? res.eight.map(function (e) { return '<span class="tag tag-jade">' + esc(e.val) + '</span>'; }).join('') : '')
      + (rule.auto ? '<span class="tag tag-gold">自动匹配</span>' : '<span class="tag">核心方证</span>')
      + '</div><div class="az-score"><div class="az-ring" style="background:conic-gradient(var(--red) ' + (pct * 3.6) + 'deg,#e8dfcd 0)"><span>' + pct + '<small>%</small></span></div><div class="az-score-txt"><b>证据匹配度</b><em class="az-conf c-' + conf[0] + '">' + conf[1] + '</em></div></div></div>';
    if (!isPrimary) {
      html += '<div class="az-viewnote">当前查看的是备选方证 · <button type="button" class="az-linkbtn" data-az-back="1">← 返回首选「' + esc(res.primary.f.name) + '」</button></div>';
    }
    html += '<div class="az-main-title"><h2>' + esc(rule.pat) + '</h2><div class="az-fname">' + esc(f.name) + '证<a href="#/formula/' + encodeURIComponent(f.id) + '" class="az-more">经方详情 →</a></div></div>';
    if (isPrimary && res.cands[1] && res.cands[1].raw >= res.primary.raw * 0.93 && res.cands[1].rule.id !== res.primary.rule.id) {
      html += '<div class="banner az-tie">与「' + esc(res.cands[1].f.name) + '证」匹配度接近（' + Math.round(res.cands[1].fit * 100) + '%），两方证需结合下方鉴别要点区分。</div>';
    }
    html += '<div class="az-kv az-kv-main">'
      + '<div><span>病机</span><p>' + esc(rule.path || '—') + '</p></div>'
      + '<div><span>治法</span><p>' + esc(rule.method || '—') + '</p></div>'
      + '<div><span>舌脉</span><p>' + esc(rule.tongue || '—') + '；' + esc(rule.pulse || '—') + '</p></div>'
      + '<div><span>常见病症</span><p>' + esc(rule.modern || (rule.auto ? '由「' + excerpt(f.indication, 44) + '」关键词自动匹配，建议对照条文核实。' : '—')) + '</p></div>'
      + '</div>';
    var hitAll = view.keyHits.map(symHitChip).join('') + view.secHits.map(symHitChip).join('');
    if (hitAll || view.badHits.length) {
      html += '<div class="az-matched">'
        + (hitAll ? '<div class="az-mrow"><span class="az-slabel">已见主证/次证</span>' + hitAll + '</div>' : '')
        + (view.badHits.length ? '<div class="az-mrow"><span class="az-slabel">相反证（不支持本方）</span>' + view.badHits.map(symBadChip).join('') + '</div>' : '')
        + '</div>';
    }
    html += '<div class="az-main-actions"><a class="btn btn-sm btn-primary" href="#/formula/' + encodeURIComponent(f.id) + '">查看经方：' + esc(f.name) + ' →</a>'
      + '<button type="button" class="btn btn-sm" data-az-copy="1">复制分析摘要</button></div>';
    html += '</section>';
    return html;
  }

  function meridianCardHtml(res) {
    var mr = res.mer; if (!mr || !mr.list) return '';
    var bars = mr.list.map(function (m) {
      return '<div class="az-bar-row' + (m.name === mr.list[0].name ? ' top' : '') + '"><span class="az-bar-name">' + esc(m.name) + '</span><div class="az-bar-track"><i style="width:' + m.pct + '%"></i></div><span class="az-bar-pct">' + m.pct + '%</span></div>';
    }).join('');
    var info = MER_INFO[mr.list[0].name];
    return '<div class="az-card az-mer"><div class="az-ct">六经定位 <span class="az-ct-sub">症状 + 主方证 综合加权</span></div>'
      + '<div class="az-bars">' + bars + '</div>'
      + (info ? '<p class="az-note"><b>' + esc(info.name) + '（' + esc(info.role) + '）</b>：' + esc(info.hint) + '</p>' : '')
      + (mr.comb ? '<div class="az-combine">' + esc(mr.comb) + '</div>' : '')
      + '</div>';
  }

  function eightCardHtml(res) {
    if (!res.eight) return '';
    return '<div class="az-card az-eight"><div class="az-ct">八纲概览 <span class="az-ct-sub">由症状与主方证推断</span></div>'
      + res.eight.map(function (e) {
        return '<div class="az-eight-row"><span class="az-eight-k">' + esc(e.name) + '</span><b class="az-eight-v">' + esc(e.val) + '</b><p>' + esc(e.why) + '</p></div>';
      }).join('') + '</div>';
  }

  function structHtml(rule, f, comps) {
    if (!rule.struct) return '';
    var roleOf = {};
    Object.keys(rule.struct).forEach(function (g) { (rule.struct[g] || []).forEach(function (n) { roleOf[n] = g; }); });
    var hints = { '君': '针对主病主证，起主要治疗作用', '臣': '辅助君药，或针对兼证', '佐': '佐助、佐制或反佐', '使': '调和诸药或引经报使' };
    var names = Object.keys(comps);
    var order = ['君', '臣', '佐', '使'].filter(function (g) { return rule.struct[g] && rule.struct[g].length; });
    if (!order.length) return '';
    return '<div class="az-struct"><div class="az-sub">组方结构（君臣佐使）</div><div class="az-struct-grid">'
      + order.map(function (g) {
        var hs = (rule.struct[g] || []).filter(function (n) { return names.indexOf(n) !== -1; });
        if (!hs.length) hs = rule.struct[g] || [];
        return '<div class="az-struct-item"><div class="az-struct-h"><b>' + g + '</b><span>' + hints[g] + '</span></div><div class="az-struct-herbs">' + hs.map(function (n) { return '<span class="az-herb">' + esc(n) + '</span>'; }).join('') + '</div></div>';
      }).join('') + '</div></div>';
  }

  function compatCardHtml(res, view) {
    var rule = view.rule, f = view.f;
    var comps = f.components || [];
    var roleOf = {};
    if (rule.struct) Object.keys(rule.struct).forEach(function (g) { (rule.struct[g] || []).forEach(function (n) { roleOf[n] = g; }); });
    var rows = comps.map(function (c) {
      var note = HERB[c.name] || c.role || '—';
      return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.dosage || '—') + '</td><td>' + esc(c.clinical || '—') + '</td><td>' + esc(note) + '</td>'
        + (rule.struct ? '<td>' + (roleOf[c.name] ? '<span class="az-role r-' + roleOf[c.name] + '">' + roleOf[c.name] + '</span>' : '—') + '</td>' : '') + '</tr>';
    }).join('');
    var html = '<section class="az-card az-sec az-compat">'
      + '<div class="az-sec-head"><span class="az-num">壹</span><div><div class="az-sec-title">中药配伍思路</div><div class="az-sec-sub">' + esc(f.name) + ' · ' + comps.length + ' 味 · ' + esc(f.group || f.category || '经方') + ' · 治法：' + esc(rule.method || '—') + '</div></div></div>'
      + '<div class="az-logic"><b>配伍思路</b><p>' + esc(rule.logic || f.explanation || '—') + '</p></div>'
      + '<div class="az-table-wrap"><table class="az-herb-table"><thead><tr><th>药味</th><th>原方剂量</th><th>临床参考</th><th>药性功用</th>' + (rule.struct ? '<th>角色</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table></div>'
      + (rule.pairs && rule.pairs.length ? ('<div class="az-pairs"><div class="az-sub">核心药对与配伍解析</div><div class="az-pair-grid">' + rule.pairs.map(function (p) {
        return '<div class="az-pair"><div class="az-pair-h"><span class="az-herb">' + esc(p[0]) + '</span><i>×</i><span class="az-herb">' + esc(p[1]) + '</span></div><p>' + esc(p[2]) + '</p></div>';
      }).join('') + '</div></div>') : ('<div class="az-pairs"><div class="az-sub">药味要点</div><p class="az-note">' + comps.slice(0, 4).map(function (c) { return esc(c.name) + '：' + esc(HERB[c.name] || c.role || '见方义'); }).join('；') + '。</p></div>'))
      + structHtml(rule, f, comps.map(function (c) { return c.name; }))
      + (f.explanation && f.explanation !== rule.logic ? '<div class="az-fangyi"><b>方义总述</b><p>' + esc(f.explanation) + '</p></div>' : '')
      + '<div class="az-dose"><div><b>煎服法</b><p>' + esc(f.dosage || '—') + (f.preparation ? '　' + esc(f.preparation) : '') + '</p></div>'
      + (rule.after ? '<div><b>服后调护 / 中病反应</b><p>' + esc(rule.after) + '</p></div>' : '')
      + '<div><b>禁忌</b><p>' + esc(f.contraindication || '原书未详，请遵医嘱。') + '</p></div></div>';
    var tox = toxList(f);
    if (tox.length) html += '<div class="az-warn">⚠️ 本方含峻烈/有毒或需严格炮制的药物：<b>' + esc(tox.join('、')) + '</b>。剂量与炮制必须由执业中医师掌握，切勿自行抓药内服（尤其生附子、乌头须久煎去毒、甘遂/大戟/芫花属峻下逐水）。</div>';
    html += '</section>';
    return html;
  }

  function resultLine(rule, f, st) {
    var s = '以「' + (rule.method || '方证相应') + '」立法，针对「' + (rule.path || '病机') + '」；方证相应时，' + (f.indication ? excerpt(f.indication, 46) + ' 等症当逐步缓解。' : '诸症当逐步缓解。');
    if (st.total) s += ' 库内 ' + st.total + ' 例医案以本方为主治，其中好转/痊愈 ' + st.good + ' 例，可作参考。';
    return s;
  }

  function outcomeCardHtml(res, view) {
    var rule = view.rule, f = view.f, st = caseStats(f.id);
    var html = '<section class="az-card az-sec az-outcome">'
      + '<div class="az-sec-head"><span class="az-num">贰</span><div><div class="az-sec-title">配伍结果（主治与转归）</div><div class="az-sec-sub">方证相应后的作用方向 · 治验统计</div></div></div>'
      + '<div class="az-kv">'
      + '<div><span>主治</span><p>' + esc(f.indication || '—') + '</p></div>'
      + '<div><span>配伍结果解读</span><p>' + esc(resultLine(rule, f, st)) + '</p></div>'
      + '<div><span>服后调护</span><p>' + esc(rule.after || '—') + '</p></div>'
      + '<div><span>禁忌</span><p>' + esc(f.contraindication || '—') + '</p></div>'
      + '</div>';
    if (st.total) {
      html += '<div class="az-stats"><div class="az-stat"><b>' + st.total + '</b><span>库内相关医案</span></div><div class="az-stat ok"><b>' + st.good + '</b><span>好转 / 痊愈</span></div><div class="az-stat"><b>' + (st.neutral + st.unknown) + '</b><span>未载结果</span></div><div class="az-stat bad"><b>' + st.bad + '</b><span>效果不佳</span></div>'
        + '<a class="az-stat-link" href="#/cases?tab=struct&fid=' + encodeURIComponent(f.id) + '">在医案库查看 →</a></div>';
      var cats = {};
      st.list.forEach(function (c) { if (c.cat) cats[c.cat] = (cats[c.cat] || 0) + 1; });
      var catStr = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).slice(0, 5).map(function (k) { return k + ' ' + cats[k] + ' 例'; }).join(' · ');
      if (catStr) html += '<p class="az-note">医案病类分布：' + esc(catStr) + '。<a href="#/cases?tab=struct&fid=' + encodeURIComponent(f.id) + '" class="az-more">查看全部 →</a></p>';
    } else {
      html += '<p class="az-note">库内暂无以本方为主治的结构化医案；可参考上方主治条文与「判断依据」中的经典原文。</p>';
    }
    html += '</section>';
    return html;
  }

  function clauseCard(c, kind) {
    var head, href, tagCls;
    if (kind === 'sh') {
      head = '伤寒论 · 第 ' + c.n + ' 条'; href = '#/shanghan/' + c.n; tagCls = 'tag-red';
    } else {
      var ch = JGCH[c.chapterId] || {};
      head = '金匮要略 · ' + (ch.short || ch.name || '条文'); href = '#/jingui/' + c.i; tagCls = 'tag-gold';
    }
    return '<div class="az-clause"><div class="az-clause-h"><span class="tag ' + tagCls + '">' + esc(head) + '</span><a class="az-more" href="' + href + '">看原文与倪师解读 →</a></div>'
      + '<blockquote>' + esc(c.text || '') + '</blockquote>'
      + (c.explanation ? '<p class="az-clause-exp"><b>倪师解读摘录：</b>' + esc(excerpt(c.explanation, kind === 'sh' ? 170 : 150)) + '</p>' : '')
      + '</div>';
  }

  function evidenceCardHtml(res, view) {
    var rule = view.rule, f = view.f;
    var refs = clauseRefs(rule, f);
    var st = caseStats(f.id);
    var html = '<section class="az-card az-sec az-evidence">'
      + '<div class="az-sec-head"><span class="az-num">叁</span><div><div class="az-sec-title">判断依据</div><div class="az-sec-sub">经典条文 · 症状映射 · 方证鉴别 · 医案佐证</div></div></div>';

    /* ① 条文 */
    html += '<div class="az-ev-block"><h4><i>①</i> 经典条文依据</h4>';
    if (refs.sh.length || refs.jg.length) {
      refs.sh.forEach(function (c) { html += clauseCard(c, 'sh'); });
      refs.jg.forEach(function (c) { html += clauseCard(c, 'jg'); });
    } else {
      html += '<div class="az-clause"><div class="az-clause-h"><span class="tag tag-gold">方剂主治</span></div><blockquote>' + esc(f.indication || '—') + '</blockquote></div>';
    }
    html += '</div>';

    /* ② 症状映射 */
    html += '<div class="az-ev-block"><h4><i>②</i> 症状 → 病机对应</h4><div class="az-map">';
    var mapRows = view.keyHits.concat(view.secHits).slice(0, 8);
    mapRows.forEach(function (h) {
      var sym = SYM[h.k]; if (!sym) return;
      html += '<div class="az-map-row"><span class="az-sym hit">' + esc(sym.l) + '</span><em>' + esc(sym.note || '') + '</em></div>';
    });
    if (view.badHits.length) {
      html += '<div class="az-map-row bad"><span class="az-sym conflict">' + view.badHits.map(function (h) { return esc(SYM[h.k].l); }).join('、') + '</span><em>与本方证相反或不符，已从匹配中扣分，用于鉴别排除。</em></div>';
    }
    html += '</div><p class="az-mapsum"><b>病机总括：</b>' + esc(rule.path || '—') + '　→　<b>治法：</b>' + esc(rule.method || '—') + '</p></div>';

    /* ③ 鉴别 */
    html += '<div class="az-ev-block"><h4><i>③</i> 方证鉴别（为何是本方）</h4><ul class="az-diff">';
    var diffs = (rule.diff && rule.diff.length) ? rule.diff : ['本方证以《经方集》主治为纲：' + excerpt(f.indication || '', 60) + '；须结合汗、便、渴、手足温度与舌脉与近似方证鉴别。'];
    diffs.forEach(function (d) { html += '<li>' + esc(d) + '</li>'; });
    if (view.badHits.length) {
      html += '<li><b>已出现的相反证：</b>' + esc(view.badHits.map(function (h) { return SYM[h.k].l; }).join('、')) + '，与本方主证不符，提示需优先考虑其他方证。</li>';
    }
    html += '</ul></div>';

    /* ④ 医案 */
    html += '<div class="az-ev-block"><h4><i>④</i> 医案佐证</h4>';
    if (st.total) {
      html += '<p class="az-note">库内共 <b>' + st.total + '</b> 例使用「' + esc(f.name) + '」的结构化医案：好转/痊愈 ' + st.good + ' 例、效果不佳 ' + st.bad + ' 例、未载结果 ' + (st.neutral + st.unknown) + ' 例。以下为其中 ' + Math.min(2, st.list.length) + ' 例：</p>';
      st.list.slice(0, 2).forEach(function (c) {
        html += '<a class="clause-mini az-case" href="#/case/s/' + c.id + '"><div class="cm-head"><span class="tag tag-gold">医案 #' + c.id + '</span><span class="tag">' + esc(c.cat || '未分类') + '</span><span class="tag ' + (c.outcome === 'good' ? 'tag-jade' : 'tag-red') + '">' + outcomeLabel(c.outcome) + '</span></div>'
          + '<div class="cm-text"><b>' + esc(c.diagnosis || '（未载诊断）') + '</b>' + (c.pathogenesis ? ' · 病机：' + esc(excerpt(c.pathogenesis, 34)) : '') + '<br>方药：' + esc(excerpt(c.formulaText || '—', 56)) + (c.result ? '<br>结果：' + esc(excerpt(c.result, 48)) : '') + '</div></a>';
      });
    } else {
      html += '<p class="az-note">库内暂无使用本方的结构化医案记录；本条依据主要来自经典条文与倪师讲义解读。</p>';
    }
    html += '</div></section>';
    return html;
  }

  function altCardHtml(res, view) {
    var alts = res.cands.filter(function (c) { return c.rule.id !== view.rule.id; }).slice(0, 3);
    if (!alts.length) return '';
    var html = '<section class="az-card az-alts"><div class="az-ct">备选方证与鉴别 <span class="az-ct-sub">按匹配度排序；点击可切换到该方的配伍与依据</span></div>';
    alts.forEach(function (c) {
      var labels = c.keyHits.concat(c.secHits).slice(0, 6).map(function (h) { return SYM[h.k].l; });
      var miss = c.missing.slice(0, 3).map(function (h) { return SYM[h.k].l; });
      html += '<div class="az-alt"><div class="az-alt-top"><b>' + esc(c.f.name) + '证</b><span class="tag">' + esc(c.rule.pat) + '</span><span class="az-alt-pct">' + Math.round(c.fit * 100) + '%</span></div>'
        + '<div class="az-alt-body"><div>已见：' + (labels.length ? labels.map(function (l) { return '<span class="az-sym hit">' + esc(l) + '</span>'; }).join('') : '<span class="muted">—</span>') + '</div>'
        + (c.badHits.length ? '<div>相反证：' + c.badHits.map(function (h) { return '<span class="az-sym conflict">' + esc(SYM[h.k].l) + '</span>'; }).join('') + '</div>' : '')
        + (miss.length ? '<div>尚缺：' + miss.map(function (l) { return '<span class="az-sym miss static">' + esc(l) + '</span>'; }).join('') + '</div>' : '')
        + '<p>' + esc((c.rule.diff && c.rule.diff[0]) || '与当前方证鉴别：请对照两方主治、舌脉与汗便渴等要点。') + '</p></div>'
        + '<button type="button" class="btn btn-sm" data-az-alt="' + esc(c.rule.id) + '">查看此方依据 →</button></div>';
    });
    html += '</section>';
    return html;
  }

  function followCardHtml(res, view) {
    var miss = view.missing.filter(function (h) { return h.w >= 3; }).slice(0, 6);
    var extra = [];
    if (!view.keyHits.length) extra = ['aversion_cold', 'fever', 'no_sweat', 'sweat', 'thirst', 'bitter_mouth', 'constipation', 'diarrhea'];
    if (!miss.length && !extra.length) return '';
    var btns = (miss.length ? miss : extra.map(function (k) { return { k: k, w: 3 }; })).map(function (h) {
      if (res.keys[h.k]) return '';
      return '<button type="button" class="az-sym miss" data-az-follow="' + h.k + '">＋ ' + esc(SYM[h.k].l) + '</button>';
    }).join('');
    if (!btns) return '';
    return '<section class="az-card az-follow"><div class="az-ct">还需确认 <span class="az-ct-sub">点击补充，分析即时更新</span></div><div class="az-follow-btns">' + btns + '</div>'
      + '<p class="az-note">倪师问诊要领：汗、便、饮食、睡眠、手脚温度、口渴、疼痛——六问既明，阴阳表里虚实寒热自现。</p></section>';
  }

  function disclaimerHtml() {
    return '<div class="az-disclaimer"><b>⚠️ 学习参考声明</b><p>本模块由本地规则引擎依据《伤寒论》《金匮要略》条文、倪师讲课解读、方剂库与医案库生成，<b>仅供中医经典学习与辨证思路训练，不构成医疗诊断、处方或个体化用药建议</b>。所列剂量为原书与教材学习用途，切勿自行抓药服用；附子、乌头、细辛、麻黄、甘遂、大戟、芫花等峻烈有毒药物必须由执业中医师辨证并严格炮制、控制剂量。孕妇、儿童、体弱者及急性危重症请立即就医。</p></div>';
  }

  function resultHtml(res) {
    var out = redFlagHtml(res);
    if (!res.cands || !res.cands.length) return out + noMatchHtml(res);
    var view = null;
    for (var i = 0; i < res.cands.length; i++) { if (res.cands[i].rule.id === state.viewId) { view = res.cands[i]; break; } }
    if (!view) { view = res.primary; state.viewId = view.rule.id; }
    out += mainCardHtml(res, view);
    out += '<div class="az-cols">' + meridianCardHtml(res) + eightCardHtml(res) + '</div>';
    out += compatCardHtml(res, view);
    out += outcomeCardHtml(res, view);
    out += evidenceCardHtml(res, view);
    out += altCardHtml(res, view);
    out += followCardHtml(res, view);
    return out;
  }

  /* ------------------------------------------------------------
     输入区 / 历史 / 摘要
     ------------------------------------------------------------ */
  function inputShellHtml() {
    var exs = EXAMPLES.map(function (e, i) {
      return '<button type="button" class="az-ex" data-az-ex="' + i + '">' + esc(e.label) + '</button>';
    }).join('');
    var groups = GROUPS.map(function (g) {
      var items = SYMS.filter(function (s) { return s.g === g; });
      if (!items.length) return '';
      return '<div class="az-chip-group"><span class="az-chip-g">' + esc(g) + '</span><div class="az-chip-list">' + items.map(function (s) {
        return '<button type="button" class="az-chip' + (state.selected[s.k] ? ' active' : '') + '" data-az-sym="' + s.k + '" aria-pressed="' + (state.selected[s.k] ? 'true' : 'false') + '">' + esc(s.l) + '</button>';
      }).join('') + '</div></div>';
    }).join('');
    return '<section class="az-card az-input-card">'
      + '<div class="az-input-head"><div><b>描述症状与不适</b><span>用自己的话说：怕冷还是怕热、有汗无汗、口渴、大小便、睡眠、手脚温度、疼痛部位、舌象脉象…</span></div>'
      + '<button type="button" class="btn btn-sm btn-ghost" id="az-clear">清空</button></div>'
      + '<textarea id="az-text" rows="3" maxlength="800" placeholder="例：怕冷发烧，一点汗都不出，浑身酸痛，有点喘；舌淡红苔薄白，脉浮紧" aria-label="症状描述">' + esc(state.text) + '</textarea>'
      + '<div class="az-input-actions"><button type="button" class="btn btn-primary btn-lg" id="az-run">开始分析</button><span class="az-privacy">🔒 全部在浏览器本地计算，不上传、不保存到服务器</span></div>'
      + '<div class="az-examples"><span>示例：</span>' + exs + '</div>'
      + '<details class="az-more-chips"><summary>四诊点选补充（症状 / 舌象 / 脉象，可多选）<span id="az-chip-count"></span></summary><div class="az-chips" id="az-chips">' + groups + '</div></details>'
      + '</section>';
  }

  function historyList() {
    try {
      var raw = localStorage.getItem('renji_az_hist_v1');
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveHistory(res) {
    if (!res || !res.primary) return;
    var sel = Object.keys(state.selected).filter(function (k) { return state.selected[k] && SYM[k]; }).sort();
    var item = {
      t: state.text, s: sel,
      name: res.primary.f.name + '证', pat: res.primary.rule.pat,
      ts: Date.now()
    };
    try {
      var arr = historyList().filter(function (x) { return !(x.t === item.t && (x.s || []).join(',') === sel.join(',')); });
      arr.unshift(item);
      localStorage.setItem('renji_az_hist_v1', JSON.stringify(arr.slice(0, 8)));
    } catch (e) { /* ignore */ }
  }
  function historyHtml() {
    var arr = historyList();
    if (!arr.length) return '';
    function fmt(ts) {
      var d = new Date(ts || 0);
      function p(n) { return (n < 10 ? '0' : '') + n; }
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    return '<div class="az-hist"><span class="az-hist-t">最近分析</span>' + arr.map(function (x, i) {
      return '<button type="button" class="az-hist-item" data-az-hist="' + i + '" title="' + esc(x.pat || '') + '"><b>' + esc(x.name) + '</b><small>' + esc(excerpt(x.t || (x.s || []).join('、') || '症状点选', 18)) + ' · ' + fmt(x.ts) + '</small></button>';
    }).join('') + '</div>';
  }

  function summaryText(res, view) {
    var rule = view.rule, f = view.f, st = caseStats(f.id);
    var L = [];
    L.push('【辨证分析】' + rule.pat + ' · ' + f.name + '证（证据匹配度 ' + Math.round(view.fit * 100) + '%）');
    L.push('六经：' + (splitMer(f.meridian).join('·') || '—') + '　八纲：' + (res.eight || []).map(function (e) { return e.val; }).join(' / '));
    L.push('病机：' + (rule.path || '—'));
    L.push('治法：' + (rule.method || '—'));
    L.push('已见症状：' + view.keyHits.concat(view.secHits).map(function (h) { return SYM[h.k].l; }).join('、'));
    if (view.badHits.length) L.push('相反证：' + view.badHits.map(function (h) { return SYM[h.k].l; }).join('、'));
    L.push('');
    L.push('【配伍思路】' + (rule.logic || f.explanation || '—'));
    L.push('组成：' + (f.components || []).map(function (c) { return c.name + (c.dosage ? '(' + c.dosage + ')' : ''); }).join(' '));
    (rule.pairs || []).forEach(function (p) { L.push('· ' + p[0] + ' × ' + p[1] + '：' + p[2]); });
    L.push('');
    L.push('【配伍结果】主治：' + (f.indication || '—'));
    L.push('解读：' + resultLine(rule, f, st));
    L.push('服后调护：' + (rule.after || '—'));
    L.push('禁忌：' + (f.contraindication || '—'));
    L.push('');
    L.push('【判断依据】');
    var refs = clauseRefs(rule, f);
    refs.sh.forEach(function (c) { L.push('· 《伤寒论》第' + c.n + '条：' + c.text); });
    refs.jg.forEach(function (c) { var ch = JGCH[c.chapterId] || {}; L.push('· 《金匮要略》' + (ch.short || ch.name || '') + '：' + c.text); });
    (rule.diff || []).forEach(function (d) { L.push('· 鉴别：' + d); });
    if (st.total) L.push('· 医案：库内 ' + st.total + ' 例使用本方，好转/痊愈 ' + st.good + ' 例。');
    L.push('');
    L.push('⚠️ 仅供中医学习参考，不构成诊断或用药建议；请勿自行抓药，急重症立即就医。');
    return L.join('\n');
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(txt).then(function () { return true; }).catch(function () { return fallbackCopy(txt); });
    }
    return Promise.resolve(fallbackCopy(txt));
  }
  function fallbackCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------
     页面外壳 / 初始化 / 事件
     ------------------------------------------------------------ */
  function renderShell() {
    return '<div class="page-head"><div><div class="h1">辨证分析</div><div class="ph-sub">输入症状，按倪师六经辨证思路给出：病症定位 → 方证 → 中药配伍思路与配伍结果 → 判断依据（条文 · 倪师解读 · 医案）。全部在浏览器本地完成，不上传任何输入。</div></div><span class="ph-seal">六经辨证</span></div>'
      + '<div class="az" id="az-root">' + inputShellHtml()
      + '<div id="az-result" class="az-result"></div>'
      + '<div id="az-history" class="az-history"></div>'
      + '<div class="az-related"><span>继续深入：</span><a href="#/shanghan">伤寒论 398 条</a><a href="#/jingui">金匮要略 408 条</a><a href="#/formulas">经方集 314 首</a><a href="#/cases">医案库 1500 例</a></div>'
      + disclaimerHtml() + '</div>';
  }

  function syncChips() {
    if (!state.root) return;
    var btns = state.root.querySelectorAll('[data-az-sym]');
    var n = 0;
    Array.prototype.forEach.call(btns, function (b) {
      var on = !!state.selected[b.getAttribute('data-az-sym')];
      if (on) n++;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var cnt = document.getElementById('az-chip-count');
    if (cnt) cnt.textContent = n ? '（已选 ' + n + ' 项）' : '';
  }
  function updateUrl() {
    var s = Object.keys(state.selected).filter(function (k) { return state.selected[k] && SYM[k]; }).sort();
    var params = [];
    if (state.text) params.push('q=' + encodeURIComponent(state.text));
    if (s.length) params.push('s=' + encodeURIComponent(s.join(',')));
    var hash = '#/analyze' + (params.length ? '?' + params.join('&') : '');
    try { history.replaceState(null, '', hash); } catch (e) { /* ignore */ }
  }
  function refreshResult() {
    if (!state.resEl) return;
    state.resEl.innerHTML = state.res ? resultHtml(state.res) : emptyHintHtml();
    var hEl = document.getElementById('az-history');
    if (hEl) hEl.innerHTML = historyHtml();
  }
  function doAnalyze(opts) {
    opts = opts || {};
    if (state.textEl) state.text = (state.textEl.value || '').trim();
    var hasSel = Object.keys(state.selected).some(function (k) { return state.selected[k]; });
    if (!state.text && !hasSel) { toast('请先输入症状，或展开「四诊点选补充」点选'); return false; }
    state.res = analyzeText(state.text, state.selected);
    state.viewId = state.res.primary ? state.res.primary.rule.id : null;
    refreshResult();
    updateUrl();
    saveHistory(state.res);
    if (opts.scroll !== false) {
      setTimeout(function () { if (state.resEl && state.resEl.scrollIntoView) state.resEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
    }
    return true;
  }
  function clearAll() {
    state.text = ''; state.selected = {}; state.res = null; state.viewId = null;
    if (state.textEl) { state.textEl.value = ''; state.textEl.focus(); }
    syncChips(); refreshResult(); updateUrl();
  }
  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ex = t.closest('[data-az-ex]');
    if (ex) {
      var i = +ex.getAttribute('data-az-ex') || 0, item = EXAMPLES[i]; if (!item) return;
      state.text = item.text; state.selected = {};
      if (state.textEl) state.textEl.value = item.text;
      syncChips(); doAnalyze(); return;
    }
    var chip = t.closest('[data-az-sym]');
    if (chip) {
      var k = chip.getAttribute('data-az-sym');
      if (!SYM[k]) return;
      state.selected[k] = !state.selected[k];
      if (!state.selected[k]) delete state.selected[k];
      syncChips();
      if (state.textEl) state.text = (state.textEl.value || '').trim();
      if (state.res || state.text || Object.keys(state.selected).length) doAnalyze({ scroll: false });
      return;
    }
    var fol = t.closest('[data-az-follow]');
    if (fol) {
      var fk = fol.getAttribute('data-az-follow');
      if (!SYM[fk]) return;
      state.selected[fk] = true;
      var inp = state.textEl; if (inp) state.text = (inp.value || '').trim();
      syncChips(); doAnalyze({ scroll: false }); return;
    }
    var alt = t.closest('[data-az-alt]');
    if (alt && state.res) {
      state.viewId = alt.getAttribute('data-az-alt');
      refreshResult();
      if (state.resEl && state.resEl.scrollIntoView) state.resEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var back = t.closest('[data-az-back]');
    if (back && state.res && state.res.primary) {
      state.viewId = state.res.primary.rule.id; refreshResult();
      if (state.resEl && state.resEl.scrollIntoView) state.resEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var cp = t.closest('[data-az-copy]');
    if (cp && state.res && state.res.cands.length) {
      var view = state.res.primary;
      for (var i2 = 0; i2 < state.res.cands.length; i2++) { if (state.res.cands[i2].rule.id === state.viewId) { view = state.res.cands[i2]; break; } }
      copyText(summaryText(state.res, view)).then(function (ok) { toast(ok ? '分析摘要已复制' : '复制失败，请手动选择文字复制'); });
      return;
    }
    var hi = t.closest('[data-az-hist]');
    if (hi) {
      var idx = +hi.getAttribute('data-az-hist') || 0, arr = historyList(), it = arr[idx]; if (!it) return;
      state.text = it.t || ''; state.selected = {};
      (it.s || []).forEach(function (key) { if (SYM[key]) state.selected[key] = true; });
      if (state.textEl) state.textEl.value = state.text;
      syncChips(); doAnalyze(); return;
    }
  }
  function bind() {
    if (!state.root || state.root._azBound) return;
    state.root._azBound = true;
    var run = document.getElementById('az-run');
    if (run) run.addEventListener('click', function () { doAnalyze(); });
    var clr = document.getElementById('az-clear');
    if (clr) clr.addEventListener('click', clearAll);
    if (state.textEl) {
      state.textEl.addEventListener('input', function () { state.text = state.textEl.value; });
      state.textEl.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); doAnalyze(); }
      });
    }
    state.root.addEventListener('click', onClick);
  }

  function init(seg, q) {
    state.root = document.getElementById('az-root');
    if (!state.root) return;
    state.textEl = document.getElementById('az-text');
    state.resEl = document.getElementById('az-result');
    var loadedFromUrl = false;
    if (q && q.has && q.has('q')) {
      state.text = q.get('q') || '';
      state.selected = {};
      String(q.get('s') || '').split(',').forEach(function (k) { if (SYM[k]) state.selected[k] = true; });
      if (state.textEl) state.textEl.value = state.text;
      syncChips();
      if (state.text || Object.keys(state.selected).length) { doAnalyze({ scroll: false }); loadedFromUrl = true; }
    }
    if (!loadedFromUrl) {
      if (state.res) refreshResult(); else { refreshResult(); syncChips(); }
    }
    bind();
  }

  return { render: renderShell, init: init, _analyze: analyzeText, _extract: extractKeys, _rules: RULES };
})();
