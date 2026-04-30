<script setup lang="ts">
// Default layout. The single GL canvas + the fixed Header live here
// and never unmount across navigations, so the renderer/scene/loop
// persist and the .header can fade during the click transition.
</script>

<template>
  <div class="layout">
    <GLCanvas />
    <Header />
    <main class="page">
      <slot />
    </main>
  </div>
</template>
