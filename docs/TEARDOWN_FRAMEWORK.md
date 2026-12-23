# 5-Layer Teardown Framework（5 层深度拆解标准模板）

每次拆解一个标杆交互案例，严格按以下 5 层逐级向下挖透，避免流于表面感叹：

## Layer 1 — 表面视觉与微动效编排（Surface & Choreography）
- **视觉层级**：底色、容器圆角与描边对比、信息密度控制。
- **排印与数字防抖**：是否使用 `font-variant-numeric: tabular-nums` 防止毫秒计时器横向抖动。
- **时序节奏（Timing & Stagger）**：入场延迟（40–80ms）、状态切换过渡曲线、完成态自动折叠降噪的时机。

## Layer 2 — 核心交互状态机（Finite State Machine）
- 列出全部核心状态（如 `idle → planning → fanning_out → streaming → partial_error_retry → converging → completed`）。
- 标明每个状态的**进入条件、视觉反馈、允许的用户操作（如 Cancel / Expand / Retry）与退出条件**。

## Layer 3 — 认知心理学与信息架构（Cognitive UX）
- **解决什么用户焦虑？**（例如 AI 等待黑盒焦虑、不可控感、结果不可验证感）。
- **运用了哪些底层 UX 规律？**（如 Progressive Disclosure 渐进披露、Operational Transparency 过程透明效应、Zeigarnik Effect 进度闭合感、Fitts's Law 菲茨定律）。

## Layer 4 — 生产工程实现与反模式排雷（Engineering & Production Gotchas）
- **前端工程原语**：高度动画（CSS Grid `0fr → 1fr` vs FLIP）、高频 SSE Token 流式渲染防抖（`requestAnimationFrame` 批处理）、`prefers-reduced-motion` 降级。
- **原版直接抄作业会踩的坑（Critical Critique）**：
  1. 交互靶点漂移？（如动态增高把 Stop 按钮推跑）
  2. 规模放大崩溃？（3 个分支很好看，12 个分支怎么办？）
  3. 异常与冲突缺失？（单个节点失败、或两个 Agent 结论相反怎么办？）
- **给出可直接落地的修复方案与可复制代码原语**。

## Layer 5 — 原语抽象与跨场景举一反三（Primitive & Extrapolation Matrix）
- 用 1 句话抽离出与具体业务无关的 **UX 原语公式**。
- 映射到 3 个高价值 AI 业务域，并为每个变体设定**一个必须额外攻克的升级难题**：
  - 变体 A：工程/开发类（如 AI Code Review / 并行测试修复 → 攻克 *Human-in-the-Loop 局部人工修复*）
  - 变体 B：研究/商业决策类（如多源尽调分析 → 攻克 *Conflicting Evidence 冲突证据裁决*）
  - 变体 C：规模化/多模型系统（如 12-Agent Swarm / 多模型共识 → 攻克 *Unbounded Fan-Out 视觉熵控制*）
