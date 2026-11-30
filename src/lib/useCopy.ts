import { useEffect, useRef, useState } from 'react'

/**
 * Clipboard copy with feedback, following the Modern Web Guidance copy-button
 * pattern: render `message` in one `role="status"` element outside the buttons,
 * never disable a button while feedback shows, and restart the timer on repeats.
 */
export function useCopy() {
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)
  const lastMessage = useRef('')

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy(text: string, label = '') {
    window.clearTimeout(timer.current)
    let ok = true
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      ok = false
    }
    let next = `${ok ? 'Copied' : 'Copy failed'}${label ? `: ${label}` : ''}`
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

  return { message, state, copy }
}
