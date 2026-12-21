#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
人纪经方知识库 · 数据入库脚本
把 renji-kb/data/*.js 导入到自有 SQLite 库 db/kb.sqlite。

用法：
    python3 scripts/import_data.py                 # 首次入库 / 全量重建内容表
    python3 scripts/import_data.py --source DIR    # 指定 data 目录（默认 ../../renji-kb/data）
    python3 scripts/import_data.py --keep-admin    # 默认行为：保留 users / audit_log / 会话
    python3 scripts/import_data.py --reset-admin   # 连同管理员一并重置（会生成新密码文件）

重新入库时，视频管理里做过的覆盖设置（自有视频地址 / 来源类型 / 上下架 / 排序）以及手工新增的集数会保留。
"""
import argparse
import json
import os
import re
import secrets
import sqlite3
import string
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = APP_ROOT.parent / 'renji-kb' / 'data'
# 兼容 GitHub 仓库布局：data/ 位于仓库根目录（与 server/ 同级）
if not DEFAULT_SOURCE.is_dir() and (APP_ROOT.parent / 'data').is_dir():
    DEFAULT_SOURCE = APP_ROOT.parent / 'data'
DB_PATH = APP_ROOT / 'db' / 'kb.sqlite'
PW_FILE = APP_ROOT / 'ADMIN_PASSWORD.txt'

SCHEMA_VERSION = '1'

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sh_chapters (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sh_clauses (
  n INTEGER PRIMARY KEY, chapter_id TEXT, meridian TEXT, text TEXT,
  explanation TEXT, formulas_json TEXT, quotes_json TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS jg_chapters (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS jg_clauses (
  i INTEGER PRIMARY KEY, chapter_id TEXT, seq INTEGER, text TEXT,
  explanation TEXT, formulas_json TEXT, quotes_json TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS formulas (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL, name TEXT, group_name TEXT,
  meridian TEXT, indication TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cases_struct (
  id INTEGER PRIMARY KEY, cat TEXT, diagnosis TEXT, formulas_json TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cases_narr (
  id INTEGER PRIMARY KEY, cat TEXT, title TEXT, formulas_json TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY, ord INTEGER NOT NULL, name TEXT, short TEXT, data_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS episodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id TEXT NOT NULL, ep INTEGER NOT NULL, label TEXT, bvid TEXT, count INTEGER DEFAULT 0,
  sections_json TEXT DEFAULT '[]', video_url TEXT DEFAULT '', source_type TEXT DEFAULT 'bilibili',
  status TEXT DEFAULT 'active', sort INTEGER DEFAULT 0, data_json TEXT DEFAULT '{}',
  UNIQUE(book_id, ep)
);
CREATE TABLE IF NOT EXISTS quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, book_id TEXT, ep INTEGER, bvid TEXT,
  t_hms TEXT, t_sec INTEGER, sec INTEGER, section TEXT, h2 TEXT, h3 TEXT, quote TEXT
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL, last_login TEXT, must_change INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT, expires_at TEXT,
  ip TEXT, ua TEXT
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, username TEXT, action TEXT, target TEXT, detail TEXT
);
CREATE INDEX IF NOT EXISTS idx_sh_ch ON sh_clauses(chapter_id);
CREATE INDEX IF NOT EXISTS idx_jg_ch ON jg_clauses(chapter_id);
CREATE INDEX IF NOT EXISTS idx_fm_group ON formulas(group_name);
CREATE INDEX IF NOT EXISTS idx_cs_cat ON cases_struct(cat);
CREATE INDEX IF NOT EXISTS idx_cn_cat ON cases_narr(cat);
CREATE INDEX IF NOT EXISTS idx_ep_book ON episodes(book_id, ep);
CREATE INDEX IF NOT EXISTS idx_q_book_ep ON quotes(book_id, ep);
CREATE INDEX IF NOT EXISTS idx_q_book_sec ON quotes(book_id, sec);
CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
"""

CONTENT_TABLES = ['sh_chapters', 'sh_clauses', 'jg_chapters', 'jg_clauses', 'formulas',
                  'cases_struct', 'cases_narr', 'books', 'episodes', 'quotes']


def now_iso():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec='seconds')


def load_js_data(path: Path):
    """读取 `window.VAR = {...};` 形式的 JS 数据文件，返回解析后的对象。"""
    txt = path.read_text(encoding='utf-8')
    txt = re.sub(r'^\s*/\*.*?\*/\s*', '', txt, count=1, flags=re.S)
    i = txt.find('=')
    if i < 0:
        raise ValueError(f'无法解析数据文件: {path}')
    body = txt[i + 1:].strip().rstrip(';').strip()
    return json.loads(body)


