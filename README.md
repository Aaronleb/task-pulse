# Task Pulse · 团队任务周报

一个"给团队看的"任务进度监控与周报生成台。深色优先、暖石墨底 + 铜色单 accent，
周维度推进：**总览 → 周报 → 看板**，三页共用一份任务数据，周报可一键推到飞书群，或按周定时自动发。

![总览](docs/screenshots/overview.png)

| 周报（含推送） | 看板 | 线上问题 |
|---|---|---|
| ![周报](docs/screenshots/report.png) | ![看板](docs/screenshots/board.png) | ![问题](docs/screenshots/issues.png) |

![问题详情](docs/screenshots/issue-detail.png)

```bash
pnpm install
pnpm dev        # 前端 4317 + API 4318 一起起
pnpm build      # 类型检查 + 构建
pnpm start      # 只起 API（并托管 dist 静态资源）
```

## 现在能做什么

| 页面 | 能力 |
|------|------|
| **总览** | 交付数 / 交付率 / 在办 / 风险 四项指标（含环比与迷你趋势）、近 8 周交付节奏、交付率环、团队人日负载、风险与阻塞清单、本周里程碑、即将到期 |
| **周报** | 自动生成 Markdown 周报（概览 / 完成 / 进行中 / 风险 / 下周计划 / 人力），预览与源码切换、复制、下载 `.md`；**一键推送到飞书群**、试运行落盘、定时自动发送、发送记录 |
| **看板** | 两种模式同一个页面：**线上问题**（8 态折成 5 列，只读，点卡片看详情）与 **示例任务**（4 列，可拖拽改状态、按项目筛选） |
| **问题** | 读本地导入的线上问题数据（两个库可切换）：四项指标、近 8 周新建趋势、八态分布、可筛选搜索的列表，点开任意一条看**原始描述 / 解决方案 / 全部评论 / 截图** |

- 顶部可按周前后切换：任意一周都能回看当周指标、看板快照与周报（历史周只读），也可推送当周周报。
- 点任意任务打开右侧详情抽屉，可改状态、拖进度条；改动实时反映到总览、看板与周报文本。
- 数据存在服务端 `data/tasks.json`，前端 450ms 防抖回写；**服务端没起时自动降级为本地模式**（localStorage），页面照常可用。

## 周报推送

### 1. 拿到飞书机器人 Webhook

群设置 → 群机器人 → 添加机器人 → **自定义机器人** → 复制 Webhook 地址
（形如 `https://open.feishu.cn/open-apis/bot/v2/hook/xxxx`）。

### 2. 在界面里配

左下角 **设置** → 选渠道（飞书机器人 / 通用 Webhook）→ 粘贴地址 → 开定时 → 保存。
「保存并测试」会立刻发一条真实卡片，结果直接显示在面板里。

![推送设置](docs/screenshots/settings.png)

- 地址**只存服务端** `data/settings.json`，接口只回传掩码后的提示串，不会下发到浏览器。
- 没配 Webhook 时点发送不会失败，而是把完整载荷落盘到 `data/outbox/`，方便先验内容再接群。
- 定时用 `node-cron`，时区 `Asia/Shanghai`，默认周五 17:30；改完设置即时重新排期，不用重启。

### 3. 卡片长什么样

飞书走 `interactive` 卡片：标题按有无风险切橙/绿，正文是周期摘要 + 4 个指标格 + 完成 / 风险 / 下周计划三段
（列表超长自动截断，避免卡片被折叠）。通用 Webhook 则直接 POST `{ text: <Markdown>, week }`。

## 导入线上数据（本地快照）

线上两个「问题看板」库可以整份导到本地，开发时**不依赖远端、不碰线上库**：

```bash
ISSUE_DB_PASS='...' pnpm import:issues
```

导出的是全量快照，写进 `data/sources/`（已 gitignore）：

| 数据源 | 库 | 规模 | 内容 |
|---|---|---|---|
| 明睿系统 · 主站 | `issue_board` | 212 问题 · 576 评论 · 149 附件 | 8/16 至今，今天仍在更新 |
| 明睿系统 · 克隆库 | `issue_board_18898` | 19 问题 · 9 评论 · 25 附件 | 测试库，全是缺陷单 |

实现上是「远端 mysql 导出到临时文件 → scp 取回 → 归一化落 JSON」：大 JSON 不走 stdout，避免管道截断；
数据库密码只从环境变量读，`~/.ssh/config` 里的 `aaron` 走免密，密码和地址都不入库。

界面右上可切换数据源；问题详情里的截图仍按原地址走远端（`/uploads/xxx.png`）。

## 接入问题看板（只读）

线上的 Flask「问题看板」（`/opt/issue_board`，MySQL `issue_board`）以**只读**方式接进来，不写对方任何数据：

```bash
ISSUE_BOARD_URL=http://47.120.1.217:18899 pnpm dev   # 默认值就是它
```

- 服务端拉 `/api/issues` 全量列表 → 内存缓存 60s → 归一化后只返回列表需要的字段（原始响应 812KB，剥掉正文后 ~30KB）。
- 周报自动多出「七、线上问题」一段，飞书卡片也多一行：本周新增 / 有更新 / 未关闭。
- 点「问题」页底部「打开原看板」直接跳原系统。

