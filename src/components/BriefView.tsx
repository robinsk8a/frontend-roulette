import type { Brief } from '../generator/types'
import { LayoutView } from './LayoutView'
import { PaletteView } from './PaletteView'
import { TypeView } from './TypeView'
import { describeTone, poleLabel, spectrumName, TONE_ORDER } from '../lib/tone'

/** Reads a Brief and shows it. Makes no decisions of its own. */
export function BriefView({ brief }: { brief: Brief }) {
  const { client, goal, personality, twist, timeBox, voice } = brief

  return (
    <article className="brief" aria-labelledby="client-name">
      <header className="brief-head">
        <p className="eyebrow">Fictional client · {timeBox.label}</p>
        <h2 id="client-name">{client.name}</h2>
        <p className="lede">{client.niche}</p>
      </header>

      <blockquote className="sample">
        <p>{voice.sampleLine}</p>
        <footer>Sample headline in the brand's tone</footer>
      </blockquote>

      <section aria-labelledby="h-client">
        <h3 id="h-client">Client</h3>
        <dl>
          <div>
            <dt>Sector</dt>
            <dd>{client.sector.label}</dd>
          </div>
          <div>
            <dt>Scale</dt>
            <dd>{client.scale}</dd>
          </div>
          <div>
            <dt>Audience</dt>
            <dd>{client.audience}</dd>
          </div>
          <div>
            <dt>Site goal</dt>
            <dd>{goal.label}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="h-personality">
        <h3 id="h-personality">Personality and tone</h3>
        <p>
          <strong>{personality.archetype.label}</strong>: {personality.archetype.drive}. Sounds{' '}
          <strong>{personality.toneWords.join(', ')}</strong>.
        </p>
        <dl>
          {TONE_ORDER.map((dim) => (
            <div key={dim}>
              <dt>{spectrumName(dim)}</dt>
              <dd>{poleLabel(dim, personality.tone[dim])}</dd>
            </div>
          ))}
        </dl>
        {voice.toneClash && (
          <p className="note">
            <strong>Deliberate twist:</strong> this tone ({describeTone(personality.tone)}) fights what a{' '}
            {client.sector.label.toLowerCase()} brand would normally sound like ({describeTone(voice.usualTone)}).
          </p>
        )}
      </section>

      <PaletteView palette={brief.palette} />

      <TypeView brief={brief} />

      <LayoutView brief={brief} />

      <section aria-labelledby="h-twist">
        <h3 id="h-twist">Twist</h3>
        <p className="twist">{twist.label}</p>
        <p className="muted">Tip: {twist.tip}</p>
      </section>
    </article>
  )
}
