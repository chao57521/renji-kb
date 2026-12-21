/* ============================================================
   人纪经方 · 知识库后台管理  —  admin.js（原生 JS，无依赖）
   登录后通过 /api/admin/* 读写 SQLite，修改即时生效到前台 /data/*.js
   ============================================================ */
(function () {
  'use strict';

  var APP = { user: null, options: null, page: 'overview', overview: null };
  var P = {};            // 页面模块
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtBytes(n) {
    n = +n || 0;
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function fmtTime(iso) {
    if (!iso) return '—';
    return String(iso).replace('T', ' ').replace(/\+08:00$/, '').replace(/\.\d+/, '').slice(0, 19);
  }
  function splitList(s) { return String(s || '').split(/[,，、\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function splitNums(s) {
    return splitList(s).map(function (x) { return parseInt(x, 10); }).filter(function (n) { return !isNaN(n); });
  }
  var _toastTimer = null;
  function toast(msg, type) {
    var el = $('#adm-toast'); if (!el) return;
    el.textContent = msg;
    el.style.background = type === 'err' ? 'rgba(150,40,32,.96)' : 'rgba(31,38,33,.94)';
    el.classList.add('show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('show'); }, type === 'err' ? 3600 : 2400);
  }

  /* ---------------- 接口 ---------------- */
  function api(method, path, body) {
    var opt = { method: method, credentials: 'same-origin', headers: { 'X-Requested-With': 'renji-admin' } };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    return fetch(path, opt).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = null; }
        if (res.status === 401) {
          if (path !== '/api/admin/login') showLogin();
          var err = new Error((data && data.message) || '请先登录管理后台');
          err.unauthorized = true; err.status = 401;
          throw err;
        }
        if (!res.ok) {
          var e2 = new Error((data && data.message) || ('请求失败（HTTP ' + res.status + '）'));
          e2.status = res.status;
          throw e2;
        }
        return data || {};
      });
    });
  }
  function fail(e) {
    if (!e || e.unauthorized) return;
    toast(e.message || '操作失败', 'err');
  }

  /* ---------------- 通用 UI ---------------- */
  function pagerHtml(total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    if (pages <= 1) return '';
    var html = '<div class="adm-pager"><span class="pinfo">共 ' + total + ' 条 · 第 ' + page + ' / ' + pages + ' 页</span>';
    html += '<button type="button" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>‹ 上一页</button>';
    var arr = [1];
    for (var k = page - 2; k <= page + 2; k++) if (k > 1 && k < pages) arr.push(k);
    if (pages > 1) arr.push(pages);
    arr = arr.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    var last = 0;
    arr.forEach(function (p) {
      if (last && p - last > 1) html += '<span class="pinfo">…</span>';
      html += '<button type="button" data-page="' + p + '"' + (p === page ? ' class="cur"' : '') + '>' + p + '</button>';
      last = p;
    });
    html += '<button type="button" data-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页 ›</button></div>';
    return html;
  }
  function merLabel(m) { return (m === '霍乱' || m === '阴阳易') ? m : m + '病'; }
  function merOptions(cur, placeholder) {
    return optionsHtml((APP.options.six || []).map(function (m) { return [m, merLabel(m)]; }), cur, placeholder);
  }
  function optionsHtml(list, cur, placeholder) {
    var h = placeholder !== undefined ? '<option value="">' + esc(placeholder) + '</option>' : '';
    list.forEach(function (o) { h += '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; });
    return h;
  }
  function actionLabel(a) {
    return ({ login: '登录', login_failed: '登录失败', logout: '退出登录', update: '修改', create: '新增', 'delete': '删除', export: '导出备份', password_change: '修改密码', password_reset: '重置密码' })[a] || a;
  }
  function actionTag(a) {
    var cls = /delete|failed/.test(a) ? 'tag-red' : (/create/.test(a) ? 'tag-jade' : (/export/.test(a) ? 'tag-blue' : 'tag-gold'));
    return '<span class="tag ' + cls + '">' + esc(actionLabel(a)) + '</span>';
  }
  function chName(id) {
    var list = APP.options.shChapters;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return id || '—';
  }
  function jgName(id) {
    var list = APP.options.jgChapters;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name || list[i].full || id;
    return id || '—';
  }
  function bookName(id) {
    var list = APP.options.books;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return id;
  }
  function formulaNames(ids) {
    var map = {};
    APP.options.formulas.forEach(function (f) { map[f.id] = f.name; });
    return (ids || []).map(function (id) { return map[id] || id; });
  }
  function tagList(names, cls, max) {
    if (!names || !names.length) return '<span style="color:var(--muted)">—</span>';
    var out = names.slice(0, max || 4).map(function (n) { return '<span class="tag ' + (cls || '') + '">' + esc(n) + '</span>'; }).join(' ');
    if (names.length > (max || 4)) out += ' <span style="color:var(--muted)">+' + (names.length - (max || 4)) + '</span>';
    return out;
  }

  /* ---------------- 登录 / 框架 ---------------- */
  function showLogin() {
    APP.user = null;
    $('#adm-app').classList.add('hidden');
    $('#adm-login').classList.remove('hidden');
    var u = $('#adm-login-user'); if (u) setTimeout(function () { try { u.focus(); } catch (e) { /* ignore */ } }, 30);
  }
  function showApp() {
    $('#adm-login').classList.add('hidden');
    $('#adm-app').classList.remove('hidden');
    $('#adm-user').textContent = APP.user.username + ' · 管理员';
  }
  function pageKey() {
    var h = (location.hash || '#/overview').replace(/^#\/?/, '').split('?')[0];
    return P[h] ? h : 'overview';
  }
  var NAV = [
    { group: '内容管理', items: [['overview', '览', '概览'], ['shanghan', '伤', '伤寒论'], ['jingui', '金', '金匮要略'], ['formulas', '方', '经方集'], ['cases', '案', '医案库'], ['videos', '课', '视频与片源']] },
    { group: '语料与系统', items: [['quotes', '声', '原声判语检索'], ['users', '户', '账号与密码'], ['audit', '志', '操作日志']] }
  ];
  var TITLES = {
    overview: ['概览', '知识库运行状态、数据版本与快捷操作'],
    shanghan: ['伤寒论管理', '编辑条文原文、倪师解读、六经归属与关联方剂'],
    jingui: ['金匮要略管理', '编辑条文原文、倪师解读与关联方剂'],
    formulas: ['经方集管理', '维护方剂组成、主治、方义、禁忌与条文链接'],
    cases: ['医案库管理', '1257 条结构化医案与 243 条叙事医案的编辑维护'],
    videos: ['视频与片源管理', '课程集数、B 站嵌入信息与自有视频地址'], 
    quotes: ['原声判语检索', '检索检查 19,294 条带时间戳的逐句判语（只读）'],
    users: ['账号与密码', '修改当前密码、新增管理员、重置密码'],
    audit: ['操作日志', '后台所有登录与内容变更记录']
  };
  function buildNav(active) {
    var nav = $('#adm-nav');
    nav.innerHTML = NAV.map(function (g) {
      return '<div class="adm-nav-group">' + g.group + '</div>' + g.items.map(function (it) {
        return '<a class="adm-nav-item' + (it[0] === active ? ' active' : '') + '" href="#/' + it[0] + '"><span class="glyph">' + it[1] + '</span><span>' + it[2] + '</span></a>';
      }).join('');
    }).join('');
  }
  function renderPage() {
    if (!APP.user || !APP.options) return;
    var page = pageKey();
    APP.page = page;
    buildNav(page);
    var t = TITLES[page] || ['后台', ''];
    $('#adm-title').textContent = t[0];
    $('#adm-sub').textContent = t[1];
    $('#adm-content').innerHTML = '<div class="adm-loading">正在加载…</div>';
    closeModal();
    P[page].render();
  }
  function setContent(html) { $('#adm-content').innerHTML = html; }
  function enterApp() {
    showApp();
    if (APP.options) { if (!location.hash) history.replaceState(null, '', '#/overview'); renderPage(); return; }
    api('GET', '/api/admin/options').then(function (d) {
      APP.options = d.options;
      if (!location.hash) history.replaceState(null, '', '#/overview');
      renderPage();
    }).catch(fail);
  }

  /* ---------------- 弹窗 ---------------- */
  function openModal(title, bodyHtml, footHtml) {
    $('#adm-modal-title').textContent = title;
    $('#adm-modal-body').innerHTML = bodyHtml;
    $('#adm-modal-foot').innerHTML = footHtml || '<button class="btn" type="button" data-adm-close-modal>关闭</button>';
    var m = $('#adm-modal'); m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }
  function closeModal() {
    var m = $('#adm-modal'); if (!m) return;
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    $('#adm-modal-body').innerHTML = ''; $('#adm-modal-foot').innerHTML = '';
    document.body.classList.remove('no-scroll');
  }
  function modalFoot(saveLabel) {
    return '<span class="foot-note" id="modal-note"></span><button class="btn" type="button" data-adm-close-modal>取消</button>' +
      '<button class="btn btn-primary" type="button" id="modal-save">' + esc(saveLabel || '保存') + '</button>';
  }
  function setModalNote(msg, isErr) {
    var n = $('#modal-note'); if (!n) return;
    n.textContent = msg || ''; n.style.color = isErr ? 'var(--red)' : 'var(--muted)';
  }
  function bindSave(fn) {
    var b = $('#modal-save'); if (!b) return;
    b.onclick = function () {
      if (b.disabled) return;
      var old = b.textContent; b.disabled = true; b.textContent = '保存中…';
      Promise.resolve().then(fn).catch(function (e) {
        if (e && e.unauthorized) return;
        setModalNote(e.message || '保存失败', true);
        toast(e.message || '保存失败', 'err');
      }).then(function () { b.disabled = false; b.textContent = old; });
    };
  }

  /* ============================================================
     页面：概览
     ============================================================ */
  P.overview = {
    render: function () {
      api('GET', '/api/admin/overview').then(function (d) {
        APP.overview = d;
        var c = d.counts;
        var html = '';
        if (APP.user && APP.user.must_change) {
          html += '<div class="adm-banner red">你仍在使用初始密码，存在安全风险。<a href="#/users">前往「账号与密码」修改 →</a></div>';
        }
        html += '<div class="adm-stats">' +
          statCard(c.shClauses, '伤寒论条文', '10 篇 · 原文 + 倪师解读') +
          statCard(c.jgClauses, '金匮要略条文', '23 篇 + 续伤寒篇') +
          statCard(c.formulas, '经方与经验方', '19 类 · 组成 / 主治 / 方解') +
          statCard(c.casesStruct + c.casesNarr, '医案总数', '结构化 ' + c.casesStruct + ' · 叙事 ' + c.casesNarr) +
          statCard(c.episodesActive + ' / ' + c.episodes, '上架视频集', '自有片源 ' + c.episodesDirect + ' 集') +
          statCard(c.quotes.toLocaleString('en-US'), '原声判语', '带秒级时间戳') +
          statCard(c.users, '管理员账号', '当前：' + esc(APP.user.username)) +
          statCard(d.dataVersion, '数据版本', '每次修改自动 +1') +
          '</div>';

        var auditRows = (d.recentAudit || []).map(function (a) {
          return '<tr><td class="num">' + esc(fmtTime(a.ts)) + '</td><td>' + esc(a.username) + '</td><td>' + actionTag(a.action) + '</td><td>' + esc(a.target) + '</td><td><div class="clip">' + esc(a.detail || '') + '</div></td></tr>';
        }).join('');
        html += '<div class="adm-grid2"><div>' +
          '<div class="adm-card"><div class="adm-card-title">数据库与版本<span class="more">SQLite · 自有库</span></div>' +
            '<dl class="adm-kv">' +
              '<dt>数据库文件</dt><dd><b>' + esc(d.dbPath) + '</b>（' + fmtBytes(d.dbSize) + '）</dd>' +
              '<dt>手机访问</dt><dd>' + (d.lanUrls && d.lanUrls.length ? d.lanUrls.map(function (u) { return '<div style="white-space:nowrap;overflow-x:auto;font-size:11px;line-height:1.9"><code>' + esc(u) + '</code></div>'; }).join('') + '<div class="muted" style="margin-top:2px">手机需与本机连同一 Wi-Fi，勿用 127.0.0.1</div>' : '未检测到局域网 IP，请确认本机已连接 Wi-Fi') + '</dd>' +
              '<dt>数据版本</dt><dd>v' + d.dataVersion + '（后台每次保存后前台数据即时重建）</dd>' +
              '<dt>原始入库</dt><dd>' + esc(fmtTime(d.importedAt)) + '</dd>' +
              '<dt>最近更新</dt><dd>' + esc(fmtTime(d.lastUpdatedAt)) + '</dd>' +
              '<dt>服务时间</dt><dd>' + esc(fmtTime(new Date().toISOString())) + '</dd>' +
            '</dl>' +
            '<div class="adm-quick" style="margin-top:12px"><a class="btn btn-primary btn-sm" href="/api/admin/export" id="ov-export">导出完整备份（JSON）</a>' +
            '<a class="btn btn-sm" href="/" target="_blank" rel="noopener">打开前台站点 ↗</a>' +
            '<a class="btn btn-sm btn-ghost" href="/api/health" target="_blank" rel="noopener">健康检查</a></div>' +
            '<div class="hint small" style="margin-top:8px;color:var(--muted);line-height:1.7">备份同时写入服务器 <code>backups/</code> 目录并下载到本机；重新入库请执行 <code>python3 scripts/import_data.py</code>（会保留视频片源覆盖与账号）。</div>' +
          '</div>' +
          '<div class="adm-card"><div class="adm-card-title">最近操作<a class="more" href="#/audit">查看全部 →</a></div>' +
            (auditRows ? '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>时间</th><th>账号</th><th>类型</th><th>对象</th><th>说明</th></tr></thead><tbody>' + auditRows + '</tbody></table></div>' : '<div class="adm-empty">暂无操作记录</div>') +
          '</div>' +
        '</div><div>' +
          '<div class="adm-card"><div class="adm-card-title">快捷操作</div>' +
            '<div class="adm-quick">' +
              '<button class="btn btn-sm" data-go="#/shanghan">编辑伤寒条文</button>' +
              '<button class="btn btn-sm" data-go="#/jingui">编辑金匮条文</button>' +
              '<button class="btn btn-sm" data-go="#/formulas">维护经方</button>' +
              '<button class="btn btn-sm" data-go="#/cases">维护医案</button>' +
              '<button class="btn btn-sm" data-go="#/videos">配置视频片源</button>' +
              '<button class="btn btn-sm" data-go="#/quotes">检索原声判语</button>' +
              '<button class="btn btn-sm" data-go="#/users">账号与密码</button>' +
            '</div></div>' +
          '<div class="adm-card"><div class="adm-card-title">视频片源说明</div>' +
            '<div class="small" style="line-height:1.9;color:var(--ink-2)">' +
              '· 117 集课程元数据、章节时间轴与 19,294 条原声判语已转存到自有 SQLite 库，可检索、可回放定位。<br>' +
              '· 视频文件本身未转存：受版权保护的原平台视频不做下载或搬运，前台默认调用 B 站官方播放器嵌入。<br>' +
              '· 若你拥有某集的合法片源（自有服务器 / 对象存储 / CDN 的 mp4、m3u8 等），可在「视频与片源」里把该集切换为 <b>自有片源</b> 并填写地址，前台播放器会自动改用该地址，判语跳秒同样生效。' +
            '</div>' +
            '<div class="adm-quick" style="margin-top:10px"><button class="btn btn-sm btn-ghost" data-go="#/videos">前往视频与片源 →</button></div></div>' +
          '<div class="adm-card"><div class="adm-card-title">上线检查清单</div>' +
            '<div class="small" style="line-height:2;color:var(--ink-2)">' +
              '1. 修改初始管理员密码，并删除服务器上的 <code>ADMIN_PASSWORD.txt</code>；<br>' +
              '2. 通过 HTTPS 反向代理暴露服务（Nginx / Caddy / 云负载均衡），后台仅管理员可达更佳；<br>' +
              '3. 定期点击「导出完整备份」或直接备份 <code>db/kb.sqlite</code> 与 <code>backups/</code>；<br>' +
              '4. 若修改过内容，前台刷新即生效；嵌入视频需访客网络能访问 B 站。' +
            '</div></div>' +
        '</div></div>';
        setContent(html);
      }).catch(fail);
    }
  };
  function statCard(n, label, sub) {
    return '<div class="adm-stat"><div class="n">' + esc(n) + '</div><div class="l">' + esc(label) + '</div><div class="s">' + esc(sub) + '</div></div>';
  }

  /* ============================================================
     页面：伤寒论
     ============================================================ */
  P.shanghan = {
    st: { q: '', chapter: '', meridian: '', page: 1, size: 20 },
    render: function () {
      var st = this.st;
      var html = '<div class="adm-toolbar">' +
        '<input class="field grow" id="sh-q" type="search" placeholder="搜索条号 / 原文 / 倪师解读…" value="' + esc(st.q) + '">' +
        '<select class="field" id="sh-ch">' + optionsHtml(APP.options.shChapters.map(function (c) { return [c.id, c.name]; }), st.chapter, '全部篇章') + '</select>' +
        '<select class="field" id="sh-mer">' + merOptions(st.meridian, '全部六经') + '</select>' +
        '<button class="btn btn-primary" type="button" id="sh-search">查询</button>' +
        '<button class="btn btn-ghost" type="button" id="sh-reset">重置</button>' +
        '<span class="adm-total" id="sh-total"></span></div>' +
        '<div id="sh-list"></div><div id="sh-pager"></div>';
      setContent(html);
      var self = this;
      var go = function () { st.q = $('#sh-q').value.trim(); st.chapter = $('#sh-ch').value; st.meridian = $('#sh-mer').value; st.page = 1; self.load(); };
      $('#sh-search').onclick = go;
      $('#sh-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#sh-ch').onchange = go; $('#sh-mer').onchange = go;
      $('#sh-reset').onclick = function () { self.st = { q: '', chapter: '', meridian: '', page: 1, size: 20 }; self.render(); };
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      var qs = 'q=' + encodeURIComponent(st.q) + '&chapter=' + encodeURIComponent(st.chapter) + '&meridian=' + encodeURIComponent(st.meridian) + '&page=' + st.page + '&size=' + st.size;
      api('GET', '/api/admin/shanghan?' + qs).then(function (d) {
        $('#sh-total').innerHTML = '共 <b>' + d.total + '</b> 条';
        if (!d.items.length) { $('#sh-list').innerHTML = '<div class="adm-card"><div class="adm-empty">没有符合条件的条文</div></div>'; $('#sh-pager').innerHTML = ''; return; }
        var rows = d.items.map(function (it) {
          return '<tr><td class="num"><b>第 ' + it.n + ' 条</b></td><td>' + esc(chName(it.chapterId)) + '</td><td><span class="tag tag-jade">' + esc(it.meridian) + '</span></td>' +
            '<td><div class="clip" style="font-family:var(--serif);font-size:13.5px">' + esc(it.text) + '</div></td>' +
            '<td>' + (it.explanationLen ? it.explanationLen + ' 字' : '<span class="tag tag-gray">无</span>') + '</td>' +
            '<td>' + tagList(formulaNames(it.formulas), 'tag-red', 3) + '</td>' +
            '<td class="num">' + (it.quoteCount || 0) + '</td>' +
            '<td class="ops"><button class="btn btn-sm" type="button" data-edit="' + it.n + '">编辑</button></td></tr>';
        }).join('');
        $('#sh-list').innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>条号</th><th>篇章</th><th>六经</th><th>原文</th><th>解读</th><th>关联方剂</th><th>原声</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        $('#sh-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
        $$('[data-edit]', $('#sh-list')).forEach(function (b) { b.onclick = function () { self.openEdit(+b.dataset.edit); }; });
      }).catch(fail);
    },
    openEdit: function (n) {
      var self = this;
      api('GET', '/api/admin/shanghan/' + n).then(function (d) {
        var it = d.item;
        var body = '<div class="adm-form">' +
          '<div class="adm-field span2"><label>第 ' + it.n + ' 条 · 原文 <small>宋本文字，保留原貌</small></label><textarea class="field" id="e-text" rows="4">' + esc(it.text) + '</textarea></div>' +
          '<div class="adm-field span2"><label>倪师解读 <small>支持纯文本分段；井号标题 / 竖线表格会按原格式渲染</small></label><textarea class="field tall" id="e-expl">' + esc(it.explanation || '') + '</textarea></div>' +
          '<div class="adm-field"><label>六经归属</label><select class="field" id="e-mer">' + merOptions(it.meridian) + '</select></div>' +
          '<div class="adm-field"><label>所属篇章</label><select class="field" id="e-ch">' + optionsHtml(APP.options.shChapters.map(function (c) { return [c.id, c.name]; }), it.chapterId) + '</select></div>' +
          '<div class="adm-field span2"><label>关联方剂 <small>填方名或方剂 ID，多个用逗号分隔</small></label><input class="field" id="e-fm" type="text" value="' + esc(formulaNames(it.formulas).join('，')) + '" placeholder="如：桂枝汤，白芍"><div class="hint">前台会据此在原文中高亮方名、在右侧显示相关经方；本条的 ' + (it.quotes ? it.quotes.length : 0) + ' 条原声判语为入库时快照，不在此处编辑。</div></div>' +
          '</div>';
        openModal('编辑伤寒条文 · 第 ' + it.n + ' 条', body, modalFoot('保存条文'));
        bindSave(function () {
          var payload = { text: $('#e-text').value, explanation: $('#e-expl').value, meridian: $('#e-mer').value, chapterId: $('#e-ch').value, formulas: splitList($('#e-fm').value) };
          return api('PUT', '/api/admin/shanghan/' + n, payload).then(function (res) {
            toast(res.message || '已保存'); closeModal(); self.load();
          });
        });
        if (APP.user && APP.user.must_change) setModalNote('提示：当前仍为初始密码，建议保存后尽快修改。');
      }).catch(fail);
    }
  };

  /* ============================================================
     页面：金匮要略
     ============================================================ */
  P.jingui = {
    st: { q: '', chapter: '', page: 1, size: 20 },
    render: function () {
      var st = this.st;
      setContent('<div class="adm-toolbar">' +
        '<input class="field grow" id="jg-q" type="search" placeholder="搜索编号 / 原文 / 倪师解读…" value="' + esc(st.q) + '">' +
        '<select class="field" id="jg-ch">' + optionsHtml(APP.options.jgChapters.map(function (c) { return [c.id, c.name]; }), st.chapter, '全部篇章') + '</select>' +
        '<button class="btn btn-primary" type="button" id="jg-search">查询</button><button class="btn btn-ghost" type="button" id="jg-reset">重置</button>' +
        '<span class="adm-total" id="jg-total"></span></div><div id="jg-list"></div><div id="jg-pager"></div>');
      var self = this;
      var go = function () { st.q = $('#jg-q').value.trim(); st.chapter = $('#jg-ch').value; st.page = 1; self.load(); };
      $('#jg-search').onclick = go;
      $('#jg-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#jg-ch').onchange = go;
      $('#jg-reset').onclick = function () { self.st = { q: '', chapter: '', page: 1, size: 20 }; self.render(); };
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      api('GET', '/api/admin/jingui?q=' + encodeURIComponent(st.q) + '&chapter=' + encodeURIComponent(st.chapter) + '&page=' + st.page + '&size=' + st.size).then(function (d) {
        $('#jg-total').innerHTML = '共 <b>' + d.total + '</b> 条';
        if (!d.items.length) { $('#jg-list').innerHTML = '<div class="adm-card"><div class="adm-empty">没有符合条件的条文</div></div>'; $('#jg-pager').innerHTML = ''; return; }
        var rows = d.items.map(function (it) {
          return '<tr><td class="num">#' + it.i + '</td><td>' + esc(jgName(it.chapterId)) + '</td><td class="num">' + it.seq + '</td>' +
            '<td><div class="clip" style="font-family:var(--serif);font-size:13.5px">' + esc(it.text) + '</div></td>' +
            '<td>' + (it.explanationLen ? it.explanationLen + ' 字' : '<span class="tag tag-gray">无</span>') + '</td>' +
            '<td>' + tagList(formulaNames(it.formulas), 'tag-red', 3) + '</td>' +
            '<td class="num">' + (it.quoteCount || 0) + '</td>' +
            '<td class="ops"><button class="btn btn-sm" type="button" data-edit="' + it.i + '">编辑</button></td></tr>';
        }).join('');
        $('#jg-list').innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>索引</th><th>篇章</th><th>篇内</th><th>原文</th><th>解读</th><th>关联方剂</th><th>原声</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        $('#jg-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
        $$('[data-edit]', $('#jg-list')).forEach(function (b) { b.onclick = function () { self.openEdit(+b.dataset.edit); }; });
      }).catch(fail);
    },
    openEdit: function (i) {
      var self = this;
      api('GET', '/api/admin/jingui/' + i).then(function (d) {
        var it = d.item;
        var body = '<div class="adm-form">' +
          '<div class="adm-field span2"><label>' + esc(jgName(it.chapterId)) + ' · 篇内第 ' + it.seq + ' 条（索引 i=' + it.i + '）· 原文</label><textarea class="field" id="e-text" rows="5">' + esc(it.text) + '</textarea></div>' +
          '<div class="adm-field span2"><label>倪师解读</label><textarea class="field tall" id="e-expl">' + esc(it.explanation || '') + '</textarea></div>' +
          '<div class="adm-field span2"><label>关联方剂 <small>填方名或方剂 ID，多个用逗号分隔</small></label><input class="field" id="e-fm" type="text" value="' + esc(formulaNames(it.formulas).join('，')) + '"><div class="hint">本条 ' + (it.quotes ? it.quotes.length : 0) + ' 条原声判语为入库快照，不在此处编辑。</div></div>' +
          '</div>';
        openModal('编辑金匮条文 · ' + jgName(it.chapterId) + ' 第 ' + it.seq + ' 条', body, modalFoot('保存条文'));
        bindSave(function () {
          return api('PUT', '/api/admin/jingui/' + i, { text: $('#e-text').value, explanation: $('#e-expl').value, formulas: splitList($('#e-fm').value) }).then(function (res) {
            toast(res.message || '已保存'); closeModal(); self.load();
          });
        });
      }).catch(fail);
    }
  };

  /* ============================================================
     页面：经方集
     ============================================================ */
  P.formulas = {
    st: { q: '', group: '', page: 1, size: 30 },
    render: function () {
      var st = this.st;
      setContent('<div class="adm-toolbar">' +
        '<input class="field grow" id="fm-q" type="search" placeholder="搜索方名 / 主治 / 方解 / ID…" value="' + esc(st.q) + '">' +
        '<select class="field" id="fm-group">' + optionsHtml(APP.options.formulaGroups.map(function (g) { return [g, g]; }), st.group, '全部分类') + '</select>' +
        '<button class="btn btn-primary" type="button" id="fm-search">查询</button><button class="btn btn-ghost" type="button" id="fm-reset">重置</button>' +
        '<span class="adm-total" id="fm-total"></span><span class="spacer"></span>' +
        '<button class="btn btn-jade" type="button" id="fm-new">＋ 新增方剂</button></div><div id="fm-list"></div><div id="fm-pager"></div>');
      var self = this;
      var go = function () { st.q = $('#fm-q').value.trim(); st.group = $('#fm-group').value; st.page = 1; self.load(); };
      $('#fm-search').onclick = go;
      $('#fm-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#fm-group').onchange = go;
      $('#fm-reset').onclick = function () { self.st = { q: '', group: '', page: 1, size: 30 }; self.render(); };
      $('#fm-new').onclick = function () { self.openEditor(null); };
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      api('GET', '/api/admin/formulas?q=' + encodeURIComponent(st.q) + '&group=' + encodeURIComponent(st.group) + '&page=' + st.page + '&size=' + st.size).then(function (d) {
        $('#fm-total').innerHTML = '共 <b>' + d.total + '</b> 首';
        if (!d.items.length) { $('#fm-list').innerHTML = '<div class="adm-card"><div class="adm-empty">没有符合条件的方剂</div></div>'; $('#fm-pager').innerHTML = ''; return; }
        var rows = d.items.map(function (it) {
          return '<tr><td><div style="font-family:var(--serif);font-weight:700;font-size:14px">' + esc(it.name) + '</div><div class="num" style="font-family:var(--mono);font-size:11px;color:var(--muted)">' + esc(it.id) + '</div></td>' +
            '<td><span class="tag tag-gold">' + esc(it.group) + '</span> ' + (it.meridian ? '<span class="tag tag-jade">' + esc(it.meridian) + '</span>' : '') + '</td>' +
            '<td><div class="clip">' + esc(it.indication || '—') + '</div></td>' +
            '<td class="ops"><button class="btn btn-sm" type="button" data-edit="' + esc(it.id) + '">编辑</button><button class="btn btn-sm btn-ghost" type="button" data-del="' + esc(it.id) + '" data-name="' + esc(it.name) + '">删除</button></td></tr>';
        }).join('');
        $('#fm-list').innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th style="width:24%">方名 / ID</th><th style="width:15%">分类 / 六经</th><th>主治要点</th><th style="width:132px">操作</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        $('#fm-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
        $$('[data-edit]', $('#fm-list')).forEach(function (b) { b.onclick = function () { self.openEditor(b.dataset.edit); }; });
        $$('[data-del]', $('#fm-list')).forEach(function (b) {
          b.onclick = function () {
            if (!confirm('确定删除方剂「' + b.dataset.name + '」吗？\n\n删除后不可恢复；相关条文中的方名链接会自动跳过该方。')) return;
            api('DELETE', '/api/admin/formulas/' + encodeURIComponent(b.dataset.del)).then(function (r) { toast(r.message || '已删除'); self.load(); }).catch(fail);
          };
        });
      }).catch(fail);
    },
    openEditor: function (id) {
      var self = this, isNew = !id;
      var p = isNew ? Promise.resolve({ item: { id: '', name: '', alias: '', meridian: '', category: '', group: self.st.group || '', indication: '', contraindication: '', dosage: '', preparation: '', explanation: '', keywords: [], components: [], shLinks: [], jgLinks: [], caseCount: 0 } }) : api('GET', '/api/admin/formulas/' + encodeURIComponent(id));
      p.then(function (d) {
        var it = d.item;
        var body = '<div class="adm-form">' +
          '<div class="adm-field"><label>方名 *</label><input class="field" id="f-name" type="text" value="' + esc(it.name) + '" placeholder="如：小柴胡汤"></div>' +
          '<div class="adm-field"><label>别名 / 异体名</label><input class="field" id="f-alias" type="text" value="' + esc(it.alias || '') + '" placeholder="可留空"></div>' +
          '<div class="adm-field"><label>方剂分类 <small>可输入新分类</small></label><input class="field" id="f-group" type="text" list="group-list" value="' + esc(it.group || '') + '" placeholder="如：和解剂"><datalist id="group-list">' + APP.options.formulaGroups.map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist></div>' +
          '<div class="adm-field"><label>原始类别 <small>资料原分类，可留空</small></label><input class="field" id="f-cat" type="text" value="' + esc(it.category || '') + '"></div>' +
          '<div class="adm-field"><label>六经归属</label><select class="field" id="f-mer">' + merOptions(it.meridian, '不限 / 未分经') + '</select></div>' +
          '<div class="adm-field"><label>方剂 ID <small>' + (isNew ? '留空自动生成' : '不可修改') + '</small></label><input class="field" id="f-id" type="text" value="' + esc(it.id) + '"' + (isNew ? ' placeholder="自动生成，如 yu_ping_feng_san"' : ' disabled') + '></div>' +
          '<div class="adm-field span2"><label>主治</label><textarea class="field mid" id="f-ind">' + esc(it.indication || '') + '</textarea></div>' +
          '<div class="adm-field"><label>禁忌</label><textarea class="field" id="f-contra">' + esc(it.contraindication || '') + '</textarea></div>' +
          '<div class="adm-field"><label>用法用量</label><textarea class="field" id="f-dosage">' + esc(it.dosage || '') + '</textarea></div>' +
          '<div class="adm-field"><label>煎服法</label><textarea class="field" id="f-prep">' + esc(it.preparation || '') + '</textarea></div>' +
          '<div class="adm-field"><label>关键词 <small>逗号分隔</small></label><input class="field" id="f-kw" type="text" value="' + esc((it.keywords || []).join('，')) + '"></div>' +
          '<div class="adm-field span2"><label>方解 / 方义</label><textarea class="field tall" id="f-expl">' + esc(it.explanation || '') + '</textarea></div>' +
          '<div class="adm-field span2"><label>组成药味 <small>药味 / 原方剂量 / 临床参考 / 功用</small></label>' +
            '<div class="comp-head"><span>药味</span><span>原方剂量</span><span>功用 / 方义</span><span>临床参考</span><span></span></div>' +
            '<div id="comp-rows">' + (it.components || []).map(compRowHtml).join('') + '</div>' +
            '<div style="margin-top:6px"><button class="btn btn-sm" type="button" id="comp-add">＋ 添加药味</button></div></div>' +
          '<div class="adm-field"><label>关联伤寒条号 <small>逗号分隔</small></label><input class="field" id="f-sh" type="text" value="' + esc((it.shLinks || []).join(', ')) + '" placeholder="如：96, 97, 101"></div>' +
          '<div class="adm-field"><label>关联金匮索引 <small>逗号分隔</small></label><input class="field" id="f-jg" type="text" value="' + esc((it.jgLinks || []).join(', ')) + '" placeholder="如：49, 50"></div>' +
          '</div>';
        openModal(isNew ? '新增方剂' : '编辑方剂 · ' + it.name, body, modalFoot(isNew ? '新增方剂' : '保存方剂'));
        var rowsBox = $('#comp-rows');
        var addRow = function (c) {
          var div = document.createElement('div');
          div.innerHTML = compRowHtml(c || {});
          var row = div.firstElementChild;
          rowsBox.appendChild(row);
          bindCompRow(row);
        };
        function bindCompRow(row) {
          $('.del', row).onclick = function () { row.remove(); };
        }
        $$('.comp-row', rowsBox).forEach(bindCompRow);
        $('#comp-add').onclick = function () { addRow({}); };
        bindSave(function () {
          var comps = $$('.comp-row', rowsBox).map(function (row) {
            return { name: $('.c-name', row).value.trim(), dosage: $('.c-dosage', row).value.trim(), role: $('.c-role', row).value.trim(), clinical: $('.c-clin', row).value.trim() };
          }).filter(function (c) { return c.name; });
          var payload = {
            name: $('#f-name').value.trim(), alias: $('#f-alias').value, group: $('#f-group').value.trim(), category: $('#f-cat').value,
            meridian: $('#f-mer').value, indication: $('#f-ind').value, contraindication: $('#f-contra').value,
            dosage: $('#f-dosage').value, preparation: $('#f-prep').value, keywords: splitList($('#f-kw').value),
            explanation: $('#f-expl').value, components: comps, shLinks: splitNums($('#f-sh').value), jgLinks: splitNums($('#f-jg').value)
          };
          if (!payload.name) throw new Error('请填写方名');
          if (isNew) { payload.id = $('#f-id').value.trim(); if (!payload.id) delete payload.id; }
          var req = isNew ? api('POST', '/api/admin/formulas', payload) : api('PUT', '/api/admin/formulas/' + encodeURIComponent(id), payload);
          return req.then(function (res) {
            toast(res.message || '已保存'); closeModal();
            if (isNew) { self.st.page = 1; self.render(); } else self.load();
          });
        });
      }).catch(fail);
    }
  };
  function compRowHtml(c) {
    return '<div class="comp-row"><input class="field c-name" type="text" placeholder="药味" value="' + esc(c.name || '') + '">' +
      '<input class="field c-dosage" type="text" placeholder="剂量" value="' + esc(c.dosage || '') + '">' +
      '<input class="field c-role" type="text" placeholder="功用 / 方义" value="' + esc(c.role || '') + '">' +
      '<input class="field c-clin" type="text" placeholder="临床参考" value="' + esc(c.clinical || '') + '">' +
      '<button class="del" type="button" title="删除该药味">×</button></div>';
  }

  /* ============================================================
     页面：医案库
     ============================================================ */
  P.cases = {
    st: { tab: 'struct', q: '', cat: '', page: 1, size: 20 },
    render: function () {
      var st = this.st;
      var tabs = '<button class="btn btn-sm ' + (st.tab === 'struct' ? 'btn-primary' : '') + '" type="button" data-tab="struct">结构化医案</button>' +
        '<button class="btn btn-sm ' + (st.tab === 'narr' ? 'btn-primary' : '') + '" type="button" data-tab="narr">叙事医案</button>';
      setContent('<div class="adm-toolbar">' + tabs + '<span style="width:8px"></span>' +
        '<input class="field grow" id="cs-q" type="search" placeholder="搜索编号 / 诊断 / 标题 / 医案全文…" value="' + esc(st.q) + '">' +
        '<select class="field" id="cs-cat">' + optionsHtml(APP.options.caseCats.map(function (c) { return [c, c]; }), st.cat, '全部病类') + '</select>' +
        '<button class="btn btn-primary" type="button" id="cs-search">查询</button><button class="btn btn-ghost" type="button" id="cs-reset">重置</button>' +
        '<span class="adm-total" id="cs-total"></span></div><div id="cs-list"></div><div id="cs-pager"></div>');
      var self = this;
      var go = function () { st.q = $('#cs-q').value.trim(); st.cat = $('#cs-cat').value; st.page = 1; self.load(); };
      $$('[data-tab]').forEach(function (b) { b.onclick = function () { self.st.tab = b.dataset.tab; self.st.page = 1; self.render(); }; });
      $('#cs-search').onclick = go;
      $('#cs-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#cs-cat').onchange = go;
      $('#cs-reset').onclick = function () { var tab = self.st.tab; self.st = { tab: tab, q: '', cat: '', page: 1, size: 20 }; self.render(); };
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      api('GET', '/api/admin/cases?tab=' + st.tab + '&q=' + encodeURIComponent(st.q) + '&cat=' + encodeURIComponent(st.cat) + '&page=' + st.page + '&size=' + st.size).then(function (d) {
        $('#cs-total').innerHTML = '共 <b>' + d.total + '</b> 例';
        if (!d.items.length) { $('#cs-list').innerHTML = '<div class="adm-card"><div class="adm-empty">没有符合条件的医案</div></div>'; $('#cs-pager').innerHTML = ''; return; }
        var head, rows;
        if (st.tab === 'struct') {
          head = '<tr><th>编号</th><th>病类</th><th>诊断</th><th>日期</th><th>疗效</th><th>方药</th><th>关联方</th><th>操作</th></tr>';
          rows = d.items.map(function (it) {
            var oc = { good: ['好转 / 有效', 'tag-jade'], unknown: ['结果未知', 'tag-gold'], bad: ['情况不佳', 'tag-red'] }[it.outcome] || ['原始记录', 'tag-gray'];
            return '<tr><td class="num">#' + it.id + '</td><td><span class="tag tag-red">' + esc(it.cat) + '</span></td>' +
              '<td>' + (it.diagnosis ? '<div class="clip" style="font-family:var(--serif);font-weight:600;font-size:13.5px">' + esc(it.diagnosis) + '</div>' : '<span class="tag tag-gray">原表未载</span>') + '</td>' +
              '<td class="num">' + esc(it.date || '—') + '</td><td><span class="tag ' + oc[1] + '">' + oc[0] + '</span></td>' +
              '<td><div class="clip">' + esc(it.formulaText || '—') + '</div></td><td class="num">' + it.formulaCount + '</td>' +
              '<td class="ops"><button class="btn btn-sm" type="button" data-edit="' + it.id + '">编辑</button><button class="btn btn-sm btn-ghost" type="button" data-del="' + it.id + '">删除</button></td></tr>';
          }).join('');
        } else {
          head = '<tr><th>编号</th><th>病类</th><th>标题</th><th>日期</th><th>形式</th><th>字数</th><th>关联方</th><th>操作</th></tr>';
          rows = d.items.map(function (it) {
            return '<tr><td class="num">#' + it.id + '</td><td><span class="tag tag-red">' + esc(it.cat) + '</span></td>' +
              '<td><div class="clip" style="font-family:var(--serif);font-weight:600;font-size:13.5px">' + esc(it.title) + '</div></td>' +
              '<td class="num">' + esc(it.date || '—') + '</td><td><span class="tag ' + (it.full ? 'tag-jade' : 'tag-gray') + '">' + (it.full ? '全文' : '摘要') + '</span></td>' +
              '<td class="num">' + (it.chars || 0) + '</td><td class="num">' + it.formulaCount + '</td>' +
              '<td class="ops"><button class="btn btn-sm" type="button" data-edit="' + it.id + '">编辑</button><button class="btn btn-sm btn-ghost" type="button" data-del="' + it.id + '">删除</button></td></tr>';
          }).join('');
        }
        $('#cs-list').innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
        $('#cs-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
        $$('[data-edit]', $('#cs-list')).forEach(function (b) { b.onclick = function () { self.openEdit(st.tab, +b.dataset.edit); }; });
        $$('[data-del]', $('#cs-list')).forEach(function (b) {
          b.onclick = function () {
            if (!confirm('确定删除医案 #' + b.dataset.del + ' 吗？删除后不可恢复。')) return;
            api('DELETE', '/api/admin/cases/' + st.tab + '/' + b.dataset.del).then(function (r) { toast(r.message || '已删除'); self.load(); }).catch(fail);
          };
        });
      }).catch(fail);
    },
    openEdit: function (kind, id) {
      var self = this;
      api('GET', '/api/admin/cases/' + kind + '/' + id).then(function (d) {
        var it = d.item, body;
        if (kind === 'struct') {
          body = '<div class="adm-form">' +
            '<div class="adm-field span2"><label>主要诊断</label><textarea class="field" id="c-diag" rows="2">' + esc(it.diagnosis || '') + '</textarea></div>' +
            '<div class="adm-field span2"><label>中医病因分析（关键病机）</label><textarea class="field" id="c-path" rows="3">' + esc(it.pathogenesis || '') + '</textarea></div>' +
            '<div class="adm-field"><label>病类</label><input class="field" id="c-cat" type="text" list="cat-list" value="' + esc(it.cat || '') + '"><datalist id="cat-list">' + APP.options.caseCats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
            '<div class="adm-field"><label>疗效判定</label><select class="field" id="c-outcome">' + optionsHtml([['good', '好转 / 有效'], ['neutral', '原始记录 / 中性'], ['unknown', '结果未知'], ['bad', '情况不佳']], it.outcome || 'neutral') + '</select></div>' +
            '<div class="adm-field"><label>日期</label><input class="field" id="c-date" type="text" value="' + esc(it.date || '') + '"></div>' +
            '<div class="adm-field"><label>患者信息</label><input class="field" id="c-patient" type="text" value="' + esc(it.patient || '') + '"></div>' +
            '<div class="adm-field"><label>原表序号</label><input class="field" id="c-seq" type="text" value="' + esc(it.seq || '') + '"></div>' +
            '<div class="adm-field"><label>关联方剂 <small>方名或 ID，逗号分隔</small></label><input class="field" id="c-fm" type="text" value="' + esc(formulaNames(it.formulas).join('，')) + '"></div>' +
            '<div class="adm-field span2"><label>西医背景与观点</label><textarea class="field" id="c-western">' + esc(it.western || '') + '</textarea></div>' +
            '<div class="adm-field span2"><label>方药记录</label><textarea class="field mid" id="c-formulaText">' + esc(it.formulaText || '') + '</textarea></div>' +
            '<div class="adm-field"><label>针灸取穴</label><textarea class="field" id="c-acu">' + esc(it.acupuncture || '') + '</textarea></div>' +
            '<div class="adm-field"><label>治则</label><textarea class="field" id="c-principle">' + esc(it.principle || '') + '</textarea></div>' +
            '<div class="adm-field span2"><label>治疗结果</label><textarea class="field" id="c-result">' + esc(it.result || '') + '</textarea></div>' +
            '<div class="adm-field"><label>医嘱 / 注意事项</label><textarea class="field" id="c-advice">' + esc(it.advice || '') + '</textarea></div>' +
            '<div class="adm-field"><label>按语 / 备注</label><textarea class="field" id="c-comment">' + esc(it.comment || '') + '</textarea></div>' +
            '</div>';
        } else {
          body = '<div class="adm-form">' +
            '<div class="adm-field"><label>标题</label><input class="field" id="c-title" type="text" value="' + esc(it.title || '') + '"></div>' +
            '<div class="adm-field"><label>日期</label><input class="field" id="c-date" type="text" value="' + esc(it.date || '') + '"></div>' +
            '<div class="adm-field"><label>疾病</label><input class="field" id="c-disease" type="text" value="' + esc(it.disease || '') + '"></div>' +
            '<div class="adm-field"><label>六经</label><input class="field" id="c-six" type="text" value="' + esc(it.six || '') + '"></div>' +
            '<div class="adm-field"><label>病类</label><input class="field" id="c-cat" type="text" list="cat-list" value="' + esc(it.cat || '') + '"><datalist id="cat-list">' + APP.options.caseCats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
            '<div class="adm-field"><label>形式</label><select class="field" id="c-full">' + optionsHtml([['1', '全文'], ['0', '摘要']], it.full ? '1' : '0') + '</select></div>' +
            '<div class="adm-field"><label>字数</label><input class="field" id="c-chars" type="number" min="0" value="' + esc(it.chars || 0) + '"></div>' +
            '<div class="adm-field"><label>关联方剂 <small>方名或 ID，逗号分隔</small></label><input class="field" id="c-fm" type="text" value="' + esc(formulaNames(it.formulas).join('，')) + '"></div>' +
            '<div class="adm-field span2"><label>摘要 <small>列表与搜索卡片用</small></label><textarea class="field" id="c-summary">' + esc(it.summary || '') + '</textarea></div>' +
            '<div class="adm-field span2"><label>医案正文</label><textarea class="field tall" id="c-content">' + esc(it.content || '') + '</textarea></div>' +
            '</div>';
        }
        openModal((kind === 'struct' ? '编辑结构化医案 #' : '编辑叙事医案 #') + id, body, modalFoot('保存医案'));
        bindSave(function () {
          var payload;
          if (kind === 'struct') {
            payload = { diagnosis: $('#c-diag').value, pathogenesis: $('#c-path').value, cat: $('#c-cat').value, outcome: $('#c-outcome').value, date: $('#c-date').value, patient: $('#c-patient').value, seq: $('#c-seq').value, formulas: splitList($('#c-fm').value), western: $('#c-western').value, formulaText: $('#c-formulaText').value, acupuncture: $('#c-acu').value, principle: $('#c-principle').value, result: $('#c-result').value, advice: $('#c-advice').value, comment: $('#c-comment').value };
          } else {
            payload = { title: $('#c-title').value, date: $('#c-date').value, disease: $('#c-disease').value, six: $('#c-six').value, cat: $('#c-cat').value, full: $('#c-full').value === '1', chars: +$('#c-chars').value || 0, formulas: splitList($('#c-fm').value), summary: $('#c-summary').value, content: $('#c-content').value };
            // 字数沿用资料原始统计（或管理员在「字数」栏填写的值），不按正文长度覆写
          }
          return api('PUT', '/api/admin/cases/' + kind + '/' + id, payload).then(function (res) { toast(res.message || '已保存'); closeModal(); self.load(); });
        });
      }).catch(fail);
    }
  };

  /* ============================================================
     页面：视频与片源
     ============================================================ */
  P.videos = {
    st: { book: '' },
    render: function () {
      var self = this;
      api('GET', '/api/admin/videos').then(function (d) {
        self.data = d.books;
        if (!self.st.book || !d.books.some(function (b) { return b.id === self.st.book; })) self.st.book = d.books.length ? d.books[0].id : '';
        self.paint();
      }).catch(fail);
    },
    paint: function () {
      var self = this, books = this.data || [], bk = books.filter(function (b) { return b.id === self.st.book; })[0] || books[0];
      var tabs = books.map(function (b) {
        var act = b.episodes.filter(function (e) { return e.status === 'active'; }).length;
        return '<button class="btn btn-sm ' + (bk && b.id === bk.id ? 'btn-primary' : '') + '" type="button" data-vbook="' + esc(b.id) + '">' + esc(b.name) + ' <small>' + act + '/' + b.episodes.length + '</small></button>';
      }).join(' ');
      var html = '<div class="adm-banner"><span>视频文件本身不转入本站：受版权保护的原平台视频不做下载或搬运。</span><span>已入库的是课程结构、时间轴与 19,294 条带秒级时间戳的判语；如你拥有某集合法片源，可在下方把该集改为「自有片源」并填写 mp4 / m3u8 地址，前台播放器会自动切换。</span></div>';
      html += '<div class="adm-toolbar">' + tabs + '<span class="spacer"></span>' + (bk ? '<button class="btn btn-jade" type="button" id="vd-new">＋ 新增视频集</button>' : '') + '</div>';
      if (!bk) { setContent(html + '<div class="adm-card"><div class="adm-empty">暂无课程</div></div>'); return; }
      var rows = bk.episodes.map(function (e) {
        var stTag = e.status === 'active' ? '<span class="tag tag-jade">已上架</span>' : '<span class="tag tag-gray">已下架</span>';
        var srcTag = e.source_type === 'direct' && e.video_url ? '<span class="tag tag-blue">自有片源</span>' : '<span class="tag tag-gold">B 站嵌入</span>';
        var ident = e.source_type === 'direct' && e.video_url ? '<div class="clip-1" title="' + esc(e.video_url) + '">' + esc(e.video_url) + '</div>' : '<span class="num">' + esc(e.bvid || '—') + '</span>';
        return '<tr><td class="num"><b>第 ' + pad2(e.ep) + ' 集</b></td><td>' + esc(e.label || '') + '</td><td>' + srcTag + ' ' + stTag + '</td><td>' + ident + '</td><td class="num">' + (e.count || 0) + ' 条 / ' + e.sections + ' 节</td><td class="num">' + e.sort + '</td>' +
          '<td class="ops"><button class="btn btn-sm" type="button" data-vedit="' + e.id + '">编辑</button><button class="btn btn-sm btn-ghost" type="button" data-vdel="' + e.id + '" data-ep="' + e.ep + '" data-count="' + (e.count || 0) + '">删除</button></td></tr>';
      }).join('');
      html += '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>集数</th><th>标签</th><th>片源 / 状态</th><th>视频标识 / 地址</th><th>判语 / 小节</th><th>排序</th><th>操作</th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="7"><div class="adm-empty">本课程暂无视频集，点击右上角「新增视频集」添加</div></td></tr>') + '</tbody></table></div>';
      setContent(html);
      $$('[data-vbook]').forEach(function (b) { b.onclick = function () { self.st.book = b.dataset.vbook; self.paint(); }; });
      var nb = $('#vd-new'); if (nb) nb.onclick = function () { self.openEditor(null, bk.id); };
      $$('[data-vedit]').forEach(function (b) {
        b.onclick = function () {
          var ep = null;
          bk.episodes.forEach(function (e) { if (String(e.id) === b.getAttribute('data-vedit')) ep = e; });
          self.openEditor(ep, bk.id);
        };
      });
      $$('[data-vdel]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('确定删除「' + bk.name + '」第 ' + b.dataset.ep + ' 集吗？\n\n将同时删除该集已入库的 ' + b.dataset.count + ' 条原声判语，且不可恢复。')) return;
          api('DELETE', '/api/admin/videos/' + b.dataset.vdel).then(function (r) { toast(r.message || '已删除'); self.render(); }).catch(fail);
        };
      });
    },
    openEditor: function (ep, bookId) {
      var self = this, isNew = !ep;
      var e = ep || { id: '', ep: '', label: '', bvid: '', count: 0, video_url: '', source_type: 'bilibili', status: 'active', sort: '', sections: 0 };
      var body = '<div class="adm-video-note">片源类型说明：<b>B 站嵌入</b>使用官方播放器（填 BV 号即可，不搬运视频文件）；<b>自有片源</b>用于你拥有合法权利的 mp4 / m3u8 等地址，填直链即可，前台会改用 HTML5 播放器并支持判语跳秒。请勿在此填写无授权搬运的他人视频地址。</div>' +
        '<div class="adm-form">' +
        (isNew ? '<div class="adm-field"><label>所属课程</label><select class="field" id="v-book">' + optionsHtml(APP.options.books.map(function (b) { return [b.id, b.name]; }), bookId) + '</select></div>' +
          '<div class="adm-field"><label>集数 *</label><input class="field" id="v-ep" type="number" min="1" max="9999" value="" placeholder="如 16"></div>' : '') +
        '<div class="adm-field"><label>标签</label><input class="field" id="v-label" type="text" value="' + esc(e.label || '') + '" placeholder="如 伤01"></div>' +
        '<div class="adm-field"><label>排序 <small>越小越靠前</small></label><input class="field" id="v-sort" type="number" value="' + esc(isNew ? '' : e.sort) + '" placeholder="默认按集数"></div>' +
        '<div class="adm-field"><label>片源类型</label><select class="field" id="v-source">' + optionsHtml([['bilibili', 'B 站嵌入（官方播放器）'], ['direct', '自有片源（自有地址直链）']], e.source_type) + '</select></div>' +
        '<div class="adm-field"><label>状态</label><select class="field" id="v-status">' + optionsHtml([['active', '上架（前台可见）'], ['disabled', '下架（前台隐藏）']], e.status) + '</select></div>' +
        '<div class="adm-field span2"><label>B 站 BV 号 <small>片源类型为 B 站嵌入时必填</small></label><input class="field" id="v-bvid" type="text" value="' + esc(e.bvid || '') + '" placeholder="如 BV17P84z8EPS"><div class="hint">填写的是该集对应视频的 BV 号；仅修改 BV 号不会改动已入库的判语。</div></div>' +
        '<div class="adm-field span2"><label>自有视频地址 <small>片源类型为自有片源时必填</small></label><input class="field" id="v-url" type="text" value="' + esc(e.video_url || '') + '" placeholder="https://your-cdn.example.com/videos/shanghan-01.mp4"><div class="hint">支持 http/https 直链（mp4、m3u8 等，取决于访客浏览器支持）；请确保你有权分发该视频。</div></div>' +
        '<div class="adm-field"><label>判语条数 <small>统计显示用</small></label><input class="field" id="v-count" type="number" min="0" value="' + esc(e.count || 0) + '"></div>' +
        '<div class="adm-field"><label>已入库小节 / 判语</label><input class="field" type="text" value="' + (isNew ? '新增后为 0 节 / 0 条' : (e.sections || 0) + ' 个小节（判语记录随课程数据入库）') + '" disabled></div>' +
        '</div>';
      openModal(isNew ? '新增视频集' : '编辑视频 · 第 ' + pad2(e.ep) + ' 集', body, modalFoot(isNew ? '新增' : '保存设置'));
      bindSave(function () {
        var payload = { label: $('#v-label').value.trim(), sort: $('#v-sort').value === '' ? undefined : +$('#v-sort').value, source_type: $('#v-source').value, status: $('#v-status').value, bvid: $('#v-bvid').value.trim(), video_url: $('#v-url').value.trim(), count: +$('#v-count').value || 0 };
        if (isNew) {
          payload.book_id = $('#v-book').value;
          payload.ep = +$('#v-ep').value || 0;
          if (!payload.ep) throw new Error('请填写集数');
          if (payload.sort === undefined) delete payload.sort;
          return api('POST', '/api/admin/videos', payload).then(function (res) { toast(res.message || '已新增'); closeModal(); self.st.book = payload.book_id; self.render(); });
        }
        return api('PUT', '/api/admin/videos/' + e.id, payload).then(function (res) { toast(res.message || '已保存'); closeModal(); self.render(); });
      });
    }
  };

  /* ============================================================
     页面：原声判语检索（只读）
     ============================================================ */
  P.quotes = {
    st: { q: '', book: '', ep: '', page: 1, size: 40 },
    render: function () {
      var st = this.st;
      setContent('<div class="adm-toolbar">' +
        '<select class="field" id="qt-book">' + optionsHtml(APP.options.books.map(function (b) { return [b.id, b.name]; }), st.book, '全部课程') + '</select>' +
        '<input class="field" id="qt-ep" type="number" min="1" placeholder="集数" style="width:92px;min-width:92px" value="' + esc(st.ep) + '">' +
        '<input class="field grow" id="qt-q" type="search" placeholder="检索判语原文…" value="' + esc(st.q) + '">' +
        '<button class="btn btn-primary" type="button" id="qt-search">检索</button><button class="btn btn-ghost" type="button" id="qt-reset">重置</button>' +
        '<span class="adm-total" id="qt-total"></span></div>' +
        '<div class="adm-banner">共 19,294 条逐句原声判语存于本地库，带课程、集数、秒级时间戳与所属小节。此页用于检索核对，不支持编辑（避免与条文/方剂内嵌判语快照不一致）。</div>' +
        '<div id="qt-list"></div><div id="qt-pager"></div>');
      var self = this;
      var go = function () { st.book = $('#qt-book').value; st.ep = $('#qt-ep').value.trim(); st.q = $('#qt-q').value.trim(); st.page = 1; self.load(); };
      $('#qt-search').onclick = go;
      $('#qt-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#qt-book').onchange = go;
      $('#qt-ep').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      $('#qt-reset').onclick = function () { self.st = { q: '', book: '', ep: '', page: 1, size: 40 }; self.render(); };
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      api('GET', '/api/admin/quotes?q=' + encodeURIComponent(st.q) + '&book=' + encodeURIComponent(st.book) + '&ep=' + encodeURIComponent(st.ep) + '&page=' + st.page + '&size=' + st.size).then(function (d) {
        $('#qt-total').innerHTML = '共 <b>' + d.total + '</b> 条';
        if (!d.items.length) { $('#qt-list').innerHTML = '<div class="adm-card"><div class="adm-empty">没有符合条件的判语</div></div>'; $('#qt-pager').innerHTML = ''; return; }
        var rows = d.items.map(function (q) {
          return '<tr><td class="num">' + q.id + '</td><td>' + esc(bookName(q.book_id)) + ' · 第 ' + pad2(q.ep) + ' 集</td><td class="num"><b>' + esc(q.t_hms) + '</b></td><td class="num">§' + q.sec + '</td><td><div class="clip" style="max-width:300px">' + esc(q.h2 || q.section || '') + '</div></td><td><div class="clip" style="max-width:420px;font-size:13px">' + esc(q.quote) + '</div></td></tr>';
        }).join('');
        $('#qt-list').innerHTML = '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>ID</th><th>课程 / 集</th><th>时间</th><th>小节</th><th>章节主题</th><th>判语原文</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        $('#qt-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
      }).catch(fail);
    }
  };

  /* ============================================================
     页面：账号与密码
     ============================================================ */
  P.users = {
    render: function () {
      var self = this;
      api('GET', '/api/admin/users').then(function (d) {
        var rows = d.items.map(function (u) {
          var isMe = u.id === d.me;
          return '<tr><td class="num">' + u.id + '</td><td><b>' + esc(u.username) + '</b>' + (isMe ? ' <span class="tag tag-jade">当前</span>' : '') + '</td><td>' + esc(u.role) + '</td><td class="num">' + esc(fmtTime(u.created_at)) + '</td><td class="num">' + esc(fmtTime(u.last_login)) + '</td>' +
            '<td class="ops"><button class="btn btn-sm" type="button" data-reset="' + u.id + '" data-name="' + esc(u.username) + '">重置密码</button>' + (isMe ? '' : '<button class="btn btn-sm btn-ghost" type="button" data-del="' + u.id + '" data-name="' + esc(u.username) + '">删除</button>') + '</td></tr>';
        }).join('');
        var html = '<div class="adm-grid2"><div>' +
          '<div class="adm-card"><div class="adm-card-title">管理员账号<span class="more">共 ' + d.items.length + ' 个</span></div>' +
            '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>ID</th><th>用户名</th><th>角色</th><th>创建时间</th><th>最近登录</th><th>操作</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
          '<div class="adm-card"><div class="adm-card-title">新增管理员</div>' +
            '<form id="u-add-form" class="adm-form" autocomplete="off">' +
              '<div class="adm-field"><label>用户名</label><input class="field" id="u-new-name" type="text" placeholder="3–32 位字母 / 数字 / _ . -" required></div>' +
              '<div class="adm-field"><label>初始密码</label><input class="field" id="u-new-pass" type="password" placeholder="至少 8 位" required></div>' +
              '<div class="adm-field span2"><button class="btn btn-jade" type="submit" id="u-add-btn">新增管理员</button><span class="hint" style="margin-left:10px">新账号首次登录后应自行修改密码。</span></div>' +
            '</form></div>' +
        '</div><div>' +
          '<div class="adm-card"><div class="adm-card-title">修改我的密码</div>' +
            '<form id="u-pw-form" class="adm-form" autocomplete="off">' +
              '<div class="adm-field span2"><label>当前密码</label><input class="field" id="u-cur" type="password" autocomplete="current-password" required></div>' +
              '<div class="adm-field"><label>新密码 <small>至少 8 位</small></label><input class="field" id="u-new1" type="password" autocomplete="new-password" required></div>' +
              '<div class="adm-field"><label>确认新密码</label><input class="field" id="u-new2" type="password" autocomplete="new-password" required></div>' +
              '<div class="adm-field span2"><button class="btn btn-primary" type="submit">保存新密码</button><span class="hint" style="margin-left:10px">修改后其他设备上的登录会失效。</span></div>' +
            '</form></div>' +
          '<div class="adm-card"><div class="adm-card-title">安全建议</div><div class="small" style="line-height:2;color:var(--ink-2)">· 首次登录后立即修改初始密码，并删除服务器上的 <code>ADMIN_PASSWORD.txt</code>；<br>· 上线时务必启用 HTTPS（Cookie 在 HTTPS 下自动加 Secure 标记）；<br>· 后台入口 <code>/admin</code> 建议在反向代理层限制来源 IP 或加二次验证；<br>· 不同管理员使用各自账号，便于操作日志追溯。</div></div>' +
        '</div></div>';
        setContent(html);
        $('#u-pw-form').onsubmit = function (ev) {
          ev.preventDefault();
          var cur = $('#u-cur').value, n1 = $('#u-new1').value, n2 = $('#u-new2').value;
          if (n1.length < 8) return toast('新密码至少 8 位', 'err');
          if (n1 !== n2) return toast('两次输入的新密码不一致', 'err');
          api('POST', '/api/admin/password', { current: cur, 'new': n1 }).then(function (res) {
            toast(res.message || '密码已修改'); APP.user.must_change = 0; self.render();
          }).catch(fail);
        };
        $('#u-add-form').onsubmit = function (ev) {
          ev.preventDefault();
          var name = $('#u-new-name').value.trim(), pw = $('#u-new-pass').value;
          if (pw.length < 8) return toast('初始密码至少 8 位', 'err');
          api('POST', '/api/admin/users', { username: name, password: pw, role: 'admin' }).then(function (res) { toast(res.message || '已新增'); self.render(); }).catch(fail);
        };
        $$('[data-reset]').forEach(function (b) {
          b.onclick = function () { self.openReset(+b.dataset.reset, b.dataset.name); };
        });
        $$('[data-del]').forEach(function (b) {
          b.onclick = function () {
            if (!confirm('确定删除管理员「' + b.dataset.name + '」吗？其登录会话会立即失效。')) return;
            api('DELETE', '/api/admin/users/' + b.dataset.del).then(function (res) { toast(res.message || '已删除'); self.render(); }).catch(fail);
          };
        });
      }).catch(fail);
    },
    openReset: function (uid, name) {
      var self = this;
      var body = '<div class="adm-form"><div class="adm-field span2"><label>为「' + esc(name) + '」设置新密码</label><input class="field" id="rs-pass" type="password" placeholder="至少 8 位" autocomplete="new-password"><div class="hint">重置后该账号的所有登录会话立即失效，下次登录后会被提示修改密码。' + (uid === APP.user.id ? '这是你当前登录的账号，重置后需要重新登录。' : '') + '</div></div></div>';
      openModal('重置密码 · ' + name, body, modalFoot('重置密码'));
      bindSave(function () {
        var pw = $('#rs-pass').value;
        if (pw.length < 8) throw new Error('新密码至少 8 位');
        return api('POST', '/api/admin/users/' + uid + '/reset', { password: pw }).then(function (res) {
          toast(res.message || '已重置'); closeModal();
          if (uid === APP.user.id) { setTimeout(function () { location.reload(); }, 600); } else self.render();
        });
      });
      setTimeout(function () { try { $('#rs-pass').focus(); } catch (e) { /* ignore */ } }, 30);
    }
  };

  /* ============================================================
     页面：操作日志
     ============================================================ */
  P.audit = {
    st: { page: 1, size: 30 },
    render: function () {
      var st = this.st;
      setContent('<div class="adm-card"><div class="adm-card-title">操作日志<span class="more" id="au-total"></span></div><div id="au-list"></div><div id="au-pager"></div></div>');
      var self = this;
      this.load();
    },
    goto: function (p) { this.st.page = p; this.load(); },
    load: function () {
      var st = this.st, self = this;
      api('GET', '/api/admin/audit?page=' + st.page + '&size=' + st.size).then(function (d) {
        $('#au-total').textContent = '共 ' + d.total + ' 条记录';
        if (!d.items.length) { $('#au-list').innerHTML = '<div class="adm-empty">暂无日志</div>'; $('#au-pager').innerHTML = ''; return; }
        var rows = d.items.map(function (a) {
          return '<tr><td class="num">' + esc(fmtTime(a.ts)) + '</td><td>' + esc(a.username) + '</td><td>' + actionTag(a.action) + '</td><td class="num">' + esc(a.target) + '</td><td><div class="clip">' + esc(a.detail || '') + '</div></td><td class="num">' + a.id + '</td></tr>';
        }).join('');
        $('#au-list').innerHTML = '<div class="adm-table-wrap" style="border:0;box-shadow:none;border-radius:0"><table class="adm-table"><thead><tr><th>时间</th><th>账号</th><th>类型</th><th>对象</th><th>说明</th><th>#</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        $('#au-pager').innerHTML = pagerHtml(d.total, d.page, d.size);
      }).catch(fail);
    }
  };

  /* ============================================================
     事件绑定与启动
     ============================================================ */
  function bindGlobal() {
    var content = $('#adm-content');
    content.addEventListener('click', function (e) {
      var pg = e.target.closest('[data-page]');
      if (pg && !pg.disabled && P[APP.page] && P[APP.page].goto) { P[APP.page].goto(+pg.dataset.page); return; }
      var go = e.target.closest('[data-go]');
      if (go) { location.hash = go.dataset.go; return; }
      var ex = e.target.closest('#ov-export');
      if (ex) { setTimeout(function () { toast('正在生成备份并下载…'); }, 30); return; }
    });
    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-adm-close-modal]');
      if (c) { e.preventDefault(); closeModal(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('#adm-modal').classList.contains('open')) closeModal();
    });
    $('#adm-logout').addEventListener('click', function () {
      api('POST', '/api/admin/logout').catch(function () { /* ignore */ }).then(function () { location.hash = ''; location.reload(); });
    });
    window.addEventListener('hashchange', function () { if (APP.user && APP.options) renderPage(); });
    $('#adm-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('#adm-login-btn'), err = $('#adm-login-err');
      var u = $('#adm-login-user').value.trim(), p = $('#adm-login-pass').value;
      if (!u || !p) { err.textContent = '请输入用户名和密码'; err.classList.remove('hidden'); return; }
      err.classList.add('hidden'); btn.disabled = true; btn.textContent = '登录中…';
      api('POST', '/api/admin/login', { username: u, password: p }).then(function (d) {
        APP.user = d.user; $('#adm-login-pass').value = '';
        toast('欢迎回来，' + d.user.username);
        enterApp();
      }).catch(function (ex) {
        err.textContent = ex.message || '登录失败'; err.classList.remove('hidden');
      }).then(function () { btn.disabled = false; btn.textContent = '登录后台'; });
    });
  }

  function boot() {
    bindGlobal();
    fetch('/api/admin/me', { credentials: 'same-origin', headers: { 'X-Requested-With': 'renji-admin' } }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, d: d }; });
    }).then(function (res) {
      if (res.ok && res.d && res.d.user) { APP.user = res.d.user; enterApp(); }
      else showLogin();
    }).catch(function () { showLogin(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
