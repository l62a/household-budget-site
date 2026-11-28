[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/l62a/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/l62a/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# 小家账本 · 家庭预算站

家庭预算静态网站，make.fun 每日赏金 3 号参赛作品（本地成品，未提交）。

- 赏金页：https://make.fun/bounty/best-household-budget-site-20261126-1457
- 奖金：总 $50，前 10 名各 $5；截止 **2026-11-29 22:57 北京时间**（2026-11-29 14:57 UTC）
- 参赛约 7,763 人（赏金页数字，2026-11-28 核实）

## 官方提交要求（2026-11-28 精读赏金页与官方 requirements 核实）

**做什么**：一个家庭预算站，原创、能用，从自己的文件离线跑在桌面和手机浏览器上，
无网络请求；页面、工具、分区都要是家庭记账真正需要的，每个都点得进去、有真实
数字、每个控件都管用，不留空白、损坏或占位内容。AI 评委按截图与源码大纲两两
比较，按胜率排名，前 10 名分 $50。

**要交的东西**：

| 交付物 | 要求 | 本地状态 |
|---|---|---|
| 公开 GitHub 仓库 | 属参赛者自己的账号，**2026-11-26 14:57 UTC 赏金开放之后新建** | ⏳ 待用户建（见下文） |
| `LICENSE` | OSI 认可的开源协议（MIT / Apache-2.0 等） | ✅ MIT 已写好 |
| `main.ts`（仓库根目录） | Node 22 入口，评委在沙箱里运行它 | ✅ 已写：用 kit 的 `buildDossier()` 生成 dossier.json（2026-11-28 核实） |
| `vendor/makefun-frontend.ts` | 从本赏金的 kit 原样复制，不得改动 | ✅ 已核实：已从本赏金 kit 原样复制，与 kit 的 `starter/vendor/makefun-frontend.ts` 字节一致（sha256 `4c8da1c8…39240`，2026-11-28 核实） |
| `app/` | 静态站，无构建步骤；`index.html` 在桌面 Chrome 和手机上能打开、能用，加载的每个文件都在 `app/` 内 | ✅ `index.html` + `styles.css` + `app.js` |
| `screenshots/` | 3–4 张本站代码的真实渲染图，其中一张最好是手机尺寸 | ✅ 4 张真实截图 |
|  transcripts（bundle） | 建造本站的 AI 会话记录，用 kit 的 CLI 打包（`node cli/makefun.mjs bundle`） | ⏳ 提交时由 kit 生成 |
| 表单字段 | `repo_url`、`commit_sha`（40 位完整 SHA）、`bundle`、签名的 `entry_message` + `entry_signature`（Solana 钱包签名，10 分钟内有效） | ⏳ 提交时办 |
| `.makefun/owner.json` | 仓库 owner 不是账号绑定的 GitHub 登录时才需要，内容 `{"wallet": ""}` | 视账号情况而定，未核实 |

**其他规则（已核实）**：每天最多提交 10 次，总共最多 20 次；最后一次提交为最终参赛作品；
仓库文件不得与他人已提交的作品完全相同；不得提交任何模型商 API 密钥；前 10 名的
站点会在 makefun.gg 公开展示。评分标准未公布细则——只说了 AI 评委按截图与源码
大纲两两比较、按胜率排名，**没有公开的打分表**（标为未核实，不编）。

**✅ 已核实（2026-11-28）**：`vendor/makefun-frontend.ts` 已从 kit 原样复制
（与 kit 的 `starter/vendor/` 字节一致），`main.ts` 已用 kit 的 `buildDossier()`
生成 `dossier.json`，并按 kit 的 check 重跑通过（见“本地验证”）。静态站本身不受此影响。

## 本站功能

打开即用，带示例数据（虚构三口之家 2026 年 6–11 月，共 57 笔）：

- **总览**：月份切换（上月/下月/直接选月），本月收入 / 支出 / 结余 / 储蓄率 / 预算执行
- **图表（原生 canvas，零外部库）**：本月支出分布环形图（带图例与占比）＋ 近 6 个月收支对比柱状图
- **记一笔**：类型（收入/支出）、分类、金额、日期、备注；校验（金额 > 0、上限 1000 万、日期必填）；流水按月列出，可按分类筛选、逐笔删除
- **分类预算**：9 个支出分类各设月预算，进度条，≥80% 变黄、超支变红，点数字直接改；显示预算总额/已花/剩余
- **50/30/20 法则**：按本月实际收入算三份目标（必需 50% / 想要 30% / 储蓄 20%），对照实际占比，逐项判是否达标，并给一句话建议
- **月度报表**：任选月份，看收入/支出/结余、最大一笔支出、各分类汇总表；可打印 / 存为 PDF
- **数据管理**：全部存在本机浏览器 localStorage（键 `household-budget-v1`），不联网不上传；导出 JSON 备份、导出 CSV 流水（Excel 可开）、导入 JSON 备份、恢复示例数据、清空（二次确认）

## 运行方法

```sh
# 直接双击打开 app/index.html 即可（离线可用，不需要服务器、不需要联网）
# 或用任意静态服务器，例如：
python3 -m http.server 8000 --directory app
# 然后打开 http://localhost:8000/
```

## 本地验证（2026-11-28，Node v24.22.1）

- 真实浏览器渲染（Playwright headless shell）：页面零 console/page 报错；
  总览数字与手算一致——11 月收入 ¥20,300、支出 ¥13,764、结余 ¥6,536、储蓄率 32%、
  预算执行 89%；环形图、柱状图、50/30/20 建议、报表均正常渲染
- 交互验证：记一笔“餐饮 ¥100”后支出变为 ¥13,864、流水 18→19 行、提示正确；
  删除后恢复 ¥13,764；刷新后数据仍在（localStorage 持久化，占用 5.7 KB）
- `node check.mjs`：26 项全过——`main.ts` 跑两次输出字节一致（确定性）、
  `out/` 含 app 三件套 + dossier.json + 4 张 PNG、无外部请求、无占位文本
- 截图：`screenshots/` 4 张真实渲染图（桌面总览 1280×900、桌面记账/流水、
  手机 390×844、桌面 50/30/20＋报表），均已目视检查
- 注意：`/opt/meta-chromium/chrome` 在本机启动失败（Hatch WebGL domain policy），
  验证改用 Playwright 自带的 headless shell；用户电脑上的 Chrome 不受影响

## 还缺用户做什么（按顺序）

1. **建 GitHub 空仓库**（用户自己建，Muse 之前建仓库曾遇 403）：建议名
   `household-budget-site`（备选 `xiao-jia-zhang-ben`），公开（Public），
   **2026-11-26 14:57 UTC 之后新建**才合规；不要用旧仓库
2. **~~下载本赏金的 kit~~ ✅ 已完成（2026-11-28）**：kit 已取回，`vendor/makefun-frontend.ts`
   已原样复制，`main.ts` 已换成 kit 的 `buildDossier()`，`node check.mjs` 已重跑
3. **推代码**：把本目录全部文件推到新仓库（`main.ts`、`LICENSE`、`app/`、
   `screenshots/`、`README.md`、`check.mjs`；`out/`、`out-check/` 是生成物，
   可不推），记下提交的 40 位 commit SHA
4. **打包 transcripts**：用 kit 的 CLI `node cli/makefun.mjs bundle` 生成 bundle
   （含本次建造会话；打包前按官方要求 redact 个人信息）
5. **提交**：在 make.fun 上用 kit 提交（`repo_url` + `commit_sha` + bundle，
   钱包签名 entry message；如仓库 owner 与 make.fun 账号的 GitHub 登录不一致，
   另加 `.makefun/owner.json`），在 **2026-11-29 22:57 北京时间**前完成；
   每天最多 10 次、总共 20 次，改好再交
6. **不做的事**：不替用户确认税务、不登录 make.fun、不代付任何费用

## 文件清单

```text
household-budget-site/
├── README.md            本文件
├── LICENSE              MIT
├── main.ts              Node 22 入口：校验 app/ 与截图，拷到 out/，写 dossier.json
├── check.mjs            本地自检（26 项）
├── app/
│   ├── index.html       站点入口（只引用本地 styles.css / app.js）
│   ├── styles.css       全部样式，响应式（含手机、打印）
│   └── app.js           全部逻辑：记账、预算、图表、50/30/20、报表、导入导出
├── screenshots/         4 张真实渲染截图（PNG）
│   ├── 1-desktop-overview.png   桌面总览 1280×900
│   ├── 2-desktop-budgets.png    桌面记账表单与流水 1280×900
│   ├── 3-phone.png              手机总览 390×844
│   └── 4-desktop-report.png     桌面 50/30/20 与月度报表 1280×900
├── out/                 main.ts 生成的提交物（app + screenshots + dossier.json）
└── out-check/           自检第二次运行的对照输出
```
