<script setup lang="ts">
import LanSettings from './LanSettings.vue'
import { type Props, type Events } from './bindings'
import { lanPort } from '../lanPort'
import { tr } from '@/app/i18n'
import { useShare } from './useShare'

const props = defineProps<Props>()
const emit = defineEmits<Events>()
const view = useShare({ props, emit })
const {
  activePort,
  url,
  expanded,
  toggle,
  qr,
  revealCode,
  addresses,
  address,
  startError,
  starting,
  settings,
  stop,
  start,
  preferences,
  tab,
  content,
  changed,
} = view
defineExpose({ changed, settings })
</script>
<template>
  <LanSettings ref="preferences" :active="activePort" />
  <Teleport v-if="editor || url" :to="editor ? '.editor' : 'body'" :key="editor ? 'editor' : 'waiting'">
    <aside
      class="lan-drawer"
      :class="{ expanded, waiting: !editor }"
      :aria-label="tr('lanTitle')"
      @keydown.stop
      @keydown.esc.prevent="expanded && toggle()"
      @paste.stop
    >
      <button
        ref="tab"
        class="lan-tab"
        :class="url ? 'lan-indicator' : 'open-share'"
        :aria-expanded="expanded"
        aria-controls="lan-panel"
        :title="tr('lanTitle')"
        @click="toggle"
      >
        <q-icon :name="url ? 'wifi' : 'tablet_mac'" size="21px" />
        <span>{{ url ? tr('lanActive') : 'LAN' }}</span>
        <q-icon :name="expanded ? 'chevron_left' : 'chevron_right'" size="18px" />
      </button>
      <section ref="content" class="lan-card" id="lan-panel" :inert="!expanded">
        <div class="row items-center">
          <strong>{{ tr('lanTitle') }}</strong>
          <q-space /><q-btn flat round icon="close" :aria-label="tr('close')" @click="toggle" />
        </div>
        <template v-if="url">
          <img v-if="qr" :src="qr" alt="QR" @load="revealCode" />
          <textarea
            readonly
            rows="3"
            aria-label="URL"
            :value="url"
            @click="($event.target as HTMLTextAreaElement).select()"
          />
          <p>{{ tr('lanScan') }}</p>
        </template>
        <template v-else>
          <p>{{ tr('lanHint') }}</p>
          <label v-if="addresses.length > 1">
            IPv4
            <select v-model="address">
              <option v-for="ip in addresses" :key="ip">{{ ip }}</option>
            </select>
          </label>
        </template>
        <p v-if="startError" class="lan-start-error text-negative" role="alert">{{ startError }}</p>
        <q-card-actions align="between">
          <q-btn
            flat
            dense
            no-caps
            icon="settings"
            class="open-settings"
            :disable="starting"
            :title="tr('settings')"
            :aria-label="tr('settings')"
            :label="'TCP ' + (activePort || lanPort)"
            @click="settings"
          />
          <q-btn
            v-if="url"
            class="stop-share"
            no-caps
            color="negative"
            icon="wifi_off"
            :label="tr('lanStop')"
            @click="stop"
          />
          <q-btn
            v-else
            class="start-share"
            no-caps
            color="teal-9"
            icon="wifi"
            :disable="!address"
            :loading="starting"
            :label="tr('lanStart')"
            @click="start"
          />
        </q-card-actions>
      </section>
    </aside>
  </Teleport>
</template>
<style scoped src="./invitation.css"></style>
