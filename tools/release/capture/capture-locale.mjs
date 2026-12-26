// The same Playwright steps capture both manuals. Keep project data in its
// original language so readers can find the exact example names in the ZIP.
import { readFileSync } from 'node:fs'
const english = process.env.MANUAL_LANG === 'en'
export const locale = english ? 'en-GB' : 'de-DE'
export const ui = JSON.parse(readFileSync('src/app/i18n/' + locale.slice(0, 2) + '.json', 'utf8'))
