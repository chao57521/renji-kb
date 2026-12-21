# 人纪经方知识库 · 自有库版（前台 + 后台）

把原先纯静态的 `renji-kb/`（伤寒论 398 条、金匮要略 408 条、经方 314 首、医案 1500 例、117 集课程结构 + 19,294 条原声判语）整体迁入**自有 SQLite 数据库**，由一个零第三方依赖的 Python 服务统一提供：

- **前台** `http://<主机>:8080/`：原静态站的全部功能，数据不再读静态文件，而是由 `server.py` 从 SQLite 实时生成 `/data/*.js`（带版本缓存 + gzip）。
- **后台** `http://<主机>:8080/admin`：单页管理界面（登录后可见），维护条文 / 经方 / 医案、配置视频片源、检索原声判语、管理管理员与查看操作日志、导出完整备份。
- **辨证分析** `/#/analyze`：纯前端规则引擎（`web/assets/analyzer-data.js` 症状词典 · `analyzer-rules.js` 77 首核心方证规则 · `analyzer.js` 引擎与界面）。输入症状或点选四诊条目后输出「病症定位（方证 · 六经 · 八纲）→ 中药配伍思路（药味表 · 药对 · 君臣佐使）→ 配伍结果（主治 · 转归 · 医案统计）→ 判断依据（条文 · 倪师解读 · 症状映射 · 方证鉴别 · 医案）」，含急重症警示、追问补充、备选方证切换、历史与摘要复制；全部在浏览器本地计算，不新增任何后端接口。
- **视频策略**：视频**文件本身不下载、不搬运**（版权原因）。入库的是 117 集元数据、章节时间轴与 19,294 条带秒级时间戳的判语；默认用 B 站官方播放器嵌入。管理员可在后台给任意一集绑定**自有片源 URL**（mp4 等直链），前台会自动改用 HTML5 `<video>` 播放，判语跳秒同样生效。

> 静态版 `../renji-kb/` 原样保留，可继续离线双击打开；两者互不影响。

---

## 0. 公网访问地址

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| GitHub Pages 在线版（只读前台） | https://chao57521.github.io/renji-kb/ | 任何人、任何网络可访问，永久在线，不依赖本机开机；含条文 / 经方 / 医案 / 视频索引 / 判语 / 学习中心 / 辨证分析，**不含后台管理** |
| GitHub 源码仓库 | https://github.com/chao57521/renji-kb | 静态站点（根目录）+ `server/` 完整后端源码 + README |
| 含后台的完整服务（本机） | http://127.0.0.1:8080/ 与 /admin | 本机运行，可用局域网 IP 或下方隧道映射到公网 |
| 公网隧道（含后台） | 见 `PUBLIC_URL.txt` | 临时地址，依赖本机开机与隧道进程；重启会变更 |

**更新 GitHub Pages**：修改前台代码或数据后重新生成并推送（生成脚本不随仓库发布）：

```bash
python3 ../build/tools/make_github_repo.py          # 重新导出 build/github-repo/renji-kb（数据取自本机 8080 服务）
cd ../build/github-repo/renji-kb && git add -A && git commit -m "update site" && git push origin main
```

---

## 1. 快速开始（本机运行）

要求：Python ≥ 3.9（仅标准库，无需 pip 安装任何东西）。

```bash
cd renji-app
./start.sh                 # 等价于 python3 server.py，默认监听 0.0.0.0:8080
# 或指定端口
PORT=9000 ./start.sh
```

启动后：

| 入口 | 地址 |
| --- | --- |
| 前台知识库 | http://127.0.0.1:8080/ |
| 管理后台 | http://127.0.0.1:8080/admin |
| 健康检查 | http://127.0.0.1:8080/api/health |

**管理员账号**：首次导入时生成在 `renji-app/ADMIN_PASSWORD.txt`（权限 600，用户名默认 `admin`，密码 14 位随机）。首次登录后请立刻到后台「账号与密码」修改，并删除服务器上的 `ADMIN_PASSWORD.txt`。

### 外网访问（手机与电脑不在同一网络）

