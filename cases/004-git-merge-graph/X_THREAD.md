# Case #004 防风控双线分发包

- **在线公网永久链接**：https://junjamrk.github.io/ai-ux-lab/cases/004-git-merge-graph/
- **GitHub 仓库**：https://github.com/junjamrk/ai-ux-lab
- **自动录制高清 MP4**：`cases/004-git-merge-graph/demo.mp4`
- **引用原帖**：https://x.com/pitus_/status/2111519352503873866

---

## Tweet 1 · 主推（零外链防限流 + 原生 MP4）

连 Rasmus Andersson (@rsms) 都在评论区催「Pls」的 Git 合并冲突神级交互，目前还没开源——现在可以直接动手点了：

复现了 @pitus_ 原版 30 秒 PR 节点图动画，还补了 Studio Pro 模式（合并后即时语义影响高亮 + 单块一键 Undo），并举一反三成 3 个可直接交互的新场景（配置中心 Diff 审批 / 多 Agent 观点裁决 / 合同红线修订）。

在线可玩永久链接放首评 🧵

---

## Reply 1（主推发出 1–3 分钟后发布）

🔗 在线直接动手点（1:1 复现 + Studio Pro + 3 个 60fps 跨场景变体）：
https://junjamrk.github.io/ai-ux-lab/cases/004-git-merge-graph/

📦 开源零依赖源码与 5 层深度拆解：
https://github.com/junjamrk/ai-ux-lab

拆解一下为什么这条交互让 2,000+ 人疯狂收藏，落进生产要补哪 2 个能力，以及怎么跨场景举一反三 👇

---

## Reply 2

原版 @pitus_（14.4 万浏览 / 82% 收藏赞比）最惊艳的 4 个微交互：

1️⃣ 用 3 泳道 SVG 提交图取代一堵墙的 `<<<<<<< HEAD` 冲突文本，直接把 (1)(2) 冲突徽章贴在 Lena 的两条提交上，一眼看懂是谁改了哪条分支
2️⃣ 解决进度从 3 → 2 → 1 → ✓，绿色勾号逐个亮起，上方虚线实时从琥珀警告转为翠绿就绪
3️⃣ CI 状态胶囊悬浮弹窗：Tests / Lint / Types / Preview 细节按需浮出，零信息过载
4️⃣ 点击 Merge 瞬间紫色光环扩散 + 文字乱码解扰成 Merged into main + 整条蓝线渐变 GitHub 紫

---

## Reply 3

但如果直接放进生产环境，原版有 2 个必须补齐的缺口（顶部可切换 Original vs Studio Pro 直观对比）：

❌ 缺口 1（黑盒自动合并）：点完 Resolve conflicts 只看到 1/3→3/3 进度条，看不到具体保留了哪边、会不会误删同事刚加的密钥轮换
✅ Studio Pro 修复：行内滑开语义冲突卡片，三选一胶囊即时高亮下游影响（选 Keep Yours 立刻亮起琥珀警告「2 tests fail · 丢失密钥轮换」，选 Combine Both 转绿）

❌ 缺口 2（无单块回滚）：一旦点完想改主意只能推倒重来
✅ 修复：每个决策自带一键 Undo，单块回滚后仅该行从绿 ✓ 弹回琥珀 (1)，顶部状态实时回退

---

## Reply 4

提炼底层交互原语：
Raw Diff Noise → Semantic Conflict Card → Tactile Pick & Instant Convergence

用同一套持久化 DOM + 60fps 图形引擎做了 3 个能直接点着玩的迁移：
⚙️ Config Diff（配置中心审批）：prod vs canary-eu 3 项参数漂移，即时显示 240k req/s 爆炸半径与单键回滚
🤖 Agent Debate（多 Agent 冲突裁决）：Research / Finance / Risk 观点碰撞，实时算毛利率与合规敞口
📄 Redline Sync（合同条款红线修订）：法务与外部律师 3 处红线拉扯，即时标注 High/Low 风险等级后签发 Clean Copy

👏 原创致敬 @pitus_
