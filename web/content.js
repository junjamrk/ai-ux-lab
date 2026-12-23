/* Public Editorial Teardown Data — Clean, Reader-Focused */

export const TEARDOWN_DATA = {
  primitive: 'Parallel Fan-Out → Scannable Micro-Telemetry & Self-Healing → Collapsible Convergence',
  timeline: [
    {
      time: '0.0s – 1.1s',
      title: 'Planning · 瞬时受理',
      detail: '顶栏轻胶囊 Planning + 单行蓝环 Spinner，100ms 内给用户确定感，消除空白焦虑。',
    },
    {
      time: '1.1s – 4.3s',
      title: 'Parallel Fan-Out · 可扫视并行场',
      detail: '展开 3 条子 Agent 树状轨道，tabular-nums 等宽计时器消除数字抖动。',
    },
    {
      time: '2.8s – 4.0s',
      title: 'Self-Healing · 克制暴露限流自愈',
      detail: 'Branch 2 露出红色 Rate limited, retrying 后自动恢复，比假装一路绿灯大幅提升信任度。',
    },
    {
      time: '4.3s – 6.8s',
      title: 'Progressive Collapse · 完成即退场',
      detail: '谁先完成谁折叠成单行绿勾摘要（如 Best price $1,849），视觉注意力自动让渡给未完成分支。',
    },
    {
      time: '7.2s – 11.9s',
      title: 'Convergence · 结构化流式交付',
      detail: '流式输出 1/2/3 编号建议卡，锁定 Time / Sources / Tokens，支持点击任意 › 回查来源。',
    },
  ],
  productionFlaws: [
    {
      title: '逃跑的 Stop 按钮',
      problem: '原版把 Stop 放在底栏，卡片展开与折叠会让按钮纵向跳动超 380px，急停时极易点偏（Fitts’s Law 失效）。',
      fix: '将 Stop / Reset 锚定在顶栏右上角，全程 0px 零漂移。',
    },
    {
      title: '高并发高度爆炸',
      problem: '3 个分支清爽优雅，但真实系统并发 12 个 Agent 时垂直展开会撑破 2,000px，彻底失去扫视性。',
      fix: '升级为「12 格微热力矩阵 + 最多 3 条活跃焦点槽」定高布局。',
    },
    {
      title: '只展示了顺风局',
      problem: '没有处理「单分支失败需要人工介入」以及「两个 Agent 结论打架」这两种高频真实场景。',
      fix: '分别加入内联一键热修复单分支重跑，以及冲突证据对质与权重裁决。',
    },
  ],
  codeSnippets: [
    {
      label: 'State Machine',
      filename: 'parallel-run-fsm.ts',
      code: `export type BranchStatus = 'queued' | 'running' | 'retrying' | 'blocked' | 'done';

export interface AgentBranch {
  id: string;
  title: string;
  status: BranchStatus;
  elapsedMs: number;
  summary?: string;       // 完成后折叠成的单行绿勾摘要
  sources: string[];      // 点击 › 展开时展示的溯源
}

export interface ParallelRunConfig {
  anchorStopInHeader: true;  // 生产铁律：禁止 Stop 按钮放进动态高度底栏
  maxSpotlightLanes: 3;      // 并发 > 3 时启用定高焦点槽
}`,
    },
    {
      label: 'Zero-Jitter CSS',
      filename: 'collapse.css',
      code: `.branch-timer, .footer-metrics {
  font-variant-numeric: tabular-nums;
}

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
      label: '60fps SSE Batch',
      filename: 'frame-batcher.ts',
      code: `export function createFrameBatcher<T>(onFlush: (items: T[]) => void) {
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
