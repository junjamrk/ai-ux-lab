export const TEARDOWN_DATA = {
  timelineRows: [
    {
      time: '0.0s – 1.1s',
      state: 'PLANNING',
      visual: '顶栏蓝紫胶囊 `• Planning`，内卡片单行蓝环 Spinner `Planning tasks`，底部计时器 `0.7s` 起跳。',
      purpose: '先给“任务已受理”的瞬时确认（<100ms 响应感），避免空白等待。',
    },
    {
      time: '1.1s – 4.3s',
      state: 'PARALLEL FAN-OUT',
      visual: '标题变形为分支图标 `Split into 3 parallel tasks`，胶囊变 `• 3 working`，树干连线依次展开 3 条并行子 Agent，每条自带独立等宽计时器与微步骤。',
      purpose: '把黑盒“思考中…”拆成可扫视的并行进度场，制造“3 个专家同时为你干活”的掌控感。',
    },
    {
      time: '2.8s – 4.0s',
      state: 'SELF-HEALING RETRY',
      visual: 'Branch 2 显性弹出红色 `! Rate limited, retrying`，随后自愈为 `Retried after rate limit` 并继续执行。',
      purpose: '神来之笔：克制暴露“遇到限流但已自动处理”，比虚假的“一路绿灯”大幅提升系统可信度。',
    },
    {
      time: '4.3s / 4.7s / 6.8s',
      state: 'PROGRESSIVE COLLAPSE',
      visual: '谁先完成谁先收敛：Spinner → 实心绿勾，多行过程折叠为单行结论摘要（如 `✓ Best price $1,849`），右侧露出冻结耗时与 `>` 折叠箭头。',
      purpose: '视觉降噪（Progressive Disclosure）：完成即退场，把注意力自动让渡给仍在跑的分支。',
    },
    {
      time: '7.2s – 11.9s',
      state: 'CONVERGENCE & STREAM',
      visual: '新增 `Writing answer` 节点，结论以柔和流式节奏输出（1/2/3 编号卡片），最终顶栏状态清空，底部锁定 `11.9s | 15 Sources | 17.6k Tokens`，`Stop` 切为 `Reset`。',
      purpose: '从“过程透明”丝滑切到“决策可行动”，完成 Zeigarnik 心理闭合。',
    },
  ],
  fsmStates: [
    { name: 'IDLE', trigger: '用户提交问题', ui: '紧凑卡片就绪', userAction: 'Start' },
    { name: 'PLANNING', trigger: '后端开始任务拆解', ui: '单行 Spinner + Planning 胶囊', userAction: 'Stop（必须锚定不漂移）' },
    { name: 'FANNING_OUT', trigger: '返回 Sub-Agent 计划树', ui: '树干连线展开 + 40–90ms Stagger 入场', userAction: 'Stop / 局部悬停' },
    { name: 'STREAMING_SELF_HEAL', trigger: 'SSE 推送步骤 / 429 限流', ui: '独立计时器 + 局部红态重试提示', userAction: 'Stop / 手动重试单分支' },
    { name: 'CONVERGING', trigger: '全部分支完成并折叠', ui: '绿勾单行摘要 + Writing answer 流式输出', userAction: '点击任意 `>` 展开核验溯源' },
    { name: 'COMPLETED', trigger: '最终答案流结束', ui: '顶栏清空 + 指标冻结 + Reset 按钮', userAction: 'Expand / Copy / Reset' },
  ],
  productionBugs: [
    {
      title: '坑 1：The Moving Stop Button（违背 Fitts\'s Law 的“逃跑按钮”）',
      evidence: '原帖高赞评论 @alepouna 直言 “the stop button that hates you”；@guanmo_ai 评论区 @jen_celeus 也一眼指出“交互按钮一直变位置”。',
      why: 'Stop 按钮被放在底部 Footer，而中间的树状面板在展开与自动折叠时高度剧烈变化（实测上下漂移超 150px）。用户看到 Agent 跑偏想急停时，鼠标刚移过去按钮就跳走了。',
      fix: '生产修复版直接把 Stop/Reset 锚定在固定顶栏右上角（与 Status Pill 同排），整个运行期间按钮纵向漂移恒为 0px。',
    },
    {
      title: '坑 2：Unbounded Fan-Out（超过 5 个并行 Agent 高度爆炸）',
      evidence: '概念视频里只有 3 个分支，所以总高度优雅可控。',
      why: '真实 Deep Research 或多文件代码 Agent 常并发 8–15 个任务。如果全部同时垂直展开，卡片会瞬间拉长到 2,000px+，彻底破坏“一眼扫视全局”的核心优势。',
      fix: '见 Tab 03「变体 C：12-Agent 集群调度视图」——采用「顶部点阵热力条 + 最多 3 条活跃焦点槽 + 已完成自动归档胶囊」的三层定高架构。',
    },
    {
      title: '坑 3：只展示了“顺风局”（缺少人工介入与冲突裁决）',
      evidence: '原视频中 3 个 Agent 全部成功且结论完全一致（完美推荐 Vela Trail）。',
      why: '真实生产中经常遇到两种硬骨头：(1) 某条关键分支报错阻断需要人工确认/修复；(2) Agent A 和 Agent C 查到的事实互相打架。硬拼单一答案只会制造幻觉。',
      fix: '见 Tab 03「变体 A（内联热修复 + 单分支重跑）」与「变体 B（多源冲突对质 + 权重裁决卡片）」。',
    },
  ],
  codeSnippets: [
    {
      filename: 'types/parallel-run-fsm.ts',
      code: `export type BranchStatus = 'queued' | 'running' | 'retrying' | 'blocked' | 'done';

export interface AgentBranch {
  id: string;
  title: string;
  status: BranchStatus;
  elapsedMs: number;
  steps: { icon: string; text: string; tone?: 'normal' | 'error' | 'recovered' }[];
  summary?: string;          // 完成后折叠成的单行绿勾摘要
  sources: string[];         // 点击 > 展开时展示的真实溯源
  conflictWith?: string;     // 举一反三：标记与其他分支的证据冲突
}

export interface ParallelRunState {
  phase: 'idle' | 'planning' | 'running' | 'writing' | 'completed' | 'aborted';
  anchorStopInHeader: true;  // 生产强制约束：禁止 Stop 按钮放进动态高度 Footer
  maxExpandedLanes: 3;       // 生产防爆炸约束：并发 > 3 时启用 Spotlight 焦点槽
  branches: AgentBranch[];
}`,
    },
    {
      filename: 'styles/zero-jitter-collapse.css',
      code: `/* 1. 零横向抖动计时器（必配） */
.branch-timer, .footer-metrics {
  font-variant-numeric: tabular-nums;
}

/* 2. 不依赖 JS 测量的平滑高度折叠（0fr -> 1fr） */
.collapse-grid {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 220ms ease;
}
.collapse-grid.open {
  grid-template-rows: 1fr;
  opacity: 1;
}
.collapse-inner {
  overflow: hidden;
}`,
    },
    {
      filename: 'hooks/useThrottledStream.ts',
      code: `// 高频 SSE Token / 步骤流防抖：合并到每帧 1 次渲染，守住 60fps
export function createFrameBatcher<T>(onFlush: (items: T[]) => void) {
  let queue: T[] = [];
  let rafId: number | null = null;

  return (event: T) => {
    queue.push(event);
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      const batch = queue;
      queue = [];
      rafId = null;
      onFlush(batch);
    });
  };
}`,
    },
  ],
};

