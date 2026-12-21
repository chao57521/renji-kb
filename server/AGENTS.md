# renji-app 维护说明（给后续协作者 / 智能体）

- 运行：`./start.sh`（= `python3 server.py`，默认 `0.0.0.0:8080`，可用 `HOST`/`PORT` 覆盖）；重置密码：`python3 server.py reset-password admin [新密码]`。
- 数据库：`db/kb.sqlite`（WAL）。修改数据一律走 `/api/admin/*` 或后台界面，**不要**手改 `data_json` 后忘记递增 `meta.data_version`（递增后 `/data/*.js` 缓存才会失效）。
- 重建：`python3 scripts/import_data.py`（读 `../renji-kb/data`，保留片源设置/账号/审计）。
- 测试（服务须先在 8080 运行）：
  - `python3 build/tools/test_renji_api.py`（后端 API 61 项）
  - `node build/tools/test_renji_app.mjs`（浏览器端到端 65 项，依赖 `build/tools/node_modules` 的 puppeteer-core 与系统 Chrome）
  - `node build/tools/test_renji_mobile.mjs`（手机端专项 9 项：局域网地址、弱网占位、二次访问 304、390px 全路由、抽屉、PWA、数据失败提示；只读）
  - `node build/tools/test_renji_analyzer.mjs`（辨证分析专项 22 项：8 个示例首推方证、三段输出、急症警示、追问补充、备选切换、URL 直达、复制摘要、历史、空输入、390px 手机布局；只读）
  - 两套脚本都会还原改动；若中途失败，可能残留测试改动（如第 398 条、第 1 集片源、管理员密码），需按脚本里的原值手动恢复。
- 辨证分析模块：`web/assets/analyzer-data.js`（104 项症状词典 / 六经说明 / 本草速记 / 示例 / 急症正则）、`analyzer-rules.js`（77 首核心方证：key/sec/bad 权重 + 配伍思路 + 药对 + 君臣佐使 + 鉴别 + 条文号 `sh:[...]`/`jg:[...]`）、`analyzer.js`（提取 → 评分 → 六经八纲 → 结果渲染）。`app.js` 中 `analyze` 路由调用 `RenjiAnalyzer.render()/init()`，`index.html` 在 `app.js` 之前加载三个脚本；卡片样式 `az-*` 在 `style.css` 末尾。新增/调整规则时改 `analyzer-rules.js` 并用 `node build/tools/test_renji_analyzer.mjs` 回归。
- 已知约定：
  - 视频文件不转存；`episodes.video_url/source_type/status/sort` 为后台可管理的覆盖列，`/data/episodes.js` 只输出 `status='active'` 的集。
  - 前台是单页应用：后台保存后，已打开的前台页面需刷新（数据在内存中）。
  - 防护：写操作必须带 `X-Requested-With: renji-admin`；`_dispatch` 里 `read_body()` 会在路由前读完写请求体，避免 keep-alive 连接被未消费的请求体污染。
- 公网发布：GitHub Pages（静态只读前台）https://chao57521.github.io/renji-kb/ ，仓库 https://github.com/chao57521/renji-kb （本地生成目录 build/github-repo/renji-kb，脚本 build/tools/make_github_repo.py；推送后 Pages 自动重建）。完整后台仍由本机 `server.py` + 隧道提供。
