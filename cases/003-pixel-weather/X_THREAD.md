# Case #003 防风控双线分发包

- **在线公网永久链接**：https://junjamrk.github.io/ai-ux-lab/cases/003-pixel-weather/
- **GitHub 仓库**：https://github.com/junjamrk/ai-ux-lab
- **自动录制高清 MP4**：`cases/003-pixel-weather/demo.mp4`
- **引用原帖**：https://x.com/AadiChowdhury7/status/2135593746108387464

---

## Tweet 1 · 主推（零外链防限流 + 原生 MP4）

评论区全在问「这个像素天气小组件在哪下载」，但它目前只是条 9 秒概念视频——我直接用纯 Web 1:1 复刻出来了，现在就能动手拖着玩：

4×4 Bayer 像素抖动天空 + 湖面实时倒影 + 3pm 暴雨雷电反色闪光 + 顶部像素数字滚轮 + 底部 24 小时变体滑块（太阳/雨滴/弯月）👇

还顺手补了生产级 Studio Pro 模式，并把这套引擎举一反三成 3 个新场景（潮汐灯塔 / AI 算力负载 / 书桌专注力）

纯英文在线可玩永久链接放首评 🧵

---

## Reply 1

🔗 在线直接动手拖着玩（1:1 复现 + Studio Pro + 3 个 60fps 像素变体）：
https://junjamrk.github.io/ai-ux-lab/cases/003-pixel-weather/

📦 开源源码（零依赖 Canvas 4×4 Bayer 抖动引擎）：
https://github.com/junjamrk/ai-ux-lab

拆解一下为什么这条像素天气让人上瘾、落进生产要避哪 2 个坑，以及怎么举一反三 👇

---

## Reply 2

原版 @AadiChowdhury7 最戳人的 4 个微交互细节：

1️⃣ 4×4 Bayer 有序抖动：不是普通渐变色，每个天空/湖面像素都带复古像素颗粒感
2️⃣ 固定地标放大时间感：山峰、湖边木屋、小船和芦苇全程不动，拖动时间轴时木屋暖灯在黄昏自动点亮、湖面倒影随波晃动
3️⃣ 像素数字滚轮：右上角温度用 1px 描边点阵字 + 垂直弹簧槽位滚动，复古但丝滑
4️⃣ 底部滑块会变形：24 小时柱状图上滑块随天气自动切换成像素太阳 / 云朵 / 雨滴 / 弯月

---

## Reply 3

但如果直接上线真实产品，原版有 2 个必须修的生产细节（我在底部加了 Original vs Studio Pro 一键切换）：

❌ 坑 1（夜间闪盲风险）：3pm 暴雨时的全卡片负片反色闪光发 X 很炸裂，但夜里查天气极易刺眼且触碰光敏无障碍红线
✅ Studio Pro 修复：改为局部云层雷光照明，保留暴雨张力同时护眼

❌ 坑 2（信息密度过低）：纯温度看不到湿度/风速/紫外线
✅ 修复：不破坏天空画面，在副标题下藏一条毛玻璃微指标胶囊（Hum / Wind / UV）

---

## Reply 4

把底层交互原语抽象出来：
Ambient Pixel-Dithered Living Canvas → 24-Slot Histogram Scrubber → Morphing Pixel Thumb

用同一套 60fps 像素引擎做了 3 个可直接拖着玩的跨场景迁移：
🌊 Ocean Tide（Big Sur）：拖动时间轴，真实海平面沿悬崖涨落 + 夜晚灯塔旋转光束扫过海面
🔥 Server Pulse（us-east-1）：AI 集群从 18% 翡翠待机飙到 94% 熔岩过载，两侧扩容 GPU 机柜自动点亮
☕ Focus Orbit（Studio Flow）：高窗书桌随昼夜切天光、咖啡袅袅冒烟，入夜台灯自动暖光亮起

👏 原创致敬 @AadiChowdhury7
