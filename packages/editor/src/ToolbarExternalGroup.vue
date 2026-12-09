<template>
  <div class="momark-toolbar__group" :data-momark-group="group.id" :aria-label="group.label">
    <ToolbarExternalBlock v-bind="$attrs" :entries="group.entries" />
  </div>
</template>

<script setup lang="ts">
import ToolbarExternalBlock from './ToolbarExternalBlock.vue'
import type { MomarkResolvedGroup } from './toolbar'

defineOptions({ inheritAttrs: false })

defineProps<{ group: MomarkResolvedGroup }>()
</script>