当手机使用 4G/5G 或其他 Wi-Fi 时，局域网地址不可达，需要把本机 8080 端口映射到公网。当前已通过 Tunnelmole 建立临时 HTTPS 隧道，地址保存在 `PUBLIC_URL.txt`（每次重启隧道随机生成，以终端输出为准）：

```bash
# 方式 A：临时公网隧道（无需账号；保持终端窗口运行）
npx tunnelmole 8080
# 终端会输出 https://<随机子域>.tunnelmole.net ，前台加 / ，后台加 /admin

# 方式 B：生产/长期使用——部署到云服务器或容器，并绑定固定域名（见上文 Docker / systemd / Nginx 章节）
```

- 隧道地址为 HTTPS，手机任意网络均可打开；但依赖本机开机且隧道进程存活，**重启后地址会变化**，不适合作为长期固定入口。
- 公开到公网后请立即修改管理员初始密码；后台登录已有限速（每 IP 10 分钟 8 次失败）与 CSRF 校验。
- 需要固定域名与长期在线，请用 `Dockerfile` 部署到云服务器或任意支持单端口 Python 服务的平台，再配置 HTTPS 反向代理。

### 手机访问（同一 Wi-Fi）

启动时终端会直接打印手机可用的**局域网地址**（`/api/health` 的 `lanUrls` 与后台「概览 → 数据库与版本 → 手机访问」也会显示），例如：

| 入口 | 手机地址（示例，以实际输出为准） |
| --- | --- |
| 前台知识库 | `http://<本机局域网IP>:8080/`，或 `http://<主机名>.local:8080/` |
| 管理后台 | `http://<本机局域网IP>:8080/admin` |

- **不要在手机上用 `127.0.0.1` 或 `localhost`**：它们在手机上指向手机自己，必然打不开；电脑本机访问才用 127.0.0.1。
- 手机必须与运行服务的电脑连**同一个 Wi-Fi**（不是访客网络 / 手机热点 / 5G）；路由器若开启了「AP 隔离 / 客户端隔离」需关闭。
- macOS 若开启了防火墙，需允许 Python 入站；服务本身监听 `0.0.0.0:8080`（`HOST=127.0.0.1` 时手机不可达）。
- 手机浏览器支持「添加到主屏幕」（已提供 `manifest.webmanifest` 与图标），Android Chrome 可识别为独立应用打开。

忘记密码：

```bash
python3 server.py reset-password admin            # 生成新随机密码并写回 ADMIN_PASSWORD.txt，所有会话失效
python3 server.py reset-password admin 'YourNewPass#2026'   # 或直接指定新密码
```

### 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | 监听地址；仅本机可改用 `127.0.0.1` |
| `PORT` | `8080` | 监听端口 |
| `RENJI_SECURE_COOKIE` | 空 | 设为 `1` 时后台 Cookie 强制带 `Secure`（HTTPS 下会自动判断，一般不用设） |
| `RENJI_ADMIN_USER` / `RENJI_ADMIN_PASSWORD` | `admin` / 随机 | **仅首次导入**创建管理员时使用；设了密码则不会生成随机密码文件 |

---

## 2. 自有库：`db/kb.sqlite`（SQLite，WAL 模式）

| 表 | 内容 | 规模 |
| --- | --- | --- |
| `sh_clauses` | 伤寒论条文（原文、倪师解读、六经、篇章、关联方剂、内嵌判语快照） | 398 条 / 10 篇 |
| `jg_clauses` | 金匮要略条文 | 408 条 / 24 篇（含续伤寒篇） |
| `formulas` | 经方与经验方（组成、主治、方解、禁忌、条文链接…） | 314 首 / 19 类 |
| `cases_struct` | 结构化医案（诊断、病机、方药、针灸、结果、按语…） | 1,257 例 |
| `cases_narr` | 叙事医案（标题、摘要、正文…） | 243 例 |
| `episodes` | 117 集课程：集数、标签、BV 号、小节时间轴，外加 `video_url / source_type / status / sort` 四个可管理列 | 6 部 / 117 集 |
| `quotes` | 原声判语（课程、集、BV 号、时间码、秒、小节、章节、原文） | 19,294 条 |
| `sh_chapters` / `jg_chapters` / `books` | 篇章 / 书目元数据 | — |
| `users` / `sessions` | 管理员（PBKDF2-SHA256，200,000 轮加盐）与登录会话（7 天） | — |
| `audit_log` | 操作日志（登录、失败、修改、新增、删除、导出、改密…） | — |
| `meta` | `data_version`、统计、导入时间等 | — |

