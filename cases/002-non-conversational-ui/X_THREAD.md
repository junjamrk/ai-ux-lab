# Case #002 防风控双线分发包

- **在线公网永久链接**：https://junjamrk.github.io/ai-ux-lab/cases/002-non-conversational-ui/
- **GitHub 仓库**：https://github.com/junjamrk/ai-ux-lab
- **自动录制高清 MP4**：`cases/002-non-conversational-ui/demo.mp4`
- **引用原帖**：https://x.com/rakshaa_t/status/2129582928070144492

---

## Tweet 1 · 主推（零外链防限流 + 原生 MP4）

这条被收藏了 1,223 次的「非对话式 AI 交互」太惊艳了——把整句自然语言直接变成可点击控件：

但我 1:1 复现后补了一个真实生产必加的护栏：涉及扣款绝不能“误触即付”，于是加了 Safe Guard（长按确认 + 5 秒可撤销），并举一反三做了 3 个高频场景（会议迟到 / 灰度发布 / 改签航班）👇

纯英文可交互体验链接放首评 🧵

---

## Reply 1

🔗 在线直接上手玩（复现 + Safe Guard + 3 个举一反三变体）：
https://junjamrk.github.io/ai-ux-lab/cases/002-non-conversational-ui/

📦 开源仓库：
https://github.com/junjamrk/ai-ux-lab

为什么说「句子即控件（Sentence-as-Control）」是下一代 Agent UI 的标准范式？往下看 👇

---

## Reply 2

原版 @rakshaa_t 做对的 3 个极简细节：

1️⃣ 告别聊天框打字：AI 已经帮你选好上次用的卡，要换卡直接点句子里的 [Amex 1009] 原地切换
2️⃣ 空间化状态反馈：点击付款后 Not now 丝滑收起，按钮拉伸变绿 + 卡片内边缘泛出柔和绿光，一眼确认已完成
3️⃣ 极克制的视觉层级：聊天输入框退居底部灰态，只在需要兜底时才用

---

## Reply 3

但直接抄进真实支付 / 生产操作会有一个致命风险：

❌ 单击即扣款 = 极易误触（滑屏、误点都会触发不可逆操作）
✅ Safe Guard 升级解法：不破坏极简美学，把按钮升级为「0.6s 长按填充确认 + 5 秒内联 Undo 撤销窗口」，既保留零打字丝滑感，又守住生产安全底线

---

## Reply 4

把核心原语抽象出来：
Sentence-as-Control → Inline Token Swap → Single-Morph Spatial Confirmation

实验室里顺手做了 3 个可直接点着玩的跨场景迁移：
📅 Meeting Pulse：点 Running late 弹出 +5m/+10m 快捷胶囊一键群发通知
🚀 Deploy Guard：句子里原地切区域与灰度比例（10% → 50%），发完自带内联 Rollback
✈️ Flight Rebook：句子里原地切航班时间与座位，一键刷新登机牌

👏 致敬原创 @rakshaa_t (raksha.design)
