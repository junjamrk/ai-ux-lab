# Case #001 深度拆解：多 Agent 并行研究可视化（Parallel Run Visualization）

- **一手原帖**：[Akash Dey (`@a1x45h`)](https://x.com/a1x45h/status/2131767029338366428) · `2026-12-12 23:04` · 129.3K 浏览 · 1,206 赞 · **1,122 收藏（收藏赞比 93%）**
- **对标中文转发**：[@guanmo_ai](https://x.com/guanmo_ai/status/2135564550095142988) · `2026-12-23 10:34` · 10.3K 浏览 · 128 赞 · **122 收藏（收藏赞比 95%）**
- **核心 UX 原语**：`Parallel Fan-Out → Scannable Micro-Telemetry & Self-Healing → Collapsible Convergence`
- **交互式在线实验室**：运行 `node scripts/serve.mjs` 访问 `http://127.0.0.1:4180`

---

## Layer 1 — 表面视觉与微动效编排（0.0s → 11.9s）

原设计采用极克制的浅色工程画布（外卡 `#F7F8FA` / 内卡 `#FFFFFF` / `1px` 细描边 / 等宽数字 `tabular-nums`），通过 5 个紧凑节奏段完成了从“受理”到“交付”的闭环：

| 时间段 | 阶段 | 关键视觉变化 | 体验意图 |
| :--- | :--- | :--- | :--- |
| `0.0s – 1.1s` | `Planning` | 蓝紫胶囊 `• Planning` + 单行 `Planning tasks` | 瞬间确认任务已受理，消除空白延迟感 |
| `1.1s – 4.3s` | `Fan-Out` | 变形为 `Split into 3 parallel tasks` + 树干连线 + 3 条并行分支与独立计时器 | 把黑盒等待拆为可扫视的并行进度场 |
| `2.8s – 4.0s` | `Self-Heal` | Branch 2 露出红色 `! Rate limited, retrying` 后自愈为 `Retried after rate limit` | 克制暴露真实工程异常与自愈能力，大幅拉高信任感 |
| `4.3s / 4.7s / 6.8s` | `Collapse` | 完成即收敛：绿勾 + 单行结论摘要（如 `✓ Best price $1,849`）+ 冻结耗时与 `>` | 视觉降噪（Progressive Disclosure），注意力自动让给未完成分支 |
| `7.2s – 11.9s` | `Stream` | `Writing answer` 流式输出 1/2/3 编号建议卡，顶栏清空，底部锁死 `11.9s \| 15 Sources \| 17.6k Tokens` | 完成心理闭合，快速过渡到可读可决策结果 |

---

## Layer 2 — 6 态有限状态机（FSM）

```
IDLE → PLANNING → FANNING_OUT → STREAMING_SELF_HEAL → CONVERGING → COMPLETED
                                      │
                                      └─→ ABORTED（需随时可稳定点击的 Stop 锚点）
```

每个子分支拥有独立的子状态机：`queued → running → (retrying | blocked) → done(collapsed | expanded)`。

---

## Layer 3 — 认知心理学底层原理

1. **Operational Transparency（过程透明效应）**：用户看到“3 个子任务正在分别查电机扭矩、实测续航和零售价”时，主观等待感远低于盯着单个“思考中…”转圈动画。
2. **Trust via Controlled Vulnerability（可控容错带来的信任）**：全片最神的一笔是第 2.8 秒的 `Rate limited, retrying`。相比“一路绿灯”的虚假动画，短促、局部且自动恢复的异常提示会向用户释放极强的“真正在干活且很稳”的心理信号。
3. **Progressive Disclosure（完成即退场）**：分支在执行中需要细节（微步骤 + 骨架屏），但完成后用户只关心结论（`$1,849`、`>80 Nm`、`30 km`）。自动折叠把卡片从高噪音过程态迅速降维成高信噪比摘要态。

---

## Layer 4 — 生产排雷：为什么绝不能直接照搬？

### 坑 1：The Moving Stop Button（违背 Fitts's Law）
- **真实证据**：原帖最高赞评论 `@alepouna` 吐槽 *“the stop button that hates you: (nice design but not good UX)”*；`@guanmo_ai` 评论区 `@jen_celeus` 也指出 *“一个交互按钮都会一直变位置”*。
- **根因**：`Stop` 按钮放在底栏 Footer，中间卡片每次展开/折叠都会导致它纵向跳动超 150px。用户发现 Agent 跑偏想急停时极易点偏。
- **生产解法**：将 `Stop / Reset` 锚定到固定顶栏右上角（与状态胶囊同排），纵向漂移恒为 `0px`（已在 Web 实验室中做成可交互 A/B 切换）。

### 坑 2：Unbounded Fan-Out（高并发高度爆炸）
- 3 个并行任务很优雅，但 10–15 个并行 Agent 如果全部垂直展开，高度会直奔 2,000px+。
- **生产解法**：采用「顶部微点阵热力条 + 最多 3 条活跃焦点槽 + 已完成归档」的三层定高架构。

### 坑 3：只展示了“顺风局”（缺少人工介入与冲突裁决）
- 真实系统中既会出现**单分支失败需人工修复（HITL）**，也会出现**多 Agent 结论互相矛盾**。
- **生产解法**：支持单分支内联 Patch + 仅重跑该分支（保留已通过分支缓存）；当结论冲突时显性弹出对质卡片而非强行编造一致结论。

---

## Layer 5 — 抽象原语与 3 个可交互举一反三原型

全部 3 个原型均已在 `web/` 实验室 Tab 03 中可交互运行：

1. **变体 A — `PR Parallel Guard`（AI Coding / DevTools）**：4 路并发代码检查 → Security 发现 SQL 注入标红阻断，另外 3 路绿勾缓存 → 内联点击 `Apply AI Patch & Re-run Security Only` 仅热重跑单分支收敛合并。
2. **变体 B — `Conflict-Aware Due Diligence`（商业尽调 / AI Research）**：官方 99.99% SLA 与社区 3 次区域宕机记录正面冲突 → 收敛阶段弹出冲突对质卡，支持一键切换采信权重并实时重算结论与置信度。
3. **变体 C — `12-Agent Swarm Rail`（大规模集群调度）**：12 格实时点阵矩阵 + 点击钉选任意 Agent + 锁定最多 3 条活跃焦点槽 + 顶栏 0px 零漂移 `Pause/Reset`。
