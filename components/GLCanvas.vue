<script setup lang="ts">
import { onMounted } from 'vue';
import { useGL } from '~/composables/useGL';

// The single <canvas id="gl"> for the whole app. Position fixed, behind
// the page, never receives pointer events. useGL() initializes the
// renderer/scene/camera/rAF loop on first call.
onMounted(() => {
  useGL();
});
</script>

<template>
  <canvas id="gl" />
</template>

<style>
#gl {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  pointer-events: none;
  display: block;
}
</style>