**数据流**：后台每次写操作 → `bump_version()` 使 `data_version + 1` → 前台请求 `/data/<name>.js` 时发现版本变化立即从 SQLite 重建；访客刷新页面即见最新内容。当前公开数据文件：`meta / formulas / shanghan / jingui / cases / episodes / quotes`。

**移动端与传输优化**：

- `/data/*.js` 预压缩（gzip-9，缓存在内存，服务启动时后台预热），带按 `data_version` 生成的强 `ETag`；重复访问只做条件请求并返回 **304**（不再重下约 1.8 MB）。后台保存后版本变化，`ETag` 随之变化，前台刷新立即拿到新数据。
- 首屏有内联样式加载占位（宣纸底 + 朱印 + 进度条），弱网时不再白屏；数据加载失败会显示明确提示和「重新加载」按钮，而不是空白或 0 统计。
- 手机 390px 宽度下全部前台路由（总览、伤寒、金匮、经方、医案、视频、学习、搜索、关于）无横向溢出；后台概览等页面同样适配。
- 手机端搜索框使用更短的占位文案；提供 `manifest.webmanifest`、`icon.svg` 与 180/192/512 PNG 图标。

**重新导入 / 重建库**（当原始 `../renji-kb/data/*.js` 更新时）：

```bash
cd renji-app
python3 scripts/import_data.py                 # 重新读取 ../renji-kb/data 并重建内容表
python3 scripts/import_data.py --source /path/to/renji-kb/data
python3 scripts/import_data.py --reset-admin   # 连同管理员与审计日志一起重置（会生成新密码）
```

普通重导入会**保留**：管理员账号、会话、审计日志、每集已配置的 `video_url / source_type / status / sort`，以及后台手工新增的集。

**备份**：

1. 后台「概览 → 导出完整备份（JSON）」或直接访问 `/api/admin/export`（需登录）：同时写入 `backups/renji-kb-backup-<时间>.json` 并下载到本机。
2. 直接备份数据库文件（先做 WAL checkpoint）：
   ```bash
   python3 -c "import sqlite3; c=sqlite3.connect('db/kb.sqlite'); c.execute('PRAGMA wal_checkpoint(TRUNCATE)'); c.close()"
   cp db/kb.sqlite backups/kb-$(date +%Y%m%d).sqlite
   ```
   恢复时停服 → 用备份文件覆盖 `db/kb.sqlite`（并删除残留的 `kb.sqlite-wal / kb.sqlite-shm`）→ 重启。

---

## 3. 后台管理界面（`/admin`）

登录后左侧九个页面：

| 页面 | 能做什么 |
| --- | --- |
| **概览** | 8 个统计卡（条文 / 方剂 / 医案 / 上架集数 / 原声判语 / 管理员 / 数据版本…）、数据库与版本信息、最近操作、快捷入口、导出备份、上线检查清单 |
| **伤寒论** | 按条号 / 原文 / 解读检索，按篇章 / 六经筛选，分页；编辑原文、倪师解读、六经归属（含原书篇名「霍乱」「阴阳易」）、所属篇章、关联方剂（填方名或 ID） |
| **金匮要略** | 同上（按篇章筛选；原文 / 解读 / 关联方剂） |
| **经方集** | 搜索 / 分类筛选；**新增**（可留空 ID 自动生成 `kb_xxxxxxxx`）、编辑（药味组成动态行、主治、方解、禁忌、煎服法、伤寒 / 金匮条文链接、关键词）、删除 |
| **医案库** | 结构化 / 叙事两个 tab，按病类筛选、分页；编辑诊断、病机、方药、按语、疗效判定等；删除（不可恢复，需确认） |
| **视频与片源** | 按课程查看每集：片源标签（B 站嵌入 / 自有片源）、上架状态、BV 号或直链、判语数与排序；**编辑**可切换片源类型、填自有视频地址、上架 / 下架、改标签 / BV 号 / 排序；**新增集**、**删除集**（连带删除该集判语） |
| **原声判语检索** | 按课程 / 集数 / 关键词检索 19,294 条判语（只读，避免与条文 / 方剂内嵌的判语快照不一致） |
| **账号与密码** | 修改当前密码、新增管理员、重置他人密码、删除管理员（不能删自己；至少保留一个） |
| **操作日志** | 分页查看全部登录与变更记录 |

