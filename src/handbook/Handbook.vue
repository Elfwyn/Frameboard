<script setup lang="ts">
import { version } from '../../package.json'
import { type Events } from './bindings'
import { tr } from '@/app/i18n'
import { helpTopic } from './help'
import { useBookReader } from './useBookReader'

const emit = defineEmits<Events>()
const view = useBookReader({ emit })
const {
  close,
  go,
  history,
  back,
  query,
  current,
  turn,
  pages,
  results,
  byId,
  chapters,
  chapter,
  palette,
  book,
  input,
  body,
} = view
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
            <div class="eyebrow">Frameboard &nbsp; / &nbsp; {{ version }}</div>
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
<style scoped src="./reader.css"></style>
<style scoped src="./blocks.css"></style>
