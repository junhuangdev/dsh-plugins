window.__ModuleLoader__.load({
  id: 'dsh-desk-widget',
  factory() {
    const ROUTE = '/dsh-desk-widget/bridge'
    const POLL_MS = 350
    const FAIL_MS = 1500

    return {
      inject: ['uiWorkspace', 'sessions'],
      apply(ctx) {
        let alive = true
        let timer
        let lastSeq = 0
        let lastEpoch = null

        const reportSelection = (seq, epoch) => {
          setTimeout(() => {
            if (!alive) return
            try {
              const snapshot = ctx.sessions.list.getSnapshot()
              const byId = snapshot && snapshot.byId ? snapshot.byId : {}
              let selectedSessionId = null
              for (const id of Object.keys(byId)) {
                const row = byId[id]
                if (row && row.retainedBy && Number(row.retainedBy.mainView) > 0) {
                  selectedSessionId = id
                  break
                }
              }
              fetch(ROUTE, {
                method: 'POST',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify({ seq, epoch, selectedSessionId }),
              }).catch(() => {})
            } catch {}
          }, 700)
        }

        const clear = () => {
          if (timer !== undefined) {
            clearTimeout(timer)
            timer = undefined
          }
        }

        const tick = async () => {
          if (!alive) return
          let wait = POLL_MS
          try {
            const response = await fetch(ROUTE, {
              credentials: 'same-origin',
              cache: 'no-store',
              headers: { accept: 'application/json' },
            })
            if (!response.ok) throw new Error('bridge HTTP ' + response.status)
            const frame = await response.json()
            if (!alive) return
            const epoch = typeof frame.epoch === 'string' ? frame.epoch : null
            if (epoch !== null && epoch !== lastEpoch) {
              lastEpoch = epoch
              lastSeq = 0
            }
            if (typeof frame.seq === 'number' && frame.seq < lastSeq) lastSeq = 0
            if (typeof frame.seq === 'number' && frame.sessionId) {
              let acknowledged = false
              if (frame.seq > lastSeq) {
                try {
                  ctx.uiWorkspace.openSession(frame.sessionId)
                  lastSeq = frame.seq
                  acknowledged = true
                  reportSelection(frame.seq, epoch)
                } catch (error) {
                  console.warn('[dsh-desk-widget] openSession failed', error)
                }
              } else if (frame.seq === lastSeq) {
                acknowledged = true
              }
              if (acknowledged) {
                try {
                  await fetch(ROUTE, {
                    method: 'POST',
                    credentials: 'same-origin',
                    cache: 'no-store',
                    headers: { 'content-type': 'application/json', accept: 'application/json' },
                    body: JSON.stringify({ seq: frame.seq, epoch }),
                  })
                } catch {}
              }
            }
          } catch {
            wait = FAIL_MS
          }
          if (alive) timer = setTimeout(() => { void tick() }, wait)
        }

        ctx.effect(() => {
          alive = true
          timer = setTimeout(() => { void tick() }, 50)
          return () => {
            alive = false
            clear()
          }
        }, 'dsh-desk-widget: bridge polling')
      },
    }
  },
})