### 自有片源怎么用

1. 在后台「视频与片源」里点某一集的「编辑」；
2. 片源类型选 **自有片源**，填入 `https://…/video.mp4` 这类直链，保存；
3. 前台刷新后：该集视频页的 `#main-player` 变为 HTML5 `<video>`，条文详情 / 检索结果里的原声弹窗也直接播放 `<video>` 并从对应秒数开始；「在 B 站打开」自动变成「新窗口播放」；
4. 想把某集从前台隐藏：编辑里选「下架（前台隐藏）」，统计与置顶集数会同步减少。

**关于格式与跨域**：

- 推荐 **MP4（H.264 + AAC）**，所有浏览器原生支持；`.m3u8`（HLS）在 Safari 可播，Chrome / Firefox 桌面版原生不支持（本服务未引入 hls.js）。
- 片源地址需允许公网或访客网络直接访问，并支持 `Range` 请求（Nginx 静态文件、对象存储 / CDN 默认支持）。
- 请只填写你拥有合法分发权的视频地址；不要填入无授权搬运的他人视频。

---

## 4. 上线部署

> 说明：本次交付环境没有可用的云端一键发布 / 托管部署工具，因此**没有生成公网访问链接**。服务本身已按可部署形态交付（支持 `HOST/PORT`、Docker、反向代理），按下面任一方式即可上线。

### 方式 A：直接在服务器 / 本机运行

```bash
cd renji-app && ./start.sh          # 已经在跑：http://127.0.0.1:8080/
```

同一局域网内可用 `http://<本机局域网IP>:8080/` 访问。

### 方式 B：Docker

```bash
cd renji-app
docker build -t renji-kb:1.0 .
docker run -d --name renji-kb -p 8080:8080 \
  -v renji-db:/app/db -v renji-backups:/app/backups \
  --restart unless-stopped renji-kb:1.0
```

- 镜像内已包含 `db/kb.sqlite`，管理员账号与本地一致（密码见本目录 `ADMIN_PASSWORD.txt`，该文件不会打进镜像）。
- `renji-db` 为命名卷，首次创建时自动从镜像复制数据库；**不要**用空目录 bind mount 覆盖 `/app/db`（会看不到数据库）。
- 容器内重置密码：`docker exec -it renji-kb python3 server.py reset-password admin`，再 `docker cp renji-kb:/app/ADMIN_PASSWORD.txt .`。

### 方式 C：云服务器 + systemd + HTTPS 反向代理（推荐对外）

1. 上传整个 `renji-app/` 到服务器（如 `/opt/renji-app`），确保 `db/kb.sqlite` 在；
2. systemd 单元 `/etc/systemd/system/renji-kb.service`：

   ```ini
   [Unit]
   Description=Renji TCM Knowledge Base
   After=network.target

   [Service]
   WorkingDirectory=/opt/renji-app
   ExecStart=/usr/bin/python3 /opt/renji-app/server.py
   Environment=HOST=127.0.0.1 PORT=8080
   Restart=always
   RestartSec=3
   User=www-data

   [Install]
   WantedBy=multi-user.target
   ```

   ```bash
   sudo systemctl daemon-reload && sudo systemctl enable --now renji-kb
   ```

