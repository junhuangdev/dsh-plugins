window.__ModuleLoader__.load({
  id: 'dsh-skill-ledger',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const PKG = 'dsh-skill-ledger'
    const NS = 'dshSkillRecord'
    const PANEL_ID = PKG
    const ROUTE = '/dsh-skill-record'
    let pendingSkill = null

    const DICT = {
      zh: {
        panel: 'Skill 台账',
        liveTitle: 'Skill 台账',
        liveTurn: '本轮 · 进行中',
        liveLoading: '载入中',
        liveLoaded: '已载入',
        liveFailed: '载入失败',
        liveCountUnit: '个',
        liveAuto: '自动·推断',
        liveManual: '手动',
        liveHint: '仅记录本轮 skill 工具调用或 /name 注入（直接读 SKILL.md 不计）；已载入只说明调用返回了指令正文，不代表模型一定遵循，也不代表压缩后仍在上下文',
      },
      en: {
        panel: 'Skill ledger',
        liveTitle: 'Skill ledger',
        liveTurn: 'this turn · running',
        liveLoading: 'loading',
        liveLoaded: 'loaded',
        liveFailed: 'failed',
        liveCountUnit: 'items',
        liveAuto: 'auto · inferred',
        liveManual: 'manual',
        liveHint: 'Records skill tool calls or /name injections in this turn only (reading SKILL.md directly is not counted); loaded means the call returned instructions, not that the model follows them or that they remain after compaction',
      },
    }

    const CSS = `
.dshsr-page{height:100%;min-height:0;overflow:auto;padding:24px 30px 40px;color:var(--dsw-alias-label-primary,#1b2a22);background:var(--dsw-alias-bg-base,#f7f9f7);box-sizing:border-box;font-family:inherit}
.dshsr-page *{box-sizing:border-box}
.dshsr-inner{max-width:1080px;margin:0 auto}
.dshsr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:14px}
.dshsr-title{margin:0 0 4px;font-size:26px;letter-spacing:-.02em;line-height:1.2;font-weight:650}
.dshsr-sub{margin:0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#61756a);max-width:680px}
.dshsr-headright{display:flex;align-items:center;gap:8px;white-space:nowrap}
.dshsr-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1,#dbe3dc);margin-bottom:18px}
.dshsr-tab{border:0;background:transparent;color:var(--dsw-alias-label-secondary,#61756a);font-size:12.5px;padding:8px 13px;border-radius:8px 8px 0 0;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}
.dshsr-tab:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2f6f57) 7%,transparent)}
.dshsr-tab.on{color:var(--dsw-alias-label-primary,#1b2a22);font-weight:650;border-bottom-color:var(--dsw-alias-brand-primary,#2f6f57)}
.dshsr-btn{border:1px solid var(--dsw-alias-border-l2,#cbd7ce);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1b2a22);border-radius:8px;padding:5px 10px;font-size:11.5px;cursor:pointer;line-height:1.4}
.dshsr-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2f6f57) 8%,transparent)}
.dshsr-btn:disabled{opacity:.55;cursor:default}
.dshsr-btn.main{background:var(--dsw-alias-brand-primary,#2b6c52);border-color:transparent;color:#fff;font-weight:600;padding:8px 12px}
.dshsr-link{border:0;background:transparent;padding:0;color:var(--dsw-alias-brand-primary,#256752);cursor:pointer;font:inherit;font-size:11.5px;text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#256752) 35%,transparent);text-underline-offset:2px}
.dshsr-link.small{font-size:10.5px;white-space:nowrap}
.dshsr-linkbig{border:0;background:transparent;padding:0;color:var(--dsw-alias-label-primary,#1b2a22);font:inherit;font-weight:700;cursor:pointer;text-align:left;font-size:17px;letter-spacing:-.01em}
.dshsr-linkbig:hover{color:var(--dsw-alias-brand-primary,#256752);text-decoration:underline}
.dshsr-loading{padding:22px 0;color:var(--dsw-alias-label-secondary,#6a7d70);font-size:12.5px}
.dshsr-error{display:flex;align-items:center;gap:10px;border:1px solid var(--dsw-alias-state-error-primary,#a63d30);border-radius:10px;padding:10px 12px;font-size:12px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#a63d30) 8%,transparent);color:var(--dsw-alias-state-error-primary,#8e2e22);margin-bottom:10px}
.dshsr-empty{border:1px dashed var(--dsw-alias-border-l2,#cbd7ce);border-radius:12px;padding:16px;font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary,#61756a);background:var(--dsw-alias-bg-layer-1,#fff)}
.dshsr-foot{margin:22px 0 0;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1,#dbe3dc);font-size:10.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#74877a)}
.dshsr-dim{color:var(--dsw-alias-label-secondary,#6e8174)}
.dshsr-small{font-size:10.5px;line-height:1.65}
.dshsr-mono{font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:.92em}
.dshsr-h3{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:13px;font-weight:650;margin:0 0 8px;letter-spacing:-.01em}
.dshsr-h3 span{font-size:10.5px;font-weight:400;color:var(--dsw-alias-label-secondary,#7b8d80)}
.dshsr-pill{display:inline-flex;align-items:center;white-space:nowrap;border:1px solid var(--dsw-alias-border-l2,#cfd9d1);border-radius:999px;padding:1px 7px;font-size:10px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5e7164);background:var(--dsw-alias-bg-layer-2,#f3f6f3)}
.dshsr-pill.ok{color:var(--dsw-alias-state-success-primary,#1f6449);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1f6449) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1f6449) 10%,transparent)}
.dshsr-pill.auto{color:var(--dsw-alias-brand-primary,#256752);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#256752) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#256752) 9%,transparent)}
.dshsr-pill.manual{color:var(--dsw-alias-label-secondary,#5e7164)}
.dshsr-pill.idle{color:var(--dsw-alias-label-secondary,#68796b)}
.dshsr-pill.outcome-ok{color:var(--dsw-alias-state-success-primary,#1f6449);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1f6449) 40%,transparent)}
.dshsr-pill.outcome-bad{color:var(--dsw-alias-state-error-primary,#963a2e);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#963a2e) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#963a2e) 9%,transparent)}
.dshsr-pill.outcome-warn{color:var(--dsw-alias-state-warn-primary,#8a5a13);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#8a5a13) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#8a5a13) 10%,transparent)}
.dshsr-pill.outcome-idle{color:var(--dsw-alias-label-secondary,#68796b)}
.dshsr-pill.mini{padding:0 5px;font-size:9.5px}

/* stats + recent */
.dshsr-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}
.dshsr-stat{border:1px solid var(--dsw-alias-border-l1,#d9e2da);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:13px;padding:12px 14px 10px}
.dshsr-stat b{display:block;font-size:26px;line-height:1.15;letter-spacing:-.03em}
.dshsr-stat span{display:block;font-size:10.5px;color:var(--dsw-alias-label-secondary,#74877a);margin-top:3px}
.dshsr-stat.accent{background:var(--dsw-alias-brand-primary,#1d5c46);border-color:transparent;color:#f2faf4}
.dshsr-stat.accent span{color:#b8d5c6}
.dshsr-cols{display:grid;grid-template-columns:1.2fr .8fr;gap:22px;align-items:start}
.dshsr-recentlist{border-top:1px solid var(--dsw-alias-border-l1,#dbe3dc)}
.dshsr-recrow{display:grid;grid-template-columns:82px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--dsw-alias-border-l1,#dbe3dc);font-size:11.5px}
.dshsr-rectime{font-size:10px;color:var(--dsw-alias-label-secondary,#7f9184);white-space:nowrap}
.dshsr-recmain{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
.dshsr-recmain .dshsr-dim{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;font-size:10.5px}
.dshsr-card{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:13px;padding:12px 13px}
.dshsr-cardtitle{font-size:12px;font-weight:650;margin:0 0 8px}
.dshsr-toplist{display:flex;flex-direction:column;gap:5px}
.dshsr-toprow{display:grid;grid-template-columns:minmax(70px,118px) 1fr 26px;gap:8px;align-items:center;font-size:10.5px}
.dshsr-toprow .dshsr-link{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}
.dshsr-bar{height:5px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 14%,transparent);border-radius:99px;overflow:hidden;display:block}
.dshsr-bar i{display:block;height:100%;background:var(--dsw-alias-brand-primary,#397f62);border-radius:99px}
.dshsr-chips{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 8px}
.dshsr-chipname{border:1px solid var(--dsw-alias-border-l1,#d8e2da);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#f5f8f5);color:var(--dsw-alias-label-secondary,#5e7465);font:inherit;font-size:10px;font-family:ui-monospace,Menlo,monospace;padding:2px 6px;cursor:pointer}
.dshsr-chipname:hover{border-color:var(--dsw-alias-brand-primary,#2b6c52);color:var(--dsw-alias-brand-primary,#2b6c52)}

/* capability */
.dshsr-askbox{border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 30%,var(--dsw-alias-border-l1,#dbe3dc));background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 5%,var(--dsw-alias-bg-layer-1,#fff));border-radius:14px;padding:13px 14px 12px;margin-bottom:10px}
.dshsr-asklabel{display:block;font-size:10.5px;font-weight:650;color:var(--dsw-alias-label-secondary,#537261);margin-bottom:6px;letter-spacing:.03em}
.dshsr-askrow{display:flex;gap:8px;align-items:center}
.dshsr-input{flex:1;min-width:0;border:1px solid var(--dsw-alias-border-l2,#c5d5ca);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1b2a22);border-radius:9px;padding:8px 10px;font:inherit;font-size:13px;line-height:1.4}
.dshsr-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2b6c52);outline-offset:1px}
.dshsr-scopeline{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 14px}
.dshsr-scope{border:1px solid var(--dsw-alias-border-l1,#d9e2da);border-radius:999px;padding:2px 8px;font-size:10px;color:var(--dsw-alias-label-secondary,#67796d);background:var(--dsw-alias-bg-layer-1,#fff);white-space:nowrap}
.dshsr-scope.warn{color:var(--dsw-alias-state-warn-primary,#8a5a13);border-color:var(--dsw-alias-state-warn-primary,#cc9a49)}
.dshsr-match{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:13px;padding:12px 13px;margin-bottom:9px}
.dshsr-match-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.dshsr-match-desc{font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#3f5648);margin:5px 0 8px}
.dshsr-match-why{border-left:2px solid var(--dsw-alias-brand-primary,#4e8c72);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 5%,transparent);padding:6px 9px;border-radius:0 7px 7px 0;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b7264)}
.dshsr-match-meta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:10px;color:var(--dsw-alias-label-secondary,#75877a)}
.dshsr-manual{margin-top:14px;border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-radius:10px;padding:8px 11px;font-size:11px;color:var(--dsw-alias-label-secondary,#5f7466);background:var(--dsw-alias-bg-layer-1,#fff)}
.dshsr-manual summary{cursor:pointer}
.dshsr-manual-body{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}

/* changes */
.dshsr-change{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-left:3px solid var(--dsw-alias-brand-primary,#4b8b70);border-radius:12px;background:var(--dsw-alias-bg-layer-1,#fff);padding:10px 13px;margin-bottom:10px}
.dshsr-change.unknown{border-left-color:var(--dsw-alias-border-l2,#c5cec6)}
.dshsr-change-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:10.5px}
.dshsr-change-name{margin:7px 0 6px;font-size:14px;font-weight:650;font-family:ui-monospace,Menlo,monospace}
.dshsr-diff{border:1px solid var(--dsw-alias-border-l1,#d9e2da);border-radius:8px;overflow:hidden;margin:4px 0 6px;background:var(--dsw-alias-bg-layer-2,#f7f9f7)}
.dshsr-diffrow{display:grid;grid-template-columns:104px minmax(0,1fr);gap:8px;padding:5px 9px;font-size:10.5px;line-height:1.55}
.dshsr-diffrow.del{background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#a63d30) 8%,transparent);color:var(--dsw-alias-label-secondary,#7a4d44)}
.dshsr-diffrow.add{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1f6449) 9%,transparent);color:var(--dsw-alias-label-primary,#345342)}
.dshsr-diffrow>span{word-break:break-word}
.dshsr-change-meta{font-size:10.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#6d8072);border-top:1px dashed var(--dsw-alias-border-l1,#dbe3dc);padding-top:6px;margin-top:4px}

/* detail */
.dshsr-detail-hero{border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 25%,var(--dsw-alias-border-l1,#dbe3dc));background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 5%,var(--dsw-alias-bg-layer-1,#fff));border-radius:14px;padding:15px 16px 12px;margin:10px 0 12px}
.dshsr-detail-name{margin:0 0 4px;font-size:25px;letter-spacing:-.02em;font-family:ui-monospace,Menlo,monospace;font-weight:650}
.dshsr-detail-desc{margin:0 0 8px;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#3f5648);max-width:820px}
.dshsr-detail-pills{display:flex;gap:5px;flex-wrap:wrap}
.dshsr-dgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.dshsr-kv{display:grid;grid-template-columns:66px minmax(0,1fr);gap:4px 10px;margin:0;font-size:10.5px;line-height:1.65}
.dshsr-kv dt{color:var(--dsw-alias-label-secondary,#81968a)}
.dshsr-kv dd{margin:0;color:var(--dsw-alias-label-primary,#3c5648);word-break:break-word}
.dshsr-kv code{font-size:10px;font-family:ui-monospace,Menlo,monospace}
.dshsr-costrow{display:flex;gap:8px;margin:4px 0 8px}
.dshsr-costcell{flex:1;border:1px solid var(--dsw-alias-border-l1,#dce5dd);background:var(--dsw-alias-bg-layer-2,#f8faf8);border-radius:9px;padding:8px 9px}
.dshsr-costcell b{display:block;font-size:16px;letter-spacing:-.02em;line-height:1.2}
.dshsr-costcell span{display:block;font-size:9.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#7c9082);margin-top:2px}
.dshsr-detail-inv{font-size:11.5px;line-height:1.65;margin:0 0 6px}
.dshsr-keep{margin-top:12px;border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-radius:12px;background:var(--dsw-alias-bg-layer-2,#f8faf8);padding:10px 12px;font-size:10.5px}
.dshsr-keep b{display:block;font-size:11px;margin-bottom:4px}
.dshsr-keep ul{margin:0;padding:0;list-style:none}
.dshsr-keep li{line-height:1.75;color:var(--dsw-alias-label-secondary,#5c7163);padding-left:10px;position:relative}
.dshsr-keep li:before{content:"·";position:absolute;left:1px}

/* turn chip */
.dshsr-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;margin-right:auto;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 28%,var(--dsw-alias-border-l1,#d9e2da));border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 6%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary,#283d32);padding:3px 8px;font-size:11px;line-height:1.5;cursor:pointer;font-family:inherit;text-align:left}
.dshsr-chip:hover{border-color:var(--dsw-alias-brand-primary,#2b6c52)}
.dshsr-chip.quiet{border-color:var(--dsw-alias-border-l1,#dbe3dc);background:var(--dsw-alias-bg-layer-2,#f7f8f6);color:var(--dsw-alias-label-secondary,#6e8174)}
.dshsr-chip.bad{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#a63d30) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#a63d30) 7%,transparent)}
.dshsr-chip.warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#8a5a13) 40%,transparent)}
.dshsr-chip-ico{font-size:10px;opacity:.75}
.dshsr-chip-label{font-weight:650}
.dshsr-chip-sep{opacity:.45}
.dshsr-chip-tail{font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:var(--dsw-alias-brand-primary,#256752);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshsr-chip.quiet .dshsr-chip-tail{color:inherit;font-family:inherit}
.dshsr-chip-mode{font-size:9.5px;border:1px solid var(--dsw-alias-border-l1,#d3ded5);border-radius:999px;padding:0 5px;color:var(--dsw-alias-label-secondary,#678071)}
.dshsr-chip-x{font-size:9.5px;color:var(--dsw-alias-state-error-primary,#963a2e)}
.dshsr-chip-chev{opacity:.5;font-size:10px}

/* drawer */
.dshsr-overlay{position:fixed;inset:0;z-index:1100;background:rgba(8,18,13,.32);display:flex;justify-content:flex-end}
.dshsr-drawer{width:min(470px,100vw);height:100%;overflow:auto;background:var(--dsw-alias-bg-layer-1,#fbfaf4);color:var(--dsw-alias-label-primary,#1b2a22);box-shadow:-18px 0 50px rgba(10,25,18,.22);padding:18px 20px 22px;outline:none}
.dshsr-drawer-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:4px}
.dshsr-eyebrow{font-size:9px;letter-spacing:.14em;color:var(--dsw-alias-label-secondary,#7d9182);font-weight:650;margin-bottom:4px}
.dshsr-drawer-title{font-size:19px;line-height:1.2;margin:0;letter-spacing:-.015em;font-weight:650}
.dshsr-close{border:0;background:transparent;color:var(--dsw-alias-label-secondary,#89988e);font-size:20px;line-height:1;padding:0 3px;cursor:pointer}
.dshsr-drawer-body{margin-top:12px}
.dshsr-hero{background:var(--dsw-alias-brand-primary,#123e32);color:#f1faf4;border-radius:13px;padding:12px 13px;margin-bottom:14px}
.dshsr-hero.fail{background:var(--dsw-alias-state-error-primary,#5f2d25)}
.dshsr-hero.quiet{background:var(--dsw-alias-bg-layer-2,#eef1ea);color:var(--dsw-alias-label-primary,#3e5145);border:1px solid var(--dsw-alias-border-l1,#dbe3dc)}
.dshsr-hero-n{display:flex;align-items:baseline;gap:4px}
.dshsr-hero-n b{font-size:30px;line-height:1;letter-spacing:-.03em}
.dshsr-hero-n span{font-size:11.5px;opacity:.9}
.dshsr-hero-pills{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}
.dshsr-hpill{font-size:9.5px;border:1px solid currentColor;border-radius:999px;padding:1px 6px;opacity:.72;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshsr-hero-note{font-size:10px;opacity:.72;margin:8px 0 0}
.dshsr-sec{margin-bottom:14px}
.dshsr-sec-label{font-size:9.5px;letter-spacing:.1em;font-weight:650;color:var(--dsw-alias-label-secondary,#789083);margin-bottom:5px}
.dshsr-quote{border-left:2px solid var(--dsw-alias-brand-primary,#6b9a85);padding:2px 0 2px 9px;margin:0;font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#4d6556);white-space:pre-wrap;max-height:96px;overflow:auto}
.dshsr-sname{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 4px}
.dshsr-evidence{font-size:11px;line-height:1.65;color:var(--dsw-alias-label-secondary,#4d6556);margin-bottom:5px}
.dshsr-evidence code{font-family:ui-monospace,Menlo,monospace;background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 9%,transparent);border-radius:4px;padding:0 4px}
.dshsr-evidence-q{color:var(--dsw-alias-label-primary,#344c3d)}
.dshsr-loaded{font-size:10.5px;line-height:1.65;border-left:2px solid var(--dsw-alias-border-l2,#b8c9bd);padding-left:9px}
.dshsr-loaded code{font-family:ui-monospace,Menlo,monospace;font-size:10px;word-break:break-all}
.dshsr-bad{color:var(--dsw-alias-state-error-primary,#9a3b2e)}
.dshsr-acts{margin:0;padding:0;list-style:none}
.dshsr-acts.scroll{max-height:240px;overflow:auto;padding-right:4px}
.dshsr-acts li{display:flex;gap:6px;align-items:baseline;font-size:10.5px;line-height:1.75;color:var(--dsw-alias-label-secondary,#4d6556)}
.dshsr-acts li .dshsr-mono{word-break:break-word;min-width:0}
.dshsr-act-kind{flex:none;width:28px;font-size:9.5px;color:var(--dsw-alias-label-secondary,#829789);border:1px solid var(--dsw-alias-border-l1,#d5dfd7);border-radius:4px;text-align:center;line-height:1.55}
.dshsr-outcome-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.dshsr-checks{list-style:none;margin:7px 0 0;padding:0}
.dshsr-checks li{display:flex;align-items:baseline;gap:6px;font-size:10.5px;line-height:1.7;color:var(--dsw-alias-label-secondary,#445c4d)}
.dshsr-checks li.ok .dshsr-mark{color:var(--dsw-alias-state-success-primary,#1f6449)}
.dshsr-checks li.bad .dshsr-mark{color:var(--dsw-alias-state-error-primary,#9a3b2e)}
.dshsr-mark{font-weight:700}
.dshsr-checks .dshsr-mono{word-break:break-word;min-width:0}
.dshsr-note{font-size:10px;line-height:1.65;color:var(--dsw-alias-label-secondary,#72877a);margin:8px 0 0}

/* merged v3: 全部 skill / 维护 / 体检 / 全文 */
.dshsr-summaryline{font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary,#486353);margin:6px 0 4px}
.dshsr-detail-summary{font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-primary,#2d4938);margin:0 0 4px;font-weight:550}
.dshsr-statline{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 12px}
.dshsr-statpill{border:1px solid var(--dsw-alias-border-l1,#d9e2da);border-radius:999px;background:var(--dsw-alias-bg-layer-1,#fff);padding:2px 8px;font-size:10px;color:var(--dsw-alias-label-secondary,#61796c);white-space:nowrap}
.dshsr-filterrow{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:0 0 11px}
.dshsr-filterlabel{font-size:10px;color:var(--dsw-alias-label-secondary,#7c9082)}
.dshsr-fchip{border:1px solid var(--dsw-alias-border-l1,#d6e1d9);border-radius:999px;background:var(--dsw-alias-bg-layer-1,#f8fbf8);padding:3px 8px;font-size:10px;color:var(--dsw-alias-label-secondary,#5e7566);cursor:pointer;white-space:nowrap;font:inherit}
.dshsr-fchip:hover{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#2f6f57) 45%,transparent)}
.dshsr-fchip.on{background:var(--dsw-alias-brand-primary,#123e32);border-color:var(--dsw-alias-brand-primary,#123e32);color:#ecf7ef;font-weight:600}
.dshsr-groupwrap{column-count:2;column-gap:26px}
.dshsr-group{break-inside:avoid;margin-bottom:16px}
.dshsr-grouphead{display:flex;align-items:baseline;gap:6px;border-bottom:1px solid var(--dsw-alias-border-l1,#dbe3dc);padding-bottom:5px;margin-bottom:4px}
.dshsr-grouphead h3{font-size:12px;font-weight:650;margin:0;letter-spacing:-.01em}
.dshsr-grouphead span{font-size:9.5px;color:var(--dsw-alias-label-secondary,#8a9b8e)}
.dshsr-skillrow{display:flex;align-items:flex-start;gap:8px;width:calc(100% + 14px);border:0;background:transparent;text-align:left;border-radius:8px;padding:6px 7px;margin:0 -7px;color:inherit;cursor:pointer}
.dshsr-skillrow:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 6%,transparent)}
.dshsr-skillrowmain{min-width:0;flex:1}
.dshsr-skillname{display:block;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;font-weight:650;color:var(--dsw-alias-label-primary,#1c4d3a);line-height:1.4}
.dshsr-skillsum{font-size:10px;line-height:1.5;color:var(--dsw-alias-label-secondary,#697d70);margin-top:1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dshsr-skillrowright{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:3px;padding-top:2px}
.dshsr-badge{display:inline-flex;align-items:center;white-space:nowrap;border:1px solid var(--dsw-alias-border-l1,#cbd9cf);border-radius:999px;padding:0 5px;font-size:9px;line-height:1.55;color:var(--dsw-alias-label-secondary,#61796b);background:var(--dsw-alias-bg-layer-2,#f8fbf8)}
.dshsr-badge.auto{color:var(--dsw-alias-brand-primary,#1f5c45);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#1f5c45) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#1f5c45) 8%,transparent)}
.dshsr-badge.manual{color:var(--dsw-alias-label-secondary,#687c70);background:var(--dsw-alias-bg-layer-2,#f0f3ec)}
.dshsr-badge.used{color:var(--dsw-alias-state-success-primary,#2d6d50);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#2d6d50) 30%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#2d6d50) 8%,transparent)}
.dshsr-badge.small{font-size:8.5px;padding:0 4px}
.dshsr-othernote{font-size:9.5px;color:var(--dsw-alias-label-secondary,#889b8d);line-height:1.5;margin:0 0 5px}
.dshsr-maintgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.dshsr-msect{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-radius:13px;background:var(--dsw-alias-bg-layer-1,#fff);padding:12px 13px;margin-bottom:11px}
.dshsr-msect .dshsr-mk{font-size:9px;letter-spacing:.08em;color:var(--dsw-alias-label-secondary,#8b9d90);margin-bottom:3px}
.dshsr-msect h3{font-size:13px;line-height:1.3;letter-spacing:-.01em;margin:0 0 5px;font-weight:650}
.dshsr-mbig{font-size:27px;font-weight:650;letter-spacing:-.03em;line-height:1.1}
.dshsr-mbig small{font-size:10.5px;font-weight:400;color:var(--dsw-alias-label-secondary,#61796b);letter-spacing:0;margin-left:4px}
.dshsr-msect p{font-size:10.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#5d7466);margin-top:5px}
.dshsr-mchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.dshsr-mrow{display:grid;grid-template-columns:128px 1fr 25px;gap:7px;align-items:center;font-size:10px;margin:3px 0}
.dshsr-mrow .dshsr-mname{font-family:ui-monospace,Menlo,monospace;font-weight:650;color:var(--dsw-alias-label-primary,#1c503c);border:0;background:transparent;padding:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.dshsr-mrow .dshsr-mname:hover{text-decoration:underline}
.dshsr-mbar{height:5px;border-radius:99px;background:var(--dsw-alias-border-l1,#e1ece4);overflow:hidden;display:block}
.dshsr-mbar i{display:block;height:100%;border-radius:99px;background:var(--dsw-alias-brand-primary,#4e8c72)}
.dshsr-mrow .dshsr-mc{font-family:ui-monospace,Menlo,monospace;text-align:right;color:var(--dsw-alias-label-secondary,#869a8b);font-size:9.5px}
.dshsr-mtick{border:1px solid color-mix(in srgb,#c9a24f 44%,transparent);background:color-mix(in srgb,#c9a24f 9%,var(--dsw-alias-bg-layer-1,#fff));border-left:3px solid #c9a24f;border-radius:7px;padding:6px 8px;font-size:10px;line-height:1.6;color:#6e5a33;margin-top:7px}
.dshsr-mtick.ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#4e8c72) 35%,transparent);border-left-color:var(--dsw-alias-state-success-primary,#4e8c72);background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#4e8c72) 8%,transparent);color:#41614f}
.dshsr-mtick.wait{border-color:var(--dsw-alias-border-l1,#d9dfe2);border-left-color:#8da2ab;background:var(--dsw-alias-bg-layer-2,#f5f8f9);color:#546c76}
.dshsr-mcheck{font-size:9px;border:1px solid #d8c8a7;background:#fbf5e7;color:#7d6432;border-radius:999px;padding:1px 6px;white-space:nowrap}
.dshsr-mcheck.ask{border-color:#d2dde4;background:#f2f7fa;color:#537182}
.dshsr-changetoggle{display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap}
.dshsr-changetoggle button{border:1px solid var(--dsw-alias-border-l1,#d7e2da);background:var(--dsw-alias-bg-layer-1,#f8fbf8);border-radius:999px;padding:3px 9px;font-size:10px;color:var(--dsw-alias-label-secondary,#5f7768);cursor:pointer}
.dshsr-changetoggle button.on{background:var(--dsw-alias-brand-primary,#123e32);border-color:var(--dsw-alias-brand-primary,#123e32);color:#eef8f1}
.dshsr-checkup{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-left:3px solid var(--dsw-alias-brand-primary,#4b8b70);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);padding:10px 12px;margin-bottom:9px}
.dshsr-checkup .dshsr-chead{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px}
.dshsr-checkup .dshsr-chead b{font-family:ui-monospace,Menlo,monospace;font-size:13px;color:var(--dsw-alias-label-primary,#1c4d3a)}
.dshsr-checkup p{font-size:10.5px;line-height:1.65;margin:3px 0 0;color:var(--dsw-alias-label-secondary,#4a6353)}
.dshsr-checkup ul{margin:4px 0 0;padding-left:16px}
.dshsr-checkup li{font-size:10px;line-height:1.65;color:var(--dsw-alias-label-secondary,#5a7161)}
.dshsr-checkup .dshsr-cfoot{font-size:9.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#81948a);margin-top:5px}
.dshsr-bodypre{margin:8px 0 0;max-height:430px;overflow:auto;background:var(--dsw-alias-bg-layer-2,#f7f9f6);border:1px solid var(--dsw-alias-border-l1,#dde5de);border-radius:8px;padding:9px 10px;font-family:ui-monospace,Menlo,monospace;font-size:9.8px;line-height:1.65;color:var(--dsw-alias-label-secondary,#4b6254);white-space:pre-wrap}
.dshsr-newtag{font-size:9px;border:1px solid var(--dsw-alias-border-l1,#d1ddd5);border-radius:999px;color:var(--dsw-alias-label-secondary,#81938a);background:var(--dsw-alias-bg-layer-2,#f3f7f3);padding:1px 6px;margin-left:5px;font-weight:400}

.dshsr-example{margin:0 3px;border:1px solid var(--dsw-alias-border-l1,#c8d9ce);background:var(--dsw-alias-bg-layer-1,#fff);border-radius:999px;padding:2px 7px;font-size:10px;color:var(--dsw-alias-label-secondary,#476653);cursor:pointer;font:inherit}
.dshsr-example:hover{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#2b6c52) 45%,transparent)}
.dshsr-pill.warn{color:var(--dsw-alias-state-warn-primary,#8a5a13);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#8a5a13) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#8a5a13) 10%,transparent)}
.dshsr-pill.bad{color:var(--dsw-alias-state-error-primary,#963a2e);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#963a2e) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#963a2e) 9%,transparent)}

@media(max-width:900px){
 .dshsr-page{padding:16px 14px 30px}
 .dshsr-cols,.dshsr-dgrid{grid-template-columns:1fr}
 .dshsr-stats{grid-template-columns:1fr 1fr}
 .dshsr-head{flex-direction:column;gap:8px}
}
`

    const CSS4 = `.v4-root{
  --paper:#f5f7f2; --surface:#ffffff; --surface-2:#f8faf7; --surface-3:#eef3ee;
  --ink:#16281e; --ink-2:#3c5145; --muted:#6d8174; --faint:#91a096;
  --line:#e4eae3; --line-2:#d8e2d9; --line-3:#cbd9ce;
  --green:#1e5d47; --green-deep:#123b2e; --green-soft:#eaf4ed; --green-pale:#f3f8f3;
  --amber:#8a5b2e; --amber-soft:#fcf4e5; --red:#984335; --red-soft:#fbf0ec;
  --blue:#3d6389; --blue-soft:#f0f5f9;
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  --mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --shadow-sm:0 1px 2px rgba(22,40,30,.045);
  --shadow-md:0 8px 28px rgba(22,46,33,.075);
;font-family:var(--sans);font-size:13px;line-height:1.5;color:var(--ink);box-sizing:border-box}
.v4-root *{box-sizing:border-box}
.v4-root.dshsr-page{padding:0;background:var(--paper);color:var(--ink)}
.v4-root .page{max-width:1088px;margin:0 auto;padding:27px 40px 42px}
.v4-root .topline{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:16px}
.v4-root .eyebrow{font-size:9.5px;font-weight:650;letter-spacing:.17em;color:#8b9d91;margin-bottom:4px}
.v4-root h1.title{font-size:29px;line-height:1.15;letter-spacing:-.035em;font-weight:650;margin:0 0 5px}
.v4-root .sub{font-size:13px;line-height:1.6;color:var(--muted);max-width:720px}
.v4-root .topright{display:flex;align-items:center;gap:8px;white-space:nowrap;padding-top:3px}
.v4-root .quietpill{border:1px solid var(--line-2);background:#fbfdfb;border-radius:999px;padding:4px 10px;font-size:10.5px;color:#7e9184}
.v4-root .iconbtn{border:1px solid var(--line-2);background:#fff;border-radius:9px;padding:4px 11px;font-size:11.5px;color:#546e5e;box-shadow:var(--shadow-sm)}
.v4-root .iconbtn:hover{border-color:#b9cdbf}

.v4-root .tabsrow{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:20px}
.v4-root .seg{display:inline-flex;align-items:center;gap:2px;background:#e9efea;padding:4px;border-radius:13px}
.v4-root .seg button{border:0;background:transparent;border-radius:9px;padding:7px 17px;font-size:12.5px;color:#61786a;white-space:nowrap;font-weight:550}
.v4-root .seg button:hover{color:#2d5442}
.v4-root .seg button.on{background:#fff;color:#173a2c;font-weight:650;box-shadow:0 2px 5px rgba(27,53,39,.10)}
.v4-root .tabmeta{font-size:11px;color:#899b8d;white-space:nowrap}


.v4-root .hero-grid{display:grid;grid-template-columns:1.16fr .84fr;gap:14px;margin-bottom:20px}
.v4-root .hero-main{position:relative;overflow:hidden;border-radius:19px;background:linear-gradient(135deg,#113b2e 0%,#18533e 100%);color:#f0faf3;padding:20px 24px 18px;box-shadow:0 10px 24px rgba(18,53,38,.16)}
.v4-root .hero-main:after{content:"";position:absolute;width:230px;height:230px;border:1px solid rgba(222,246,232,.16);border-radius:50%;right:-70px;top:-65px;box-shadow:0 0 0 35px rgba(222,246,232,.035),0 0 0 70px rgba(222,246,232,.025)}
.v4-root .hero-k{font-size:10px;letter-spacing:.14em;color:#9fc2af;text-transform:uppercase;margin-bottom:6px}
.v4-root .hero-n{font-size:52px;line-height:1;letter-spacing:-.045em;font-weight:650;font-variant-numeric:tabular-nums}
.v4-root .hero-n small{font-size:12.5px;letter-spacing:0;font-weight:400;color:#afcfbe;margin-left:5px}
.v4-root .hero-line{font-size:12px;color:#bedbca;line-height:1.6;margin-top:7px;max-width:500px}
.v4-root .hero-metrics{display:flex;gap:16px;margin-top:12px;font-size:10.5px;color:#9dbfad}
.v4-root .hero-metrics b{color:#e9f7ee;font-family:var(--mono);font-weight:600;margin-right:4px}
.v4-root .side-stats{display:grid;grid-template-columns:1fr;gap:10px}
.v4-root .mini-stat{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border:1px solid var(--line);background:#fff;border-radius:15px;padding:11px 16px;box-shadow:var(--shadow-sm);min-height:56px}
.v4-root .mini-stat b{font-size:26px;letter-spacing:-.035em;font-weight:650;font-variant-numeric:tabular-nums;line-height:1}
.v4-root .mini-stat span{font-size:11.5px;color:var(--muted)}
.v4-root .mini-stat.accent{border-color:#c6dbcd;background:#f2f8f3}

.v4-root .content-grid{display:grid;grid-template-columns:minmax(0,1fr) 288px;gap:22px;align-items:start}
.v4-root .panel{background:var(--surface);border:1px solid var(--line);border-radius:17px;box-shadow:var(--shadow-sm);padding:17px 19px}
.v4-root .panel.flush{padding-bottom:7px}
.v4-root .panel-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:7px}
.v4-root .panel-head h2{font-size:15px;font-weight:650;letter-spacing:-.015em;margin:0}
.v4-root .panel-head small{font-size:10.5px;color:var(--faint)}
.v4-root .panel h3{font-size:13px;font-weight:650;letter-spacing:-.005em;margin:0 0 7px}
.v4-root .feed{padding-top:2px}
.v4-root .feedrow{display:grid;grid-template-columns:68px minmax(0,1fr) auto;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 1px}
.v4-root .feedrow:first-child{border-top:0}
.v4-root .ftime{font-family:var(--mono);font-size:9.5px;color:#96a69a;white-space:nowrap}
.v4-root .fmain{min-width:0}
.v4-root .fline{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.v4-root .fskill{border:0;background:transparent;padding:0;font-family:var(--mono);font-size:13px;font-weight:650;color:#1b523d;line-height:1.4}
.v4-root .fskill:hover{text-decoration:underline;text-underline-offset:2px}
.v4-root .fmode{font-size:10px;color:#7b8e81}
.v4-root .fout{font-size:10px;color:#8b9c90}
.v4-root .fout:before{content:"";display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;margin-right:4px;vertical-align:1px}
.v4-root .fout.failed{color:#9a4637}.v4-root .fout.incomplete,.v4-root .fout.running{color:#8a6739}.v4-root .fout.verified{color:#397a5a}
.v4-root .fsess{font-size:11px;color:#7f9285;line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v4-root .ftap{border:1px solid var(--line-2);border-radius:8px;background:transparent;color:#537060;font-size:10.5px;padding:4px 9px;white-space:nowrap}
.v4-root .ftap:hover{border-color:#acd0bb;background:#f5faf6}
.v4-root .expand{display:block;margin:7px auto 0;border:0;background:transparent;padding:7px 5px;color:#3b6b55;font-size:11.5px}
.v4-root .expand:hover{text-decoration:underline}
.v4-root .foot{margin-top:18px;font-size:10.5px;line-height:1.65;color:#8b9e91}
.v4-root .foot b{font-weight:600;color:#73887a}
.v4-root .bars{display:flex;flex-direction:column;gap:7px;margin-top:3px}
.v4-root .barrow{display:grid;grid-template-columns:112px 1fr 24px;gap:7px;align-items:center}
.v4-root .barrow .bn{border:0;background:transparent;padding:0;text-align:left;font-family:var(--mono);font-size:10.5px;color:#24573f;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v4-root .barrow .bd{height:5px;border-radius:99px;background:#e6eee8;overflow:hidden}
.v4-root .barrow .bd i{display:block;height:100%;border-radius:99px;background:#559179}
.v4-root .barrow .bc{font-family:var(--mono);font-size:9.5px;color:#8a9d90;text-align:right}
.v4-root .tinylist{display:flex;flex-direction:column;gap:5px}
.v4-root .tinylist .ti{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;color:#667d6f}
.v4-root .tinylist .ti b{font-family:var(--mono);font-weight:600;color:#316b52}
.v4-root .unused{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}
.v4-root .uchip{border:1px solid var(--line);border-radius:6px;background:#f8faf7;font-family:var(--mono);font-size:9.5px;color:#5d7566;padding:2px 5px}
.v4-root .uchip:hover{border-color:#9bbca8;background:#fff}
.v4-root .sidepanel+.sidepanel{margin-top:12px}
.v4-root .sidepanel h3 small{margin-left:5px;font-weight:400;color:#8fa194;font-size:10px}


.v4-root .sectiontitle{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin:24px 0 12px}
.v4-root .sectiontitle h2{font-size:20px;font-weight:650;letter-spacing:-.025em;margin:0 0 3px}
.v4-root .sectiontitle p{font-size:11.5px;color:var(--muted);line-height:1.55}
.v4-root .sectiontitle .tot{font-size:11px;color:#829688;white-space:nowrap}
.v4-root .searchbox{display:flex;align-items:center;gap:10px;height:50px;padding:0 17px;border:1px solid #cfdcd2;border-radius:15px;background:#fff;box-shadow:0 2px 8px rgba(24,48,36,.045)}
.v4-root .searchbox svg{flex:none;opacity:.55}
.v4-root .searchbox input{flex:1;min-width:0;border:0;outline:none;background:transparent;font-size:14.5px;line-height:1.5}
.v4-root .searchbox input::placeholder{color:#99a89c}
.v4-root .searchbox .xbtn{border:0;background:transparent;color:#657d6e;font-size:11px;padding:3px 5px}
.v4-root .tryline{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 2px 0;font-size:10.5px;color:#87998c}
.v4-root .try{border:1px solid var(--line);background:#fbfdfb;border-radius:999px;padding:3px 9px;font-size:10.5px;color:#4a6b59}
.v4-root .try:hover{border-color:#9abdab;background:#fff}
.v4-root .searchhint{font-size:10.5px;color:#8a9d90;line-height:1.55;margin:8px 2px 0}
.v4-root .controlbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:17px 0 10px}
.v4-root .countline{font-size:11px;color:#7c9183}
.v4-root .countline b{color:#3e5c4b;font-weight:600}
.v4-root .scenes{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px}
.v4-root .scene{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:999px;background:#fbfdfb;padding:4px 10px;font-size:11px;color:#546e5e}
.v4-root .scene i{width:6px;height:6px;border-radius:50%;display:inline-block}
.v4-root .scene small{font-family:var(--mono);font-size:9.5px;color:#92a296}
.v4-root .scene:hover{border-color:#b7cdbf}
.v4-root .scene.on{background:#173f30;border-color:#173f30;color:#e9f6ee}
.v4-root .scene.on small{color:#a6c7b4}
.v4-root .filterline{display:flex;align-items:center;gap:3px;font-size:10.5px}
.v4-root .filterline .flabel{color:#8d9f92;margin-right:4px;font-size:10.5px}
.v4-root .filter{border:0;background:transparent;border-radius:7px;padding:4px 8px;color:#6a8172;font-size:10.5px}
.v4-root .filter:hover{background:#eaf1eb}
.v4-root .filter.on{background:#e2ede5;color:#1c4936;font-weight:650}
.v4-root .catcards{column-count:2;column-gap:15px}
.v4-root .catcards.one{column-count:1}
.v4-root .catcard{break-inside:avoid;margin:0 0 15px;background:#fff;border:1px solid var(--line);border-radius:17px;padding:15px 17px 9px;box-shadow:var(--shadow-sm)}
.v4-root .cathead{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.v4-root .catdot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}
.v4-root .cathead h3{margin:0;font-size:13.5px;font-weight:650;letter-spacing:-.005em}
.v4-root .cathead .cn{margin-left:auto;font-family:var(--mono);font-size:10.5px;color:#91a295}
.v4-root .catnote{font-size:10px;line-height:1.5;color:#899b8d;margin:0 0 3px}
.v4-root .cati{display:flex;width:100%;border:0;background:transparent;text-align:left;padding:6px 7px;margin:0 -7px;border-radius:8px;gap:9px;align-items:flex-start}
.v4-root .cati:hover{background:#f3f8f4}
.v4-root .cimain{min-width:0;flex:1}
.v4-root .ciname{display:block;font-family:var(--mono);font-size:12px;line-height:1.45;font-weight:600;color:#1d503c}
.v4-root .cisum{display:block;font-size:10.5px;line-height:1.5;color:#6e8375;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v4-root .cir{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px;padding-top:2px}
.v4-root .cflag{font-size:9px;color:#7a8e80}
.v4-root .cused{font-size:9px;color:#3c7b5d}
.v4-root .results{display:flex;flex-direction:column;gap:9px;margin-top:13px}
.v4-root .result{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 17px 12px}
.v4-root .result:hover{border-color:#bfd2c4;box-shadow:var(--shadow-sm)}
.v4-root .rhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.v4-root .rname{border:0;background:transparent;padding:0;font-family:var(--mono);font-size:17px;line-height:1.3;font-weight:650;color:#1a4c38;text-align:left;letter-spacing:-.025em}
.v4-root .rname:hover{text-decoration:underline;text-underline-offset:3px}
.v4-root .rtag{font-size:10px;border:1px solid var(--line);border-radius:999px;padding:2px 8px;color:#6e8375;white-space:nowrap}
.v4-root .rtag.ok{border-color:#c8ded0;background:#f2f8f4;color:#2d664e}
.v4-root .rdesc{font-size:12px;line-height:1.65;color:#506757;margin:4px 0 7px;max-width:860px}
.v4-root .why{font-size:10.5px;line-height:1.55;color:#56725f;border-left:2px solid #8db39e;padding:2px 0 2px 9px}
.v4-root .why b{font-weight:600;color:#3e604d}
.v4-root .rmeta{display:flex;align-items:center;flex-wrap:wrap;gap:4px 13px;font-size:10px;color:#839688;margin-top:7px}
.v4-root .rmeta .grow{flex:1}
.v4-root .bigempty{border:1px dashed #c7d8cb;border-radius:18px;padding:34px 24px;text-align:center;font-size:12px;line-height:1.75;color:#6d8375;background:#fbfdfb}
.v4-root .bigempty .sym{display:block;width:42px;height:42px;border:1px solid #cadccf;border-radius:50%;margin:0 auto 10px;line-height:40px;font-size:19px;color:#739b86;background:#f4f9f5}
.v4-root .bigempty b{color:#3d5d4b}


.v4-root .subtabs{display:flex;gap:3px;margin:13px 0 15px;padding:3px;border:1px solid var(--line);border-radius:11px;background:#fff;width:fit-content}
.v4-root .subtabs button{border:0;background:transparent;border-radius:8px;padding:5px 12px;font-size:11.5px;color:#728879}
.v4-root .subtabs button.on{background:#e8f0e9;color:#1b4834;font-weight:650}
.v4-root .qgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}
.v4-root .qgrid.three{grid-template-columns:repeat(3,1fr)}
.v4-root .qcard{background:#fff;border:1px solid var(--line);border-radius:17px;padding:15px 17px 12px;box-shadow:var(--shadow-sm);display:flex;flex-direction:column;min-height:150px}
.v4-root .qtop{display:flex;align-items:center;gap:7px;margin-bottom:5px}
.v4-root .qno{font-family:var(--mono);font-size:9.5px;color:#94a69a}
.v4-root .qkind{font-size:9.5px;color:#7f9587;border:1px solid var(--line);border-radius:999px;padding:1px 6px}
.v4-root .qkind.judge{background:var(--amber-soft);border-color:#ead9bb;color:#886433}
.v4-root .qcard h3{font-size:15px;font-weight:650;letter-spacing:-.015em;margin:0 0 4px}
.v4-root .qanswer{font-size:27px;line-height:1.15;letter-spacing:-.03em;font-weight:650;font-variant-numeric:tabular-nums}
.v4-root .qanswer small{font-size:11px;font-weight:400;color:var(--muted);letter-spacing:0;margin-left:3px}
.v4-root .qanswer.small{font-size:18px;letter-spacing:-.01em;color:#476252}
.v4-root .qcard p{font-size:10.8px;line-height:1.6;color:#6c8275;margin-top:5px}
.v4-root .qcard .qlink{margin-top:auto;padding-top:8px}
.v4-root .textlink{border:0;background:transparent;padding:0;font-size:11px;color:#29624a;text-align:left}
.v4-root .textlink:hover{text-decoration:underline;text-underline-offset:2px}
.v4-root .qdetails{margin-top:8px;font-size:10.5px;line-height:1.65;color:#718779}
.v4-root .qdetails summary{cursor:pointer;color:#4e745f;font-size:10.5px;list-style:none}
.v4-root .qdetails summary:before{content:"＋ ";color:#8ca995}
.v4-root .qdetails[open] summary:before{content:"－ "}
.v4-root .qdetails p{margin-top:5px}
.v4-root .qlist{margin:5px 0 0;padding:0;list-style:none}
.v4-root .qlist li{border-top:1px dashed #e5ece5;padding:4px 0;font-size:10.5px;color:#607a6a}
.v4-root .qchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.v4-root .qtiny{font-size:10px;color:#8a9e90;line-height:1.55}
.v4-root .septitle{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:20px 0 8px}
.v4-root .septitle h3{font-size:14.5px;font-weight:650;margin:0}
.v4-root .septitle span{font-size:10.5px;color:#84988a}
.v4-root .exambanner{display:flex;justify-content:space-between;align-items:center;gap:16px;border:1px solid var(--line);border-radius:15px;background:#f9fbf7;padding:12px 16px;margin-top:4px}
.v4-root .exambanner .et{font-size:12px;font-weight:600;color:#3e5e4c}
.v4-root .exambanner p{font-size:10.5px;color:#7b9082;line-height:1.55;margin-top:2px}
.v4-root .emptyexam{border:1px solid var(--line);border-radius:19px;background:#fff;padding:34px 24px;text-align:center;box-shadow:var(--shadow-sm)}
.v4-root .emptyexam .eico{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:#f1f7f2;border:1px solid #d4e2d7;margin:0 auto 12px;font-size:20px;color:#6d9b84}
.v4-root .emptyexam h3{font-size:17px;font-weight:650;margin:0 0 6px}
.v4-root .emptyexam p{font-size:12px;line-height:1.7;color:#728679;max-width:600px;margin:0 auto}
.v4-root .emptyexam .hint{font-size:10.5px;color:#8fa195;margin-top:10px}
.v4-root .sampleflag{display:inline-block;border:1px solid #ead5ac;background:#fcf6e8;color:#816236;border-radius:999px;font-size:10px;padding:2px 9px;margin-bottom:11px}
.v4-root .examcard{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin-bottom:10px;box-shadow:var(--shadow-sm)}
.v4-root .examhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px}
.v4-root .examhead b{font-family:var(--mono);font-size:14px;color:#1c503b}
.v4-root .examsummary{font-size:12px;line-height:1.65;color:#476252}
.v4-root .exambasis{font-size:10.5px;line-height:1.65;color:#728779;margin-top:3px}
.v4-root .examfoot{font-size:10px;line-height:1.55;color:#8b9e90;margin-top:7px}
.v4-root .verdict{border:1px solid #dfccb0;border-radius:999px;font-size:10px;padding:1px 8px;color:#805d2f;background:#fcf5e7;white-space:nowrap}
.v4-root .verdict.bad{border-color:#e1c1b5;color:#8d4937;background:#fcf1ed}
.v4-root .verdict.ok{border-color:#c5dfd0;color:#2f6b52;background:#f1f8f3}


.v4-root .change{background:#fff;border:1px solid var(--line);border-radius:17px;box-shadow:var(--shadow-sm);padding:17px 19px;margin-bottom:13px}
.v4-root .change h3{margin:0 0 4px;font-size:13px;font-weight:650}
.v4-root .change .cm{font-size:10.5px;color:#85998c;line-height:1.6}
.v4-root .diff{border:1px solid var(--line);border-radius:9px;overflow:hidden;margin-top:8px;background:#f8faf7}
.v4-root .dl{display:grid;grid-template-columns:110px 1fr;gap:8px;padding:6px 10px;font-size:10.5px;line-height:1.65}
.v4-root .dl.del{background:#fcf0ec;color:#7f4e44}
.v4-root .dl.add{background:#edf6ef;color:#3e5f4d}
.v4-root .dl .mono{font-family:var(--mono);font-size:10px;white-space:nowrap}
.v4-root .emptychanges{border:1px solid var(--line);border-radius:19px;background:#fff;padding:32px 24px;text-align:center;box-shadow:var(--shadow-sm)}
.v4-root .emptychanges .ec{width:50px;height:50px;border-radius:14px;background:#f1f7f2;border:1px solid #d4e2d7;display:grid;place-items:center;margin:0 auto 11px;font-size:19px;color:#77a18a}
.v4-root .emptychanges h3{font-size:17px;margin:0 0 5px;font-weight:650}
.v4-root .emptychanges p{font-size:12px;line-height:1.7;color:#6e8477;max-width:590px;margin:0 auto}


.v4-root .back{border:0;background:transparent;padding:0 0 12px;font-size:11.5px;color:#3e6e56}
.v4-root .back:hover{text-decoration:underline}
.v4-root .dhero{padding:2px 0 15px;border-bottom:1px solid var(--line);margin-bottom:15px}
.v4-root .dhero .dk{font-size:9.5px;letter-spacing:.16em;color:#8da094;font-weight:650;margin-bottom:5px}
.v4-root .dname{font-family:var(--mono);font-size:33px;line-height:1.12;letter-spacing:-.035em;margin:0 0 7px;font-weight:650;color:#163d2e}
.v4-root .dlead{font-size:15.5px;line-height:1.65;color:#304b3b;max-width:870px;margin:0 0 4px;letter-spacing:-.005em}
.v4-root .ddesc{font-size:12px;line-height:1.65;color:#7a8e80;max-width:870px}
.v4-root .dpills{display:flex;gap:5px;flex-wrap:wrap;margin-top:10px}
.v4-root .dpill{border:1px solid var(--line-2);border-radius:999px;background:#fbfdfb;padding:2px 8px;font-size:10px;color:#637b6b}
.v4-root .dpill.green{background:#edf6ef;border-color:#c4ddcd;color:#356b51}
.v4-root .dgrid{display:grid;grid-template-columns:minmax(0,1fr) 302px;gap:16px;align-items:start}
.v4-root .dside .panel{padding:13px 15px;margin-bottom:10px;border-radius:15px}
.v4-root .dside h3{font-size:12px;margin-bottom:6px}
.v4-root .kv{display:grid;grid-template-columns:64px 1fr;gap:3px 8px;font-size:10.5px;line-height:1.6;margin:0}
.v4-root .kv dt{color:#8a9e91}
.v4-root .kv dd{margin:0;color:#456151;word-break:break-word}
.v4-root .kv code{font-family:var(--mono);font-size:9.5px}
.v4-root .costrow{display:flex;gap:7px;margin:3px 0 5px}
.v4-root .costcell{flex:1;border:1px solid var(--line);border-radius:9px;background:#f8fbf7;padding:7px 8px}
.v4-root .costcell b{display:block;font-size:14px;line-height:1.2;letter-spacing:-.02em;color:#234e3c}
.v4-root .costcell span{display:block;font-size:9px;line-height:1.5;color:#82988a;margin-top:2px}
.v4-root .smallnote{font-size:10px;line-height:1.6;color:#879a8c}
.v4-root .bodycard{padding:0;overflow:hidden}
.v4-root .bodycard .bhead{display:flex;justify-content:space-between;align-items:center;padding:13px 16px;border-bottom:1px solid var(--line)}
.v4-root .bodycard .bhead h3{margin:0;font-size:12px}
.v4-root .bodypre{margin:0;padding:14px 16px;max-height:430px;overflow:auto;background:#f8faf7;font-family:var(--mono);font-size:9.8px;line-height:1.65;color:#50695a;white-space:pre-wrap}
.v4-root .keep{border:1px solid #dce8dd;background:#f5faf5;border-radius:14px;padding:11px 13px}
.v4-root .keep b{display:block;font-size:11.5px;margin-bottom:4px;color:#3d5d4b}
.v4-root .keep ul{list-style:none;margin:0;padding:0}
.v4-root .keep li{font-size:10.5px;line-height:1.7;color:#617c6b;padding-left:10px;position:relative}
.v4-root .keep li:before{content:"·";position:absolute;left:1px}


.v4-root .chatmain{display:flex;flex-direction:column;min-width:0;min-height:0;background:#fcfdfb}
.v4-root .chathead{padding:21px 28px 14px;border-bottom:1px solid var(--line)}
.v4-root .chathead .eyebrow{margin-bottom:3px}
.v4-root .chathead h2{font-size:20px;line-height:1.2;letter-spacing:-.025em;margin:0 0 3px;font-weight:650}
.v4-root .chathead .cmeta{font-size:10.5px;color:#8a9d90}
.v4-root .chatscroll{flex:1;min-height:0;overflow:auto;padding:18px 28px 8px;display:flex;flex-direction:column;gap:17px}
.v4-root .userbubble{align-self:flex-end;max-width:88%;background:#eef4ef;border:1px solid #e0eae2;border-radius:14px 14px 5px 14px;padding:10px 14px;font-size:13px;line-height:1.65;color:#334b3d}
.v4-root .assistant{max-width:93%;font-size:13px;line-height:1.7;color:#3e5748}
.v4-root .who{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:650;color:#2f4b3b;margin-bottom:4px}
.v4-root .who .wh{display:grid;place-items:center;width:19px;height:19px;border-radius:6px;background:var(--green-deep);color:#ebf8ef;font-size:9px;font-weight:700}
.v4-root .who small{font-size:10px;color:#869a8c;font-weight:400;margin-left:3px}
.v4-root .ameta{font-size:10.5px;color:#8a9e90;margin-top:4px}
.v4-root .chiprow{padding-bottom:2px}
.v4-root .chip{display:inline-flex;align-items:center;flex-wrap:wrap;row-gap:2px;max-width:100%;box-sizing:border-box;gap:6px;border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-radius:10px;background:var(--dsw-alias-bg-layer-2,#f7f8f6);padding:5px 9px;font-size:10.5px;color:var(--dsw-alias-label-secondary,#61756a)}
.v4-root .chip:hover{border-color:var(--dsw-alias-border-l2,#cbd7ce)}
.v4-root .chip .ci{opacity:.55;font-size:9px;flex:none}
.v4-root .chip b{font-weight:650;flex:none;white-space:nowrap}
.v4-root .chip .cn{font-family:var(--mono);font-size:10px;color:var(--dsw-alias-label-primary,#1b2a22);min-width:0;overflow-wrap:anywhere}
.v4-root .chip .cmode{border:1px solid var(--dsw-alias-border-l1,#dbe3dc);border-radius:999px;padding:0 5px;font-size:8.5px;color:var(--dsw-alias-label-secondary,#61756a);flex:none;white-space:nowrap}
.v4-root .chip .cout{color:var(--dsw-alias-state-success-primary,#1f6449);font-weight:600;flex:none;white-space:nowrap}
.v4-root .chatcompose{margin:8px 23px 15px;border:1px solid var(--line);border-radius:15px;background:#fff;padding:11px 14px 8px}
.v4-root .chatcompose .cp{font-size:12px;color:#92a499}
.v4-root .chatcompose .cr{display:flex;justify-content:space-between;margin-top:7px;font-size:9.5px;color:#879b8d}
.v4-root .drawer{border-left:1px solid var(--line);min-height:0;overflow:auto;background:#fcfbf7;padding:21px 21px 18px}
.v4-root .drawer .de{font-size:9px;letter-spacing:.15em;color:#81968a;font-weight:650;margin-bottom:3px}
.v4-root .drawer h2{font-size:18px;line-height:1.2;letter-spacing:-.02em;margin:0 0 3px;font-weight:650}
.v4-root .drawer .dsub{font-size:10.5px;color:#7f9386;margin-bottom:11px}
.v4-root .dhero2{border-radius:13px;background:var(--green-deep);color:#f0faf4;padding:12px 13px;margin-bottom:12px}
.v4-root .dhero2 .dn{font-size:29px;line-height:1;font-weight:650;letter-spacing:-.035em}
.v4-root .dhero2 .dn small{font-size:11px;font-weight:400;opacity:.8;margin-left:4px}
.v4-root .dhero2 .dhp{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.v4-root .dhero2 .dhp span{border:1px solid rgba(247,255,250,.32);border-radius:999px;padding:1px 7px;font-size:9px;color:#c4e0d0}
.v4-root .dhero2 p{font-size:9.5px;line-height:1.55;color:#afcdbd;margin-top:7px}
.v4-root .dsec{margin-bottom:11px}
.v4-root .dlab{font-size:9px;letter-spacing:.11em;font-weight:650;color:#80968a;margin-bottom:4px}
.v4-root .dquote{border-left:2px solid #73a18a;padding-left:9px;font-size:10.5px;line-height:1.65;color:#496352;margin:0}
.v4-root .dskill{margin-bottom:11px}
.v4-root .dsn{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px}
.v4-root .dsn b{font-family:var(--mono);font-size:14px;color:#1a503b}
.v4-root .dsn .mode{border:1px solid #d1e2d5;border-radius:999px;padding:1px 7px;font-size:9px;color:#688272}
.v4-root .dwhy{font-size:10.5px;line-height:1.6;color:#55705f;margin:0 0 4px}
.v4-root .dloaded{border-left:2px solid #bdcec1;padding-left:9px;font-size:9.5px;line-height:1.65;color:#6d8374}
.v4-root .dloaded code{font-family:var(--mono);font-size:9.5px;word-break:break-all}
.v4-root .dacts{list-style:none;margin:0;padding:0;max-height:122px;overflow:auto;font-size:10px;line-height:1.65;color:#506a59}
.v4-root .dacts li{display:flex;gap:6px}
.v4-root .dk2{flex:none;width:22px;border:1px solid var(--line);border-radius:4px;text-align:center;font-size:8.5px;color:#7d9585}
.v4-root .dout{border:1px solid #d3e1d5;background:#f8fcf9;border-radius:11px;padding:9px 11px;margin-top:8px}
.v4-root .dout .oh{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.v4-root .dout .oh b{font-size:10.5px}
.v4-root .dout p{font-size:9.5px;line-height:1.65;color:#73897a;margin-top:5px}
.v4-root .dfoot{font-size:9px;line-height:1.55;color:#8c9d90;border-top:1px solid #e2e7de;padding-top:8px;margin-top:9px}

@media(max-width:1250px){.v4-root .page{padding-left:26px;padding-right:26px}.v4-root .content-grid{grid-template-columns:minmax(0,1fr) 260px}.v4-root .dgrid{grid-template-columns:minmax(0,1fr) 270px}}
@media(max-width:1050px){.v4-root .shell.chat{grid-template-columns:246px minmax(0,1fr)}.v4-root .shell.chat .drawer{display:none}.v4-root .hero-grid,.v4-root .qgrid,.v4-root .qgrid.three{grid-template-columns:1fr}.v4-root .content-grid,.v4-root .dgrid{grid-template-columns:1fr}}
`
    const CSS5 = `
.v4-root .chip.quiet{border-color:var(--dsw-alias-border-l1,#dbe3dc);background:var(--dsw-alias-bg-layer-2,#f7f8f6);color:var(--dsw-alias-label-secondary,#6e8174)}
.v4-root .chip.bad{border-color:#d8aa9c;background:#fbefea;color:#7f463a}
.v4-root .chip.warn{border-color:#d8c29a}
.v4-root .chip .cout.bad{color:var(--dsw-alias-state-error-primary,#9a3b2e)}
.v4-root .chip .cout.warn{color:var(--dsw-alias-state-warn-primary,#8a6739)}
.v4-root .chip .cout.idle{color:var(--dsw-alias-label-secondary,#61756a);font-weight:500}
.v4-root .chipwrap{display:inline-block;vertical-align:middle}
.v4-root .drawer{width:min(470px,100vw)}
.v4-root .dhero2.quiet{background:#eef1ea;color:#3e5145;border:1px solid var(--line)}
.v4-root .dhero2.fail{background:#5f2d25}
.v4-root .dout.fail{border-color:#e6c4b9;background:#fdf4f0}
.v4-root .dout.quiet{border-color:#dbe3dc;background:#f8faf7}
.v4-root .dskillname{border:0;background:transparent;padding:0;font-family:var(--mono);font-size:14px;font-weight:650;color:#1a503b;cursor:pointer}
.v4-root .dskillname:hover{text-decoration:underline}
.v4-root .dtime{font-family:var(--mono);font-size:9.5px;color:#8a9e91}
.v4-root .dshsr-checks{list-style:none;margin:6px 0 0;padding:0}


.v4-root{--v5-ink:#22352a;--v5-soft:#5b7064;--v5-faint:#5f7267;--v5-line:#dfe7da;--v5-line2:#cbd9ca;--v5-paper:#fbfcf8;--v5-sage:#f1f6ee;--v5-sage2:#e8f1e4;--v5-sage-line:#cfdfce;--v5-sage-ink:#31513e;--v5-sage-accent:#648d73;--v5-red:#96463b;--v5-red-bg:#fbf1ed;--v5-red-line:#e2c9be;--v5-warn:#886632;--v5-warn-bg:#fbf6ec;--v5-warn-line:#ddd1b7}
@keyframes v5-pulse{0%,100%{opacity:.28}50%{opacity:1}}
.v4-root .drawer.v4d{width:min(540px,100vw);background:var(--v5-paper);color:var(--v5-ink);padding:24px 24px 32px;font-size:12.5px;line-height:1.65}
.v4-root .v4d-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:16px}
.v4-root .v4d-eyebrow{font-size:10px;letter-spacing:.14em;color:var(--v5-faint);font-weight:650;margin-bottom:5px}
.v4-root .drawer .v4d-title{font-size:23px;line-height:1.25;letter-spacing:-.02em;font-weight:650;color:var(--v5-ink);margin:0 0 4px}
.v4-root .v4d-sub{font-size:11.5px;line-height:1.5;color:var(--v5-soft)}
.v4-root .v4d-close{flex:none;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:transparent;color:#758a7c;font-size:22px;line-height:1;cursor:pointer}
.v4-root .v4d-close:hover{background:#eef4ea;color:var(--v5-ink)}
.v4-root .v4d-summary{border:1px solid var(--v5-sage-line);border-radius:16px;background:var(--v5-sage);color:var(--v5-sage-ink);padding:16px 18px;margin:0 0 20px}
.v4-root .v4d-summary.fail{border-color:var(--v5-red-line);background:var(--v5-red-bg);color:var(--v5-ink)}
.v4-root .v4d-summary.quiet{background:var(--v5-paper);border-color:var(--v5-line);color:var(--v5-ink)}
.v4-root .v4d-summary-row{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap}
.v4-root .v4d-count{font-size:32px;line-height:1;font-weight:650;letter-spacing:-.035em}
.v4-root .v4d-countunit{font-size:12.5px;color:var(--v5-soft)}
.v4-root .v4d-overphase{margin-left:auto;border:1px solid var(--v5-sage-line);border-radius:999px;padding:1px 8px;font-size:10px;line-height:1.7;color:var(--v5-sage-ink);background:rgba(255,255,255,.3);white-space:nowrap}
.v4-root .v4d-summary.quiet .v4d-overphase{border-color:var(--v5-line);background:transparent;color:var(--v5-soft)}
.v4-root .v4d-summary-pills{display:flex;gap:6px;flex-wrap:wrap;margin-top:11px}
.v4-root .v4d-summary-pills span{border:1px solid var(--v5-sage-line);border-radius:999px;padding:1px 8px;font-size:10.5px;line-height:1.65;color:var(--v5-soft)}
.v4-root .v4d-summary-note{margin:10px 0 0;font-size:11.5px;line-height:1.65;color:var(--v5-soft)}
.v4-root .v4d-summary.quiet .v4d-summary-pills span{border-color:var(--v5-line)}
.v4-root .v4d-section{margin:0 0 22px}
.v4-root .v4d-sectionhead{display:flex;align-items:baseline;gap:8px;margin:0 0 9px}
.v4-root .v4d-label{font-size:10.5px;line-height:1.5;letter-spacing:.08em;font-weight:650;color:var(--v5-soft);margin:0 0 9px}
.v4-root .v4d-sectionhead .v4d-label{margin:0}
.v4-root .v4d-skillmeta{margin-left:auto;font-size:10.5px;line-height:1.5;color:var(--v5-faint)}
.v4-root .v4d-quote{margin:0;padding:3px 0 3px 13px;border-left:2px solid #bed1bf;font-size:13px;line-height:1.75;color:var(--v5-ink);white-space:pre-wrap;overflow-wrap:anywhere}
.v4-root .v4d-text{font-size:12.5px;line-height:1.7;color:var(--v5-soft);margin:0 0 6px}
.v4-root .v4d-empty{border:1px dashed var(--v5-line2);border-radius:14px;padding:15px 16px;margin:0 0 22px;background:rgba(255,255,255,.42);color:var(--v5-soft);font-size:12px;line-height:1.7}
.v4-root .v4d-skilllist{display:flex;flex-direction:column;gap:10px}
.v4-root .v4d-skill{border:1px solid var(--v5-line);border-radius:14px;background:#fff;padding:14px 15px 12px}
.v4-root .v4d-skillhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.v4-root .v4d-skillname{color:var(--v5-ink);font-family:var(--mono);font-size:16px;line-height:1.35;font-weight:650;text-align:left;overflow-wrap:anywhere;cursor:pointer;background:transparent;border:0;padding:0}
.v4-root .v4d-skillname:hover{text-decoration:underline;text-underline-offset:2px}
.v4-root .v4d-mode{border:1px solid var(--v5-line);border-radius:999px;padding:1px 8px;color:var(--v5-soft);font-size:10.5px;line-height:1.5;white-space:nowrap}
.v4-root .v4d-time{margin-left:auto;color:var(--v5-faint);font-family:var(--mono);font-size:10.5px}
.v4-root .v4d-loadedline{color:var(--v5-soft);font-size:11.5px;line-height:1.6;margin-top:8px}
.v4-root .v4d-more{margin-top:10px;padding-top:8px;border-top:1px solid var(--v5-line);color:var(--v5-soft);font-size:11.5px}
.v4-root .v4d-more>summary{display:flex;align-items:center;gap:6px;min-height:20px;cursor:pointer;list-style:none;font-weight:600;line-height:1.5;color:var(--v5-soft)}
.v4-root .v4d-more>summary::-webkit-details-marker{display:none}
.v4-root .v4d-more>summary::before{content:"▸";flex:none;font-size:10px;opacity:.72}
.v4-root .v4d-more[open]>summary::before{content:"▾"}
.v4-root .v4d-more>summary:hover{color:var(--v5-ink)}
.v4-root .v4d-more-body{padding:9px 0 2px}
.v4-root .v4d-more-body code,.v4-root .v4d-loadedbody code{font-family:var(--mono);font-size:11px;overflow-wrap:anywhere}
.v4-root .v4d-desc{margin:5px 0 7px;padding:8px 10px;border-radius:8px;background:var(--v5-sage);color:var(--v5-soft);font-size:11.5px;line-height:1.7}
.v4-root .v4d-loadedbody{padding-top:8px;margin-top:8px;border-top:1px solid var(--v5-line);font-size:11.5px;line-height:1.7;color:var(--v5-soft)}
.v4-root .v4d-small{margin-top:4px;color:var(--v5-faint);font-size:11px;line-height:1.65}
.v4-root .v4d-bad{color:var(--v5-red);font-size:10.5px;white-space:nowrap}
.v4-root .v4d-after{margin:0 0 22px;padding:12px 14px;border:1px solid var(--v5-line);border-radius:14px;background:#fff}
.v4-root .v4d-after-summary{font-weight:650}
.v4-root .v4d-aftercount{margin-left:auto;color:var(--v5-faint);font-size:10.5px;font-weight:400;white-space:nowrap}
.v4-root .v4d-note{margin:7px 0 0;color:var(--v5-soft);font-size:11.5px;line-height:1.65}
.v4-root .v4d-acts{list-style:none;margin:8px 0 0;padding:0;color:var(--v5-soft);font-size:11.5px;line-height:1.65}
.v4-root .v4d-acts li{display:flex;align-items:flex-start;gap:7px;padding:5px 0;border-top:1px solid var(--v5-line)}
.v4-root .v4d-actkind{flex:none;min-width:22px;padding:0 4px;border:1px solid var(--v5-line);border-radius:5px;text-align:center;color:var(--v5-faint);font-size:10px;line-height:1.65}
.v4-root .v4d-acttext{min-width:0;overflow-wrap:anywhere;font-family:var(--mono);font-size:10.5px}
.v4-root .v4d-outcome{margin-top:22px;padding:14px 16px;border:1px solid var(--v5-line);border-radius:14px;background:#fff}
.v4-root .v4d-outcome.fail{border-color:var(--v5-red-line);background:var(--v5-red-bg)}
.v4-root .v4d-outcome.warn{border-color:var(--v5-warn-line);background:var(--v5-warn-bg)}
.v4-root .v4d-outhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.v4-root .v4d-outhead .v4d-label{margin:0}
.v4-root .v4d-verdict{font-size:12.5px;font-weight:650;color:var(--v5-ink)}
.v4-root .v4d-verdict.ok::before{content:"✓ ";color:var(--v5-sage-accent)}
.v4-root .v4d-verdict.bad{color:var(--v5-red)}
.v4-root .v4d-verdict.warn{color:var(--v5-warn)}
.v4-root .v4d-verdict.idle{color:var(--v5-soft);font-weight:500}
.v4-root .v4d-checks{list-style:none;margin:8px 0 0;padding:0;color:var(--v5-soft);font-size:11px;line-height:1.65}
.v4-root .v4d-checks li{display:flex;align-items:flex-start;gap:6px;padding:4px 0;border-top:1px solid var(--v5-line)}
.v4-root .v4d-checkmark{flex:none;color:var(--v5-sage-accent)}
.v4-root .v4d-checks li.bad .v4d-checkmark{color:var(--v5-red)}
.v4-root .v4d-checkcmd{min-width:0;font-family:var(--mono);font-size:10.5px;overflow-wrap:anywhere}
.v4-root .v4d-checktime{flex:none;margin-left:auto;color:var(--v5-faint);font-family:var(--mono);font-size:10px}
.v4-root .v4d-warn{margin:8px 0 0;color:var(--v5-warn);font-size:11.5px;line-height:1.65}
.v4-root .v4d-footnote{margin:10px 0 0;color:var(--v5-faint);font-size:11px;line-height:1.65}

/* Approved v5 chip: one quiet sage surface for both running and ended. */
.v4-root .chip{display:inline-flex;align-items:center;flex-wrap:wrap;row-gap:2px;max-width:100%;box-sizing:border-box;gap:4px 7px;border:1px solid var(--v5-sage-line);border-radius:11px;background:var(--v5-sage);padding:6px 11px;font-size:11.5px;line-height:1.55;color:var(--v5-sage-ink);text-align:left}
.v4-root .chip:hover{background:var(--v5-sage2);border-color:#bcd3bf}
.v4-root .chip .ci{flex:none;font-size:10px;line-height:1;opacity:.55}
.v4-root .chip b{flex:none;color:var(--v5-sage-ink);font-weight:650;white-space:nowrap}
.v4-root .chip .phase{display:inline-flex;align-items:center;gap:4px;flex:none;border:1px solid var(--v5-sage-line);border-radius:999px;padding:0 7px;font-size:9.5px;font-weight:500;line-height:1.75;white-space:nowrap;color:var(--v5-sage-ink);background:rgba(255,255,255,.35)}
.v4-root .chip .phase .dot{width:4px;height:4px;border-radius:50%;background:var(--v5-sage-accent)}
.v4-root .chip .phase.live .dot{animation:v5-pulse 1.1s ease-in-out infinite}
.v4-root .chip .chipdot{flex:none;opacity:.45}
.v4-root .chip .cn{min-width:0;font-family:var(--mono);font-size:10.5px;font-weight:550;color:var(--v5-ink);overflow-wrap:anywhere}
.v4-root .chip .chipnames{display:inline-flex;flex-wrap:wrap;min-width:0;max-width:100%}
.v4-root .chip .chipname{font-family:var(--mono);font-size:10.5px;font-weight:550;color:var(--v5-ink);white-space:nowrap}
.v4-root .chip .ccount{flex:none;border:1px solid var(--v5-sage-line);border-radius:999px;padding:0 6px;font-size:10px;line-height:1.8;color:var(--v5-soft);white-space:nowrap}
.v4-root .chip .cmode{flex:none;border:1px solid var(--v5-sage-line);border-radius:999px;padding:1px 8px;font-size:10.5px;line-height:1.5;color:var(--v5-soft);white-space:nowrap;background:transparent}
.v4-root .chip .cout{flex:none;font-weight:600;font-size:10.5px;color:var(--v5-red);white-space:nowrap}
.v4-root .chip .cout.warn{color:var(--v5-warn)}
.v4-root .chip .chiparrow{flex:none;opacity:.55;font-size:11px;line-height:1}
.v4-root .chip.quiet{border-color:var(--v5-line);background:var(--v5-paper);color:var(--v5-soft)}
.v4-root .chip.quiet b{color:var(--v5-soft)}
.v4-root .chip.quiet .cn{font-family:inherit;font-size:10.5px;color:var(--v5-soft)}
.v4-root .chip.quiet .phase{border-color:var(--v5-line);background:transparent;color:var(--v5-soft)}
.v4-root .chip.alert{border-color:var(--v5-red-line);background:var(--v5-red-bg)}
.v4-root .chip.alert b{color:#6e382f}
.v4-root .chip.alert .phase,.v4-root .chip.alert .ccount,.v4-root .chip.alert .cmode{border-color:var(--v5-red-line);background:transparent;color:#7a4a3e}
.v4-root .chip.alert .phase .dot{background:var(--v5-red)}
.v4-root .chip.bad{border-color:var(--v5-red-line);background:var(--v5-red-bg)}
@media(prefers-reduced-motion:reduce){.v4-root .chip .phase.live .dot{animation:none;opacity:.8}}
`

    const CSS_LIVE = `
@keyframes dshsr-live-in{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
@keyframes dshsr-live-pulse{0%,100%{opacity:.35}50%{opacity:1}}
.dshsr-livedock{box-sizing:border-box;display:flex;justify-content:flex-start;width:calc(100% - var(--dsh-composer-side-clearance,0px) - var(--dsh-composer-side-clearance,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px));max-width:calc(var(--dsh-composer-card-max-width,820px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px) - var(--dsh-composer-dock-inset,0px));margin:0 auto;padding:0 1px;font-family:inherit;animation:dshsr-live-in .18s ease-out}
.dshsr-livedock.dshsr-live-empty{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.dshsr-livedock .dshsr-livebar{box-sizing:border-box;display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px 8px;max-width:100%;min-width:0;padding:6px 11px;border:1px solid #cfdfce;border-radius:11px;background:#f1f6ee;color:#5b7064;font-size:11.5px;line-height:1.55;font-family:inherit;text-align:left;cursor:pointer;appearance:none}
.dshsr-livedock .dshsr-livebar[type="button"]:hover{background:#e8f1e4;border-color:#bcd3bf}
.dshsr-livedock .dshsr-livebar[type="button"]:active{background:#e0ecda}
.dshsr-livedock .dshsr-livebar:focus-visible{outline:2px solid #648d73;outline-offset:2px}
.dshsr-livedock .dshsr-live-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.dshsr-livedock .dshsr-livehead{display:inline-flex;align-items:center;gap:4px;flex:none;color:#31513e;font-size:11.5px;font-weight:650;white-space:nowrap}
.dshsr-livedock .dshsr-liveglyph{font-size:11px;line-height:1;opacity:.55}
.dshsr-livedock .dshsr-livephase{display:inline-flex;align-items:center;gap:4px;border:1px solid #cfdfce;border-radius:999px;padding:0 7px;font-size:9.5px;font-weight:500;line-height:1.75;color:#31513e;background:rgba(255,255,255,.35);white-space:nowrap}
.dshsr-livedock .dshsr-livephase-dot{width:4px;height:4px;border-radius:50%;background:#648d73;animation:dshsr-live-pulse 1.1s ease-in-out infinite}
.dshsr-livedock .dshsr-livedivider{flex:none;color:var(--dsw-alias-label-tertiary,#86988b);line-height:1}
.dshsr-livedock .dshsr-livelist{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-width:0}
.dshsr-livedock .dshsr-liveitem{display:inline-flex;align-items:center;gap:3px;min-width:0;max-width:100%;line-height:1.5}
.dshsr-livedock .dshsr-liveitem:not(:last-child)::after{content:"、";margin-left:1px;color:var(--dsw-alias-label-tertiary,#86988b)}
.dshsr-livedock .dshsr-livedot{flex:none;width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary,#86988b)}
.dshsr-livedock .dshsr-liveitem.loading .dshsr-livedot{background:var(--dsw-alias-label-secondary,#61756a);animation:dshsr-live-pulse 1.1s ease-in-out infinite}
.dshsr-livedock .dshsr-liveitem.error .dshsr-livedot{background:var(--dsw-alias-state-error-primary,#a63d30)}
.dshsr-livedock .dshsr-livename{min-width:0;font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:10.5px;font-weight:550;color:#22352a;white-space:nowrap;overflow-wrap:normal}
.dshsr-livedock .dshsr-livestate{flex:none;font-size:9.5px;color:#5b7064;white-space:nowrap}
.dshsr-livedock .dshsr-liveitem.error .dshsr-livestate{color:var(--dsw-alias-state-error-primary,#9a3b2e)}
.dshsr-livedock .dshsr-livecount{border:1px solid #cfdfce;border-radius:999px;padding:0 6px;font-size:10px;line-height:1.8;color:#5b7064;white-space:nowrap}
.dshsr-livedock .dshsr-livemode{border:1px solid #cfdfce;border-radius:999px;padding:1px 8px;font-size:10.5px;line-height:1.5;color:#5b7064;white-space:nowrap}
.dshsr-livedock .dshsr-livearrow{flex:none;opacity:.55;font-size:11px;line-height:1}
@media(prefers-reduced-motion:reduce){.dshsr-livedock{animation:none}.dshsr-livedock .dshsr-liveitem.loading .dshsr-livedot,.dshsr-livedock .dshsr-livephase-dot{animation:none;opacity:.65}}`


    const T = {
      title: 'Skill 台账',
      subtitle: 'DSH 对 skill 的目录、使用和改动，都在这里留下可核对的账。只读。',
      readonly: '只读 · 本机数据',
      refresh: '刷新',
      refreshing: '正在读取…',
      tabs: { recent: '最近用过', all: '全部 skill', maint: '维护', changes: '改过什么' },
      empty: '还没有数据',
      retry: '重试',
      back: '← 返回',
    }

    const OUTCOME = {
      verified: { text: '最后检查命令通过', cls: 'ok' },
      unverified: { text: '未识别到检查命令', cls: 'idle' },
      failed: { text: '最后检查命令未通过', cls: 'bad' },
      incomplete: { text: '未正常结束', cls: 'warn' },
      running: { text: '进行中 · 尚无结果', cls: 'warn' },
      'not-used': { text: '本轮未记录到 skill 调用', cls: 'idle' },
    }
    function turnStillRunning(turn) { return !!(turn && turn.endKind === null) }

    /* ---------------------------------------------------------------- utils */
    function pad(n) { return String(n).padStart(2, '0') }
    function fmtTime(ms) {
      if (!ms) return ''
      const d = new Date(ms)
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
    function fmtFull(ms) {
      if (!ms) return '—'
      const d = new Date(ms)
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
    function fmtClock(ms) {
      if (!ms) return ''
      const d = new Date(ms)
      return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    }
    function fmtAgo(ms) {
      if (!ms) return ''
      const s = Math.max(0, Math.floor((Date.now() - ms) / 1000))
      if (s < 60) return '刚刚'
      if (s < 3600) return Math.floor(s / 60) + ' 分钟前'
      if (s < 86400) return Math.floor(s / 3600) + ' 小时前'
      return Math.floor(s / 86400) + ' 天前'
    }
    function displayPath(p) {
      if (!p) return ''
      return p.replace(/^\/Users\/[^/]+/, '~')
    }
    function approxTokens(chars) { return Math.max(1, Math.round(chars / 4)) }

    async function fetchJson(path, params) {
      const usp = new URLSearchParams()
      if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) usp.set(k, String(v))
      const qs = usp.toString()
      const res = await fetch(ROUTE + path + (qs ? '?' + qs : ''), { credentials: 'same-origin', headers: { accept: 'application/json' } })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const data = await res.json()
      if (data && data.error) throw new Error(data.message || data.error)
      return data
    }

    /* ------------------------------------------- shared per-session summaries */
    const sessionCache = new Map()
    function sessionEntry(id) {
      let e = sessionCache.get(id)
      if (!e) { e = { listeners: new Set(), data: null, error: null, loading: false, at: 0, queued: false }; sessionCache.set(id, e) }
      return e
    }
    function notifyEntry(e) { for (const l of Array.from(e.listeners)) { try { l() } catch {} } }
    function ensureSession(id, force) {
      if (!id) return
      const e = sessionEntry(id)
      if (e.loading) { if (force) e.queued = true; return }
      const staleRunning = !!(e.data && Array.isArray(e.data.turns) && e.data.turns.some((turn) => turn.endKind === null))
      if (!force && e.data && !e.error && !staleRunning && Date.now() - e.at < 15000) return
      e.loading = true
      if (force) e.error = null
      notifyEntry(e)
      fetchJson('/session', { id }).then((data) => { e.data = data; e.at = Date.now(); e.error = null }).catch((err) => { e.error = err.message || String(err) }).finally(() => {
        e.loading = false
        notifyEntry(e)
        if (e.queued) { e.queued = false; ensureSession(id, true) }
      })
    }
    function useSessionRecord(id) {
      const [state, setState] = useState(() => {
        const e = id ? sessionEntry(id) : null
        return e ? { data: e.data, error: e.error, loading: e.loading } : { data: null, error: null, loading: false }
      })
      useEffect(() => {
        if (!id) return undefined
        const e = sessionEntry(id)
        const update = () => setState({ data: e.data, error: e.error, loading: e.loading })
        update()
        e.listeners.add(update)
        ensureSession(id, false)
        return () => { e.listeners.delete(update) }
      }, [id])
      const retry = useCallback(() => ensureSession(id, true), [id])
      return { ...state, retry }
    }

    /* ------------------------------------------------------------- child bits */
    function OutcomePill({ outcome }) {
      const o = OUTCOME[outcome] || OUTCOME.unverified
      return h('span', { className: 'dshsr-pill outcome-' + o.cls }, o.text)
    }

    function ErrorBox({ message, onRetry }) {
      return h('div', { className: 'dshsr-error', role: 'alert' },
        h('span', null, '读取失败：' + message),
        onRetry ? h('button', { type: 'button', className: 'dshsr-btn', onClick: onRetry }, T.retry) : null)
    }

    function EmptyNote({ children }) { return h('div', { className: 'dshsr-empty' }, children) }

    /* ------------------------------------------------------------- turn drawer */
    function TurnDetailDrawer({ sessionId, turn, onClose, onOpenSkill }) {
      const { data, error, loading, retry } = useSessionRecord(sessionId)
      const ref = useRef(null)
      useEffect(() => {
        const onKey = (ev) => { if (ev.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose])
      useEffect(() => { if (ref.current) ref.current.focus() }, [sessionId, turn])

      const t = data && data.turns ? data.turns.find((x) => x.turn === turn) : null
      const body = []
      if (error) body.push(h(ErrorBox, { key: 'err', message: error, onRetry: retry }))
      else if (loading && !data) body.push(h('div', { key: 'load', className: 'dshsr-loading' }, '正在读这次会话的记录…'))
      else if (!t) body.push(h(EmptyNote, { key: 'none' }, '没有找到这一轮的记录。它可能还在进行，或记录只保留了部分。'))

      if (t) {
        const skillsN = t.skills.length
        const manual = t.skills.filter((s) => s.via === 'manual').length
        body.push(h('section', { key: 'summary', className: 'dshsr-hero' + (t.outcome === 'failed' ? ' fail' : skillsN === 0 ? ' quiet' : '') },
          h('div', { className: 'dshsr-hero-n' },
            h('b', null, String(skillsN)),
            h('span', null, skillsN === 0 ? ' 次 skill 调用' : ' 个 skill')),
          h('div', { className: 'dshsr-hero-pills' },
            h('span', { className: 'dshsr-hpill' }, '自动 ' + (skillsN - manual)),
            h('span', { className: 'dshsr-hpill' }, '手动 ' + manual),
            h('span', { className: 'dshsr-hpill' }, '会话 ' + (data.title || '未命名')),
          ),
          h('p', { className: 'dshsr-hero-note' }, '时间 ' + fmtClock(t.startAt) + ' — ' + (t.endAt ? fmtClock(t.endAt) : '进行中'))
        ))

        body.push(h('section', { key: 'user', className: 'dshsr-sec' },
          h('div', { className: 'dshsr-sec-label' }, t.userText ? '你的消息' : '这一轮由什么触发'),
          t.userText
            ? h('blockquote', { className: 'dshsr-quote' }, t.userText)
            : h('div', { className: 'dshsr-dim dshsr-small' }, '这一轮没有你的消息' + (t.triggerKind ? '，由 ' + t.triggerKind + ' 触发（例如目标续跑、系统提醒或后台任务）。' : '。'))
        ))

        if (skillsN === 0) {
          body.push(h(EmptyNote, { key: 'no-skill' }, '这一轮没有调用 skill。记录只能说明没有看到 skill 调用，不能说明是 description 没匹配到，还是模型选择了不用。'))
        }

        for (const s of t.skills) {
          body.push(h('section', { key: 'skill-' + s.callId, className: 'dshsr-sec dshsr-skillsec' },
            h('div', { className: 'dshsr-sec-label' }, '看了哪个 skill'),
            h('h3', { className: 'dshsr-sname' },
              h('button', { type: 'button', className: 'dshsr-linkbig', onClick: () => onOpenSkill(s.name) }, s.name),
              h('span', { className: 'dshsr-pill ' + (s.via === 'manual' ? 'manual' : 'auto') }, s.via === 'manual' ? '手动' : '自动（推断）'),
              h('span', { className: 'dshsr-mono dim' }, fmtClock(s.at)),
            ),
            s.via === 'manual'
              ? h('div', { className: 'dshsr-evidence' },
                  '手动：',
                  s.quote
                    ? h(React.Fragment, null, '你在消息里写了 ', h('code', null, '/' + s.name), h('span', { className: 'dshsr-evidence-q' }, ' — “' + s.quote + '”'))
                    : '记录里有 skill-invocation 注入（' + s.name + '），但没有找到你写的那条 /name 原话。')
              : h('div', { className: 'dshsr-evidence' },
                '自动（推断）：没有发现你手写 /name，或 skill-invocation 注入。为什么选它，记录里没有；下面只是这个 skill 的 description 当前值，不是调用当时的目录快照：',
                s.description ? h('p', { className: 'dshsr-evidence-q', style: { margin: '3px 0 0' } }, '“' + s.description.slice(0, 260) + (s.description.length > 260 ? '…' : '') + '”') : h('span', null, '（这个 skill 现在已经不在目录里，拿不到当前 description）'),
              ),
            h('div', { className: 'dshsr-loaded' },
              s.loaded
                ? h(React.Fragment, null,
                  h('div', null,
                    s.loaded.baseDir
                      ? h(React.Fragment, null, h('code', null, displayPath(s.loaded.baseDir) + '/SKILL.md'), ' · ')
                      : h('span', { className: 'dshsr-dim' }, '这个 skill 由 provider 管理，没有本地文件路径 · '),
                    s.loaded.lines + ' 行 · ' + s.loaded.chars.toLocaleString() + ' 字符'),
                  h('div', { className: 'dshsr-dim' }, '这是这次调用读入的正文。description 之前已经在上下文里，正文只有选中后才读。'))
                : h('span', { className: 'dshsr-dim' }, s.resultSeen ? '工具结果里没有解析到 SKILL.md 的元数据。' : '没有看到这个 skill 调用的工具结果。记录可能只保留了一部分。'),
              s.resultError ? h('div', { className: 'dshsr-bad' }, '这次 skill 调用本身返回了错误。') : null,
            )
          ))
        }

        const afterActions = (t.actions || []).filter((a) => a.afterSkill)
        if (skillsN > 0) {
          body.push(h('section', { key: 'after', className: 'dshsr-sec' },
            h('div', { className: 'dshsr-sec-label' }, '同一轮随后发生了什么'),
            h('div', { className: 'dshsr-dim', style: { marginBottom: 6 } }, '只是时间顺序，不证明这些动作是 skill 导致的。'),
            afterActions.length === 0
              ? h('div', { className: 'dshsr-dim' }, '没有记录到随后的工具动作。')
              : h('ul', { className: 'dshsr-acts' + (afterActions.length > 6 ? ' scroll' : '') },
                afterActions.map((a, i) => h('li', { key: i },
                  h('span', { className: 'dshsr-act-kind' }, actionKind(a.kind)),
                  h('span', { className: 'dshsr-mono' }, a.kind === 'bash' ? a.target : (a.target || a.name)),
                  a.kind === 'bash' && a.ok === false ? h('span', { className: 'dshsr-bad', style: { marginLeft: 6 } }, '失败') : null
                )),
                afterActions.length > 6 ? h('li', { className: 'dshsr-dim' }, '共 ' + afterActions.length + ' 步 · 可滚动') : null
              )
          ))
        }

        body.push(h('section', { key: 'checks', className: 'dshsr-sec dshsr-outcome' },
          h('div', { className: 'dshsr-sec-label' }, '结果'),
          h('div', { className: 'dshsr-outcome-head' },
            h(OutcomePill, { outcome: t.outcome }),
            h('span', { className: 'dshsr-dim' }, outcomeNote(t))),
          (t.checks || []).length > 0
            ? h('ul', { className: 'dshsr-checks' }, t.checks.slice(-6).map((c, i) => h('li', { key: i, className: c.ok ? 'ok' : 'bad' },
              h('span', { className: 'dshsr-mark' }, c.ok ? '✓' : '×'),
              h('span', { className: 'dshsr-mono' }, c.command),
              c.exit !== null && c.exit !== 0 ? h('span', { className: 'dshsr-dim' }, ' · exit ' + c.exit) : null,
              h('span', { className: 'dshsr-dim', style: { marginLeft: 'auto' } }, fmtClock(c.at))
            )))
            : null,
          t.hadFailures ? h('div', { className: 'dshsr-dim', style: { marginTop: 6 } }, '这一轮出现过工具错误或失败的命令；最后一次检查的结果见上。') : null,
          h('p', { className: 'dshsr-note' }, '这些只是会话里记录到的命令和执行结果，不代表任务本身“做对了”。最后对不对由你确认。'),
        ))
      }

      return h('div', { className: 'dshsr-overlay', role: 'presentation', onMouseDown: (ev) => { if (ev.target === ev.currentTarget) onClose() } },
        h('aside', { className: 'dshsr-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': '本次 Skill 台账', tabIndex: -1, ref },
          h('div', { className: 'dshsr-drawer-head' },
            h('div', null,
              h('div', { className: 'dshsr-eyebrow' }, 'SKILL 台账 · 本次使用'),
              h('h2', { className: 'dshsr-drawer-title' }, data && data.title ? data.title : '本次记录')
            ),
            h('button', { type: 'button', className: 'dshsr-close', onClick: onClose, 'aria-label': '关闭' }, '×')
          ),
          h('div', { className: 'dshsr-drawer-body' }, body)
        )
      )
    }

    function actionKind(k) {
      return { read: '读', image: '看', write: '写', bash: '跑', search: '搜', tool: '工具' }[k] || k
    }
    function outcomeNote(t) {
      if (t.outcome === 'not-used') return '这一轮没有记录到 skill 调用（不代表没有沿用之前载入的 skill；直接读 SKILL.md 也不计为调用）' + (t.hadFailures ? '；但这一轮有工具错误或检查失败' : '') + (t.abnormalEnd ? '；而且这一轮没有正常结束（' + (t.endKind || '未知') + '）' : '')
      if (t.outcome === 'running') return '这一轮还没有写入 turn/end（可能仍在进行，或记录未收尾），尚无最终结果'
      if (t.outcome === 'incomplete') return '这一轮没有正常结束（' + (t.endKind || '未知') + '）'
      if (t.outcome === 'unverified') return '没有记录到可当证据的检查命令'
      if (t.outcome === 'failed') return '最后一次记录到的检查命令没有通过'
      return '最后一次记录到的检查命令通过' + (t.hadFailures ? '（之前有失败）' : '')
    }

    /* ------------------------------------------------------------- turn chip */
    function SkillRecordChip(props) {
      const sessionId = props.sessionId
      // The owner currency is the resolved TurnLocation object; the numeric turn id is `.turn`.
      const turn = props.turn && typeof props.turn === 'object' ? props.turn.turn : props.turn
      const { data, error, loading, retry } = useSessionRecord(sessionId)
      const [open, setOpen] = useState(false)
      const rec = !error && data && data.turns ? data.turns.find((x) => x.turn === turn) : null
      const skills = rec ? rec.skills : []
      const names = skills.map((s) => s.name)
      const manual = skills.filter((s) => s.via === 'manual').length
      let label = 'Skill 台账'
      let tail = ''
      let cls = 'dshsr-chip'
      if (error) { tail = '读取失败'; cls += ' bad' }
      else if (!rec) { tail = loading ? '…' : '没有这一轮的记录'; cls += ' quiet' }
      else if (skills.length === 0) { tail = '本轮未记录到 skill 调用'; cls += ' quiet' }
      else {
        tail = names.join('、')
        const o = OUTCOME[rec.outcome] || OUTCOME.unverified
        if (o.cls === 'bad') cls += ' bad'
        else if (o.cls === 'warn') cls += ' warn'
      }
      return h(React.Fragment, null,
        h('style', null, CSS),
        h('button', {
          type: 'button', className: cls, title: '打开这一轮的 Skill 台账', onClick: () => { if (error) retry(); else setOpen(true) },
        },
        h('span', { className: 'dshsr-chip-ico', 'aria-hidden': true }, '▤'),
        h('span', { className: 'dshsr-chip-label' }, label),
        tail ? h('span', { className: 'dshsr-chip-sep' }, '·') : null,
        tail ? h('span', { className: 'dshsr-chip-tail' }, tail) : null,
        skills.length > 0 ? h('span', { className: 'dshsr-chip-mode' }, manual > 0 && manual === skills.length ? '手动' : manual > 0 ? '自动 ' + (skills.length - manual) + ' / 手动 ' + manual : '自动·推断') : null,
        rec && rec.outcome === 'failed' ? h('span', { className: 'dshsr-chip-x' }, '检查未通过') : null,
        turnStillRunning(rec) ? h('span', { className: 'dshsr-chip-mode' }, '进行中') : null,
        h('span', { className: 'dshsr-chip-chev', 'aria-hidden': true }, '↗')),
        open ? h(TurnDetailDrawer, { sessionId, turn, onClose: () => setOpen(false), onOpenSkill: (name) => { setOpen(false); if (props.onOpenSkill) props.onOpenSkill(name) } }) : null
      )
    }


    function V4TurnDetailDrawer({ sessionId, turn, onClose, onOpenSkill, refreshToken }) {
      const { data, error, loading, retry } = useSessionRecord(sessionId)
      const t = data && data.turns ? data.turns.find((x) => x.turn === turn) : null
      const livePolling = refreshToken !== undefined && (!t || turnStillRunning(t))
      const ref = useRef(null)
      const onCloseRef = useRef(onClose)
      onCloseRef.current = onClose
      useEffect(() => { if (refreshToken !== undefined) retry() }, [refreshToken, retry])
      useEffect(() => {
        if (!livePolling) return undefined
        const timer = setInterval(() => retry(), 2000)
        return () => clearInterval(timer)
      }, [livePolling, retry])
      useEffect(() => {
        const node = ref.current
        const previous = document.activeElement
        const focusables = () => (node
          ? Array.from(node.querySelectorAll('button:not([disabled]), a[href], summary, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter((el) => el.getClientRects().length > 0)
          : [])
        const onKey = (ev) => {
          if (ev.key === 'Escape') { ev.preventDefault(); onCloseRef.current(); return }
          if (ev.key !== 'Tab') return
          const items = focusables()
          if (!items.length) { ev.preventDefault(); if (node) node.focus(); return }
          const first = items[0]
          const last = items[items.length - 1]
          if (!node || !node.contains(document.activeElement)) { ev.preventDefault(); first.focus(); return }
          if (document.activeElement === node) { ev.preventDefault(); (ev.shiftKey ? last : first).focus(); return }
          if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus() }
          else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus() }
        }
        window.addEventListener('keydown', onKey)
        if (node) node.focus()
        return () => {
          window.removeEventListener('keydown', onKey)
          const focusIfVisible = (el) => {
            if (!el || !el.isConnected || typeof el.focus !== 'function' || el.getClientRects().length === 0) return false
            el.focus()
            return document.activeElement === el
          }
          if (focusIfVisible(previous)) return
          const tryFallback = () => {
            const chips = Array.from(document.querySelectorAll('[title="打开这一轮的 Skill 台账"]'))
              .filter((el) => el.getClientRects().length > 0)
            for (let i = chips.length - 1; i >= 0; i -= 1) if (focusIfVisible(chips[i])) return true
            return focusIfVisible(document.querySelector('.v4-root .back'))
          }
          if (tryFallback()) return
          let tries = 0
          const timer = window.setInterval(() => {
            tries += 1
            if (document.activeElement && document.activeElement !== document.body && document.activeElement !== document.documentElement) {
              window.clearInterval(timer)
              return
            }
            if (tryFallback() || tries >= 20) window.clearInterval(timer)
          }, 50)
        }
      }, [sessionId, turn])
      const title = data && data.title ? data.title : '本次记录'

      let content = null
      if (error) content = h(ErrorBox, { message: error, onRetry: retry })
      else if (loading && !data) content = h('div', { className: 'dshsr-loading' }, '正在读这次会话的记录…')
      else if (!t) content = h(EmptyNote, null, '没有找到这一轮的记录。它可能还在进行，或记录只保留了部分。')
      else {
        const skillsN = t.skills.length
        const manual = t.skills.filter((s) => s.via === 'manual').length
        const o = OUTCOME[t.outcome] || OUTCOME.unverified
        const parts = []
        parts.push(h('section', { key: 'summary', className: 'v4d-summary' + (t.outcome === 'failed' ? ' fail' : skillsN === 0 ? ' quiet' : '') },
          h('div', { className: 'v4d-summary-row' },
            h('span', { className: 'v4d-count' }, String(skillsN)),
            h('span', { className: 'v4d-countunit' }, skillsN === 0 ? '次 skill 调用' : '个 skill'),
            h('span', { className: 'v4d-overphase' }, '本轮 · ' + (turnStillRunning(t) ? '进行中' : '已结束'))),
          h('div', { className: 'v4d-summary-pills' },
            h('span', null, '自动 ' + (skillsN - manual)),
            h('span', null, '手动 ' + manual)),
          h('p', { className: 'v4d-summary-note' }, skillsN === 0
            ? '本轮未记录到 skill 调用。'
            : '本轮记录到的 skill 载入，按调用顺序列出。')
        ))
        parts.push(h('section', { key: 'user', className: 'v4d-section' },
          h('div', { className: 'v4d-label' }, t.userText ? '你的消息' : '这一轮由什么触发'),
          t.userText
            ? h('p', { className: 'v4d-quote' }, '「' + t.userText + '」')
            : h('p', { className: 'v4d-text' }, '这一轮没有你的消息' + (t.triggerKind ? '，由 ' + t.triggerKind + ' 触发（例如目标续跑、系统提醒或后台任务）。' : '。'))
        ))
        if (skillsN === 0) {
          parts.push(h('div', { key: 'no-skill', className: 'v4d-empty' }, '本轮未记录到 skill 调用。记录只能说明没有看到 skill 调用，不能说明是 description 没匹配到，还是模型选择了不用；也不代表没有沿用之前载入的 skill。'))
        }
        if (skillsN > 0) {
          parts.push(h('section', { key: 'skills', className: 'v4d-section' },
            h('div', { className: 'v4d-sectionhead' },
              h('span', { className: 'v4d-label' }, '本轮载入的 skill'),
              h('span', { className: 'v4d-skillmeta' }, skillsN + ' 个 · 按调用顺序')),
            h('div', { className: 'v4d-skilllist' }, t.skills.map((s) => h('article', { key: 'skill-' + s.callId, className: 'v4d-skill' },
              h('div', { className: 'v4d-skillhead' },
                h('button', { type: 'button', className: 'v4d-skillname', onClick: () => onOpenSkill(s.name) }, s.name),
                h('span', { className: 'v4d-mode' }, s.via === 'manual' ? '手动' : '自动·推断'),
                h('span', { className: 'v4d-time' }, fmtClock(s.at))),
              h('div', { className: 'v4d-loadedline' }, s.loaded
                ? '读入 SKILL.md · ' + s.loaded.lines + ' 行 · ' + s.loaded.chars.toLocaleString() + ' 字符'
                : (s.resultSeen ? '没有解析到 SKILL.md 元数据' : '没有看到这个 skill 调用的工具结果')),
              h('details', { className: 'v4d-more' },
                h('summary', { className: 'v4d-more-sum' }, '选择依据与载入信息'),
                h('div', { className: 'v4d-more-body' },
                  s.via === 'manual'
                    ? h('p', { className: 'v4d-text' }, '手动：', s.quote ? h(React.Fragment, null, '你在消息里写了 ', h('code', null, '/' + s.name), ' — “' + s.quote + '”') : '记录里有 skill-invocation 注入（' + s.name + '），但没有找到你写的那条 /name 原话。')
                    : h(React.Fragment, null,
                        h('p', { className: 'v4d-text' }, '自动（推断）：没有发现你手写 /name，或 skill-invocation 注入。为什么选它，记录里没有。下面是 description 当前值，不是调用当时的目录快照：'),
                        s.description ? h('p', { className: 'v4d-desc' }, '“' + s.description.slice(0, 260) + (s.description.length > 260 ? '…' : '') + '”') : h('span', { className: 'v4d-text' }, '（这个 skill 现在已经不在目录里，拿不到当前 description）')
                      ),
                  h('div', { className: 'v4d-loadedbody' },
                    s.loaded
                      ? h(React.Fragment, null,
                          h('div', null,
                            s.loaded.baseDir
                              ? h(React.Fragment, null, h('code', null, displayPath(s.loaded.baseDir) + '/SKILL.md'), ' · ')
                              : h('span', null, '这个 skill 由 provider 管理，没有本地文件路径 · '),
                            s.loaded.lines + ' 行 · ' + s.loaded.chars.toLocaleString() + ' 字符'),
                          h('div', { className: 'v4d-small' }, '这是这次调用读入的正文。description 之前已经在上下文里，正文只有选中后才读。'))
                      : h('span', null, s.resultSeen ? '工具结果里没有解析到 SKILL.md 的元数据。' : '没有看到这个 skill 调用的工具结果。记录可能只保留了一部分。'),
                    s.resultError ? h('div', { className: 'v4d-bad' }, '这次 skill 调用本身返回了错误。') : null
                  )
                )
              )
            )))
          ))
        }
        const afterActions = (t.actions || []).filter((a) => a.afterSkill)
        if (skillsN > 0) {
          parts.push(h('details', { key: 'after', className: 'v4d-more v4d-after' },
            h('summary', { className: 'v4d-after-summary' },
              h('span', null, '同一轮随后发生了什么'),
              h('span', { className: 'v4d-aftercount' }, afterActions.length ? afterActions.length + ' 步' : '没有记录')),
            h('p', { className: 'v4d-note' }, '只是时间顺序，不证明这些动作是 skill 导致的。'),
            afterActions.length === 0
              ? h('p', { className: 'v4d-note' }, '没有记录到随后的工具动作。')
              : h('ul', { className: 'v4d-acts' }, afterActions.map((a, i) => h('li', { key: i },
                  h('span', { className: 'v4d-actkind' }, actionKind(a.kind)),
                  h('span', { className: 'v4d-acttext', title: a.kind === 'bash' && a.command ? a.command : undefined }, a.kind === 'bash' ? a.target : (a.target || a.name)),
                  a.kind === 'bash' && a.ok === false ? h('span', { className: 'v4d-bad' }, '失败') : null
                )))
          ))
        }
        const checks = t.checks || []
        parts.push(h('section', { key: 'outcome', className: 'v4d-outcome' + (t.outcome === 'failed' ? ' fail' : t.outcome === 'incomplete' ? ' warn' : '') },
          h('div', { className: 'v4d-outhead' }, h('span', { className: 'v4d-label' }, '结果'), h('span', { className: 'v4d-verdict ' + o.cls }, o.text)),
          h('p', { className: 'v4d-note' }, outcomeNote(t)),
          checks.length > 0 ? h('details', { className: 'v4d-more v4d-checkfold' },
            h('summary', { className: 'v4d-more-sum' }, checks.length > 6 ? '检查命令 · 最近 6 条 / 共 ' + checks.length + ' 条' : '检查命令 · ' + checks.length + ' 条'),
            h('ul', { className: 'v4d-checks' }, checks.slice(-6).map((c, i) => h('li', { key: i, className: c.ok ? 'ok' : 'bad' },
              h('span', { className: 'v4d-checkmark' }, c.ok ? '✓' : '×'),
              h('span', { className: 'v4d-checkcmd' }, c.command + (c.exit !== null && c.exit !== 0 ? ' · exit ' + c.exit : '')),
              h('span', { className: 'v4d-checktime' }, fmtClock(c.at))
            ))) ) : null,
          t.hadFailures ? h('p', { className: 'v4d-warn' }, '这一轮出现过工具错误或失败的命令；最后一次检查的结果见上。') : null,
          h('p', { className: 'v4d-footnote' }, '这些只是会话里记录到的命令和执行结果，不代表任务本身“做对了”。最后对不对由你确认。')
        ))
        content = h('div', { className: 'v4d-body' }, parts)
      }

      return h('div', { className: 'dshsr-overlay v4-root', role: 'presentation', onMouseDown: (ev) => { if (ev.target === ev.currentTarget) onClose() } },
        h('style', null, CSS + CSS4 + CSS5),
        h('aside', { className: 'drawer v4d', role: 'dialog', 'aria-modal': 'true', 'aria-label': '本次 Skill 台账', tabIndex: -1, ref },
          h('div', { className: 'v4d-head' },
            h('div', null,
              h('div', { className: 'v4d-eyebrow' }, 'SKILL 台账 · 本轮详情'),
              h('h2', { className: 'v4d-title' }, title),
              h('div', { className: 'v4d-sub' }, t ? fmtTime(t.startAt) + ' · 你发的原话与可核对记录' : '你发的原话与可核对记录')
            ),
            h('button', { type: 'button', className: 'dshsr-close v4d-close', onClick: onClose, 'aria-label': '关闭' }, '×')
          ),
          content
        )
      )
    }

    function V4SkillRecordChip(props) {
      const sessionId = props.sessionId
      const turn = props.turn && typeof props.turn === 'object' ? props.turn.turn : props.turn
      const { data, error, loading, retry } = useSessionRecord(sessionId)
      const sessionRunning = props.useSession ? props.useSession((snapshot) => snapshot.running) : null
      const [open, setOpen] = useState(false)
      const rec = !error && data && data.turns ? data.turns.find((x) => x.turn === turn) : null
      const skills = rec ? rec.skills : []
      const missingRetry = useRef('')
      const lastRunning = useRef(sessionRunning)
      useEffect(() => {
        const wasRunning = lastRunning.current
        lastRunning.current = sessionRunning
        if (wasRunning === true && sessionRunning === false && (!rec || turnStillRunning(rec))) retry()
      }, [sessionRunning, rec, retry])
      useEffect(() => {
        if (rec || loading || turn === undefined) return undefined
        const key = sessionId + ':' + turn
        if (missingRetry.current === key) return undefined
        const timer = setTimeout(() => { missingRetry.current = key; retry() }, 0)
        return () => clearTimeout(timer)
      }, [rec, loading, retry, sessionId, turn])
      const manual = skills.filter((s) => s.via === 'manual').length
      const loadedN = skills.filter((s) => s.loaded).length
      let tail = ''
      let stateCls = ''
      if (error) { tail = '读取失败'; stateCls = ' bad' }
      else if (!rec) { tail = loading ? '…' : '没有这一轮的记录'; stateCls = ' quiet' }
      else if (skills.length === 0) { tail = '本轮未记录到 skill 调用'; stateCls = ' quiet' }
      else {
        if (rec.outcome === 'failed' || rec.outcome === 'incomplete') stateCls = ' alert'
      }
      const o = rec ? (OUTCOME[rec.outcome] || OUTCOME.unverified) : null
      const showOut = rec && skills.length > 0 && (rec.outcome === 'failed' || rec.outcome === 'incomplete')
      const phase = rec ? ('本轮 · ' + (turnStillRunning(rec) ? '进行中' : '已结束')) : ''
      const modeText = manual > 0 && manual === skills.length ? '手动' : manual > 0 ? '自动 ' + (skills.length - manual) + ' / 手动 ' + manual : '自动·推断'
      return h(React.Fragment, null,
        h('style', null, CSS + CSS4 + CSS5),
        h('span', { className: 'v4-root chipwrap' },
          h('button', {
            type: 'button', className: 'chip' + stateCls, title: '打开这一轮的 Skill 台账', style: { marginRight: 'auto' }, onClick: () => { if (error) retry(); else setOpen(true) },
          },
            h('span', { className: 'ci', 'aria-hidden': true }, '▤'),
            h('b', null, 'Skill 台账'),
            phase ? h('span', { className: 'phase' + (turnStillRunning(rec) ? ' live' : '') },
              turnStillRunning(rec) ? h('i', { className: 'dot', 'aria-hidden': true }) : null, phase) : null,
            tail || skills.length > 0 ? h('span', { className: 'chipdot', 'aria-hidden': true }, '·') : null,
            skills.length > 0
              ? h('span', { className: 'chipnames' }, skills.map((s, i) => h('span', { key: s.name, className: 'chipname' }, s.name + (i < skills.length - 1 ? '、' : ''))))
              : tail ? h('span', { className: 'cn' }, tail) : null,
            skills.length > 0 && loadedN > 0 ? h('span', { className: 'ccount' }, '已载入 ' + loadedN + ' 个') : null,
            skills.length > 0 ? h('span', { className: 'cmode' }, modeText) : null,
            showOut ? h('span', { className: 'cout ' + (o.cls === 'bad' ? 'bad' : o.cls === 'warn' ? 'warn' : o.cls === 'idle' ? 'idle' : '') }, o.text) : null,
            h('span', { className: 'chiparrow', 'aria-hidden': true }, '↗')
          )
        ),
        open ? h(V4TurnDetailDrawer, { sessionId, turn, onClose: () => setOpen(false), onOpenSkill: (name) => { setOpen(false); if (props.onOpenSkill) props.onOpenSkill(name) } }) : null
      )
    }

    function LiveSkillDock(props) {
      const live = props.useProjection('skillRecordLive')
      const running = props.useSession ? props.useSession((snapshot) => snapshot.running) : false
      const [liveTurn, setLiveTurn] = useState(null)
      const liveOpen = liveTurn !== null
      useEffect(() => {
        if (liveTurn !== null && (!live || live.turn !== liveTurn || !Array.isArray(live.skills))) setLiveTurn(null)
      }, [live, liveTurn])
      if (!live || !Array.isArray(live.skills)) return null
      if (!running && !liveOpen) return null
      const rows = live.skills
      const t = props.t || ((key) => DICT.zh[key] || key)
      const labels = { loading: t('liveLoading'), loaded: t('liveLoaded'), error: t('liveFailed') }
      const counts = { loading: 0, loaded: 0, error: 0 }
      for (const row of rows) counts[row.status] = (counts[row.status] || 0) + 1
      const canOpen = running && rows.length > 0 && !!props.sessionId && typeof live.turn === 'number'
      const liveStamp = rows.map((row) => row.name + ':' + row.status + ':' + (row.via || '')).join('|') + '@' + live.turn
      const modeText = (() => {
        const m = rows.filter((row) => row.via === 'manual').length
        return m > 0 && m === rows.length ? t('liveManual') : m > 0 ? t('liveAuto') + ' ' + (rows.length - m) + ' / ' + t('liveManual') + ' ' + m : t('liveAuto')
      })()
      const statusText = rows.length === 0 ? '' : t('liveTitle') + ' ' + t('liveTurn') + '：' + rows.map((row) => row.name + (row.status === 'loaded' ? '' : ' ' + (labels[row.status] || row.status))).join('、') + (counts.loaded > 0 ? '；' + labels.loaded + ' ' + counts.loaded + ' ' + t('liveCountUnit') : '') + '；' + modeText
      const barProps = canOpen
        ? { type: 'button', className: 'dshsr-livebar', onClick: () => setLiveTurn(live.turn), 'aria-haspopup': 'dialog', 'aria-expanded': liveOpen, title: t('liveHint') }
        : { className: 'dshsr-livebar', title: t('liveHint') }
      return h(React.Fragment, null,
        h('style', null, CSS_LIVE),
        running ? h('div', { className: 'dshsr-livedock' + (rows.length === 0 ? ' dshsr-live-empty' : '') },
          h(canOpen ? 'button' : 'div', barProps,
            rows.length === 0 ? null : h(React.Fragment, null,
              h('span', { className: 'dshsr-livehead' },
                h('span', { className: 'dshsr-liveglyph', 'aria-hidden': true }, '▤'),
                t('liveTitle'),
                h('span', { className: 'dshsr-livephase' }, h('i', { className: 'dshsr-livephase-dot', 'aria-hidden': true }), t('liveTurn'))
              ),
              h('span', { className: 'dshsr-livedivider', 'aria-hidden': true }, '·'),
              h('div', { className: 'dshsr-livelist' },
                rows.map((row) => {
                  const stateText = row.status === 'loaded' ? '' : (labels[row.status] || row.status || labels.loading)
                  return h('span', { key: row.name, className: 'dshsr-liveitem ' + (row.status || 'loading'), title: row.name + (stateText ? ' · ' + stateText : ''), 'aria-label': row.name + (stateText ? ' ' + stateText : '') },
                    h('b', { className: 'dshsr-livename' }, row.name),
                    stateText ? h('span', { className: 'dshsr-livestate' }, stateText) : null
                  )
                })
              ),
              counts.loaded > 0 ? h('span', { className: 'dshsr-livecount' }, labels.loaded + ' ' + counts.loaded + ' ' + t('liveCountUnit')) : null,
              h('span', { className: 'dshsr-livemode' }, modeText),
              h('span', { className: 'dshsr-livearrow', 'aria-hidden': true }, '↗')
            )
          ),
          h('span', { className: 'dshsr-live-sr', role: 'status', 'aria-live': 'polite', 'aria-atomic': true }, statusText)
        ) : null,
        liveOpen && props.sessionId && live.turn === liveTurn ? ReactDOM.createPortal(h(V4TurnDetailDrawer, { sessionId: props.sessionId, turn: liveTurn, onClose: () => setLiveTurn(null), onOpenSkill: (name) => { setLiveTurn(null); if (props.onOpenSkill) props.onOpenSkill(name) }, refreshToken: liveStamp }), document.body) : null
      )
    }

    /* ------------------------------------------------------------ skill detail */
    function SkillDetail({ skill, catalog, usage, usageErr, onBack, onOpenRecent }) {
      const [content, setContent] = useState(null)
      const [contentErr, setContentErr] = useState(null)
      useEffect(() => {
        let live = true
        setContent(null); setContentErr(null)
        fetchJson('/skill-content', { name: skill.name })
          .then((d) => { if (live) setContent(d) })
          .catch((e) => { if (live) setContentErr(e.message || String(e)) })
        return () => { live = false }
      }, [skill.name])
      const sum = catalog && catalog.summary ? catalog.summary : { counts: {}, bySource: {} }
      const count = usage && usage.top ? usage.top.find((x) => x.name === skill.name) : null
      const recent = usage && usage.recent ? usage.recent.find((x) => x.skill === skill.name) : null
      const invocation = (skill.invocation.modelInvocable ? '可自动调用：模型可按 description 选中它' : '模型不会自动选它') + ' · ' + (skill.invocation.userInvocable ? '也可以用 /' + skill.name + ' 手动叫' : '也不能手动 /' + skill.name + ' 调用')
      return h('div', { className: 'dshsr-detail' },
        h('button', { type: 'button', className: 'dshsr-btn', onClick: onBack }, T.back),
        h('div', { className: 'dshsr-detail-hero' },
          h('h2', { className: 'dshsr-detail-name' }, skill.name),
          skill.curated && skill.summary ? h('p', { className: 'dshsr-detail-summary' }, skill.summary) : null,
          h('p', { className: 'dshsr-detail-desc' }, skill.description || '（没有 description）'),
          h('div', { className: 'dshsr-detail-pills' },
            h('span', { className: 'dshsr-pill ' + (skill.invocation.modelInvocable ? 'ok' : 'manual') }, skill.invocation.modelInvocable ? '可自动调用' : '仅手动'),
            skill.groupLabel ? h('span', { className: 'dshsr-pill' }, skill.groupLabel) : null,
            skill.invocation.userInvocable ? h('span', { className: 'dshsr-pill' }, '可 /' + skill.name) : null,
            h('span', { className: 'dshsr-pill' }, skill.source || '未知来源'),
            h('span', { className: 'dshsr-pill' }, '来自 ' + skill.provider)
          )
        ),
        h('div', { className: 'dshsr-dgrid' },
          h('div', { className: 'dshsr-dcol' },
            h('section', { className: 'dshsr-card' },
              h('h3', { className: 'dshsr-cardtitle' }, '它从哪来'),
              h('dl', { className: 'dshsr-kv' },
                h('dt', null, '文件'), h('dd', null, h('code', null, skill.displayPath || '（虚拟 skill，没有本地文件）')),
                h('dt', null, '最后修改'), h('dd', null, skill.mtime ? fmtFull(skill.mtime) : '未知'),
                h('dt', null, '大小'), h('dd', null, skill.bytes ? skill.bytes.toLocaleString() + ' 字节 · ' + skill.lines + ' 行' : '未知（没有本地文件）'),
                h('dt', null, 'description'), h('dd', null, skill.descriptionChars + ' 字符'),
                h('dt', null, '目录来源'), h('dd', null, (skill.source || '未知') + ' · ' + (skill.provider || '未知 provider')),
                h('dt', null, '上游字段'), h('dd', null, '没有从文件里读到 repo / commit 字段')
              ),
              h('p', { className: 'dshsr-dim dshsr-small' }, '来源层与 provider 来自目录快照。“没有读到 repo / commit 字段”只说明本机没有这条上游信息，不等于不可信。')
            ),
            h('section', { className: 'dshsr-card', style: { marginTop: 12 } },
              h('h3', { className: 'dshsr-cardtitle' }, '占多少上下文'),
              h('div', { className: 'dshsr-costrow' },
                skill.invocation.modelInvocable
                  ? h('div', { className: 'dshsr-costcell' },
                      h('b', null, Math.min(skill.descriptionChars, sum.catalogDescriptionMax || 500) + ' 字符'),
                      h('span', null, '进入模型目录 · 每轮常驻 description（按最多 500 字符裁剪；原 ' + skill.descriptionChars + ' 字符；约 ' + approxTokens(Math.min(skill.descriptionChars, sum.catalogDescriptionMax || 500)) + ' tokens 粗估）'))
                  : h('div', { className: 'dshsr-costcell' },
                      h('b', null, '0 字符'),
                      h('span', null, '仅手动可用 · 不进入模型目录，不占每轮常驻 description')),
                h('div', { className: 'dshsr-costcell' },
                  skill.bytes
                    ? h(React.Fragment, null, h('b', null, skill.bytes.toLocaleString() + ' 字节'), h('span', null, 'SKILL.md 全文 · 只在被选中后读入'))
                    : h(React.Fragment, null, h('b', null, '未知'), h('span', null, 'provider 提供，没有本地文件可读；实际读入量看本次记录')))
              ),
              h('p', { className: 'dshsr-dim dshsr-small' }, (sum.counts.model || 0) + ' 个可自动的 skill，description 合计 ' + (sum.counts.modelDescChars || 0).toLocaleString() + ' 字符，约 ' + approxTokens(sum.counts.modelDescChars || 0).toLocaleString() + ' tokens（粗估；按每个最多 500 字符裁剪，仅手动不计入）。字符数是文件实测，token 按 4 字符 ≈ 1 token 粗估，不是账单。')
            )
          ),
          h('div', { className: 'dshsr-dcol' },
            h('section', { className: 'dshsr-card' },
              h('h3', { className: 'dshsr-cardtitle' }, '编写和调用规则'),
              h('p', { className: 'dshsr-detail-inv' }, invocation),
              h('p', { className: 'dshsr-dim dshsr-small' }, skill.invocation.userInvocable ? '在输入框写 /' + skill.name + ' 就是手动叫它。' : '这个 skill 不能被 /名字 手动调用。')
            ),
            h('section', { className: 'dshsr-card', style: { marginTop: 12 } },
              h('h3', { className: 'dshsr-cardtitle' }, '最近'),
              h('dl', { className: 'dshsr-kv' },
                h('dt', null, '近 ' + (usage ? usage.days : 7) + ' 天'), h('dd', null, count ? count.count + ' 次调用 · 最近 ' + fmtTime(count.lastAt) : usage ? '没有被调用过（仅近 7 天统计，不是全生命周期）' : usageErr ? '用量读取失败：' + usageErr : '还在读用量…'),
                h('dt', null, '其中'), h('dd', null, count ? '自动 ' + count.auto + ' · 手动 ' + count.manual : '—')
              ),
              recent ? h('button', { type: 'button', className: 'dshsr-btn', onClick: () => onOpenRecent(recent), style: { marginTop: 8 } }, '看最近一次记录 →') : null
            ),
            h('div', { className: 'dshsr-keep' },
              h('b', null, '决定要不要留：你来看这些'),
              h('ul', null,
                h('li', null, '用过：' + (count ? '近 ' + usage.days + ' 天 ' + count.count + ' 次' : usage ? '近 ' + usage.days + ' 天没有被调用过' : usageErr ? '用量读取失败' : '用量还没读到')),
                h('li', null, skill.invocation.modelInvocable ? '成本：每轮 ' + Math.min(skill.descriptionChars, sum.catalogDescriptionMax || 500) + ' 字符 description（≤500 裁剪）；全文 ' + (skill.bytes || 0).toLocaleString() + ' 字节' : '成本：仅手动可用，不进入模型目录、不占每轮常驻 description；全文 ' + (skill.bytes || 0).toLocaleString() + ' 字节'),
                h('li', null, '来源：看上面的文件和来源字段'),
                h('li', null, '这里没有“留 / 关”按钮。启停、修改 skill 仍由 DSH 做。')
              )
            )
          )
        ),
        h('section', { className: 'dshsr-card', style: { marginTop: 12 } },
          h('h3', { className: 'dshsr-cardtitle' }, 'SKILL.md 内容'),
          content
            ? (content.available
                ? h('pre', { className: 'dshsr-bodypre' }, content.content)
                : h('p', { className: 'dshsr-dim dshsr-small' }, '这个 skill 由 provider 管理，没有本地文件可读。'))
            : contentErr
              ? h('p', { className: 'dshsr-small dshsr-bad' }, '读取原文失败：' + contentErr)
              : h('div', { className: 'dshsr-dim dshsr-small' }, '正在读取 SKILL.md 全文…')
        )
      )
    }

    /* -------------------------------------------------------------- recent tab */
    function RecentTab({ usage, loading, error, onRetry, onOpenSkill, onOpenTurn }) {
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!usage) return h('div', { className: 'dshsr-loading' }, loading ? '正在统计近 7 天的使用…' : T.empty)
      const recent = usage.recent || []
      const top = usage.top || []
      const max = top.length ? top[0].count : 1
      return h('div', null,
        h('div', { className: 'dshsr-stats' },
          h('div', { className: 'dshsr-stat accent' }, h('b', null, usage.totalCalls.toLocaleString()), h('span', null, '次 skill 调用 · 近 ' + usage.days + ' 天')),
          h('div', { className: 'dshsr-stat' }, h('b', null, usage.usedCount), h('span', null, '个 skill 被调用过')),
          h('div', { className: 'dshsr-stat' }, h('b', null, usage.unusedCount), h('span', null, '个近 ' + usage.days + ' 天没被调用过（共 ' + usage.totalSkills + '）'))
        ),
        h('div', { className: 'dshsr-cols' },
          h('div', { className: 'dshsr-colmain' },
            h('h3', { className: 'dshsr-h3' }, '最近的记录', h('span', null, '点「打开记录」回到那一次')),
            recent.length === 0
              ? h(EmptyNote, null, '近 ' + usage.days + ' 天没有记录到 skill 调用。')
              : h('div', { className: 'dshsr-recentlist' }, recent.slice(0, 20).map((r, i) => h('div', { key: i, className: 'dshsr-recrow' },
                  h('span', { className: 'dshsr-rectime dshsr-mono' }, fmtTime(r.at)),
                  h('span', { className: 'dshsr-recmain' },
                    h('span', { className: 'dshsr-pill mini ' + (r.via === 'manual' ? 'manual' : 'auto') }, r.via === 'manual' ? '手动' : '自动·推断'),
                    h('button', { type: 'button', className: 'dshsr-link', onClick: () => onOpenSkill(r.skill) }, r.skill),
                    h('span', { className: 'dshsr-dim' }, r.sessionTitle),
                    h(OutcomePill, { outcome: r.outcome })),
                  h('button', { type: 'button', className: 'dshsr-link small', onClick: () => onOpenTurn(r.sessionId, r.turn) }, '打开记录 ↗')
                )))
          ),
          h('div', { className: 'dshsr-colside' },
            h('div', { className: 'dshsr-card' },
              h('h3', { className: 'dshsr-cardtitle' }, '被调用最多的'),
              h('div', { className: 'dshsr-toplist' }, top.slice(0, 30).map((x) => h('div', { key: x.name, className: 'dshsr-toprow' },
                h('button', { type: 'button', className: 'dshsr-link small', onClick: () => onOpenSkill(x.name) }, x.name),
                h('span', { className: 'dshsr-bar' }, h('i', { style: { width: Math.max(4, Math.round(100 * x.count / max)) + '%' } })),
                h('span', { className: 'dshsr-mono dshsr-dim' }, x.count)
              ))),
              h('p', { className: 'dshsr-dim dshsr-small' }, '次数只是调用次数，不是质量，也不说明它带来了好结果。')
            ),
            h('div', { className: 'dshsr-card', style: { marginTop: 12 } },
              h('h3', { className: 'dshsr-cardtitle' }, '近 ' + usage.days + ' 天没被调用过的 · ' + usage.unusedCount),
              h('div', { className: 'dshsr-chips' }, usage.unused.slice(0, 30).map((n) => h('button', { key: n, type: 'button', className: 'dshsr-chipname', onClick: () => onOpenSkill(n) }, n)),
                usage.unusedCount > 30 ? h('span', { className: 'dshsr-dim dshsr-small' }, '…还有 ' + (usage.unusedCount - 30) + ' 个') : null),
              h('p', { className: 'dshsr-dim dshsr-small' }, '没被调用过不代表坏掉了——可能是 description 没匹配到，也可能只是这段时间没碰到对的任务。')
            )
          )
        ),
        h('p', { className: 'dshsr-foot' }, '统计范围：' + (usage.cwd || '全部工作区') + ' · 近 ' + usage.days + ' 天创建的 ' + usage.candidateSessions + ' 个主会话（扫描 ' + usage.scannedSessions + ' 个）。子会话不计。' + (usage.failures && usage.failures.length ? ' 有 ' + usage.failures.length + ' 个会话读取失败。' : ''))
      )
    }

    /* -------------------------------------------------------------- capability */
    function tokenize(q) {
      const raw = String(q || '').toLowerCase().split(/[\s,，。.;；:：!！?？、"'“”‘’（）()\[\]【】<>《》]+/).filter(Boolean)
      const out = new Set()
      for (const t of raw) {
        if (t.length >= 2) out.add(t)
        const chars = Array.from(t)
        if (chars.length > 2 && /[\u4e00-\u9fff]/.test(t)) {
          for (let i = 0; i < chars.length - 1; i++) out.add(chars[i] + chars[i + 1])
        }
      }
      return Array.from(out).filter((t) => t.length >= 2)
    }
    function matchSkills(query, skills) {
      const tokens = tokenize(query)
      if (tokens.length === 0) return { tokens, hits: [] }
      const hits = []
      for (const s of skills) {
        const hay = (s.name + ' ' + s.description).toLowerCase()
        const matched = tokens.filter((t) => hay.includes(t))
        if (matched.length > 0) hits.push({ skill: s, matched, score: matched.length + (matched.some((t) => s.name.toLowerCase().includes(t)) ? 0.5 : 0) })
      }
      hits.sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name))
      return { tokens, hits }
    }

    function CapabilityTab({ catalog, loading, error, onRetry, onOpenSkill }) {
      const [query, setQuery] = useState('修一个 Next.js 页面刷新时会闪的 bug')
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!catalog) return h('div', { className: 'dshsr-loading' }, loading ? '正在读取 skill 目录…' : T.empty)
      const skills = catalog.skills || []
      const sum = catalog.summary || { counts: {} }
      const { tokens, hits } = matchSkills(query, skills)
      const matchedTokens = Array.from(new Set(hits.flatMap((h) => h.matched)))
      const manualOnly = skills.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable)
      return h('div', null,
        h('div', { className: 'dshsr-askbox' },
          h('label', { htmlFor: 'dshsr-cap-q', className: 'dshsr-asklabel' }, '我想交给它'),
          h('div', { className: 'dshsr-askrow' },
            h('input', { id: 'dshsr-cap-q', className: 'dshsr-input', value: query, placeholder: '写一件你想交给它的事，例如：修一个 Next.js 页面刷新时会闪的 bug', onChange: (ev) => setQuery(ev.target.value), autoComplete: 'off' }),
            h('button', { type: 'button', className: 'dshsr-btn main', onClick: () => setQuery(query.trim() || ' ') }, '看可能碰到谁')
          ),
          h('p', { className: 'dshsr-dim dshsr-small', style: { marginTop: 8 } }, '只按 description 的字面重合粗看（把输入拆成词，在 description 里找同样的词）。这是候选，不代表模型最后一定会选它；没命中也不等于它没有这个能力。')
        ),
        h('div', { className: 'dshsr-scopeline' },
          h('span', { className: 'dshsr-scope', title: '主页面没有绑定当前会话；范围来自一个有活动会话的目录' }, '活动会话范围 · ' + (catalog.cwdDisplay || '全局可见层')),
          h('span', { className: 'dshsr-scope', title: '主页面是全局入口，不随左侧选中的会话变化' }, '未绑定当前会话'),
          h('span', { className: 'dshsr-scope' }, '共 ' + sum.counts.total + ' 个'),
          h('span', { className: 'dshsr-scope' }, '可自动 ' + sum.counts.model + ' 个'),
          h('span', { className: 'dshsr-scope' }, '仅手动 ' + sum.counts.manual + ' 个'),
          catalog.complete ? null : h('span', { className: 'dshsr-scope warn' }, '部分 provider 还没返回完整目录')
        ),
        h('h3', { className: 'dshsr-h3' }, 'description 上有重合的：' + hits.length + ' 个', h('span', null, tokens.length ? (matchedTokens.length ? '实际匹配词：' + matchedTokens.join(' · ') : '这次没有任何词命中') : '先写一件想交给它的事')),
        hits.length === 0
          ? h(EmptyNote, null,
            query.trim() ? '没有哪个 skill 的 description 提到这类词。' : '写一件想交给它的事，看看哪些 skill 的 description 能碰到它。',
            h('br'), h('b', null, '这不等于“它没有这个能力”'), '——可能只是 description 没有写这些词。可以换个说法，或者直接对它说：用 /名字 做这件事。')
          : h('div', null, hits.map(({ skill: s, matched }) => h('article', { key: s.name, className: 'dshsr-match' },
            h('div', { className: 'dshsr-match-head' },
              h('button', { type: 'button', className: 'dshsr-linkbig', onClick: () => onOpenSkill(s.name) }, s.name),
              h('span', { className: 'dshsr-pill ' + (s.invocation.modelInvocable ? 'ok' : 'manual') }, s.invocation.modelInvocable ? '可自动调用' : '仅手动')
            ),
            h('p', { className: 'dshsr-match-desc' }, s.description || '（没有 description）'),
            h('div', { className: 'dshsr-match-why' }, 'description 里写了：' + matched.map((t) => '「' + t + '」').join(' ')),
            h('div', { className: 'dshsr-match-meta' },
              h('span', null, s.invocation.userInvocable ? '可 /' + s.name + ' 手动叫' : '不能 /' + s.name + ' 手动叫'),
              h('span', null, 'SKILL.md ' + s.lines + ' 行'),
              h('button', { type: 'button', className: 'dshsr-link small', onClick: () => onOpenSkill(s.name) }, '看它的资料 ↗')
            )
          ))),
        manualOnly.length > 0 ? h('details', { className: 'dshsr-manual' },
          h('summary', null, '仅手动可用 · 模型不会自己叫（' + manualOnly.length + ' 个）'),
          h('div', { className: 'dshsr-manual-body' }, manualOnly.map((s) => h('button', { key: s.name, type: 'button', className: 'dshsr-chipname', onClick: () => onOpenSkill(s.name) }, '/' + s.name)))
        ) : null,
        h('p', { className: 'dshsr-foot' }, '“按任务找 skill”不是“它用过”。这里只回答“哪些 description 够得着”；某一次到底有没有调用、为什么，看那次 Skill 台账。这个页面也不能判断它缺什么能力：description 没写不等于不会。')
      )
    }


    /* ------------------------------------------------------------- all skill */
    function ageDaysOf(skill) {
      if (!skill || !skill.mtime || skill.mtime < 1000000000000) return null
      return Math.max(0, Math.round((Date.now() - skill.mtime) / 86400000))
    }

    function AllSkillsTab({ catalog, usage, loading, error, onRetry, onOpenSkill, memory }) {
      const [query, setQuery] = useState(memory && memory.query ? memory.query : '')
      const [filter, setFilter] = useState(memory && memory.filter ? memory.filter : 'all')
      const [category, setCategory] = useState(memory && memory.category ? memory.category : 'all')
      useEffect(() => { if (memory) { memory.query = query; memory.filter = filter; memory.category = category } }, [query, filter, category])
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!catalog) return h('div', { className: 'dshsr-loading' }, loading ? '正在读取 skill 目录…' : T.empty)
      const skills = catalog.skills || []
      const counts = (catalog.summary && catalog.summary.counts) || {}
      const usedMap = usage ? Object.fromEntries((usage.top || []).map((x) => [x.name, x])) : {}
      const categories = (catalog.groups || []).filter((g) => g.count > 0)
      const q = query.trim()
      let list = skills
      let baseList = skills
      if (!q) {
        if (filter === 'used') list = list.filter((s) => usedMap[s.name] && usedMap[s.name].count > 0)
        else if (filter === 'unused') list = list.filter((s) => !usedMap[s.name])
        else if (filter === 'manual') list = list.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable)
        baseList = list
        if (category !== 'all') list = list.filter((s) => s.group === category)
      }
      const hits = q ? matchSkills(q, skills).hits : []
      const matchedTokens = Array.from(new Set(hits.flatMap((h) => h.matched)))
      const total = counts.total || skills.length
      const model = counts.model != null ? counts.model : skills.filter((s) => s.invocation.modelInvocable).length
      const manualOnly = counts.manual != null ? counts.manual : skills.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable).length

      const searchBox = h('div', { className: 'dshsr-askbox' },
        h('label', { htmlFor: 'dshsr-all-q', className: 'dshsr-asklabel' }, '找 skill：输入一件事，或一个名字'),
        h('div', { className: 'dshsr-askrow' },
          h('input', { id: 'dshsr-all-q', className: 'dshsr-input', value: query, placeholder: '例如：修一个 Next.js 页面刷新时会闪的 bug', autoComplete: 'off', onChange: (ev) => setQuery(ev.target.value) }),
          q ? h('button', { type: 'button', className: 'dshsr-btn', onClick: () => { setQuery(''); setFilter('all'); setCategory('all') } }, '清空') : null),
        h('div', { className: 'dshsr-dim dshsr-small', style: { marginTop: 7 } }, '试试：',
          ['修一个 Next.js 页面刷新时会闪的 bug', '把口播稿改得更像人写', '这个 bug 为什么一直修不好'].map((ex) => h('button', { key: ex, type: 'button', className: 'dshsr-example', onClick: () => setQuery(ex) }, ex))),
        h('p', { className: 'dshsr-dim dshsr-small', style: { marginTop: 7 } }, '范围：一个活动会话的目录' + (catalog.cwdDisplay ? ' · ' + catalog.cwdDisplay : '') + '（主页面未绑定当前会话）。留空 = 看全部 skill；输入后只按 description / 名字的字面重合给候选（不是语义搜索，也不代表模型最后会选择它）。')
      )

      let body
      if (q) {
        body = h('div', null,
          h('h3', { className: 'dshsr-h3' }, 'description 上有重合的：' + hits.length + ' 个', h('span', null, matchedTokens.length ? '实际匹配词：' + matchedTokens.join(' · ') : '这次没有任何词命中')),
          hits.length === 0
            ? h(EmptyNote, null, h('b', null, '这不等于“它没有这个能力”。'), '可能只是 description 没有写这些词；可以换个说法，或者直接看全部 skill，或点名调用 /名字。',
                h('br'), h('button', { type: 'button', className: 'dshsr-link', onClick: () => { setQuery(''); setFilter('all'); setCategory('all') } }, '← 清空搜索，看全部 ' + total + ' 个'))
            : h('div', { className: 'dshsr-matchcards' }, hits.map(({ skill: s, matched }) => h('article', { key: s.name, className: 'dshsr-match' },
                h('div', { className: 'dshsr-match-head' },
                  h('button', { type: 'button', className: 'dshsr-linkbig', onClick: () => onOpenSkill(s.name) }, s.name),
                  h('span', { className: 'dshsr-pill ' + (s.invocation.modelInvocable ? 'ok' : 'manual') }, s.invocation.modelInvocable ? '可自动调用' : '仅手动')
                ),
                h('p', { className: 'dshsr-match-desc' }, s.description || '（没有 description）'),
                h('div', { className: 'dshsr-match-why' }, 'description 里写了：' + matched.map((t) => '「' + t + '」').join(' ') + '。只是字面重合。'),
                h('div', { className: 'dshsr-match-meta' },
                  h('span', null, s.invocation.userInvocable ? '可 /' + s.name + ' 手动叫' : '不能 /' + s.name + ' 手动叫'),
                  h('span', null, 'SKILL.md ' + s.lines + ' 行'),
                  h('span', null, usedMap[s.name] ? '近 ' + (usage ? usage.days : 7) + ' 天用过 ' + usedMap[s.name].count + ' 次' : '近 7 天未用过'),
                  h('button', { type: 'button', className: 'dshsr-link small', onClick: () => onOpenSkill(s.name) }, '看它的资料 ↗')
                )
              ))),
          h('p', { className: 'dshsr-foot' }, '“按任务找 skill”已并进这个搜索框，不再是另一个页面。它只回答“哪些 description 够得着”；某一次到底有没有调用、为什么，看那次台账记录。它也不能判断“缺什么能力”：description 没写不等于不会。')
        )
      } else {
        const cats = [['all', '全部', baseList.length]].concat(categories.map((g) => [g.id, g.label, baseList.filter((s) => s.group === g.id).length]))
        const filters = [['all', '全部'], ['used', '近 ' + (usage ? usage.days : 7) + ' 天用过'], ['unused', '近 ' + (usage ? usage.days : 7) + ' 天没用过'], ['manual', '仅手动']]
        body = h('div', null,
          h('div', { className: 'dshsr-statline' },
            h('span', { className: 'dshsr-statpill' }, '全部 ' + total + ' 个'),
            h('span', { className: 'dshsr-statpill' }, '可自动调用 ' + model),
            h('span', { className: 'dshsr-statpill' }, '仅手动 ' + manualOnly),
            h('span', { className: 'dshsr-statpill' }, '近 ' + (usage ? usage.days : 7) + ' 天用过 ' + (usage ? usage.usedCount : '—'))
          ),
          h('div', { className: 'dshsr-filterrow' }, h('span', { className: 'dshsr-filterlabel' }, '用途场景'),
            cats.map(([id, label, n]) => h('button', { key: id, type: 'button', className: 'dshsr-fchip' + (category === id ? ' on' : ''), onClick: () => setCategory(id) }, label + ' ' + n))),
          h('div', { className: 'dshsr-filterrow' }, h('span', { className: 'dshsr-filterlabel' }, '使用情况'),
            filters.map(([id, label]) => h('button', { key: id, type: 'button', className: 'dshsr-fchip' + (filter === id ? ' on' : ''), onClick: () => setFilter(id) }, label))),
          list.length === 0
            ? h(EmptyNote, null, '这个筛选下没有 skill。', h('br'), h('button', { type: 'button', className: 'dshsr-link', onClick: () => { setFilter('all'); setCategory('all') } }, '清空筛选'))
            : h('div', { className: 'dshsr-groupwrap' }, categories.filter((g) => category === 'all' || g.id === category).map((g) => {
                const items = list.filter((s) => s.group === g.id).sort((a, b) => a.name.localeCompare(b.name))
                if (items.length === 0) return null
                return h('section', { key: g.id, className: 'dshsr-group' },
                  h('div', { className: 'dshsr-grouphead' }, h('h3', null, g.label), h('span', null, items.length)),
                  g.id === 'other' ? h('p', { className: 'dshsr-othernote' }, '旧地图还没为这几个写中文说明；它们也一样列出来。') : null,
                  items.map((ss) => {
                    const u = usedMap[ss.name]
                    return h('button', { key: ss.name, type: 'button', className: 'dshsr-skillrow', onClick: () => onOpenSkill(ss.name) },
                      h('span', { className: 'dshsr-skillrowmain' }, h('span', { className: 'dshsr-skillname' }, ss.name), h('span', { className: 'dshsr-skillsum' }, ss.summary || ss.description || '（没有 description）')),
                      h('span', { className: 'dshsr-skillrowright' },
                        h('span', { className: 'dshsr-badge ' + (ss.invocation.modelInvocable ? 'auto' : 'manual') + ' small' }, ss.invocation.modelInvocable ? '可自动' : '仅手动'),
                        u ? h('span', { className: 'dshsr-badge used small' }, '近7天 ' + u.count) : null)
                    )
                  }))
              }))
        )
      }

      return h('div', null,
        h('div', { className: 'dshsr-scopeline' },
          h('span', { className: 'dshsr-scope', title: '主页面没有绑定当前会话；范围来自一个活动会话的目录' }, '活动会话范围 · ' + (catalog.cwdDisplay || '全局可见层')),
          h('span', { className: 'dshsr-scope', title: '主页面是全局入口，不随左侧选中的会话变化' }, '未绑定当前会话'),
          catalog.complete ? null : h('span', { className: 'dshsr-scope' }, '部分 provider 还没返回完整目录')
        ),
        searchBox, body,
        h('p', { className: 'dshsr-foot' }, '“全部 skill”就是原来的技能地图：全部 ' + total + ' 个 skill，按用途场景排好（62 个有中文说明，其余用原 description）。场景分类与一句话说明沿用旧地图的整理；用量和目录只有一个来源。')
      )
    }

    /* --------------------------------------------------------------- maint */
    const CHECKUP_KIND = { upgrade: ['需要升级', 'warn'], cleanup: ['可以清理', 'warn'], outdated: ['可能过时', 'bad'], ok: ['仍适用', 'ok'] }

    function MaintTab({ catalog, usage, checkups, checkupsErr, loading, error, onRetry, onOpenSkill, onShowUnused, memory }) {
      const [sub, setSub] = useState(memory && memory.sub ? memory.sub : 'clues')
      useEffect(() => { if (memory) memory.sub = sub }, [sub])
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!catalog || !usage) return h('div', { className: 'dshsr-loading' }, loading ? '正在读取目录与用量…' : T.empty)
      const top = usage.top || []
      const checkupItems = checkups && checkups.items ? checkups.items : []
      const hasCheckups = checkupItems.length > 0
      const usedSet = new Set(top.map((x) => x.name))
      const stale = (catalog.skills || []).filter((s) => { const age = ageDaysOf(s); return age != null && age > 180 }).sort((a, b) => ageDaysOf(b) - ageDaysOf(a))
      const staleUnused = stale.filter((s) => !usedSet.has(s.name))
      const light = top.filter((x) => x.count <= 2)
      const max = top.length ? top[0].count : 1
      const topN = top.slice(0, 7)

      const toggle = h('div', { className: 'dshsr-changetoggle' },
        h('button', { type: 'button', className: sub === 'clues' ? 'on' : '', onClick: () => setSub('clues') }, '线索 · 现在能看清的'),
        h('button', { type: 'button', className: sub === 'exam' ? 'on' : '', onClick: () => setSub('exam') }, '体检记录 · DSH 判断的')
      )

      const clues = h('div', null,
        h('div', { className: 'dshsr-maintgrid' },
          h('div', null,
            h('section', { className: 'dshsr-msect' },
              h('div', { className: 'dshsr-mk' }, '现在能答'),
              h('h3', null, '哪些用得最多'),
              h('div', { style: { display: 'flex', gap: 12, alignItems: 'baseline' } },
                h('span', { className: 'dshsr-mbig' }, usage.totalCalls.toLocaleString(), h('small', null, '次调用 · 近 ' + usage.days + ' 天')),
                h('span', { className: 'dshsr-dim dshsr-small' }, usage.usedCount + ' 个 skill 用过')),
              h('div', { style: { marginTop: 8 } }, topN.map((x) => h('div', { key: x.name, className: 'dshsr-mrow' },
                h('button', { type: 'button', className: 'dshsr-mname', onClick: () => onOpenSkill(x.name) }, x.name),
                h('span', { className: 'dshsr-mbar' }, h('i', { style: { width: Math.max(4, Math.round(100 * x.count / max)) + '%' } })),
                h('span', { className: 'dshsr-mc' }, x.count)
              ))),
              h('p', null, '次数只说明“被叫了多少次”，不是质量，也不说明它带来了好结果。完整排行见「最近用过」。'),
              h('div', { className: 'dshsr-mtick' }, '次数高的可能是你常用；也可能只是同一个任务被拆成很多轮。')
            ),
            h('section', { className: 'dshsr-msect' },
              h('div', { className: 'dshsr-mk' }, '现在能答'),
              h('h3', null, '哪些没怎么用'),
              h('div', { style: { display: 'flex', gap: 12, alignItems: 'baseline' } },
                h('span', { className: 'dshsr-mbig' }, usage.unusedCount, h('small', null, '个 · 近 ' + usage.days + ' 天没被调用过')),
                h('span', { className: 'dshsr-dim dshsr-small' }, '共 ' + usage.totalSkills + ' 个')),
              h('p', null, '还有 ' + light.length + ' 个只被叫过 1–2 次：' + light.map((x) => x.name).join('、') + '。'),
              h('div', { className: 'dshsr-mtick' }, h('b', null, '“近 ' + usage.days + ' 天没用”不等于“从没用过”或“可以删”'), '。这里只统计近 ' + usage.days + ' 天创建的主会话；有的 skill 只在特定任务用一次，很久没有再碰到很正常。'),
              h('p', null, h('button', { type: 'button', className: 'dshsr-link small', onClick: onShowUnused }, '看这 ' + usage.unusedCount + ' 个未用的 →'))
            )
          ),
          h('div', null,
            h('section', { className: 'dshsr-msect' },
              h('div', { className: 'dshsr-mk' }, '判断，不是统计'),
              h('h3', null, '哪些需要升级 ', h('span', { className: 'dshsr-mcheck' + (hasCheckups ? '' : ' ask') }, hasCheckups ? '已有 ' + checkupItems.length + ' 条体检记录' : '还没有可靠依据')),
              h('p', null, '本地没有可比的版本号或上游来源。能提供的线索只有：', h('b', null, stale.length + ' 个'), ' skill 的本地文件超过 180 天没改过（如 ' + stale.slice(0, 4).map((s) => s.name + ' ' + ageDaysOf(s) + ' 天').join('、') + '）。', h('b', null, '旧 ≠ 需要升级。')),
              h('div', { className: 'dshsr-mtick wait' }, hasCheckups ? 'DSH 已做过体检（见「体检记录」）。需要升级的结论看那里，没提到的仍不代表不需要升级。' : '要回答这个问题，得让 DSH 对照当前版本 / 官方文档看一眼它的内容，再把结论 + 依据 + 检查日期记下来。现在还没有检查记录。', h('br'), h('button', { type: 'button', className: 'dshsr-link small', onClick: () => setSub('exam') }, '看体检记录 →'))
            ),
            h('section', { className: 'dshsr-msect' },
              h('div', { className: 'dshsr-mk' }, '线索 + 你的判断'),
              h('h3', null, '哪些可以清理、删除 ', h('span', { className: 'dshsr-mcheck' }, '候选项')),
              h('div', { style: { display: 'flex', gap: 12, alignItems: 'baseline' } }, h('span', { className: 'dshsr-mbig' }, staleUnused.length, h('small', null, '个 · 半年没改、近 ' + usage.days + ' 天没用'))),
              h('p', null, '筛选条件：近 ' + usage.days + ' 天没被调用过 + 本地文件超过 180 天没改过 + 你本机目录下的文件。它们只是', h('b', null, '先看一眼的候选'), '，不是“建议删除”。'),
              h('div', { className: 'dshsr-mchips' }, staleUnused.slice(0, 18).map((s) => h('button', { key: s.name, type: 'button', className: 'dshsr-chipname', onClick: () => onOpenSkill(s.name) }, s.name)), staleUnused.length > 18 ? h('span', { className: 'dshsr-dim dshsr-small' }, '…还有 ' + (staleUnused.length - 18) + ' 个') : null),
              h('div', { className: 'dshsr-mtick' }, '删不删由你定。DSH 不改、不删、不启停 skill；真的要清理，也在对话里让 DSH 来做，动作会记到「改过什么」。')
            ),
            h('section', { className: 'dshsr-msect' },
              h('div', { className: 'dshsr-mk' }, '判断，不是统计'),
              h('h3', null, '哪些已经过时 ', h('span', { className: 'dshsr-mcheck' + (hasCheckups ? '' : ' ask') }, hasCheckups ? '已有 ' + checkupItems.length + ' 条体检记录' : '无法从本地记录回答')),
              h('p', null, '过时不是“文件旧”，而是内容跟不上现在的版本 / 文档 / 事实。这个信息不在会话记录、文件时间或调用次数里。不能靠猜。'),
              h('div', { className: 'dshsr-mtick wait' }, hasCheckups ? 'DSH 已做过体检（见「体检记录」）。是否过时以那里写下的结论和依据为准。' : '目前没有 DSH 的体检记录。若做过体检，这里会列：哪个 skill、结论、对照了什么、什么时候、哪个会话。', h('br'), h('button', { type: 'button', className: 'dshsr-link small', onClick: () => setSub('exam') }, '看体检记录 →'))
            )
          )
        ),
        h('p', { className: 'dshsr-foot' }, '维护页只做三件事：算清楚用过多少次、指出很久没改的线索、告诉你想下判断还缺什么。它不替你把“旧”叫成“过时”，也不替你做“删”的决定。判断题的答案看「体检记录」。')
      )

      let exam
      if (checkupsErr) exam = h(ErrorBox, { message: checkupsErr, onRetry })
      else if (!checkups) exam = h('div', { className: 'dshsr-loading' }, loading ? '正在读体检记录…' : T.empty)
      else {
        const items = checkups.items || []
        exam = h('div', null,
          items.length === 0
            ? h(EmptyNote, null, h('b', null, '还没有体检记录。'), h('br'),
                '「需要升级 / 可以清理 / 已经过时」不是统计题。这些要由 DSH 看过 skill 的内容、对照当前版本或文档后才能回答。你可以在对话里说「给 skill 做一次体检」。', h('br'),
                'DSH 做过之后，这里会显示：哪个 skill、结论、对照了什么、什么时候、哪次会话。没有记录，就是没有检查过——不是“没问题”。')
            : h('div', null,
                h('p', { className: 'dshsr-dim dshsr-small', style: { marginBottom: 8 } }, '共 ' + checkups.total + ' 条体检记录 · 最近 ' + fmtFull(items[0].checkedAt || null)),
                items.map((it) => {
                  const kind = CHECKUP_KIND[it.kind] || ['结论', 'idle']
                  return h('article', { key: it.id, className: 'dshsr-checkup' },
                    h('div', { className: 'dshsr-chead' },
                      h('button', { type: 'button', className: 'dshsr-link', onClick: () => onOpenSkill(it.skill) }, it.skill),
                      h('span', { className: 'dshsr-pill ' + kind[1] }, kind[0]),
                      h('span', { className: 'dshsr-dim dshsr-small' }, fmtFull(it.checkedAt || null))),
                    it.summary ? h('p', null, it.summary) : null,
                    it.basis.length > 0 ? h('ul', null, it.basis.map((b, i) => h('li', { key: i }, b))) : null,
                                        it.sources.length > 0 ? h('p', null, '依据：', it.sources.map((src, i2) => h(React.Fragment, { key: i2 }, i2 > 0 ? ' · ' : '', h('a', { href: src.url, target: '_blank', rel: 'noreferrer', className: 'dshsr-link small' }, src.label)))) : null,
                    h('div', { className: 'dshsr-cfoot' }, '检查者 ' + (it.actor || 'DSH') + (it.sessionTitle ? ' · 会话《' + it.sessionTitle + '》' : '') + (it.sessionId ? ' · ' + it.sessionId : '')),
                    it.sources.length > 0 ? null : null
                  )
                })
              ),
          h('div', { className: 'dshsr-mtick wait', style: { marginTop: 8 } }, '体检由 DSH 在对话里做，台账只展示。触发方式：你开口；或 DSH 在要动 skill 前、改完之后、使用异常之后自己查。没有后台定时，也没有“开始体检”按钮。')
        )
      }

      return h('div', null,
        h('h2', { className: 'dshsr-title', style: { fontSize: 20, marginBottom: 4 } }, '维护：哪些常用、哪些该再看一眼'),
        h('p', { className: 'dshsr-sub', style: { marginBottom: 8 } }, '用来回答五个问题：拿到事实（用得最多 / 没怎么用）、看线索（升级 / 清理 / 过时），以及 DSH 做过判断后的体检记录。'),
        toggle,
        sub === 'exam' ? h('div', null,
          h('h3', { className: 'dshsr-h3' }, '体检记录：DSH 看过后给的结论', h('span', null, '不是统计，不是台账自己猜的')),
          exam
        ) : clues
      )
    }

    /* ---------------------------------------------------------------- changes */
    function fieldLabel(f) {
      return { body: 'SKILL.md 正文', description: 'description', whenToUse: 'whenToUse', modelInvocable: '模型可自动调用', userInvocable: '用户可以手动调用', source: '来源层', path: '文件路径' }[f] || f
    }
    function diffLines(before, after) {
      const oldLines = String(before || '').split('\n')
      const newLines = String(after || '').split('\n')
      const oldLeft = new Map(); const newLeft = new Map()
      for (const l of oldLines) oldLeft.set(l, (oldLeft.get(l) || 0) + 1)
      for (const l of newLines) newLeft.set(l, (newLeft.get(l) || 0) + 1)
      const removed = []; const added = []
      for (const l of oldLines) {
        if (newLeft.get(l) > 0) newLeft.set(l, newLeft.get(l) - 1)
        else removed.push(l)
      }
      for (const l of newLines) {
        if (oldLeft.get(l) > 0) oldLeft.set(l, oldLeft.get(l) - 1)
        else added.push(l)
      }
      return { removed, added }
    }

    function ChangeField({ change }) {
      if (change.field === 'body') {
        const d = diffLines(change.before, change.after)
        const rows = []
        const max = 14
        d.removed.slice(0, max).forEach((l, i) => rows.push(h('div', { key: 'r' + i, className: 'dshsr-diffrow del' }, h('span', { className: 'dshsr-mono' }, '−'), h('span', null, l || ' '))))
        d.added.slice(0, max).forEach((l, i) => rows.push(h('div', { key: 'a' + i, className: 'dshsr-diffrow add' }, h('span', { className: 'dshsr-mono' }, '+'), h('span', null, l || ' '))))
        return h('div', null,
          h('div', { className: 'dshsr-dim dshsr-small', style: { margin: '2px 0 3px' } }, 'SKILL.md 正文变了 · − ' + d.removed.length + ' 行 / + ' + d.added.length + ' 行（只列不同行，相同行省略）'),
          h('div', { className: 'dshsr-diff' }, rows.length ? rows : h('div', { className: 'dshsr-diffrow' }, h('span', null, '（只有顺序或空白变化）'))),
          (d.removed.length > max || d.added.length > max)
            ? h('div', { className: 'dshsr-dim dshsr-small' }, '还有 ' + Math.max(0, d.removed.length - max) + ' 行删除 / ' + Math.max(0, d.added.length - max) + ' 行新增未列出')
            : null
        )
      }
      if (change.field === 'description' || change.field === 'whenToUse') {
        return h('div', { className: 'dshsr-diff' },
          h('div', { className: 'dshsr-diffrow del' }, h('span', { className: 'dshsr-mono' }, '− ' + fieldLabel(change.field)), h('span', null, change.before || '（空）')),
          h('div', { className: 'dshsr-diffrow add' }, h('span', { className: 'dshsr-mono' }, '+ ' + fieldLabel(change.field)), h('span', null, change.after || '（空）'))
        )
      }
      return h('div', { className: 'dshsr-diff' },
        h('div', { className: 'dshsr-diffrow del' }, h('span', { className: 'dshsr-mono' }, '− ' + fieldLabel(change.field)), h('span', null, String(change.before))),
        h('div', { className: 'dshsr-diffrow add' }, h('span', { className: 'dshsr-mono' }, '+ ' + fieldLabel(change.field)), h('span', null, String(change.after)))
      )
    }

    function ChangesTab({ changes, loading, error, onRetry }) {
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!changes) return h('div', { className: 'dshsr-loading' }, loading ? '正在比对 skill 的最近变化…' : T.empty)
      const events = changes.events || []
      return h('div', null,
        h('div', { className: 'dshsr-changehead' },
          h('div', null,
            h('h3', { className: 'dshsr-h3', style: { marginBottom: 4 } }, 'DSH 自己对这些 skill 做过的事', h('span', null, '改前 → 改后 · 从哪来')),
            h('p', { className: 'dshsr-dim dshsr-small', style: { margin: 0 } }, '从 ' + fmtFull(changes.baselineAt) + ' 首次观察开始记。两次观察之间的变化才会出现；只有会话里确实写入了该文件时，才标成“DSH 改的”。')
          )
        ),
        events.length === 0
          ? h(EmptyNote, null,
            '还没有观察到改动。',
            h('br'), h('span', { className: 'dshsr-dim' }, '现在是 ' + fmtFull(changes.observedAt) + ' · 正在跟踪 ' + changes.trackedSkills + ' 个 skill。以后 skill 的 description / 调用方式 / 文件变化，会在这里留下改前和改后。'))
          : h('div', null, events.map((ev) => h('article', { key: ev.id, className: 'dshsr-change ' + (ev.actor === 'DSH' ? 'dsh' : 'unknown') },
            h('div', { className: 'dshsr-change-top' },
              h('span', { className: 'dshsr-pill ' + (ev.actor === 'DSH' ? 'ok' : 'idle') }, ev.actor === 'DSH' ? 'DSH 改的' : '未归因'),
              h('span', { className: 'dshsr-dim' }, ev.kind === 'added' ? '新出现的 skill' : ev.kind === 'removed' ? '消失的 skill' : '内容变了'),
              h('span', { className: 'dshsr-mono dshsr-dim', style: { marginLeft: 'auto' } }, fmtTime(ev.at))
            ),
            h('h4', { className: 'dshsr-change-name' }, ev.name),
            ev.changes && ev.changes.length > 0 ? ev.changes.map((ch, i) => h(ChangeField, { key: i, change: ch })) : null,
            ev.attribution
              ? h('div', { className: 'dshsr-change-meta' },
                  '写入动作出现在会话《' + (ev.attribution.sessionTitle || ev.attribution.sessionId) + '》第 ' + ev.attribution.turn + ' 轮，工具 ' + (ev.attribution.tool || '') + '。这只说明谁动了文件，不能回答“为什么”。')
              : h('div', { className: 'dshsr-change-meta' }, '在插件可查的会话工具记录里，没有找到同一时间段内改写该文件的记录。插件看不到触发原因，就不补写。')
          ))),
        h('p', { className: 'dshsr-foot' }, '插件只在读取时做快照比对；它不改 skill，不启停，也不删除。没有观察到的改动（例如插件没开着的时候发生的）不会出现在这里。')
      )
    }


    /* ================================================= v4 visual components */
    function V4SkillDetail({ skill, catalog, usage, usageErr, onBack, onOpenRecent }) {
      const [content, setContent] = useState(null)
      const [contentErr, setContentErr] = useState(null)
      useEffect(() => {
        let live = true
        setContent(null); setContentErr(null)
        fetchJson('/skill-content', { name: skill.name })
          .then((d) => { if (live) setContent(d) })
          .catch((e) => { if (live) setContentErr(e.message || String(e)) })
        return () => { live = false }
      }, [skill.name])
      const sum = catalog && catalog.summary ? catalog.summary : { counts: {} }
      const count = usage && usage.top ? usage.top.find((x) => x.name === skill.name) : null
      const recent = usage && usage.recent ? usage.recent.find((x) => x.skill === skill.name) : null
      const age = ageDaysOf(skill)
      const cost = skill.invocation.modelInvocable ? Math.min(skill.descriptionChars, sum.catalogDescriptionMax || 500) : 0
      const usageText = count ? '近 ' + (usage ? usage.days : 7) + ' 天 ' + count.count + ' 次调用 · 最近 ' + fmtTime(count.lastAt) : usage ? '近 ' + (usage ? usage.days : 7) + ' 天没有被调用过（只统计 7 天，不是全生命周期）。' : usageErr ? '用量读取失败：' + usageErr : '还在读用量…'
      let bodyView
      if (content) {
        bodyView = content.available
          ? h('pre', { className: 'bodypre' }, content.content)
          : h('div', { className: 'emptyexam', style: { padding: '30px 18px' } }, h('p', null, '这个 skill 由 provider 管理，没有本地文件可读。'))
      } else if (contentErr) bodyView = h('p', { className: 'dshsr-bad dshsr-small' }, '读取原文失败：' + contentErr)
      else bodyView = h('div', { className: 'dshsr-loading' }, '正在读 SKILL.md 全文…')

      return h('div', null,
        h('button', { type: 'button', className: 'back', onClick: onBack }, '← 全部 skill'),
        h('div', { className: 'dhero' },
          h('div', { className: 'dk' }, (skill.groupLabel || '') + ' · SKILL'),
          h('h2', { className: 'dname' }, skill.name),
          skill.curated && skill.summary ? h('p', { className: 'dlead' }, skill.summary) : null,
          h('p', { className: 'ddesc' }, skill.description || '（没有 description）'),
          h('div', { className: 'dpills' },
            h('span', { className: 'dpill green' }, skill.invocation.modelInvocable ? '可自动调用' : '仅手动'),
            skill.invocation.userInvocable ? h('span', { className: 'dpill' }, '可 /' + skill.name + ' 手动叫') : null,
            h('span', { className: 'dpill' }, skill.source || '未知来源'),
            h('span', { className: 'dpill' }, '来自 ' + (skill.provider || '未知 provider')),
            h('span', { className: 'dpill' }, count ? '近 7 天 ' + count.count + ' 次' : '近 7 天没用过')
          )
        ),
        h('div', { className: 'dgrid' },
          h('div', { className: 'dmain' },
            h('section', { className: 'panel bodycard' },
              h('div', { className: 'bhead' }, h('h3', null, 'SKILL.md 内容'), h('span', { className: 'smallnote' }, skill.lines + ' 行 · ' + (skill.bytes || 0).toLocaleString() + ' 字节')),
              bodyView
            ),
            h('div', { className: 'foot' }, '全部 skill 的详情都在这里：原技能地图的全文与中文说明，加上记录里长出来的来源、成本、调用规则和最近使用。')
          ),
          h('aside', { className: 'dside' },
            h('section', { className: 'panel' }, h('h3', null, '它从哪来'),
              h('dl', { className: 'kv' },
                h('dt', null, '文件'), h('dd', null, h('code', null, skill.path ? displayPath(skill.path) : '（provider 提供，无本地路径）')),
                h('dt', null, '目录来源'), h('dd', null, (skill.source || '未知') + ' · ' + (skill.provider || '未知')),
                h('dt', null, '最近修改'), h('dd', null, age != null ? '约 ' + age + ' 天前' : '未知'),
                h('dt', null, '上游字段'), h('dd', null, '没有从文件里读到 repo / commit')
              )),
            h('section', { className: 'panel' }, h('h3', null, '占多少上下文'),
              h('div', { className: 'costrow' },
                h('div', { className: 'costcell' }, h('b', null, cost + ' 字符'), h('span', null, skill.invocation.modelInvocable ? '每轮常驻 description（按 500 裁剪；原 ' + skill.descriptionChars + ' 字符）' : '仅手动 · 不进入模型目录')),
                h('div', { className: 'costcell' }, h('b', null, skill.bytes ? skill.bytes.toLocaleString() + ' 字节' : '未知'), h('span', null, skill.bytes ? 'SKILL.md 全文 · 被选中才读入' : 'provider 提供，无可读文件'))),
              h('p', { className: 'smallnote' }, '可自动的 ' + (sum.counts.model || 0) + ' 个 description 合计 ' + (sum.counts.modelDescChars || 0).toLocaleString() + ' 字符（约 ' + approxTokens(sum.counts.modelDescChars || 0).toLocaleString() + ' tokens 粗估，≤500 字/个）。')
            ),
            h('section', { className: 'panel' }, h('h3', null, '怎么调用'), h('p', { style: { fontSize: 11, lineHeight: 1.65, color: '#506959' } }, (skill.invocation.modelInvocable ? '模型可按 description 自动选中' : '模型不会自动选它') + ' · ' + (skill.invocation.userInvocable ? '在输入框写 /' + skill.name + ' 可手动叫它。' : '不能被 /' + skill.name + ' 手动调用。'))),
            h('section', { className: 'panel' }, h('h3', null, '最近'), h('p', { style: { fontSize: 11, lineHeight: 1.65, color: '#506959' } }, usageText), recent ? h('button', { type: 'button', className: 'ftap', style: { marginTop: 7 }, onClick: () => onOpenRecent(recent) }, '看最近一次记录 →') : null),
            h('div', { className: 'keep' }, h('b', null, '决定要不要留：你来看这些'),
              h('ul', null,
                h('li', null, '用过：' + (count ? '近 ' + usage.days + ' 天 ' + count.count + ' 次' : usage ? '近 ' + usage.days + ' 天没有被调用过' : usageErr ? '用量读取失败' : '用量还没读到')),
                h('li', null, skill.invocation.modelInvocable ? '成本：每轮 ' + cost + ' 字符 description（≤500 裁剪）；全文 ' + ((skill.bytes || 0).toLocaleString()) + ' 字节' : '成本：仅手动可用，不进入模型目录、不占每轮常驻 description；全文 ' + ((skill.bytes || 0).toLocaleString()) + ' 字节'),
                h('li', null, '来源：' + (skill.source || '未知') + ' · ' + (skill.provider || '')),
                h('li', null, '这里没有「留 / 关」按钮。启停、修改仍由 DSH 做。')
              ))
          )
        )
      )
    }

    function V4Recent({ usage, loading, error, onRetry, onOpenSkill, onOpenTurn, onShowUnused }) {
      const [expanded, setExpanded] = useState(false)
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!usage) return h('div', { className: 'dshsr-loading' }, loading ? '正在统计近 7 天的使用…' : T.empty)
      const top = usage.top || []
      const top5 = top.slice(0, 5)
      const allRecent = (usage.recent || []).slice(0, 20)
      const recs = expanded ? allRecent : allRecent.slice(0, 6)
      const first = top[0]
      const maxTopLocal = first ? first.count : 1
      return h('div', null,
        h('div', { className: 'hero-grid' },
          h('section', { className: 'hero-main' },
            h('div', { className: 'hero-k' }, '最近 7 天'),
            h('div', { className: 'hero-n' }, usage.totalCalls.toLocaleString(), h('small', null, '次 skill 调用')),
            h('div', { className: 'hero-line' }, usage.usedCount + ' 个 skill 被用过，' + usage.unusedCount + ' 个没有在这周出现。' + (first ? '最常叫的是 ' : ''), first ? h('b', null, first.name) : null, first ? '（' + first.count + ' 次）。' : '')
          ),
          h('div', { className: 'side-stats' },
            h('div', { className: 'mini-stat accent' }, h('b', null, usage.usedCount), h('span', null, '个 skill 被用过')),
            h('div', { className: 'mini-stat' }, h('b', null, usage.unusedCount), h('span', null, '个近 ' + usage.days + ' 天没被调用过')),
            h('div', { className: 'mini-stat' }, h('b', null, usage.totalSkills), h('span', null, '全部 skill'))
          )
        ),
        h('div', { className: 'content-grid' },
          h('section', { className: 'panel flush' },
            h('div', { className: 'panel-head' }, h('h2', null, '最近的记录'), h('small', null, '点「看这次」回到那一轮')),
            h('div', { className: 'feed' }, recs.map((r, i) => {
              const o = OUTCOME[r.outcome] || OUTCOME.unverified
              return h('div', { key: i, className: 'feedrow' },
                h('span', { className: 'ftime' }, fmtTime(r.at)),
                h('div', { className: 'fmain' },
                  h('div', { className: 'fline' },
                    h('button', { type: 'button', className: 'fskill', onClick: () => onOpenSkill(r.skill) }, r.skill),
                    h('span', { className: 'fmode' }, r.via === 'manual' ? '手动' : '自动·推断'),
                    h('span', { className: 'fout ' + (r.outcome || '') }, o.text)
                  ),
                  h('div', { className: 'fsess' }, r.sessionTitle || '未命名会话')
                ),
                h('button', { type: 'button', className: 'ftap', onClick: () => onOpenTurn(r.sessionId, r.turn) }, '看这次 ↗')
              )
            })),
            allRecent.length > 6 ? h('button', { type: 'button', className: 'expand', onClick: () => setExpanded(!expanded) }, expanded ? '收起，只看最近 6 条' : '展开全部 ' + allRecent.length + ' 条 ↓') : null
          ),
          h('aside', null,
            h('section', { className: 'panel sidepanel' }, h('h3', null, '这周最常用'),
              h('div', { className: 'bars' }, top5.map((x) => h('div', { key: x.name, className: 'barrow' },
                h('button', { type: 'button', className: 'bn', onClick: () => onOpenSkill(x.name) }, x.name),
                h('span', { className: 'bd' }, h('i', { style: { width: Math.max(4, Math.round(100 * x.count / maxTopLocal)) + '%' } })),
                h('span', { className: 'bc' }, x.count)
              ))),
              h('p', { className: 'foot', style: { marginTop: 10 } }, '次数不是质量，也不说明它带来了好结果。')
            ),
            h('section', { className: 'panel sidepanel' }, h('h3', null, '近 ' + usage.days + ' 天没用过 ', h('small', null, usage.unusedCount)),
              h('div', { className: 'unused' }, (usage.unused || []).slice(0, 18).map((n) => h('button', { key: n, type: 'button', className: 'uchip', onClick: () => onOpenSkill(n) }, n))),
              h('button', { type: 'button', className: 'textlink', style: { marginTop: 8 }, onClick: onShowUnused }, '看这 ' + usage.unusedCount + ' 个未用的 →')
            )
          )
        ),
        h('div', { className: 'foot' }, h('b', null, '怎么算'), '　近 ' + usage.days + ' 天创建的主会话（本机全部工作区）共 ' + usage.totalCalls + ' 次调用；子会话不计。检查结果只代表会话里记录到的命令，不代表任务本身做对了。')
      )
    }

    function V4AllSkills({ catalog, usage, loading, error, onRetry, onOpenSkill, memory }) {
      const [query, setQuery] = useState(memory && memory.query ? memory.query : '')
      const [filter, setFilter] = useState(memory && memory.filter ? memory.filter : 'all')
      const [category, setCategory] = useState(memory && memory.category ? memory.category : 'all')
      const [showSearchAll, setShowSearchAll] = useState(false)
      useEffect(() => { if (memory) { memory.query = query; memory.filter = filter; memory.category = category } }, [query, filter, category])
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!catalog) return h('div', { className: 'dshsr-loading' }, loading ? '正在读取 skill 目录…' : T.empty)
      const skills = catalog.skills || []
      const usedMap = usage ? Object.fromEntries((usage.top || []).map((x) => [x.name, x])) : {}
      const categories = (catalog.groups || []).filter((g) => g.count > 0)
      const q = query.trim()
      const field = h('div', { className: 'searchbox' },
        h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true }, h('circle', { cx: 10.8, cy: 10.8, r: 6.4 }), h('path', { d: 'M15.4 15.4 20 20', strokeLinecap: 'round' })),
        h('input', { id: 'dshsr-all-q', value: query, placeholder: '输入一件事，或一个 skill 名字…', autoComplete: 'off', onChange: (ev) => { setQuery(ev.target.value); setShowSearchAll(false) } }),
        query ? h('button', { type: 'button', className: 'xbtn', onClick: () => { setQuery(''); setFilter('all'); setCategory('all'); setShowSearchAll(false) } }, '清空') : null
      )
      const tryline = h('div', { className: 'tryline' }, '试试：', ['修一个 Next.js 页面刷新时会闪的 bug', '把口播稿改得更像人写', '这个 bug 为什么一直修不好'].map((x) => h('button', { key: x, type: 'button', className: 'try', onClick: () => { setQuery(x); setShowSearchAll(false) } }, x)))
      const hint = h('div', { className: 'searchhint' }, '留空 = 看全部。输入只做字面匹配（把话拆成词，在名字和 description 里找同样的词）——不是语义搜索，也不代表模型最后会选择它。范围：一个活动会话的目录' + (catalog.cwdDisplay ? ' · ' + catalog.cwdDisplay : '') + '（主页面未绑定当前会话）。')
      const head = h('div', { className: 'sectiontitle' }, h('div', null, h('h2', null, q ? '按任务找 skill' : '全部 skill'), h('p', null, q ? '只按 description / 名字的字面重合找候选，不是语义搜索。' : (catalog.skills || []).length + ' 个 skill，按用途场景列出来。中文一句话说明沿用旧技能地图的整理。')))

      if (q) {
        const { hits } = matchSkills(q, skills)
        const matchedTokens = Array.from(new Set(hits.flatMap((x) => x.matched)))
        const shown = showSearchAll ? hits : hits.slice(0, 6)
        const top = h('div', { className: 'sectiontitle' }, h('div', null, h('h2', null, '按任务找 skill'), h('p', null, '只按 description / 名字的字面重合找候选，不是语义搜索。')), h('span', { className: 'tot' }, hits.length + ' 个候选'))
        if (!hits.length) return h('div', null, field, tryline, hint, h('div', { className: 'bigempty' }, h('span', { className: 'sym' }, '⌕'), h('b', null, '没有哪个 description 直接提到这些词。'), h('br'), '这不等于“它没有这个能力”——可能只是描述里没写。换个说法，或者看全部 ' + (catalog.totalSkills || skills.length) + ' 个 skill。', h('br'), h('button', { type: 'button', className: 'textlink', onClick: () => { setQuery(''); setShowSearchAll(false) } }, '← 清空搜索，看全部 ' + (catalog.totalSkills || skills.length) + ' 个')), h('div', { className: 'foot' }, '只是字面候选，不是语义检索，也不代表模型会选它；没命中 ≠ 没有这个能力。'))
        return h('div', null, field, tryline, hint, top,
          h('div', { className: 'countline' }, '实际匹配词：' + matchedTokens.join(' · ') + '　·　这只是候选'),
          h('div', { className: 'results' }, shown.map(({ skill: s, matched }) => h('article', { key: s.name, className: 'result' },
            h('div', { className: 'rhead' }, h('button', { type: 'button', className: 'rname', onClick: () => onOpenSkill(s.name) }, s.name), h('span', { className: 'rtag' + (s.invocation.modelInvocable ? ' ok' : '') }, s.invocation.modelInvocable ? '可自动调用' : '仅手动')),
            h('p', { className: 'rdesc' }, s.description || '（没有 description）'),
            h('div', { className: 'why' }, h('b', null, '描述里写着：'), matched.map((t) => '「' + t + '」').join(' ') + '　·　只是字面重合'),
            h('div', { className: 'rmeta' }, h('span', null, s.invocation.userInvocable ? '可 /' + s.name + ' 手动叫' : '不能 /' + s.name + ' 手动叫'), h('span', null, 'SKILL.md ' + s.lines + ' 行'), h('span', null, usedMap[s.name] ? '近 7 天用过 ' + usedMap[s.name].count + ' 次' : '近 7 天未用过'), h('span', { className: 'grow' }), h('button', { type: 'button', className: 'textlink', onClick: () => onOpenSkill(s.name) }, '看它的资料 →'))
          ))),
          hits.length > 6 ? h('button', { type: 'button', className: 'expand', onClick: () => setShowSearchAll(!showSearchAll) }, showSearchAll ? '收起，只看前 6 个' : '展开全部 ' + hits.length + ' 个 ↓') : null,
          h('div', { className: 'foot' }, h('b', null, '“按任务找 skill”不是“它会不会”。'), '这里只回答“哪些 description 够得着”；某一次到底有没有调用、为什么，看那次台账记录。也不能判断它缺什么能力。 ', h('button', { type: 'button', className: 'textlink', onClick: () => { setQuery(''); setShowSearchAll(false) } }, '清空搜索'))
        )
      }

      let list = skills
      if (filter === 'used') list = list.filter((s) => usedMap[s.name] && usedMap[s.name].count > 0)
      else if (filter === 'unused') list = list.filter((s) => !usedMap[s.name])
      else if (filter === 'manual') list = list.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable)
      const baseList = list
      if (category !== 'all') list = list.filter((s) => s.group === category)
      const catCount = (id) => baseList.filter((s) => s.group === id).length
      const cards = categories.filter((g) => catCount(g.id) > 0 && (category === 'all' || category === g.id))
      const totals = catalog.summary && catalog.summary.counts ? catalog.summary.counts : {}
      return h('div', null,
        h('div', { className: 'sectiontitle' }, h('div', null, h('h2', null, '全部 skill'), h('p', null, (skills.length) + ' 个 skill，按用途场景列出来。中文一句话说明沿用旧技能地图的整理。')), h('span', { className: 'tot' }, (skills.length) + ' 个 · 可自动 ' + (totals.model != null ? totals.model : skills.filter((s) => s.invocation.modelInvocable).length) + ' · 仅手动 ' + (totals.manual != null ? totals.manual : skills.filter((s) => !s.invocation.modelInvocable && s.invocation.userInvocable).length))),
        field, tryline, hint,
        h('div', { className: 'controlbar' }, h('div', { className: 'countline' }, h('b', null, list.length), ' 个' + (filter !== 'all' || category !== 'all' ? '符合条件的' : '') + ' skill'), h('div', { className: 'filterline' }, h('span', { className: 'flabel' }, '使用情况'), [['all', '全部'], ['used', '近 7 天用过'], ['unused', '近 7 天没用过'], ['manual', '仅手动']].map(([id, label]) => h('button', { key: id, type: 'button', className: 'filter' + (filter === id ? ' on' : ''), onClick: () => setFilter(id) }, label)))),
        h('div', { className: 'scenes' }, [['all', '全部', baseList.length, '#2b5d49']].concat(categories.map((g) => [g.id, g.label, catCount(g.id), CATEGORY_COLOR(g.id)])).map(([id, label, n, color]) => h('button', { key: id, type: 'button', className: 'scene' + (category === id ? ' on' : ''), onClick: () => setCategory(id) }, h('i', { style: { background: color } }), label, h('small', null, n)))),
        list.length === 0
          ? h('div', { className: 'bigempty' }, h('span', { className: 'sym' }, '○'), '这个筛选下没有 skill。', h('br'), h('button', { type: 'button', className: 'textlink', onClick: () => { setFilter('all'); setCategory('all') } }, '清空筛选'))
          : h('div', { className: 'catcards' + (category !== 'all' ? ' one' : '') }, cards.map((g) => {
              const ss = list.filter((s) => s.group === g.id).sort((a, b) => a.name.localeCompare(b.name))
              return h('section', { key: g.id, className: 'catcard' },
                h('div', { className: 'cathead' }, h('span', { className: 'catdot', style: { background: CATEGORY_COLOR(g.id) } }), h('h3', null, g.label), h('span', { className: 'cn' }, ss.length)),
                g.id === 'other' ? h('p', { className: 'catnote' }, '旧地图还没给这几个写中文说明；一样列出来，用原 description 兜底。') : null,
                ss.map((ssk) => h('button', { key: ssk.name, type: 'button', className: 'cati', onClick: () => onOpenSkill(ssk.name) },
                  h('span', { className: 'cimain' }, h('span', { className: 'ciname' }, ssk.name), h('span', { className: 'cisum' }, ssk.summary || ssk.description || '（没有 description）')),
                  h('span', { className: 'cir' }, !ssk.invocation.modelInvocable ? h('span', { className: 'cflag' }, '仅手动') : null, usedMap[ssk.name] ? h('span', { className: 'cused' }, '用过 ' + usedMap[ssk.name].count) : null)
                ))
              )
            })),
        h('div', { className: 'foot' }, h('b', null, '一个目录。'), '场景分类与中文说明来自旧「技能地图」（62 条，已并入）；其余 9 个用 description 兜底，归「未归类」。这里就是唯一的 skill 列表，不再有别的地图。')
      )
    }

    function CATEGORY_COLOR(id) {
      return { writing: '#8a75b5', think: '#477f9b', review: '#b0863e', dev: '#6f8f58', frontend: '#3f897c', vercel: '#4c69a0', local: '#8a8566', other: '#8d9990' }[id] || '#8d9990'
    }

    function V4Maint({ catalog, usage, checkups, checkupsErr, loading, error, onRetry, onOpenSkill, onShowUnused, onShowRecent, memory }) {
      const [sub, setSub] = useState(memory && memory.sub ? memory.sub : 'clues')
      useEffect(() => { if (memory) memory.sub = sub }, [sub])
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!catalog || !usage) return h('div', { className: 'dshsr-loading' }, loading ? '正在读取目录与用量…' : T.empty)
      const top = usage.top || []
      const checkupItems = checkups && checkups.items ? checkups.items : []
      const hasCheckups = checkupItems.length > 0
      const usedSet = new Set(top.map((x) => x.name))
      const stale = (catalog.skills || []).filter((s) => { const age = ageDaysOf(s); return age != null && age > 180 }).sort((a, b) => ageDaysOf(b) - ageDaysOf(a))
      const staleUnused = stale.filter((s) => !usedSet.has(s.name))
      const light = top.filter((x) => x.count <= 2)
      const maxTopLocal = top.length ? top[0].count : 1
      const switchBar = h('div', { className: 'subtabs' },
        h('button', { type: 'button', className: sub === 'clues' ? 'on' : '', onClick: () => setSub('clues') }, '线索 · 现在能看清的'),
        h('button', { type: 'button', className: sub === 'exam' ? 'on' : '', onClick: () => setSub('exam') }, '体检记录 · DSH 判断的')
      )

      if (sub === 'exam') {
        let exam
        if (checkupsErr) exam = h(ErrorBox, { message: checkupsErr, onRetry })
        else if (!checkups) exam = h('div', { className: 'dshsr-loading' }, loading ? '正在读体检记录…' : T.empty)
        else if (checkupItems.length === 0) exam = h('div', { className: 'emptyexam' }, h('div', { className: 'eico' }, '＋'), h('h3', null, '还没有体检记录'), h('p', null, '「需要升级 / 可以清理 / 已经过时」不是统计题，要由 DSH 看过 skill 的内容、对照当前版本或文档后才能回答。你可以从对话里说「给 skill 做一次体检」。'), h('p', { className: 'hint' }, '没有记录 = 没有检查过，不是“没问题”。体检由 DSH 做，台账只展示。'))
        else exam = h('div', null, checkupItems.map((it) => {
          const kind = CHECKUP_KIND[it.kind] || ['结论', '']
          const vc = kind[1] === 'bad' ? ' bad' : kind[1] === 'ok' ? ' ok' : ''
          return h('article', { key: it.id, className: 'examcard' },
            h('div', { className: 'examhead' }, h('b', null, it.skill), h('span', { className: 'verdict' + vc }, kind[0]), h('span', { className: 'examfoot', style: { margin: '0 0 0 auto' } }, fmtFull(it.checkedAt || null))),
            it.summary ? h('p', { className: 'examsummary' }, it.summary) : null,
            it.basis && it.basis.length ? h('div', { className: 'exambasis' }, it.basis.map((b, i) => h('div', { key: i }, '· ' + b))) : null,
            h('div', { className: 'examfoot' }, '检查者 ' + (it.actor || 'DSH') + (it.sessionTitle ? ' · 会话《' + it.sessionTitle + '》' : '') + (it.sessionId ? ' · ' + it.sessionId : ''), it.sources && it.sources.length ? ' · ' : null, it.sources && it.sources.length ? it.sources.map((src, i2) => h(React.Fragment, { key: i2 }, i2 > 0 ? ' · ' : '', h('a', { href: src.url, target: '_blank', rel: 'noreferrer', className: 'textlink' }, src.label))) : null)
          )
        }))
        return h('div', null, switchBar, h('div', { className: 'sectiontitle' }, h('div', null, h('h2', null, '体检记录'), h('p', null, 'DSH 看过内容后写下的结论、依据和时间。台账只展示。')), hasCheckups ? h('span', { className: 'tot' }, checkupItems.length + ' 条') : null), exam,
          h('div', { className: 'foot' }, h('b', null, '怎么触发'), '　你开口；或 DSH 在要动 skill 前 / 改完之后 / 使用异常之后自己查。没有后台定时，也没有“开始体检”按钮。'))
      }

      return h('div', null, switchBar,
        h('div', { className: 'qgrid' },
          h('section', { className: 'qcard' }, h('div', { className: 'qtop' }, h('span', { className: 'qno' }, '01'), h('span', { className: 'qkind' }, '统计')), h('h3', null, '哪些用得最多？'), h('div', { className: 'qanswer' }, usage.totalCalls.toLocaleString(), h('small', null, '次调用 · 近 ' + usage.days + ' 天')), h('p', null, usage.usedCount + ' 个 skill 用过' + (top[0] ? ' · 最常用的是 ' : '') + (top[0] ? top[0].name : '') + (top[0] ? '（' + top[0].count + ' 次）' : '') + '。'), h('div', { className: 'bars', style: { marginTop: 8 } }, top.slice(0, 4).map((x) => h('div', { key: x.name, className: 'barrow' }, h('button', { type: 'button', className: 'bn', onClick: () => onOpenSkill(x.name) }, x.name), h('span', { className: 'bd' }, h('i', { style: { width: Math.max(4, Math.round(100 * x.count / maxTopLocal)) + '%' } })), h('span', { className: 'bc' }, x.count)))), h('div', { className: 'qlink' }, h('button', { type: 'button', className: 'textlink', onClick: onShowRecent }, '看完整排行 →'))),
          h('section', { className: 'qcard' }, h('div', { className: 'qtop' }, h('span', { className: 'qno' }, '02'), h('span', { className: 'qkind' }, '统计')), h('h3', null, '哪些没怎么用？'), h('div', { className: 'qanswer' }, usage.unusedCount, h('small', null, '个近 ' + usage.days + ' 天没被调用过')), h('p', null, '还有 ' + light.length + ' 个只叫过 1–2 次：' + light.map((x) => x.name).join('、') + '。'), h('div', { className: 'qlink', style: { marginTop: 'auto' } }, h('button', { type: 'button', className: 'textlink', onClick: onShowUnused }, '看这 ' + usage.unusedCount + ' 个未用的 →')))
        ),
        h('div', { className: 'qgrid three' },
          h('section', { className: 'qcard' }, h('div', { className: 'qtop' }, h('span', { className: 'qno' }, '03'), h('span', { className: 'qkind judge' }, '判断')), h('h3', null, '哪些需要升级？'), h('div', { className: 'qanswer small' }, hasCheckups ? '已有 ' + checkupItems.length + ' 条体检记录' : '还没有可靠依据'), h('p', null, stale.length + ' 个本地文件超过 180 天没改过，是最初的线索。', h('b', null, '旧 ≠ 需要升级。')), h('details', { className: 'qdetails' }, h('summary', null, '为什么这样答'), h('p', null, '本地没有版本号，也没有可比对的上游来源。要 DSH 对照当前版本 / 文档看一遍，再把结论和依据写下。'), h('button', { type: 'button', className: 'textlink', onClick: () => setSub('exam') }, '看体检记录 →'))),
          h('section', { className: 'qcard' }, h('div', { className: 'qtop' }, h('span', { className: 'qno' }, '04'), h('span', { className: 'qkind judge' }, '线索')), h('h3', null, '哪些可以清理、删除？'), h('div', { className: 'qanswer' }, staleUnused.length, h('small', null, '个先看一眼的候选')), h('p', null, '近 ' + usage.days + ' 天没用 + 超过 180 天没改 + 本机文件。只是候选，', h('b', null, '不是建议删除'), '。'), h('details', { className: 'qdetails' }, h('summary', null, '看候选'), h('div', { className: 'qchips' }, staleUnused.slice(0, 14).map((ss) => h('button', { key: ss.name, type: 'button', className: 'uchip', onClick: () => onOpenSkill(ss.name) }, ss.name))), h('p', null, '删不删由你定。真要清理，在对话里让 DSH 做，动作会记到「改过什么」。'))),
          h('section', { className: 'qcard' }, h('div', { className: 'qtop' }, h('span', { className: 'qno' }, '05'), h('span', { className: 'qkind judge' }, '判断')), h('h3', null, '哪些已经过时？'), h('div', { className: 'qanswer small' }, hasCheckups ? '已有 ' + checkupItems.length + ' 条体检记录' : '还不能回答'), h('p', null, '过时不是“文件旧”，是内容跟不上现在的版本 / 文档。不能靠时间或调用次数猜。'), h('details', { className: 'qdetails' }, h('summary', null, '什么时候能有答案'), h('p', null, '等 DSH 体检记录：对照了什么、结论、时间、哪个会话。没有记录，就不下结论。'), h('button', { type: 'button', className: 'textlink', onClick: () => setSub('exam') }, '看体检记录 →')))
        ),
        h('div', { className: 'exambanner' }, h('div', null, h('div', { className: 'et' }, 'DSH 体检记录 · ' + (hasCheckups ? checkupItems.length + ' 条' : '还没有')), h('p', null, '升级 / 清理 / 过时是判断题，等 DSH 看过才算数。')), h('button', { type: 'button', className: 'ftap', onClick: () => setSub('exam') }, '打开体检记录 →')),
        h('div', { className: 'foot' }, h('b', null, '这一页只做三件事：'), '算清楚用过多少次、指出很久没改的线索、告诉你想下判断还缺什么。它不替你把“旧”叫成“过时”，也不替你做“删”的决定。')
      )
    }

    function V4ChangeField({ change }) {
      if (change.field === 'body') {
        const d = diffLines(change.before, change.after)
        const rows = []
        const max = 14
        d.removed.slice(0, max).forEach((l, i) => rows.push(h('div', { key: 'r' + i, className: 'dl del' }, h('span', { className: 'mono' }, '−'), h('span', null, l || ' '))))
        d.added.slice(0, max).forEach((l, i) => rows.push(h('div', { key: 'a' + i, className: 'dl add' }, h('span', { className: 'mono' }, '+'), h('span', null, l || ' '))))
        return h('div', null, h('div', { className: 'smallnote', style: { margin: '2px 0 3px' } }, 'SKILL.md 正文变了 · − ' + d.removed.length + ' 行 / + ' + d.added.length + ' 行（只列不同行）'), h('div', { className: 'diff' }, rows.length ? rows : h('div', { className: 'dl' }, h('span', null, '（只有顺序或空白变化）'))), d.removed.length > max || d.added.length > max ? h('div', { className: 'smallnote' }, '还有 ' + Math.max(0, d.removed.length - max) + ' 行删除 / ' + Math.max(0, d.added.length - max) + ' 行新增未列出') : null)
      }
      if (change.field === 'description' || change.field === 'whenToUse') {
        return h('div', { className: 'diff' }, h('div', { className: 'dl del' }, h('span', { className: 'mono' }, '− ' + fieldLabel(change.field)), h('span', null, change.before || '（空）')), h('div', { className: 'dl add' }, h('span', { className: 'mono' }, '+ ' + fieldLabel(change.field)), h('span', null, change.after || '（空）')))
      }
      return h('div', { className: 'diff' }, h('div', { className: 'dl del' }, h('span', { className: 'mono' }, '− ' + fieldLabel(change.field)), h('span', null, String(change.before))), h('div', { className: 'dl add' }, h('span', { className: 'mono' }, '+ ' + fieldLabel(change.field)), h('span', null, String(change.after))))
    }

    function V4Changes({ changes, loading, error, onRetry }) {
      if (error) return h(ErrorBox, { message: error, onRetry })
      if (!changes) return h('div', { className: 'dshsr-loading' }, loading ? '正在比对 skill 的最近变化…' : T.empty)
      const events = changes.events || []
      const head = h('div', { className: 'sectiontitle' }, h('div', null, h('h2', null, '改过什么'), h('p', null, 'DSH 对 skill 做过的事：改前 → 改后、谁改的。从 ' + fmtFull(changes.baselineAt) + ' 首次观察开始记。')))
      if (events.length === 0) return h('div', null, head, h('div', { className: 'emptychanges' }, h('div', { className: 'ec' }, '◇'), h('h3', null, '还没有观察到改动'), h('p', null, '现在在跟踪 ' + changes.trackedSkills + ' 个 skill。以后 description / 调用权限 / SKILL.md 正文有变化，会在这里留下改前和改后。', h('br'), '只有同一观察时间窗内，确实写入了精确 SKILL.md 的会话工具记录，才标「DSH 改的」，否则「未归因」。'), h('p', { className: 'smallnote', style: { marginTop: 8 } }, '观察时间：' + fmtFull(changes.observedAt))), h('div', { className: 'foot' }, '插件只在读取时做快照比对；不改 skill、不启停、不删除。没有观察到的改动不会出现在这里。'))
      return h('div', null, head, events.map((ev) => h('article', { key: ev.id, className: 'change' },
        h('h3', null, ev.name + ' · ' + (ev.kind === 'added' ? '新出现的 skill' : ev.kind === 'removed' ? '消失的 skill' : '内容变了')),
        h('div', { className: 'cm' }, fmtTime(ev.at) + ' · ' + (ev.actor === 'DSH' ? 'DSH 改的' : '未归因'), ev.attribution ? ' · 会话《' + (ev.attribution.sessionTitle || ev.attribution.sessionId) + '》第 ' + ev.attribution.turn + ' 轮 · ' + (ev.attribution.tool || '') : ''),
        ev.changes && ev.changes.length > 0 ? ev.changes.map((ch, i) => h(V4ChangeField, { key: i, change: ch })) : null,
        h('div', { className: 'cm', style: { marginTop: 8 } }, ev.attribution ? '写入动作来自会话工具记录；只说明谁写了文件，不解释“为什么”。' : '在插件可查的会话工具记录里，没有找到同一时间段内改写该文件的记录。插件看不到触发原因，就不补写。')
      )), h('div', { className: 'foot' }, '插件只在读取时做快照比对；不改 skill、不启停、不删除。'))
    }

    /* ------------------------------------------------------------- main page */
    function SkillRecordPage(props) {
      const [tab, setTab] = useState('recent')
      const [tick, setTick] = useState(0)
      const [selected, setSelected] = useState(null)
      const [catalog, setCatalog] = useState(null)
      const [catalogErr, setCatalogErr] = useState(null)
      const [usage, setUsage] = useState(null)
      const [usageErr, setUsageErr] = useState(null)
      const [changes, setChanges] = useState(null)
      const [changesErr, setChangesErr] = useState(null)
      const [checkups, setCheckups] = useState(null)
      const [checkupsErr, setCheckupsErr] = useState(null)
      const [allRev, setAllRev] = useState(0)
      const allMemory = useRef({ query: '', filter: 'all', category: 'all' })
      const maintMemory = useRef({ sub: 'clues' })
      const [loading, setLoading] = useState(false)
      const loadCount = useRef(0)
      const beginLoad = useCallback(() => { loadCount.current += 1; setLoading(true) }, [])
      const endLoad = useCallback(() => { loadCount.current = Math.max(0, loadCount.current - 1); if (loadCount.current === 0) setLoading(false) }, [])

      const loadCatalog = useCallback(() => {
        beginLoad()
        return fetchJson('/catalog').then((d) => { setCatalog(d); setCatalogErr(null); return d }).catch((e) => setCatalogErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadUsage = useCallback(() => {
        beginLoad()
        return fetchJson('/usage', { days: 7 }).then((d) => { setUsage(d); setUsageErr(null); return d }).catch((e) => setUsageErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadChanges = useCallback(() => {
        beginLoad()
        return fetchJson('/changes').then((d) => { setChanges(d); setChangesErr(null); return d }).catch((e) => setChangesErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadCheckups = useCallback(() => {
        beginLoad()
        return fetchJson('/checkups').then((d) => { setCheckups(d); setCheckupsErr(null); return d }).catch((e) => setCheckupsErr(e.message || String(e))).finally(endLoad)
      }, [])

      useEffect(() => {
        if (tab === 'recent') loadUsage()
        else if (tab === 'all') { loadCatalog(); loadUsage() }
        else if (tab === 'maint') { loadCatalog(); loadUsage(); loadCheckups() }
        else if (tab === 'changes') loadChanges()
      }, [tab, tick])

      const refresh = () => {
        setCatalog(null); setChanges(null); setUsage(null)
        setCatalogErr(null); setChangesErr(null); setUsageErr(null)
        setCheckups(null); setCheckupsErr(null)
        setTick((x) => x + 1)
        if (selected) { loadCatalog(); loadUsage() }
      }

      const selectSkill = (name) => {
        setSelected(String(name))
        if (!catalog) loadCatalog()
        if (!usage) loadUsage()
      }

      useEffect(() => {
        if (pendingSkill) { const n = pendingSkill; pendingSkill = null; selectSkill(n) }
      }, [])

      const [turnDrawer, setTurnDrawer] = useState(null)
      const closeDrawer = useCallback(() => setTurnDrawer(null), [])

      const skillObj = selected && catalog ? catalog.skills.find((s) => s.name === selected) : null

      let content
      if (selected) {
        if (!catalog) content = catalogErr ? h(ErrorBox, { message: catalogErr, onRetry: loadCatalog }) : h('div', { className: 'dshsr-loading' }, '正在读 skill 资料…')
        else if (!skillObj) content = h(EmptyNote, null, '目录里现在没有名为 ' + selected + ' 的 skill。它可能已被重命名或移除。')
        else content = h(SkillDetail, { skill: skillObj, catalog, usage, usageErr, onBack: () => setSelected(null), onOpenRecent: (r) => setTurnDrawer({ sessionId: r.sessionId, turn: r.turn }) })
      } else if (tab === 'recent') {
        content = h(RecentTab, { usage, loading, error: usageErr, onRetry: loadUsage, onOpenSkill: selectSkill, onOpenTurn: (sessionId, turn) => setTurnDrawer({ sessionId, turn }) })
      } else if (tab === 'all') {
        content = h(AllSkillsTab, { key: allRev, catalog, usage, loading, error: catalogErr || usageErr, onRetry: () => { loadCatalog(); loadUsage() }, onOpenSkill: selectSkill, memory: allMemory.current })
      } else if (tab === 'maint') {
        content = h(MaintTab, { catalog, usage, checkups, checkupsErr, loading, error: catalogErr || usageErr, onRetry: () => { loadCatalog(); loadUsage(); loadCheckups() }, onOpenSkill: selectSkill, memory: maintMemory.current, onShowUnused: () => { allMemory.current.query = ''; allMemory.current.filter = 'unused'; allMemory.current.category = 'all'; setAllRev((v) => v + 1); setTab('all') } })
      } else {
        content = h(ChangesTab, { changes, loading, error: changesErr, onRetry: loadChanges })
      }

      return h('div', { className: 'dshsr-page' },
        h('style', null, CSS),
        h('div', { className: 'dshsr-inner' },
          h('header', { className: 'dshsr-head' },
            h('div', null,
              h('h1', { className: 'dshsr-title' }, T.title),
              h('p', { className: 'dshsr-sub' }, T.subtitle)
            ),
            h('div', { className: 'dshsr-headright' },
              h('span', { className: 'dshsr-scope' }, T.readonly),
              h('button', { type: 'button', className: 'dshsr-btn', onClick: refresh, disabled: loading }, loading ? T.refreshing : T.refresh)
            )
          ),
          selected ? null : h('nav', { className: 'dshsr-tabs', role: 'tablist', 'aria-label': 'Skill 台账视图' },
            ['recent', 'all', 'maint', 'changes'].map((k) => h('button', {
              key: k, type: 'button', role: 'tab', 'aria-selected': tab === k, className: 'dshsr-tab' + (tab === k ? ' on' : ''),
              onClick: () => { if (k === 'all') { allMemory.current.query = ''; allMemory.current.filter = 'all'; allMemory.current.category = 'all'; setAllRev((v) => v + 1) } setTab(k) },
            }, T.tabs[k]))
          ),
          h('main', null, content)
        ),
        turnDrawer ? h(TurnDetailDrawer, {
          sessionId: turnDrawer.sessionId, turn: turnDrawer.turn,
          onClose: closeDrawer,
          onOpenSkill: (name) => { closeDrawer(); selectSkill(name) },
        }) : null
      )
    }


    function SkillRecordPageV4(props) {
      const [tab, setTab] = useState('recent')
      const [tick, setTick] = useState(0)
      const [selected, setSelected] = useState(null)
      const [catalog, setCatalog] = useState(null)
      const [catalogErr, setCatalogErr] = useState(null)
      const [usage, setUsage] = useState(null)
      const [usageErr, setUsageErr] = useState(null)
      const [changes, setChanges] = useState(null)
      const [changesErr, setChangesErr] = useState(null)
      const [checkups, setCheckups] = useState(null)
      const [checkupsErr, setCheckupsErr] = useState(null)
      const [allRev, setAllRev] = useState(0)
      const allMemory = useRef({ query: '', filter: 'all', category: 'all' })
      const maintMemory = useRef({ sub: 'clues' })
      const [loading, setLoading] = useState(false)
      const loadCount = useRef(0)
      const beginLoad = useCallback(() => { loadCount.current += 1; setLoading(true) }, [])
      const endLoad = useCallback(() => { loadCount.current = Math.max(0, loadCount.current - 1); if (loadCount.current === 0) setLoading(false) }, [])

      const loadCatalog = useCallback(() => {
        beginLoad()
        return fetchJson('/catalog').then((d) => { setCatalog(d); setCatalogErr(null); return d }).catch((e) => setCatalogErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadUsage = useCallback(() => {
        beginLoad()
        return fetchJson('/usage', { days: 7 }).then((d) => { setUsage(d); setUsageErr(null); return d }).catch((e) => setUsageErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadChanges = useCallback(() => {
        beginLoad()
        return fetchJson('/changes').then((d) => { setChanges(d); setChangesErr(null); return d }).catch((e) => setChangesErr(e.message || String(e))).finally(endLoad)
      }, [])
      const loadCheckups = useCallback(() => {
        beginLoad()
        return fetchJson('/checkups').then((d) => { setCheckups(d); setCheckupsErr(null); return d }).catch((e) => setCheckupsErr(e.message || String(e))).finally(endLoad)
      }, [])

      useEffect(() => {
        if (tab === 'recent') loadUsage()
        else if (tab === 'all') { loadCatalog(); loadUsage() }
        else if (tab === 'maint') { loadCatalog(); loadUsage(); loadCheckups() }
        else if (tab === 'changes') loadChanges()
      }, [tab, tick])

      const refresh = () => {
        setCatalog(null); setChanges(null); setUsage(null)
        setCatalogErr(null); setChangesErr(null); setUsageErr(null)
        setCheckups(null); setCheckupsErr(null)
        setTick((x) => x + 1)
        if (selected) { loadCatalog(); loadUsage() }
      }

      const selectSkill = (name) => {
        setSelected(String(name))
        if (!catalog) loadCatalog()
        if (!usage) loadUsage()
      }

      useEffect(() => {
        if (pendingSkill) { const n = pendingSkill; pendingSkill = null; selectSkill(n) }
      }, [])

      const [turnDrawer, setTurnDrawer] = useState(null)
      const closeDrawer = useCallback(() => setTurnDrawer(null), [])
      const skillObj = selected && catalog ? catalog.skills.find((s) => s.name === selected) : null

      let content
      if (selected) {
        const back = h('button', { type: 'button', className: 'back', onClick: () => setSelected(null) }, '← 全部 skill')
        if (!catalog) content = h(React.Fragment, null, back, catalogErr ? h(ErrorBox, { message: catalogErr, onRetry: loadCatalog }) : h('div', { className: 'dshsr-loading' }, '正在读 skill 资料…'))
        else if (!skillObj) content = h(React.Fragment, null, back, h(EmptyNote, null, '目录里现在没有名为 ' + selected + ' 的 skill。它可能已被重命名或移除。'))
        else content = h(V4SkillDetail, { skill: skillObj, catalog, usage, usageErr, onBack: () => setSelected(null), onOpenRecent: (r) => setTurnDrawer({ sessionId: r.sessionId, turn: r.turn }) })
      } else if (tab === 'recent') {
        content = h(V4Recent, { usage, loading, error: usageErr, onRetry: loadUsage, onOpenSkill: selectSkill, onOpenTurn: (sessionId, turn) => setTurnDrawer({ sessionId, turn }), onShowUnused: () => { allMemory.current.query = ''; allMemory.current.filter = 'unused'; allMemory.current.category = 'all'; setAllRev((v) => v + 1); setTab('all') } })
      } else if (tab === 'all') {
        content = h(V4AllSkills, { key: allRev, catalog, usage, loading, error: catalogErr || usageErr, onRetry: () => { loadCatalog(); loadUsage() }, onOpenSkill: selectSkill, memory: allMemory.current })
      } else if (tab === 'maint') {
        content = h(V4Maint, { catalog, usage, checkups, checkupsErr, loading, error: catalogErr || usageErr, onRetry: () => { loadCatalog(); loadUsage(); loadCheckups() }, onOpenSkill: selectSkill, memory: maintMemory.current, onShowUnused: () => { allMemory.current.query = ''; allMemory.current.filter = 'unused'; allMemory.current.category = 'all'; setAllRev((v) => v + 1); setTab('all') }, onShowRecent: () => setTab('recent') })
      } else {
        content = h(V4Changes, { changes, loading, error: changesErr, onRetry: loadChanges })
      }

      const header = h('div', { className: 'topline' },
        h('div', null,
          h('div', { className: 'eyebrow' }, 'SKILL LEDGER'),
          h('h1', { className: 'title' }, T.title),
          h('p', { className: 'sub' }, T.subtitle)
        ),
        h('div', { className: 'topright' },
          h('span', { className: 'quietpill' }, T.readonly),
          h('button', { type: 'button', className: 'iconbtn', onClick: refresh, disabled: loading }, loading ? T.refreshing : T.refresh)
        )
      )
      const tabs = selected ? null : h('div', { className: 'tabsrow' },
        h('div', { className: 'seg' }, ['recent', 'all', 'maint', 'changes'].map((k) => h('button', {
          key: k, type: 'button', 'aria-current': tab === k ? 'page' : undefined, className: tab === k ? 'on' : '',
          onClick: () => { if (k === 'all') { allMemory.current.query = ''; allMemory.current.filter = 'all'; allMemory.current.category = 'all'; setAllRev((v) => v + 1) } setTab(k) },
        }, T.tabs[k]))),
        h('span', { className: 'tabmeta' }, '近 7 天 · 数据截至 ' + (usage && usage.generatedAt ? fmtTime(usage.generatedAt) : '—'))
      )

      return h('div', { className: 'dshsr-page v4-root' },
        h('style', null, CSS + CSS4 + CSS5),
        h('div', { className: 'page' }, header, tabs, content),
        turnDrawer ? h(V4TurnDetailDrawer, { sessionId: turnDrawer.sessionId, turn: turnDrawer.turn, onClose: closeDrawer, onOpenSkill: (name) => { closeDrawer(); selectSkill(name) } }) : null
      )
    }

    /* ---------------------------------------------------------------- glyphs */
    function Glyph(props) {
      const size = props.size || 16
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 2.2, y: 1.6, width: 11.6, height: 12.8, rx: 2, stroke: 'currentColor', strokeWidth: 1.2 }),
        h('rect', { x: 2.2, y: 1.6, width: 3.2, height: 12.8, rx: 1.2, fill: 'currentColor', opacity: 0.28 }),
        h('path', { d: 'M7.4 5.2h4.2M7.4 8h3.4M7.4 10.8h4.2', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round' })
      )
    }

    /* ------------------------------------------------------------------ apply */
    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'skill-record: dictionaries')
        const t = ctx.locale.bind(NS)

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 27, label: () => t('panel'), locale: NS,
        }, Glyph)), 'skill-record: sidebar entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, SkillRecordPageV4)), 'skill-record: page')

        ctx.effect(() => ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail', id: 'skill-record-turn-tail', order: 40, locale: NS,
          inject: (sessionId) => ({
            sessionId,
            onOpenSkill: (name) => { pendingSkill = String(name); try { ctx.layout.selectPanel(PANEL_ID) } catch {} },
          }),
        }, V4SkillRecordChip)), 'skill-record: turn tail')

        ctx.effect(() => ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock', id: 'skill-record-live', order: 25, locale: NS,
          inject: (sessionId) => ({
            sessionId,
            onOpenSkill: (name) => { pendingSkill = String(name); try { ctx.layout.selectPanel(PANEL_ID) } catch {} },
          }),
        }, LiveSkillDock)), 'skill-record: live skill dock')

        ctx.effect(() => () => {
          try {
            const info = ctx.layout.panelInfo && ctx.layout.panelInfo.getSnapshot ? ctx.layout.panelInfo.getSnapshot() : null
            if (info && info.activePanelId === PANEL_ID) ctx.layout.selectPanel(null)
          } catch {}
        }, 'skill-record: leave own panel')
      },
    }
  },
})
