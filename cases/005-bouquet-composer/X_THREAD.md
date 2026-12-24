# Case #005 防风控双线分发包

- **在线公网永久链接**：https://junjamrk.github.io/ai-ux-lab/cases/005-bouquet-composer/
- **GitHub 仓库**：https://github.com/junjamrk/ai-ux-lab
- **自动录制高清 MP4**：`cases/005-bouquet-composer/demo.mp4`
- **引用原帖**：https://x.com/heysatya_/status/2135724730506518775

---

## Tweet 1 · 主推（零外链防限流 + 原生 MP4）

发出去 14 小时破 4.7 万浏览、评论区都在问「is this working / 能直接玩吗」的治愈系插花送花 App，我做成可直接动手插花并上滑寄出的网页版了：

1:1 复现 @heysatya_ 的点花入瓶、3 款花瓶滑动切换、牛皮纸丝带打包与「上滑寄出」，还补了 Studio Pro 模式（点花直接拔出 + 防误触张力条 + 寄出 Undo 撤回），并把底层交互举一反三到 3 个新场景（手冲抹茶杯 / 黑胶歌单 / 治愈礼盒）。

在线可玩永久链接放首评 🧵

---

## Reply 1（主推发出 1–3 分钟后发布）

🔗 在线直接动手插花、打包、上滑寄出（1:1 复现 + Studio Pro + 3 个 60fps 跨场景变体）：
https://junjamrk.github.io/ai-ux-lab/cases/005-bouquet-composer/

📦 开源零依赖源码（纯 SVG 植物渲染 + 手势物理引擎）与 5 层深度拆解：
https://github.com/junjamrk/ai-ux-lab

拆解一下为什么这条极简送花交互让人瞬间心动、落进真实产品要避哪 2 个坑，以及怎么举一反三 👇

---

## Reply 2

原版 @heysatya_（4.7 万浏览 / 68% 收藏赞比）最打动人的 4 个交互细节：

1️⃣ 零表单电商：去掉尺码/加购/结算页，底部直接摊开一排真实花材，点一枝就按花艺角度弹簧插进瓶口，右上角 `Wrap $59` 实时滚价
2️⃣ 物理滑瓶：右侧花瓶按钮切出「三款花瓶横向透视滑轨」（钴蓝釉 / 竖纹白陶 / 原色赤陶），左右露边像在桌面上推花瓶
3️⃣ 仪式感打包：点 Wrap 瞬间花瓶化为折纸牛皮纸 + 红缎带蝴蝶结，顶栏直接变手写贺卡输入框
4️⃣ 情感闭环：上滑寄出 → `Arrived` 弹出妈妈的两条回复气泡（"You remembered the peonies."）+ `Send some to Maya` 裂变按钮

---

## Reply 3

但如果直接上线真实交易产品，原版有 2 个必须修的生产 UX 坑（底部可切换 Original vs Studio Pro 对比）：

❌ 坑 1（只能加不能删）：点多枝后想换掉某朵花只能重来，且花茎过场会穿模盖住花瓶外壁
✅ Studio Pro 修复：点花束里任意一朵花直接单独拔出回退总价，修复瓶口层级遮罩，并补了花艺配比胶囊与 `IRL Florist / Digital Card` 切换（回应评论区最高频提问）

❌ 坑 2（底部误滑直接扣款 $59）：`Flick it up to send` 紧贴 iPhone Home Bar，极易误触寄出且无撤回
✅ 修复：拖动时显示张力锁定进度条（拉到阈值变绿才解锁）+ 寄出瞬间弹出 2.4 秒黑色 `Undo` 撤回胶囊

---

## Reply 4

把底层交互原语抽象成一句话：
Tactile Ingredient Tray → Direct-Manipulation Vessel Staging → Ceremonial Wrap & Flick-to-Dispatch

用同一套持久化 DOM + 手势引擎迁移到 3 个高情绪价值消费场景：
🍵 Matcha Bar（手冲饮品）：点选燕麦奶/抹茶/柚子/奶盖分层注杯，扣上纸套杯盖上滑送咖啡
💿 Vinyl Mixtape（黑胶歌单）：点歌在旋转黑胶上刻出彩色音轨环，推进红腰封亚麻封套上滑寄出
🎁 Care Box（治愈礼盒）：点选雪松香薰/黑巧/拍立得装进六格礼盒，合盖火漆印封箱上滑发货

👏 原创致敬 @heysatya_