def hash_password(password: str, salt: str = None):
    """PBKDF2-HMAC-SHA256；与 server.py 中的实现保持一致。"""
    import hashlib
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), 200_000)
    return dk.hex(), salt


def gen_password(n=14):
    alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
    return ''.join(secrets.choice(alphabet) for _ in range(n))


def seed_admin(con: sqlite3.Connection):
    cur = con.execute('SELECT COUNT(*) FROM users')
    if cur.fetchone()[0] > 0:
        print('  [admin] 已存在管理员账号，跳过初始化（重置请用 server.py reset-password）')
        return
    username = os.environ.get('RENJI_ADMIN_USER', 'admin')
    password = os.environ.get('RENJI_ADMIN_PASSWORD') or gen_password()
    ph, salt = hash_password(password)
    con.execute('INSERT INTO users(username, password_hash, salt, role, created_at, must_change) VALUES(?,?,?,?,?,?)',
                (username, ph, salt, 'admin', now_iso(), 0 if os.environ.get('RENJI_ADMIN_PASSWORD') else 1))
    if not os.environ.get('RENJI_ADMIN_PASSWORD'):
        PW_FILE.write_text(
            '人纪经方知识库 · 后台初始管理员账号\n'
            '----------------------------------\n'
            f'用户名: {username}\n'
            f'初始密码: {password}\n'
            f'生成时间: {now_iso()}\n\n'
            '安全提示：首次登录后请在后台「账号与密码」中修改密码；修改后本文件可删除。\n'
            '如忘记密码，可在项目目录执行：python3 server.py reset-password admin\n',
            encoding='utf-8')
        try:
            os.chmod(PW_FILE, 0o600)
        except OSError:
            pass
        print(f'  [admin] 已生成管理员 {username}，初始密码写入 {PW_FILE}')
    else:
        print(f'  [admin] 已按环境变量 RENJI_ADMIN_PASSWORD 创建管理员 {username}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--source', default=str(DEFAULT_SOURCE), help='renji-kb/data 目录')
    ap.add_argument('--reset-admin', action='store_true', help='连管理员/审计日志一并重置')
    ap.add_argument('--quiet', action='store_true')
    args = ap.parse_args()
    src = Path(args.source)

    print('== 人纪经方知识库 · 数据入库 ==')
    print('源目录:', src)
    meta = load_js_data(src / 'meta.js')
    formulas = load_js_data(src / 'formulas.js')
    shanghan = load_js_data(src / 'shanghan.js')
    jingui = load_js_data(src / 'jingui.js')
    cases = load_js_data(src / 'cases.js')
    episodes = load_js_data(src / 'episodes.js')
    quotes = load_js_data(src / 'quotes.js')
    print('  读取完成: 方剂 %d, 伤寒 %d, 金匮 %d, 医案 %d+%d, 课程 %d 集, 判语 %d' % (
        len(formulas['formulas']), len(shanghan['clauses']), len(jingui['clauses']),
        len(cases['structured']), len(cases['narrative']),
        sum(len(b['episodes']) for b in episodes['books']), len(quotes['quotes'])))

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(str(DB_PATH))
    con.execute('PRAGMA journal_mode=WAL')
    con.executescript(SCHEMA)

    # 保存旧库中视频管理覆盖项与额外集数、数据版本
    prev_eps, prev_extra, prev_ver = {}, [], 0
    try:
        for row in con.execute('SELECT id, book_id, ep, label, bvid, count, sections_json, video_url, source_type, status, sort, data_json FROM episodes'):
            rec = dict(zip(['id', 'book_id', 'ep', 'label', 'bvid', 'count', 'sections_json', 'video_url', 'source_type', 'status', 'sort', 'data_json'], row))
            prev_eps[(rec['book_id'], rec['ep'])] = rec
        v = con.execute("SELECT value FROM meta WHERE key='data_version'").fetchone()
        prev_ver = int(v[0]) if v else 0
    except sqlite3.Error:
        pass

    if args.reset_admin:
        con.executescript('DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS sessions; DROP TABLE IF EXISTS audit_log;')
        con.executescript(SCHEMA)
        if PW_FILE.exists():
            PW_FILE.unlink()

    with con:
        for t in CONTENT_TABLES:
            con.execute(f'DELETE FROM {t}')
        try:
            con.execute("DELETE FROM sqlite_sequence WHERE name IN ('episodes','quotes','audit_log')")
        except sqlite3.Error:
            if not args.quiet:
                pass

        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('schema_version',?)", (SCHEMA_VERSION,))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('data_version',?)", (str(prev_ver + 1),))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('imported_at',?)", (now_iso(),))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('source',?)", ('renji-kb/data',))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('app_meta',?)", (json.dumps(meta, ensure_ascii=False),))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('case_cats',?)", (json.dumps(cases.get('cats', []), ensure_ascii=False),))
        con.execute("INSERT OR REPLACE INTO meta(key,value) VALUES('formula_groups',?)", (json.dumps(formulas.get('groups', []), ensure_ascii=False),))

        # 伤寒
        con.executemany('INSERT INTO sh_chapters(id,ord,data_json) VALUES(?,?,?)',
                        [(c['id'], i, json.dumps(c, ensure_ascii=False)) for i, c in enumerate(shanghan['chapters'])])
        con.executemany('INSERT INTO sh_clauses(n,chapter_id,meridian,text,explanation,formulas_json,quotes_json,data_json) VALUES(?,?,?,?,?,?,?,?)',
                        [(c['n'], c.get('chapterId', ''), c.get('meridian', ''), c.get('text', ''), c.get('explanation', ''),
                          json.dumps(c.get('formulas', []), ensure_ascii=False), json.dumps(c.get('quotes', []), ensure_ascii=False),
                          json.dumps(c, ensure_ascii=False)) for c in shanghan['clauses']])

        # 金匮
        con.executemany('INSERT INTO jg_chapters(id,ord,data_json) VALUES(?,?,?)',
                        [(c['id'], i, json.dumps(c, ensure_ascii=False)) for i, c in enumerate(jingui['chapters'])])
        con.executemany('INSERT INTO jg_clauses(i,chapter_id,seq,text,explanation,formulas_json,quotes_json,data_json) VALUES(?,?,?,?,?,?,?,?)',
                        [(c['i'], c.get('chapterId', ''), c.get('seq', 0), c.get('text', ''), c.get('explanation', ''),
                          json.dumps(c.get('formulas', []), ensure_ascii=False), json.dumps(c.get('quotes', []), ensure_ascii=False),
                          json.dumps(c, ensure_ascii=False)) for c in jingui['clauses']])

        # 方剂
        con.executemany('INSERT INTO formulas(id,ord,name,group_name,meridian,indication,data_json) VALUES(?,?,?,?,?,?,?)',
                        [(f['id'], i, f.get('name', ''), f.get('group', ''), f.get('meridian', ''), f.get('indication', ''),
                          json.dumps(f, ensure_ascii=False)) for i, f in enumerate(formulas['formulas'])])

        # 医案
        con.executemany('INSERT INTO cases_struct(id,cat,diagnosis,formulas_json,data_json) VALUES(?,?,?,?,?)',
                        [(c['id'], c.get('cat', ''), c.get('diagnosis', ''), json.dumps(c.get('formulas', []), ensure_ascii=False),
                          json.dumps(c, ensure_ascii=False)) for c in cases['structured']])
        con.executemany('INSERT INTO cases_narr(id,cat,title,formulas_json,data_json) VALUES(?,?,?,?,?)',
                        [(c['id'], c.get('cat', ''), c.get('title', ''), json.dumps(c.get('formulas', []), ensure_ascii=False),
                          json.dumps(c, ensure_ascii=False)) for c in cases['narrative']])

        # 课程与集数
        new_ep_keys = set()
        for bi, b in enumerate(episodes['books']):
            bmeta = {k: v for k, v in b.items() if k != 'episodes'}
            con.execute('INSERT INTO books(id,ord,name,short,data_json) VALUES(?,?,?,?,?)',
                        (b['id'], bi, b.get('name', ''), b.get('short', ''), json.dumps(bmeta, ensure_ascii=False)))
            for ei, e in enumerate(b.get('episodes', [])):
                key = (b['id'], e['ep'])
                new_ep_keys.add(key)
                ov = prev_eps.get(key, {})
                con.execute('INSERT INTO episodes(book_id,ep,label,bvid,count,sections_json,video_url,source_type,status,sort,data_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                            (b['id'], e['ep'], e.get('label', ''), e.get('bvid', ''), e.get('count', 0),
                             json.dumps(e.get('sections', []), ensure_ascii=False),
                             ov.get('video_url', ''), ov.get('source_type', 'bilibili'), ov.get('status', 'active'),
                             ov.get('sort', ei), json.dumps(e, ensure_ascii=False)))
        # 手工新增的集数（旧库有、源数据没有）
        for key, rec in prev_eps.items():
            if key not in new_ep_keys:
                con.execute('INSERT INTO episodes(book_id,ep,label,bvid,count,sections_json,video_url,source_type,status,sort,data_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                            (rec['book_id'], rec['ep'], rec['label'], rec['bvid'], rec['count'], rec['sections_json'],
                             rec['video_url'], rec['source_type'], rec['status'], rec['sort'], rec['data_json']))

        # 原声判语 [book, ep, bvid, t_hms, sec, section, h2, h3, quote]
        def qiter():
            for q in quotes['quotes']:
                if len(q) < 9:
                    continue
                ts = q[3] or ''
                m = re.match(r'^(\d+):(\d+):(\d+)$', ts)
                tsec = (int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3))) if m else 0
                yield (q[0], int(q[1]), q[2], ts, tsec, q[4], q[5], q[6], q[7], q[8])
        con.executemany('INSERT INTO quotes(book_id,ep,bvid,t_hms,t_sec,sec,section,h2,h3,quote) VALUES(?,?,?,?,?,?,?,?,?,?)', qiter())

        seed_admin(con)

    con.commit()
    # 汇总校验
    stats = {}
    for t in ['sh_clauses', 'jg_clauses', 'formulas', 'cases_struct', 'cases_narr', 'episodes', 'quotes', 'sh_chapters', 'jg_chapters']:
        stats[t] = con.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0]
    ver = con.execute("SELECT value FROM meta WHERE key='data_version'").fetchone()[0]
    con.execute('PRAGMA optimize')
    con.close()
    size_kb = DB_PATH.stat().st_size / 1024
    print('  入库完成: ' + ', '.join(f'{k}={v}' for k, v in stats.items()) + f' | data_version={ver} | db={size_kb:.0f} KB')
    print('  数据库:', DB_PATH)


if __name__ == '__main__':
    main()
