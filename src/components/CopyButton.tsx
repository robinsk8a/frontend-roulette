import { useEffect, useRef, useState } from 'react'

interface Props {
  /** Called on click, so the text is always current. */
  getText: () => string
  children: string
}

/**
 * Copy button following the Modern Web Guidance "copy button" pattern:
 * the status bubble is a live region outside the button, both outcomes are
 * announced, the button is never disabled, and repeats restart the timer.
 */
export function CopyButton({ getText, children }: Props) {
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  const lastMessage = useRef('')

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    window.clearTimeout(timer.current)
    let ok = true
    try {
      await navigator.clipboard.writeText(getText())
    } catch {
      ok = false
    }
    let next = ok ? 'Copied' : 'Copy failed'
    // VoiceOver skips a message identical to the previous one; a no-break space makes it differ.
    if (next === lastMessage.current) next += ' '
    lastMessage.current = next
    setState(ok ? 'copied' : 'failed')
    setMessage(next)
    timer.current = window.setTimeout(() => {
      setState('idle')
      setMessage('')
    }, 2000)
  }

  return (
    <span className="copy">
      <button type="button" className="button" data-state={state} onClick={copy}>
        {children}
      </button>
      <span className="copy-status" role="status">
        {message}
      </span>
    </span>
  )
}
