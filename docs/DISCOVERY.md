# Discovery & Sourcing Spec（信息源发现与一手溯源规范）

> 目标：系统性复制 `@guanmo_ai` 的高纯度信息捕获能力，并在「信号量化」与「评论区痛点挖掘」上领先一个身位。

## 1. 三层信息源雷达（Seed Source Pyramid）

### Tier 1 — 一线原生创作者（直接关注，保持 Following ≤ 300）
只关注**亲自写代码/做高保真原型**的海外 Design Engineer 与 AI 产品设计师，绝不混入泛新闻、情绪号或二手营销号：
- **核心特征**：常发 7–45 秒录屏 Demo、讨论弹簧物理/微交互细节、发布开源组件库或产品交互探索。
- **典型名单**（详见 `data/seed-sources.json`）：`@a1x45h`、`@Designer_Elo`、`@raunofreiberg`、`@emilkowalski_`、`@jakubkrehel`、`@benji_xyz`、`@pacocoursey`、`@radiofun8`、`@Ryan__Stephen`、`@shadcn`。

### Tier 2 — 上游聚合策展源（用于找线索，绝不直接照搬）
将以下开源图鉴与精选库作为“二次雷达”，每周扫描新增条目，但**强制回溯到原帖**：
- `guanmo-ai/awesome-ai-motion`（重点查 `data/cases.json` 与 `THIRD_PARTY.md` 里的海外原作者 Handle）
- `guanmo-ai/ui-moments`（查看 `CREDITS.md` 与交互原型模式）
- `opus-video-prompts` / *Awesome Claude Video* / 独立设计工坊展示站（如 `calcutta.studio`、`emilkowal.ski`、`rauno.me`）

### Tier 3 — 关键词与高级搜索公式（X Advanced Search）
每天花 5 分钟跑 3 条高信噪比搜索指令：
1. **高收藏微交互 Demo**：`("micro-interaction" OR "parallel run" OR "agent UI" OR "generative UI") filter:native_video min_faves:150 -filter:retweets`
2. **Design Engineer 原创实验**：`("design engineering" OR "spring physics" OR "layout transition" OR "built this") filter:native_video min_faves:100 -filter:retweets`
3. **高痛点 AI UX 讨论**：`("agent UX" OR "multi-agent" OR "streaming UI") ("design" OR "interaction") filter:videos min_faves:80`

---

## 2. 量化选品信号（怎么一眼识别“真好东西”）

相比只看点赞数，Design Engineering 赛道的**黄金指标是收藏赞比（Bookmark / Like Ratio）**：

| 指标 | 合格线 | 爆款标杆线（如 Case #001） | 说明 |
| :--- | :--- | :--- | :--- |
| **Bookmark : Like 比例** | ≥ 0.45 | **≥ 0.80**（`@a1x45h` 原帖达 **0.93**！） | 收藏接近甚至超过点赞，说明大家不是看个热闹，而是真想“留着以后抄作业” |
| **评论区“求链接/挑刺”密度** | 有明确询问实现方式 | 出现“求源码/链接”+“资深从业者指出具体 UX 缺陷” | **评论区的吐槽就是你“增深度 + 修复版复现”的现成弹药！** |
| **视觉信息密度** | 10 秒内看懂交互机制 | 具备清晰的状态机演变（至少 3 个显著状态阶段） | 单纯炫酷滤镜不选；具备可抽象交互原语的优先 |

---

## 3. 强制一手溯源协议（Anti-Secondhand Rule）

任何线索进入候选池前，必须完成以下 5 项核验并写入 `data/cases.json`：
1. **定位真正原作者**：如果是通过中文/英文搬运号看到的（如 X 视频右下角的 `From XXX` 水印），必须穿透点击回到最原始推文。
2. **记录原始数据快照**：原帖 URL、作者 Handle 与简介、发布日期、Views / Likes / Bookmarks / Bookmark-to-Like 比例。
3. **逐帧拆解时间轴**：把 10–30 秒视频按关键状态切分为 4–6 个时间节点（精确到文案、配色、图标、数字格式、异常处理态）。
4. **抓取评论区高价值反馈**：记录至少 2 条真实用户或同行的批评/追问——这直接决定深度拆解里的“反模式 & 生产修复”章节。
5. **算法正反馈养号**：只对 Tier 1 级别高质交互视频点收藏、完整看完、有价值评论；对泛新闻和营销号零停留直接划走。
