import type { Brief } from '../generator/types'
import { googleFontsUrl } from '../generator/type'
import { contrastVerdict } from './contrast'
import { describeTone, poleLabel, spectrumName, TONE_ORDER } from './tone'

/** A readable brief to drop into a new project's repo. `link` reopens it in the app. */
export function briefToMarkdown(brief: Brief, link: string): string {
  const { client, goal, personality, twist, timeBox, voice } = brief
  const lines: string[] = [
    `# ${client.name}: ${client.niche}`,
    '',
    '> Fictional client, made up for practice. Not a real business.',
    '',
    `- **Time box:** ${timeBox.label}`,
    `- **Seed:** \`${brief.seed}\` (data version ${brief.dataVersion})`,
    `- **Link:** ${link}`,
    '',
    '## Client',
    '',
    `- **Sector:** ${client.sector.label}`,
    `- **Business:** ${client.niche}`,
    `- **Scale:** ${client.scale}`,
    `- **Audience:** ${client.audience}`,
    '',
    '## Site goal',
    '',
    goal.label,
    '',
    '## Personality and tone',
    '',
    `- **Archetype:** ${personality.archetype.label} (${personality.archetype.drive})`,
    `- **Tone words:** ${personality.toneWords.join(', ')}`,
    ...TONE_ORDER.map((d) => `- **${spectrumName(d)}:** ${poleLabel(d, personality.tone[d])}`),
    '',
    `> ${voice.sampleLine}`,
    '',
  ]
  if (voice.toneClash) {
    lines.push(
      `**Deliberate twist:** this tone (${describeTone(personality.tone)}) fights what a ${client.sector.label.toLowerCase()} brand would normally sound like (${describeTone(voice.usualTone)}).`,
      '',
    )
  }
  lines.push(
    '## Palette',
    '',
    `${brief.palette.harmony} · ${brief.palette.chroma} · ${brief.palette.theme} theme · ${brief.palette.neutral} neutrals · base hue ${brief.palette.baseHue}°`,
    '',
    '| Role | Hex | OKLCH | Contrast on background |',
    '| --- | --- | --- | --- |',
    ...brief.palette.roles.map((r) => {
      const c = brief.palette.contrast.find((p) => p.foreground === r.role && p.background === 'background')
      return `| ${r.role} | \`${r.hex}\` | \`${r.css}\` | ${c ? `${c.ratio}:1 (${contrastVerdict(c)})` : 'n/a'} |`
    }),
    '',
    '- Text on surface: ' + (() => {
      const c = brief.palette.contrast.find((p) => p.foreground === 'text' && p.background === 'surface')
      return c ? `${c.ratio}:1 (${contrastVerdict(c)})` : 'n/a'
    })(),
    '',
  )
  const t = brief.type
  lines.push(
    '## Typography',
    '',
    `- **Strategy:** ${t.strategy}`,
    `- **Heading font:** ${t.headingFamily} (${t.headingCategory}), weight ${t.headingWeight}, ${t.headingCase} case, ${t.tracking} tracking`,
    `- **Body font:** ${t.bodyFamily} (${t.bodyCategory})`,
    `- **Scale ratio:** ${t.scaleRatio}`,
    `- **Google Fonts:** ${googleFontsUrl(t)}`,
    '',
  )
  const { shape, layout } = brief
  lines.push(
    '## Shape and visual language',
    '',
    ...(shape.namedStyle ? [`**Named style: ${shape.namedStyle.name}.** ${shape.namedStyle.traits}.`, ''] : []),
    `- **Corner radius:** ${shape.radius}`,
    `- **Border:** ${shape.border}`,
    `- **Depth:** ${shape.depth}`,
    `- **Motif:** ${shape.motif}`,
    `- **Imagery:** ${shape.imagery}`,
    `- **Icons:** ${shape.icons}`,
    `- **Texture:** ${shape.texture}`,
    '',
    '## Page layout',
    '',
    `**${layout.archetype.label}.** ${layout.gridLabel}.`,
    '',
    `Density: ${layout.density}. Break operators: ${layout.breakOperators.join(', ') || 'none'}.`,
    '',
    'Sections, in order (stretch = only if time is left in the time box):',
    '',
    ...layout.sections.map((s, i) => {
      const roles = [...new Set(s.regions.map((r) => r.role))].join(', ')
      return `${i + 1}. ${s.name} (${s.variant})${s.stretch ? ' [stretch]' : ''}${s.added ? ' [added to keep a CTA]' : ''}: ${roles}`
    }),
    '',
  )
  lines.push('## Twist', '', `**${twist.label}**`, '', `Tip: ${twist.tip}`, '')
  const overrides = Object.entries(twist.overrides)
  if (overrides.length > 0) {
    lines.push('Constraints this twist sets:', '', ...overrides.map(([k, v]) => `- \`${k}\`: ${v}`), '')
  }
  return lines.join('\n')
}
