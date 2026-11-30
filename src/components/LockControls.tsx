import { DIMENSIONS, type Brief, type Dimension } from '../generator/types'
import { LOCK_LABELS } from '../lib/lockActions'

interface Props {
  brief: Brief
  onToggle: (dimension: Dimension) => void
  onClear: () => void
}

/** One lock per dimension. Locked dimensions keep their value when you spin. */
export function LockControls({ brief, onToggle, onClear }: Props) {
  return (
    <fieldset className="locks">
      <legend>Lock (kept when you spin)</legend>
      <div className="lock-list">
        {DIMENSIONS.map((dim) => (
          <label key={dim} className="lock">
            <input type="checkbox" checked={brief.locked.includes(dim)} onChange={() => onToggle(dim)} />
            {LOCK_LABELS[dim]}
          </label>
        ))}
        {brief.locked.length > 0 && (
          <button type="button" className="button" onClick={onClear}>
            Unlock all
          </button>
        )}
      </div>
    </fieldset>
  )
}