3. Nginx 反向代理（HTTPS 可用 certbot 自动签发）：

   ```nginx
   server {
       listen 443 ssl http2;
       server_name kb.example.com;
       # ssl_certificate / ssl_certificate_key ...
       client_max_body_size 2m;

       # 可选：对后台加一层来源限制或 Basic Auth
       # location = /admin { auth_basic "admin"; auth_basic_user_file /etc/nginx/.htpasswd; proxy_pass http://127.0.0.1:8080; }

       location / {
           proxy_pass http://127.0.0.1:8080;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

   > 后台写操作会校验 `Origin` 与 `Host`（或 `X-Forwarded-Host`）同源，所以反代务必转发原始 `Host`（上面 `proxy_set_header Host $host;` 已满足）。HTTPS 下 Cookie 自动带 `Secure`。
   >
   > **自有视频文件建议不要经过 Python 服务**：把 mp4 放在服务器目录或对象存储 / CDN，由 Nginx 直接提供（原生支持 Range 与大文件），后台只填它的 URL 即可。

4. 若用 Caddy，两行即可：`kb.example.com { reverse_proxy 127.0.0.1:8080 }`。

上线后建议：修改初始密码 → 删除 `ADMIN_PASSWORD.txt` → 确认 HTTPS 正常 → 在后台点一次「导出完整备份」并定期备份 `db/kb.sqlite`。

---

## 5. 安全设计

- 密码：PBKDF2-HMAC-SHA256，200,000 轮，逐用户随机盐；密码最少 8 位。
- 会话：随机 32 字节令牌，服务端 `sessions` 表可随时吊销；Cookie 为 `HttpOnly + SameSite=Lax + Path=/`，HTTPS 下自动 `Secure`；有效期 7 天；改密会吊销该账号的其他会话。
- 登录限速：同一 IP 10 分钟内失败 8 次后返回 429（进程内存计数，重启清零）。
- 写操作防护（CSRF）：所有 `POST/PUT/DELETE` 必须带 `X-Requested-With: renji-admin`；若带 `Origin` 还必须与 `Host` / `X-Forwarded-Host` 同源，否则 403。被拒绝的请求体会被完整读走，不会污染 keep-alive 连接。服务不发放任何 CORS 许可头。
- 响应头：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: SAMEORIGIN`；`/admin` 与 `/api/admin/*` 一律 `Cache-Control: no-store`，后台页面带 `noindex, nofollow`。
- 输入校验：所有字段有长度上限与类型校验；方剂 / 条文链接按 ID 或唯一方名解析；视频地址仅允许 `http(s)://`；用户名限定 `[A-Za-z0-9_.-]{3,32}`。
- 审计：登录 / 失败 / 退出 / 全部写操作 / 导出 / 改密 / 重置均记入 `audit_log`。
- 建议：对外暴露时在反代层给 `/admin` 加 IP 白名单或二次认证；定期备份；不要把 `ADMIN_PASSWORD.txt` 留在生产机。

---

## 6. 接口一览

公开：

- `GET /`、`GET /admin`、`GET /manifest.webmanifest`、`GET /assets/*`（含 `icon.svg`、`icon-180/192/512.png`）
- `GET /data/{meta,formulas,shanghan,jingui,cases,episodes,quotes}.js`（预压缩 gzip + 版本化 `ETag`，支持 `If-None-Match` 返回 304）
- `GET /api/health`（返回 `dataVersion`、`lanUrls` 等）

后台（JSON，除 `login` / `logout` 外均需登录会话；写操作需 `X-Requested-With`）：

- 认证：`POST /api/admin/login`、`POST /api/admin/logout`、`POST /api/admin/password`、`GET /api/admin/me`
- 基础：`GET /api/admin/options`、`GET /api/admin/overview`、`GET /api/admin/audit?page&size`
- 伤寒：`GET /api/admin/shanghan?q&chapter&meridian&page&size`、`GET|PUT /api/admin/shanghan/:n`
- 金匮：`GET /api/admin/jingui?q&chapter&page&size`、`GET|PUT /api/admin/jingui/:i`
- 经方：`GET /api/admin/formulas?q&group&page&size`、`POST /api/admin/formulas`、`GET|PUT|DELETE /api/admin/formulas/:id`
- 医案：`GET /api/admin/cases?tab=struct|narr&q&cat&page&size`、`GET|PUT|DELETE /api/admin/cases/:kind/:id`
- 视频：`GET /api/admin/videos`、`POST /api/admin/videos`、`PUT|DELETE /api/admin/videos/:id`
- 判语：`GET /api/admin/quotes?q&book&ep&page&size`
- 账号：`GET|POST /api/admin/users`、`POST /api/admin/users/:id/reset`、`DELETE /api/admin/users/:id`
- 导出：`GET /api/admin/export`（附件下载 + 写 `backups/`，响应头 `X-Backup-Saved: 1|0`）