export const LIVE_URLS = {
  liveLab: 'https://junjamrk.github.io/ai-ux-lab/',
  githubRepo: 'https://github.com/junjamrk/ai-ux-lab',
  quotedTweet: 'https://x.com/a1x45h/status/2131767029338366428',
  demoVideoPath: 'cases/001-parallel-agent-run/demo.mp4',
};

export const DISTRIBUTION_PACK = {
  comparisonRows: [
    {
      dim: '信息溯源',
      guanmo: '内嵌原视频（角落标注 Akash），未附原帖链接与背景',
      ours: '完整穿透至一手作者 @a1x45h（calcutta.studio）原帖、93% 收藏赞比数据与评论区真实反馈',
    },
    {
      dim: '内容深度',
      guanmo: '1 句话定性（“做 AI 产品的直接抄作业👇”）',
      ours: '5 层深度拆解：时间轴编排 + 6 态 FSM + 认知心理学 + 3 个生产暗坑 + 可复制代码原语',
    },
    {
      dim: '可交互体验',
      guanmo: '12 秒被动播放视频（评论区追问“倒是给链接啊”“得自己点一遍”）',
      ours: '1:1 像素级可交互 Web 复现：支持倍速、X-Ray 透视、展开折叠分支、实时监控 Stop 漂移像素',
    },
    {
      dim: '批判性排雷',
      guanmo: '无（直接呼吁抄作业，遗漏最高赞吐槽的按钮漂移问题）',
      ours: '内置「原版 vs 生产修复版」A/B 切换，一眼看懂 Moving Stop Button 陷阱与 0px 锚定解法',
    },
    {
      dim: '举一反三复用',
      guanmo: '停留在单一电商选购 Research 案例',
      ours: '提炼通用 UX 原语并落地 3 个可交互跨场景原型（PR 代码热修复 / 尽调冲突裁决 / 12-Agent 集群调度）',
    },
  ],
  antiRiskRules: [
    '主推零外链（防 50%–90% 外链限流 & API 链接高额计费）：主推只带「强反差钩子 + 引用原帖 + 原生 1080p MP4 视频」。',
    '官方 Web Intent 唤起（零风控）：不使用脚本/Playwright 强点 X 页面的“发布”按钮，避免触发 navigator.webdriver 与反机器人风控；唤起官方发帖框后由真人在日常 Chrome 拖入 MP4 一键点发布。',
    '延迟首评放链接：主推发出 1–3 分钟后，在自己的主推下发 Reply 1 放公网在线实验室链接与 GitHub 开源地址，并在前 30 分钟积极回复评论区触发 Author-Reply 算法加权。',
  ],
  shotList: [
    '00:00 – 00:05｜原版复现：光标追着底部 Stop 按钮跑，上方红色漂移标尺实时跳出 +383px（瞬间制造反差钩子）',
    '00:05 – 00:10｜一键切「生产修复版」：Stop 锚定顶栏 0px 零漂移 + 开启 X-Ray 状态机透视 + 点击展开分支核验来源',
    '00:10 – 00:19｜快切 3 个举一反三可交互原型：PR 一键热修复变绿 → 尽调冲突证据切换权重 → 12-Agent 定高矩阵钉选',
  ],
  tweets: [
    {
      label: 'Tweet 1 / 5 · 主推（零外链防限流 · 附原生 demo.mp4 + 引用 @a1x45h）',
      isPrimaryQuote: true,
      text: `全网都在转 @a1x45h 这条 93% 收藏赞比的「多 Agent 并行交互」，都在喊“做 AI 产品的直接抄作业”。

但我 1:1 复现成可交互网页后，发现直接照抄会踩 3 个生产大坑——其中最致命的一个，连原帖最高赞评论都在吐槽：

「想点 Stop 急停时，按钮一直在上下逃跑（实测漂移超 380px）」👇

我做了原版 vs 生产修复版对比 + 3 个跨场景举一反三原型，在线可玩链接和源码放首评 🧵`,
    },
    {
      label: 'Reply 1 / 5 · 首评放公网链接（主推发出 1–3 分钟后回复，避开外链限流）',
      text: `🔗 在线可交互复现实验室（点开直接玩）：
https://junjamrk.github.io/ai-ux-lab/

📦 完整源码 + 5 层深度拆解 + 可复用 Agent Skill：
https://github.com/junjamrk/ai-ux-lab

下面展开聊聊：为什么它收藏赞比高达 93%、3 个必踩的生产坑、以及怎么举一反三 👇`,
    },
    {
      label: 'Reply 2 / 5 · 为什么原版收藏赞比能冲到 93%？',
      text: `先说原版牛在哪（最值得吸收的 3 个设计原语）：

1️⃣ 把“黑盒等待 12 秒”变成可扫视的并行进度树（tabular-nums 独立计时器消除等待焦虑）
2️⃣ 第 2.8 秒的「! Rate limited, retrying → 自愈」太绝了：真实暴露小异常并展示自动恢复，比假装一路绿灯更让人信任
3️⃣ 谁先跑完谁立刻折叠成单行绿勾结论，把视觉注意力自动让给还在跑的分支`,
    },
    {
      label: 'Reply 3 / 5 · 直接照抄必踩的 3 个生产坑',
      text: `但落进真实 AI 产品时，原版有 3 个明显盲区：

❌ 坑 1（Fitts's Law 灾难）：Stop 放底栏，卡片展开/折叠把按钮推着跑，急停必点偏 → 修复：锚定到固定顶栏，漂移恒为 0px
❌ 坑 2（并发爆炸）：3 个分支优雅，12 个并行 Agent 高度直接破 2000px
❌ 坑 3（顺风局假设）：没处理「单分支失败需人工介入」和「两个 Agent 结论打架」`,
    },
    {
      label: 'Reply 4 / 5 · 深度举一反三（3 个可玩的跨场景原型）',
      text: `把原版抽象成一条通用原语：
Parallel Fan-Out → Micro-Telemetry & Self-Healing → Collapsible Convergence

我在实验室里做了 3 个跨场景可交互原型，分别补齐这 3 个盲区：
🔧 变体 A（AI Code Review）：安全扫描标红阻断 → 内联一键 Apply Patch 仅热重跑单分支
⚖️ 变体 B（商业尽调）：官方 99.99% SLA vs 社区 3 次宕机 → 冲突证据对质 + 权重裁决
🕸️ 变体 C（12-Agent 集群）：12 格点阵热力条 + 最多展 3 条焦点槽，高并发永不爆高度

👏 原创致敬 @a1x45h（calcutta.studio）· 下期想看哪个 AI 交互复现？评论区甩链接 👇`,
    },
  ],
};

