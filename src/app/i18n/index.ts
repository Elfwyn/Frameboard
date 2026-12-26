import { watch } from 'vue'
import { createI18n } from 'vue-i18n'
import { Lang } from 'quasar'
import dePack from 'quasar/lang/de'
import enPack from 'quasar/lang/en-GB'
import jaPack from 'quasar/lang/ja'
import frPack from 'quasar/lang/fr'
import de from './de.json'
import en from './en.json'
import ja from './ja.json'
import fr from './fr.json'

export const languages = { de: 'Deutsch', en: 'English', ja: '日本語', fr: 'Français' } as const
type Language = keyof typeof languages
type Message = keyof typeof de
const messages = { de, en, ja, fr } satisfies Record<Language, Record<Message, string>>
const packs = { de: dePack, en: enPack, ja: jaPack, fr: frPack }
const preference = 'frameboard-language'
/**
 * Resolve stored or browser language preferences.
 * @returns The initial locale.
 */
function initialLanguage(): Language {
  for (const tag of [localStorage.getItem(preference), ...navigator.languages]) {
    const code = tag?.split('-')[0].toLowerCase()
    if (code && Object.hasOwn(languages, code)) return code as Language
  }
  return 'de'
}
export const i18n = createI18n({
  legacy: false,
  locale: initialLanguage(),
  fallbackLocale: 'de',
  messages,
})
export const language = i18n.global.locale
/**
 * Translate a message for the current locale.
 * @param key - Translation key.
 * @param params - Interpolation values.
 * @returns Localized text.
 */
export function tr(key: Message, params: Record<string, string> = {}) {
  return i18n.global.t(key, params)
}
/**
 * Apply and persist a chosen language.
 * @param code - Language code.
 * @returns Nothing.
 */
export function selectLanguage(code: Language) {
  localStorage.setItem(preference, code)
  language.value = code
}
/**
 * Synchronize document language and translated interface text.
 * @returns Nothing.
 */
export function syncLanguage() {
  watch(
    language,
    (code) => {
      Lang.set(packs[code] as Parameters<typeof Lang.set>[0])
      document.documentElement.lang = code
      document.title = tr('appTitle')
    },
    { immediate: true },
  )
}

// Only translate predefined terms. Stored shot types, transitions and motion values
// remain compatible with older projects, regardless of the interface language.
const terms: Message[] = [
  'wipeRight',
  'wipeLeft',
  'diagonal',
  'iris',
  'pushLeft',
  'pushRight',
  'cut',
  'dissolve',
  'fadeBlack',
  'fadeWhite',
  'extremeWide',
  'wide',
  'full',
  'cowboy',
  'medium',
  'mediumClose',
  'closeUp',
  'detail',
  'cameraMove',
  'zoomOut',
  'zoomIn',
  'static',
  'panRight',
  'panLeft',
  'tiltUp',
  'tiltDown',
]
const byValue = new Map(terms.map((key) => [de[key], key]))
/**
 * Translate a stored storyboard term.
 * @param value - Candidate value.
 * @returns Localized display text.
 */
export function term(value: string) {
  const key = byValue.get(value)
  return key ? tr(key) : value
}

/**
 * Normalize application and backend failures.
 * @param error - Caught failure.
 * @returns A user-facing message.
 */
export function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  const code = message.startsWith('ERR:') ? message.slice(4) : ''
  return Object.hasOwn(de, code) ? tr(code as Message) : message
}
