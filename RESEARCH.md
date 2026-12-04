# 任务进度监控 · GitHub 同类项目调研

> 调研时间：2026-12 · 目标：找一个"非常好看"的任务进度监控项目的参照系
> 数据来源：GitHub Search API + 仓库页实时抓取（star 数为抓取时点值）

---

## 一、结论先看

| 需求 | 建议 |
|------|------|
| 想要"开箱即用的成品" | **Kaneo**（极简、Gantt+看板、MIT）或 **Vikunja**（自托管最轻） |
| 想要"抄 UI / 抄交互" | **Plane**（现代化骨架）、**Huly**（信息密度与甘特）、**Super Productivity**（进度环+时间追踪） |
| 想要"从零写、但视觉必须炸" | Next.js + shadcn/ui + Recharts + Motion + number-flow，参照 `next-shadcn-dashboard-starter` 起步 |
| 想要"大屏/汇报那种视觉冲击" | DataV（装饰边框）+ ECharts + GoView 的低代码布局思路 |
| 任务其实是"AI Agent 在跑的任务" | **vibe-kanban**（28.9k，Rust，Apache-2.0）是最贴的参照 |

**我的推荐组合**：`Next.js 15 + Tailwind v4 + shadcn/ui + Recharts + motion + number-flow`，
数据层先 `SQLite/Prisma`，视觉参照 **Plane 的密度** + **Super Productivity 的进度环** + **Huly 的甘特**。

---

## 二、可直接自托管的成品（做完就能用 / 拿来研究架构）

