# dsh-token-usage

DSH 插件：把本机 DSH 会话日志里的 token 消耗，按 **日 / 周 / 月 / 时段** 以及 **渠道（provider）/ 模型** 统计成一个页面。

- 左侧栏新增「Token 用量」入口，打开是独立页面；
- 粒度切换：日 / 周（ISO，周一开始）/ 月 / 时段；
- 时段：上午 06:00–12:00、下午 12:00–18:00、晚上 18:00–24:00、午夜 00:00–06:00，把所选范围内的每天按钟点归入这四个桶（图表就是 4 根柱，回答「我一天里什么时候最费 token」）；
- 范围：今天 / 本周 / 上周 / 本月 / 上月 / 半年 / 全部 / 自定义（上周 = 完整的上一个 ISO 周，周一至周日，不会截到今天）；
- 自定义范围：选「自定义」后出现起止日期选择器，按本地日期闭区间统计；留空一端表示不设边界，起止写反了会自动交换；
- 筛选：渠道、模型、工作区（多选 chip）；
- 按工作区：读取会话头里的 `cwd`，把消耗归到对应工作区，页面有「按工作区」明细表，也可用工作区 chip 只看某几个目录（含 `--worktrees` 派生的 worktree 目录）；
- 记住上次的筛选：再次打开页面时沿用上次离开时的粒度、范围（含自定义起止日期）、渠道、模型、工作区与口径开关（存 `localStorage`，同一会话内即使存储不可用也不会重置）；
- 展示：总量卡片、构成、柱状图、周期明细、工作区分布、渠道分布、模型分布；
- 悬停柱状图时，浮动提示里多一行「平均 TPS」（该柱对应周期的平均输出速度），其余位置不显示；
- 点击柱状图的柱子：下方展开「每小时消耗」折线图，**可多选**（最多 8 根，超出后最早的一根让位），每根柱子一条线：
  - 颜色与柱子底部的色条、图例一一对应，图例点一下即可把该柱移出对比；
  - 多条线共用一个「小时域」：各线只画自己有用量的那段（两端连续的 0 被裁掉，中间的 0 保留成低谷），因此「上午」柱和「某一天」柱能按真实钟点对齐，而不是各自拉满整个宽度；
  - 悬停某一小时：竖线定位 + 每条线在该小时打点，提示框按消耗从大到小列出各线的值；整段全 0 时提示「没有数据」；
  - 再点同一根柱子或「收起」关闭，没点击时不显示折线图；
- 口径开关：是否计入「会话分支继承」的历史；
- 数据自动增量索引：缓存随会话日志的 size/mtime 变化更新，页面可手动刷新或重建。

## 数据来源与口径

数据来自本机 DSH 的会话日志（`<DSH_HOME>/sessions/**/session*.jsonl.zstd`），不是 provider 账单。

1. **采样**：`assistant/message` 的 `data.usage`；缺省取 `data.stream` 最后一个 usage chunk。`assistant/attempt` 同理。
2. **替换**：同一 `(turn, step)` 再次上报时，后一条替换前一条；`llm/retry-started` 清空槽位，使重试的消耗也计入。该规则与 DSH 自带的 `tokenUsage` 会话投影一致。
3. **分支继承**：`session/end-seed` 且 `data.inherited === true` 之前的 leading 事件属于 fork 继承的历史。它们确实消耗过 token，但已由父会话计过；页面默认**不计入**图表，卡片同时给出「实际新消耗」和「分支继承」两个数。
4. **时间**：使用宿主进程本地时区（可用 `timeZone` 覆盖）；日 = 本地日期，周 = ISO 周，月 = 本地自然月；时段 = 按本地钟点把每条采样归入 06–12 / 12–18 / 18–24 / 00–06 四个桶，再在所选范围内汇总（所以「时段」看到的是 4 个桶，不是按天 × 4）。索引里存的是**小时**（`本地日|小时`），时段由小时推出，因此「时段」柱子和点击后的「每小时」折线用的是同一份数据。
5. **工作区**：来自会话文件头部的 `cwd`（不是从目录名解码，`-` 会被原样保留），缺失时归为「未知」；同一工作区的多个会话合并成一行。
6. **历史 home**：默认自动发现当前 home 旁边的其它 DSH home（如 `.dsh`、`.dsh-beta`），因此迁移/升级前的会话也会被统计；同一 session 的多个文件只取最大的一份（appended 日志的 superset 总是更大），不会重复计数。
7. **零 token 样本**：失败且未计费的 attempt 会报 0 token，不计入请求数。
8. **TPS**：悬浮柱状图显示的「平均 TPS」= 该桶的输出 token ÷ 该桶请求的**生成耗时**。生成耗时取每条 settlement 的 `data.stream` 首末 chunk 时间差（DSH 自己在消息上也记 chunk 时间戳，流的窗口不含排队与 prefill，与它的 `tok/s` 口径一致）；日志里没有带时间的 stream 时退回 `step/start` 到结算的墙钟，仍无法确定则不计这一项（提示里不出现该行）。桶与桶之间按 Σ输出 / Σ耗时加权，不是逐请求算平均再平均。

