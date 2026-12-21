#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
人纪经方知识库 · 自有后端服务（Python 标准库，无第三方依赖）

功能：
  · 公开站点：静态前端 + /data/*.js 数据由 SQLite（db/kb.sqlite）动态生成并缓存
  · 管理后台：/admin 单页应用 + /api/admin/* 管理接口（登录会话、内容编辑、视频管理、账号、审计、导出）
  · 健康检查：/api/health

运行：
  python3 server.py                       # 默认 0.0.0.0:8080，可用 PORT / HOST 环境变量覆盖
  python3 server.py reset-password admin  # 重置管理员密码（写入 ADMIN_PASSWORD.txt）
"""
import gzip
import hashlib
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import socket
import sqlite3
import sys
import threading
import time
import traceback
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

APP_ROOT = Path(__file__).resolve().parent
DB_PATH = APP_ROOT / 'db' / 'kb.sqlite'
WEB_DIR = APP_ROOT / 'web'
ADMIN_DIR = WEB_DIR
BACKUP_DIR = APP_ROOT / 'backups'
PW_FILE = APP_ROOT / 'ADMIN_PASSWORD.txt'

HOST = os.environ.get('HOST', '0.0.0.0')
PORT = int(os.environ.get('PORT', '8080'))
COOKIE_NAME = 'renji_sid'
SESSION_DAYS = 7
PBKDF2_ROUNDS = 200_000
SIX = ['太阳', '阳明', '少阳', '太阴', '少阴', '厥阴']
# 原书「霍乱」「阴阳易」两篇的条文在数据中带有自己的篇名标记，后台编辑时一并允许
MERIDIANS = SIX + ['霍乱', '阴阳易']
DATA_FILES = {
    'meta': ('APP_META', 'meta'),
    'formulas': ('DATA_FORMULAS', 'formulas'),
    'shanghan': ('DATA_SHANGHAN', 'shanghan'),
    'jingui': ('DATA_JINGUI', 'jingui'),
    'cases': ('DATA_CASES', 'cases'),
    'episodes': ('DATA_EPISODES', 'episodes'),
    'quotes': ('DATA_QUOTES', 'quotes'),
}
MAX_BODY = 2 * 1024 * 1024


def lan_ips():
    """探测本机局域网 IPv4（用于手机同 Wi-Fi 访问提示）。"""
    ips = []
    for target in (('10.255.255.255', 1), ('192.168.0.1', 1), ('8.8.8.8', 53)):
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(target)
            ip = s.getsockname()[0]
            if ip and not ip.startswith('127.') and ip != '0.0.0.0' and ip not in ips:
                ips.append(ip)
        except OSError:
            pass
        finally:
            s.close()
    if not ips:
        try:
            for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
                ip = info[4][0]
                if not ip.startswith('127.') and ip not in ips:
                    ips.append(ip)
        except OSError:
            pass
    return ips


def lan_urls():
    """手机 / 局域网可访问的站点根地址列表。"""
    urls = ['http://%s:%d/' % (ip, PORT) for ip in lan_ips()]
    host = socket.gethostname()
    if host.endswith('.local'):
        u = 'http://%s:%d/' % (host, PORT)
        if u not in urls:
            urls.append(u)
    return urls


DATA_CACHE = {}
DATA_CACHE_LOCK = threading.Lock()
LOGIN_FAILS = {}
LOGIN_FAILS_LOCK = threading.Lock()


# ----------------------------------------------------------------------------
# 基础工具
# ----------------------------------------------------------------------------
def now_iso():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')


def now_ts():
    return int(time.time())


def db():
    con = sqlite3.connect(str(DB_PATH), timeout=15)
    con.row_factory = sqlite3.Row
    con.execute('PRAGMA journal_mode=WAL')
    con.execute('PRAGMA busy_timeout=8000')
    return con


def meta_get(con, key, default=None):
    row = con.execute('SELECT value FROM meta WHERE key=?', (key,)).fetchone()
    if not row:
        return default
    return row['value']


def data_version(con):
    try:
        return int(meta_get(con, 'data_version', '0'))
    except (TypeError, ValueError):
        return 0


def bump_version(con):
    con.execute("INSERT INTO meta(key,value) VALUES('data_version','1') ON CONFLICT(key) DO UPDATE SET value=CAST(value AS INTEGER)+1")
    with DATA_CACHE_LOCK:
        DATA_CACHE.clear()


def audit(con, username, action, target, detail=''):
    con.execute('INSERT INTO audit_log(ts,username,action,target,detail) VALUES(?,?,?,?,?)',
                (now_iso(), username or '-', action, str(target)[:120], str(detail)[:800]))


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), PBKDF2_ROUNDS)
    return dk.hex(), salt


def verify_password(password, password_hash, salt):
    calc, _ = hash_password(password, salt)
    return hmac.compare_digest(calc, password_hash)


def jdumps(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))


def as_text(v, maxlen=20000, field='字段'):
    if v is None:
        return ''
    if not isinstance(v, str):
        raise ApiError(400, f'{field} 必须是字符串')
    v = v.strip()
    if len(v) > maxlen:
        raise ApiError(400, f'{field} 过长（上限 {maxlen} 字符）')
    return v


def as_int(v, lo=None, hi=None, field='字段', default=None):
    if v is None or v == '':
        if default is not None:
            return default
        raise ApiError(400, f'{field} 不能为空')
    if isinstance(v, bool):
        raise ApiError(400, f'{field} 必须是整数')
    try:
        n = int(v)
    except (TypeError, ValueError):
        raise ApiError(400, f'{field} 必须是整数')
    if lo is not None and n < lo:
        raise ApiError(400, f'{field} 不能小于 {lo}')
    if hi is not None and n > hi:
        raise ApiError(400, f'{field} 不能大于 {hi}')
    return n


def as_str_list(v, field='列表', max_items=100, maxlen=200):
    if v is None:
        return []
    if isinstance(v, str):
        v = [x.strip() for x in re.split(r'[,，、\n]', v) if x.strip()]
    if not isinstance(v, list):
        raise ApiError(400, f'{field} 必须是数组')
    out = []
    for x in v:
        if not isinstance(x, (str, int, float)):
            raise ApiError(400, f'{field} 元素必须是字符串')
        s = str(x).strip()
        if s:
            out.append(s[:maxlen])
    if len(out) > max_items:
        raise ApiError(400, f'{field} 最多 {max_items} 项')
    return out


def as_int_list(v, field='列表', max_items=200):
    if v is None:
        return []
    if isinstance(v, str):
        v = [x.strip() for x in re.split(r'[,，、\s]+', v) if x.strip()]
    if not isinstance(v, list):
        raise ApiError(400, f'{field} 必须是数组')
    out = []
    for x in v:
        try:
            out.append(int(x))
        except (TypeError, ValueError):
            raise ApiError(400, f'{field} 只能包含整数')
    if len(out) > max_items:
        raise ApiError(400, f'{field} 最多 {max_items} 项')
    return out


class ApiError(Exception):
    def __init__(self, status, message, code='bad_request'):
        super().__init__(message)
        self.status = status
        self.message = message
        self.code = code


# ----------------------------------------------------------------------------
# 由 SQLite 动态生成数据文件（与前端 window.* 结构一致）
# ----------------------------------------------------------------------------
def _js_file(var, obj, note):
    return ('/* ' + note + ' · 由 SQLite 动态生成 */\nwindow.' + var + ' = ' +
            json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n').encode('utf-8')


