<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { tr } from './i18n'
import { contextualHelp, helpTopic } from './help'
import manuscript from './handbook.json?raw'

type Paragraph = [title: string, body: string]
type Strip = [label: string, parts: [number, number, string, number][]]
type Block =
  | ['steps', number, Paragraph[]]
  | ['wide', string, string]
  | ['rows' | 'cross', ...Paragraph[]]
  | ['register', [string, string[]][], [string, string[]][]]
  | ['figure', string[], string, [number, number, number, number][]]
  | ['aside', string, Paragraph[]]
  | ['scheme', string, Strip[], [number, string][]]
type Page = {
  key: string
  title: string
  chapter: string
  page: number
  intro: string
  blocks: Block[]
  tip: [string, string, string | null]
}
const pages: Page[] = JSON.parse(manuscript)
const chapters = [...new Set(pages.map((p) => p.chapter))].map((title) => ({
  title,
  topics: pages.filter((page) => page.chapter === title),
}))
const byId = new Map(pages.map((p) => [p.key, p]))
const palette = ['#295eb8', '#116649', '#b6372e', '#435671', '#795081']
const emit = defineEmits<{ open: [] }>()
const book = ref<HTMLDialogElement>()
const body = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const current = computed(() => byId.get(helpTopic.value))
const chapter = computed(() => chapters.find((c) => c.title === current.value?.chapter))
const history = ref<string[]>([])
const words = (value: string) =>
  value.toLocaleLowerCase('de').replaceAll('ß', 'ss').replace(/[-–]+/g, ' ')
