window.__ModuleLoader__.load({
  id: 'dsh-token-usage',
  factory: (require) => {
    'use strict'

    var module = { exports: {} }
    var exports = module.exports
    var React = require('react')
    var h = React.createElement

    var NS = 'dsh-token-usage'
    var API = '/_dsh/dsh-token-usage'
    var PANEL_ID = 'token-usage'

    var zh = {
      'panel.label': 'Token 用量',
      'title': 'Token 用量',
      'subtitle': '按日 / 周 / 月 / 时段，按渠道与模型统计本机 DSH 会话消耗的 token。',
      'granularity.day': '日',
      'granularity.week': '周',
      'granularity.month': '月',
      'granularity.slot': '时段',
      'slot.morning': '上午',
      'slot.afternoon': '下午',
      'slot.evening': '晚上',
      'slot.midnight': '午夜',
      'range.today': '今天',
      'range.thisWeek': '本周',
      'range.lastWeek': '上周',
      'range.thisMonth': '本月',
      'range.lastMonth': '上月',
      'range.halfYear': '半年',
      'range.all': '全部',
      'range.custom': '自定义',
      'range.from': '开始日期',
      'range.to': '结束日期',
      'range.label': '范围',
      'filter.providers': '渠道',
      'filter.models': '模型',
      'filter.workspaces': '工作区',
      'filter.granularity': '粒度',
      'filter.inherited': '计入分支继承',
      'filter.all': '全部',
      'section.trend': '趋势',
      'section.daypart': '时段分布',
      'section.periodDetail': '周期明细',
      'section.slotDetail': '时段明细',
      'action.refresh': '刷新',
      'action.refreshing': '刷新中…',
      'action.reindex': '重建索引',
      'action.reindexing': '重建中…',
      'reindex.confirm': '重建索引会重新读取全部会话日志，可能耗时 1–2 分钟。继续？',
      'status.indexing': '正在建立索引',
      'status.indexedAt': '上次索引',
      'status.sessions': '会话',
      'status.sources': '数据源',
      'status.timezone': '时区',
      'status.errors': '读取失败',
      'card.total': '合计（当前口径）',
      'card.fresh': '实际新消耗',
      'card.inherited': '分支继承',
      'card.cacheRead': '缓存读取',
      'card.output': '输出',
      'card.requests': '模型请求',
      'tip.tps': '平均 TPS',
      'section.hourly': '每小时消耗',
      'hour.hint': '点击柱子对比每小时的消耗（可多选）',
      'hour.empty': '这个时段没有数据',
      'hour.waiting': '正在读取每小时数据…',
      'hour.stale': '当前运行的 host 还不支持每小时数据，重启 DSH 后可用',
      'hour.close': '收起每小时消耗',
      'hour.count': '根柱子对比',
      'hour.remove': '从对比中移除这根柱子',
      'card.average': '平均每次请求',
      'table.period': '周期',
      'table.slot': '时段',
      'table.tokens': 'tokens',
      'table.share': '占比',
      'table.requests': '请求',
      'table.channel': '按渠道',
      'table.model': '按模型',
      'table.workspace': '按工作区',
      'col.channel': '渠道',
      'col.model': '模型',
      'col.workspace': '工作区',
      'table.empty': '当前范围内没有数据。',
      'empty.title': '还没有索引到会话',
      'empty.hint': '插件会在后台读取本机 DSH 会话日志；稍等片刻或点击刷新。',
      'error.title': '数据加载失败',
      'error.retry': '重试',
      'footer.note': '统计来自本机 DSH 会话日志；缓存读取占比很高，计费通常有折扣。',
      'footer.partial': '索引尚未完成，当前数字为部分数据。',
      'common.unknown': '未知',
      'notice.hostStale': '面板已是最新，但插件宿主（host）代码还是旧版本：完全退出并重新打开 DSH Desktop 后才会生效，当前结果仍是旧版聚合。',
    }

    var en = {
      'panel.label': 'Token usage',
      'title': 'Token usage',
      'subtitle': 'Tokens consumed by local DSH sessions, by day / week / month / daypart, provider, and model.',
      'granularity.day': 'Day',
      'granularity.week': 'Week',
      'granularity.month': 'Month',
      'granularity.slot': 'Daypart',
      'slot.morning': 'Morning',
      'slot.afternoon': 'Afternoon',
      'slot.evening': 'Evening',
      'slot.midnight': 'Late night',
      'range.today': 'Today',
      'range.thisWeek': 'This week',
      'range.lastWeek': 'Last week',
      'range.thisMonth': 'This month',
      'range.lastMonth': 'Last month',
      'range.halfYear': 'Half year',
      'range.all': 'All',
      'range.custom': 'Custom',
      'range.from': 'Start date',
      'range.to': 'End date',
      'range.label': 'Range',
      'filter.providers': 'Providers',
      'filter.models': 'Models',
      'filter.workspaces': 'Workspaces',
      'filter.granularity': 'Granularity',
      'filter.inherited': 'Include fork-inherited history',
      'filter.all': 'All',
      'section.trend': 'Trend',
      'section.daypart': 'Daypart distribution',
      'section.periodDetail': 'Period detail',
      'section.slotDetail': 'Daypart detail',
      'action.refresh': 'Refresh',
      'action.refreshing': 'Refreshing…',
      'action.reindex': 'Rebuild index',
      'action.reindexing': 'Rebuilding…',
      'reindex.confirm': 'Rebuilding the index re-reads every session log and may take 1–2 minutes. Continue?',
      'status.indexing': 'Indexing',
      'status.indexedAt': 'Last indexed',
      'status.sessions': 'sessions',
      'status.sources': 'sources',
      'status.timezone': 'Time zone',
      'status.errors': 'read errors',
      'card.total': 'Total (current basis)',
      'card.fresh': 'Actually consumed',
      'card.inherited': 'Fork-inherited',
      'card.cacheRead': 'Cache read',
      'card.output': 'Output',
      'card.requests': 'Model requests',
      'tip.tps': 'Average TPS',
      'section.hourly': 'Hourly usage',
      'hour.hint': 'Click bars to compare hourly usage (multi-select)',
      'hour.empty': 'No data inside this period',
      'hour.waiting': 'Reading hourly data…',
      'hour.stale': 'The running host does not serve hourly data yet; restart DSH.',
      'hour.close': 'Hide hourly usage',
      'hour.count': 'bars compared',
      'hour.remove': 'Remove this bar from the comparison',
      'card.average': 'Average per request',
      'table.period': 'Period',
      'table.slot': 'Daypart',
      'table.tokens': 'tokens',
      'table.share': 'Share',
      'table.requests': 'Requests',
      'table.channel': 'By provider',
      'table.model': 'By model',
      'table.workspace': 'By workspace',
      'col.channel': 'Provider',
      'col.model': 'Model',
      'col.workspace': 'Workspace',
      'table.empty': 'No data in this range.',
      'empty.title': 'No sessions indexed yet',
      'empty.hint': 'The plugin indexes local DSH session logs in the background; wait a moment or refresh.',
      'error.title': 'Failed to load data',
      'error.retry': 'Retry',
      'footer.note': 'Computed from local DSH session logs. Cache reads dominate and are usually billed at a discount.',
      'footer.partial': 'The index is still building; these numbers are partial.',
      'common.unknown': 'unknown',
      'notice.hostStale': 'The panel is up to date but the plugin host half is still the old build: quit and reopen DSH Desktop to apply it. These numbers still use the previous granularity.',
    }

    var CSS = [
      '.dtu-page{height:100%;overflow:auto;padding:20px 24px 48px;box-sizing:border-box;color:var(--dsw-alias-label-primary,#1f2329);font-size:13px;line-height:1.5;-webkit-app-region:no-drag}',
      '.dtu-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin:0 0 10px;-webkit-app-region:no-drag}',
      '.dtu-btn,.dtu-seg button,.dtu-chip,.dtu-check input,.dtu-date{-webkit-app-region:no-drag}',
      '.dtu-actions{flex:none;display:flex;gap:8px;align-items:center}',
      '.dtu-title{margin:0 0 4px;font-size:18px;font-weight:600}',
      '.dtu-sub{margin:0;color:var(--dsw-alias-label-tertiary,#8a9099);font-size:12px}',
      '.dtu-actions{display:flex;gap:8px;flex:none}',
      '.dtu-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#fff);color:inherit;border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer}',
      '.dtu-btn:hover{border-color:var(--dsw-alias-border-l3,#d0d5dd)}',
      '.dtu-btn[disabled]{opacity:.55;cursor:default}',
      '.dtu-btn.primary{border-color:rgba(127,127,127,.65);color:var(--dsw-alias-label-primary,#1f2329);background:rgba(127,127,127,.18)}',
      '.dtu-controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:14px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:10px;background:var(--dsw-alias-bg-layer-2,#f7f8fa)}',
      '.dtu-group{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dtu-group-label{color:var(--dsw-alias-label-tertiary,#8a9099);font-size:12px;flex:none}',
      '.dtu-seg{display:inline-flex;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:8px;overflow:hidden;background:rgba(127,127,127,.10)}',
      '.dtu-seg button{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#5b636e);padding:4px 12px;font-size:12px;cursor:pointer}',
      '.dtu-seg button:hover{color:var(--dsw-alias-label-primary,#1f2329)}',
      '.dtu-seg button.active{background:rgba(127,127,127,.30);color:var(--dsw-alias-label-primary,#1f2329);font-weight:600;box-shadow:inset 0 0 0 1px rgba(127,127,127,.55)}',
      '.dtu-select{appearance:none;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:8px;background:var(--dsw-alias-bg-layer-3,#fff);color:inherit;padding:4px 10px;font-size:12px;max-width:200px}',
      '.dtu-date{appearance:none;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:8px;background:var(--dsw-alias-bg-layer-3,#fff);color:inherit;padding:3px 8px;font-size:12px;font-family:inherit;color-scheme:light}',
      '.dtu-date:focus{outline:none;border-color:rgba(127,127,127,.7)}',
      '@media (prefers-color-scheme:dark){.dtu-date{color-scheme:dark}}',
      '.dtu-chips{display:flex;flex-wrap:wrap;gap:6px;max-height:64px;overflow:auto}',
      '.dtu-chip{appearance:none;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:transparent;color:var(--dsw-alias-label-secondary,#5b636e);border-radius:999px;padding:1px 10px;font-size:12px;cursor:pointer;white-space:nowrap}',
      '.dtu-chip:hover{color:var(--dsw-alias-label-primary,#1f2329);border-color:var(--dsw-alias-border-l3,#d0d5dd)}',
      '.dtu-chip.active{border-color:rgba(127,127,127,.65);color:var(--dsw-alias-label-primary,#1f2329);background:rgba(127,127,127,.30);font-weight:600}',
      '.dtu-check{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary,#5b636e);cursor:pointer;user-select:none}',
      '.dtu-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:18px}',
      '.dtu-card{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;padding:10px 14px;background:var(--dsw-alias-bg-layer-2,#fff);min-width:0}',
      '.dtu-card-label{font-size:12px;color:var(--dsw-alias-label-tertiary,#8a9099);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dtu-card-value{font-size:20px;font-weight:600;margin-top:2px;font-variant-numeric:tabular-nums}',
      '.dtu-card-sub{font-size:11px;color:var(--dsw-alias-label-tertiary,#8a9099);margin-top:1px}',
      '.dtu-section{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;padding:12px 14px;margin-bottom:16px;background:var(--dsw-alias-bg-layer-2,#fff)}',
      '.dtu-section h3{margin:0 0 10px;font-size:13px;font-weight:600;display:flex;justify-content:space-between;gap:8px;align-items:baseline}',
      '.dtu-section-total{font-size:11px;font-weight:400;color:var(--dsw-alias-label-tertiary,#8a9099);font-variant-numeric:tabular-nums}',
      '.dtu-chart{position:relative;display:flex;gap:10px;height:238px;padding-top:8px}',
      '.dtu-yaxis{position:relative;width:50px;flex:none;height:100%}',
      '.dtu-yaxis-inner{position:absolute;left:0;right:0;top:0;bottom:22px}',
      '.dtu-yaxis-label{position:absolute;right:0;transform:translateY(-50%);font-size:10px;line-height:12px;color:var(--dsw-alias-label-tertiary,#8a9099);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.dtu-plot{position:relative;flex:1;min-width:0;height:100%}',
      '.dtu-gridlines{position:absolute;left:0;right:0;top:0;bottom:22px}',
      '.dtu-gridline{position:absolute;left:0;right:0;border-top:1px dashed var(--dsw-alias-border-l1,#eef0f3)}',
      '.dtu-bars{position:absolute;left:0;right:0;top:0;bottom:22px;display:flex;align-items:flex-end;gap:3px;padding:0 2px}',
      '.dtu-bar-col{position:relative;flex:1 1 0;min-width:2px;height:100%;display:flex;align-items:flex-end;justify-content:center;border-radius:8px;transition:background .15s ease;cursor:pointer}',
      '.dtu-bar-col.hot{background:rgba(127,127,127,.10)}',
      '.dtu-bar-col.picked{background:rgba(127,127,127,.16);box-shadow:inset 0 0 0 1px rgba(127,127,127,.55)}',
      '.dtu-bar{width:100%;max-width:36px;border-radius:7px 7px 2px 2px;background-color:var(--dsw-alias-brand-primary,#4f7cff);background-image:linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(0,0,0,.26) 100%);box-shadow:0 6px 18px rgba(127,127,127,.18);transform-origin:bottom;animation:dtu-grow .45s cubic-bezier(.2,.72,.3,1) both}',
      '@keyframes dtu-grow{from{transform:scaleY(.15);opacity:.35}to{transform:scaleY(1);opacity:1}}',
      '.dtu-bar-col.hot .dtu-bar{filter:brightness(1.08)}',
      '.dtu-guide{position:absolute;top:0;bottom:22px;width:0;border-left:1px dashed rgba(127,127,127,.45);pointer-events:none}',
      '.dtu-xaxis{position:absolute;left:0;right:0;bottom:0;height:20px;display:flex;gap:3px;padding:0 2px;overflow:hidden}',
      '.dtu-xlabel{flex:1 1 0;min-width:2px;overflow:hidden;white-space:nowrap;text-align:center;font-size:10px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8a9099);transition:color .15s ease}',
      '.dtu-xlabel.hot{color:var(--dsw-alias-label-primary,#1f2329);font-weight:600}',
      '.dtu-hint{margin:2px 0 0;font-size:11px;color:var(--dsw-alias-label-tertiary,#8a9099)}',
      '.dtu-line{display:flex;gap:10px;padding-top:6px}',
      '.dtu-line-yaxis{position:relative;width:50px;flex:none;height:158px}',
      '.dtu-line-body{position:relative;flex:1;min-width:0}',
      '.dtu-line-plot{position:relative;height:158px}',
      '.dtu-line-svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}',
      '.dtu-line-dot{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:var(--dsw-alias-brand-primary,#4f7cff);box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-2,#fff);transition:transform .12s ease}',
      '.dtu-line-dot.hot{width:7px;height:7px;margin:-3.5px 0 0 -3.5px;transform:scale(1.35);z-index:3}',
      '.dtu-line-hit{position:absolute;top:0;bottom:0;z-index:2}',
      '.dtu-line-guide{position:absolute;top:0;bottom:0;width:0;border-left:1px dashed rgba(127,127,127,.45);pointer-events:none;z-index:1}',
      '.dtu-legend{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}',
      '.dtu-legend-item{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:transparent;cursor:pointer;font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary,#5b636e);transition:border-color .12s ease,background .12s ease}',
      '.dtu-legend-item:hover{border-color:rgba(127,127,127,.65);background:rgba(127,127,127,.10)}',
      '.dtu-legend-dot{width:8px;height:8px;border-radius:50%;flex:none}',
      '.dtu-legend-label{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dtu-legend-value{color:var(--dsw-alias-label-tertiary,#8a9099);font-variant-numeric:tabular-nums}',
      '.dtu-tip-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:5px;vertical-align:middle}',
      '.dtu-line-xlabels{position:relative;height:18px;margin-top:2px}',
      '.dtu-line-xlabel{position:absolute;top:0;transform:translateX(-50%);font-size:10px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8a9099);white-space:nowrap}',
      '.dtu-line-xlabel.hot{color:var(--dsw-alias-label-primary,#1f2329);font-weight:600}',
      '.dtu-line-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 6px}',
      '.dtu-line-title{font-size:13px;font-weight:600}',
      '.dtu-line-sum{font-size:11px;font-weight:400;color:var(--dsw-alias-label-tertiary,#8a9099);font-variant-numeric:tabular-nums}',
      '.dtu-tip{position:absolute;z-index:6;padding:7px 10px;border-radius:9px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:0 10px 28px rgba(0,0,0,.26);pointer-events:none;font-size:12px;line-height:1.55;white-space:nowrap}',
      '.dtu-tip-title{font-weight:600;margin-bottom:3px;color:var(--dsw-alias-label-primary,#1f2329)}',
      '.dtu-tip-total{font-size:16px;font-weight:700;letter-spacing:.2px;color:var(--dsw-alias-label-primary,#1f2329);margin-bottom:2px;font-variant-numeric:tabular-nums}',
      '.dtu-tip-row{display:flex;justify-content:space-between;gap:18px;color:var(--dsw-alias-label-secondary,#5b636e)}',
      '.dtu-tip-row b{color:var(--dsw-alias-label-primary,#1f2329);font-weight:600;font-variant-numeric:tabular-nums}',
      '.dtu-table{width:100%;border-collapse:collapse}',
      '.dtu-table th,.dtu-table td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--dsw-alias-border-l1,#eef0f3);font-variant-numeric:tabular-nums}',
      '.dtu-table th{font-weight:500;color:var(--dsw-alias-label-tertiary,#8a9099);font-size:12px}',
      '.dtu-table td.num,.dtu-table th.num{text-align:right}',
      '.dtu-table td.path{max-width:520px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dtu-table tr:last-child td{border-bottom:0}',
      '.dtu-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px}',
      '.dtu-progress{height:6px;border-radius:3px;background:var(--dsw-alias-border-l1,#eef0f3);overflow:hidden;margin:8px 0}',
      '.dtu-progress>div{height:100%;background:var(--dsw-alias-brand-primary,#4f7cff);transition:width .3s}',
      '.dtu-status{display:flex;flex-wrap:wrap;gap:14px;color:var(--dsw-alias-label-tertiary,#8a9099);font-size:12px;margin-bottom:8px}',
      '.dtu-notice{margin:0 0 12px;padding:7px 12px;border-radius:8px;border:1px solid rgba(230,170,70,.5);background:rgba(230,170,70,.14);color:var(--dsw-alias-label-primary,#1f2329);font-size:12px;line-height:1.5}',
      '.dtu-empty{text-align:center;padding:56px 20px;color:var(--dsw-alias-label-tertiary,#8a9099)}',
      '.dtu-empty h4{margin:0 0 6px;font-size:14px;color:var(--dsw-alias-label-secondary,#5b636e)}',
      '.dtu-error{color:var(--dsw-alias-label-error,#d33);margin:8px 0}',
      '.dtu-footer{margin-top:20px;color:var(--dsw-alias-label-tertiary,#8a9099);font-size:11px;display:flex;flex-direction:column;gap:4px}',
      '.dtu-muted{color:var(--dsw-alias-label-tertiary,#8a9099)}',
      '.dtu-nowrap{white-space:nowrap}',
    ].join('')

    /**
     * Register the page stylesheet, replacing any copy from an earlier load.
     * @returns {void}
     */
    function ensureStyle() {
      var previous = document.getElementById('dsh-token-usage-style')
      if (previous !== null && previous.parentNode !== null) previous.parentNode.removeChild(previous)
      var style = document.createElement('style')
      style.id = 'dsh-token-usage-style'
      style.textContent = CSS
      ;(document.head || document.documentElement).appendChild(style)
    }

    /**
     * Format a token count for display.
     * @param {number} value - Token count.
     * @returns {string} Compact string.
     */
    function formatTokens(value) {
      var number = Number(value) || 0
      var absolute = Math.abs(number)
      if (absolute >= 1e8) return (number / 1e8).toFixed(2) + '亿'
      if (absolute >= 1e4) return (number / 1e4).toFixed(1) + '万'
      return String(Math.round(number))
    }

    /**
     * Format an integer with thousands separators.
     * @param {number} value - Integer.
     * @returns {string} Grouped string.
     */
    function formatInt(value) {
      return (Number(value) || 0).toLocaleString('en-US')
    }

    /**
     * Total tokens of one aggregated bucket.
     * @param {object | undefined} bucket - Bucket with token fields.
     * @returns {number} Token total.
     */
    function totalOf(bucket) {
      if (bucket === undefined || bucket === null) return 0
      return (bucket.input || 0) + (bucket.output || 0) + (bucket.cacheRead || 0) + (bucket.cacheWrite || 0)
    }

    /**
     * Average output speed of one bucket: output tokens over generation time.
     * @param {object | undefined} bucket - Aggregated bucket.
     * @returns {number | null} Tokens per second, or null when the bucket has no
     *   output or the index records no generation time for it.
     */
    function tpsOf(bucket) {
      if (bucket === undefined || bucket === null) return null
      var output = Number(bucket.output) || 0
      var decodeMs = Number(bucket.decodeMs) || 0
      if (output <= 0 || decodeMs <= 0) return null
      return output / (decodeMs / 1000)
    }

    /**
     * Format a generation rate for the hover tooltip.
     * @param {number} value - Tokens per second.
     * @returns {string} e.g. `48.6 tok/s`.
     */
    function formatTps(value) {
      var text = value >= 100 ? String(Math.round(value)) : value.toFixed(1)
      return text + ' tok/s'
    }

    /**
     * Round a value up to a readable axis maximum.
     * @param {number} value - Raw maximum.
     * @returns {number} Axis maximum.
     */
    function niceMax(value) {
      if (!Number.isFinite(value) || value <= 0) return 1
      var exponent = Math.floor(Math.log10(value))
      var base = Math.pow(10, exponent)
      var fraction = value / base
      var nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10
      return nice * base
    }

    /**
     * Short axis label of one bucket.
     * @param {string} key - Bucket key.
     * @param {string} granularity - Active granularity.
     * @param {(key: string) => string} [t] - Translator.
     * @returns {string} Axis label.
     */
    function axisLabel(key, granularity, t) {
      if (granularity === 'month') return key
      if (granularity === 'week') {
        var weekAt = key.indexOf('-W')
        return weekAt === -1 ? key : 'W' + key.slice(weekAt + 2)
      }
      if (granularity === 'slot') return t ? slotLabel(key, t) : key
      return key.slice(5)
    }

    /** Range presets in display order. */
    var RANGE_PRESETS = [
      { id: 'today', key: 'range.today' },
      { id: 'this-week', key: 'range.thisWeek' },
      { id: 'last-week', key: 'range.lastWeek' },
      { id: 'this-month', key: 'range.thisMonth' },
      { id: 'last-month', key: 'range.lastMonth' },
      { id: 'half-year', key: 'range.halfYear' },
      { id: 'all', key: 'range.all' },
      { id: 'custom', key: 'range.custom' },
    ]

    /** Granularity ids the panel understands, in display order. */
    var GRANULARITIES = ['day', 'week', 'month', 'slot']

    /** Clock slots of the `时段` granularity, in display order, with their hour span. */
    var CLOCK_SLOTS = [
      { id: 'morning', start: 6, end: 12 },
      { id: 'afternoon', start: 12, end: 18 },
      { id: 'evening', start: 18, end: 24 },
      { id: 'midnight', start: 0, end: 6 },
    ]

    /**
     * Translated name of one clock slot.
     * @param {string} id - Slot id reported by the host.
     * @param {(key: string) => string} t - Translator.
     * @returns {string} Slot name.
     */
    function slotLabel(id, t) {
      var key = 'slot.' + id
      var label = t(key)
      if (label !== key) return label
      // An id outside the four dayparts (a stale host answering a slot query with
      // day buckets) must not leak a raw date into the table.
      var unknown = t('common.unknown')
      return unknown === 'common.unknown' ? id : unknown
    }

    /**
     * Hour span covered by one clock slot.
     * @param {string} id - Slot id.
     * @returns {string} `06:00–12:00` style span, empty when unknown.
     */
    function slotSpan(id) {
      var match = null
      for (var index = 0; index < CLOCK_SLOTS.length; index += 1) {
        if (CLOCK_SLOTS[index].id === id) { match = CLOCK_SLOTS[index]; break }
      }
      if (match === null) return ''
      var pad = function (hour) { return (hour < 10 ? '0' : '') + hour }
      return pad(match.start) + ':00–' + pad(match.end) + ':00'
    }

    /** Storage key holding the filter selection of the previous visit. */
    var PREFS_KEY = 'dsh-token-usage/filters'

    /** Last known selection, kept in memory so a remount never depends on storage. */
    var prefsMemory = null

    /**
     * Access browser storage without assuming the renderer allows it.
     * @returns {Storage | null} Storage handle or null.
     */
    function prefsStorage() {
      try {
        if (typeof window === 'undefined' || window === null) return null
        var storage = window.localStorage
        if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') return storage
      } catch (error) {
        return null
      }
      return null
    }

    /**
     * Keep only the wanted strings of an unknown value.
     * @param {any} value - Candidate list.
     * @returns {string[]} Non-empty strings.
     */
    function stringList(value) {
      if (!Array.isArray(value)) return []
      return value.filter(function (item) { return typeof item === 'string' && item !== '' })
    }

    /**
     * Keep a `YYYY-MM-DD` value, or return an empty string.
     * @param {any} value - Candidate day.
     * @returns {string} Valid day or ''.
     */
    function dayValue(value) {
      return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
    }

    /**
     * Bounds of the hand-picked range, tolerating empty and inverted ends.
     * @param {string} from - Picked start day.
     * @param {string} to - Picked end day.
     * @returns {{ from: string | null, to: string | null }} Bounds.
     */
    function customRange(from, to) {
      var start = dayValue(from)
      var end = dayValue(to)
      if (start !== '' && end !== '' && start > end) {
        var swap = start
        start = end
        end = swap
      }
      return { from: start === '' ? null : start, to: end === '' ? null : end }
    }

    /**
     * Coerce an unknown value into a usable filter selection.
     * @param {any} raw - Candidate selection.
     * @returns {object} Normalized selection; unknown fields fall back to the defaults.
     */
    function normalizePrefs(raw) {
      var source = raw !== null && typeof raw === 'object' ? raw : {}
      var granularity = GRANULARITIES.indexOf(source.granularity) === -1 ? 'day' : source.granularity
      var preset = RANGE_PRESETS.some(function (entry) { return entry.id === source.preset }) ? source.preset : 'this-month'
      return {
        granularity: granularity,
        preset: preset,
        from: dayValue(source.from),
        to: dayValue(source.to),
        providers: stringList(source.providers),
        models: stringList(source.models),
        workspaces: stringList(source.workspaces),
        includeInherited: source.includeInherited === true,
      }
    }

    /**
     * Read the filter selection left behind by the previous visit.
     * @returns {object} Selection to start from.
     */
    function loadPrefs() {
      if (prefsMemory !== null) return prefsMemory
      var storage = prefsStorage()
      if (storage !== null) {
        try {
          var stored = storage.getItem(PREFS_KEY)
          if (typeof stored === 'string' && stored !== '') {
            prefsMemory = normalizePrefs(JSON.parse(stored))
            return prefsMemory
          }
        } catch (error) {
          // A corrupt or forbidden entry simply means "no previous visit".
        }
      }
      return normalizePrefs(null)
    }

    /**
     * Remember the current selection for the next visit.
     * @param {object} next - Current selection.
     * @returns {void}
     */
    function savePrefs(next) {
      prefsMemory = normalizePrefs(next)
      var storage = prefsStorage()
      if (storage === null) return
      try {
        storage.setItem(PREFS_KEY, JSON.stringify(prefsMemory))
      } catch (error) {
        // Quota or policy failures only cost the persistence, never the panel.
      }
    }

    /**
     * Percentage string of one value within a total.
     * @param {number} value - Part.
     * @param {number} total - Whole.
     * @returns {string} Percentage.
     */
    function formatShare(value, total) {
      if (!total) return '0%'
      return (value / total * 100).toFixed(1) + '%'
    }

    /**
     * Last path segment of a workspace directory.
     * @param {string} path - Workspace path.
     * @returns {string} Base name, or '' when the path is empty.
     */
    function baseName(path) {
      var parts = String(path === null || path === undefined ? '' : path).split(/[\\/]+/)
      var name = ''
      for (var index = 0; index < parts.length; index += 1) {
        if (parts[index] !== '') name = parts[index]
      }
      return name
    }

    /**
     * Label of one workspace row.
     * @param {string} workspace - Workspace path or the `unknown` sentinel.
     * @param {(key: string) => string} [t] - Translator.
     * @returns {string} Label.
     */
    function workspaceLabel(workspace, t) {
      if (workspace === '' || workspace === 'unknown') return t ? t('common.unknown') : 'unknown'
      return workspace
    }

    /**
     * Hour window a clicked bucket stands for.
     *
     * A period bucket (day/week/month) covers the whole clock day, while a
     * daypart bar covers only its own hours.
     * @param {object} row - Clicked series row.
     * @param {string} granularity - Active granularity.
     * @returns {{ from: number, to: number }} Inclusive local hours.
     */
    function hourWindowOf(row, granularity) {
      if (granularity !== 'slot') return { from: 0, to: 23 }
      for (var index = 0; index < CLOCK_SLOTS.length; index += 1) {
        var slot = CLOCK_SLOTS[index]
        if (slot.id !== row.key) continue
        return { from: slot.start, to: slot.end === 24 ? 23 : slot.end - 1 }
      }
      return { from: 0, to: 23 }
    }

    /**
     * `06:00–07:00` caption of one local hour.
     * @param {number} hour - Local hour.
     * @returns {string} Caption.
     */
    function hourCaption(hour) {
      var pad = function (value) { return (value < 10 ? '0' : '') + value }
      return pad(hour) + ':00–' + pad(hour + 1) + ':00'
    }

    /** Series colours of the hourly comparison; legible on both themes. */
    var LINE_COLORS = ['#4c8dff', '#12b886', '#f59f00', '#e64980', '#7048e8', '#0ca678', '#fd7e14', '#1098ad']

    /** Most bars that can be compared at once; the oldest pick makes room. */
    var MAX_PICKS = 8

    /**
     * Turn the picked bars and their hourly payloads into plottable lines.
     *
     * Each line keeps only its used span: silent hours in front of and behind the
     * activity are dropped, while interior zeros stay as real dips. The shared
     * hour domain is the union of those spans, so daypart bars line up with day
     * bars instead of being stretched across the whole clock.
     * @param {Array<object>} picks - Selected bars.
     * @param {object} hourlyMap - Hourly summaries keyed by pick id.
     * @returns {{ lines: Array<object>, from: number | null, to: number | null, total: number, peak: number, pending: boolean, stale: boolean }}
     */
    function buildHourlyLines(picks, hourlyMap) {
      var lines = []
      var from = null
      var to = null
      var total = 0
      var peak = 1
      var pending = false
      var stale = false
      picks.forEach(function (pick, order) {
        var summary = hourlyMap[pick.id]
        if (summary === undefined) pending = true
        if (summary !== null && summary !== undefined && summary.granularity !== 'hour') stale = true
        var rows = summary !== null && summary !== undefined && Array.isArray(summary.series) ? summary.series : []
        var points = []
        for (var index = 0; index < rows.length; index += 1) {
          var hour = Number(rows[index].key)
          if (!Number.isInteger(hour) || hour < pick.hourFrom || hour > pick.hourTo) continue
          points.push({ hour: hour, value: totalOf(rows[index].included), requests: rows[index].included.requests })
        }
        points.sort(function (left, right) { return left.hour - right.hour })
        var first = 0
        while (first < points.length && points[first].value === 0) first += 1
        var last = points.length - 1
        while (last >= first && points[last].value === 0) last -= 1
        var drawn = first <= last ? points.slice(first, last + 1) : []
        var lineTotal = 0
        drawn.forEach(function (point) {
          lineTotal += point.value
          total += point.value
          peak = Math.max(peak, point.value)
        })
        if (drawn.length > 0) {
          from = from === null ? drawn[0].hour : Math.min(from, drawn[0].hour)
          to = to === null ? drawn[drawn.length - 1].hour : Math.max(to, drawn[drawn.length - 1].hour)
        }
        lines.push({
          pick: pick,
          color: LINE_COLORS[order % LINE_COLORS.length],
          points: drawn,
          total: lineTotal,
        })
      })
      return { lines: lines, from: from, to: to, total: total, peak: peak, pending: pending, stale: stale }
    }

    /**
     * Local `YYYY-MM-DD` of a date.
     * @param {Date} date - Date.
     * @returns {string} Local day string.
     */
    function localDay(date) {
      var month = String(date.getMonth() + 1).padStart(2, '0')
      var day = String(date.getDate()).padStart(2, '0')
      return date.getFullYear() + '-' + month + '-' + day
    }

    /**
     * Resolve one range preset into inclusive local day bounds.
     * @param {string} preset - Preset id.
     * @returns {{ from: string | null, to: string | null }} Bounds.
     */
    function rangeOf(preset) {
      var now = new Date()
      if (preset === 'all') return { from: null, to: null }
      if (preset === 'today') {
        var today = localDay(now)
        return { from: today, to: today }
      }
      if (preset === 'this-week') {
        var weekdayOffset = (now.getDay() + 6) % 7
        var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - weekdayOffset)
        return { from: localDay(monday), to: localDay(now) }
      }
      if (preset === 'last-week') {
        // The whole previous ISO week: Monday through Sunday, never clipped to today.
        var lastWeekOffset = (now.getDay() + 6) % 7
        var thisMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - lastWeekOffset)
        var lastMonday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() - 7)
        var lastSunday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() - 1)
        return { from: localDay(lastMonday), to: localDay(lastSunday) }
      }
      if (preset === 'last-month') {
        var lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        var lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
        return { from: localDay(lastMonthStart), to: localDay(lastMonthEnd) }
      }
      if (preset === 'half-year') {
        var halfYearStart = new Date(now.getFullYear(), now.getMonth() - 5, 1)
        return { from: localDay(halfYearStart), to: localDay(now) }
      }
      var first = new Date(now.getFullYear(), now.getMonth(), 1)
      return { from: localDay(first), to: localDay(now) }
    }

    /**
     * Fetch JSON from the plugin route.
     * @param {string} url - Relative URL.
     * @param {object} [options] - Fetch options.
     * @returns {Promise<any>} Parsed JSON.
     */
    async function fetchJSON(url, options) {
      var response = await fetch(url, Object.assign({ credentials: 'same-origin' }, options || {}))
      if (!response.ok) throw new Error('HTTP ' + response.status)
      return await response.json()
    }

    /** Selected pill styling applied inline so no ambient rule can repaint it. */
    var ACTIVE_PILL_STYLE = {
      background: 'rgba(127,127,127,0.32)',
      color: 'var(--dsw-alias-label-primary, #f9fafb)',
      fontWeight: 600,
      boxShadow: 'inset 0 0 0 1px rgba(127,127,127,0.60)',
    }
    /** Resting pill styling. */
    var IDLE_PILL_STYLE = {
      background: 'transparent',
      color: 'var(--dsw-alias-label-secondary, #5b636e)',
      fontWeight: 400,
    }
    /** Selected chip styling. */
    var ACTIVE_CHIP_STYLE = {
      background: 'rgba(127,127,127,0.32)',
      color: 'var(--dsw-alias-label-primary, #f9fafb)',
      borderColor: 'rgba(127,127,127,0.70)',
      fontWeight: 600,
    }

    /**
     * Human period label.
     * @param {object} row - Series row.
     * @param {string} granularity - Active granularity.
     * @param {(key: string) => string} [t] - Translator.
     * @returns {string} Label.
     */
    function periodLabel(row, granularity, t) {
      if (granularity === 'slot') {
        var name = t ? slotLabel(row.key, t) : row.key
        var span = slotSpan(row.key)
        return span === '' ? name : name + ' · ' + span
      }
      if (granularity === 'day') return row.key
      if (row.from === row.to) return row.from
      return row.from + ' ~ ' + row.to
    }

    /**
     * One command button.
     * @param {object} props - Button props.
     * @returns {object} React element.
     */
    function Button(props) {
      return h('button', {
        type: 'button',
        className: 'dtu-btn' + (props.primary ? ' primary' : ''),
        disabled: props.disabled,
        onClick: props.onClick,
      }, props.label)
    }

    /**
     * Sidebar icon of the panel.
     * @param {object} props - Slot owner props.
     * @returns {object} React element.
     */
    function Icon(props) {
      var size = props && props.size ? props.size : 16
      var active = props && props.active
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        'aria-hidden': 'true', style: { opacity: active ? 1 : 0.75 },
      }, [
        h('rect', { key: 'a', x: 2, y: 8, width: 3, height: 6, rx: 1, fill: 'currentColor' }),
        h('rect', { key: 'b', x: 6.5, y: 4, width: 3, height: 10, rx: 1, fill: 'currentColor', opacity: 0.75 }),
        h('rect', { key: 'c', x: 11, y: 6, width: 3, height: 8, rx: 1, fill: 'currentColor', opacity: 0.55 }),
      ])
    }

    /**
     * Token usage page.
     * @param {object} props - Slot props including the locale translator.
     * @returns {object} React element.
     */
    function Page(props) {
      var t = props && typeof props.t === 'function' ? props.t : function (key) { return key }
      var initial = loadPrefs()
      var [granularity, setGranularity] = React.useState(initial.granularity)
      var [preset, setPreset] = React.useState(initial.preset)
      var [providers, setProviders] = React.useState(initial.providers)
      var [models, setModels] = React.useState(initial.models)
      var [includeInherited, setIncludeInherited] = React.useState(initial.includeInherited)
      var [summary, setSummary] = React.useState(null)
      var [status, setStatus] = React.useState(null)
      var [error, setError] = React.useState(null)
      var [loading, setLoading] = React.useState(true)
      var [reindexing, setReindexing] = React.useState(false)
      var [refreshing, setRefreshing] = React.useState(false)
      var [hover, setHover] = React.useState(null)
      var [reindexAt, setReindexAt] = React.useState(0)
      var [tick, setTick] = React.useState(0)
      var [notice, setNotice] = React.useState(null)
      var [custom, setCustom] = React.useState({ from: initial.from, to: initial.to })
      var [workspaces, setWorkspaces] = React.useState(initial.workspaces)
      var [picks, setPicks] = React.useState([])
      var [hourlyMap, setHourlyMap] = React.useState({})
      var [hourHover, setHourHover] = React.useState(null)
      var wasActive = React.useRef(false)

      var providerKey = providers.join('\u0000')
      var modelKey = models.join('\u0000')
      var workspaceKey = workspaces.join('\u0000')
      var picksKey = picks.map(function (pick) { return pick.id }).join('|')

      React.useEffect(function () {
        var cancelled = false
        var controller = new AbortController()
        setLoading(true)
        setError(null)
        var range = preset === 'custom' ? customRange(custom.from, custom.to) : rangeOf(preset)
        var params = new URLSearchParams()
        params.set('granularity', granularity)
        if (range.from !== null) params.set('from', range.from)
        if (range.to !== null) params.set('to', range.to)
        if (providers.length > 0) params.set('providers', providers.join(','))
        if (models.length > 0) params.set('models', models.join(','))
        if (workspaces.length > 0) params.set('workspaces', workspaces.join(','))
        params.set('includeInherited', includeInherited ? '1' : '0')
        fetchJSON(API + '/api/summary?' + params.toString(), { signal: controller.signal })
          .then(function (data) {
            if (cancelled) return
            setSummary(data)
            // The host echoes what it applied: a missing field or another
            // granularity means the running host half is older than this bundle.
            var stale = data !== null && data !== undefined && (
              (data.granularity !== undefined && data.granularity !== granularity)
              || !Array.isArray(data.byWorkspace)
              || !(data.facets && Array.isArray(data.facets.workspaces))
            )
            setNotice(stale ? t('notice.hostStale') : null)
          })
          .catch(function (failure) {
            if (!cancelled && failure && failure.name !== 'AbortError') setError(String(failure.message || failure))
          })
          .then(function () {
            if (!cancelled) setLoading(false)
          })
        return function () {
          cancelled = true
          controller.abort()
        }
      }, [granularity, preset, custom.from, custom.to, providerKey, modelKey, workspaceKey, includeInherited, tick])

      // Hourly comparison of the picked bars: each pick carries its own day range
      // (and, for a daypart bar, its own hour window), so each one is queried.
      React.useEffect(function () {
        if (picks.length === 0) {
          setHourlyMap({})
          setHourHover(null)
          return function () {}
        }
        var cancelled = false
        var controllers = []
        var requests = picks.map(function (pick) {
          var controller = new AbortController()
          controllers.push(controller)
          var params = new URLSearchParams()
          params.set('granularity', 'hour')
          if (pick.from !== null) params.set('from', pick.from)
          if (pick.to !== null) params.set('to', pick.to)
          if (providers.length > 0) params.set('providers', providers.join(','))
          if (models.length > 0) params.set('models', models.join(','))
          if (workspaces.length > 0) params.set('workspaces', workspaces.join(','))
          params.set('includeInherited', includeInherited ? '1' : '0')
          return fetchJSON(API + '/api/summary?' + params.toString(), { signal: controller.signal })
            .then(function (data) { return { id: pick.id, data: data } })
            .catch(function () { return { id: pick.id, data: null } })
        })
        Promise.all(requests).then(function (results) {
          if (cancelled) return
          var next = {}
          results.forEach(function (result) { next[result.id] = result.data })
          setHourlyMap(next)
        })
        return function () {
          cancelled = true
          controllers.forEach(function (controller) { controller.abort() })
        }
      }, [picksKey, providerKey, modelKey, workspaceKey, includeInherited, tick])

      // A different granularity or range means different bars, so the previous
      // selection cannot apply any more.
      React.useEffect(function () {
        setPicks([])
      }, [granularity, preset, custom.from, custom.to])

      React.useEffect(function () {
        var cancelled = false
        var timer = null
        function poll() {
          fetchJSON(API + '/api/status')
            .then(function (next) {
              if (cancelled) return
              setStatus(next)
              if (wasActive.current && next && next.active === false) setTick(function (value) { return value + 1 })
              wasActive.current = Boolean(next && next.active)
              timer = setTimeout(poll, next && next.active ? 1200 : 5000)
            })
            .catch(function () {
              if (!cancelled) timer = setTimeout(poll, 8000)
            })
        }
        poll()
        return function () {
          cancelled = true
          if (timer !== null) clearTimeout(timer)
        }
      }, [])

      React.useEffect(function () {
        if (reindexing && status && status.active === false && status.indexedAt >= reindexAt) {
          setReindexing(false)
          setTick(function (value) { return value + 1 })
        }
      }, [status, reindexing, reindexAt])

      React.useEffect(function () {
        savePrefs({
          granularity: granularity,
          preset: preset,
          from: custom.from,
          to: custom.to,
          providers: providers,
          models: models,
          workspaces: workspaces,
          includeInherited: includeInherited,
        })
      }, [granularity, preset, custom.from, custom.to, providerKey, modelKey, workspaceKey, includeInherited])

      function toggleProvider(name) {
        setProviders(function (current) {
          return current.indexOf(name) === -1 ? current.concat(name) : current.filter(function (item) { return item !== name })
        })
      }

      function toggleWorkspace(name) {
        setWorkspaces(function (current) {
          return current.indexOf(name) === -1 ? current.concat(name) : current.filter(function (item) { return item !== name })
        })
      }

      function toggleModel(name) {
        setModels(function (current) {
          return current.indexOf(name) === -1 ? current.concat(name) : current.filter(function (item) { return item !== name })
        })
      }

      /**
       * Switch the range preset; picking the hand-made range pre-fills it once.
       * @param {string} id - Preset id.
       * @returns {void}
       */
      function selectPreset(id) {
        if (id === 'custom' && custom.from === '' && custom.to === '') {
          setCustom({
            from: localDay(new Date(Date.now() - 6 * 86_400_000)),
            to: localDay(new Date()),
          })
        }
        setPreset(id)
      }

      /**
       * Move one end of the hand-made range, which also activates it.
       * @param {'from'|'to'} field - Which end changed.
       * @param {string} value - Picked `YYYY-MM-DD` (empty clears it).
       * @returns {void}
       */
      function changeDate(field, value) {
        setCustom(field === 'from'
          ? { from: value, to: custom.to }
          : { from: custom.from, to: value })
        setPreset('custom')
      }

      function waitForIndexUpdate(before) {
        var deadline = Date.now() + 15000
        return new Promise(function (resolve) {
          function poll() {
            fetchJSON(API + '/api/status').then(function (next) {
              if (next && next.active === false && next.indexedAt > before) {
                setStatus(next)
                resolve()
                return
              }
              if (Date.now() > deadline) { resolve(); return }
              setTimeout(poll, 600)
            }).catch(function () {
              if (Date.now() > deadline) { resolve(); return }
              setTimeout(poll, 800)
            })
          }
          poll()
        })
      }

      function refresh() {
        if (refreshing) return
        var before = status && status.indexedAt ? status.indexedAt : 0
        setRefreshing(true)
        fetchJSON(API + '/api/refresh', { method: 'POST', headers: { 'x-dsh-token-usage': '1' } })
          .then(function () { return waitForIndexUpdate(before) }, function () { return null })
          .then(function () {
            setTick(function (value) { return value + 1 })
            setRefreshing(false)
          })
      }

      function reindex() {
        if (!window.confirm(t('reindex.confirm'))) return
        setReindexAt(Date.now())
        setReindexing(true)
        fetchJSON(API + '/api/reindex', { method: 'POST', headers: { 'x-dsh-token-usage': '1' } })
          .catch(function (failure) { setReindexing(false); setError(String(failure.message || failure)) })
      }

      var totals = summary ? summary.totals : null
      var included = totals ? totals.included : { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
      var fresh = totals ? totals.fresh : { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
      var inherited = totals ? totals.inherited : { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, requests: 0 }
      var totalTokens = totalOf(included)
      var freshTokens = totalOf(fresh)
      var inheritedTokens = totalOf(inherited)
      var series = summary ? summary.series : []
      var byChannel = summary ? summary.byChannel : []
      var byModel = summary ? summary.byModel : []
      var byWorkspace = summary ? (summary.byWorkspace || []) : []
      var facets = summary ? summary.facets : { providers: [], models: [], workspaces: [] }
      // A selection restored from the previous visit stays visible (and removable) even when the
      // current range holds no data for it, so the panel never hides an active filter.
      var providerChips = facets.providers.slice()
      providers.forEach(function (name) { if (providerChips.indexOf(name) === -1) providerChips.push(name) })
      providerChips.sort()
      var modelChips = facets.models.slice()
      models.forEach(function (name) { if (modelChips.indexOf(name) === -1) modelChips.push(name) })
      modelChips.sort()
      var workspaceChips = (facets.workspaces || []).slice()
      workspaces.forEach(function (name) { if (workspaceChips.indexOf(name) === -1) workspaceChips.push(name) })
      workspaceChips.sort()
      var maxSeries = 1
      series.forEach(function (row) { maxSeries = Math.max(maxSeries, totalOf(row.included)) })
      var axisMax = niceMax(maxSeries)
      var labelEvery = Math.max(1, Math.ceil(series.length / 10))

      var cards = [
        { key: 'total', label: t('card.total'), value: formatTokens(totalTokens), sub: formatInt(totalTokens) + ' tokens', strong: true },
        { key: 'fresh', label: t('card.fresh'), value: formatTokens(freshTokens), sub: formatInt(freshTokens) },
        { key: 'inherited', label: t('card.inherited'), value: formatTokens(inheritedTokens), sub: formatInt(inheritedTokens) },
        { key: 'cache', label: t('card.cacheRead'), value: formatTokens(included.cacheRead), sub: formatShare(included.cacheRead, totalTokens) },
        { key: 'output', label: t('card.output'), value: formatTokens(included.output), sub: formatShare(included.output, totalTokens) },
        { key: 'requests', label: t('card.requests'), value: formatInt(included.requests), sub: '' },
        { key: 'average', label: t('card.average'), value: formatTokens(included.requests ? Math.round(totalTokens / included.requests) : 0), sub: 'tokens' },
      ]

      var controls = h('div', { className: 'dtu-controls' }, [
        h('div', { className: 'dtu-group', key: 'granularity' }, [
          h('span', { className: 'dtu-group-label', key: 'l' }, t('filter.granularity')),
          h('div', { className: 'dtu-seg', key: 's' }, GRANULARITIES.map(function (item) {
            return h('button', {
              key: item,
              type: 'button',
              className: item === granularity ? 'active' : '',
              style: item === granularity ? ACTIVE_PILL_STYLE : IDLE_PILL_STYLE,
              onClick: function () { setGranularity(item) },
            }, t('granularity.' + item))
          })),
        ]),
        h('div', { className: 'dtu-group', key: 'range' }, [
          h('span', { className: 'dtu-group-label', key: 'l' }, t('range.label')),
          h('div', { className: 'dtu-seg', key: 's' }, RANGE_PRESETS.map(function (entry) {
            return h('button', {
              key: entry.id,
              type: 'button',
              className: entry.id === preset ? 'active' : '',
              style: entry.id === preset ? ACTIVE_PILL_STYLE : IDLE_PILL_STYLE,
              onClick: function () { selectPreset(entry.id) },
            }, t(entry.key))
          })),
        ]),
        preset === 'custom'
          ? h('div', { className: 'dtu-group', key: 'dates' }, [
            h('input', {
              key: 'from',
              className: 'dtu-date',
              type: 'date',
              value: custom.from,
              title: t('range.from'),
              onChange: function (event) { changeDate('from', event.target.value) },
            }),
            h('span', { key: 'sep', className: 'dtu-group-label' }, '~'),
            h('input', {
              key: 'to',
              className: 'dtu-date',
              type: 'date',
              value: custom.to,
              title: t('range.to'),
              onChange: function (event) { changeDate('to', event.target.value) },
            }),
          ])
          : null,
        h('label', { className: 'dtu-check', key: 'inherit' }, [
          h('input', {
            key: 'c',
            type: 'checkbox',
            checked: includeInherited,
            onChange: function (event) { setIncludeInherited(event.target.checked) },
          }),
          h('span', { key: 'l' }, t('filter.inherited')),
        ]),
        h('div', { className: 'dtu-group', key: 'providers' }, [
          h('span', { className: 'dtu-group-label' }, t('filter.providers')),
          h('div', { className: 'dtu-chips' }, providerChips.length === 0
            ? [h('span', { key: 'none', className: 'dtu-muted' }, t('filter.all'))]
            : providerChips.map(function (name) {
              return h('button', {
                key: name,
                type: 'button',
                className: 'dtu-chip' + (providers.indexOf(name) !== -1 ? ' active' : ''),
                style: providers.indexOf(name) !== -1 ? ACTIVE_CHIP_STYLE : undefined,
                title: name,
                onClick: function () { toggleProvider(name) },
              }, name)
            })),
        ]),
        h('div', { className: 'dtu-group', key: 'models' }, [
          h('span', { className: 'dtu-group-label' }, t('filter.models')),
          h('div', { className: 'dtu-chips' }, modelChips.length === 0
            ? [h('span', { key: 'none', className: 'dtu-muted' }, t('filter.all'))]
            : modelChips.map(function (name) {
              return h('button', {
                key: name,
                type: 'button',
                className: 'dtu-chip' + (models.indexOf(name) !== -1 ? ' active' : ''),
                style: models.indexOf(name) !== -1 ? ACTIVE_CHIP_STYLE : undefined,
                title: name,
                onClick: function () { toggleModel(name) },
              }, name)
            })),
        ]),
        h('div', { className: 'dtu-group', key: 'workspaces' }, [
          h('span', { className: 'dtu-group-label' }, t('filter.workspaces')),
          h('div', { className: 'dtu-chips' }, workspaceChips.length === 0
            ? [h('span', { key: 'none', className: 'dtu-muted' }, t('filter.all'))]
            : workspaceChips.map(function (name) {
              var active = workspaces.indexOf(name) !== -1
              return h('button', {
                key: name,
                type: 'button',
                className: 'dtu-chip' + (active ? ' active' : ''),
                style: active ? ACTIVE_CHIP_STYLE : undefined,
                title: workspaceLabel(name, t),
                onClick: function () { toggleWorkspace(name) },
              }, baseName(name))
            })),
        ]),
      ])

      var indexing = status && status.active
      var progress = status && status.total > 0 ? Math.round(status.processed / status.total * 100) : 0

      var gridRatios = [1, 0.75, 0.5, 0.25, 0]
      // A handful of buckets (the four dayparts) reads better with wider bars.
      var barWidth = series.length <= 6 ? 64 : 36
      var chart = series.length === 0
        ? h('div', { className: 'dtu-empty', key: 'empty' }, t('table.empty'))
        : h('div', { className: 'dtu-chart', key: 'chart' }, [
          h('div', { className: 'dtu-yaxis', key: 'y' }, h('div', { className: 'dtu-yaxis-inner', key: 'inner' }, gridRatios.map(function (ratio, index) {
            return h('span', { key: index, className: 'dtu-yaxis-label', style: { top: ((1 - ratio) * 100) + '%' } }, formatTokens(axisMax * ratio))
          }))),
          h('div', { className: 'dtu-plot', key: 'plot' }, [
            h('div', { className: 'dtu-gridlines', key: 'grid' }, gridRatios.map(function (ratio, index) {
              return h('div', { key: index, className: 'dtu-gridline', style: { top: ((1 - ratio) * 100) + '%' } })
            })),
            h('div', { className: 'dtu-bars', key: 'bars' }, series.map(function (row, index) {
              var value = totalOf(row.included)
              var height = axisMax > 0 ? value / axisMax * 100 : 0
              var barId = String(row.key) + '#' + index
              var pickIndex = -1
              for (var pick = 0; pick < picks.length; pick += 1) {
                if (picks[pick].id === barId) pickIndex = pick
              }
              var color = pickIndex === -1 ? null : LINE_COLORS[pickIndex % LINE_COLORS.length]
              return h('div', {
                key: 'bar-' + index,
                className: 'dtu-bar-col' + (hover === index ? ' hot' : '') + (color === null ? '' : ' picked'),
                title: t('hour.hint'),
                style: color === null ? undefined : {
                  background: color + '1f',
                  boxShadow: 'inset 0 -3px 0 ' + color + ', inset 0 0 0 1px ' + color + '55',
                },
                onMouseEnter: function () { setHover(index) },
                onMouseLeave: function () { setHover(null) },
                onClick: function () { togglePick(row, index) },
              }, h('div', {
                className: 'dtu-bar',
                style: {
                  height: Math.max(value > 0 ? 3 : 0, height).toFixed(2) + '%',
                  maxWidth: barWidth + 'px',
                  animationDelay: Math.min(index * 12, 240) + 'ms',
                },
              }))
            })),
            hover !== null && series[hover] !== undefined
              ? h('div', { key: 'guide', className: 'dtu-guide', style: { left: ((hover + 0.5) / series.length * 100) + '%' } })
              : null,
            h('div', { className: 'dtu-xaxis', key: 'x' }, series.map(function (row, index) {
              return h('div', {
                key: 'x-' + index,
                className: 'dtu-xlabel' + (hover === index ? ' hot' : ''),
              }, (series.length <= 10 || index % labelEvery === 0) ? axisLabel(row.key, granularity, t) : '')
            })),
            hover !== null && series[hover] !== undefined
              ? (function () {
                var row = series[hover]
                var anchor = (hover + 0.5) / series.length * 100
                var transform = hover === 0
                  ? 'translateX(0)'
                  : hover === series.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)'
                var inherited = totalOf(row.inherited)
                var rate = tpsOf(row.included)
                return h('div', { key: 'tip', className: 'dtu-tip', style: { left: anchor + '%', top: '6px', transform: transform } }, [
                  h('div', { key: 'p', className: 'dtu-tip-title' }, periodLabel(row, granularity, t)),
                  h('div', { key: 'v', className: 'dtu-tip-total' }, formatTokens(totalOf(row.included))),
                  h('div', { key: 't', className: 'dtu-tip-row' }, [h('span', { key: 'k' }, t('card.total')), h('span', { key: 'v' }, formatInt(totalOf(row.included)))]),
                  h('div', { key: 'f', className: 'dtu-tip-row' }, [h('span', { key: 'k' }, t('card.fresh')), h('span', { key: 'v' }, formatInt(totalOf(row.fresh)))]),
                  inherited > 0
                    ? h('div', { key: 'i', className: 'dtu-tip-row' }, [h('span', { key: 'k' }, t('card.inherited')), h('span', { key: 'v' }, formatInt(inherited))])
                    : null,
                  h('div', { key: 'r', className: 'dtu-tip-row' }, [h('span', { key: 'k' }, t('card.requests')), h('span', { key: 'v' }, formatInt(row.included.requests))]),
                  // Output speed over the bucket's request time; hover-only, and
                  // omitted when the index holds no durations for this bucket.
                  rate === null
                    ? null
                    : h('div', { key: 's', className: 'dtu-tip-row' }, [h('span', { key: 'k' }, t('tip.tps')), h('span', { key: 'v' }, formatTps(rate))]),
                ])
              })()
              : null,
          ]),
        ])

      /**
       * Toggle one bar in the hourly comparison. Beyond MAX_PICKS the oldest pick
       * makes room, so a click always lands.
       * @param {object} row - Series row behind the bar.
       * @param {number} index - Bar index inside the series.
       * @returns {void}
       */
      function togglePick(row, index) {
        var id = String(row.key) + '#' + index
        var window = hourWindowOf(row, granularity)
        var pick = {
          id: id,
          from: typeof row.from === 'string' ? row.from : null,
          to: typeof row.to === 'string' ? row.to : null,
          label: periodLabel(row, granularity, t),
          hourFrom: window.from,
          hourTo: window.to,
        }
        setPicks(function (current) {
          var found = -1
          for (var position = 0; position < current.length; position += 1) {
            if (current[position].id === id) found = position
          }
          if (found !== -1) {
            var rest = current.slice()
            rest.splice(found, 1)
            return rest
          }
          var grown = current.concat([pick])
          return grown.length > MAX_PICKS ? grown.slice(grown.length - MAX_PICKS) : grown
        })
      }

      /**
       * Drop one picked bar (used by the legend).
       * @param {string} id - Pick id.
       * @returns {void}
       */
      function removePick(id) {
        setPicks(function (current) {
          return current.filter(function (pick) { return pick.id !== id })
        })
      }

      // Hourly comparison of the picked bars; absent until a bar is picked.
      var hourSection = picks.length === 0
        ? null
        : (function () {
          var model = buildHourlyLines(picks, hourlyMap)
          var lines = model.lines
          var top = niceMax(model.peak)
          var hours = []
          if (model.from !== null && model.to !== null) {
            for (var hour = model.from; hour <= model.to; hour += 1) hours.push(hour)
          }
          // Points sit on the centre of their hour cell, which is also the strip
          // that captures the pointer, so a hover always lands on one hour.
          var cell = hours.length > 0 ? 100 / hours.length : 100
          var xOf = function (target) { return ((target - model.from) + 0.5) * cell }
          var yOf = function (value) { return (1 - value / top) * 100 }
          var hovering = hourHover !== null && hours.indexOf(hourHover) !== -1 ? hourHover : null
          var hoverX = hovering === null ? 0 : xOf(hovering)
          var hoverRows = []
          var hoverTotal = 0
          if (hovering !== null) {
            lines.forEach(function (line) {
              for (var position = 0; position < line.points.length; position += 1) {
                if (line.points[position].hour !== hovering) continue
                hoverRows.push({ line: line, point: line.points[position] })
                hoverTotal += line.points[position].value
              }
            })
            hoverRows.sort(function (left, right) { return right.point.value - left.point.value })
          }
          var labelEvery = Math.max(1, Math.ceil(hours.length / 10))
          var tipTransform = hoverX < 12 ? 'translateX(0)' : hoverX > 88 ? 'translateX(-100%)' : 'translateX(-50%)'
          var caption = picks.length === 1
            ? t('section.hourly') + ' · ' + picks[0].label
            : t('section.hourly') + ' · ' + picks.length + ' ' + t('hour.count')
          var plot = hours.length === 0
            ? h('div', { className: 'dtu-empty', key: 'empty' },
              model.pending ? t('hour.waiting') : model.stale ? t('hour.stale') : t('hour.empty'))
            : h('div', { className: 'dtu-line', key: 'line' }, [
              h('div', { className: 'dtu-line-yaxis', key: 'y' }, [1, 0.5, 0].map(function (ratio) {
                return h('span', { key: String(ratio), className: 'dtu-yaxis-label', style: { top: ((1 - ratio) * 100) + '%' } }, formatTokens(top * ratio))
              })),
              h('div', { className: 'dtu-line-body', key: 'body' }, [
                h('div', { className: 'dtu-line-plot', key: 'plot' }, [
                  h('div', { className: 'dtu-gridlines', key: 'grid', style: { bottom: '0' } }, [1, 0.5, 0].map(function (ratio) {
                    return h('div', { key: String(ratio), className: 'dtu-gridline', style: { top: ((1 - ratio) * 100) + '%' } })
                  })),
                  h('svg', { className: 'dtu-line-svg', key: 'svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none' }, lines.map(function (line) {
                    var drawn = line.points.map(function (point) {
                      return xOf(point.hour).toFixed(2) + ',' + yOf(point.value).toFixed(2)
                    }).join(' ')
                    var emphasis = hovering === null
                      ? 1
                      : line.points.some(function (point) { return point.hour === hovering }) ? 1 : 0.3
                    return h('g', { key: 'g-' + line.pick.id }, [
                      // Only a lone line gets the soft area; several fills would mud.
                      lines.length === 1 && line.points.length > 1
                        ? h('polygon', {
                          key: 'area',
                          points: xOf(line.points[0].hour).toFixed(2) + ',100 ' + drawn + ' ' + xOf(line.points[line.points.length - 1].hour).toFixed(2) + ',100',
                          style: { fill: line.color, fillOpacity: 0.12 },
                        })
                        : null,
                      line.points.length > 0
                        ? h('polyline', {
                          key: 'line',
                          points: drawn,
                          fill: 'none',
                          strokeWidth: 2,
                          strokeLinejoin: 'round',
                          strokeLinecap: 'round',
                          vectorEffect: 'non-scaling-stroke',
                          style: { stroke: line.color, transition: 'opacity .12s ease' },
                          opacity: emphasis,
                        })
                        : null,
                    ])
                  })),
                  // One invisible strip per hour carries the hover.
                  hours.map(function (hour, position) {
                    return h('div', {
                      key: 'hit-' + hour,
                      className: 'dtu-line-hit',
                      style: { left: (position * cell) + '%', width: cell + '%' },
                      onMouseEnter: function () { setHourHover(hour) },
                      onMouseLeave: function () { setHourHover(null) },
                    })
                  }),
                  lines.length === 1
                    ? lines[0].points.map(function (point) {
                      return h('div', {
                        key: 'dot-' + point.hour,
                        className: 'dtu-line-dot' + (hovering === point.hour ? ' hot' : ''),
                        style: { left: xOf(point.hour) + '%', top: yOf(point.value) + '%', background: lines[0].color },
                      })
                    })
                    : null,
                  // Marks of every line at the hovered hour, drawn above the hit strips.
                  hovering === null
                    ? null
                    : hoverRows.map(function (row) {
                      return h('div', {
                        key: 'mark-' + row.line.pick.id,
                        className: 'dtu-line-dot hot',
                        style: { left: xOf(hovering) + '%', top: yOf(row.point.value) + '%', background: row.line.color, pointerEvents: 'none' },
                      })
                    }),
                  hovering === null
                    ? null
                    : h('div', { key: 'guide', className: 'dtu-line-guide', style: { left: xOf(hovering) + '%' } }),
                  hovering === null
                    ? null
                    : h('div', { key: 'tip', className: 'dtu-tip', style: { left: hoverX + '%', top: '2px', transform: tipTransform } }, [
                      h('div', { key: 'p', className: 'dtu-tip-title' }, hourCaption(hovering)),
                      hoverTotal > 0
                        ? h('div', { key: 'v', className: 'dtu-tip-total' }, formatTokens(hoverTotal))
                        : null,
                      hoverRows.length === 0
                        ? h('div', { key: 'n', className: 'dtu-tip-row dtu-muted' }, t('hour.empty'))
                        : hoverRows.map(function (row) {
                          return h('div', { key: 'r-' + row.line.pick.id, className: 'dtu-tip-row' }, [
                            h('span', { key: 'k' }, [
                              h('span', { key: 'd', className: 'dtu-tip-dot', style: { background: row.line.color } }),
                              row.line.pick.label,
                            ]),
                            h('span', { key: 'v' }, formatTokens(row.point.value) + (hoverRows.length === 1 ? ' · ' + formatInt(row.point.requests) : '')),
                          ])
                        }),
                    ]),
                ]),
                h('div', { className: 'dtu-line-xlabels', key: 'x' }, hours.map(function (hour) {
                  var position = hour - model.from
                  var show = hours.length <= 12 || position % labelEvery === 0 || hour === model.to
                  return h('div', {
                    key: 'l-' + hour,
                    className: 'dtu-line-xlabel' + (hovering === hour ? ' hot' : ''),
                    style: { left: xOf(hour) + '%' },
                  }, show ? (hour < 10 ? '0' : '') + hour : '')
                })),
              ]),
            ])
          return h('div', { className: 'dtu-section', key: 'hours' }, [
            h('div', { className: 'dtu-line-head', key: 'head' }, [
              h('span', { key: 't', className: 'dtu-line-title' }, caption),
              h('span', { key: 's', className: 'dtu-line-sum' }, formatTokens(model.total) + ' tokens'),
            ]),
            h('div', { className: 'dtu-legend', key: 'legend' }, lines.map(function (line) {
              return h('button', {
                key: 'lg-' + line.pick.id,
                type: 'button',
                className: 'dtu-legend-item',
                title: t('hour.remove'),
                onClick: function () { removePick(line.pick.id) },
              }, [
                h('span', { key: 'd', className: 'dtu-legend-dot', style: { background: line.color } }),
                h('span', { key: 'l', className: 'dtu-legend-label' }, line.pick.label),
                h('span', { key: 'v', className: 'dtu-legend-value' }, formatTokens(line.total)),
              ])
            })),
            plot,
            h('div', { key: 'close', style: { marginTop: '10px' } }, h(Button, {
              label: t('hour.close'),
              onClick: function () { setPicks([]) },
            })),
          ])
        })()

      /**
       * One table row.
       * @param {string} key - Stable row identity; MUST NOT be the label, because
       *   two buckets can share a label and duplicate React keys make the table
       *   append rows instead of replacing them.
       * @param {string} label - First-column text.
       * @param {number} tokens - Token total.
       * @param {number} requests - Request count.
       * @param {string} [title] - Tooltip of the first column.
       * @returns {object} React element.
       */
      function totalRow(key, label, tokens, requests, title) {
        return h('tr', { key: key }, [
          h('td', { key: 'l', className: title ? 'path' : undefined, title: title }, label),
          h('td', { key: 't', className: 'num', title: formatInt(tokens) }, formatTokens(tokens)),
          h('td', { key: 's', className: 'num' }, formatShare(tokens, totalTokens)),
          h('td', { key: 'r', className: 'num' }, formatInt(requests)),
        ])
      }

      /**
       * Table header with a labelled first column.
       * @param {string} label - First-column label.
       * @returns {object} React element.
       */
      function headOf(label) {
        return h('thead', null, h('tr', null, [
          h('th', { key: 'a' }, label),
          h('th', { key: 'b', className: 'num' }, t('table.tokens')),
          h('th', { key: 'c', className: 'num' }, t('table.share')),
          h('th', { key: 'd', className: 'num' }, t('table.requests')),
        ]))
      }

      var periodTable = h('table', { className: 'dtu-table', key: 'pt' }, [
        headOf(t(granularity === 'slot' ? 'table.slot' : 'table.period')),
        h('tbody', { key: 'b' }, series.map(function (row, index) {
          return totalRow('period-' + index, periodLabel(row, granularity, t), totalOf(row.included), row.included.requests)
        })),
      ])

      var workspaceTable = h('table', { className: 'dtu-table', key: 'wt' }, [
        headOf(t('col.workspace')),
        h('tbody', { key: 'b' }, byWorkspace.map(function (row, index) {
          var unknown = row.workspace === 'unknown' || row.workspace === ''
          return totalRow('workspace-' + index, workspaceLabel(row.workspace, t), totalOf(row.included), row.included.requests,
            unknown ? undefined : row.workspace)
        })),
      ])

      var channelTable = h('table', { className: 'dtu-table', key: 'ct' }, [
        headOf(t('col.channel')),
        h('tbody', { key: 'b' }, byChannel.map(function (row, index) {
          return totalRow('channel-' + index, row.provider, totalOf(row.included), row.included.requests)
        })),
      ])

      var modelTable = h('table', { className: 'dtu-table', key: 'mt' }, [
        headOf(t('col.model')),
        h('tbody', { key: 'b' }, byModel.map(function (row, index) {
          return totalRow('model-' + index, row.provider + ' / ' + row.model, totalOf(row.included), row.included.requests)
        })),
      ])

      var statusLine = status
        ? h('div', { className: 'dtu-status' }, [
          indexing ? h('span', { key: 'i' }, t('status.indexing') + ' ' + status.processed + '/' + status.total) : null,
          h('span', { key: 's' }, String(status.sessions) + ' ' + t('status.sessions')),
          h('span', { key: 'r' }, String(status.roots ? status.roots.length : 0) + ' ' + t('status.sources')),
          h('span', { key: 't' }, t('status.timezone') + ': ' + status.timeZone),
          status.indexedAt ? h('span', { key: 'a' }, t('status.indexedAt') + ': ' + new Date(status.indexedAt).toLocaleString()) : null,
          status.errors > 0 ? h('span', { key: 'e' }, t('status.errors') + ': ' + status.errors) : null,
        ])
        : null

      var body
      if (error !== null) {
        body = h('div', { className: 'dtu-empty', key: 'error' }, [
          h('h4', { key: 't' }, t('error.title')),
          h('div', { className: 'dtu-error', key: 'm' }, error),
          h('div', { key: 'a', style: { marginTop: '12px' } }, h(Button, { label: t('error.retry'), onClick: refresh })),
        ])
      } else if (status && status.sessions === 0 && status.active === false && series.length === 0) {
        body = h('div', { className: 'dtu-empty', key: 'empty' }, [
          h('h4', { key: 't' }, t('empty.title')),
          h('div', { key: 'h' }, t('empty.hint')),
        ])
      } else {
        body = h('div', { key: 'data' }, [
          h('div', { className: 'dtu-cards', key: 'cards' }, cards.map(function (card) {
            return h('div', { key: card.key, className: 'dtu-card' }, [
              h('div', { key: 'l', className: 'dtu-card-label' }, card.label),
              h('div', { key: 'v', className: 'dtu-card-value' }, card.value),
              h('div', { key: 's', className: 'dtu-card-sub' }, card.sub),
            ])
          })),
          h('div', { className: 'dtu-section', key: 'chart' }, [
            h('h3', { key: 'h' }, [
              h('span', { key: 'l' }, t(granularity === 'slot' ? 'section.daypart' : 'section.trend')),
              h('span', { key: 'v', className: 'dtu-section-total' }, formatInt(totalTokens) + ' tokens'),
            ]),
            chart,
            picks.length === 0 ? h('div', { className: 'dtu-hint', key: 'hint' }, t('hour.hint')) : null,
          ]),
          hourSection,
          h('div', { className: 'dtu-section', key: 'period' }, [
            h('h3', { key: 'h' }, t(granularity === 'slot' ? 'section.slotDetail' : 'section.periodDetail')),
            periodTable,
          ]),
          byWorkspace.length > 0
            ? h('div', { className: 'dtu-section', key: 'workspace' }, [
              h('h3', { key: 'h' }, t('table.workspace')),
              workspaceTable,
            ])
            : null,
          h('div', { className: 'dtu-grid2', key: 'grid' }, [
            h('div', { className: 'dtu-section', key: 'channel' }, [h('h3', { key: 'h' }, t('table.channel')), channelTable]),
            h('div', { className: 'dtu-section', key: 'model' }, [h('h3', { key: 'h' }, t('table.model')), modelTable]),
          ]),
        ])
      }

      return h('div', { className: 'dtu-page' }, [
        h('div', { className: 'dtu-head', key: 'head' }, [
          h('div', { key: 't' }, [
            h('h2', { className: 'dtu-title', key: 'h' }, t('title')),
            h('p', { className: 'dtu-sub', key: 's' }, t('subtitle')),
          ]),
          h('div', { className: 'dtu-actions', key: 'a' }, [
            h(Button, { key: 'r', label: refreshing ? t('action.refreshing') : t('action.refresh'), disabled: refreshing, onClick: refresh }),
            h(Button, { key: 'b', primary: true, label: reindexing ? t('action.reindexing') : t('action.reindex'), disabled: reindexing, onClick: reindex }),
          ]),
        ]),
        h('div', { key: 'status' }, [
          statusLine,
          indexing ? h('div', { className: 'dtu-progress', key: 'p' }, h('div', { style: { width: progress + '%' } })) : null,
        ]),
        h('div', { key: 'controls' }, controls),
        notice ? h('div', { className: 'dtu-notice', key: 'notice' }, notice) : null,
        loading && summary === null ? h('div', { className: 'dtu-empty', key: 'loading' }, t('status.indexing') + '…') : body,
        h('div', { className: 'dtu-footer', key: 'footer' }, [
          h('div', { key: 'n' }, t('footer.note')),
          status && status.roots
            ? h('div', { key: 'r' }, status.roots.map(function (root) { return root.kind + ': ' + root.dir }).join('  ·  '))
            : null,
        ]),
      ])
    }

    exports.inject = ['slots', 'layout', 'locale']

    exports.apply = function apply(ctx) {
      ctx.effect(function () {
        return ctx.locale.register(NS, { zh: zh, en: en })
      }, 'dsh-token-usage: dictionaries')

      var t = ctx.locale.bind(NS)
      ensureStyle()

      ctx.slots.inject('main', function () {
        return ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, Page)
      })

      ctx.slots.inject('sidebar.panellist', function () {
        return ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: function () { return t('panel.label') },
        }, Icon)
      })
    }

    module.exports = exports
    return module.exports
  },
})