def build_data_file(con, name):
    """返回 bytes（JS 文件内容）。name ∈ DATA_FILES。"""
    if name == 'meta':
        app_meta = json.loads(meta_get(con, 'app_meta', '{}'))
        sh_rows = con.execute('SELECT chapter_id, quotes_json FROM sh_clauses').fetchall()
        jg_rows = con.execute('SELECT chapter_id, quotes_json FROM jg_clauses').fetchall()
        sh_quotes = sum(len(json.loads(r['quotes_json'] or '[]')) for r in sh_rows)
        jg_quotes = sum(len(json.loads(r['quotes_json'] or '[]')) for r in jg_rows)
        sh_with = sum(1 for r in sh_rows if r['quotes_json'] and r['quotes_json'] != '[]')
        jg_with = sum(1 for r in jg_rows if r['quotes_json'] and r['quotes_json'] != '[]')
        fm_count = con.execute('SELECT COUNT(*) c FROM formulas').fetchone()['c']
        cs_count = con.execute('SELECT COUNT(*) c FROM cases_struct').fetchone()['c']
        cn_count = con.execute('SELECT COUNT(*) c FROM cases_narr').fetchone()['c']
        q_count = con.execute('SELECT COUNT(*) c FROM quotes').fetchone()['c']
        sh_ch = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM sh_chapters ORDER BY ord')]
        jg_ch = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM jg_chapters ORDER BY ord')]
        books = []
        active_eps_total = 0
        for b in con.execute('SELECT * FROM books ORDER BY ord'):
            bm = json.loads(b['data_json'])
            act = con.execute("SELECT COUNT(*) c, COALESCE(SUM(count),0) q FROM episodes WHERE book_id=? AND status='active'", (b['id'],)).fetchone()
            active_eps_total += act['c']
            books.append({'id': b['id'], 'name': b['name'], 'short': b['short'],
                          'quoteCount': act['q'], 'episodeCount': act['c']})
        # 分类与分组：保持原始顺序，追加后台新增的类别
        cats = json.loads(meta_get(con, 'case_cats', '[]'))
        for r in con.execute('SELECT DISTINCT cat FROM cases_struct UNION SELECT DISTINCT cat FROM cases_narr'):
            if r['cat'] and r['cat'] not in cats:
                cats.append(r['cat'])
        groups_raw = json.loads(meta_get(con, 'formula_groups', '[]'))
        used_groups = [r['group_name'] for r in con.execute('SELECT group_name FROM formulas GROUP BY group_name ORDER BY MIN(ord)')]
        groups = [g for g in groups_raw if g in used_groups] + [g for g in used_groups if g and g not in groups_raw]
        app_meta['stats'] = {
            'shClauses': len(sh_rows), 'shWithQuotes': sh_with, 'shQuotes': sh_quotes,
            'shChapters': len(sh_ch), 'jgChapters': sum(1 for c in jg_ch if c.get('clauseCount', 0) > 0),
            'jgClauses': len(jg_rows), 'jgWithQuotes': jg_with, 'jgQuotes': jg_quotes,
            'formulas': fm_count, 'formulaGroups': len(groups),
            'structuredCases': cs_count, 'narrativeCases': cn_count,
            'quotes': q_count, 'episodes': active_eps_total, 'books': len(books),
        }
        app_meta['books'] = books
        app_meta['shChapters'] = sh_ch
        app_meta['caseCats'] = cats
        app_meta['formulaGroups'] = groups
        app_meta['dataVersion'] = data_version(con)
        app_meta['generatedAt'] = meta_get(con, 'imported_at', app_meta.get('generatedAt', ''))[:10]
        app_meta['updatedAt'] = now_iso() if False else meta_get(con, 'last_updated_at', app_meta.get('updatedAt', ''))
        return _js_file('APP_META', app_meta, '知识库元数据 / 统计 / 分类')

    if name == 'formulas':
        groups_raw = json.loads(meta_get(con, 'formula_groups', '[]'))
        rows = con.execute('SELECT data_json FROM formulas ORDER BY ord, id').fetchall()
        forms = [json.loads(r['data_json']) for r in rows]
        used = []
        for f in forms:
            g = f.get('group') or '其他'
            if g not in used:
                used.append(g)
        groups = [g for g in groups_raw if g in used] + [g for g in used if g not in groups_raw]
        return _js_file('DATA_FORMULAS', {'groups': groups, 'formulas': forms}, '经方集')

    if name == 'shanghan':
        chs = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM sh_chapters ORDER BY ord')]
        cls = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM sh_clauses ORDER BY n')]
        return _js_file('DATA_SHANGHAN', {'chapters': chs, 'clauses': cls}, '伤寒论')

    if name == 'jingui':
        chs = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM jg_chapters ORDER BY ord')]
        cls = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM jg_clauses ORDER BY i')]
        return _js_file('DATA_JINGUI', {'chapters': chs, 'clauses': cls}, '金匮要略')

    if name == 'cases':
        cats = json.loads(meta_get(con, 'case_cats', '[]'))
        s = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM cases_struct ORDER BY id')]
        n = [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM cases_narr ORDER BY id')]
        for c in s + n:
            if c.get('cat') and c['cat'] not in cats:
                cats.append(c['cat'])
        return _js_file('DATA_CASES', {'cats': cats, 'structured': s, 'narrative': n}, '医案库')

    if name == 'episodes':
        books = []
        for b in con.execute('SELECT * FROM books ORDER BY ord'):
            bm = json.loads(b['data_json'])
            eps = []
            for e in con.execute("SELECT * FROM episodes WHERE book_id=? AND status='active' ORDER BY sort, ep", (b['id'],)):
                ed = json.loads(e['data_json'] or '{}')
                ed['ep'] = e['ep']
                ed['label'] = e['label'] or ed.get('label', '')
                ed['bvid'] = e['bvid'] or ''
                ed['count'] = e['count'] or 0
                ed['sections'] = json.loads(e['sections_json'] or '[]')
                ed['video_url'] = e['video_url'] or ''
                ed['source_type'] = e['source_type'] or 'bilibili'
                eps.append(ed)
            bm['episodes'] = eps
            bm['episodeCount'] = len(eps)
            bm['quoteCount'] = sum(int(e.get('count') or 0) for e in eps)
            books.append(bm)
        return _js_file('DATA_EPISODES', {'books': books}, '视频课')

    if name == 'quotes':
        arr = [[r['book_id'], r['ep'], r['bvid'], r['t_hms'], r['sec'], r['section'], r['h2'], r['h3'], r['quote']]
               for r in con.execute('SELECT * FROM quotes ORDER BY id')]
        return _js_file('DATA_QUOTES', {'quotes': arr}, '原声判语')

    raise KeyError(name)


def get_data_file(name):
    """带版本缓存的取数：返回 (version, bytes, gzip_bytes)。"""
    con = db()
    try:
        ver = data_version(con)
        with DATA_CACHE_LOCK:
            hit = DATA_CACHE.get(name)
            if hit and hit[0] == ver:
                return hit
        data = build_data_file(con, name)
    finally:
        con.close()
    # 数据文件只在版本变化时生成一次，用最高压缩级别减小手机流量
    gz = gzip.compress(data, compresslevel=9)
    with DATA_CACHE_LOCK:
        DATA_CACHE[name] = (ver, data, gz)
    return ver, data, gz


def warm_data_cache():
    """启动后在后台预热全部数据文件，避免第一位访问者等待压缩。"""
    for name in DATA_FILES:
        try:
            get_data_file(name)
        except Exception:
            traceback.print_exc()


# ----------------------------------------------------------------------------
# 管理端辅助
# ----------------------------------------------------------------------------
def resolve_formula_ids(con, tokens):
    """把方名或 id 列表解析为方剂 id 列表；无法唯一匹配时报错。"""
    out = []
    for t in tokens:
        t = str(t).strip()
        if not t:
            continue
        row = con.execute('SELECT id FROM formulas WHERE id=?', (t,)).fetchone()
        if row:
            fid = row['id']
        else:
            rows = con.execute('SELECT id FROM formulas WHERE name=?', (t,)).fetchall()
            if len(rows) == 1:
                fid = rows[0]['id']
            elif len(rows) == 0:
                raise ApiError(400, f'未找到方剂「{t}」（请填写方名或方剂 ID）')
            else:
                raise ApiError(400, f'方名「{t}」对应多首方剂，请改填方剂 ID：' + '、'.join(r['id'] for r in rows))
        if fid not in out:
            out.append(fid)
    return out


def clean_components(v):
    if v is None:
        return []
    if not isinstance(v, list):
        raise ApiError(400, 'components 必须是数组')
    out = []
    for c in v:
        if not isinstance(c, dict):
            raise ApiError(400, '组成项格式错误')
        name = as_text(c.get('name'), 60, '药味')
        if not name:
            continue
        out.append({
            'name': name,
            'dosage': as_text(c.get('dosage'), 60, '剂量'),
            'role': as_text(c.get('role'), 120, '功用'),
            'clinical': as_text(c.get('clinical'), 60, '临床参考'),
        })
    if len(out) > 60:
        raise ApiError(400, '药味最多 60 项')
    return out


def clean_video_url(url):
    url = (url or '').strip()
    if not url:
        return ''
    if len(url) > 600:
        raise ApiError(400, '视频地址过长')
    if not re.match(r'^https?://[^\s<>"\']+$', url):
        raise ApiError(400, '视频地址必须以 http:// 或 https:// 开头')
    return url


def video_public_fields(row):
    return {
        'id': row['id'], 'book_id': row['book_id'], 'ep': row['ep'], 'label': row['label'],
        'bvid': row['bvid'], 'count': row['count'], 'video_url': row['video_url'] or '',
        'source_type': row['source_type'] or 'bilibili', 'status': row['status'] or 'active',
        'sort': row['sort'], 'sections': len(json.loads(row['sections_json'] or '[]')),
    }


# ----------------------------------------------------------------------------
# HTTP Handler
# ----------------------------------------------------------------------------
class Handler(BaseHTTPRequestHandler):
    server_version = 'RenjiKB/2.0'
    protocol_version = 'HTTP/1.1'

    # ---------- 基础输出 ----------
    def log_message(self, fmt, *args):
        sys.stderr.write('[%s] %s %s\n' % (time.strftime('%H:%M:%S'), self.address_string(), fmt % args))

    def _common_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        self.send_header('X-Frame-Options', 'SAMEORIGIN')

    def send_bytes(self, data, ctype, status=200, gzip_ok=True, extra=None, cache='no-cache'):
        if isinstance(data, str):
            data = data.encode('utf-8')
        accept = self.headers.get('Accept-Encoding', '')
        use_gz = gzip_ok and len(data) > 1024 and 'gzip' in accept
        body = gzip.compress(data, compresslevel=5) if use_gz else data
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        if use_gz:
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Vary', 'Accept-Encoding')
        if cache:
            self.send_header('Cache-Control', cache)
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self._common_headers()
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def send_json(self, obj, status=200, extra=None, cache='no-store'):
        self.send_bytes(json.dumps(obj, ensure_ascii=False).encode('utf-8'),
                        'application/json; charset=utf-8', status=status, gzip_ok=True, extra=extra, cache=cache)

    def send_api_error(self, status, message, code='error'):
        self.send_json({'ok': False, 'error': code, 'message': message}, status=status)

    def read_body(self):
        """在路由前把写请求的请求体完整读出，避免未消费的请求体污染 keep-alive 连接。"""
        self._raw_body = b''
        self._body_error = None
        if self.command not in ('POST', 'PUT', 'DELETE', 'PATCH'):
            return
        try:
            length = int(self.headers.get('Content-Length') or '0')
        except ValueError:
            self._body_error = ApiError(400, '请求长度非法')
            self.close_connection = True
            return
        if length < 0:
            self._body_error = ApiError(400, '请求长度非法')
            self.close_connection = True
            return
        if length > MAX_BODY:
            self._body_error = ApiError(413, '请求体过大')
            self.close_connection = True
            return
        self._raw_body = self.rfile.read(length) if length > 0 else b''

    def read_json(self):
        if getattr(self, '_body_error', None) is not None:
            raise self._body_error
        raw = getattr(self, '_raw_body', b'') or b''
        if not raw:
            return {}
        try:
            data = json.loads(raw.decode('utf-8'))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ApiError(400, '请求体不是合法 JSON')
        if not isinstance(data, dict):
            raise ApiError(400, '请求体必须是 JSON 对象')
        return data

    # ---------- 会话 ----------
    def get_session(self):
        cookie = self.headers.get('Cookie') or ''
        token = None
        for part in cookie.split(';'):
            k, _, v = part.strip().partition('=')
            if k == COOKIE_NAME:
                token = v
                break
        if not token:
            return None
        con = db()
        try:
            row = con.execute('''SELECT s.token, s.expires_at, u.id, u.username, u.role, u.must_change
                                 FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token=?''', (token,)).fetchone()
            if not row:
                return None
            if row['expires_at'] < now_iso():
                con.execute('DELETE FROM sessions WHERE token=?', (token,))
                con.commit()
                return None
            return {'token': row['token'], 'id': row['id'], 'username': row['username'],
                    'role': row['role'], 'must_change': row['must_change']}
        finally:
            con.close()

    def require_user(self):
        user = self.get_session()
        if not user:
            self.send_api_error(401, '请先登录管理后台', 'unauthorized')
            return None
        return user

    def require_mutation_guard(self):
        """管理端写操作：要求自定义头 + 同源 Origin（若浏览器携带）。"""
        if self.headers.get('X-Requested-With') != 'renji-admin':
            self.send_api_error(403, '缺少管理端请求标识', 'forbidden')
            return False
        origin = self.headers.get('Origin')
        if origin:
            host = self.headers.get('X-Forwarded-Host') or self.headers.get('Host') or ''
            o = urlparse(origin)
            if o.netloc and host and o.netloc != host:
                self.send_api_error(403, '跨站请求被拒绝', 'forbidden')
                return False
        return True

    def _cookie(self, token, max_age):
        secure = (self.headers.get('X-Forwarded-Proto', '').lower() == 'https') or os.environ.get('RENJI_SECURE_COOKIE') == '1'
        parts = [f'{COOKIE_NAME}={token}', 'Path=/', 'HttpOnly', 'SameSite=Lax', f'Max-Age={max_age}']
        if secure:
            parts.append('Secure')
        return '; '.join(parts)

    # ---------- 路由分发 ----------
    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        self._dispatch('GET')

    def do_POST(self):
        self._dispatch('POST')

    def do_PUT(self):
        self._dispatch('PUT')

    def do_DELETE(self):
        self._dispatch('DELETE')

    def do_OPTIONS(self):
        # 不提供跨域 CORS 许可：浏览器跨站预检到此为止
        self.send_response(204)
        self.send_header('Allow', 'GET, HEAD, POST, PUT, DELETE, OPTIONS')
        self.send_header('Content-Length', '0')
        self.end_headers()

    def _dispatch(self, method):
        u = urlparse(self.path)
        path = u.path
        q = parse_qs(u.query)
        self.read_body()
        try:
            # ---- 公开数据与健康检查 ----
            if method == 'GET' and path == '/api/health':
                con = db()
                try:
                    ver = data_version(con)
                    ic = meta_get(con, 'imported_at', '')
                finally:
                    con.close()
                return self.send_json({'ok': True, 'name': 'renji-kb', 'dataVersion': ver, 'importedAt': ic, 'time': now_iso(),
                                       'lanUrls': lan_urls()})
            if method in ('GET', 'HEAD') and path.startswith('/data/') and path.endswith('.js'):
                name = path[len('/data/'):-3]
                if name in DATA_FILES:
                    return self.send_data_js(name)
                return self.send_api_error(404, '数据文件不存在', 'not_found')
            if method == 'GET' and path in ('/favicon.ico',):
                self.send_response(204)
                self.end_headers()
                return

            # ---- 管理端接口 ----
            if path.startswith('/api/admin/'):
                return self._admin_api(method, path, q)

            # ---- 静态文件与页面 ----
            if method in ('GET', 'HEAD'):
                return self._serve_static(path)
            return self.send_api_error(405, '不支持的请求方法', 'method_not_allowed')
        except ApiError as e:
            return self.send_api_error(e.status, e.message, e.code)
        except BrokenPipeError:
            pass
        except Exception:
            traceback.print_exc()
            try:
                self.send_api_error(500, '服务器内部错误，请稍后重试', 'internal_error')
            except Exception:
                pass

    def send_data_js(self, name):
        """发送数据脚本：使用预压缩 gzip、强 ETag + 304，手机重复访问只做一次轻量校验。"""
        ver, data, gz = get_data_file(name)
        etag = '"d%d-%s"' % (ver, name)
        if self.headers.get('If-None-Match') == etag:
            self.send_response(304)
            self.send_header('ETag', etag)
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('Vary', 'Accept-Encoding')
            self._common_headers()
            self.end_headers()
            return
        use_gz = len(data) > 1024 and 'gzip' in (self.headers.get('Accept-Encoding') or '')
        body = gz if use_gz else data
        self.send_response(200)
        self.send_header('Content-Type', 'application/javascript; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('ETag', etag)
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Vary', 'Accept-Encoding')
        if use_gz:
            self.send_header('Content-Encoding', 'gzip')
        self._common_headers()
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def _serve_static(self, path):
        if path in ('/', '/index.html'):
            rel = 'index.html'
        elif path in ('/admin', '/admin/', '/admin.html'):
            rel = 'admin.html'
        elif path == '/manifest.webmanifest':
            rel = 'manifest.webmanifest'
        elif path.startswith('/assets/'):
            rel = path.lstrip('/')
        else:
            return self.send_api_error(404, '页面不存在', 'not_found')
        fp = (WEB_DIR / rel).resolve()
        try:
            fp.relative_to(WEB_DIR.resolve())
        except ValueError:
            return self.send_api_error(403, '禁止访问', 'forbidden')
        if not fp.is_file():
            return self.send_api_error(404, '文件不存在', 'not_found')
        data = fp.read_bytes()
        ctype = mimetypes.guess_type(str(fp))[0] or 'application/octet-stream'
        if rel == 'manifest.webmanifest':
            ctype = 'application/manifest+json'
        if ctype.startswith('text/') or ctype in ('application/javascript', 'application/json', 'application/manifest+json'):
            ctype += '; charset=utf-8'
        extra = {}
        if rel == 'admin.html':
            extra['X-Robots-Tag'] = 'noindex, nofollow'
            cache = 'no-store'
        elif rel == 'index.html':
            cache = 'no-cache'
        else:
            st = fp.stat()
            etag = '"%x-%x"' % (int(st.st_mtime), st.st_size)
            if self.headers.get('If-None-Match') == etag:
                self.send_response(304)
                self.send_header('ETag', etag)
                self.end_headers()
                return
            extra['ETag'] = etag
            cache = 'public, max-age=300'
        return self.send_bytes(data, ctype, gzip_ok=True, extra=extra, cache=cache)

    # ========================================================================
    # 管理端 API
    # ========================================================================
    def _admin_api(self, method, path, q):
        # 无需登录的接口
        if path == '/api/admin/login' and method == 'POST':
            return self.admin_login()
        if path == '/api/admin/logout' and method == 'POST':
            return self.admin_logout()
        if method in ('POST', 'PUT', 'DELETE'):
            if not self.require_mutation_guard():
                return
        user = self.require_user()
        if not user:
            return

        if method == 'GET':
            if path == '/api/admin/me':
                return self.send_json({'ok': True, 'user': user})
            if path == '/api/admin/options':
                return self.admin_options()
            if path == '/api/admin/overview':
                return self.admin_overview()
            if path == '/api/admin/shanghan':
                return self.admin_sh_list(q)
            m = re.match(r'^/api/admin/shanghan/(\d+)$', path)
            if m:
                return self.admin_sh_get(int(m.group(1)))
            if path == '/api/admin/jingui':
                return self.admin_jg_list(q)
            m = re.match(r'^/api/admin/jingui/(\d+)$', path)
            if m:
                return self.admin_jg_get(int(m.group(1)))
            if path == '/api/admin/formulas':
                return self.admin_fm_list(q)
            m = re.match(r'^/api/admin/formulas/([A-Za-z0-9_\-]+)$', path)
            if m:
                return self.admin_fm_get(m.group(1))
            if path == '/api/admin/cases':
                return self.admin_case_list(q)
            m = re.match(r'^/api/admin/cases/(struct|narr)/(\d+)$', path)
            if m:
                return self.admin_case_get(m.group(1), int(m.group(2)))
            if path == '/api/admin/videos':
                return self.admin_video_list()
            if path == '/api/admin/quotes':
                return self.admin_quote_list(q)
            if path == '/api/admin/users':
                return self.admin_user_list(user)
            if path == '/api/admin/audit':
                return self.admin_audit_list(q)
            if path == '/api/admin/export':
                return self.admin_export(user)
            return self.send_api_error(404, '接口不存在', 'not_found')

        if method == 'POST':
            if path == '/api/admin/password':
                return self.admin_change_password(user)
            if path == '/api/admin/formulas':
                return self.admin_fm_create(user)
            if path == '/api/admin/videos':
                return self.admin_video_create(user)
            if path == '/api/admin/users':
                return self.admin_user_create(user)
            m = re.match(r'^/api/admin/users/(\d+)/reset$', path)
            if m:
                return self.admin_user_reset(user, int(m.group(1)))
            return self.send_api_error(404, '接口不存在', 'not_found')

        if method == 'PUT':
            m = re.match(r'^/api/admin/shanghan/(\d+)$', path)
            if m:
                return self.admin_sh_update(user, int(m.group(1)))
            m = re.match(r'^/api/admin/jingui/(\d+)$', path)
            if m:
                return self.admin_jg_update(user, int(m.group(1)))
            m = re.match(r'^/api/admin/formulas/([A-Za-z0-9_\-]+)$', path)
            if m:
                return self.admin_fm_update(user, m.group(1))
            m = re.match(r'^/api/admin/cases/(struct|narr)/(\d+)$', path)
            if m:
                return self.admin_case_update(user, m.group(1), int(m.group(2)))
            m = re.match(r'^/api/admin/videos/(\d+)$', path)
            if m:
                return self.admin_video_update(user, int(m.group(1)))
            return self.send_api_error(404, '接口不存在', 'not_found')

        if method == 'DELETE':
            m = re.match(r'^/api/admin/formulas/([A-Za-z0-9_\-]+)$', path)
            if m:
                return self.admin_fm_delete(user, m.group(1))
            m = re.match(r'^/api/admin/cases/(struct|narr)/(\d+)$', path)
            if m:
                return self.admin_case_delete(user, m.group(1), int(m.group(2)))
            m = re.match(r'^/api/admin/videos/(\d+)$', path)
            if m:
                return self.admin_video_delete(user, int(m.group(1)))
            m = re.match(r'^/api/admin/users/(\d+)$', path)
            if m:
                return self.admin_user_delete(user, int(m.group(1)))
            return self.send_api_error(404, '接口不存在', 'not_found')

        return self.send_api_error(405, '不支持的请求方法', 'method_not_allowed')

    # ---------- 登录 / 登出 / 密码 ----------
    def _client_ip(self):
        xff = self.headers.get('X-Forwarded-For')
        if xff:
            return xff.split(',')[0].strip()
        return self.client_address[0] if self.client_address else '-'

    def admin_login(self):
        ip = self._client_ip()
        now = time.time()
        with LOGIN_FAILS_LOCK:
            arr = [t for t in LOGIN_FAILS.get(ip, []) if now - t < 600]
            LOGIN_FAILS[ip] = arr
            if len(arr) >= 8:
                return self.send_api_error(429, '尝试次数过多，请 10 分钟后再试', 'rate_limited')
        data = self.read_json()
        username = str(data.get('username') or '').strip()
        password = str(data.get('password') or '')
        if not username or not password:
            return self.send_api_error(400, '请输入用户名和密码')
        con = db()
        try:
            row = con.execute('SELECT * FROM users WHERE username=?', (username,)).fetchone()
            if not row or not verify_password(password, row['password_hash'], row['salt']):
                with LOGIN_FAILS_LOCK:
                    LOGIN_FAILS.setdefault(ip, []).append(now)
                audit(con, username[:40], 'login_failed', 'admin', 'IP ' + ip)
                con.commit()
                return self.send_api_error(401, '用户名或密码错误', 'bad_credentials')
            token = secrets.token_urlsafe(32)
            exp = (datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)).astimezone().isoformat(timespec='seconds')
            con.execute('INSERT INTO sessions(token,user_id,created_at,expires_at,ip,ua) VALUES(?,?,?,?,?,?)',
                        (token, row['id'], now_iso(), exp, ip, (self.headers.get('User-Agent') or '')[:200]))
            con.execute('UPDATE users SET last_login=? WHERE id=?', (now_iso(), row['id']))
            with LOGIN_FAILS_LOCK:
                LOGIN_FAILS.pop(ip, None)
            audit(con, row['username'], 'login', 'admin', 'IP ' + ip)
            con.commit()
            return self.send_json({'ok': True, 'user': {'id': row['id'], 'username': row['username'], 'role': row['role'], 'must_change': row['must_change']}},
                                  extra={'Set-Cookie': self._cookie(token, SESSION_DAYS * 86400)})
        finally:
            con.close()

    def admin_logout(self):
        user = self.get_session()
        con = db()
        try:
            if user:
                con.execute('DELETE FROM sessions WHERE token=?', (user['token'],))
                audit(con, user['username'], 'logout', 'admin', '')
                con.commit()
        finally:
            con.close()
        return self.send_json({'ok': True}, extra={'Set-Cookie': self._cookie('', 0)})

    def admin_change_password(self, user):
        data = self.read_json()
        current = str(data.get('current') or '')
        new = str(data.get('new') or '')
        if len(new) < 8:
            raise ApiError(400, '新密码至少 8 位')
        if len(new) > 128:
            raise ApiError(400, '新密码过长')
        con = db()
        try:
            row = con.execute('SELECT * FROM users WHERE id=?', (user['id'],)).fetchone()
            if not row or not verify_password(current, row['password_hash'], row['salt']):
                raise ApiError(400, '当前密码不正确')
            ph, salt = hash_password(new)
            con.execute('UPDATE users SET password_hash=?, salt=?, must_change=0 WHERE id=?', (ph, salt, user['id']))
            con.execute('DELETE FROM sessions WHERE user_id=? AND token<>?', (user['id'], user['token']))
            audit(con, user['username'], 'password_change', f"user:{user['id']}", '修改了自己的密码')
            con.commit()
            return self.send_json({'ok': True, 'message': '密码已修改'})
        finally:
            con.close()

    # ---------- 选项 / 概览 / 日志 ----------
    def admin_options(self):
        con = db()
        try:
            out = {
                'books': [{'id': r['id'], 'name': r['name'], 'short': r['short']} for r in con.execute('SELECT * FROM books ORDER BY ord')],
                'shChapters': [{'id': r['id'], 'name': c.get('name', r['id']), 'meridian': c.get('meridian', '')}
                               for r in con.execute('SELECT * FROM sh_chapters ORDER BY ord') for c in [json.loads(r['data_json'])]],
                'jgChapters': [{'id': r['id'], 'name': c.get('short') or c.get('name', r['id']), 'full': c.get('name', '')}
                               for r in con.execute('SELECT * FROM jg_chapters ORDER BY ord') for c in [json.loads(r['data_json'])]],
                'formulaGroups': json.loads(meta_get(con, 'formula_groups', '[]')),
                'formulas': [{'id': r['id'], 'name': r['name']} for r in con.execute('SELECT id,name FROM formulas ORDER BY ord')],
                'caseCats': json.loads(meta_get(con, 'case_cats', '[]')),
                'six': MERIDIANS,
            }
            used = [r['group_name'] for r in con.execute('SELECT DISTINCT group_name FROM formulas')]
            out['formulaGroups'] = [g for g in out['formulaGroups'] if g in used] + [g for g in used if g and g not in out['formulaGroups']]
            return self.send_json({'ok': True, 'options': out})
        finally:
            con.close()

    def admin_overview(self):
        con = db()
        try:
            counts = {
                'shClauses': con.execute('SELECT COUNT(*) c FROM sh_clauses').fetchone()['c'],
                'jgClauses': con.execute('SELECT COUNT(*) c FROM jg_clauses').fetchone()['c'],
                'formulas': con.execute('SELECT COUNT(*) c FROM formulas').fetchone()['c'],
                'casesStruct': con.execute('SELECT COUNT(*) c FROM cases_struct').fetchone()['c'],
                'casesNarr': con.execute('SELECT COUNT(*) c FROM cases_narr').fetchone()['c'],
                'episodes': con.execute('SELECT COUNT(*) c FROM episodes').fetchone()['c'],
                'episodesActive': con.execute("SELECT COUNT(*) c FROM episodes WHERE status='active'").fetchone()['c'],
                'episodesDirect': con.execute("SELECT COUNT(*) c FROM episodes WHERE source_type='direct' AND video_url<>''").fetchone()['c'],
                'quotes': con.execute('SELECT COUNT(*) c FROM quotes').fetchone()['c'],
                'users': con.execute('SELECT COUNT(*) c FROM users').fetchone()['c'],
            }
            db_size = DB_PATH.stat().st_size if DB_PATH.exists() else 0
            logs = [dict(r) for r in con.execute('SELECT * FROM audit_log ORDER BY id DESC LIMIT 8')]
            recent = {
                'formulas': [dict(r) for r in con.execute("SELECT id,name,group_name FROM formulas ORDER BY rowid DESC LIMIT 5")],
                'videos': [video_public_fields(r) for r in con.execute('SELECT * FROM episodes ORDER BY id DESC LIMIT 5')],
            }
            return self.send_json({'ok': True, 'counts': counts, 'dbSize': db_size, 'dbPath': str(DB_PATH.relative_to(APP_ROOT)),
                                   'dataVersion': data_version(con), 'importedAt': meta_get(con, 'imported_at', ''),
                                   'lastUpdatedAt': meta_get(con, 'last_updated_at', ''), 'recentAudit': logs, 'recent': recent,
                                   'lanUrls': lan_urls()})
        finally:
            con.close()

    def admin_audit_list(self, q):
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['30'])[0] or 30)))
        con = db()
        try:
            total = con.execute('SELECT COUNT(*) c FROM audit_log').fetchone()['c']
            rows = con.execute('SELECT * FROM audit_log ORDER BY id DESC LIMIT ? OFFSET ?', (size, (page - 1) * size)).fetchall()
            return self.send_json({'ok': True, 'total': total, 'page': page, 'size': size, 'items': [dict(r) for r in rows]})
        finally:
            con.close()

    # ---------- 伤寒论 ----------
    def admin_sh_list(self, q):
        kw = (q.get('q') or [''])[0].strip()
        chapter = (q.get('chapter') or [''])[0].strip()
        meridian = (q.get('meridian') or [''])[0].strip()
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['20'])[0] or 20)))
        where, args = [], []
        if kw:
            where.append('(text LIKE ? OR explanation LIKE ? OR CAST(n AS TEXT)=?)')
            args += ['%' + kw + '%', '%' + kw + '%', kw]
        if chapter:
            where.append('chapter_id=?'); args.append(chapter)
        if meridian:
            where.append('meridian=?'); args.append(meridian)
        w = (' WHERE ' + ' AND '.join(where)) if where else ''
        con = db()
        try:
            total = con.execute('SELECT COUNT(*) c FROM sh_clauses' + w, args).fetchone()['c']
            rows = con.execute('SELECT n,chapter_id,meridian,text,explanation,formulas_json,quotes_json FROM sh_clauses' + w + ' ORDER BY n LIMIT ? OFFSET ?',
                               args + [size, (page - 1) * size]).fetchall()
            items = []
            for r in rows:
                items.append({'n': r['n'], 'chapterId': r['chapter_id'], 'meridian': r['meridian'],
                              'text': r['text'], 'explanationLen': len(r['explanation'] or ''),
                              'formulas': json.loads(r['formulas_json'] or '[]'),
                              'quoteCount': len(json.loads(r['quotes_json'] or '[]'))})
            return self.send_json({'ok': True, 'total': total, 'page': page, 'size': size, 'items': items})
        finally:
            con.close()

    def admin_sh_get(self, n):
        con = db()
        try:
            r = con.execute('SELECT * FROM sh_clauses WHERE n=?', (n,)).fetchone()
            if not r:
                raise ApiError(404, '条文不存在', 'not_found')
            d = json.loads(r['data_json'])
            return self.send_json({'ok': True, 'item': d})
        finally:
            con.close()

    def admin_sh_update(self, user, n):
        data = self.read_json()
        con = db()
        try:
            r = con.execute('SELECT * FROM sh_clauses WHERE n=?', (n,)).fetchone()
            if not r:
                raise ApiError(404, '条文不存在', 'not_found')
            d = json.loads(r['data_json'])
            if 'text' in data:
                d['text'] = as_text(data['text'], 5000, '原文')
                if not d['text']:
                    raise ApiError(400, '原文不能为空')
            if 'explanation' in data:
                d['explanation'] = as_text(data['explanation'], 60000, '倪师解读')
            if 'meridian' in data:
                m = as_text(data['meridian'], 10, '六经')
                if m not in MERIDIANS:
                    raise ApiError(400, '六经取值只能是：' + '、'.join(MERIDIANS))
                d['meridian'] = m
            if 'chapterId' in data:
                cid = as_text(data['chapterId'], 40, '篇章')
                if not con.execute('SELECT 1 FROM sh_chapters WHERE id=?', (cid,)).fetchone():
                    raise ApiError(400, '篇章不存在')
                d['chapterId'] = cid
            if 'formulas' in data:
                d['formulas'] = resolve_formula_ids(con, as_str_list(data['formulas'], '关联方剂', 30, 80))
            con.execute('UPDATE sh_clauses SET chapter_id=?, meridian=?, text=?, explanation=?, formulas_json=?, data_json=? WHERE n=?',
                        (d.get('chapterId', ''), d.get('meridian', ''), d.get('text', ''), d.get('explanation', ''),
                         jdumps(d.get('formulas', [])), jdumps(d), n))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'update', f'shanghan:{n}', '修改伤寒条文：' + '、'.join(sorted(data.keys())))
            con.commit()
            return self.send_json({'ok': True, 'item': d, 'message': f'第 {n} 条已保存'})
        finally:
            con.close()

    # ---------- 金匮要略 ----------
    def admin_jg_list(self, q):
        kw = (q.get('q') or [''])[0].strip()
        chapter = (q.get('chapter') or [''])[0].strip()
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['20'])[0] or 20)))
        where, args = [], []
        if kw:
            where.append('(text LIKE ? OR explanation LIKE ? OR CAST(i AS TEXT)=?)')
            args += ['%' + kw + '%', '%' + kw + '%', kw]
        if chapter:
            where.append('chapter_id=?'); args.append(chapter)
        w = (' WHERE ' + ' AND '.join(where)) if where else ''
        con = db()
        try:
            total = con.execute('SELECT COUNT(*) c FROM jg_clauses' + w, args).fetchone()['c']
            rows = con.execute('SELECT i,chapter_id,seq,text,explanation,formulas_json,quotes_json FROM jg_clauses' + w + ' ORDER BY i LIMIT ? OFFSET ?',
                               args + [size, (page - 1) * size]).fetchall()
            items = [{'i': r['i'], 'chapterId': r['chapter_id'], 'seq': r['seq'], 'text': r['text'],
                      'explanationLen': len(r['explanation'] or ''), 'formulas': json.loads(r['formulas_json'] or '[]'),
                      'quoteCount': len(json.loads(r['quotes_json'] or '[]'))} for r in rows]
            return self.send_json({'ok': True, 'total': total, 'page': page, 'size': size, 'items': items})
        finally:
            con.close()

    def admin_jg_get(self, i):
        con = db()
        try:
            r = con.execute('SELECT * FROM jg_clauses WHERE i=?', (i,)).fetchone()
            if not r:
                raise ApiError(404, '条文不存在', 'not_found')
            return self.send_json({'ok': True, 'item': json.loads(r['data_json'])})
        finally:
            con.close()

    def admin_jg_update(self, user, i):
        data = self.read_json()
        con = db()
        try:
            r = con.execute('SELECT * FROM jg_clauses WHERE i=?', (i,)).fetchone()
            if not r:
                raise ApiError(404, '条文不存在', 'not_found')
            d = json.loads(r['data_json'])
            if 'text' in data:
                d['text'] = as_text(data['text'], 8000, '原文')
                if not d['text']:
                    raise ApiError(400, '原文不能为空')
            if 'explanation' in data:
                d['explanation'] = as_text(data['explanation'], 60000, '倪师解读')
            if 'formulas' in data:
                d['formulas'] = resolve_formula_ids(con, as_str_list(data['formulas'], '关联方剂', 30, 80))
            con.execute('UPDATE jg_clauses SET text=?, explanation=?, formulas_json=?, data_json=? WHERE i=?',
                        (d.get('text', ''), d.get('explanation', ''), jdumps(d.get('formulas', [])), jdumps(d), i))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'update', f'jingui:{i}', '修改金匮条文：' + '、'.join(sorted(data.keys())))
            con.commit()
            return self.send_json({'ok': True, 'item': d, 'message': f'金匮条目 {i} 已保存'})
        finally:
            con.close()

    # ---------- 经方 ----------
    def admin_fm_list(self, q):
        kw = (q.get('q') or [''])[0].strip()
        group = (q.get('group') or [''])[0].strip()
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['30'])[0] or 30)))
        where, args = [], []
        if kw:
            where.append('(name LIKE ? OR indication LIKE ? OR id LIKE ? OR data_json LIKE ?)')
            args += ['%' + kw + '%'] * 4
        if group:
            where.append('group_name=?'); args.append(group)
        w = (' WHERE ' + ' AND '.join(where)) if where else ''
        con = db()
        try:
            total = con.execute('SELECT COUNT(*) c FROM formulas' + w, args).fetchone()['c']
            rows = con.execute('SELECT id,name,group_name,meridian,indication FROM formulas' + w + ' ORDER BY ord, id LIMIT ? OFFSET ?',
                               args + [size, (page - 1) * size]).fetchall()
            items = [{'id': r['id'], 'name': r['name'], 'group': r['group_name'], 'meridian': r['meridian'],
                      'indication': (r['indication'] or '')[:120]} for r in rows]
            return self.send_json({'ok': True, 'total': total, 'page': page, 'size': size, 'items': items})
        finally:
            con.close()

    def admin_fm_get(self, fid):
        con = db()
        try:
            r = con.execute('SELECT * FROM formulas WHERE id=?', (fid,)).fetchone()
            if not r:
                raise ApiError(404, '方剂不存在', 'not_found')
            return self.send_json({'ok': True, 'item': json.loads(r['data_json'])})
        finally:
            con.close()

    def _fm_apply(self, d, data):
        """把提交字段合并进方剂对象并做校验。"""
        if 'name' in data:
            name = as_text(data['name'], 60, '方名')
            if not name:
                raise ApiError(400, '方名不能为空')
            d['name'] = name
        for key, label, maxlen in [('alias', '别名', 120), ('meridian', '六经', 30), ('category', '原始类别', 60),
                                   ('group', '方剂分类', 30), ('indication', '主治', 4000), ('contraindication', '禁忌', 4000),
                                   ('dosage', '用法用量', 4000), ('preparation', '煎服法', 4000), ('explanation', '方解', 30000)]:
            if key in data:
                d[key] = as_text(data[key], maxlen, label)
        if not d.get('group'):
            d['group'] = '其他'
        if 'keywords' in data:
            d['keywords'] = as_str_list(data['keywords'], '关键词', 40, 40)
        if 'components' in data:
            d['components'] = clean_components(data['components'])
        if 'shLinks' in data:
            d['shLinks'] = as_int_list(data['shLinks'], '伤寒条文链接', 400)
        if 'jgLinks' in data:
            d['jgLinks'] = as_int_list(data['jgLinks'], '金匮条文链接', 500)
        d.setdefault('alias', ''); d.setdefault('meridian', ''); d.setdefault('category', d.get('group', '其他'))
        d.setdefault('components', []); d.setdefault('indication', ''); d.setdefault('contraindication', '')
        d.setdefault('dosage', ''); d.setdefault('preparation', ''); d.setdefault('explanation', '')
        d.setdefault('keywords', []); d.setdefault('shLinks', []); d.setdefault('jgLinks', [])
        d.setdefault('caseCount', 0)
        if not isinstance(d.get('caseCount'), int):
            d['caseCount'] = 0
        return d

    def admin_fm_create(self, user):
        data = self.read_json()
        con = db()
        try:
            fid = as_text(data.get('id'), 48, '方剂 ID')
            if fid:
                if not re.match(r'^[A-Za-z0-9_\-]{2,48}$', fid):
                    raise ApiError(400, '方剂 ID 只能由字母、数字、下划线、连字符组成（2–48 位）')
                if con.execute('SELECT 1 FROM formulas WHERE id=?', (fid,)).fetchone():
                    raise ApiError(409, '该方剂 ID 已存在')
            else:
                fid = 'kb_' + secrets.token_hex(4)
                while con.execute('SELECT 1 FROM formulas WHERE id=?', (fid,)).fetchone():
                    fid = 'kb_' + secrets.token_hex(4)
            if not str(data.get('name') or '').strip():
                raise ApiError(400, '方名不能为空')
            d = self._fm_apply({'id': fid}, data)
            ordv = con.execute('SELECT COALESCE(MAX(ord),0)+1 m FROM formulas').fetchone()['m']
            con.execute('INSERT INTO formulas(id,ord,name,group_name,meridian,indication,data_json) VALUES(?,?,?,?,?,?,?)',
                        (fid, ordv, d['name'], d['group'], d['meridian'], d['indication'], jdumps(d)))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'create', f'formula:{fid}', '新增方剂：' + d['name'])
            con.commit()
            return self.send_json({'ok': True, 'item': d, 'message': '已新增方剂「' + d['name'] + '」'}, status=201)
        finally:
            con.close()

    def admin_fm_update(self, user, fid):
        data = self.read_json()
        con = db()
        try:
            r = con.execute('SELECT * FROM formulas WHERE id=?', (fid,)).fetchone()
            if not r:
                raise ApiError(404, '方剂不存在', 'not_found')
            d = self._fm_apply(json.loads(r['data_json']), data)
            con.execute('UPDATE formulas SET name=?, group_name=?, meridian=?, indication=?, data_json=? WHERE id=?',
                        (d['name'], d['group'], d['meridian'], d['indication'], jdumps(d), fid))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'update', f'formula:{fid}', '修改方剂：' + d['name'] + '（' + '、'.join(sorted(data.keys())) + '）')
            con.commit()
            return self.send_json({'ok': True, 'item': d, 'message': '方剂「' + d['name'] + '」已保存'})
        finally:
            con.close()

    def admin_fm_delete(self, user, fid):
        con = db()
        try:
            r = con.execute('SELECT name FROM formulas WHERE id=?', (fid,)).fetchone()
            if not r:
                raise ApiError(404, '方剂不存在', 'not_found')
            con.execute('DELETE FROM formulas WHERE id=?', (fid,))
            bump_version(con)
            audit(con, user['username'], 'delete', f'formula:{fid}', '删除方剂：' + r['name'])
            con.commit()
            return self.send_json({'ok': True, 'message': '已删除方剂「' + r['name'] + '」；条文中的方名链接将自动跳过该方。'})
        finally:
            con.close()

    # ---------- 医案 ----------
    def admin_case_list(self, q):
        tab = 'narr' if (q.get('tab') or ['struct'])[0] == 'narr' else 'struct'
        kw = (q.get('q') or [''])[0].strip()
        cat = (q.get('cat') or [''])[0].strip()
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['20'])[0] or 20)))
        where, args = [], []
        if tab == 'struct':
            table, idcol, textcol = 'cases_struct', 'id', 'diagnosis'
        else:
            table, idcol, textcol = 'cases_narr', 'id', 'title'
        if cat:
            where.append('cat=?'); args.append(cat)
        if kw:
            where.append('(CAST(id AS TEXT)=? OR data_json LIKE ?)')
            args += [kw, '%' + kw + '%']
        w = (' WHERE ' + ' AND '.join(where)) if where else ''
        con = db()
        try:
            total = con.execute(f'SELECT COUNT(*) c FROM {table}' + w, args).fetchone()['c']
            rows = con.execute(f'SELECT {idcol} AS id, cat, data_json FROM {table}' + w + ' ORDER BY id LIMIT ? OFFSET ?',
                               args + [size, (page - 1) * size]).fetchall()
            items = []
            for r in rows:
                d = json.loads(r['data_json'])
                if tab == 'struct':
                    items.append({'id': r['id'], 'cat': r['cat'], 'diagnosis': d.get('diagnosis', ''),
                                  'date': d.get('date', ''), 'outcome': d.get('outcome', ''),
                                  'formulaText': (d.get('formulaText') or '')[:100], 'formulaCount': len(d.get('formulas', []))})
                else:
                    items.append({'id': r['id'], 'cat': r['cat'], 'title': d.get('title', ''), 'date': d.get('date', ''),
                                  'disease': d.get('disease', ''), 'full': bool(d.get('full')), 'chars': d.get('chars', 0),
                                  'formulaCount': len(d.get('formulas', []))})
            return self.send_json({'ok': True, 'tab': tab, 'total': total, 'page': page, 'size': size, 'items': items})
        finally:
            con.close()

    def admin_case_get(self, kind, cid):
        table = 'cases_struct' if kind == 'struct' else 'cases_narr'
        con = db()
        try:
            r = con.execute(f'SELECT data_json FROM {table} WHERE id=?', (cid,)).fetchone()
            if not r:
                raise ApiError(404, '医案不存在', 'not_found')
            return self.send_json({'ok': True, 'item': json.loads(r['data_json'])})
        finally:
            con.close()

    def admin_case_update(self, user, kind, cid):
        data = self.read_json()
        table = 'cases_struct' if kind == 'struct' else 'cases_narr'
        con = db()
        try:
            r = con.execute(f'SELECT * FROM {table} WHERE id=?', (cid,)).fetchone()
            if not r:
                raise ApiError(404, '医案不存在', 'not_found')
            d = json.loads(r['data_json'])
            if kind == 'struct':
                for key, label, maxlen in [('date', '日期', 60), ('patient', '患者信息', 200), ('diagnosis', '诊断', 500),
                                           ('pathogenesis', '病机', 4000), ('western', '西医背景', 6000),
                                           ('formulaText', '方药', 6000), ('acupuncture', '针灸', 4000),
                                           ('principle', '治则', 2000), ('result', '结果', 3000),
                                           ('advice', '医嘱', 3000), ('comment', '按语', 3000), ('cat', '病类', 30),
                                           ('outcome', '疗效判定', 20)]:
                    if key in data:
                        d[key] = as_text(data[key], maxlen, label)
                if 'seq' in data:
                    d['seq'] = as_text(data['seq'], 20, '序号')
                if not d.get('cat'):
                    d['cat'] = '其他'
                if d.get('outcome') not in ('good', 'unknown', 'bad', 'neutral'):
                    # 兼容原表未知值：统一落到 unknown
                    d['outcome'] = d.get('outcome') if d.get('outcome') in ('good', 'unknown', 'bad', 'neutral') else 'unknown'
                if 'formulas' in data:
                    d['formulas'] = resolve_formula_ids(con, as_str_list(data['formulas'], '关联方剂', 20, 80))
                con.execute('UPDATE cases_struct SET cat=?, diagnosis=?, formulas_json=?, data_json=? WHERE id=?',
                            (d.get('cat', '其他'), d.get('diagnosis', ''), jdumps(d.get('formulas', [])), jdumps(d), cid))
            else:
                for key, label, maxlen in [('title', '标题', 200), ('date', '日期', 60), ('disease', '疾病', 120),
                                           ('six', '六经', 40), ('summary', '摘要', 3000), ('content', '正文', 80000),
                                           ('cat', '病类', 30)]:
                    if key in data:
                        d[key] = as_text(data[key], maxlen, label)
                if 'chars' in data:
                    d['chars'] = as_int(data['chars'], 0, 10_000_000, '字数')
                if 'full' in data:
                    d['full'] = bool(data['full'])
                if not d.get('cat'):
                    d['cat'] = '其他'
                if 'formulas' in data:
                    d['formulas'] = resolve_formula_ids(con, as_str_list(data['formulas'], '关联方剂', 20, 80))
                con.execute('UPDATE cases_narr SET cat=?, title=?, formulas_json=?, data_json=? WHERE id=?',
                            (d.get('cat', '其他'), d.get('title', ''), jdumps(d.get('formulas', [])), jdumps(d), cid))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'update', f'case-{kind}:{cid}', '修改医案：' + '、'.join(sorted(data.keys())))
            con.commit()
            return self.send_json({'ok': True, 'item': d, 'message': f'医案 #{cid} 已保存'})
        finally:
            con.close()

    def admin_case_delete(self, user, kind, cid):
        table = 'cases_struct' if kind == 'struct' else 'cases_narr'
        con = db()
        try:
            r = con.execute(f'SELECT data_json FROM {table} WHERE id=?', (cid,)).fetchone()
            if not r:
                raise ApiError(404, '医案不存在', 'not_found')
            d = json.loads(r['data_json'])
            con.execute(f'DELETE FROM {table} WHERE id=?', (cid,))
            bump_version(con)
            label = d.get('diagnosis') or d.get('title') or ('#' + str(cid))
            audit(con, user['username'], 'delete', f'case-{kind}:{cid}', '删除医案：' + str(label)[:80])
            con.commit()
            return self.send_json({'ok': True, 'message': f'已删除医案 #{cid}'})
        finally:
            con.close()

    # ---------- 视频课 ----------
    def admin_video_list(self):
        con = db()
        try:
            books = []
            for b in con.execute('SELECT * FROM books ORDER BY ord'):
                bm = json.loads(b['data_json'])
                eps = [video_public_fields(e) for e in con.execute('SELECT * FROM episodes WHERE book_id=? ORDER BY sort, ep', (b['id'],))]
                books.append({'id': b['id'], 'name': b['name'], 'short': b['short'], 'episodes': eps})
            return self.send_json({'ok': True, 'books': books})
        finally:
            con.close()

    def _ep_validate(self, data, cur=None, creating=False):
        """校验视频集字段，返回更新后的列字典。"""
        out = {}
        if creating:
            book_id = as_text(data.get('book_id'), 40, '所属课程')
            if not book_id:
                book = con_placeholder = None
            out['book_id'] = book_id
            out['ep'] = as_int(data.get('ep'), 1, 9999, '集数')
            ep = out['ep']
            label = as_text(data.get('label'), 40, '标签') or f'{ep:02d}'
            out['label'] = label
            out['sort'] = as_int(data.get('sort'), 0, 99999, '排序', default=ep)
        else:
            out['sort'] = as_int(data.get('sort'), 0, 99999, '排序', default=cur['sort'])
            out['label'] = as_text(data.get('label'), 40, '标签') if 'label' in data else cur['label']
            out['count'] = as_int(data.get('count'), 0, 100000, '判语条数', default=cur['count']) if 'count' in data else cur['count']
            out['bvid'] = as_text(data.get('bvid'), 40, 'B 站 BV 号') if 'bvid' in data else cur['bvid']
            out['video_url'] = clean_video_url(data.get('video_url')) if 'video_url' in data else (cur['video_url'] or '')
            out['source_type'] = as_text(data.get('source_type'), 10, '片源类型') if 'source_type' in data else (cur['source_type'] or 'bilibili')
            out['status'] = as_text(data.get('status'), 10, '状态') if 'status' in data else (cur['status'] or 'active')
        if creating:
            out['bvid'] = as_text(data.get('bvid'), 40, 'B 站 BV 号')
            out['count'] = as_int(data.get('count'), 0, 100000, '判语条数', default=0)
            out['video_url'] = clean_video_url(data.get('video_url'))
            out['source_type'] = as_text(data.get('source_type'), 10, '片源类型') or 'bilibili'
            out['status'] = as_text(data.get('status'), 10, '状态') or 'active'
        if out['source_type'] not in ('bilibili', 'direct'):
            raise ApiError(400, '片源类型只能是 bilibili（B 站嵌入）或 direct（自有视频地址）')
        if out['status'] not in ('active', 'disabled'):
            raise ApiError(400, '状态只能是 active（上架）或 disabled（下架）')
        if out['source_type'] == 'direct' and not out['video_url']:
            raise ApiError(400, '自有片源必须填写视频地址')
        if out['source_type'] == 'bilibili' and not re.match(r'^BV[0-9A-Za-z]{6,20}$', out['bvid'] or ''):
            raise ApiError(400, 'B 站片源需填写合法的 BV 号（BV 开头）')
        if not out['label']:
            raise ApiError(400, '标签不能为空')
        return out

    def admin_video_create(self, user):
        data = self.read_json()
        con = db()
        try:
            v = self._ep_validate(data, creating=True)
            if not con.execute('SELECT 1 FROM books WHERE id=?', (v['book_id'],)).fetchone():
                raise ApiError(400, '所属课程不存在')
            if con.execute('SELECT 1 FROM episodes WHERE book_id=? AND ep=?', (v['book_id'], v['ep'])).fetchone():
                raise ApiError(409, '该课程下已存在同一集数')
            djson = {'ep': v['ep'], 'label': v['label'], 'bvid': v['bvid'], 'count': v['count'], 'sections': []}
            cur = con.execute('INSERT INTO episodes(book_id,ep,label,bvid,count,sections_json,video_url,source_type,status,sort,data_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                              (v['book_id'], v['ep'], v['label'], v['bvid'], v['count'], '[]', v['video_url'], v['source_type'], v['status'], v['sort'], jdumps(djson)))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'create', f"video:{cur.lastrowid}", f"新增视频：{v['book_id']} 第 {v['ep']} 集 {v['label']}")
            con.commit()
            row = con.execute('SELECT * FROM episodes WHERE id=?', (cur.lastrowid,)).fetchone()
            return self.send_json({'ok': True, 'item': video_public_fields(row), 'message': '已新增视频集'}, status=201)
        finally:
            con.close()

    def admin_video_update(self, user, vid):
        data = self.read_json()
        con = db()
        try:
            cur = con.execute('SELECT * FROM episodes WHERE id=?', (vid,)).fetchone()
            if not cur:
                raise ApiError(404, '视频集不存在', 'not_found')
            v = self._ep_validate(data, cur=cur)
            djson = json.loads(cur['data_json'] or '{}')
            djson.update({'ep': cur['ep'], 'label': v['label'], 'bvid': v['bvid'], 'count': v['count']})
            con.execute('UPDATE episodes SET label=?, bvid=?, count=?, video_url=?, source_type=?, status=?, sort=?, data_json=? WHERE id=?',
                        (v['label'], v['bvid'], v['count'], v['video_url'], v['source_type'], v['status'], v['sort'], jdumps(djson), vid))
            bump_version(con)
            con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('last_updated_at',?)", (now_iso(),))
            audit(con, user['username'], 'update', f'video:{vid}',
                  f"修改视频：{cur['book_id']} 第 {cur['ep']} 集 → 片源 {v['source_type']} / {v['status']}" + (f" / {v['video_url'][:80]}" if v['video_url'] else ''))
            con.commit()
            row = con.execute('SELECT * FROM episodes WHERE id=?', (vid,)).fetchone()
            return self.send_json({'ok': True, 'item': video_public_fields(row), 'message': '视频设置已保存'})
        finally:
            con.close()

    def admin_video_delete(self, user, vid):
        con = db()
        try:
            cur = con.execute('SELECT * FROM episodes WHERE id=?', (vid,)).fetchone()
            if not cur:
                raise ApiError(404, '视频集不存在', 'not_found')
            del_quotes = con.execute('DELETE FROM quotes WHERE book_id=? AND ep=?', (cur['book_id'], cur['ep'])).rowcount
            con.execute('DELETE FROM episodes WHERE id=?', (vid,))
            bump_version(con)
            audit(con, user['username'], 'delete', f'video:{vid}', f"删除视频：{cur['book_id']} 第 {cur['ep']} 集 {cur['label']}（连同 {del_quotes} 条原声判语）")
            con.commit()
            return self.send_json({'ok': True, 'message': f'已删除该集及其 {del_quotes} 条原声判语'})
        finally:
            con.close()

    # ---------- 原声判语（只读检索） ----------
    def admin_quote_list(self, q):
        kw = (q.get('q') or [''])[0].strip()
        book = (q.get('book') or [''])[0].strip()
        ep = (q.get('ep') or [''])[0].strip()
        page = max(1, int((q.get('page') or ['1'])[0] or 1))
        size = min(100, max(10, int((q.get('size') or ['40'])[0] or 40)))
        where, args = [], []
        if kw:
            where.append('quote LIKE ?'); args.append('%' + kw + '%')
        if book:
            where.append('book_id=?'); args.append(book)
        if ep:
            try:
                where.append('ep=?'); args.append(int(ep))
            except ValueError:
                raise ApiError(400, '集数必须是整数')
        w = (' WHERE ' + ' AND '.join(where)) if where else ''
        con = db()
        try:
            total = con.execute('SELECT COUNT(*) c FROM quotes' + w, args).fetchone()['c']
            rows = con.execute('SELECT * FROM quotes' + w + ' ORDER BY id LIMIT ? OFFSET ?', args + [size, (page - 1) * size]).fetchall()
            return self.send_json({'ok': True, 'total': total, 'page': page, 'size': size, 'items': [dict(r) for r in rows]})
        finally:
            con.close()

    # ---------- 用户 ----------
    def admin_user_list(self, user):
        con = db()
        try:
            rows = con.execute('SELECT id, username, role, created_at, last_login, must_change FROM users ORDER BY id').fetchall()
            return self.send_json({'ok': True, 'items': [dict(r) for r in rows], 'me': user['id']})
        finally:
            con.close()

    def admin_user_create(self, user):
        data = self.read_json()
        username = as_text(data.get('username'), 32, '用户名')
        password = str(data.get('password') or '')
        role = as_text(data.get('role'), 20, '角色') or 'admin'
        if not re.match(r'^[A-Za-z0-9_.\-]{3,32}$', username):
            raise ApiError(400, '用户名只能由字母、数字、下划线、点、连字符组成（3–32 位）')
        if len(password) < 8:
            raise ApiError(400, '密码至少 8 位')
        if role not in ('admin',):
            raise ApiError(400, '角色仅支持 admin')
        con = db()
        try:
            if con.execute('SELECT 1 FROM users WHERE username=?', (username,)).fetchone():
                raise ApiError(409, '用户名已存在')
            ph, salt = hash_password(password)
            cur = con.execute('INSERT INTO users(username,password_hash,salt,role,created_at,must_change) VALUES(?,?,?,?,?,1)',
                              (username, ph, salt, role, now_iso()))
            audit(con, user['username'], 'create', f"user:{cur.lastrowid}", '新增管理员：' + username)
            con.commit()
            return self.send_json({'ok': True, 'message': '已新增管理员「' + username + '」', 'id': cur.lastrowid}, status=201)
        finally:
            con.close()

    def admin_user_reset(self, user, uid):
        data = self.read_json()
        password = str(data.get('password') or '')
        if len(password) < 8:
            raise ApiError(400, '新密码至少 8 位')
        con = db()
        try:
            r = con.execute('SELECT username FROM users WHERE id=?', (uid,)).fetchone()
            if not r:
                raise ApiError(404, '用户不存在', 'not_found')
            ph, salt = hash_password(password)
            con.execute('UPDATE users SET password_hash=?, salt=?, must_change=1 WHERE id=?', (ph, salt, uid))
            con.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            audit(con, user['username'], 'password_reset', f'user:{uid}', '重置了「' + r['username'] + '」的密码')
            con.commit()
            msg = '已重置密码并强制其下次登录修改'
            if uid == user['id']:
                con.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
                con.commit()
                msg = '已重置自己的密码，请重新登录'
            return self.send_json({'ok': True, 'message': msg})
        finally:
            con.close()

    def admin_user_delete(self, user, uid):
        con = db()
        try:
            r = con.execute('SELECT username, role FROM users WHERE id=?', (uid,)).fetchone()
            if not r:
                raise ApiError(404, '用户不存在', 'not_found')
            if uid == user['id']:
                raise ApiError(400, '不能删除当前登录的账号')
            admins = con.execute("SELECT COUNT(*) c FROM users WHERE role='admin'").fetchone()['c']
            if r['role'] == 'admin' and admins <= 1:
                raise ApiError(400, '至少保留一个管理员账号')
            con.execute('DELETE FROM users WHERE id=?', (uid,))
            con.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            audit(con, user['username'], 'delete', f'user:{uid}', '删除管理员：' + r['username'])
            con.commit()
            return self.send_json({'ok': True, 'message': '已删除管理员「' + r['username'] + '」'})
        finally:
            con.close()

    # ---------- 导出 ----------
    def admin_export(self, user):
        con = db()
        try:
            payload = {
                'exportedAt': now_iso(), 'schemaVersion': meta_get(con, 'schema_version', '1'),
                'source': 'renji-app SQLite',
                'meta': json.loads(meta_get(con, 'app_meta', '{}')),
                'shanghan': {'chapters': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM sh_chapters ORDER BY ord')],
                             'clauses': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM sh_clauses ORDER BY n')]},
                'jingui': {'chapters': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM jg_chapters ORDER BY ord')],
                           'clauses': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM jg_clauses ORDER BY i')]},
                'formulas': {'groups': json.loads(meta_get(con, 'formula_groups', '[]')),
                             'formulas': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM formulas ORDER BY ord')]},
                'cases': {'cats': json.loads(meta_get(con, 'case_cats', '[]')),
                          'structured': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM cases_struct ORDER BY id')],
                          'narrative': [json.loads(r['data_json']) for r in con.execute('SELECT data_json FROM cases_narr ORDER BY id')]},
                'episodes': {'books': []},
                'quotes': {'quotes': [[r['book_id'], r['ep'], r['bvid'], r['t_hms'], r['sec'], r['section'], r['h2'], r['h3'], r['quote']]
                                      for r in con.execute('SELECT * FROM quotes ORDER BY id')]},
            }
            for b in con.execute('SELECT * FROM books ORDER BY ord'):
                bm = json.loads(b['data_json']); eps = []
                for e in con.execute('SELECT * FROM episodes WHERE book_id=? ORDER BY sort, ep', (b['id'],)):
                    ed = json.loads(e['data_json'] or '{}')
                    ed.update({'ep': e['ep'], 'label': e['label'], 'bvid': e['bvid'], 'count': e['count'],
                               'sections': json.loads(e['sections_json'] or '[]'), 'video_url': e['video_url'] or '',
                               'source_type': e['source_type'] or 'bilibili', 'status': e['status'] or 'active', 'sort': e['sort']})
                    eps.append(ed)
                bm['episodes'] = eps
                payload['episodes']['books'].append(bm)
            raw = json.dumps(payload, ensure_ascii=False).encode('utf-8')
            fname = 'renji-kb-backup-' + time.strftime('%Y%m%d-%H%M%S') + '.json'
            # 备份目录在只读/受限文件系统上可能不可写：写失败不影响下载
            saved = False
            try:
                if not BACKUP_DIR.is_dir():
                    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
                (BACKUP_DIR / fname).write_bytes(raw)
                saved = True
            except OSError:
                saved = False
            note = '导出完整知识库备份（%.1f MB）' % (len(raw) / 1048576) + ('' if saved else '；服务端未落盘，仅浏览器下载')
            audit(con, user['username'], 'export', fname, note)
            con.commit()
            return self.send_bytes(raw, 'application/json; charset=utf-8', gzip_ok=True,
                                   extra={'Content-Disposition': f'attachment; filename="{fname}"',
                                          'X-Backup-Saved': '1' if saved else '0'}, cache='no-store')
        finally:
            con.close()


# ----------------------------------------------------------------------------
# 启动 / CLI
# ----------------------------------------------------------------------------
def reset_password_cli(username, password=None):
    if not DB_PATH.exists():
        print('数据库不存在，请先执行 scripts/import_data.py')
        return 1
    con = db()
    try:
        row = con.execute('SELECT id, username FROM users WHERE username=?', (username,)).fetchone()
        if not row:
            print(f'用户 {username} 不存在')
            return 1
        pw = password or (''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789') for _ in range(14)))
        ph, salt = hash_password(pw)
        con.execute('UPDATE users SET password_hash=?, salt=?, must_change=0 WHERE id=?', (ph, salt, row['id']))
        con.execute('DELETE FROM sessions WHERE user_id=?', (row['id'],))
        ev = 'CLI 重置密码' if password else 'CLI 重置为随机密码'
        audit(con, 'cli', 'password_reset', f'user:{row["id"]}', ev)
        con.commit()
        if password:
            print(f'已重置用户 {username} 的密码。')
        else:
            PW_FILE.write_text(
                '人纪经方知识库 · 后台管理员账号（重置）\n'
                '--------------------------------------\n'
                f'用户名: {username}\n'
                f'新密码: {pw}\n'
                f'生成时间: {now_iso()}\n', encoding='utf-8')
            try:
                os.chmod(PW_FILE, 0o600)
            except OSError:
                pass
            print(f'已重置用户 {username} 的密码，新密码已写入 {PW_FILE}')
        return 0
    finally:
        con.close()


def main():
    if len(sys.argv) >= 2 and sys.argv[1] == 'reset-password':
        if len(sys.argv) < 3:
            print('用法: python3 server.py reset-password <username> [newpassword]')
            sys.exit(2)
        sys.exit(reset_password_cli(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None))
    if not DB_PATH.exists():
        print('未找到数据库 db/kb.sqlite，请先执行: python3 scripts/import_data.py')
        sys.exit(1)
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    print('=' * 62)
    print(' 人纪经方 · 知识库服务已启动')
    print(f'  前台站点 : http://127.0.0.1:{PORT}/')
    print(f'  管理后台 : http://127.0.0.1:{PORT}/admin')
    print(f'  健康检查 : http://127.0.0.1:{PORT}/api/health')
    urls = lan_urls()
    if urls:
        print('  手机 / 局域网访问（手机需与本机连同一个 Wi-Fi）:')
        for u in urls:
            print(f'    前台 {u}')
            print(f'    后台 {u}admin')
    else:
        print('  未检测到局域网 IP（手机访问请确保已连接 Wi-Fi）')
    print(f'  数据库   : {DB_PATH}')
    if PW_FILE.exists():
        print(f'  初始账号 : 见 {PW_FILE}')
    print('=' * 62)
    # 后台预热数据缓存，首位访问者无需等待数据生成与压缩
    threading.Thread(target=warm_data_cache, name='renji-warm', daemon=True).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止服务')
    finally:
        httpd.server_close()


if __name__ == '__main__':
    main()
