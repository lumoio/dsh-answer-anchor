/**
 * dsh-answer-anchor — Client half.
 *
 * Policy: when a Turn stops running, put that Turn's opening row — the user's
 * own message — at the top of the transcript viewport, instead of leaving the
 * reader at the end of the reply. Landing on the question shows both the
 * question and the answer under it.
 *
 * How it hooks in
 *   - It registers an invisible component into `conversation.composer.dock`.
 *     That slot is mounted for every conversation (main column and the sidebar
 *     subagent column), so one registration covers all of them.
 *   - Running state comes from the standard Session props of that slot, so the
 *     plugin never polls the Session or folds events itself.
 *   - The scroll container is `[data-conversation-scroll]`; each Chat row is a
 *     `[data-chat-turn]` element carrying its Turn number. The landing row is
 *     the first such row of the latest Turn.
 *
 * Re-asserts: a completed Turn folds its process rows over ~800ms, which moves
 * the content above the answer. The jump is therefore re-applied on a short
 * schedule instead of assuming the first layout is final.
 */

window.__ModuleLoader__.load({
  id: 'dsh-answer-anchor',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** The Conversation body's own scroll element. */
    const SCROLL_SELECTOR = '[data-conversation-scroll]'
    /** One Chat row, carrying `data-chat-turn` and friends. */
    const ROW_SELECTOR = '[data-chat-turn]'
    /** Leave a hair of space above the landing row so it is not flush. */
    const TOP_OFFSET = 8
    /** Times after the Turn settles at which the landing is re-checked. */
    const REASSERT_DELAYS = [0, 300, 950]
    /** Quiet window used only by the no-props fallback. */
    const QUIET_MS = 1200

    /**
     * The scroll element of the conversation this dock belongs to.
     * Walks up from the dock until an ancestor contains the scroller, which
     * keeps main and sidebar conversations from stealing each other's scroll.
     */
    function findScroller(from) {
      let element = from
      while (element && element !== document.body) {
        if (typeof element.querySelector === 'function') {
          const hit = element.querySelector(SCROLL_SELECTOR)
          if (hit) return hit
        }
        element = element.parentElement
      }
      return document.querySelector(SCROLL_SELECTOR)
    }

    /** Turn number of a row, or null when the attribute is absent. */
    function turnOf(row) {
      const value = Number(row.getAttribute('data-chat-turn'))
      return Number.isFinite(value) ? value : null
    }

    /** Scroll offset that puts the latest Turn's answer at the viewport top. */
    function targetTop(scroller) {
      const rows = Array.prototype.slice.call(scroller.querySelectorAll(ROW_SELECTOR))
      if (rows.length === 0) return null
      let latest = null
      for (const row of rows) {
        const turn = turnOf(row)
        if (turn !== null && (latest === null || turn > latest)) latest = turn
      }
      if (latest === null) return null
      const inTurn = rows.filter(row => turnOf(row) === latest)
      // The Turn's opening row is the user's own input. Landing there shows the
      // question and the answer under it, which is the reading order the reader
      // wants back after a long reply.
      const anchor = inTurn[0]
      if (!anchor) return null
      const viewport = scroller.getBoundingClientRect()
      const box = anchor.getBoundingClientRect()
      return Math.max(0, scroller.scrollTop + box.top - viewport.top - TOP_OFFSET)
    }

    /** Scroll this conversation to the start of its latest answer. */
    function jumpToAnswerStart(from) {
      if (!from) return false
      const scroller = findScroller(from)
      if (!scroller) return false
      const top = targetTop(scroller)
      if (top === null) return false
      scroller.scrollTop = top
      return true
    }

    /** Fire once on running -> idle, then re-assert while the Turn folds. */
    function useJumpOnSettle(elementRef, running) {
      const previous = React.useRef(running)
      React.useEffect(() => {
        const settled = previous.current === true && running === false
        previous.current = running
        if (!settled) return undefined
        const timers = REASSERT_DELAYS.map(delay => setTimeout(() => {
          jumpToAnswerStart(elementRef.current)
        }, delay))
        return () => {
          for (const timer of timers) clearTimeout(timer)
        }
      }, [running, elementRef])
    }

    /** Invisible marker element kept in the layout so the scroller can be found. */
    function marker(ref, mode) {
      return h('div', {
        ref,
        'data-answer-anchor': mode,
        style: { display: 'none' },
      })
    }

    /** Standard session hook prop: the usual case. */
    function HookSessionAnchor(props) {
      const ref = React.useRef(null)
      const running = props.useSession(snapshot => snapshot.running === true)
      useJumpOnSettle(ref, running)
      return marker(ref, 'hook')
    }

    /** Plain `session` snapshot prop. */
    function SnapshotAnchor(props) {
      const ref = React.useRef(null)
      const running = props.session !== undefined && props.session !== null && props.session.running === true
      useJumpOnSettle(ref, running)
      return marker(ref, 'snapshot')
    }

    /**
     * No session information in the slot props: fall back to "content stopped
     * growing". Only a burst that actually grew the transcript triggers one
     * jump, so ordinary reading is left alone.
     */
    function QuietGrowthAnchor() {
      const ref = React.useRef(null)
      React.useEffect(() => {
        const host = ref.current
        if (!host) return undefined
        let seen = -1
        let grew = false
        let timer = null
        const observe = () => {
          const scroller = findScroller(host)
          if (!scroller) return
          const height = scroller.scrollHeight
          if (seen < 0) {
            seen = height
            return
          }
          if (height === seen) return
          seen = height
          grew = true
          if (timer !== null) clearTimeout(timer)
          timer = setTimeout(() => {
            timer = null
            if (!grew) return
            grew = false
            jumpToAnswerStart(host)
          }, QUIET_MS)
        }
        observe()
        const observer = new MutationObserver(observe)
        observer.observe(document.body, { childList: true, subtree: true, characterData: true })
        return () => {
          observer.disconnect()
          if (timer !== null) clearTimeout(timer)
        }
      }, [])
      return marker(ref, 'quiet')
    }

    /** Pick the anchor variant this slot's props actually support. */
    function Anchor(props) {
      if (typeof props.useSession === 'function') return h(HookSessionAnchor, props)
      if (props.session !== undefined && props.session !== null) return h(SnapshotAnchor, props)
      return h(QuietGrowthAnchor)
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'answer-anchor',
          order: 90,
        }, Anchor))
      },
    }
  },
})
