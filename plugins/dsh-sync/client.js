window.__ModuleLoader__.load({
  id: 'dsh-sync',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const PKG = 'dsh-sync'
    const NS = 'dshSync'
    const PANEL_ID = PKG
    const STATUS_ROUTE = '/dsh-sync/status'
    const PUSH_ROUTE = '/dsh-sync/push'
    const FETCH_ROUTE = '/dsh-sync/fetch'
    const CONFIG_ROUTE = '/dsh-sync/config'
    const SEC_MILLIS = 1000
    const PRESETS = [900, 1800, 3600, 21600]
    const DEFAULT_DRAFT = { mode: 'manual', remote: '', branch: 'main', seconds: '1800', custom: false }

    const DICT = {
      zh: {
        panel: '配置同步', title: '配置同步', eyebrow1: 'DSH PROFILE', eyebrow2: 'PRIVATE SYNC',
        ledeA: '插件与设置，都妥善留在私有仓库里。', ledeB: '换一台 Mac，也能原样接上。',
        privateRepo: '私有 GitHub 仓库', privateOnly: '仅你可见',
        heroKicker: 'SYNC HEALTH', heroKickerZh: '同步健康',
        badgeOK: '运行正常', badgeWarn: '需要留意', badgeError: '同步失败', badgeIssue: '需要设置', badgeLoading: '正在读取',
        badgeAhead: (n) => `${n} 个提交待推送`, badgeBehind: '远端有新提交', badgeStale: '核验已过期', badgeFailedBefore: '上次同步失败', badgeUnavailable: '读取失败', badgeLinkUnknown: '对齐待确认',
        heroOK: '同步运行正常。', heroWarn: '同步需要留意。', heroError: '最近一次同步失败。', heroIssue: '同步还没准备就绪。', heroUnavailable: '暂时读不到同步状态。', heroLoading: '正在读取同步状态…',
        heroWarnAhead: (n) => `本机有 ${n} 个提交还没推送。`, heroWarnBehind: (n) => `远端有 ${n} 个新提交。`, heroWarnStale: '自动核验比预期晚了。', heroLinkUnknown: '远端对齐还没确认。',
        warningAheadLabel: (n) => `${n} 个本机提交待推送`,
        warningAheadDetail: (next, manual, n) => `${n === 1 ? '这个提交' : '这些提交'}已保存在本机，但远端还没有收到。${manual ? '自动同步已关闭；需要时点「立即同步」推送。' : `${next ? `下一轮自动同步预计 ${next} 会推送；` : '下一轮自动同步会尝试推送；'}不想等可以直接点「立即同步」。`}`,
        warningBehindLabel: (n) => `远端有 ${n} 个新提交`,
        warningBehindDetail: '本机还没有收到这些提交。点「检查远端」可以查看；同步只推不拉，不会自动覆盖本机。',
        warningStaleLabel: '自动核验已超过预期时间',
        warningStaleDetail: (interval) => `距上次成功核验已超过 1.5 个同步周期（${interval}）。自动同步可能没有按时执行；可以点「立即同步」重试。`,
        warningLinkLabel: '尚未确认远端对齐',
        warningLinkDetail: (branch) => `还没有建立或确认 origin/${branch} 的跟踪关系，主分支暂不能判定为与远端一致。点「立即同步」推送并回读远端 SHA 后会确认。`,
        aligned: '主分支与远端一致', remoteBehind: (n) => `远端有 ${n} 个新提交`, aheadLocal: (n) => `本机领先远端 ${n} 个提交`, alignmentUnknown: '尚未核对远端对齐',
        recentCommit: '最近提交', noLocalCommit: '尚无本机提交',
        lastVerify: '上次同步核验', autoCadence: '自动节奏', pendingLabel: '本机待提交',
        verifiedReadback: (sha) => `已回读远端 · ${sha}`, noVerify: '还没有完成过同步核验',
        nextExpected: (time) => `下一次预计 ${time}`, noNextRun: '等待下一次自动排程', manualOnly: '只在点「立即同步」时推送',
        unitFiles: '个文件', pendingNext: '下一轮自动一起带上', pendingManual: '点「立即同步」时会带上', pendingNone: '本机没有待提交改动',
        syncNow: '立即同步', retryNow: '重试同步', checkRemote: '检查远端', syncing: '正在同步…', checking: '正在检查…', saving: '正在保存…', reload: '重新读取', reloading: '正在读取…',
        syncBusy: '同步正在进行中，请稍候，不要重复点击。', reloaded: '已重新读取同步状态。', reloadFailed: '重新读取失败：', refreshFailed: '操作已完成，但状态刷新失败；请重新读取或稍后再试。',
        fetchFailed: '检查远端失败', confirmRefreshFailed: '读不到最新状态，请稍后再试；本次同步尚未开始。',
        edit: '编辑同步设置', closeNotice: '关闭提示',
        failCount: (n) => `已连续 ${n} 次失败`, failTimes: (n) => `${n} 次失败`, issueLabel: '同步状态异常', failureNoDetail: '上一次同步尝试没有成功返回原因，下一轮会再试；请以远端核验结果为准。', autoRetry: '下一轮自动同步会再试。', manualRetry: '请在方便时点「重试同步」。',
        settingsOverline: 'SYNC SETTINGS', settingsZh: '同步设置', settingsHeading: '按你的节奏，稳妥同步。', profileChip: '这份 profile',
        modeLabel: '触发方式', modeHint: '自动省心，手动可控。', modeManual: '手动', modeAuto: '自动', modeManualDesc: '只在点「立即同步」时', modeAutoDesc: '按间隔检查并推送',
        intervalLabel: '自动同步间隔', exactSeconds: (n) => `= ${n} 秒`, branchLabel: '目标分支', remoteLabel: '私有远端仓库',
        intervalHint: (last, next) => last && next ? `上次核验 ${last}，下一次预计约 ${next}。` : last ? `上次核验 ${last}，等待下一次自动排程。` : '当前为自动，等待第一次核验。',
        intervalManualHint: '当前为手动，间隔暂不生效。', branchHint: (branch) => `推送并回读 origin/${branch}，确认远端 SHA。`,
        intervalEvery: (n, unit) => unit === 'h' ? `每 ${n} 小时` : `每 ${n} 分钟`, intervalExact: (m, s) => `每 ${m} 分 ${s} 秒`, custom: '自定义…', customSeconds: '自定义秒数（≥ 60）', seconds: '秒',
        copied: '已复制', copy: '复制', copyFailed: '复制失败，请手动选取仓库地址。',
        remoteHint: '只把这份 profile 的插件与设置推送到这里；凭据、登录态、会话和 node_modules 不进入仓库。',
        save: '保存设置', savedState: '设置已保存，与运行中一致', unsaved: '有未保存的修改', restore: '恢复上次保存', noChanges: '没有需要保存的更改',
        savedAuto: '已保存：自动同步将在下一轮生效', savedManual: '已保存：已切换为手动同步，不会再自动推送', saveFailed: '保存失败',
        checkInterval: '自动同步间隔至少 60 秒。', checkRemoteField: '自动模式需要填写私有远端仓库地址。', checkBranch: '请填写目标分支。', invalidNumber: '请输入有效的秒数。',
        checkRemoteCredentials: '仓库地址不能包含密码或 Token；请用 SSH 或系统 Git 凭据助手登录，不要把这些写进地址。', checkRemoteInvalid: '请填写有效的仓库地址（HTTPS 或 SSH）。',
        pendingOverline: 'LOCAL CHANGES', pendingZh: '本机改动', pendingTitleA: '还有', pendingTitleB: '个文件', pendingTitleC: '等待提交',
        pendingBadge: '待同步', cleanBadge: '已一致', notFailure: '这不是同步失败。',
        pendingAfter: '它们还在本机，下一轮自动同步会一起提交。', pendingAfterManual: '它们还在本机，点「立即同步」时会一起提交。',
        cleanHeading: '一切已同步。', cleanTitle: '本机没有待提交改动。', cleanBody: '已与远端一致。下一轮只会做一次核验。',
        configRegister: '配置注册', profileFile: 'profile 文件', pluginSource: '插件源码', tempPage: '临时页面', skillFile: '技能文件', localFile: '本机文件', filesCount: (n) => `${n} 个文件`,
        expandAll: (n) => `展开全部 ${n} 个文件`, expandShown: (n) => `展开已列出的 ${n} 个文件`, collapseFiles: '收起文件清单', truncated: (total, n) => `共 ${total} 项，仅列出前 ${n} 项；其余会在确认时一起提交。`, nextAuto: '下一轮自动同步', autoOff: '自动同步已关闭', approx: (t) => `约 ${t}`, manualTrigger: '需手动触发', onlyPrivate: '只进私有仓库',
        recentOverline: 'RECENT', recentTitle: '最近记录', recentSub: '本机提交与 DSH 同步核验分开记，不再把时间混在一起。',
        tagCommit: '本机提交', tagVerify: '核验记录', tagPlan: '计划', tagFailure: '失败', tagManual: '手动', tagPending: '待处理',
        verifiedLine: 'DSH 同步核验成功 · 回读远端 SHA', noVerifyLine: '尚未完成第一次 DSH 同步核验', failedLine: (msg) => `DSH 同步失败 · ${msg}`,
        nextPlanLabel: '下一轮自动同步', nextPlanCarry: (n) => `下一轮自动同步 · 把 ${n} 个待提交文件一起带上`, nextPlanCheck: '下一轮自动同步 · 核验远端与本地状态', manualPlan: '自动同步已关闭 · 需要时点「立即同步」', noPlan: '填写私有远端后可开启自动节奏',
        localOnlyLabel: 'LOCAL ONLY', privacyTitle: '这些，留在这台 Mac。', privacyBody: '仓库只带走插件与设置。下面这些只在本机：', chipCreds: '凭据', chipLogin: '登录态', chipSessions: '会话记录', chipNode: 'node_modules',
        footTitle: 'DSH · 配置同步 · 轻量同步控制台', footRight: 'PRIVATE BY DEFAULT',
        noticeClose: '关闭提示', noticeFetchIncoming: (n) => `远端有 ${n} 个新提交，先检查再决定下一步。`, noticeFetchNone: '远端没有新内容，已核对。',
        noticePushed: '已提交并推送', noticeClean: '没有需要同步的改动', noticePushFailed: '同步失败', remoteAhead: (n) => `远端有 ${n} 个新提交，先检查远端再处理`,
        confirmEyebrow: 'CONFIRM SYNC', confirmTitle: (n) => `还有 ${n} 个文件未提交`, confirmBody: (remote) => `现在同步会把下面这些本机改动一起提交并推送到 ${remote}。`, confirmAhead: (n) => `同时会推送已有的 ${n} 个本机提交。`, confirmQuestion: '确认现在同步吗？',
        confirmAfterAuto: '也可以先不同步，等下一轮自动同步。', confirmAfterManual: '也可以先不同步，稍后再手动触发。', cancel: '先不同步', confirmGo: '确认并立即同步', confirming: '正在同步…', checkingLatest: '正在重新核对待提交清单…', confirmStale: '待提交清单刚刚发生变化，已更新为最新内容；请重新确认。', confirmNowClean: '待提交清单已变化：本机现在没有未提交改动，已改为直接核验。',
        statusOffline: '暂时读不到同步状态，请稍后重试。', noRepo: '这份 profile 还不是 Git 仓库。', noRemote: '还没有设置私有远端仓库。', statusFailed: '读取同步状态失败。',
      },
      en: {
        panel: 'Profile sync', title: 'Profile sync', eyebrow1: 'DSH PROFILE', eyebrow2: 'PRIVATE SYNC',
        ledeA: 'Plugins and settings stay safely in your private repository.', ledeB: 'Set up another Mac exactly the same way.',
        privateRepo: 'Private GitHub repository', privateOnly: 'Only you',
        heroKicker: 'SYNC HEALTH', heroKickerZh: 'Snapshot', badgeOK: 'Healthy', badgeWarn: 'Needs attention', badgeError: 'Sync failed', badgeIssue: 'Setup needed', badgeLoading: 'Loading',
        badgeAhead: (n) => `${n} commit${n === 1 ? '' : 's'} to push`, badgeBehind: 'Remote has new commits', badgeStale: 'Verification overdue', badgeFailedBefore: 'Previous sync failed', badgeUnavailable: 'Read failed', badgeLinkUnknown: 'Alignment unconfirmed',
        heroOK: 'Sync is running normally.', heroWarn: 'Sync needs attention.', heroError: 'The last sync failed.', heroIssue: 'Sync is not ready yet.', heroUnavailable: 'Sync status is temporarily unavailable.', heroLoading: 'Reading sync status…',
        heroWarnAhead: (n) => `${n} local commit${n === 1 ? ' has' : 's have'} not been pushed yet.`, heroWarnBehind: (n) => `${n} new commit(s) on the remote.`, heroWarnStale: 'Automatic verification is overdue.', heroLinkUnknown: 'Remote alignment is not confirmed yet.',
        warningAheadLabel: (n) => `${n} local commit(s) waiting to be pushed`,
        warningAheadDetail: (next, manual, n) => `${n === 1 ? 'This commit is' : 'These commits are'} saved on this Mac, but the remote has not received ${n === 1 ? 'it' : 'them'}. ${manual ? 'Automatic sync is off; click Sync now when you want to push.' : `${next ? `The next automatic sync is expected around ${next}; ` : 'The next automatic sync will try; '}or click Sync now to push immediately.`}`,
        warningBehindLabel: (n) => `${n} new commit(s) on the remote`,
        warningBehindDetail: 'This Mac has not received them yet. Click Check remote to inspect; syncing only pushes and never overwrites local work.',
        warningStaleLabel: 'Automatic verification is overdue',
        warningStaleDetail: (interval) => `It has been more than 1.5 sync intervals (${interval}) since the last successful verification. Automatic sync may not have run on time; click Sync now to retry.`,
        warningLinkLabel: 'Remote alignment not confirmed',
        warningLinkDetail: (branch) => `No upstream relationship for origin/${branch} has been established or confirmed, so this branch cannot yet be reported as matching the remote. Click Sync now to push and read back the remote SHA.`,
        aligned: 'Branch matches remote', remoteBehind: (n) => `${n} new commit(s) on remote`, aheadLocal: (n) => `${n} commit(s) ahead of remote`, alignmentUnknown: 'Repository state not ready',
        recentCommit: 'Latest commit', noLocalCommit: 'No local commit yet',
        lastVerify: 'Last DSH verification', autoCadence: 'Automatic cadence', pendingLabel: 'Local uncommitted',
        verifiedReadback: (sha) => `Remote readback · ${sha}`, noVerify: 'No sync verification yet',
        nextExpected: (time) => `Next run about ${time}`, noNextRun: 'Waiting for the next scheduled run', manualOnly: 'Only when you click Sync now',
        unitFiles: 'files', pendingNext: 'Included in the next automatic run', pendingManual: 'Included when you click Sync now', pendingNone: 'No local changes to submit',
        syncNow: 'Sync now', retryNow: 'Retry sync', checkRemote: 'Check remote', syncing: 'Syncing…', checking: 'Checking…', saving: 'Saving…', reload: 'Reload', reloading: 'Reading…',
        syncBusy: 'A sync is already running. Please wait; no need to click again.', reloaded: 'Sync status reloaded.', reloadFailed: 'Could not reload: ', refreshFailed: 'The action completed, but refreshing status failed. Reload or try again shortly.',
        fetchFailed: 'Check remote failed', confirmRefreshFailed: 'Could not read the latest status. Try again shortly; this sync has not started.',
        edit: 'Edit sync settings', closeNotice: 'Dismiss notice',
        failCount: (n) => `${n} consecutive failures`, failTimes: (n) => `${n} failure(s)`, issueLabel: 'Sync status unavailable', failureNoDetail: 'The last attempt did not return a reason; the next run will try again. Treat the remote verification as the source of truth.', autoRetry: 'The next automatic run will try again.', manualRetry: 'Click Retry sync when ready.',
        settingsOverline: 'SYNC SETTINGS', settingsZh: 'Settings', settingsHeading: 'Sync at your own pace.', profileChip: 'This profile',
        modeLabel: 'Trigger', modeHint: 'Automatic is easy; manual stays in control.', modeManual: 'Manual', modeAuto: 'Automatic', modeManualDesc: 'Only on “Sync now”', modeAutoDesc: 'Check and push on a schedule',
        intervalLabel: 'Sync interval', exactSeconds: (n) => `= ${n} s`, branchLabel: 'Target branch', remoteLabel: 'Private remote repository',
        intervalHint: (last, next) => last && next ? `Last checked ${last}; next run around ${next}.` : last ? `Last checked ${last}; waiting for the next run.` : 'Automatic mode is on; waiting for the first verification.',
        intervalManualHint: 'Manual mode: the interval is inactive.', branchHint: (branch) => `Push and read back origin/${branch} to verify the remote SHA.`,
        intervalEvery: (n, unit) => unit === 'h' ? `Every ${n} hour${n === 1 ? '' : 's'}` : `Every ${n} min`, intervalExact: (m, s) => `Every ${m}m ${s}s`, custom: 'Custom…', customSeconds: 'Custom seconds (≥ 60)', seconds: 'sec',
        copied: 'Copied', copy: 'Copy', copyFailed: 'Copy failed; select the repository address manually.',
        remoteHint: 'Only this profile’s plugins and settings go here. Credentials, sign-in, sessions and node_modules stay local.',
        save: 'Save settings', savedState: 'Saved and matches the running config', unsaved: 'Unsaved changes', restore: 'Restore saved', noChanges: 'Nothing to save',
        savedAuto: 'Saved: automatic sync will apply on the next run', savedManual: 'Saved: manual mode is on; automatic pushes are off', saveFailed: 'Save failed',
        checkInterval: 'Automatic interval must be at least 60 seconds.', checkRemoteField: 'Automatic mode needs a private remote repository.', checkBranch: 'Please enter a target branch.', invalidNumber: 'Enter a valid number of seconds.',
        checkRemoteCredentials: 'Do not put passwords or tokens in the repository URL. Use SSH or your system Git credential helper instead.', checkRemoteInvalid: 'Enter a valid repository address (HTTPS or SSH).',
        pendingOverline: 'LOCAL CHANGES', pendingZh: 'Local changes', pendingTitleA: 'Still', pendingTitleB: 'file(s)', pendingTitleC: 'waiting to be committed',
        pendingBadge: 'Pending', cleanBadge: 'Clean', notFailure: 'This is not a sync failure.',
        pendingAfter: 'They are only on this Mac and will be included in the next automatic sync.', pendingAfterManual: 'They are only on this Mac and will be included when you click Sync now.',
        cleanHeading: 'All caught up.', cleanTitle: 'No local changes to submit.', cleanBody: 'Matches the remote. The next run only verifies.',
        configRegister: 'Profile config', profileFile: 'Profile file', pluginSource: 'Plugin source', tempPage: 'Scratch page', skillFile: 'Skill file', localFile: 'Local file', filesCount: (n) => `${n} file(s)`,
        expandAll: (n) => `Show all ${n} files`, expandShown: (n) => `Show the listed ${n} files`, collapseFiles: 'Hide file list', truncated: (total, n) => `${total} total; only the first ${n} are listed. The rest will still be included on confirmation.`, nextAuto: 'Next automatic sync', autoOff: 'Automatic sync is off', approx: (t) => `about ${t}`, manualTrigger: 'Trigger manually', onlyPrivate: 'Private repository only',
        recentOverline: 'RECENT', recentTitle: 'Recent activity', recentSub: 'Local commits and DSH verifications have separate records, so times no longer blur together.',
        tagCommit: 'Local commit', tagVerify: 'Verification', tagPlan: 'Planned', tagFailure: 'Failure', tagManual: 'Manual', tagPending: 'Pending',
        verifiedLine: 'DSH verified the remote SHA', noVerifyLine: 'No DSH sync verification yet', failedLine: (msg) => `DSH sync failed · ${msg}`,
        nextPlanLabel: 'Next automatic sync', nextPlanCarry: (n) => `Next automatic sync · carries ${n} pending file(s)`, nextPlanCheck: 'Next automatic sync · verify remote and local state', manualPlan: 'Automatic sync is off · click Sync now when needed', noPlan: 'Set a private remote to enable the automatic cadence',
        localOnlyLabel: 'LOCAL ONLY', privacyTitle: 'These stay on this Mac.', privacyBody: 'The repository carries only plugins and settings. These stay local:', chipCreds: 'Credentials', chipLogin: 'Sign-in', chipSessions: 'Sessions', chipNode: 'node_modules',
        footTitle: 'DSH · PROFILE SYNC · SYNC CONSOLE', footRight: 'PRIVATE BY DEFAULT',
        noticeClose: 'Dismiss notice', noticeFetchIncoming: (n) => `${n} new commit(s) on remote; review before deciding.`, noticeFetchNone: 'Remote has nothing new; verified.',
        noticePushed: 'Committed and pushed', noticeClean: 'Nothing to sync', noticePushFailed: 'Sync failed', remoteAhead: (n) => `${n} new commit(s) on remote; check the remote first`,
        confirmEyebrow: 'CONFIRM SYNC', confirmTitle: (n) => `${n} file(s) are still uncommitted`, confirmBody: (remote) => `Syncing now will commit and push these local changes to ${remote}.`, confirmAhead: (n) => `It will also push ${n} existing local commit(s).`, confirmQuestion: 'Sync now?',
        confirmAfterAuto: 'Or wait and let the next automatic sync include them.', confirmAfterManual: 'Or cancel and trigger a manual sync later.', cancel: 'Not now', confirmGo: 'Confirm and sync now', confirming: 'Syncing…', checkingLatest: 'Rechecking the pending list…', confirmStale: 'The pending list just changed and has been updated. Please review and confirm again.', confirmNowClean: 'The pending list changed: there are no uncommitted files now, so verification will run directly.',
        statusOffline: 'Sync status is temporarily unavailable. Try again shortly.', noRepo: 'This profile is not a Git repository yet.', noRemote: 'No private remote repository is configured.', statusFailed: 'Could not read sync status.',
      },
    }

    const CONSOLE_CSS = String.raw`.dsh-sync-page {
  --ink: #172b22; --ink-soft: #354c40; --muted: #6d7e74; --faint: #8b988f;
  --line: rgba(35, 57, 46, .12); --green: #13816a; --green-deep: #10382e; --green-bright: #67dfbd;
  --amber: #a96b14; --amber-bg: #fff8e9; --amber-line: #efd9af; --paper: #f7f4ed; --surface: #fffdf8;
  --sans: "Avenir Next", "PingFang SC", "Hiragino Sans GB", "Heiti SC", sans-serif;
  --serif: "Songti SC", "STSong", "Noto Serif CJK SC", serif;
  --mono: "SFMono-Regular", Menlo, Consolas, monospace;
  height: 100%; width: 100%; overflow: auto; position: relative; color: var(--ink);
  font-family: var(--sans); -webkit-font-smoothing: antialiased;
  background:
    radial-gradient(760px 480px at 93% 4%, rgba(144,127,238,.16), transparent 70%),
    radial-gradient(720px 560px at 4% 72%, rgba(58,194,158,.14), transparent 70%),
    radial-gradient(580px 420px at 90% 101%, rgba(248,184,94,.10), transparent 72%),
    linear-gradient(180deg, #faf8f2 0%, #f6f3ec 55%, #f1ede4 100%);
}
.dsh-sync-page *, .dsh-sync-page *::before, .dsh-sync-page *::after { box-sizing: border-box; }
.dsh-sync-page button { font-family: inherit; }
.dsh-sync-page button:not(:disabled) { cursor: pointer; }
.dsh-sync-page button:disabled { cursor: default; }
.dsh-sync-page .svg-defs { position:absolute; width:0; height:0; overflow:hidden; }

/* ── Main canvas ─────────────────────────────────────── */
.dsh-sync-page .main {
    position: relative; min-width: 0; min-height: 1120px; overflow: hidden; padding: 35px 0 25px;
    background:
      radial-gradient(760px 480px at 93% 4%, rgba(144,127,238,.16), transparent 70%),
      radial-gradient(720px 560px at 4% 72%, rgba(58,194,158,.14), transparent 70%),
      radial-gradient(580px 420px at 90% 101%, rgba(248,184,94,.10), transparent 72%),
      linear-gradient(180deg, #faf8f2 0%, #f6f3ec 55%, #f1ede4 100%);
  }
.dsh-sync-page .main::before {
    content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .50;
    background-image: radial-gradient(rgba(40,72,57,.14) .75px, transparent .75px); background-size: 29px 29px;
    mask-image: linear-gradient(180deg, rgba(0,0,0,.62), rgba(0,0,0,.18) 55%, rgba(0,0,0,.26));
  }
.dsh-sync-page .halo { position: absolute; pointer-events: none; border-radius: 50%; }
.dsh-sync-page .halo.a { width: 620px; height: 620px; right: -250px; top: -270px; border: 1px solid rgba(97,80,182,.10); box-shadow: 0 0 0 70px rgba(120,104,190,.025), 0 0 0 140px rgba(120,104,190,.018); }
.dsh-sync-page .halo.b { width: 340px; height: 340px; left: -170px; bottom: -175px; border: 1px solid rgba(29,119,91,.10); box-shadow: 0 0 0 52px rgba(60,175,141,.026); }
.dsh-sync-page .content { position: relative; z-index: 2; width: 1120px; margin: 0 auto; }
.dsh-sync-page .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 22px; }
.dsh-sync-page .eyebrow { display: flex; align-items: center; gap: 9px; color: #157961; font-family: var(--mono); font-size: 11.5px; font-weight: 700; letter-spacing: .13em; }
.dsh-sync-page .eyebrow .slash { color: #95a89c; font-weight: 500; letter-spacing: .04em; }
.dsh-sync-page .eyebrow .path { font-family: var(--mono); font-weight: 500; letter-spacing: 0; color: #7b8d82; }
.dsh-sync-page .head h1 { margin: 9px 0 7px; font-family: var(--serif); font-size: 53px; font-weight: 900; line-height: 1.12; letter-spacing: -.055em; color: #172c22; }
.dsh-sync-page .head h1 span { color: #17826b; }
.dsh-sync-page .lede { margin: 0; color: #61746a; font-size: 16px; line-height: 1.65; letter-spacing: .01em; }
.dsh-sync-page .lede b { color: #314a3e; font-weight: 600; }
.dsh-sync-page .private-stamp { display: inline-flex; align-items: center; gap: 8px; margin-top: 3px; padding: 9px 13px 8px; border-radius: 999px; background: rgba(255,255,255,.62); border: 1px solid rgba(43,72,58,.12); color: #50675a; font-size: 11.8px; font-weight: 600; letter-spacing: .02em; }
.dsh-sync-page .private-stamp svg { width: 14px; height: 14px; color: #19816a; }
.dsh-sync-page .private-stamp i { width: 1px; height: 12px; background: rgba(43,72,58,.15); }
.dsh-sync-page .private-stamp small { font-size: 11px; color: #85958b; font-weight: 500; }
/* ── Dark health/command hero ────────────────────────── */
.dsh-sync-page .hero {
    position: relative; overflow: hidden; border-radius: 27px; padding: 25px 32px 23px;
    color: #f7fbf5; background:
      radial-gradient(450px 260px at 92% -8%, rgba(100,226,188,.23), transparent 72%),
      radial-gradient(390px 230px at 2% 100%, rgba(140,125,238,.15), transparent 75%),
      linear-gradient(135deg, #102c25 0%, #123a30 51%, #19473a 100%);
    box-shadow: 0 22px 42px rgba(20,49,40,.23), 0 3px 6px rgba(20,49,40,.14), inset 0 1px 0 rgba(255,255,255,.12);
  }
.dsh-sync-page .hero::before { content: ""; position: absolute; width: 390px; height: 390px; right: -130px; top: -215px; border-radius: 50%; border: 1px solid rgba(153,238,214,.16); box-shadow: 0 0 0 44px rgba(134,228,200,.035), 0 0 0 94px rgba(134,228,200,.025); }
.dsh-sync-page .hero::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .42; background-image: radial-gradient(rgba(223,251,240,.19) .65px, transparent .65px); background-size: 25px 25px; mask-image: linear-gradient(90deg, transparent, #000 60%, #000); }
.dsh-sync-page .hero > * { position: relative; z-index: 2; }
.dsh-sync-page .hero-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.dsh-sync-page .hero-brand { display: flex; align-items: center; gap: 10px; }
.dsh-sync-page .hero-ico { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #88eacb; background: rgba(120,224,194,.14); border: 1px solid rgba(174,241,221,.2); box-shadow: inset 0 1px 0 rgba(255,255,255,.08); }
.dsh-sync-page .hero-ico svg { width: 18px; height: 18px; }
.dsh-sync-page .hero-kicker { display: flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 11px; font-weight: 600; letter-spacing: .14em; color: #9ed8c7; }
.dsh-sync-page .hero-kicker b { color: #e6f8f1; font-family: var(--sans); font-size: 13px; font-weight: 600; letter-spacing: .1em; }
.dsh-sync-page .hero-kicker i { color: #4f8f7d; font-style: normal; }
.dsh-sync-page .hero-badge { display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 12px; border-radius: 999px; background: rgba(107,228,190,.12); border: 1px solid rgba(117,228,193,.23); color: #a9eed8; font-size: 12px; font-weight: 650; letter-spacing: .045em; white-space: nowrap; }
.dsh-sync-page .hero-badge i { width: 6px; height: 6px; border-radius: 50%; background: #6de5bd; box-shadow: 0 0 0 4px rgba(104,229,186,.10); }
.dsh-sync-page .hero h2 { margin: 0; font-family: var(--serif); font-size: 43px; font-weight: 700; line-height: 1.25; letter-spacing: -.035em; color: #f9fcf5; }
.dsh-sync-page .hero h2 span { color: #7fe3c4; font-weight: 500; }
.dsh-sync-page .hero-sub { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; margin-top: 8px; color: #b7cdc4; font-size: 13px; line-height: 1.55; }
.dsh-sync-page .hero-sub b { color: #e0eee7; font-weight: 550; }
.dsh-sync-page .hero-sub code { font-family: var(--mono); font-size: 12px; color: #9ceacf; font-weight: 600; }
.dsh-sync-page .hero-sub .sep { color: #518171; }
.dsh-sync-page .hero-sub .msg { color: #8eafa2; font-size: 12.4px; }
.dsh-sync-page .hero-bottom { display: flex; align-items: flex-end; gap: 24px; margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(193,229,216,.13); }
.dsh-sync-page .metrics { display: flex; align-items: stretch; gap: 0; flex: 1; min-width: 0; }
.dsh-sync-page .metric { padding: 0 24px; border-left: 1px solid rgba(190,228,215,.14); min-width: 0; }
.dsh-sync-page .metric:first-child { padding-left: 1px; border-left: 0; }
.dsh-sync-page .metric label { display: flex; align-items: center; gap: 5px; color: #89ac9f; font-size: 11.3px; font-weight: 600; letter-spacing: .055em; white-space: nowrap; }
.dsh-sync-page .metric strong { display: block; margin-top: 4px; color: #effaf4; font-family: var(--mono); font-size: 23px; font-weight: 600; line-height: 1.2; letter-spacing: -.035em; font-variant-numeric: tabular-nums; }
.dsh-sync-page .metric strong .unit { font-family: var(--sans); font-size: 12px; font-weight: 500; letter-spacing: .01em; margin-left: 4px; color: #b9d2c7; }
.dsh-sync-page .metric small { display: block; margin-top: 3px; color: #779e8f; font-size: 10.8px; letter-spacing: .015em; white-space: nowrap; }
.dsh-sync-page .metric.due strong { color: #ffd58c; }
.dsh-sync-page .metric.due small { color: #c1a271; }
.dsh-sync-page .hero-actions { display: flex; gap: 9px; flex: none; padding-left: 22px; }
.dsh-sync-page .btn { height: 41px; padding: 7px 15px; border: 1px solid transparent; border-radius: 12px; font: inherit; font-size: 12.8px; font-weight: 650; display: inline-flex; align-items: center; gap: 7px; letter-spacing: .02em; white-space: nowrap; }
.dsh-sync-page .btn svg { width: 15px; height: 15px; }
.dsh-sync-page .btn.primary { background: linear-gradient(145deg, #c3f6e3, #92ebcc); color: #113e32; box-shadow: 0 6px 16px rgba(95,221,180,.15), inset 0 1px 0 rgba(255,255,255,.7); }
.dsh-sync-page .btn.ghost-dark { color: #d5f1e6; background: rgba(255,255,255,.065); border-color: rgba(190,233,215,.23); }
/* ── Shared cards ────────────────────────────────────── */
.dsh-sync-page .grid { display: grid; grid-template-columns: 650px minmax(0, 1fr); gap: 22px; align-items: stretch; margin-top: 20px; }
.dsh-sync-page .surface { border-radius: 25px; background: rgba(255,253,248,.95); border: 1px solid rgba(255,255,255,.94); box-shadow: 0 17px 34px rgba(57,52,72,.085), 0 1px 2px rgba(57,52,72,.04), inset 0 1px 0 rgba(255,255,255,.9); }
.dsh-sync-page .settings { padding: 23px 28px 19px; }
.dsh-sync-page .card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dsh-sync-page .overline { display: flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 10.5px; font-weight: 700; letter-spacing: .13em; color: #168067; }
.dsh-sync-page .overline span { font-family: var(--sans); font-size: 11.5px; letter-spacing: .12em; color: #52685b; }
.dsh-sync-page .overline i { width: 3px; height: 3px; border-radius: 50%; background: #94a99d; }
.dsh-sync-page .card-top h3 { margin: 5px 0 0; font-family: var(--serif); font-size: 26px; font-weight: 700; line-height: 1.25; letter-spacing: -.03em; color: #1d3529; }
.dsh-sync-page .profile-chip { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border-radius: 9px; background: #f4f1e9; border: 1px solid #ebe6dc; color: #738377; font-size: 11.3px; font-weight: 500; white-space: nowrap; }
.dsh-sync-page .profile-chip svg { width: 12px; height: 12px; color: #71897a; }
.dsh-sync-page .settings-body { margin-top: 14px; display: flex; flex-direction: column; gap: 13px; }
.dsh-sync-page .field-label-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.dsh-sync-page .field label, .dsh-sync-page .field-label-line label { display: inline-flex; align-items: center; gap: 5px; color: #263d31; font-size: 12.5px; font-weight: 650; letter-spacing: .02em; }
.dsh-sync-page .field-label-line label svg { width: 12px; height: 12px; color: #557365; }
.dsh-sync-page .field-hint { color: #89988e; font-size: 11.2px; margin-top: 5px; line-height: 1.45; }
.dsh-sync-page .field-sub { color: #87968c; font-size: 11.2px; font-weight: 500; margin-left: 5px; letter-spacing: 0; }
.dsh-sync-page .mode-row { display: flex; align-items: center; gap: 14px; }
.dsh-sync-page .mode-label { width: 135px; flex: none; }
.dsh-sync-page .mode-label b { display: block; font-size: 12.5px; font-weight: 650; color: #263d31; letter-spacing: .02em; }
.dsh-sync-page .mode-label small { display: block; margin-top: 3px; color: #87968c; font-size: 10.8px; line-height: 1.5; }
.dsh-sync-page .seg { flex: 1; display: flex; padding: 3px; border-radius: 14px; background: #f4f0e8; border: 1px solid #ebe4d9; gap: 3px; }
.dsh-sync-page .seg button { appearance: none; border: 1px solid transparent; background: transparent; border-radius: 11px; font: inherit; text-align: left; padding: 7px 10px 6px; flex: 1; display: grid; grid-template-columns: 1fr auto; column-gap: 6px; align-items: center; color: #63766b; }
.dsh-sync-page .seg b { display: block; font-size: 12.8px; font-weight: 650; line-height: 1.25; color: #344c3f; letter-spacing: .025em; }
.dsh-sync-page .seg small { display: block; margin-top: 1px; font-size: 10.2px; font-weight: 500; color: #87978d; line-height: 1.3; white-space: nowrap; }
.dsh-sync-page .seg button.on { background: linear-gradient(145deg, #1a5143, #123b30); border-color: rgba(16,46,37,.1); box-shadow: 0 5px 11px rgba(26,70,57,.16), inset 0 1px 0 rgba(255,255,255,.11); color: #dcf8ec; }
.dsh-sync-page .seg button.on b { color: #f5fcf8; }
.dsh-sync-page .seg button.on small { color: #9bd5c1; }
.dsh-sync-page .seg .tick { display: none; width: 17px; height: 17px; border-radius: 50%; background: #7be2c1; color: #123e31; align-items: center; justify-content: center; }
.dsh-sync-page .seg .tick svg { width: 11px; height: 11px; }
.dsh-sync-page .seg button.on .tick { display: inline-flex; }
.dsh-sync-page .two { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
.dsh-sync-page .control { height: 39px; padding: 0 11px; border-radius: 11px; background: #faf7f1; border: 1px solid #e8e1d5; display: flex; align-items: center; gap: 7px; color: #263e32; font-size: 12.7px; font-weight: 550; box-shadow: inset 0 1px 1px rgba(42,44,55,.025); }
.dsh-sync-page .control svg { flex: none; width: 14px; height: 14px; color: #688174; }
.dsh-sync-page .control .chev { margin-left: auto; width: 13px; height: 13px; color: #91a096; }
.dsh-sync-page .control .branchicon { color: #19846c; }
.dsh-sync-page .repo-control { display: flex; align-items: center; gap: 9px; min-height: 41px; padding: 4px 8px 4px 6px; border-radius: 11px; background: #faf7f1; border: 1px solid #e8e1d5; }
.dsh-sync-page .repo-icon { width: 29px; height: 29px; border-radius: 8px; flex: none; display: flex; align-items: center; justify-content: center; background: linear-gradient(145deg,#e5f9f0,#d2f3e4); color: #147b63; }
.dsh-sync-page .repo-icon svg { width: 15px; height: 15px; }
.dsh-sync-page .repo-url { font-family: var(--mono); font-size: 11.8px; font-weight: 500; color: #526e61; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sync-page .repo-url b { color: #1e372b; font-weight: 650; }
.dsh-sync-page .copy-btn { margin-left: auto; flex: none; height: 26px; padding: 0 8px; border-radius: 7px; display: inline-flex; align-items: center; gap: 4px; background: rgba(255,255,255,.8); border: 1px solid #e7dfd2; color: #6d8175; font-size: 10.4px; font-weight: 600; }
.dsh-sync-page .copy-btn svg { width: 11px; height: 11px; }
.dsh-sync-page .mini-private { display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px 2px 5px; border-radius: 5px; background: #edf9f3; border: 1px solid #d2efdf; color: #27816b; font-family: var(--sans); font-size: 9.7px; font-weight: 650; letter-spacing: .02em; }
.dsh-sync-page .mini-private svg { width: 9px; height: 9px; }
.dsh-sync-page .settings-foot { margin-top: 3px; display: flex; align-items: center; gap: 12px; }
.dsh-sync-page .save-btn { appearance: none; border: 0; height: 37px; padding: 0 18px; border-radius: 10px; font: inherit; font-size: 12.3px; font-weight: 650; color: #f5fcf8; background: linear-gradient(145deg,#1b5847,#123b30); box-shadow: 0 6px 13px rgba(24,73,59,.16), inset 0 1px 0 rgba(255,255,255,.12); letter-spacing: .035em; }
.dsh-sync-page .saved-state { display: inline-flex; align-items: center; gap: 5px; color: #27806b; font-size: 10.9px; font-weight: 550; letter-spacing: .01em; }
.dsh-sync-page .saved-state svg { width: 13px; height: 13px; padding: 2px; border-radius: 50%; background: #dff5ea; stroke-width: 2.2; }
.dsh-sync-page .restore-link { margin-left: auto; color: #93a198; font-size: 10.8px; text-decoration: underline; text-decoration-color: #cdd5ce; text-underline-offset: 3px; }
/* ── Pending changes card ───────────────────────────── */
.dsh-sync-page .pending { position: relative; overflow: hidden; padding: 23px 24px 17px; background: linear-gradient(158deg, #fffaf0 0%, #fff7e7 100%); border-color: rgba(255,251,239,.96); box-shadow: 0 17px 34px rgba(105,87,48,.085), 0 1px 2px rgba(105,87,48,.04), inset 0 1px 0 rgba(255,255,255,.9); display: flex; flex-direction: column; }
.dsh-sync-page .pending::after { content: ""; position: absolute; width: 245px; height: 245px; right: -125px; top: -135px; border-radius: 50%; border: 1px solid rgba(198,145,55,.14); box-shadow: 0 0 0 38px rgba(213,166,78,.032), 0 0 0 76px rgba(213,166,78,.022); pointer-events: none; }
.dsh-sync-page .pending > * { position: relative; z-index: 2; }
.dsh-sync-page .pending .overline { color: #ae731e; }
.dsh-sync-page .pending .overline span { color: #8a693e; }
.dsh-sync-page .pending .overline i { background: #c9a16b; }
.dsh-sync-page .queue-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.dsh-sync-page .queue-title { margin: 7px 0 0; color: #352b1f; font-size: 20px; font-weight: 650; letter-spacing: -.015em; line-height: 1.35; }
.dsh-sync-page .queue-title .count { display: inline-block; font-family: var(--serif); font-size: 42px; line-height: .82; font-weight: 800; color: #a06113; letter-spacing: -.03em; vertical-align: -3px; margin: 0 5px 0 4px; }
.dsh-sync-page .queue-badge { margin-top: 1px; height: 25px; padding: 0 9px; display: inline-flex; align-items: center; gap: 5px; border-radius: 999px; background: #fff1d5; border: 1px solid #efd8a9; color: #98671c; font-size: 10.7px; font-weight: 650; white-space: nowrap; }
.dsh-sync-page .queue-badge i { width: 5px; height: 5px; border-radius: 50%; background: #d79932; }
.dsh-sync-page .queue-reassure { display: flex; align-items: flex-start; gap: 6px; margin-top: 9px; color: #846c49; font-size: 11.7px; line-height: 1.55; }
.dsh-sync-page .queue-reassure svg { flex: none; width: 13px; height: 13px; margin-top: 2px; color: #b38135; }
.dsh-sync-page .queue-reassure b { font-weight: 650; color: #77572c; }
.dsh-sync-page .files { display: flex; flex-direction: column; gap: 7px; margin-top: 12px; }
.dsh-sync-page .file-group { display: flex; align-items: center; gap: 9px; padding: 8px 9px; border-radius: 12px; background: rgba(255,255,255,.65); border: 1px solid rgba(255,255,255,.88); box-shadow: 0 2px 7px rgba(111,86,42,.035); }
.dsh-sync-page .file-icon { width: 29px; height: 29px; border-radius: 8px; flex: none; display: flex; align-items: center; justify-content: center; background: #fff0d0; color: #a36c1d; }
.dsh-sync-page .file-icon svg { width: 15px; height: 15px; }
.dsh-sync-page .file-info { min-width: 0; flex: 1; }
.dsh-sync-page .file-path { color: #3c382c; font-family: var(--mono); font-size: 11.3px; font-weight: 600; letter-spacing: -.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sync-page .file-meta { margin-top: 2px; color: #9b8868; font-size: 10.2px; }
.dsh-sync-page .file-mark { flex: none; font-family: var(--mono); font-size: 10px; font-weight: 650; color: #a7782e; background: #fff3dc; border: 1px solid #f0dfc0; padding: 2px 5px; border-radius: 5px; }
.dsh-sync-page .file-mark.four { color: #876945; background: #f8efdf; border-color: #e9dcc5; }
.dsh-sync-page .expand-files { align-self: flex-start; display: inline-flex; align-items: center; gap: 3px; margin: 9px 3px 0; padding: 2px 0; color: #916526; font-size: 11.3px; font-weight: 650; letter-spacing: .015em; text-decoration: underline; text-decoration-color: rgba(161,121,53,.35); text-underline-offset: 4px; }
.dsh-sync-page .expand-files svg { width: 12px; height: 12px; }
.dsh-sync-page .queue-foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 13px; border-top: 1px solid #eddbba; }
.dsh-sync-page .next-run { display: flex; align-items: center; gap: 8px; }
.dsh-sync-page .next-run .ring { width: 23px; height: 23px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #fff0d1; color: #a97421; border: 1px solid #eed5a5; }
.dsh-sync-page .next-run .ring svg { width: 13px; height: 13px; }
.dsh-sync-page .next-run small { display: block; color: #a58e6a; font-size: 9.8px; line-height: 1.3; }
.dsh-sync-page .next-run b { display: block; margin-top: 1px; color: #61492b; font-family: var(--mono); font-size: 11.6px; font-weight: 600; letter-spacing: -.01em; }
.dsh-sync-page .queue-private { display: inline-flex; align-items: center; gap: 5px; color: #987b50; font-size: 10.4px; white-space: nowrap; }
.dsh-sync-page .queue-private svg { width: 12px; height: 12px; }
/* ── Recent activity + privacy strip ─────────────────── */
.dsh-sync-page .activity { margin-top: 20px; display: grid; grid-template-columns: minmax(0, 1fr) 304px; overflow: hidden; border-radius: 23px; background: rgba(255,252,245,.88); border: 1px solid rgba(255,255,255,.92); box-shadow: 0 13px 26px rgba(57,52,72,.065), inset 0 1px 0 rgba(255,255,255,.9); }
.dsh-sync-page .recent { padding: 19px 25px 15px; min-width: 0; }
.dsh-sync-page .recent-head { display: flex; align-items: baseline; gap: 11px; margin-bottom: 8px; }
.dsh-sync-page .recent-head h4 { margin: 0; color: #284136; font-family: var(--serif); font-size: 20px; font-weight: 700; letter-spacing: -.02em; }
.dsh-sync-page .recent-head p { margin: 0; color: #8a988e; font-size: 10.8px; }
.dsh-sync-page .recent-row { display: grid; grid-template-columns: 54px 11px minmax(0,1fr) auto; align-items: center; gap: 8px; height: 29px; border-bottom: 1px solid rgba(35,57,46,.075); }
.dsh-sync-page .recent-row:last-child { border-bottom: 0; }
.dsh-sync-page .recent-row time { font-family: var(--mono); font-size: 10.5px; font-weight: 600; color: #6e8075; letter-spacing: -.025em; text-align: right; }
.dsh-sync-page .recent-row .dot { width: 6px; height: 6px; border-radius: 50%; background: #2eb58e; box-shadow: 0 0 0 3px rgba(46,181,142,.09); }
.dsh-sync-page .recent-row .dot.commit { background: #7d70d7; box-shadow: 0 0 0 3px rgba(125,112,215,.09); }
.dsh-sync-page .recent-row .dot.plan { background: transparent; border: 1.3px solid #c3a66e; box-shadow: none; }
.dsh-sync-page .recent-text { color: #3e5548; font-size: 11.4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-sync-page .recent-text b { color: #203a2e; font-family: var(--mono); font-size: 10.8px; font-weight: 650; letter-spacing: -.02em; margin-right: 4px; }
.dsh-sync-page .recent-text em { font-style: normal; color: #71857a; }
.dsh-sync-page .recent-text.muted { color: #87968d; }
.dsh-sync-page .recent-tag { font-size: 9.6px; font-weight: 650; color: #7c8c83; padding: 2px 6px; border-radius: 5px; background: #f4f1ea; letter-spacing: .02em; }
.dsh-sync-page .recent-tag.green { color: #1d7f68; background: #edf8f2; }
.dsh-sync-page .recent-tag.amber { color: #98712f; background: #fff5df; }
.dsh-sync-page .local-privacy { padding: 18px 23px 17px; background: linear-gradient(150deg, rgba(238,236,248,.88), rgba(236,244,239,.86)); border-left: 1px solid rgba(255,255,255,.9); display: flex; gap: 11px; align-items: flex-start; }
.dsh-sync-page .lock-orb { flex: none; width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.7); border: 1px solid rgba(255,255,255,.92); color: #6b62ad; box-shadow: 0 4px 9px rgba(64,56,102,.06); }
.dsh-sync-page .lock-orb svg { width: 17px; height: 17px; }
.dsh-sync-page .local-privacy .label { color: #776a9f; font-family: var(--mono); font-size: 9.7px; font-weight: 700; letter-spacing: .13em; }
.dsh-sync-page .local-privacy h4 { margin: 4px 0 5px; color: #324940; font-size: 13.8px; font-weight: 650; letter-spacing: .01em; }
.dsh-sync-page .local-privacy p { margin: 0; color: #73867b; font-size: 10.7px; line-height: 1.58; }
.dsh-sync-page .local-privacy .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.dsh-sync-page .local-privacy .chips span { padding: 2px 6px 3px; border-radius: 5px; background: rgba(255,255,255,.58); border: 1px solid rgba(255,255,255,.76); color: #637b6e; font-size: 9.5px; font-weight: 550; }
.dsh-sync-page .footline { display: flex; justify-content: space-between; align-items: center; margin-top: 15px; padding: 0 3px; color: #83938a; font-size: 10.2px; letter-spacing: .03em; }
.dsh-sync-page .footline .dot-legend { display: flex; align-items: center; gap: 6px; }
.dsh-sync-page .footline .dot-legend i { width: 4px; height: 4px; border-radius: 50%; background: #27977c; }
.dsh-sync-page .footline code { font-family: var(--mono); font-size: 9.5px; color: #687c71; }
.dsh-sync-page .svg-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
`

    const EXTRA_CSS = String.raw`
      .dsh-sync-page .main { container-type: inline-size; }
      .dsh-sync-page .control { cursor: pointer; }
      .dsh-sync-page .control:focus-within, .dsh-sync-page .repo-control:focus-within { border-color: #7cc3ad; box-shadow: 0 0 0 3px rgba(26,145,113,.12), inset 0 1px 1px rgba(42,44,55,.025); }
      .dsh-sync-page .control.is-disabled { opacity: .55; cursor: default; }
      .dsh-sync-page .control select, .dsh-sync-page .control input {
        flex: 1; min-width: 0; width: 100%; appearance: none; -webkit-appearance: none; border: 0; outline: 0; padding: 0;
        background: transparent; color: inherit; font: inherit; font-weight: 600; letter-spacing: .01em;
      }
      .dsh-sync-page .control select { cursor: pointer; }
      .dsh-sync-page .control select:disabled, .dsh-sync-page .control input:disabled { cursor: default; }
      .dsh-sync-page .control input::placeholder, .dsh-sync-page .repo-input::placeholder { color: #a0ada5; }
      .dsh-sync-page .repo-input {
        flex: 1; min-width: 0; border: 0; outline: 0; padding: 0; background: transparent; color: #264b3d;
        font-family: var(--mono); font-size: 11.8px; font-weight: 600; letter-spacing: -.02em;
      }
      .dsh-sync-page .repo-control { cursor: text; }
      .dsh-sync-page .copy-btn, .dsh-sync-page .expand-files, .dsh-sync-page .restore-link { font-family: inherit; cursor: pointer; }
      .dsh-sync-page .expand-files { appearance: none; border: 0; background: transparent; }
      .dsh-sync-page .restore-link { appearance: none; border: 0; background: transparent; padding: 2px 0; }
      .dsh-sync-page .restore-link:disabled { opacity: .4; cursor: default; }
      .dsh-sync-page .copy-btn:hover { background: #fff; }
      .dsh-sync-page .expand-files:hover { text-decoration-color: #916526; }
      .dsh-sync-page .seg button { cursor: pointer; }
      .dsh-sync-page .save-btn[disabled], .dsh-sync-page .btn[disabled], .dsh-sync-page .copy-btn[disabled] { opacity: .52; cursor: default; box-shadow: none; }
      .dsh-sync-page .custom-seconds { display: flex; align-items: center; gap: 6px; margin-top: 6px; color: #5c7466; font-size: 11px; }
      .dsh-sync-page .custom-seconds input { width: 92px; height: 30px; padding: 0 8px; border: 1px solid #e1d8ca; border-radius: 8px; background: #fffdf8; color: #263e32; font: inherit; font-size: 12px; font-weight: 600; outline: none; }
      .dsh-sync-page .custom-seconds input:focus { border-color: #7cc3ad; box-shadow: 0 0 0 3px rgba(26,145,113,.1); }
      .dsh-sync-page .saved-state[data-dirty='true'] { color: #99681c; }
      .dsh-sync-page .saved-state[data-dirty='true'] svg { background: #ffedc8; color: #98621a; }
      .dsh-sync-page .files.is-expanded { display: flex; flex-direction: column; gap: 6px; max-height: 190px; overflow: auto; padding-right: 2px; }
      .dsh-sync-page .files.is-expanded .file-group { padding: 6px 8px; }
      .dsh-sync-page .files.is-expanded .file-icon { width: 26px; height: 26px; border-radius: 7px; }
      .dsh-sync-page .files.is-expanded .file-path { font-size: 10.6px; }
      .dsh-sync-page .files.is-expanded .file-meta { font-size: 10px; }
      .dsh-sync-page .queue-truncated { margin: 6px 0 0; color: #765b2f; font-size: 10.8px; line-height: 1.5; }

      .dsh-sync-page .hero[data-tone='error'] {
        background:
          radial-gradient(450px 260px at 92% -8%, rgba(255,164,140,.17), transparent 72%),
          radial-gradient(390px 230px at 2% 100%, rgba(186,119,94,.12), transparent 75%),
          linear-gradient(135deg, #341b1b 0%, #452522 53%, #4d2b24 100%);
        box-shadow: 0 22px 42px rgba(66,27,24,.25), 0 3px 6px rgba(66,27,24,.15), inset 0 1px 0 rgba(255,255,255,.12);
      }
      .dsh-sync-page .hero[data-tone='warn'] {
        background:
          radial-gradient(450px 260px at 92% -8%, rgba(246,194,105,.17), transparent 72%),
          radial-gradient(390px 230px at 2% 100%, rgba(190,145,94,.12), transparent 75%),
          linear-gradient(135deg, #2b2819 0%, #3b3220 53%, #493b24 100%);
        box-shadow: 0 22px 42px rgba(62,49,22,.23), 0 3px 6px rgba(62,49,22,.14), inset 0 1px 0 rgba(255,255,255,.12);
      }
      .dsh-sync-page .hero[data-tone='error'] .hero-ico, .dsh-sync-page .hero[data-tone='warn'] .hero-ico { color: #ffd9b0; background: rgba(255,214,157,.11); border-color: rgba(255,224,181,.22); }
      .dsh-sync-page .hero[data-tone='error'] .hero-kicker, .dsh-sync-page .hero[data-tone='warn'] .hero-kicker { color: #f0c9a3; }
      .dsh-sync-page .hero[data-tone='error'] .hero-kicker b, .dsh-sync-page .hero[data-tone='warn'] .hero-kicker b { color: #fff1df; }
      .dsh-sync-page .hero[data-tone='error'] .hero-badge { background: rgba(255,130,116,.14); border-color: rgba(255,169,155,.28); color: #ffd0c7; }
      .dsh-sync-page .hero[data-tone='error'] .hero-badge i { background: #ff9e8e; box-shadow: 0 0 0 4px rgba(255,128,115,.1); }
      .dsh-sync-page .hero[data-tone='warn'] .hero-badge { background: rgba(255,206,121,.13); border-color: rgba(255,216,147,.27); color: #ffe1a7; }
      .dsh-sync-page .hero[data-tone='warn'] .hero-badge i { background: #ffc564; box-shadow: 0 0 0 4px rgba(255,190,96,.1); }
      .dsh-sync-page .hero[data-tone='error'] h2 span { color: #ffb4a5; }
      .dsh-sync-page .hero[data-tone='warn'] h2 span { color: #ffd489; }
      .dsh-sync-page .hero[data-tone='error']::before { border-color: rgba(255,178,162,.15); box-shadow: 0 0 0 44px rgba(255,169,150,.03), 0 0 0 94px rgba(255,169,150,.02); }
      .dsh-sync-page .hero-alert {
        display: flex; align-items: flex-start; gap: 8px; margin-top: 11px; padding: 8px 11px; border-radius: 10px;
        background: rgba(255,130,115,.11); border: 1px solid rgba(255,159,145,.21); color: #ffd6ce; font-size: 11.4px; line-height: 1.5;
      }
      .dsh-sync-page .hero[data-tone='warn'] .hero-alert { background: rgba(255,205,118,.09); border-color: rgba(255,216,147,.19); color: #ffe5b8; }
      .dsh-sync-page .hero-alert svg { flex: none; width: 14px; height: 14px; margin-top: 2px; }
      .dsh-sync-page .hero-alert-text { min-width: 0; overflow-wrap: anywhere; }
      .dsh-sync-page .hero-alert-line + .hero-alert-line { margin-top: 3px; }
      .dsh-sync-page .hero-alert b { display: inline-block; margin-right: 6px; color: #fff1e9; font-weight: 650; }
      .dsh-sync-page .hero[data-tone='warn'] .hero-alert b { color: #fff4da; }
      .dsh-sync-page .hero-alert small { display: inline-block; margin-left: 6px; opacity: .7; font-size: 10.5px; white-space: nowrap; }

      .dsh-sync-page .dsh-sync-notice {
        display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 9px 12px; border-radius: 11px;
        font-size: 12px; font-weight: 550; line-height: 1.5; border: 1px solid transparent; background: #eef8f3; color: #176c58;
      }
      .dsh-sync-page .dsh-sync-notice[data-tone='success'] { background: #edf9f3; border-color: #c9edd9; color: #176c58; }
      .dsh-sync-page .dsh-sync-notice[data-tone='info'] { background: #f2f0fb; border-color: #dfdaef; color: #5f548e; }
      .dsh-sync-page .dsh-sync-notice[data-tone='warn'] { background: #fff7e7; border-color: #efdcb6; color: #906214; }
      .dsh-sync-page .dsh-sync-notice[data-tone='error'] { background: #fff0ee; border-color: #f3c9c5; color: #a43b36; }
      .dsh-sync-page .dsh-sync-notice > svg { flex: none; width: 15px; height: 15px; }
      .dsh-sync-page .dsh-sync-notice .text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
      .dsh-sync-page .dsh-sync-notice button { appearance: none; border: 0; background: transparent; color: inherit; opacity: .62; font-size: 17px; line-height: 1; padding: 0 2px; }

      .dsh-sync-page .pending[data-clean='true'] { background: linear-gradient(158deg, #fbfdfa 0%, #f5fbf7 100%); border-color: rgba(255,255,255,.96); box-shadow: 0 17px 34px rgba(46,86,68,.07), 0 1px 2px rgba(46,86,68,.03), inset 0 1px 0 rgba(255,255,255,.9); }
      .dsh-sync-page .pending[data-clean='true'] .overline { color: #168067; }
      .dsh-sync-page .pending[data-clean='true'] .overline span { color: #546c5d; }
      .dsh-sync-page .pending[data-clean='true'] .overline i { background: #96ab9e; }
      .dsh-sync-page .pending[data-clean='true'] .queue-badge { background: #e8f8ef; border-color: #c5ebd8; color: #197660; }
      .dsh-sync-page .pending[data-clean='true'] .queue-badge i { background: #2db58e; }
      .dsh-sync-page .pending[data-clean='true']::after { border-color: rgba(46,159,125,.12); box-shadow: 0 0 0 38px rgba(72,180,144,.027), 0 0 0 76px rgba(72,180,144,.02); }
      .dsh-sync-page .queue-empty { display: flex; align-items: center; gap: 13px; margin-top: 20px; padding: 15px 15px; border-radius: 15px; background: rgba(255,255,255,.68); border: 1px solid rgba(255,255,255,.92); }
      .dsh-sync-page .empty-orb { flex: none; width: 42px; height: 42px; border-radius: 13px; display: flex; align-items: center; justify-content: center; color: #0e856b; background: linear-gradient(145deg,#d6f7e7,#b9efd8); box-shadow: inset 0 1px 0 rgba(255,255,255,.65); }
      .dsh-sync-page .empty-orb svg { width: 21px; height: 21px; }
      .dsh-sync-page .queue-empty h4 { margin: 0; color: #284235; font-size: 14.2px; font-weight: 650; }
      .dsh-sync-page .queue-empty p { margin: 4px 0 0; color: #7c8f83; font-size: 11.7px; line-height: 1.5; }
      .dsh-sync-page .pending[data-clean='true'] .queue-foot { border-top-color: #dcece3; }
      .dsh-sync-page .pending[data-clean='true'] .next-run .ring { background: #e8f8ef; color: #18816a; border-color: #c9ebd9; }

      .dsh-sync-page .recent-row .dot.error { background: #dc6257; box-shadow: 0 0 0 3px rgba(220,98,87,.09); }
      .dsh-sync-page .recent-tag.error { color: #a43f38; background: #fff0ee; }
      .dsh-sync-page .recent-row .text-error { color: #a43f38; }

      .dsh-sync-page .dsh-sync-modal-backdrop { position: fixed; inset: 0; z-index: 80; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(19,35,28,.34); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
      .dsh-sync-page .dsh-sync-modal { width: min(545px, calc(100vw - 32px)); max-height: calc(100vh - 48px); overflow: auto; padding: 24px 25px 20px; border-radius: 22px; background: #fffdf8; border: 1px solid #fff; box-shadow: 0 28px 70px rgba(23,34,27,.28), 0 3px 8px rgba(23,34,27,.12); color: var(--ink); }
      .dsh-sync-page .modal-close { appearance: none; float: right; width: 27px; height: 27px; margin: -5px -6px 0 0; border: 0; border-radius: 8px; background: #f4f0e8; color: #697b71; font-size: 17px; line-height: 1; }
      .dsh-sync-page .modal-close:hover { background: #eee8dd; }
      .dsh-sync-page .modal-eyebrow { display: flex; align-items: center; gap: 7px; font-family: var(--mono); font-size: 10px; letter-spacing: .13em; font-weight: 700; color: #aa6f1b; }
      .dsh-sync-page .modal-eyebrow i { width: 5px; height: 5px; border-radius: 50%; background: #cf8e2d; }
      .dsh-sync-page .dsh-sync-modal h3 { margin: 7px 0 5px; font-family: var(--serif); font-size: 26px; font-weight: 700; letter-spacing: -.025em; color: #273b2f; line-height: 1.3; }
      .dsh-sync-page .modal-body { margin: 0; color: #536b5e; font-size: 12.2px; line-height: 1.65; overflow-wrap: anywhere; }
      .dsh-sync-page .modal-list { display: flex; flex-direction: column; gap: 4px; margin: 12px 0; padding: 8px 10px; max-height: 180px; overflow: auto; list-style: none; border-radius: 10px; background: #faf6ec; border: 1px solid #eee5d4; }
      .dsh-sync-page .modal-list li { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 3px 0; color: #5d5340; font-family: var(--mono); font-size: 10.6px; }
      .dsh-sync-page .modal-list li b { flex: none; min-width: 18px; color: #a7782e; font-size: 9.7px; font-weight: 650; }
      .dsh-sync-page .modal-list li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dsh-sync-page .modal-question { margin: 12px 0 4px; color: #364d40; font-size: 13px; font-weight: 650; }
      .dsh-sync-page .modal-after { margin: 0; color: #5d7367; font-size: 11.2px; line-height: 1.55; }
      .dsh-sync-page .modal-actions { display: flex; justify-content: flex-end; gap: 9px; margin-top: 17px; }
      .dsh-sync-page .modal-btn { appearance: none; height: 38px; padding: 0 15px; border-radius: 10px; border: 1px solid #e4dccf; background: transparent; color: #586c60; font-size: 12.2px; font-weight: 600; }
      .dsh-sync-page .modal-btn:hover { background: #f7f3eb; }
      .dsh-sync-page .modal-btn.primary { border-color: transparent; background: linear-gradient(145deg,#1b5847,#123b30); color: #f5fcf8; box-shadow: 0 6px 13px rgba(24,73,59,.16); }
      .dsh-sync-page .modal-btn.primary:hover { background: linear-gradient(145deg,#206350,#144538); }
      .dsh-sync-page .modal-btn[disabled] { opacity: .55; cursor: default; }
      .dsh-sync-page .modal-btn:focus-visible, .dsh-sync-page .modal-close:focus-visible, .dsh-sync-page .btn:focus-visible, .dsh-sync-page .save-btn:focus-visible, .dsh-sync-page .seg button:focus-visible, .dsh-sync-page .copy-btn:focus-visible, .dsh-sync-page .expand-files:focus-visible, .dsh-sync-page .restore-link:focus-visible { outline: 2px solid #2e9a81; outline-offset: 2px; }
      .dsh-sync-page .modal-ahead { margin: 8px 0 0; color: #705526; font-size: 11.8px; line-height: 1.6; }
      .dsh-sync-page .modal-warning { margin: 8px 0 0; padding: 7px 9px; border-radius: 8px; background: #fff4db; color: #765220; font-size: 11.4px; line-height: 1.55; }
      .dsh-sync-page .modal-error { margin: 10px 0 0; padding: 8px 10px; border-radius: 9px; background: #fff0ee; border: 1px solid #f1c9c5; color: #9f3e38; font-size: 11.8px; line-height: 1.55; }

      .dsh-sync-page .loading-shimmer { opacity: .55; }
      /* AA-oriented contrast pass for small supporting copy (visual hierarchy unchanged). */
      .dsh-sync-page .field-hint { color: #5f7367; }
      .dsh-sync-page .seg small { color: #5c7064; }
      .dsh-sync-page .file-meta { color: #7b6138; }
      .dsh-sync-page .next-run small { color: #745b36; }
      .dsh-sync-page .recent-head p { color: #5e7266; }
      .dsh-sync-page .footline { color: #5f7368; }
      .dsh-sync-page .footline code { color: #566b60; }
      .dsh-sync-page .metric label { color: #a6c8ba; }
      .dsh-sync-page .metric small { color: #a3c5b7; }
      .dsh-sync-page .metric.due small { color: #e1c08c; }
      .dsh-sync-page .queue-empty p { color: #5d7165; }
      .dsh-sync-page .queue-reassure { color: #6f5837; }
      .dsh-sync-page .modal-list li { font-size: 11px; }
      .dsh-sync-page .file-path { font-size: 11.2px; }

      @container (max-width: 1180px) {
        .dsh-sync-page .content { width: auto; max-width: 1120px; padding: 0 24px; }
        .dsh-sync-page .grid { grid-template-columns: 1fr; }
        .dsh-sync-page .settings, .dsh-sync-page .pending { min-height: 0; }
        .dsh-sync-page .head { flex-wrap: wrap; gap: 12px; }
        .dsh-sync-page .hero-bottom { flex-wrap: wrap; align-items: flex-start; gap: 14px; }
        .dsh-sync-page .hero-actions { padding-left: 0; flex-wrap: wrap; }
        .dsh-sync-page .metrics { flex: 1 1 500px; flex-wrap: wrap; row-gap: 12px; }
        .dsh-sync-page .metric { padding: 0 20px; }
        .dsh-sync-page .activity { grid-template-columns: 1fr; }
        .dsh-sync-page .local-privacy { border-left: 0; border-top: 1px solid rgba(255,255,255,.9); }
      }
      @container (max-width: 760px) {
        .dsh-sync-page .content { padding: 24px 16px 26px; }
        .dsh-sync-page .head h1 { font-size: 42px; }
        .dsh-sync-page .lede { font-size: 14px; }
        .dsh-sync-page .private-stamp { margin-top: 0; }
        .dsh-sync-page .hero { padding: 21px 20px 19px; border-radius: 22px; }
        .dsh-sync-page .hero h2 { font-size: 34px; }
        .dsh-sync-page .hero-bottom { flex-direction: column; align-items: stretch; }
        .dsh-sync-page .metric { padding: 0 15px; flex: 1 1 120px; }
        .dsh-sync-page .metric:first-child { padding-left: 0; }
        .dsh-sync-page .hero-actions { width: 100%; }
        .dsh-sync-page .hero-actions .btn { flex: 1; justify-content: center; }
        .dsh-sync-page .settings, .dsh-sync-page .pending { border-radius: 20px; padding: 20px 18px 17px; }
        .dsh-sync-page .mode-row { flex-direction: column; align-items: stretch; gap: 7px; }
        .dsh-sync-page .mode-label { width: auto; }
        .dsh-sync-page .two { grid-template-columns: 1fr; }
        .dsh-sync-page .settings-foot { flex-wrap: wrap; }
        .dsh-sync-page .restore-link { margin-left: 0; }
        .dsh-sync-page .activity { border-radius: 20px; }
        .dsh-sync-page .recent { padding: 17px 18px 13px; }
        .dsh-sync-page .recent-head { flex-wrap: wrap; gap: 4px 10px; }
        .dsh-sync-page .recent-row { grid-template-columns: 48px 10px minmax(0,1fr); }
        .dsh-sync-page .recent-tag { display: none; }
        .dsh-sync-page .footline { flex-wrap: wrap; gap: 4px; }
      }
      @container (max-width: 420px) {
        .dsh-sync-page .content { padding: 20px 12px 24px; }
        .dsh-sync-page .eyebrow { flex-wrap: wrap; row-gap: 3px; white-space: normal; }
        .dsh-sync-page .eyebrow .path { width: 100%; overflow-wrap: anywhere; }
        .dsh-sync-page .head h1 { font-size: 36px; overflow-wrap: anywhere; }
        .dsh-sync-page .private-stamp { white-space: normal; }
        .dsh-sync-page .hero { padding: 18px 15px 16px; }
        .dsh-sync-page .hero-top { flex-wrap: wrap; gap: 8px; }
        .dsh-sync-page .hero h2 { font-size: 29px; overflow-wrap: anywhere; }
        .dsh-sync-page .hero-badge { white-space: normal; height: auto; min-height: 28px; padding: 4px 10px; }
        .dsh-sync-page .metric strong { font-size: 20px; }
        .dsh-sync-page .settings, .dsh-sync-page .pending { padding: 18px 14px 15px; }
        .dsh-sync-page .repo-control { flex-wrap: wrap; }
        .dsh-sync-page .repo-url, .dsh-sync-page .repo-input { min-width: 0; width: 100%; }
        .dsh-sync-page .file-path { font-size: 10px; overflow-wrap: anywhere; white-space: normal; }
        .dsh-sync-page .queue-foot { flex-wrap: wrap; gap: 8px; }
        .dsh-sync-page .recent-row { grid-template-columns: 44px 9px minmax(0,1fr); }
        .dsh-sync-page .dsh-sync-modal { padding: 20px 16px 16px; }
        .dsh-sync-page .modal-actions { flex-wrap: wrap; }
        .dsh-sync-page .modal-btn { flex: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dsh-sync-page *, .dsh-sync-page *::before, .dsh-sync-page *::after { transition: none !important; animation: none !important; }
      }
    `

    const CSS = CONSOLE_CSS + EXTRA_CSS

    const ICONS = {
      shield: [
        ['path', { d: 'M12 3.2l7.1 2.9v5.2c0 4.6-3 8.1-7.1 9.6-4.1-1.5-7.1-5-7.1-9.6V6.1L12 3.2z' }],
        ['path', { d: 'M8.9 11.9l2.1 2.1 4.2-4.4' }],
      ],
      check: [['path', { d: 'M5.5 12.5l4.2 4.2L18.8 7' }]],
      lock: [
        ['rect', { x: 5.2, y: 10.3, width: 13.6, height: 9.8, rx: 2.4 }],
        ['path', { d: 'M8.3 10.3V7.9a3.7 3.7 0 017.4 0v2.4' }],
        ['circle', { cx: 12, cy: 15.2, r: 1.1, fill: 'currentColor' }],
      ],
      clock: [
        ['circle', { cx: 12, cy: 12, r: 8.3 }],
        ['path', { d: 'M12 7.5v5l3.1 1.8' }],
      ],
      sync: [['path', { d: 'M19 8.4A8 8 0 003.8 10M5.3 7.1v1.3A8 8 0 0020 12.6M5 15.6a8 8 0 0013.7 1.3M19 19.5v-3.8h-3.8' }]],
      chevDown: [['path', { d: 'M6.5 9.3L12 14.8l5.5-5.5' }]],
      chevUp: [['path', { d: 'M6.5 14.8L12 9.3l5.5 5.5' }]],
      copy: [
        ['rect', { x: 8, y: 8, width: 10, height: 11, rx: 2 }],
        ['path', { d: 'M15.5 5.5H7.3A2.3 2.3 0 005 7.8v8.1' }],
      ],
      branch: [
        ['circle', { cx: 7, cy: 5.8, r: 2.1 }],
        ['circle', { cx: 17, cy: 7.2, r: 2.1 }],
        ['circle', { cx: 7, cy: 18.2, r: 2.1 }],
        ['path', { d: 'M7 8v8.1M17 9.3c0 3.7-4 3.3-7.2 4.8' }],
      ],
      file: [
        ['path', { d: 'M7 3.8h7.2l3.8 3.9v11.6a1 1 0 01-1 1H7a1 1 0 01-1-1V4.8a1 1 0 011-1z' }],
        ['path', { d: 'M14 4v4h4M9 12h5.5M9 15.5h4' }],
      ],
      plug: [['path', { d: 'M10 4.5h4v3.2a2.4 2.4 0 103.4 3.4h2.3v4.5h-2.9a2.4 2.4 0 10-3.4 3.4V21H9.8v-3a2.4 2.4 0 10-3.4-3.4H4.5v-4.5h2.8a2.4 2.4 0 003.4-3.4V4.5z' }]],
      info: [
        ['circle', { cx: 12, cy: 12, r: 8.4 }],
        ['path', { d: 'M12 11v5' }],
        ['circle', { cx: 12, cy: 7.7, r: 1.05, fill: 'currentColor' }],
      ],
      arrow: [['path', { d: 'M5 12h13M13 6.7l5.3 5.3-5.3 5.3' }]],
      alert: [
        ['path', { d: 'M12 4.3l8.2 14.2H3.8L12 4.3z' }],
        ['path', { d: 'M12 9.5v4.3' }],
        ['circle', { cx: 12, cy: 16.2, r: 1, fill: 'currentColor' }],
      ],
    }

    function Glyph(props) {
      const children = ICONS[props.name] || ICONS.info
      return h('svg', {
        className: props.className, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
      }, children.map(([tag, attrs], index) => h(tag, { key: index, ...attrs })))
    }

    async function call(url, init) {
      const response = await fetch(url, {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        ...init,
      })
      const data = await response.json().catch(() => ({ ok: false, code: `http-${response.status}` }))
      return data
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function clockOf(value, withSeconds) {
      if (!value) return null
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return null
      const hm = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
      return withSeconds ? `${hm}:${pad2(date.getSeconds())}` : hm
    }

    function compactMessage(value, limit = 220) {
      const text = String(value ?? '').trim().replace(/\s+/g, ' ')
      return text.length > limit ? text.slice(0, limit - 1) + '…' : text
    }

    function draftFromStatus(data) {
      const seconds = Math.max(60, Math.round((data.intervalMs ?? data.debounceMs ?? 1800000) / SEC_MILLIS))
      return {
        mode: data.mode === 'auto' ? 'auto' : 'manual',
        remote: data.remote ?? '',
        branch: data.branch ?? 'main',
        seconds: String(seconds),
        custom: !PRESETS.includes(seconds),
      }
    }

    function sameDraft(a, b) {
      return a.mode === b.mode
        && String(a.remote ?? '').trim() === String(b.remote ?? '').trim()
        && String(a.branch ?? '').trim() === String(b.branch ?? '').trim()
        && Number(a.seconds) === Number(b.seconds)
    }

    function confirmSnapshotFrom(data) {
      return {
        dirty: Number(data.dirty ?? 0),
        changes: Array.isArray(data.changes) ? data.changes.slice() : [],
        truncated: Boolean(data.truncated),
        remote: data.remote ?? '',
        mode: data.mode === 'auto' ? 'auto' : 'manual',
        ahead: Math.max(0, Number(data.ahead) || 0),
      }
    }

    function sameConfirmSnapshot(a, b) {
      return Boolean(a && b)
        && a.dirty === b.dirty
        && a.truncated === b.truncated
        && a.remote === b.remote
        && a.mode === b.mode
        && a.ahead === b.ahead
        && a.changes.length === b.changes.length
        && a.changes.every((line, index) => line === b.changes[index])
    }

    function intervalText(seconds, t) {
      const n = Math.max(60, Math.round(Number(seconds) || 1800))
      if (n % 3600 === 0) return t.intervalEvery(n / 3600, 'h')
      if (n % 60 === 0) return t.intervalEvery(Math.max(1, Math.round(n / 60)), 'm')
      return t.intervalExact(Math.floor(n / 60), n % 60)
    }

    function remoteCredentialIssue(value) {
      const raw = String(value ?? '').trim()
      if (!raw) return ''
      if (/(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,})/.test(raw)) return 'credentials'
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
        try {
          const parsed = new URL(raw)
          if (parsed.password || (parsed.username && /^(https?|git|ftp):$/i.test(parsed.protocol))) return 'credentials'
          for (const key of parsed.searchParams.keys()) if (/token|password|passwd|secret|api[_-]?key/i.test(key)) return 'credentials'
        } catch {
          return 'invalid'
        }
        return ''
      }
      if (/^[^@\s/:]+@[^:\s/]+:[^\s]+$/.test(raw)) return '' // SCP-style ssh, e.g. git@github.com:owner/repo.git
      return 'invalid'
    }

    function statusTone(status) {
      if (status === null) return 'loading'
      if (status.ok === false) return 'error'
      const failures = Number(status.failures ?? 0)
      if (status.lastError || failures > 0) return failures >= 3 ? 'error' : 'warn'
      if (staleAutoIs(status)) return 'warn'
      if (status.mode === 'auto' && status.remote && (!status.upstream || status.aheadBehindKnown === false)) return 'warn'
      if (Number(status.behind) > 0 || Number(status.ahead) > 0) return 'warn'
      return 'ok'
    }

    function staleAutoIs(status) {
      if (!status || status.ok === false || status.mode !== 'auto' || !status.lastPushAt || !(Number(status.intervalMs) > 0)) return false
      const age = Date.now() - Date.parse(status.lastPushAt)
      return Number.isFinite(age) && age > Number(status.intervalMs) * 1.5
    }

    function parseChange(line) {
      const text = String(line ?? '').trim()
      const match = /^([A-Z?]{1,2})\s+(.+)$/.exec(text)
      return match ? { code: match[1], path: match[2] } : { code: 'M', path: text }
    }

    function fileKind(path, t) {
      if (path.startsWith('plugins/')) return { type: 'plugins', label: t.pluginSource, icon: 'plug' }
      if (path.startsWith('created-plugins/')) return { type: 'created', label: t.tempPage, icon: 'file' }
      if (path.startsWith('skills/')) return { type: 'skills', label: t.skillFile, icon: 'file' }
      if (path === 'cordis.patch.yml') return { type: 'config', label: t.configRegister, icon: 'file' }
      return { type: 'file', label: t.profileFile, icon: 'file' }
    }

    function groupChanges(lines, t) {
      const groups = new Map()
      for (const line of lines || []) {
        const change = parseChange(line)
        const kind = fileKind(change.path, t)
        let key = change.path
        const nested = /^(plugins|created-plugins|skills)\/([^/]+)\//.exec(change.path)
        if (nested) key = `${nested[1]}/${nested[2]}/`
        if (!groups.has(key)) groups.set(key, { key, count: 0, files: [], ...kind })
        const group = groups.get(key)
        group.count += 1
        group.files.push({ ...change, ...kind })
      }
      return Array.from(groups.values())
    }

    function Page(props) {
      const locale = props.locale === 'en' ? 'en' : 'zh'
      // The slot's bound translator is callable (t('key')); the console copy is
      // looked up as data so plural helpers can stay ordinary functions.
      const t = DICT[locale] || DICT.zh
      const [status, setStatus] = useState(null)
      const [draft, setDraft] = useState(null)
      const [busy, setBusy] = useState(null)
      const [notice, setNotice] = useState(null)
      const [confirmPush, setConfirmPush] = useState(false)
      const [confirmSnapshot, setConfirmSnapshot] = useState(null)
      const [confirmProblem, setConfirmProblem] = useState(null)
      const [showFiles, setShowFiles] = useState(false)
      const [copied, setCopied] = useState(false)
      const copyTimer = useRef(null)
      const modalRef = useRef(null)
      const syncTriggerRef = useRef(null)

      const load = useCallback(async () => {
        const data = await call(STATUS_ROUTE)
        setStatus(data)
        if (data && (data.ok || data.mode)) {
          const latest = draftFromStatus(data)
          setDraft(previous => previous && !sameDraft(previous, latest) ? previous : latest)
        }
        return data
      }, [])

      useEffect(() => {
        load().catch(() => setStatus({ ok: false, code: 'status-failed', reason: 'status-failed' }))
      }, [load])

      useEffect(() => () => {
        if (copyTimer.current) clearTimeout(copyTimer.current)
      }, [])

      // Status is a snapshot. Re-read on focus/visibility and at a low cadence so
      // background auto ticks become visible without wiping an unsaved draft.
      useEffect(() => {
        const refresh = () => {
          if (document.visibilityState === 'hidden') return
          load().catch(() => {})
        }
        const timer = setInterval(refresh, 30000)
        window.addEventListener('focus', refresh)
        document.addEventListener('visibilitychange', refresh)
        return () => {
          clearInterval(timer)
          window.removeEventListener('focus', refresh)
          document.removeEventListener('visibilitychange', refresh)
        }
      }, [load])

      useEffect(() => {
        if (!confirmPush) return undefined
        const dialog = modalRef.current
        const previous = syncTriggerRef.current || document.activeElement
        const focusables = () => Array.from(dialog?.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') || []).filter(node => node.getClientRects().length > 0)
        const initial = dialog?.querySelector('[data-initial-focus="true"]') || focusables()[0]
        if (initial) initial.focus()
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setConfirmPush(false)
            return
          }
          if (event.key !== 'Tab') return
          const nodes = focusables()
          if (nodes.length === 0) return
          const first = nodes[0]
          const last = nodes[nodes.length - 1]
          if (event.shiftKey && (document.activeElement === first || !dialog?.contains(document.activeElement))) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && (document.activeElement === last || !dialog?.contains(document.activeElement))) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('keydown', onKeyDown)
          window.setTimeout(() => {
            if (previous && document.contains(previous) && !previous.disabled) previous.focus()
          }, 0)
        }
      }, [confirmPush])

      const canConfigure = Boolean(status && (status.ok !== false || status.mode))
      const offlineOnly = Boolean(status && !canConfigure)
      const savedDraft = canConfigure ? draftFromStatus(status) : null
      const effectiveDraft = draft || DEFAULT_DRAFT
      const dirtySettings = Boolean(canConfigure && draft && savedDraft && !sameDraft(draft, savedDraft))
      const busyNow = busy !== null
      const tone = statusTone(status)
      const dirty = Number(status?.dirty ?? 0)
      const failures = Number(status?.failures ?? 0)
      const trackingKnown = Boolean(status && status.ok !== false && status.upstream && status.aheadBehindKnown !== false)
      const aheadCount = trackingKnown ? Math.max(0, Number(status?.ahead) || 0) : 0
      const behindCount = trackingKnown ? Math.max(0, Number(status?.behind) || 0) : 0
      const hasFailure = failures > 0 || Boolean(status?.lastError)
      const staleAuto = staleAutoIs(status)
      const unlinked = Boolean(status && status.ok !== false && status.remote && (!status.upstream || status.aheadBehindKnown === false))
      const groups = groupChanges(status?.changes || [], t)
      const changesList = (status?.changes || []).map(parseChange)
      const lastVerify = clockOf(status?.lastPushAt, true)
      const lastVerifyShort = clockOf(status?.lastPushAt, false)
      const nextAuto = clockOf(status?.nextAutoAt, false)
      const lastCommit = status?.lastCommit
      const commitClock = clockOf(lastCommit?.at, false)
      const lastCommitHash = typeof lastCommit?.hash === 'string' && lastCommit.hash ? lastCommit.hash.slice(0, 7) : null
      const verifiedSha = typeof status?.lastVerifiedSha === 'string' && status.lastVerifiedSha ? status.lastVerifiedSha.slice(0, 7) : null
      const currentSeconds = Math.max(60, Math.round(Number(status?.intervalMs ?? status?.debounceMs ?? 1800000) / SEC_MILLIS))
      // The hero always reports the configuration that is actually running;
      // unsaved edits are previewed only inside the settings card.
      const cadence = !status?.mode ? '—' : status.mode === 'auto' ? intervalText(currentSeconds, t) : t.modeManual
      const isErrorLike = tone === 'error' || tone === 'warn'
      const statusLoaded = status !== null
      const actionsDisabled = busyNow || !statusLoaded || !canConfigure
      const settingsDisabled = busyNow || !statusLoaded || !canConfigure

      let headline = t.heroLoading
      if (tone === 'ok') headline = t.heroOK
      else if (tone === 'warn' && !hasFailure) {
        if (behindCount > 0) headline = t.heroWarnBehind(behindCount)
        else if (aheadCount > 0) headline = t.heroWarnAhead(aheadCount)
        else if (staleAuto) headline = t.heroWarnStale
        else if (unlinked) headline = t.heroLinkUnknown
        else headline = t.heroWarn
      } else if (tone === 'warn') headline = t.heroWarn
      else if (tone === 'error') headline = status?.lastError || failures > 0 ? t.heroError : canConfigure ? t.heroIssue : t.heroUnavailable

      let badge = t.badgeLoading
      if (tone === 'ok') badge = t.badgeOK
      else if (tone === 'warn') {
        if (hasFailure) badge = failures > 0 ? t.badgeFailedBefore : t.badgeWarn
        else if (behindCount > 0) badge = t.badgeBehind
        else if (aheadCount > 0) badge = t.badgeAhead(aheadCount)
        else if (staleAuto) badge = t.badgeStale
        else if (unlinked) badge = t.badgeLinkUnknown
        else badge = t.badgeWarn
      }
      else if (tone === 'error') badge = status?.lastError || failures > 0 ? t.badgeError : canConfigure ? t.badgeIssue : t.badgeUnavailable

      let alignment = t.alignmentUnknown
      if (status && status.ok !== false && status.upstream) {
        if (!trackingKnown) alignment = t.alignmentUnknown
        else if (Number(status.behind) > 0) alignment = t.remoteBehind(Number(status.behind))
        else if (Number(status.ahead) > 0) alignment = t.aheadLocal(Number(status.ahead))
        else alignment = t.aligned
      } else if (status && status.ok !== false && !status.upstream) {
        alignment = t.alignmentUnknown
      }
      let heroSmall = t.manualOnly
      if (status?.mode === 'auto') heroSmall = nextAuto ? t.nextExpected(nextAuto) : t.noNextRun
      if (tone === 'loading') heroSmall = t.noNextRun

      const verifySmall = status?.lastPushAt
        ? (verifiedSha ? t.verifiedReadback(verifiedSha) : t.lastVerify)
        : t.noVerify
      const pendingSmall = dirty > 0
        ? (status?.mode === 'auto' ? t.pendingNext : t.pendingManual)
        : t.pendingNone

      const errorLabel = failures >= 3
        ? t.failCount(failures)
        : failures > 0
          ? t.failTimes(failures)
          : t.issueLabel
      const retryNote = status?.mode === 'manual' ? t.manualRetry : t.autoRetry

      const intervalHint = status?.mode === 'auto'
        ? t.intervalHint(lastVerifyShort, nextAuto)
        : t.intervalManualHint
      const branchHint = t.branchHint(String(effectiveDraft.branch || 'main').trim() || 'main')

      const setDraftField = patch => setDraft(previous => ({ ...(previous || DEFAULT_DRAFT), ...patch }))

      const showNotice = (toneName, text) => setNotice({ tone: toneName, text })

      const reloadStatus = async () => {
        if (busyNow) return
        setBusy('reload')
        setNotice(null)
        try {
          const data = await load()
          if (data && data.ok !== false) showNotice('success', t.reloaded)
          else showNotice('error', `${t.reloadFailed}${data?.code === 'no-repo' ? t.noRepo : data?.code === 'no-remote' ? t.noRemote : t.statusOffline}`)
        } catch (error) {
          showNotice('error', `${t.reloadFailed}${compactMessage(error?.message ?? error)}`)
        } finally {
          setBusy(null)
        }
      }

      const runAction = async kind => {
        if (busyNow) return
        setBusy(kind)
        setNotice(null)
        setConfirmPush(false)
        const endpoint = kind === 'push' ? PUSH_ROUTE : FETCH_ROUTE
        try {
          let result
          try {
            result = await call(endpoint, { method: 'POST' })
          } catch (error) {
            showNotice('error', `${kind === 'push' ? t.noticePushFailed : t.fetchFailed}: ${compactMessage(error?.message ?? error)}`)
            return
          }
          if (result.ok === false) {
            if (result.code === 'remote-ahead') showNotice('warn', t.remoteAhead(result.behind ?? 0))
            else if (result.code === 'busy') showNotice('info', t.syncBusy)
            else showNotice('error', `${kind === 'push' ? t.noticePushFailed : t.fetchFailed}: ${compactMessage(result.reason ?? result.code ?? '')}`)
          } else if (kind === 'push') {
            showNotice('success', result.committed ? t.noticePushed : t.noticeClean)
          } else {
            showNotice(result.incoming > 0 ? 'warn' : 'success', result.incoming > 0 ? t.noticeFetchIncoming(result.incoming) : t.noticeFetchNone)
          }
          try {
            await load()
          } catch {
            setNotice(previous => ({ tone: 'warn', text: `${previous?.text ? `${previous.text} ` : ''}${t.refreshFailed}` }))
          }
        } catch (error) {
          showNotice('error', `${kind === 'push' ? t.noticePushFailed : t.fetchFailed}: ${compactMessage(error?.message ?? error)}`)
        } finally {
          setBusy(null)
        }
      }

      const handleSyncClick = async () => {
        if (actionsDisabled) return
        syncTriggerRef.current = document.activeElement
        setBusy('lookup')
        setNotice(null)
        setConfirmProblem(null)
        let fresh
        try {
          fresh = await load()
        } catch {
          setBusy(null)
          showNotice('error', t.confirmRefreshFailed)
          return
        }
        setBusy(null)
        if (fresh && fresh.ok === false && fresh.mode) {
          await runAction('push')
          return
        }
        if (!fresh || fresh.ok === false) {
          showNotice('error', fresh?.code === 'no-repo' ? t.noRepo : t.confirmRefreshFailed)
          return
        }
        if (Number(fresh.dirty) > 0) {
          setConfirmSnapshot(confirmSnapshotFrom(fresh))
          setConfirmPush(true)
          return
        }
        await runAction('push')
      }

      const confirmPushNow = async () => {
        if (busyNow || !confirmSnapshot) return
        setBusy('confirm')
        setConfirmProblem(null)
        let fresh
        try {
          fresh = await call(STATUS_ROUTE)
        } catch {
          setBusy(null)
          setConfirmProblem(t.confirmRefreshFailed)
          return
        }
        if (!fresh || fresh.ok === false) {
          setBusy(null)
          setConfirmProblem(fresh?.code === 'no-repo' ? t.noRepo : t.confirmRefreshFailed)
          return
        }
        const nextSnapshot = confirmSnapshotFrom(fresh)
        setStatus(fresh)
        if (!sameConfirmSnapshot(confirmSnapshot, nextSnapshot)) {
          setBusy(null)
          if (nextSnapshot.dirty > 0) {
            setConfirmSnapshot(nextSnapshot)
            setConfirmProblem(t.confirmStale)
          } else {
            setConfirmPush(false)
            setConfirmSnapshot(null)
            showNotice('info', t.confirmNowClean)
            await runAction('push')
          }
          return
        }
        setConfirmPush(false)
        setConfirmSnapshot(null)
        await runAction('push')
      }

      const handleSave = async () => {
        if (settingsDisabled) return
        if (!dirtySettings) {
          showNotice('info', t.noChanges)
          return
        }
        const mode = effectiveDraft.mode
        const remote = String(effectiveDraft.remote ?? '').trim()
        const branch = String(effectiveDraft.branch ?? '').trim()
        const seconds = Number(effectiveDraft.seconds)
        if (mode === 'auto' && (!Number.isFinite(seconds) || seconds < 60)) {
          showNotice('error', t.checkInterval)
          return
        }
        if (mode === 'auto' && !remote) {
          showNotice('error', t.checkRemoteField)
          return
        }
        const remoteIssue = remoteCredentialIssue(remote)
        if (remoteIssue === 'credentials') {
          showNotice('error', t.checkRemoteCredentials)
          return
        }
        if (remoteIssue === 'invalid') {
          showNotice('error', t.checkRemoteInvalid)
          return
        }
        if (!branch) {
          showNotice('error', t.checkBranch)
          return
        }
        setBusy('save')
        setNotice(null)
        const payload = {
          mode, remote, branch,
          intervalMs: Number.isFinite(seconds) && seconds >= 60 ? Math.round(seconds) * SEC_MILLIS : currentSeconds * SEC_MILLIS,
        }
        try {
          const result = await call(CONFIG_ROUTE, { method: 'POST', body: JSON.stringify(payload) })
          if (result.ok === false) {
            showNotice('error', `${t.saveFailed}: ${compactMessage(result.reason ?? result.code ?? '')}`)
          } else {
            showNotice('success', mode === 'auto' ? t.savedAuto : t.savedManual)
            await new Promise(resolve => setTimeout(resolve, 1600))
            try {
              await load()
            } catch {
              setNotice(previous => ({ tone: 'warn', text: `${previous?.text ? `${previous.text} ` : ''}${t.refreshFailed}` }))
            }
          }
        } catch (error) {
          showNotice('error', `${t.saveFailed}: ${compactMessage(error?.message ?? error)}`)
        } finally {
          setBusy(null)
        }
      }

      const restoreDraft = () => {
        if (!canConfigure) return
        setDraft(draftFromStatus(status))
        setNotice(null)
      }

      const copyRemote = async () => {
        const value = String(effectiveDraft.remote ?? '').trim()
        if (!value) return
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          if (copyTimer.current) clearTimeout(copyTimer.current)
          copyTimer.current = setTimeout(() => { setCopied(false); copyTimer.current = null }, 1500)
        } catch {
          showNotice('error', t.copyFailed)
        }
      }

      const selectValue = effectiveDraft.custom || !PRESETS.includes(Number(effectiveDraft.seconds))
        ? 'custom'
        : String(effectiveDraft.seconds)

      const failureDetail = status?.lastError
        ? compactMessage(status.lastError)
        : status?.ok === false
          ? (status.code === 'no-repo' ? t.noRepo : status.code === 'no-remote' ? t.noRemote : t.statusOffline)
          : failures > 0 ? t.failureNoDetail : ''
      const alertLines = []
      if (isErrorLike) {
        if (hasFailure || status?.ok === false) {
          alertLines.push({ label: errorLabel, text: failureDetail, small: hasFailure ? retryNote : null })
        } else {
          if (behindCount > 0) alertLines.push({ label: t.warningBehindLabel(behindCount), text: t.warningBehindDetail })
          if (aheadCount > 0) alertLines.push({ label: t.warningAheadLabel(aheadCount), text: t.warningAheadDetail(nextAuto, status?.mode === 'manual', aheadCount) })
          if (staleAuto) alertLines.push({ label: t.warningStaleLabel, text: t.warningStaleDetail(intervalText(currentSeconds, t)) })
          if (unlinked && aheadCount === 0 && behindCount === 0) alertLines.push({ label: t.warningLinkLabel, text: t.warningLinkDetail(status?.branch || 'main') })
        }
      }

      const savedLabel = dirtySettings ? t.unsaved : t.savedState
      const displayedDir = status?.dir ? String(status.dir).replace(/^\/Users\/[^/]+\//, '~/') : '~/.dsh/profiles/desktop'

      const syncButtonLabel = busy === 'push'
        ? t.syncing
        : busy === 'lookup'
          ? t.checking
          : (tone === 'error' || status?.lastError || failures > 0 ? t.retryNow : t.syncNow)

      const pendingNextLabel = status?.mode === 'auto'
        ? (nextAuto ? t.approx(nextAuto) : '—')
        : t.manualTrigger

      const modalSnapshot = confirmSnapshot
      const modalDirty = modalSnapshot?.dirty ?? dirty
      const modalChanges = modalSnapshot?.changes ?? status?.changes ?? []
      const modalFiles = modalChanges.map(parseChange)
      const modalMode = modalSnapshot?.mode ?? status?.mode ?? 'auto'
      const modalAhead = modalSnapshot?.ahead ?? aheadCount
      const modalRemote = modalSnapshot?.remote || status?.remote || t.noRemote
      const modalTruncated = modalSnapshot?.truncated ?? Boolean(status?.truncated)

      const heroProps = {
        className: 'hero', 'data-tone': tone, 'aria-label': `${t.heroKicker} / ${t.heroKickerZh}`,
      }
      const headlineMatch = /^(.*?)([。.]|…)$/.exec(headline)
      const headlineMain = headlineMatch ? headlineMatch[1] : headline
      const headlineAccent = headlineMatch && headlineMatch[2] !== '…' ? headlineMatch[2] : null

      const heroChildren = [
        h('div', { className: 'hero-top', key: 'top' },
          h('div', { className: 'hero-brand' },
            h('span', { className: 'hero-ico' }, h(Glyph, { name: tone === 'error' || tone === 'warn' ? 'alert' : 'shield' })),
            h('span', { className: 'hero-kicker' }, t.heroKicker, h('i', null, '/'), h('b', null, t.heroKickerZh))),
          h('span', { className: 'hero-badge' }, h('i', null), badge)),
        h('h2', { key: 'headline', className: tone === 'loading' ? 'loading-shimmer' : undefined }, headlineMain, headlineAccent ? h('span', null, headlineAccent) : null),
        h('div', { className: 'hero-sub', key: 'sub' },
          h('b', null, alignment),
          h('span', { className: 'sep' }, '·'),
          h('span', null, t.recentCommit),
          h('code', null, lastCommitHash || '—'),
          h('span', null, commitClock || '—'),
          status?.lastCommit?.subject ? h('span', { className: 'msg' }, `· ${compactMessage(lastCommit.subject, 86)}`) : null),
        alertLines.length > 0 ? h('div', { className: 'hero-alert', role: 'alert', key: 'alert' },
          h(Glyph, { name: 'alert' }),
          h('div', { className: 'hero-alert-text' }, alertLines.map((line, index) => h('div', { className: 'hero-alert-line', key: index }, h('b', null, line.label), line.text, line.small ? h('small', null, line.small) : null)))) : null,
        h('div', { className: 'hero-bottom', key: 'bottom' },
          h('div', { className: 'metrics' },
            h('div', { className: 'metric', key: 'verify' }, h('label', null, t.lastVerify), h('strong', null, lastVerify || '—'), h('small', null, verifySmall)),
            h('div', { className: 'metric', key: 'cadence' }, h('label', null, t.autoCadence), h('strong', null, cadence), h('small', null, heroSmall)),
            h('div', { className: 'metric' + (dirty > 0 ? ' due' : ''), key: 'pending' },
              h('label', null, t.pendingLabel),
              h('strong', null, String(dirty), h('span', { className: 'unit' }, t.unitFiles)),
              h('small', null, pendingSmall))),
          h('div', { className: 'hero-actions' },
            offlineOnly
              ? h('button', { className: 'btn primary', type: 'button', disabled: busyNow, onClick: () => void reloadStatus() },
                h(Glyph, { name: 'sync' }), busy === 'reload' ? t.reloading : t.reload)
              : h('button', { className: 'btn primary', type: 'button', disabled: actionsDisabled, onClick: () => void handleSyncClick() },
                h(Glyph, { name: 'sync' }), syncButtonLabel),
            h('button', { className: 'btn ghost-dark', type: 'button', disabled: actionsDisabled || !status?.remote, onClick: () => void runAction('fetch') },
              h(Glyph, { name: 'branch' }), busy === 'fetch' ? t.checking : t.checkRemote))),
      ]

      const settingsChildren = [
        h('div', { className: 'card-top', key: 'top' },
          h('div', null,
            h('div', { className: 'overline' }, h('i', null), h('span', null, t.settingsOverline), h('i', null), h('span', null, t.settingsZh)),
            h('h3', null, t.settingsHeading)),
          h('span', { className: 'profile-chip' }, h(Glyph, { name: 'lock' }), t.profileChip)),
        h('div', { className: 'settings-body', key: 'body' },
          h('div', { className: 'mode-row' },
            h('div', { className: 'mode-label' }, h('b', null, t.modeLabel), h('small', null, t.modeHint)),
            h('div', { className: 'seg', role: 'group', 'aria-label': t.modeLabel },
              h('button', { type: 'button', className: effectiveDraft.mode === 'auto' ? 'on' : undefined, 'aria-pressed': effectiveDraft.mode === 'auto' ? 'true' : 'false', disabled: settingsDisabled, onClick: () => setDraftField({ mode: 'auto' }) },
                h('span', null, h('b', null, t.modeAuto), h('small', null, t.modeAutoDesc)), h('span', { className: 'tick' }, h(Glyph, { name: 'check' }))),
              h('button', { type: 'button', className: effectiveDraft.mode === 'manual' ? 'on' : undefined, 'aria-pressed': effectiveDraft.mode === 'manual' ? 'true' : 'false', disabled: settingsDisabled, onClick: () => setDraftField({ mode: 'manual' }) },
                h('span', null, h('b', null, t.modeManual), h('small', null, t.modeManualDesc)), h('span', { className: 'tick' }, h(Glyph, { name: 'check' }))))),
          h('div', { className: 'two' },
            h('div', { className: 'field' },
              h('div', { className: 'field-label-line' }, h('label', null, t.intervalLabel, h('span', { className: 'field-sub' }, t.exactSeconds(Math.max(60, Math.round(Number(effectiveDraft.seconds) || currentSeconds)))))),
              h('div', { className: 'control' + (effectiveDraft.mode === 'manual' || settingsDisabled ? ' is-disabled' : '') },
                h(Glyph, { name: 'clock' }),
                h('select', { 'aria-label': t.intervalLabel, value: selectValue, disabled: settingsDisabled || effectiveDraft.mode === 'manual', onChange: event => {
                  const value = event.target.value
                  if (value === 'custom') setDraftField({ custom: true })
                  else setDraftField({ seconds: value, custom: false })
                } },
                  PRESETS.map(seconds => h('option', { key: seconds, value: String(seconds) }, intervalText(seconds, t))),
                  h('option', { value: 'custom' }, t.custom)),
                h(Glyph, { name: 'chevDown', className: 'chev' })),
              effectiveDraft.custom ? h('div', { className: 'custom-seconds' },
                h('input', { type: 'number', min: 60, step: 60, 'aria-label': t.customSeconds, value: effectiveDraft.seconds, disabled: settingsDisabled || effectiveDraft.mode === 'manual', onChange: event => setDraftField({ seconds: event.target.value }) }),
                h('span', null, t.seconds)) : null,
              h('div', { className: 'field-hint' }, intervalHint)),
            h('div', { className: 'field' },
              h('div', { className: 'field-label-line' }, h('label', null, t.branchLabel)),
              h('div', { className: 'control' + (settingsDisabled ? ' is-disabled' : '') },
                h(Glyph, { name: 'branch', className: 'branchicon' }),
                h('input', { type: 'text', spellCheck: false, 'aria-label': t.branchLabel, value: effectiveDraft.branch, disabled: settingsDisabled, onChange: event => setDraftField({ branch: event.target.value }) }),
                h(Glyph, { name: 'chevDown', className: 'chev' })),
              h('div', { className: 'field-hint' }, branchHint))),
          h('div', { className: 'field' },
            h('div', { className: 'field-label-line' },
              h('label', null, h(Glyph, { name: 'lock' }), t.remoteLabel),
              h('span', { className: 'mini-private' }, h(Glyph, { name: 'lock' }), t.privateOnly)),
            h('div', { className: 'repo-control' },
              h('span', { className: 'repo-icon' }, h(Glyph, { name: 'shield' })),
              h('input', { className: 'repo-input', type: 'url', spellCheck: false, 'aria-label': t.remoteLabel, value: effectiveDraft.remote, disabled: settingsDisabled, placeholder: 'https://github.com/<owner>/<repo>.git', onChange: event => setDraftField({ remote: event.target.value }) }),
              h('button', { className: 'copy-btn', type: 'button', disabled: !effectiveDraft.remote || settingsDisabled, onClick: () => void copyRemote() }, h(Glyph, { name: copied ? 'check' : 'copy' }), copied ? t.copied : t.copy)),
            h('div', { className: 'field-hint' }, t.remoteHint)),
          h('div', { className: 'settings-foot' },
            h('button', { className: 'save-btn', type: 'button', disabled: settingsDisabled, onClick: () => void handleSave() }, busy === 'save' ? t.saving : t.save),
            h('span', { className: 'saved-state', 'data-dirty': dirtySettings ? 'true' : 'false' }, h(Glyph, { name: dirtySettings ? 'info' : 'check' }), savedLabel),
            h('button', { className: 'restore-link', type: 'button', disabled: !dirtySettings || settingsDisabled, onClick: restoreDraft }, t.restore))),
      ]

      let pendingBody
      if (dirty > 0 && groups.length > 0) {
        pendingBody = [
          h('div', { className: 'files' + (showFiles ? ' is-expanded' : ''), key: 'files' },
            (showFiles ? groups.flatMap(group => group.files) : groups).map(item => {
              const isGroup = !item.path || item.files
              const path = isGroup ? item.key : item.path
              const kindLabel = item.label
              const count = isGroup ? item.count : null
              const code = isGroup ? (count === 1 ? item.files[0].code : String(count)) : item.code
              return h('div', { className: 'file-group', key: path },
                h('span', { className: 'file-icon' }, h(Glyph, { name: item.icon || 'file' })),
                h('div', { className: 'file-info' },
                  h('div', { className: 'file-path', title: path }, path),
                  h('div', { className: 'file-meta' }, kindLabel + ' · ' + t.filesCount(count ?? 1))),
                h('span', { className: 'file-mark' + (count > 1 ? ' four' : '') }, code))
            })),
          h('button', { className: 'expand-files', type: 'button', key: 'toggle', 'aria-expanded': showFiles ? 'true' : 'false', onClick: () => setShowFiles(value => !value) },
            showFiles ? t.collapseFiles : status?.truncated ? t.expandShown(changesList.length) : t.expandAll(changesList.length),
            h(Glyph, { name: showFiles ? 'chevUp' : 'chevDown' })),
          status?.truncated ? h('p', { className: 'queue-truncated', key: 'trunc' }, t.truncated(dirty, changesList.length)) : null,
        ]
      } else {
        pendingBody = h('div', { className: 'queue-empty', key: 'empty' },
          h('span', { className: 'empty-orb' }, h(Glyph, { name: 'check' })),
          h('div', null, h('h4', null, t.cleanTitle), h('p', null, t.cleanBody)))
      }

      const pendingChildren = [
        h('div', { className: 'queue-head', key: 'head' },
          h('div', null,
            h('div', { className: 'overline' }, h('i', null), h('span', null, t.pendingOverline), h('i', null), h('span', null, t.pendingZh)),
            dirty > 0
              ? h('h3', { className: 'queue-title' }, t.pendingTitleA, h('span', { className: 'count' }, String(dirty)), t.pendingTitleB, h('br'), t.pendingTitleC)
              : h('h3', { className: 'queue-title', style: { fontSize: '24px', marginTop: '10px' } }, t.cleanHeading)),
          h('span', { className: 'queue-badge' }, h('i', null), dirty > 0 ? t.pendingBadge : t.cleanBadge)),
        dirty > 0 ? h('div', { className: 'queue-reassure', key: 'reassure' }, h(Glyph, { name: 'info' }), h('span', null, h('b', null, t.notFailure), status?.mode === 'auto' ? t.pendingAfter : t.pendingAfterManual)) : null,
        pendingBody,
        h('div', { className: 'queue-foot', key: 'foot' },
          h('div', { className: 'next-run' },
            h('span', { className: 'ring' }, h(Glyph, { name: 'clock' })),
            h('div', null, h('small', null, status?.mode === 'auto' ? t.nextAuto : t.autoOff), h('b', null, pendingNextLabel))),
          h('span', { className: 'queue-private' }, h(Glyph, { name: 'lock' }), t.onlyPrivate)),
      ]

      const recentRows = []
      if (lastCommit) {
        recentRows.push(h('div', { className: 'recent-row', key: 'commit' },
          h('time', null, commitClock || '—'),
          h('span', { className: 'dot commit' }),
          h('div', { className: 'recent-text' }, h('b', null, lastCommitHash || '—'), lastCommit.subject),
          h('span', { className: 'recent-tag' }, t.tagCommit)))
      }
      recentRows.push(h('div', { className: 'recent-row', key: 'verify' },
        h('time', null, lastVerifyShort || '—'),
        h('span', { className: 'dot' + (status?.lastPushAt ? '' : ' plan') }),
        h('div', { className: 'recent-text' }, lastVerifyShort ? h('b', null, verifiedSha || '—') : null, h('em', null, lastVerifyShort ? t.verifiedLine : t.noVerifyLine)),
        h('span', { className: 'recent-tag green' }, t.tagVerify)))
      if (failures > 0 && status?.lastError) {
        recentRows.push(h('div', { className: 'recent-row', key: 'failure' },
          h('time', null, t.tagPending),
          h('span', { className: 'dot error' }),
          h('div', { className: 'recent-text text-error' }, t.failedLine(compactMessage(status.lastError, 100))),
          h('span', { className: 'recent-tag error' }, t.tagFailure)))
      }
      if (status?.mode === 'auto' && nextAuto) {
        recentRows.push(h('div', { className: 'recent-row', key: 'plan' },
          h('time', null, t.approx(nextAuto)),
          h('span', { className: 'dot plan' }),
          h('div', { className: 'recent-text muted' }, dirty > 0 ? t.nextPlanCarry(dirty) : t.nextPlanCheck),
          h('span', { className: 'recent-tag amber' }, t.tagPlan)))
      } else if (status && status.mode === 'manual') {
        recentRows.push(h('div', { className: 'recent-row', key: 'plan' },
          h('time', null, t.tagManual),
          h('span', { className: 'dot plan' }),
          h('div', { className: 'recent-text muted' }, t.manualPlan),
          h('span', { className: 'recent-tag' }, status?.remote ? t.tagManual : t.tagPending)))
      }

      const activity = h('section', { className: 'activity' },
        h('div', { className: 'recent' },
          h('div', { className: 'recent-head' }, h('div', { className: 'overline' }, h('i', null), h('span', null, t.recentOverline)), h('h4', null, t.recentTitle), h('p', null, t.recentSub)),
          recentRows),
        h('div', { className: 'local-privacy' },
          h('span', { className: 'lock-orb' }, h(Glyph, { name: 'lock' })),
          h('div', null,
            h('div', { className: 'label' }, t.localOnlyLabel),
            h('h4', null, t.privacyTitle),
            h('p', null, t.privacyBody),
            h('div', { className: 'chips' }, h('span', null, t.chipCreds), h('span', null, t.chipLogin), h('span', null, t.chipSessions), h('span', null, t.chipNode)))))

      const noticeBar = notice ? h('div', { className: 'dsh-sync-notice', 'data-tone': notice.tone, role: 'status', key: 'notice' },
        h(Glyph, { name: notice.tone === 'error' || notice.tone === 'warn' ? 'alert' : notice.tone === 'info' ? 'info' : 'check' }),
        h('span', { className: 'text' }, notice.text),
        h('button', { type: 'button', 'aria-label': t.noticeClose, title: t.noticeClose, onClick: () => setNotice(null) }, '×')) : null

      const modal = confirmPush ? h('div', { className: 'dsh-sync-modal-backdrop', role: 'presentation', onMouseDown: event => { if (event.target === event.currentTarget) { setConfirmPush(false); setConfirmSnapshot(null) } } },
        h('div', { className: 'dsh-sync-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dsh-sync-confirm-title', 'aria-describedby': 'dsh-sync-confirm-question', ref: modalRef },
          h('button', { className: 'modal-close', type: 'button', 'aria-label': t.noticeClose, onClick: () => setConfirmPush(false) }, '×'),
          h('div', { className: 'modal-eyebrow' }, h('i'), t.confirmEyebrow),
          h('h3', { id: 'dsh-sync-confirm-title' }, t.confirmTitle(modalDirty)),
          h('p', { className: 'modal-body' }, t.confirmBody(modalRemote)),
          modalAhead > 0 ? h('p', { className: 'modal-ahead' }, t.confirmAhead(modalAhead)) : null,
          h('ul', { className: 'modal-list' }, modalFiles.map((file, index) => h('li', { key: `${file.path}-${index}` }, h('b', null, file.code), h('span', { title: file.path }, file.path)))),
          modalTruncated ? h('p', { className: 'modal-warning' }, t.truncated(modalDirty, modalFiles.length)) : null,
          confirmProblem ? h('p', { className: 'modal-error', role: 'alert' }, confirmProblem) : null,
          h('p', { id: 'dsh-sync-confirm-question', className: 'modal-question' }, t.confirmQuestion),
          h('p', { className: 'modal-after' }, modalMode === 'auto' ? t.confirmAfterAuto : t.confirmAfterManual),
          h('div', { className: 'modal-actions' },
            h('button', { className: 'modal-btn', type: 'button', disabled: busyNow, 'data-initial-focus': 'true', onClick: () => setConfirmPush(false) }, t.cancel),
            h('button', { className: 'modal-btn primary', type: 'button', disabled: busyNow, onClick: () => void confirmPushNow() }, busy === 'confirm' ? t.checkingLatest : busy === 'push' ? t.confirming : t.confirmGo)))) : null

      return h('section', { className: 'dsh-sync-page', 'aria-label': t.title },
        h('style', null, CSS),
        h('div', { className: 'main' },
          h('div', { className: 'halo a' }), h('div', { className: 'halo b' }),
          h('div', { className: 'content' },
            h('header', { className: 'head' },
              h('div', null,
                h('div', { className: 'eyebrow' }, h('span', null, t.eyebrow1), h('span', { className: 'slash' }, '/'), h('span', null, t.eyebrow2), h('span', { className: 'slash' }, '/'), h('span', { className: 'path' }, displayedDir)),
                h('h1', null, t.title, h('span', null, locale === 'en' ? '.' : '。')),
                h('p', { className: 'lede' }, t.ledeA, h('b', null, t.ledeB))),
              h('div', { className: 'private-stamp' }, h(Glyph, { name: 'lock' }), h('span', null, t.privateRepo), h('i'), h('small', null, t.privateOnly))),
            h('section', heroProps, heroChildren),
            noticeBar,
            h('div', { className: 'grid' },
              h('section', { className: 'surface settings' }, settingsChildren),
              h('section', { className: 'surface pending', 'data-clean': dirty > 0 ? 'false' : 'true' }, pendingChildren)),
            activity,
            h('div', { className: 'footline' },
              h('div', { className: 'dot-legend' }, h('i'), h('span', null, t.footTitle)),
              h('code', null, t.footRight))),
          modal))
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en }), 'dsh-sync: dictionaries')
        const t = ctx.locale.bind(NS)

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: () => t('panel'),
          locale: NS,
        }, SyncGlyph)), 'dsh-sync: sidebar entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, Page)), 'dsh-sync: page')

        ctx.effect(() => () => {
          try {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) ctx.layout.selectPanel(null)
          } catch {}
        }, 'dsh-sync: leave own panel')
      },
    }

    function SyncGlyph() {
      return h('svg', {
        viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', { d: 'M20 12a8 8 0 1 1-2.34-5.66', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('path', { d: 'M20 4v4h-4', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }
  },
})
