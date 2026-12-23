# AI UX Lab — 深度交互策展、Web 复现与举一反三实验室

> 不止于“转一段 10 秒概念视频 + 一句直接抄作业”。
> 我们把顶级海外 Design Engineering & AI UX 案例，系统化打造成 **一手溯源 · 5 层深度拆解 · 1:1 可交互 Web 复现（含生产排雷对比）· 3 大跨场景举一反三原型 · X + GitHub 双线资产**。

## 快速启动本地 Web 实验室

零外部依赖，直接用 Node 启动：

```bash
node scripts/serve.mjs
```

浏览器打开：`http://127.0.0.1:4180`

## 已完成标杆样板

### Case #001 — 多 Agent 并行研究可视化（Parallel Run Visualization）
- **一手溯源**：[Akash Dey (`@a1x45h`)](https://x.com/a1x45h/status/2131767029338366428) · 129.3K 浏览 · 93% 收藏赞比（1,122 Bookmarks / 1,206 Likes）
- **对标中文转发**：[@guanmo_ai](https://x.com/guanmo_ai/status/2135564550095142988)（仅附一句“做 AI 产品的直接抄作业”，未提供链接、代码与生产缺陷预警）
- **本仓库降维升级**：
  1. **1:1 可交互复现**：完整还原 `Planning → 3 Parallel Tasks → 2.8s Rate Limit Retry → Auto Collapse → Streaming Answer` 全流程，且每个已折叠分支可真正点击展开查细节。
  2. **原版 vs 生产修复版 A/B 切换**：亲手体验原版评论区最高赞吐槽的 *“The Moving Stop Button”*（动态高度导致 Stop 按钮上下乱跳，违背 Fitts's Law），一键切到固定安全顶栏修复版。
  3. **X-Ray 状态机透视 + 调参面板**：实时观察 FSM 状态切换、耗时统计、倍速与限流注入。
  4. **3 个可交互举一反三原型**：
     - 变体 A：**AI 代码审查与内联修复流**（解决局部失败 + 人工一键修复单分支热重跑）
     - 变体 B：**商业尽调冲突裁决研究流**（解决多 Agent 结论打架时的冲突对质与置信度收敛）
     - 变体 C：**12-Agent 集群调度视图**（解决高并发高度爆炸问题：点阵矩阵 + 活跃焦点槽 + 固定中止区）
- **文档资产**：[深度拆解 TEARDOWN.md](cases/001-parallel-agent-run/TEARDOWN.md) · [X 爆款发布包 X_THREAD.md](cases/001-parallel-agent-run/X_THREAD.md)

## 体系与可复用 Skill

- 仓库总纲与工作流：[AGENTS.md](AGENTS.md)
- 信息源与量化筛选雷达：[docs/DISCOVERY.md](docs/DISCOVERY.md) · [data/seed-sources.json](data/seed-sources.json)
- 质量红线与降维打击验收标准：[docs/QUALITY.md](docs/QUALITY.md)
- 5 层深度拆解模板：[docs/TEARDOWN_FRAMEWORK.md](docs/TEARDOWN_FRAMEWORK.md)
- 每日 30 分钟冷启动 + 单案 SOP：[docs/DAILY_WORKFLOW.md](docs/DAILY_WORKFLOW.md)
- 一键复用 Agent Skill：[.agents/skills/ux-case-pipeline/SKILL.md](.agents/skills/ux-case-pipeline/SKILL.md)
