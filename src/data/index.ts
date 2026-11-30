import type { Data } from '../generator/types'
import archetypes from './archetypes.json'
import config from './config.json'
import fonts from './fonts.json'
import layout from './layout.json'
import names from './names.json'
import sampleLines from './sample-lines.json'
import sectors from './sectors.json'
import toneWords from './tone-words.json'
import twistsFile from './twists.json'

/**
 * The starter dataset. JSON can't express the literal types in `Data`
 * (e.g. tone values as -1 | 0 | 1), so the cast is checked by data.test.ts.
 */
export const data = {
  version: config.version,
  twists: twistsFile.twists,
  namedStyles: twistsFile.namedStyles,
  fonts: fonts.families,
  layout,
  timeBoxes: config.timeBoxes,
  goals: config.goals,
  archetypes,
  toneWords,
  sectors,
  scales: config.scales,
  audiences: config.audiences,
  names,
  sampleLines,
} as unknown as Data