| 项目 | ★ | 技术栈 | 许可 | 值得看什么 |
|------|----|--------|------|-----------|
| [makeplane/plane](https://github.com/makeplane/plane) | 63.7k | TS / Django | AGPL-3.0 | **最强的现代化项目管理样板**。issue 列表密度、cycle/burndown、状态徽章体系、快捷键。整个前端工程结构值得精读 |
| [hcengineering/platform](https://github.com/hcengineering/platform) | 28.3k | TS / Svelte | EPL-2.0 | Huly。**信息密度天花板**，Gantt/Timeline/Tracker 一体，动效克制。想学"专业感"看它 |
| [super-productivity/super-productivity](https://github.com/super-productivity/super-productivity) | 24.3k | TS / Angular | MIT | **进度环 + 番茄钟 + 日计划**，离线优先。做"个人任务脉搏"的最强参照 |
| [opf/openproject](https://github.com/opf/openproject) | 18.0k | Ruby / Rails | GPL-3.0 | 老牌，甘特与基线/关键路径做得最全（工程化范本，不是颜值范本） |
| [Leantime/leantime](https://github.com/Leantime/leantime) | 12.2k | PHP | AGPL-3.0 | 目标驱动的轻量 PM，面向 ADHD 用户做减法，**信息层级设计**值得看 |
| [plankanban/planka](https://github.com/plankanban/planka) | 12.7k | TS / Node | 社区版 AGPL | Trello 的替代品，**看板交互与拖拽手感**是同类里最好的之一 |
| [usekaneo/kaneo](https://github.com/usekaneo/kaneo) | 10.0k | TS / Next.js | MIT | **颜值/代码量比最高**。看板 + Gantt + GitHub 集成，单仓库体积小，最适合当二次开发底座 |
| [kanboard/kanboard](https://github.com/kanboard/kanboard) | 10.0k | PHP | MIT | 极简看板，单文件部署，适合看"数据结构怎么设计得薄" |
| [go-vikunja/vikunja](https://github.com/go-vikunja/vikunja) | 6.3k | Go / Vue | AGPL-3.0 | 列表/看板/甘特/表格四视图切换，Go 单二进制，**多视图抽象**的最佳参考 |
| [mattermost/focalboard](https://github.com/mattermost/focalboard) | 26.6k | TS / Go | AGPL-3.0 | 类 Notion 表格视图 + 看板。⚠️ 官方已停止新功能开发，社区 fork 为主，适合抄"视图形状"而非依赖它 |
| [BloopAI/vibe-kanban](https://github.com/BloopAI/vibe-kanban) | 28.9k | Rust / TS | Apache-2.0 | **监控 AI Agent 任务**的看板：任务卡 = agent 会话，实时日志与状态流。如果你的"任务"是 agent 跑的任务，直接抄它 |

---

## 三、不一定是任务工具，但"好看"这件事的标杆

设计语言 / 视觉质感 / 动效节奏，看这几个比看任务工具更有用：

| 项目 | ★ | 学什么 |
|------|----|--------|
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | 61.9k | 当代最精致的开源 Web 产品之一：**留白、圆角、字体、表格密度**的黄金比例，做 CRM 却像消费品 |
| [calcom/cal.com](https://github.com/calcom/cal.com) | 50.6k | 表单/日程交互细节，深色模式配色克制 |
| [umami-software/umami](https://github.com/umami-software/umami) | 40.6k | **数据仪表盘**的极简范本：图表少而准，指标卡层级清晰 |
| [gethomepage/homepage](https://github.com/gethomepage/homepage) | 33.9k | 个人总览面板，信息卡片编排与图标体系 |
| [docmost/docmost](https://github.com/docmost/docmost) | 22.5k | 编辑/文档类界面的排版与响应式 |
| [activitywatch/activitywatch](https://github.com/activitywatch/activitywatch) | 19.9k | **时间线可视化**：一天的活动条、类别配色，做"进度=时间轴"时必看 |
| [lowlighter/metrics](https://github.com/lowlighter/metrics) | 17.5k | 各种进度条/圆环/徽章 SVG 的排版思路（图片化指标） |

---

## 四、组件与"零件"（自己搭时真正要选的）

### 甘特图 / 时间线
| 项目 | ★ | 说明 |
|------|----|------|
| [frappe/gantt](https://github.com/frappe/gantt) | 6.2k | MIT，纯 JS 无框架依赖，**最轻量**，可直接嵌任意栈 |
| [neuronetio/gantt-schedule-timeline-calendar](https://github.com/neuronetio/gantt-schedule-timeline-calendar) | 3.6k | TS，甘特+排程+日历三合一，交互最全，学习成本高 |
| [DHTMLX/gantt](https://github.com/DHTMLX/gantt) | 1.9k | 商业级，免费版有限制，功能最完整 |
| [MaTeMaTuK/gantt-task-react](https://github.com/MaTeMaTuK/gantt-task-react) | 1.1k | ⚠️ 已归档（2024-08），可读代码但别当依赖 |

### 图表 / 指标
| 项目 | ★ | 说明 |
|------|----|------|
| [apache/echarts](https://github.com/apache/echarts) | 67.9k | 生态最全，中文文档最好，大屏首选 |
| [recharts/recharts](https://github.com/recharts/recharts) | 27.9k | React 生态默认选择，**shadcn Charts 就是它** |
| [airbnb/visx](https://github.com/airbnb/visx) | 21.1k | 低层原语，能做出"不像模板"的图表 |
| [plouc/nivo](https://github.com/plouc/nivo) | 14.1k | 开箱即漂亮（尤其桑基/树图） |
| [tremorlabs/tremor](https://github.com/tremorlabs/tremor) | 3.8k | 专为仪表盘做的图表+卡片，注意其商业版转向 |
| [DataV-Team/DataV](https://github.com/DataV-Team/DataV) | 9.7k | **大屏装饰边框/动效容器**，`DataV` 的边角料最出效果 |
| [dataease/dataease](https://github.com/dataease/dataease) | 24.8k | BI 平台，看它怎么组织多图表布局 |

### 依赖/流程可视化
| 项目 | ★ | 说明 |
|------|----|------|
| [xyflow/xyflow](https://github.com/xyflow/xyflow) | 39.3k | React Flow。**任务依赖图 / 关键路径**用它画最省事 |

### 动效与数字质感
| 项目 | ★ | 说明 |
|------|----|------|
| [framer/motion](https://github.com/framer/motion) | 36.1k | 布局动画（`layout`）+ 共享元素过渡，是"高级感"的来源 |
| [magicuidesign/magicui](https://github.com/magicuidesign/magicui) | 23.9k | 数字滚动、光晕、流光边框等现成效果 |
| [barvian/number-flow](https://github.com/barvian/number-flow) | 7.9k | 数字变化的补间动画，**百分比/计数动效最佳零件** |

### 看板拖拽
| 项目 | ★ | 说明 |
|------|----|------|
| [clauderic/dnd-kit](https://github.com/clauderic/dnd-kit) | 17.9k | 现代拖拽事实标准，看板首选 |
| [asseinfo/react-kanban](https://github.com/asseinfo/react-kanban) | 647 | 现成看板组件，快速搭 demo 够用 |

### 脚手架
| 项目 | ★ | 说明 |
|------|----|------|
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | 129.9k | 组件源码直接进仓库，改样式零阻力 |
| [Kiranism/next-shadcn-dashboard-starter](https://github.com/Kiranism/next-shadcn-dashboard-starter) | 7.3k | Next 16 + shadcn + Tailwind + 图表 + 表格，**开箱即用** |
| [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin) | 17.1k | 后台管理骨架，权限/导航/主题齐全 |

---

## 五、要做"非常好看"，我建议抄这 5 个具体点

1. **进度不要只用横条**。环形进度 + 数字补间（number-flow）+ 完成瞬间的一次脉冲动画。
2. **状态色只有一套语义**：品牌色 1 个 + 成功/警告/危险 3 个，其余全靠灰阶分层。开源项目里最容易崩的地方就是"彩虹色"。
3. **时间维度必须有第三种视图**：列表/看板之外，给一个"周热力条"或"时间轴"，进度感立刻成立（参照 ActivityWatch 的一天条）。
4. **密度对比**：数字用大字号+紧字距，标签用 11–12px + 灰，卡片圆角 12–16px，留白靠间距系统（4/8 的倍数），不要靠 padding 硬凑。
5. **深色优先**：先做 dark，再做 light。深色下用 1px 半透明描边代替阴影，质感立刻不同。

---

## 六、许可证提醒

- **MIT / Apache-2.0**（商用最安全）：Kaneo、Super Productivity、frappe-gantt、dnd-kit、vibe-kanban
- **AGPL-3.0**（改后对外提供服务需开源）：Plane、Vikunja、Planka、Leantime、DataEase
- **GPL-3.0 / EPL-2.0**：OpenProject / Huly

如果这是公司内部或要商业化的产品，优先 MIT 系做底座，AGPL 系只当"设计参考"看。
