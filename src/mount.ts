import '@fontsource/kalam/latin-700.css'
import '@fontsource/caveat/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource/kalam/latin-400.css'
import { createApp } from 'vue'
import { Quasar, Dialog, Notify } from 'quasar'
import '@quasar/extras/material-icons/material-icons.css'
import '@quasar/extras/material-icons-outlined/material-icons-outlined.css'
import '@fontsource-variable/inter/index.css'
import 'quasar/dist/quasar.css'
import './style.css'
import type { Component } from 'vue'
import { i18n, syncLanguage } from './i18n'
export function mount(App: Component) {
  createApp(App)
    .use(i18n)
    .use(Quasar, { plugins: { Dialog, Notify }, config: { brand: { primary: '#db4038' } } })
    .mount('#app')
  syncLanguage()
}
