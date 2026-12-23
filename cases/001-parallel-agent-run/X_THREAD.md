# Case #001 防风控双线分发包（零外链主推 + 延迟首评链接 + 1080p MP4）

- **在线公网永久链接**：https://junjamrk.github.io/ai-ux-lab/cases/001-parallel-agent-run/
- **GitHub 开源仓库**：https://github.com/junjamrk/ai-ux-lab
- **自动录制高清 MP4**：`cases/001-parallel-agent-run/demo.mp4`（1920×1080 / H.264 High / yuv420p / 30fps / faststart）
- **一手引用原帖**：https://x.com/a1x45h/status/2131767029338366428

---

## 防风控发布顺序（严格遵守，保护主号权重）

1. **主推（Quote Repost，零外链）**：通过 X 官方 Web Intent 打开引用转发框（不走脚本强点 Post），拖入 `cases/001-parallel-agent-run/demo.mp4`，直接点 **Post**。
2. **延迟 1–3 分钟发 Reply 1**：把公网实验室链接与 GitHub 仓库链接放到自回复首评里，避开主推外链限流。
3. **顺手续发 Reply 2–4**（间隔 15–30 秒），并在发布后 30 分钟内及时回复评论区互动。

---

## Tweet 1 / 5 · 主推（零外链防限流 · 引用 `@a1x45h` + 上传 `demo.mp4`）

全网都在转 @a1x45h 这条 93% 收藏赞比的「多 Agent 并行交互」，都在喊“做 AI 产品的直接抄作业”。

但我 1:1 复现成可交互网页后，发现直接照抄会踩 3 个生产大坑——其中最致命的一个，连原帖最高赞评论都在吐槽：

「想点 Stop 急停时，按钮一直在上下逃跑（实测漂移超 380px）」👇

我做了原版 vs 生产修复版对比 + 3 个跨场景举一反三原型，在线可玩链接和源码放首评 🧵

---

## Reply 1 / 5 · 首评放公网链接（主推发出 1–3 分钟后回复）

🔗 在线可交互复现实验室（点开直接玩）：
https://junjamrk.github.io/ai-ux-lab/cases/001-parallel-agent-run/

📦 完整源码 + 5 层深度拆解 + 可复用 Agent Skill：
https://github.com/junjamrk/ai-ux-lab

下面展开聊聊：为什么它收藏赞比高达 93%、3 个必踩的生产坑、以及怎么举一反三 👇

---

## Reply 2 / 5 · 为什么原版收藏赞比能冲到 93%？

先说原版牛在哪（最值得吸收的 3 个设计原语）：

1️⃣ 把“黑盒等待 12 秒”变成可扫视的并行进度树（tabular-nums 独立计时器消除等待焦虑）
2️⃣ 第 2.8 秒的「! Rate limited, retrying → 自愈」太绝了：真实暴露小异常并展示自动恢复，比假装一路绿灯更让人信任
3️⃣ 谁先跑完谁立刻折叠成单行绿勾结论，把视觉注意力自动让给还在跑的分支

---

## Reply 3 / 5 · 直接照抄必踩的 3 个生产坑

但落进真实 AI 产品时，原版有 3 个明显盲区：

❌ 坑 1（Fitts's Law 灾难）：Stop 放底栏，卡片展开/折叠把按钮推着跑，急停必点偏 → 修复：锚定到固定顶栏，漂移恒为 0px
❌ 坑 2（并发爆炸）：3 个分支优雅，12 个并行 Agent 高度直接破 2000px
❌ 坑 3（顺风局假设）：没处理「单分支失败需人工介入」和「两个 Agent 结论打架」

---

## Reply 4 / 5 · 深度举一反三（3 个可玩的跨场景原型）

把原版抽象成一条通用原语：
Parallel Fan-Out → Micro-Telemetry & Self-Healing → Collapsible Convergence

我在实验室里做了 3 个跨场景可交互原型，分别补齐这 3 个盲区：
🔧 变体 A（AI Code Review）：安全扫描标红阻断 → 内联一键 Apply Patch 仅热重跑单分支
⚖️ 变体 B（商业尽调）：官方 99.99% SLA vs 社区 3 次宕机 → 冲突证据对质 + 权重裁决
🕸️ 变体 C（12-Agent 集群）：12 格点阵热力条 + 最多展 3 条焦点槽，高并发永不爆高度

👏 原创致敬 @a1x45h（calcutta.studio）· 下期想看哪个 AI 交互复现？评论区甩链接 👇