**字段映射与局限**

| 问题看板 | Task Pulse | 说明 |
|---|---|---|
| status（8 态） | 不映射成看板 4 态 | 状态机语义不同（待发布/回归/挂起），强行折叠会失真，单独一页展示 |
| itype / priority | 类型/优先级徽章 | 一一对应 |
| created_at / updated_at | 周维度统计 | 只能算"新增"和"有更新" |
| —— | 负责人 / 估时 / 截止 | **缺失**，所以问题单不参与团队负载、甘特与逾期计算 |

**数据质量提醒**：历史数据里有批量导入（例如 2026-11-06 一天 68 条关闭、10-11 09:54 一分钟几十条新建），所以"周关闭数"不可信，页面只用「新建」和「有更新」两个口径，并在图上标注了这一点。

**安全**：该看板当前无鉴权且公网可达（`47.120.1.217:18898/18899`），任何人可增删改。建议安全组收紧到办公出口 IP，或加一层反向代理 + Basic Auth；Task Pulse 侧只读，不会放大风险。

## 技术栈

前端：React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · Recharts · Framer Motion · lucide-react
服务端：Express · node-cron · tsx（TS 直接跑，无构建步骤）
字体：Inter Tight（界面）+ JetBrains Mono（数字 / 标签），随包本地加载，无外网依赖。

## 目录

```
src/
├─ data/
│  ├─ types.ts     实体类型
│  ├─ mock.ts      种子数据：6 名成员 / 3 个项目 / 40 个任务 / 8 周
│  └─ derive.ts    全部派生逻辑：周指标、趋势、负载、风险、看板分列、周报 Markdown（前端与服务端共用）
├─ components/     Sidebar / Topbar / TrendChart / Panels / TaskCard / TaskDrawer / SettingsModal / ui
├─ views/          Overview / Report / Board
├─ lib/api.ts      后端接口封装
└─ index.css       设计 token（@theme）+ 卡片 / 网格 / 滚动条 / 滑杆样式
server/
├─ index.ts        Express 路由、发送逻辑、cron 排期
├─ store.ts        JSON 持久化（原子写）、设置与发送记录
└─ feishu.ts       飞书卡片 / 通用载荷构造
data/              运行时数据（已 gitignore，含 Webhook 地址）
```

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/state` | 任务 + 打码后的设置 + 最近发送记录 |
| PUT | `/api/tasks` | 全量保存任务 |
| PUT | `/api/settings` | 保存渠道 / Webhook / 定时，返回打码后的设置 |
| POST | `/api/report/preview` | 返回指定周的 Markdown 与卡片 JSON |
| POST | `/api/report/send` | `{ week, dryRun?, triggeredBy? }` 发送或落盘 |
| GET | `/api/projects` | 本地已导入的数据源列表（含条数与导入时间） |
| GET | `/api/issues?source=` | 指定数据源的问题列表 + 周维度汇总（优先本地快照，缺失时回退线上） |
| GET | `/api/issues/:seq?source=` | 单条详情：描述 / 解决方案 / 评论 / 附件 |

环境变量：`PORT`（默认 4318）、`TZ`（默认 `Asia/Shanghai`）、`ISSUE_BOARD_URL`（默认线上看板）。

## 接真实数据

`derive.ts` 里所有聚合都只吃 `Task[]`，因此替换数据源不需要动 UI：

1. 把 `server/store.ts` 的 `getTasks()` / `saveTasks()` 换成数据库或上游接口；
2. 字段对齐 `src/data/types.ts` 的 `Task`（`createdWeek` / `doneWeek` / `due` 决定周维度，不需要额外周表）。

## 设计约定

- **一个 accent**：铜色 `#ff7a45` 只用于主按钮、当前周、关键进度；其余靠灰阶分层。
- **语义色只有三档**：`mint` 成功、`sand` 提示、`rose` 阻塞/超载。
- 卡片 = 1px 描边 + 顶部 4% 内高光，不用投影堆叠；深色下靠描边而不是阴影建立层次。
- 数字统一 `tabular-nums`，标题字距收紧 `-0.02em`；色板 / 圆角 / 字体都在 `index.css` 的 `@theme` 里。

## 已知取舍

- 交付率 = 完成 / (完成 + 逾期)，衡量"本周排期是否按期交付"，不反映在办积压量；看板与在办数负责后者。
- 单团队、单项目集、无登录；多团队需要给 `Task` 加租户字段并给存储层加隔离。
- 定时任务依赖进程常驻（`pnpm start`），进程停了就不会发；要强可靠得换系统级 cron 或队列。
- 问题数据是"读进来展示"，不是"合进同一个模型"：两边状态机、字段、权限都不同，真要合并得先补 `负责人/估时/截止` 三个字段并统一状态机。
- 问题详情里的截图走远端 URL：完全离线时图片裂开，列表与文字不受影响。
- 总览 / 周报前六章、"示例任务"看板仍是演示数据，只有"线上问题"那条线是真实的。
- 看板的问题模式是只读的：状态改不了（原系统在 MySQL，写入要走它的接口），要改状态请到原看板。
- 顶部周次切换只影响总览与周报；问题列表是当前快照，不按周过滤。
