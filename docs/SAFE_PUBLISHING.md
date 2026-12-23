# 2026 X（Twitter）防风控安全发布方案（社区最佳实践）

> 核心底线：**绝不为了省 1 次鼠标点击，拿真实主号（`@Gmine_Real`）去赌 X 的 2025/2026 反机器人风控与 Shadowban（限流/搜不到/锁号）。**

## 1. 社区 4 大发布方案风控对比

| 发布路径 | 封号 / 限流风险 | 成本 | 是否支持原生视频 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| **方案 A：官方 Web Intent 唤起 + 本机 MP4 拖入 + 人工点 Post（本工作流默认）** | **零风险** | 免费 | ✅（拖入自动录好的 `demo.mp4`） | 个人主号最稳方案：录制、部署、公网链接、文案全部自动产出，**零自动化触碰 X DOM**，人只做最后一次确认点击 |
| **方案 B：官方 X API v2（Pay-Per-Use）**（已内置 `scripts/publish-x-api.mjs`） | **极低**（官方白名单） | 约 $0.015/条纯视频贴；带外链约 $0.20/条 | ✅（`POST /2/media/upload` v2 四步流） | 需要完全无人值守定时发布时启用；同样遵循“主推无外链 + 延迟首评放链接” |
| **方案 C：Typefully / Buffer 等官方授权客户端** | **极低** | 订阅制 | ✅ | 多账号或长期日更定时队列，自带延迟首评插链接功能 |
| **方案 D：Playwright / CDP 脚本强行填表并点击 X 的 Post 按钮** | **极高** | 免费 | ⚠️ 易触发 FunCaptcha / 隐藏限流 | **本仓库明确禁止对主号使用！** X 对 `navigator.webdriver`、瞬时 `fill()`、无轨迹点击和异常行为极其敏感 |

---

## 2. 避免“发出去没人看”（外链限流 & 算法降权）的 4 条铁律

1. **主推绝不带外部 URL（防 50%–90% 流量腰斩）**
   - 主推只包含：**强反差钩子文案 + 引用原帖（Quote Tweet）+ 原生上传的 1080p MP4 视频**。
   - 不要贴外链（也不要贴 YouTube/B站链接），把用户停留时长（Dwell Time）留在 X 站内。
2. **公网链接放「首评 Reply 1」（发布后延迟 1–3 分钟）**
   - 主推发出后，隔 1–3 分钟在自己主推下回复 Reply 1，贴上在线实验室公网链接（`https://junjamrk.github.io/ai-ux-lab/`）与 GitHub 仓库链接。
   - 既避开主推外链过滤，又省掉 X API 带外链的 13 倍高价（$0.20 vs $0.015）。
3. **视频规格与唯一哈希防重（已内置到 `scripts/record-demo.mjs`）**
   - 严格按 X 原生推荐编码：MP4 容器、`libx264` High Profile、`yuv420p`、30fps 恒定帧率、`+faststart`。
   - 每次转码自动写入唯一 metadata 注释，避免同一二进制文件哈希重复上传触发垃圾内容检测。
4. **发帖后 30 分钟内触发 Author-Reply 超级加权**
   - X 开源推荐算法里，**“读者评论 + 原作者回复互动”** 权重远高于点赞；主推发完后及时回复前几条评论，扩散量可放大数倍。

---

## 3. 本工作流如何实现「你只点一下转发，其余全自动」

运行一键总控命令（或直接丢新 X 链接给 Agent）：

```bash
node scripts/workflow.mjs --case 001 --open
```

脚本自动完成全部脏活累活：
1. **自动同步数据** → 校验并同步 `data/*.json` 到 `web/data/`。
2. **自动录制 1080p 高清视频** → 后台无头 Chrome 自动演出 20 秒 Screen-Studio 风格对比剧本 + `ffmpeg` 产出 `cases/001-parallel-agent-run/demo.mp4`（不碰你的日常 Chrome 窗口）。
3. **自动部署公网链接** → `git push` 到 `junjamrk/ai-ux-lab` 触发 GitHub Pages 自动上线 `https://junjamrk.github.io/ai-ux-lab/`。
4. **安全唤起官方发布框** → 自动在 Finder 高亮选中 `demo.mp4`，并打开 X 官方 `https://x.com/intent/tweet?...` 引用转发框（已预填零外链主推文案 + 自动引用原帖）。
5. **你唯一要做的动作**：把 Finder 里高亮的 `demo.mp4` 拖进 X 发帖框，点一下蓝色 **Post**；2 分钟后点开首评复制 Reply 1（含公网链接）发出即可。

> 如果未来你开通了 X Developer API v2（OAuth 2.0 User Context，含 `tweet.write` + `media.write`），把 `X_ACCESS_TOKEN` 写进环境变量，改跑 `node scripts/publish-x-api.mjs --case 001 --execute` 即可连最后一步也走官方白名单 API 自动发完！
