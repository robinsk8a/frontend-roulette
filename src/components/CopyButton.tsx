import { useCopy } from '../lib/useCopy'

interface Props {
  /** Called on click, so the text is always current. */
  getText: () => string
  children: string
}

export function CopyButton({ getText, children }: Props) {
  const { message, state, copy } = useCopy()
  return (
    <span className="copy">
      <button type="button" className="button" data-state={state} onClick={() => copy(getText())}>
        {children}
      </button>
      <span className="copy-status" role="status">
        {message}
      </span>
    </span>
  )
}