错误统一返回 `{"ok": false, "message": "…", "code": "…"}`，并带合适的 HTTP 状态码（400 / 401 / 403 / 404 / 409 / 413 / 429）。

---

## 7. 目录结构

```
renji-app/
├── server.py              # 后端服务（Python 标准库，约 1600 行）
├── start.sh               # 一键启动
├── Dockerfile             # 单容器镜像
├── .dockerignore
├── README.md
├── ADMIN_PASSWORD.txt     # 初始账号密码（600 权限；上线改密后删除）
├── scripts/
│   └── import_data.py     # renji-kb/data/*.js → SQLite 导入器
├── db/
│   └── kb.sqlite          # 自有数据库（约 12.7 MB，WAL）
├── backups/               # 后台导出的 JSON 备份
└── web/
    ├── index.html         # 前台入口（首屏加载占位、页脚含后台入口）
    ├── admin.html         # 后台单页应用外壳
    ├── manifest.webmanifest  # PWA 清单（添加到主屏幕）
    └── assets/
        ├── style.css      # 前台样式（+ 自有 <video> 播放器样式）
        ├── app.js         # 前台逻辑（+ 自有片源识别、<video> 播放与跳秒、数据缺失提示）
        ├── admin.css      # 后台样式（含 1100/900/560 响应式）
        ├── admin.js       # 后台逻辑（九个页面模块，概览显示手机访问地址）
        ├── icon.svg       # 应用图标（矢量）
        └── icon-180.png / icon-192.png / icon-512.png  # 主屏幕图标
```

---

## 8. 测试

测试脚本在 `../build/tools/`，需先启动服务（默认 8080）：

```bash
python3 ../build/tools/test_renji_api.py     # 后端 API 端到端：61 项（登录/权限/CRUD/校验/导出/改密/审计）
node    ../build/tools/test_renji_app.mjs     # 浏览器端到端：65 项（前台 27 条路由 + 交互 + 自有片源 <video>；后台 9 页 + 编辑保存 + 权限）
node    ../build/tools/test_renji_mobile.mjs  # 手机端专项：9 项（局域网地址、弱网占位、第二次访问 304、390px 17 条路由、抽屉、PWA、数据失败提示）
```

- 三套脚本都会把修改过的数据**还原**（含被改的条文、医案、片源、密码、测试方剂与测试账号）；`test_renji_mobile.mjs` 为只读测试，通过本机局域网 IP 访问并在手机视口下验证。
- 浏览器测试依赖 `build/tools/node_modules`（`puppeteer-core`）与系统 Chrome；会拦截所有外部请求（B 站 iframe、示例 CDN 视频），所以离线也能跑。
- 最近一次运行结果：`test_renji_api.py` 61/61 通过；`test_renji_app.mjs` 65/65 通过；`test_renji_mobile.mjs` 9/9 通过；测试后数据库逐条比对与 `renji-kb/data/*.js` 一致。

---

## 9. 已知边界

- **手机打不开时先查三件事**：① 地址是否为 `http://<局域网IP>:8080/`（不是 `127.0.0.1`/`localhost`）；② 手机与服务器是否同一个 Wi-Fi（非访客网络 / 热点 / 5G）；③ 路由器是否开启 AP 隔离、电脑防火墙是否拦截。服务默认监听 `0.0.0.0`，本机用局域网 IP 可访问即说明服务端正常。
- **视频文件未转存**：117 集视频本体仍在原平台，默认嵌入 B 站播放器，访客网络需能访问 B 站；若某集在原平台已下架，内嵌播放器可能无法显示，可在后台绑定自有片源替代。
- 前台页面是单页应用：访客已打开的页面不会自动热更新，后台保存后访客刷新即生效。
- 后台修改的是自有库里的内容，不会回写 `renji-kb/data/*.js`；若重新执行 `import_data.py`，这些内容修改会被源数据覆盖（片源配置与账号会保留），因此重大修改后请先导出备份。
- SQLite 适合单机中小流量（读多写少）；写操作串行提交，公开流量大时建议在反向代理层做页面缓存或只读副本。
- 登录限速为进程内内存计数，重启后清零。
- HLS（`.m3u8`）仅在原生支持的浏览器可播；未引入 hls.js。
