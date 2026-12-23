# AI UX Lab — 标杆级交互复现、深度拆解与举一反三工程体系

> **定位**：对标并全面升级 `@guanmo_ai` 的策展模型——不止于“搬运 10 秒视频 + 一句话推荐”，而是建立一套 **Discovery（高信噪比溯源）→ Teardown（5层深度拆解）→ Web Lab（1:1 像素级可交互复现 + 生产缺陷修复）→ Extrapolation（跨场景可交互举一反三）→ Distribution（X 爆款引流 + GitHub 开源沉淀）** 的完整闭环。

## 1. 仓库架构与唯一事实源

- `data/seed-sources.json`：分级种子信息源（Tier 1 一线 Design Engineers / AI UX 创作者、Tier 2 上游开源策展库、Tier 3 反向信号雷达）。
- `data/cases.json`：案例唯一结构化数据源，驱动 Web 实验室与文档索引。
- `docs/DISCOVERY.md`：信息源发现、信号量化阈值（Bookmark:Like 收藏赞比、评论区痛点信号）与一手原帖强回溯规则。
- `docs/QUALITY.md`：准入红线、负面排除清单与「降维打击 4 要素」验收标准。
- `docs/TEARDOWN_FRAMEWORK.md`：5 层深度拆解标准模板（表面动效 → 状态机 → 认知心理学 → 生产工程坑 → 举一反三原语）。
- `docs/DAILY_WORKFLOW.md`：每日 30 分钟冷启动采集 + 单案例 2 小时深度交付 SOP。
- `.agents/skills/ux-case-pipeline/SKILL.md`：面向 AI Agent 的可执行 Skill——以后只要输入任意一条 X 原帖链接，即可按固定流程产出完整案例包。
- `cases/<id>-<slug>/`：每个案例的深度文章（`TEARDOWN.md`）与双线社媒分发包（`X_THREAD.md`）。
- `web/`：零依赖、可直接本地预览或一键部署 GitHub Pages / Vercel 的交互式 Web 复现实验室（含 1:1 复现 + X-Ray 状态机透视 + 原版/修复版对比 + 5 层拆解 + 3 个可交互举一反三原型 + 分发对比视图）。

## 2. 案例状态流转（5-Stage Pipeline）

1. `signal`：在信息流或上游仓库捕获高收藏赞比线索（尚未溯源）。
2. `sourced`：已回溯到一手 X 原帖，提取作者、时间、数据、逐帧交互拆解与评论区真实批评。
3. `reproduced`：已完成 1:1 可交互 Web 复现 + 参数调节面板 + 生产缺陷对比开关。
4. `extrapolated`：已抽象出核心 UX 原语，并完成至少 3 个跨领域可交互变体原型。
5. `published`：已完成深度文章、X 爆款发布包、本地浏览器视觉验收并发布上线。

## 3. 核心工程约束

- **绝对尊重一手版权与溯源**：每条案例必须标注原始创作者 Handle、原帖链接与发布时间，绝不隐去原出处或以二次搬运账号冒充源头。
- **拒绝“只吹不拆”**：每篇深度拆解必须包含至少 2 个**生产环境边界缺陷 / 反模式**（如 Fitts's Law 按钮漂移、高并发高度爆炸、冲突证据处理），并在 Web 实验室中给出可体验的修复版。
- **举一反三必须“能点能玩”**：禁止用三行文字敷衍“还可以用在电商/编程/金融”，必须把核心 UX 原语落成真实可交互的跨场景 Web 原型。
- **本地运行**：
  ```bash
  node scripts/serve.mjs
  # 默认启动在 http://127.0.0.1:4180
  ```

## 4. Agent 入口

执行新案例采集、拆解、Web 复现或举一反三前，优先阅读：
1. `.agents/skills/ux-case-pipeline/SKILL.md`
2. `docs/DISCOVERY.md`
3. `docs/QUALITY.md`
4. `docs/TEARDOWN_FRAMEWORK.md`