// The index points to the relevant articles, including terms absent from their titles.
const keywords = new Map<string, string[]>([
  ['neues projekt', ['start', 'firstSteps']],
  ['zeichnen oder bild laden', ['crop']],
  ['bild einfügen', ['firstPictures', 'crop']],
  ['musik laden', ['music']],
  ['musikspur laden', ['music']],
  ['speichern unter', ['save']],
  ['film exportieren', ['share', 'clips']],
  ['video exportieren', ['share', 'clips']],
  ['einstellungen', ['lanPort']],
  ['port', ['lanPort']],
  ['tcp', ['lanPort']],
  ['37357', ['lanPort']],
  ['netzwerkzeitüberschreitung', ['lanTimeout']],
  ['wlan', ['lanTimeout', 'lan']],
  ['konflikt', ['draftSync']],
  ['stift', ['tablet']],
  ['tutorial', ['firstSteps', 'cutExercise', 'cameraExercise']],
])
for (const block of byId.get('index')!.blocks) {
  if (block[0] !== 'register') continue
  for (const [label, targets] of [...block[1], ...block[2]]) keywords.set(words(label), targets)
}
const search = pages.map((p) => ({
  page: p,
  title: words(p.title),
  text: words(
    [
      p.title,
      p.chapter,
      p.intro,
      ...p.blocks.flatMap((b) => {
        if (b[0] === 'register') return []
        if (b[0] === 'cross') return b.slice(1).map((row) => row[0])
        if (b[0] === 'figure') return [b[2]]
        if (b[0] === 'aside') return b[2].flat()
        return b
          .slice(1)
          .flat(Infinity)
          .filter((v) => typeof v === 'string')
      }),
      p.tip[0],
      p.tip[1],
    ].join(' '),
  ),
}))
const results = computed(() => {
  const term = words(query.value.trim())
  if (/^\d+$/.test(term) && !keywords.has(term)) return pages.filter((p) => p.page === Number(term))
  const terms = term.split(/\s+/)
  const direct = keywords.get(term) ?? []
  const matches = (text: string) => terms.every((t) => text.includes(t))
  const ranked = search.filter((entry) => matches(entry.text) || direct.includes(entry.page.key))
  function score({ page, title }: (typeof search)[number]) {
    const at = direct.indexOf(page.key)
    if (at >= 0) return 100 - at
    if (term === words(page.chapter)) return 3
    return matches(title) ? 2 : 1
  }
  return ranked.sort((a, b) => score(b) - score(a)).map((entry) => entry.page)
})
watch(query, () => body.value?.scrollTo(0, 0))
function go(key?: string, remember = true) {
  if (!key) return
  if (remember && key !== helpTopic.value) history.value.push(helpTopic.value)
  query.value = ''
  helpTopic.value = key
  nextTick(() => {
    body.value?.scrollTo(0, 0)
    body.value?.focus({ preventScroll: true })
  })
}
function back() {
  go(history.value.pop(), false)
}
function turn(delta: number) {
  const next = (current.value?.page ?? 2) + delta
  go(next === 2 ? 'contents' : pages[next - 3]?.key)
}
function close() {
  book.value?.close()
  helpTopic.value = ''
  history.value = []
  query.value = ''
}
watch(helpTopic, async (topic, previous) => {
  if (!topic || previous) return
  emit('open')
  await nextTick()
  if (!helpTopic.value) return
  book.value?.showModal()
  body.value?.focus({ preventScroll: true })
})
// Capture before the editor, player and video scrubber. None of their shortcuts
// should run when the corresponding tool is underneath the open handbook.
function key(e: KeyboardEvent) {
  const f1 = !e.ctrlKey && !e.metaKey && (e.key === 'F1' || e.code === 'F1')
  if (!helpTopic.value && !f1) return
  e.stopImmediatePropagation()
  if (f1 || e.key === 'Escape') {
    e.preventDefault()
    if (!e.repeat) {
      if (!helpTopic.value) helpTopic.value = contextualHelp()
      else close()
    }
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
    e.preventDefault()
    input.value?.select()
  } else if (e.target === input.value) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      go(results.value[0]?.key)
    }
  } else if (!(e.target instanceof HTMLSelectElement) && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
    e.preventDefault()
    turn(e.key === 'ArrowRight' ? 1 : -1)
  }
}
function isolate(e: Event) {
  if (helpTopic.value) e.stopImmediatePropagation()
}
onMounted(() => {
  window.addEventListener('keydown', key, true)
  window.addEventListener('paste', isolate, true)
})
onUnmounted(() => {
  window.removeEventListener('keydown', key, true)
  window.removeEventListener('paste', isolate, true)
})
</script>
<template>
  <Teleport to="body">
    <dialog
      ref="book"
      class="handbook"
      :data-topic="helpTopic"
      :aria-label="tr('handbook')"
      @cancel.prevent="close"
      @click.self="close"
      @drop.stop.prevent
      @dragover.prevent
    >
      <div v-if="helpTopic" class="reader">
        <div class="book-tools">
          <button
            class="home"
            :aria-label="tr('contents')"
            :title="tr('contents')"
            @click="go('contents')"
          >
            <q-icon name="o_menu_book" /><span>{{ tr('handbook') }}</span>
          </button>
          <button
            :disabled="!history.length"
            :aria-label="tr('previous')"
            :title="tr('previous')"
            @click="back"
          >
            <q-icon name="arrow_back" />
          </button>
          <label
            ><q-icon name="search" /><input
              ref="input"
              v-model="query"
              type="search"
              :placeholder="tr('searchHelp')"
              :aria-label="tr('searchHelp')"
          /></label>
          <button :title="tr('helpIndex')" :aria-label="tr('helpIndex')" @click="go('index')">
            <q-icon name="sort_by_alpha" />
          </button>
          <button
            :disabled="!current"
            :title="tr('previous')"
            :aria-label="tr('previous')"
            @click="turn(-1)"
          >
            <q-icon name="chevron_left" />
          </button>
          <small>{{ current?.page ?? 2 }} / {{ pages.length + 2 }}</small>
          <button
            :disabled="current?.key === 'index'"
            :title="tr('next')"
            :aria-label="tr('next')"
            @click="turn(1)"
          >
            <q-icon name="chevron_right" />
          </button>
          <button class="exit" :title="tr('close') + ' · Esc'" :aria-label="tr('close')" @click="close">
            <q-icon name="close" />
          </button>
        </div>
        <div ref="body" class="book-body" tabindex="-1" lang="de">
          <article v-if="query.trim()" class="results">
            <div class="eyebrow">{{ results.length }} Treffer</div>
            <p v-if="!results.length">{{ tr('noMatches') }}</p>
            <button v-for="p in results" :key="p.key" @click="go(p.key)">
              <small>{{ p.chapter }}</small><b>{{ p.page }} · {{ p.title }}</b
              ><span>{{ p.intro }}</span>
            </button>
          </article>
          <article v-else-if="!current" class="directory">
            <div class="eyebrow">Frameboard &nbsp; / &nbsp; 0.1.6</div>
            <h1>Was möchtest du tun?</h1>
            <nav class="quick-start" aria-label="Erste Schritte">
              <button @click="go('start')">
                Wie starte ich Frameboard? <span>{{ byId.get('start')?.page }} ›</span>
              </button>
              <button @click="go('firstSteps')">
                Wie übe ich mit zwei Bildern? <span>{{ byId.get('firstSteps')?.page }} ›</span>
              </button>
            </nav>
            <div class="toc">
              <div v-for="(section, i) in chapters" :key="section.title">
                <h2>{{ String(i + 1).padStart(2, '0') }} &nbsp; {{ section.title }}</h2>
                <button v-for="p in section.topics" :key="p.key" @click="go(p.key)">
                  {{ p.title }}<small>{{ p.page }}</small>
                </button>
              </div>
            </div>
          </article>
          <article v-else :key="current.key">
            <nav v-if="chapter" class="eyebrow chapter-nav" aria-label="Kapitelnavigation">
              <button @click="go('contents')">Inhalt</button> /
              <button class="chapter-home" @click="go(chapter.topics[0].key)">
                {{ chapter.title }}
              </button>
              <select
                aria-label="Themen im Kapitel"
                @change="go(($event.target as HTMLSelectElement).value)"
              >
                <option disabled selected value="">Themen im Kapitel</option>
                <option
                  v-for="p in chapter.topics"
                  :key="p.key"
                  :value="p.key"
                  :disabled="p.key === current.key"
                >
                  {{ p.page }} · {{ p.title }}
                </option>
              </select>
            </nav>
            <h1>{{ current.title }}</h1>
            <p class="lead">{{ current.intro }}</p>
            <template v-for="(b, i) in current.blocks" :key="i">
              <figure v-if="b[0] === 'figure'">
                <div class="pictures">
                  <img v-for="src in b[1]" :key="src" :src="'/handbook/' + src" :alt="b[2]" />
                  <svg v-if="b[3].length" viewBox="0 0 517 212" aria-hidden="true">
                    <g v-for="([x, y, tx, ty], j) in b[3]" :key="j">
                      <line :x1="x * 517" :y1="y * 212" :x2="tx * 517" :y2="ty * 212" stroke="#b6372e" />
                      <circle :cx="x * 517" :cy="y * 212" r="9" fill="#b6372e" stroke="white" />
                      <text :x="x * 517" :y="y * 212 + 3.5" text-anchor="middle" fill="white">
                        {{ j + 1 }}
                      </text>
                    </g>
                  </svg>
                </div>
                <figcaption>{{ b[2] }}</figcaption>
              </figure>
              <div v-else-if="b[0] === 'aside'" class="illustrated">
                <img :src="'/handbook/' + b[1]" :alt="current.title" />
                <div>
                  <div v-for="[title, text] in b[2]" :key="title">
                    <h2>{{ title }}</h2>
                    <p>{{ text }}</p>
                  </div>
                </div>
              </div>
              <ol v-else-if="b[0] === 'steps'" class="steps" :start="b[1]">
                <li v-for="([title, text], j) in b[2]" :key="title">
                  <span aria-hidden="true">{{ String(b[1] + j).padStart(2, '0') }}</span>
                  <h2>{{ title }}</h2>
                  <p>{{ text }}</p>
                </li>
              </ol>
              <div v-else-if="b[0] === 'wide'">
                <h2>{{ b[1] }}</h2>
                <p>{{ b[2] }}</p>
              </div>
              <table v-else-if="b[0] === 'rows'">
                <tbody>
                  <tr v-for="[label, text] in b.slice(1)" :key="label">
                    <th>{{ label }}</th>
                    <td>{{ text }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else-if="b[0] === 'scheme'" class="scheme">
                <h2>{{ b[1] }}</h2>
                <div v-for="[name, parts] in b[2]" :key="name" class="strip">
                  <b>{{ name }}</b>
                  <div>
                    <span
                      v-for="[a, z, label, color] in parts"
                      :key="a"
                      :style="{
                        left: a * 100 + '%',
                        width: (z - a) * 100 + '%',
                        background: palette[color],
                      }"
                      >{{ label }}</span
                    >
                  </div>
                </div>
                <div class="strip">
                  <span />
                  <div>
                    <small
                      v-for="[x, label] in b[3]"
                      :key="x"
                      :style="{
                        left: x * 100 + '%',
                        transform: 'translateX(' + (x === 0 ? 0 : x >= 0.88 ? -100 : -50) + '%)',
                      }"
                      >{{ label }}</small
                    >
                  </div>
                </div>
              </div>
              <div v-else-if="b[0] === 'cross'" class="refs">
                <button v-for="[label, target] in b.slice(1)" :key="target" @click="go(target)">
                  {{ label }} · {{ byId.get(target)?.page }} ›
                </button>
              </div>
              <div v-else-if="b[0] === 'register'" class="register">
                <div v-for="[tag, targets] in [...b[1], ...b[2]]" :key="tag">
                  <button @click="go(targets[0])">{{ tag }}</button><button
                    v-for="k in targets"
                    :key="k"
                    @click="go(k)"
                  >
                    {{ byId.get(k)?.page }}
                  </button>
                </div>
              </div>
            </template>
            <div class="hint">
              <h2>{{ current.tip[0] }}</h2>
              <p>{{ current.tip[1] }}</p>
              <button v-if="current.tip[2]" @click="go(current.tip[2])">
                {{ byId.get(current.tip[2])?.title }} · {{ byId.get(current.tip[2])?.page }} ›
              </button>
            </div>
          </article>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>
