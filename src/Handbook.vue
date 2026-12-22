<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { tr } from './i18n'
import { contextualHelp, helpTopic } from './help'
import manuscript from './handbook.json?raw'

type Paragraph = [title: string, body: string]
type Strip = [label: string, parts: [number, number, string, number][]]
type Block =
  | ['pair', Paragraph, Paragraph]
  | ['wide', string, string]
  | ['rows' | 'cross', ...Paragraph[]]
  | ['register', [string, string[]][], [string, string[]][]]
  | ['figure', string[], string, [number, number][]]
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
const chapters = [...new Set(pages.map((p) => p.chapter))]
const byId = new Map(pages.map((p) => [p.key, p]))
const palette = ['#295eb8', '#116649', '#b6372e', '#435671', '#795081']
const emit = defineEmits<{ open: [] }>()
const book = ref<HTMLDialogElement>()
const body = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const current = computed(() => byId.get(helpTopic.value))
const history = ref<string[]>([])
const words = (value: string) => value.toLocaleLowerCase('de').replaceAll('ß', 'ss')
const search = pages.map((p) =>
  words(
    [
      p.title,
      p.chapter,
      p.intro,
      ...p.blocks.flat(Infinity).filter((t) => typeof t === 'string' && !t.endsWith('.webp')),
      ...p.tip,
    ].join(' '),
  ),
)
const results = computed(() => {
  const term = words(query.value.trim())
  if (/^\d+$/.test(term)) return pages.filter((p) => p.page === Number(term))
  const terms = term.split(/\s+/)
  const inTitle = (p: Page) => Number(terms.every((t) => words(p.title).includes(t)))
  return pages
    .filter((_, i) => terms.every((t) => search[i].includes(t)))
    .sort((a, b) => inTitle(b) - inTitle(a))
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
  } else if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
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
              <b>{{ p.page }} · {{ p.title }}</b
              ><span>{{ p.intro }}</span>
            </button>
          </article>
          <article v-else-if="!current">
            <div class="eyebrow">Frameboard &nbsp; / &nbsp; 0.1.0</div>
            <h1>Inhalt</h1>
            <div class="toc">
              <div v-for="(chapter, i) in chapters" :key="chapter">
                <h2>{{ String(i + 1).padStart(2, '0') }} &nbsp; {{ chapter }}</h2>
                <button
                  v-for="p in pages.filter((p) => p.chapter === chapter)"
                  :key="p.key"
                  @click="go(p.key)"
                >
                  {{ p.title }}<small>{{ p.page }}</small>
                </button>
              </div>
            </div>
          </article>
          <article v-else :key="current.key">
            <div class="eyebrow">
              <button @click="go('contents')">Inhalt</button> &nbsp; / &nbsp; {{ current.chapter }}
            </div>
            <h1>{{ current.title }}</h1>
            <p class="lead">{{ current.intro }}</p>
            <template v-for="(b, i) in current.blocks" :key="i">
              <figure v-if="b[0] === 'figure'">
                <div class="pictures">
                  <img v-for="src in b[1]" :key="src" :src="'/handbook/' + src" :alt="b[2]" />
                  <b
                    v-for="([x, y], j) in b[3]"
                    :key="j"
                    :style="{ left: x * 100 + '%', top: y * 100 + '%' }"
                    >{{ j + 1 }}</b
                  >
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
              <div v-else-if="b[0] === 'pair'" class="steps">
                <div v-for="[title, text] in [b[1], b[2]]" :key="title">
                  <h2>{{ title }}</h2>
                  <p>{{ text }}</p>
                </div>
              </div>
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
  counter-reset: step;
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
.pictures b,
.steps h2:before {
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  background: #b6372e;
  color: white;
  font-size: 13px;
  width: 24px;
  height: 24px;
  border: 1px solid white;
}
.pictures b {
  position: absolute;
  transform: translate(-50%, -50%);
}
.pictures:has(b) img {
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
.steps {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 26px;
}
.steps > div {
  counter-increment: step;
  padding-left: 34px;
}
.steps h2:before {
  content: counter(step);
  position: absolute;
  margin-left: -34px;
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
  margin: 0 0 7px;
}
.toc > div {
  padding-bottom: 20px;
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
.toc button {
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
  .toc,
  .register {
    columns: 1;
  }
  .steps {
    grid-template-columns: 1fr;
    gap: 18px;
  }
  .illustrated {
    gap: 15px;
  }
  .strip {
    font-size: 13px;
  }
}
</style>