校验：2026-10 的统计结果为 **2,949,098,386 tokens**（其中分支继承 393,497,788，请求 15,226），与本机日志独立核算一致；同月四个时段（上午 759,024,139 / 下午 1,799,775,426 / 晚上 390,298,821 / 午夜 0）与 20 个工作区的求和不差一个 token。同月平均 **161.5 tok/s**（输出 16,548,250 tokens / 生成 102,472 秒）。按小时拆开后 24 个点的和同样等于 2,949,098,386，且 06–11 / 12–17 / 18–23 / 00–05 四组分别等于四个时段的总量；最忙的钟点是 **14:00**（425,311,071）。

缓存格式带版本号（当前 5）：贡献映射的键是 `本地日|小时|渠道|模型`，值是 `[输入, 输出, 缓存读, 缓存写, 请求数, 生成耗时ms]`，并记录每个会话的 `cwd`；版本不匹配或时区变化时自动重建索引，不需要手工清理缓存。

## 安装

### 方式一：本地开发行（本机当前使用）

在 profile 的用户 patch 层追加一行（绝对路径），重启 DSH 后生效：

```yaml
# $DSH_HOME/profiles/desktop/cordis.patch.yml
- insert:
    - id: token-usage
      name: 'D:/path/to/dsh-token-usage/index.js'
      config:
        discoverLegacyHomes: true
```

### 方式二：作为标准 bundle

包内 `cordis.patch.yml` 已声明 `dsh.bundle`，可以：

```sh
dsh plugin --profile <name> add ./dsh-token-usage
```

## 配置

| 键 | 默认 | 说明 |
|---|---|---|
| `discoverLegacyHomes` | `true` | 自动发现同级的历史 DSH home |
| `legacySessionRoots` | `[]` | 额外会话根（绝对路径），如 `C:/Users/me/.dsh/sessions` |
| `timeZone` | 宿主时区 | 统计使用的 IANA 时区 |
| `cachePath` | `<DSH_HOME>/cache/dsh-token-usage/index.json` | 索引缓存位置（派生数据，可删） |
| `scanDebounceMs` | `1500` | 会话事件触发的重扫去抖 |

## HTTP 接口（仅 loopback）

前缀 `/_dsh/dsh-token-usage`：

- `GET /api/status` — 索引状态、数据源、时区、缓存位置；
- `GET /api/summary?granularity=day|week|month&from=YYYY-MM-DD&to=YYYY-MM-DD&providers=a,b&models=x,y&includeInherited=0|1`；
- `POST /api/refresh` — 重新扫描变化的文件（需要 `x-dsh-token-usage: 1` 头）；
- `POST /api/reindex` — 清空并全量重建（同上）。

## 测试

```sh
node test/fold.test.js
node test/summary.test.js
node test/zstd.test.js
node test/plugin.test.js
node test/client.test.js
node scripts/verify-real.mjs           # 真实数据校验（2026-10 期望值）
```

> Windows 沙箱下 `node --test test/` 会因 spawn 受限失败，直接运行各测试文件即可（node:test 在进程内执行）。

## 排障

- **页面显示「数据加载失败」**：确认 DSH 以 HTTP 方式提供界面（`dsh web`）；自定义协议（`dsh-app://`）下同源 fetch 不可用。
- **没有数据**：首次索引需要读取全部会话日志，`/api/status` 的 `active=true` 表示仍在进行；完成后点刷新。
- **数字和 DSH 会话统计不一致**：DSH 的会话 `tokenUsage` 含分支继承历史；勾选页面上的「计入分支继承」即可对齐。
- **缓存损坏**：删除 `<DSH_HOME>/cache/dsh-token-usage/` 后重启，插件会全量重建。
- 插件只写自己的缓存文件，不修改会话日志；路由只监听 loopback。

## 许可

[MIT](LICENSE)