<style scoped>
.handbook {
  width: min(980px, 96vw);
  height: min(1100px, 94dvh);
  max-width: 96vw;
  max-height: 94dvh;
  color: #1d2d48;
  background: #fffdf7 url(/grain.svg);
  margin: auto;
  border: 0;
  padding: 0;
  box-shadow: 0 12px 60px #101e3833;
  border-radius: 4px;
  user-select: text;
}
.handbook::backdrop {
  background: #12192799;
}
.reader {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.book-tools {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 11px 16px;
  border-bottom: 1px solid #bbb8ae;
  background: #f7f5ed;
}
.book-tools button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  border-radius: 4px;
}
.book-tools button:enabled:hover {
  background: #e8e4d7;
}
.book-tools button:disabled {
  opacity: 0.34;
  cursor: default;
}
.book-tools .q-icon {
  font-size: 21px;
}
.book-tools .home {
  gap: 9px;
  font-weight: 650;
  padding: 0 8px;
}
.book-tools small {
  white-space: nowrap;
  font:
    12px 'IBM Plex Mono',
    monospace;
}
.book-tools label {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 0 9px;
  gap: 6px;
  background: #fffdf7;
  border: 1px solid #cfccbe;
  margin: 0 10px;
  border-radius: 4px;
}
.book-tools label:focus-within {
  border-color: #315c8b;
}
.book-tools input {
  height: 32px;
  width: 100%;
  min-width: 0;
  background: none;
  outline: none;
  border: none;
}
.book-body {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  outline: 0;
}
article {
  max-width: 920px;
  margin: auto;
  padding: 36px 44px 52px;
  font:
    16px/1.58 'Inter Variable',
    sans-serif;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}
