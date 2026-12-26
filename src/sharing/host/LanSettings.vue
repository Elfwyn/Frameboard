<script setup lang="ts">
import { control } from '@/api/session'
import { helpTopic } from '@/handbook/help'
import { computed, ref, inject } from 'vue'
import { tr } from '@/app/i18n'
import { defaultPort, lanPort, portError, savePort } from '../lanPort'

defineProps<{ active: string }>()
const { mode, change, switching, sharedTitle, error: apiError } = inject(control)!
/**
 * Open the handbook at the sharing instructions.
 * @returns Nothing.
 */
function guide() {
  visible.value = false
  helpTopic.value = 'localApi'
}
const visible = ref(false)
const value = ref('')
const failed = ref(false)
const error = computed(() => portError(value.value))
/**
 * Show the LAN settings form.
 * @returns Nothing.
 */
function open() {
  value.value = String(lanPort.value)
  failed.value = false
  visible.value = true
}
/**
 * Restore the default sharing port in the form.
 * @returns Nothing.
 */
function reset() {
  value.value = String(defaultPort)
  failed.value = false
}
/**
 * Validate and store the requested sharing port.
 * @returns Nothing.
 */
function submit() {
  if (error.value) return
  if (savePort(value.value)) visible.value = false
  else failed.value = true
}
defineExpose({ open })
</script>
<template>
  <q-dialog v-model="visible" aria-labelledby="lan-settings-title">
    <q-card class="lan-settings" @keydown.stop @paste.stop>
      <h2 id="lan-settings-title"><q-icon name="settings" />{{ tr('settings') }}</h2>
      <section class="api-settings" data-help="localApi" :aria-busy="switching">
        <div class="row items-center justify-between">
          <q-toggle
            class="api-toggle"
            color="teal-9"
            :model-value="!!mode"
            :label="tr('apiTitle')"
            :disable="switching"
            aria-describedby="api-hint"
            @update:model-value="change($event ? 'read' : '')"
          />
          <strong aria-live="polite">{{ switching ? '…' : tr(mode ? 'apiOn' : 'apiOff') }}</strong>
        </div>
        <div v-if="mode" class="row q-gutter-sm">
          <q-btn
            v-for="level in ['read', 'write'] as const"
            :key="level"
            no-caps
            :class="'api-' + level"
            color="teal-9"
            :outline="mode !== level"
            unelevated
            :aria-pressed="mode === level"
            :disable="switching || apiError === 'apiStopError'"
            :label="tr(level === 'read' ? 'apiRead' : 'apiWrite')"
            @click="change(level)"
          />
        </div>
        <p v-if="sharedTitle" class="q-mt-sm" style="overflow-wrap: anywhere">
          <q-icon name="movie" /> {{ sharedTitle }}
          <q-btn
            dense
            no-caps
            flat
            :disable="switching"
            :label="tr('apiUnshareVideo') + ' · ' + tr('apiRead')"
            @click="change('read')"
          />
        </p>
        <p v-if="apiError" role="alert" class="text-negative">{{ tr(apiError) }}</p>
        <p id="api-hint">{{ tr('apiHint') }}</p>
        <q-btn
          dense
          flat
          no-caps
          class="api-guide"
          icon="help_outline"
          color="teal-9"
          :label="tr('apiHelp')"
          @click="guide"
        />
      </section>
      <form @submit.prevent="submit">
        <label for="lan-port">{{ tr('lanPort') }} (TCP)</label>
        <div class="row items-center q-gutter-sm">
          <input
            id="lan-port"
            v-model="value"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            aria-describedby="port-hint port-error"
            :aria-invalid="!!error"
            @input="failed = false"
          />
          <q-btn
            class="port-default"
            flat
            no-caps
            color="teal-9"
            type="button"
            icon="restart_alt"
            :label="tr('lanPortDefault', { port: String(defaultPort) })"
            @click="reset"
          />
        </div>
        <div id="port-error" role="alert" class="text-negative">
          {{ error ? tr(error) : failed ? tr('lanPortStorage') : '' }}
        </div>
        <p v-if="active" class="port-active">{{ tr('lanPortActive', { port: active }) }}</p>
        <p id="port-hint">{{ tr('lanPortHint') }}</p>
        <q-card-actions align="right">
          <q-btn flat no-caps type="button" class="settings-close" v-close-popup :label="tr('close')" />
          <q-btn
            no-caps
            unelevated
            class="port-save"
            color="teal-9"
            type="submit"
            :disable="!!error"
            :label="tr('lanPortSave')"
          />
        </q-card-actions>
      </form>
    </q-card>
  </q-dialog>
</template>
<style scoped>
.lan-settings {
  width: 432px;
  max-width: 94vw;
  padding: 22px;
  background: #fffdf6;
  color: #242d37;
}
.api-settings {
  border-bottom: 1px solid #ccc;
  padding-bottom: 12px;
  margin-bottom: 16px;
  overflow-wrap: anywhere;
}
.api-toggle {
  margin-left: -10px;
  font-weight: 650;
  font-size: 18px;
}
h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  font:
    650 21px/1.3 'Inter Variable',
    sans-serif;
  margin: 0 0 20px;
  letter-spacing: normal;
}
label {
  display: block;
  font-weight: 600;
  margin-bottom: 6px;
}
input {
  width: 110px;
  font: 16px var(--mono);
  padding: 10px;
  border: 1px solid #838c91;
  border-radius: 5px;
}
input:focus {
  outline: 2px solid #196859;
}
input[aria-invalid='true'] {
  outline: 2px solid #bc3730;
}
#port-error:not(:empty),
p {
  margin: 12px 0;
}
.port-active {
  font-weight: 600;
  color: #145d57;
}
.q-card__actions {
  padding: 6px 0 0;
}
</style>
