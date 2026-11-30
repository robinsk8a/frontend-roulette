import type { Palette, PaletteColor, PaletteRole } from '../generator/types'
import { contrastVerdict } from '../lib/contrast'
import { useCopy } from '../lib/useCopy'

const ROLE_LABELS: Record<PaletteRole, string> = {
  background: 'Background',
  surface: 'Surface',
  text: 'Text',
  mutedText: 'Muted text',
  primary: 'Primary',
  accent: 'Accent',
  accent2: 'Accent 2',
  accent3: 'Accent 3',
  border: 'Border',
}

/** Palette swatches with role names, copyable values and real contrast ratios. */
export function PaletteView({ palette }: { palette: Palette }) {
  const { message, state, copy } = useCopy()
  const byRole = (role: PaletteRole) => palette.roles.find((r) => r.role === role)!
  const bg = byRole('background')
  const text = byRole('text')
  const muted = byRole('mutedText')

  const textOnSurface = palette.contrast.find((c) => c.foreground === 'text' && c.background === 'surface')!

  const contrastFor = (color: PaletteColor) =>
    palette.contrast.find((c) => c.foreground === color.role && c.background === 'background')

  return (
    <section aria-labelledby="h-palette">
      <h3 id="h-palette">Palette</h3>
      <p className="muted">
        {palette.harmony.replace('-', ' ')} · {palette.chroma} · {palette.theme} theme · {palette.neutral} neutrals ·
        base hue {palette.baseHue}°
      </p>

      <div
        className="palette-preview"
        style={{ background: bg.hex, color: text.hex, borderColor: byRole('border').hex }}
        aria-hidden="true"
      >
        <p className="palette-preview-title">Palette in use</p>
        <p style={{ color: muted.hex }}>Muted text sits on the same background.</p>
        <div className="palette-preview-bars">
          {palette.roles
            .filter((r) => r.role === 'primary' || r.role.startsWith('accent') || r.role === 'surface')
            .map((r) => (
              <span key={r.role} style={{ background: r.hex, borderColor: byRole('border').hex }} />
            ))}
        </div>
      </div>

      <ul className="swatches">
        {palette.roles.map((color) => {
          const pair = contrastFor(color)
          const label = ROLE_LABELS[color.role]
          return (
            <li key={color.role} className="swatch">
              <span className="swatch-chip" style={{ background: color.hex }} aria-hidden="true" />
              <div>
                <p className="swatch-role">{label}</p>
                <p className="swatch-values">
                  <button
                    type="button"
                    className="value"
                    aria-label={`Copy ${label} hex ${color.hex}`}
                    onClick={() => copy(color.hex, `${label} ${color.hex}`)}
                  >
                    {color.hex}
                  </button>
                  <button
                    type="button"
                    className="value"
                    aria-label={`Copy ${label} oklch ${color.css}`}
                    onClick={() => copy(color.css, `${label} oklch`)}
                  >
                    {color.css}
                  </button>
                </p>
                {pair ? (
                  <p className="swatch-contrast" data-pass={pair.aa ? 'aa' : pair.large ? 'large' : 'fail'}>
                    {pair.ratio}:1 on background, {contrastVerdict(pair)}
                  </p>
                ) : color.role === 'surface' ? (
                  <p className="swatch-contrast" data-pass={textOnSurface.aa ? 'aa' : 'fail'}>
                    Text on it: {textOnSurface.ratio}:1, {contrastVerdict(textOnSurface)}
                  </p>
                ) : color.role === 'background' ? (
                  <p className="swatch-contrast">Reference for the ratios</p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="copy-status" role="status" data-state={state}>
        {message}
      </p>
    </section>
  )
}
