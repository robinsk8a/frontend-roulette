import fontsFile from '../data/fonts.json'
import layoutFile from '../data/layout.json'
import twistsFile from '../data/twists.json'
import type { Data, FontFamily, LayoutData, Tone, TwistDef } from './types'

/** Small hand-made dataset for tests. Real starter data comes in its own step. */
const tone = (a: -1 | 0 | 1, b: -1 | 0 | 1, c: -1 | 0 | 1, d: -1 | 0 | 1): Tone => ({
  funnySerious: a,
  formalCasual: b,
  respectfulIrreverent: c,
  enthusiasticMatterOfFact: d,
})

export const fixtureData: Data = {
  version: 'test-1',
  twists: twistsFile.twists as TwistDef[],
  namedStyles: twistsFile.namedStyles as Data['namedStyles'],
  fonts: fontsFile.families as FontFamily[],
  layout: layoutFile as unknown as LayoutData,
  timeBoxes: [
    { id: '45m', label: '45 min', minutes: 45, maxSections: 3 },
    { id: '90m', label: '90 min', minutes: 90, maxSections: 5 },
    { id: '3h', label: '3 h', minutes: 180, maxSections: 10 },
  ],
  goals: [
    { id: 'sell', label: 'Sell' },
    { id: 'leads', label: 'Generate leads' },
    { id: 'showcase', label: 'Showcase work' },
  ],
  archetypes: [
    { id: 'ruler', label: 'Ruler', drive: 'Control, stability', roundness: -1, namePatternWeights: { founder: 3 } },
    { id: 'jester', label: 'Jester', drive: 'Fun, play', roundness: 1, namePatternWeights: { compound: 3 } },
    { id: 'sage', label: 'Sage', drive: 'Knowledge, truth', roundness: -1 },
  ],
  toneWords: [
    { word: 'authoritative', fits: { funnySerious: 1, formalCasual: -1 } },
    { word: 'cheerful', fits: { enthusiasticMatterOfFact: -1 } },
    { word: 'dry', fits: { funnySerious: -1, enthusiasticMatterOfFact: 1 } },
    { word: 'edgy', fits: { respectfulIrreverent: 1 } },
    { word: 'caring', fits: { respectfulIrreverent: -1 } },
  ],
  sectors: [
    { id: 'health', label: 'Health care', usualTone: tone(1, -1, -1, 1), niches: ['dental clinic', 'physio studio'] },
    { id: 'arts', label: 'Arts', usualTone: tone(-1, 1, 1, -1), niches: ['indie cinema', 'ceramics studio'] },
    { id: 'agri', label: 'Agriculture', usualTone: tone(0, 0, 0, 0), niches: ['beekeeping co-op', 'vertical farm'] },
  ],
  scales: ['solo', 'local', 'national', 'global'],
  audiences: {
    who: ['first-time buyers', 'specialists'],
    context: ['in a hurry', 'comparing options'],
  },
  names: {
    patterns: [
      { id: 'founder', template: '{founder} & Co.' },
      { id: 'compound', template: '{prefix}{suffix}' },
      { id: 'the', template: 'The {adjective} {noun}' },
    ],
    parts: {
      founder: ['Alvarez', 'Okafor', 'Lindqvist'],
      prefix: ['Blue', 'Moss', 'Tide'],
      suffix: ['ly', 'ware', 'house'],
      adjective: ['Quiet', 'Golden', 'Restless'],
      noun: ['Fox', 'Lantern', 'Orchard'],
    },
    blocklist: ['bluely'],
  },
  sampleLines: {
    neutral: ['{name}: {niche}.'],
    funnySerious: { '-1': ['{name} takes {niche} lightly.'], '1': ['{name}. {niche}, done properly.'] },
    formalCasual: { '-1': ['{name} presents its {niche}.'], '1': ['Hey, it is {name}!'] },
    respectfulIrreverent: { '-1': ['With care, {name}.'], '1': ['{name} does {niche} differently.'] },
    enthusiasticMatterOfFact: { '-1': ['Meet {name}!'], '1': ['{name}. {niche}.'] },
  },
}
