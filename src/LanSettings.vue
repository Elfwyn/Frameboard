<script setup lang="ts">
import { control } from './localApi'
import { helpTopic } from './help'
import { computed, ref, inject } from 'vue'
import { tr } from './i18n'
import { defaultPort, lanPort, portError, savePort } from './lanPort'

defineProps<{ active: string }>()
const api = inject(control)!
const starting = ref(false)
const apiError = ref(false)
async function grant(edit: boolean) {
  apiError.value = false
  starting.value = true
  try {
    await api.start(edit)
    visible.value = false
  } catch {
    apiError.value = true
  } finally {
    starting.value = false
  }
}
function guide() {
  visible.value = false
  helpTopic.value = 'localApi'
}
const visible = ref(false)
const value = ref('')
const failed = ref(false)
const error = computed(() => portError(value.value))
function open() {
  value.value = String(lanPort.value)
  failed.value = false
  apiError.value = false
  visible.value = true
}
function reset() {
  value.value = String(defaultPort)
  failed.value = false
}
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
      <form @submit.prevent="submit">
        <h2 id="lan-settings-title"><q-icon name="settings" />{{ tr('settings') }}</h2>
        <label for="lan-port">{{ tr('lanPort') }} (TCP)</label>
        <div class="row items-center q-gutter-sm">
          <input
            id="lan-port"
            v-model="value"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            autofocus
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
          <q-btn flat no-caps type="button" v-close-popup :label="tr('cancel')" />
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
      <section class="api-settings" data-help="localApi">
        <h2><q-icon name="code" />{{ tr('apiTitle') }}</h2>
        <p>{{ tr('apiHint') }}</p>
        <q-btn
          dense
          flat
          no-caps
          icon="help_outline"
          color="teal-9"
          :label="tr('apiHelp')"
          @click="guide"
        />
        <div v-if="apiError" role="alert" class="text-negative">{{ tr('apiError') }}</div>
        <q-card-actions align="right">
          <q-btn
            v-if="api.mode.value"
            no-caps
            unelevated
            color="negative"
            class="api-stop"
            :label="tr('apiStop')"
            @click="api.stop"
          />
          <template v-else>
            <q-btn
              no-caps
              outline
              color="teal-9"
              class="api-read"
              :disable="starting"
              :label="tr('apiRead')"
              @click="grant(false)"
            />
            <q-btn
              no-caps
              unelevated
              color="teal-9"
              class="api-write"
              :disable="starting"
              :label="tr('apiWrite')"
              @click="grant(true)"
            />
          </template>
        </q-card-actions>
      </section>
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
  border-top: 1px solid #ccc;
  padding-top: 16px;
  margin-top: 12px;
  overflow-wrap: anywhere;
}
.api-settings h2 {
  margin-bottom: 8px;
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