article button {
  text-align: left;
  color: #285886;
  font-weight: 600;
}
article button:hover {
  text-decoration: underline;
}
article > div,
figure,
table {
  margin: 0 0 24px;
}
.eyebrow,
.eyebrow button {
  color: #9e332b;
  font:
    600 12px/1.3 'IBM Plex Mono',
    monospace;
  text-transform: uppercase;
  letter-spacing: 0.07em;
}
.eyebrow {
  margin-bottom: 14px;
}
h1 {
  font-size: clamp(26px, 4vw, 36px);
  line-height: 1.15;
  letter-spacing: -0.035em;
  font-weight: 720;
  margin: 0 0 13px;
}
h2 {
  font-size: 18px;
  font-weight: 670;
  letter-spacing: -0.02em;
  line-height: 1.35;
  margin: 0 0 7px;
}
p {
  margin: 0;
}
.lead {
  font-size: 17px;
  color: #425675;
  margin-bottom: 24px;
}
.pictures,
.illustrated {
  display: flex;
  position: relative;
  gap: 12px;
  align-items: start;
}
.pictures img {
  min-width: 0;
  flex: 1;
  width: 100%;
  max-height: 40dvh;
  object-fit: contain;
}
.pictures svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  font-size: 10px;
  font-weight: 700;
  pointer-events: none;
}
.quick-start {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  gap: 12px;
  margin-bottom: 20px;
}
.quick-start button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  background: #e0f1e9;
  color: #00665e;
  padding: 10px 12px;
  font-size: 15px;
}
.quick-start span {
  white-space: nowrap;
}
.steps {
  padding: 0;
  list-style: none;
  margin-block: 0 24px;
}
.steps li {
  position: relative;
  padding-left: 46px;
  margin-bottom: 18px;
}
.steps h2 {
  color: #00665e;
}
.steps span {
  position: absolute;
  left: 0;
  top: 0;
  font:
    600 14px/28px 'IBM Plex Mono',
    monospace;
  width: 34px;
  text-align: center;
  color: white;
  background: #00665e;
}
.pictures:has(svg) img {
  max-height: none;
}
figcaption {
  font-size: 13px;
  color: #475a72;
  margin-top: 8px;
  text-align: center;
}
.illustrated {
  gap: 28px;
}
.illustrated img {
  width: 28%;
  border: 1px solid #b6b9bc;
}
.illustrated p {
  margin-bottom: 15px;
}
table {
  width: 100%;
  font-size: 15px;
  border-collapse: collapse;
}
th,
td {
  text-align: left;
  padding: 10px 12px;
  vertical-align: top;
}
th {
  width: 27%;
  font-weight: 620;
}
tr:nth-child(odd),
.register > div:nth-child(odd) {
  background: #eaf0f6;
}
.hint {
  border-left: 3px solid #ad392e;
  background: #f9eee3;
  padding: 16px 21px;
}
.hint h2,
.hint button {
  color: #9e332b;
}
.hint button {
  margin-top: 8px;
}
.toc,
.register {
  columns: 2;
  column-gap: 34px;
}
.toc > div,
.register > div {
  break-inside: avoid;
}
.toc h2 {
  color: #a5362b;
  border-bottom: 1px solid #bbb8ae;
  padding-bottom: 7px;
  margin: 0 0 4px;
}
.toc > div {
  padding-bottom: 11px;
}
.toc button,
.register > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  gap: 10px;
  width: 100%;
  padding: 5px 0;
}
.register > div {
  padding: 7px 10px;
}
.register button:first-child {
  margin-right: auto;
}
.directory {
  padding-block: 22px;
}
.toc button {
  line-height: 1.3;
  padding-block: 2px;
  color: inherit;
  font-weight: 520;
}
.toc button:hover,
.register button:hover {
  color: #a5362b;
}
.results button,
.refs button {
  display: block;
  width: 100%;
  padding: 12px 0;
  border-bottom: 1px solid #cfccbe;
}
.chapter-nav {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.chapter-nav select {
  max-width: 100%;
  width: 168px;
  margin-left: auto;
  padding: 5px 8px;
  border: 1px solid #ccc9be;
  background: #fffdf7;
  border-radius: 4px;
  color: #285886;
  font:
    500 14px 'Inter Variable',
    sans-serif;
  text-transform: none;
  letter-spacing: normal;
}
.results small {
  display: block;
  color: #9e332b;
}
.results span {
  display: block;
  font-weight: 400;
  font-size: 14px;
  color: #445875;
}
.scheme {
  overflow: auto;
}
.strip {
  display: grid;
  grid-template-columns: 110px 1fr;
  min-width: 598px;
  font-size: 14px;
  margin-top: 10px;
}
.strip > div {
  height: 32px;
  position: relative;
}
.strip:not(:last-child) > div {
  background: #eaf0f6;
}
.strip > div > span,
.strip small {
  position: absolute;
  text-align: center;
  white-space: nowrap;
}
.strip > div > span {
  color: white;
  line-height: 32px;
  font-size: 13px;
  font-weight: 620;
}
@media (max-width: 800px) {
  article {
    padding: 24px;
    font-size: 15px;
  }
  .book-tools .home span {
    display: none;
  }
  .book-tools {
    padding: 8px;
    gap: 3px;
  }
  .book-tools label {
    margin: 0 3px;
  }
  .toc button {
    padding-block: 6px;
  }
  .toc,
  .register {
    columns: 1;
  }
  .illustrated {
    gap: 15px;
  }
  .strip {
    font-size: 13px;
  }
}
</style>
