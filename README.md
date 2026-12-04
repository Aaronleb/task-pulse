# Task Pulse · 团队任务周报

一个"给团队看的"任务进度监控与周报生成台。深色优先、暖石墨底 + 铜色单 accent，
周维度推进：**总览 → 周报 → 看板**，三页共用一份任务数据。

![总览](docs/screenshots/overview.png)

| 周报 | 看板 | 任务详情 |
|---|---|---|
| ![周报](docs/screenshots/report.png) | ![看板](docs/screenshots/board.png) | ![详情](docs/screenshots/drawer.png) |

```bash
pnpm install
pnpm dev        # http://localhost:4317
pnpm build      # 产物在 dist/
```

## 现在能做什么

| 页面 | 能力 |
|------|------|
| **总览** | 交付数 / 交付率 / 在办 / 风险 四项指标（含环比与迷你趋势）、近 8 周交付节奏、交付率环、团队人日负载、风险与阻塞清单、本周里程碑、即将到期 |
| **周报** | 从任务数据自动生成 Markdown 周报（概览 / 完成 / 进行中 / 风险 / 下周计划 / 人力），支持预览与源码切换、一键复制、下载 `.md` |
| **看板** | 待开始 / 进行中 / 待评审 / 已完成 四列，拖拽卡片改状态，按项目筛选、按标题或负责人搜索 |

- 顶部可按周前后切换：任何一周都能回看当周的指标、看板快照与周报（历史周只读）。
- 点任意任务打开右侧详情抽屉，可改状态、拖进度条；改动会实时反映到总览、看板与周报文本。
- 状态与进度写入 `localStorage`（key `task-pulse.tasks.v1`），刷新不丢。

## 技术栈

React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · Recharts · Framer Motion · lucide-react
字体：Inter Tight（界面）+ JetBrains Mono（数字 / 标签），随包本地加载，无外网依赖。

## 目录

```
src/
├─ data/
│  ├─ types.ts     实体类型
│  ├─ mock.ts      种子数据：6 名成员 / 3 个项目 / 40 个任务 / 8 周
│  └─ derive.ts    全部派生逻辑：周指标、趋势、负载、风险、看板分列、周报 Markdown
├─ components/     Sidebar / Topbar / TrendChart / Panels / TaskCard / TaskDrawer / ui
├─ views/          Overview / Report / Board
├─ lib/utils.ts    cn、数值格式化
└─ index.css       设计 token（@theme）+ 卡片 / 网格 / 滚动条 / 滑杆样式
```

## 接真实数据

`derive.ts` 里所有函数都接收 `Task[]`，不依赖字段以外的状态，所以替换数据源只需要两步：

1. 用接口返回的数据替换 `src/data/mock.ts` 的 `seedTasks`（字段见 `types.ts` 的 `Task`）；
2. 把 `App.tsx` 里 `useState<Task[]>(seedTasks)` 换成请求结果，`changeStatus` / `changeProgress` 改调后端接口。

周维度全部从 `createdWeek` / `doneWeek` / `due` 推出来，不需要额外建周表。

## 设计约定

- **一个 accent**：铜色 `#ff7a45` 只用于主按钮、当前周、关键进度；其余靠灰阶分层。
- **语义色只有三档**：`mint` 成功、`sand` 提示、`rose` 阻塞/超载。
- 卡片 = 1px 描边 + 顶部 4% 内高光，不用投影堆叠；深色下靠描边而不是阴影建立层次。
- 数字统一 `tabular-nums`，标题字距收紧 `-0.02em`。
- 色板 / 圆角 / 字体都在 `src/index.css` 的 `@theme` 里，改一处全站生效。

## 已知取舍

- 交付率 = 完成 / (完成 + 逾期)，衡量"本周排期是否按期交付"，不反映在办积压量；看板与在办数负责后者。
- 数据是本地演示数据，没有登录、多团队与后端；接真实系统时建议加一层 `useTasks()` 数据层。
