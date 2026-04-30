<script setup lang="ts">
// Step 3: home renders the Gallery component (hit area + progress
// + masked title + hint). Carousel logic is encapsulated there.
</script>

<template>
  <section class="home__projects project__view">
    <div class="project__view--0">
      <Gallery />
    </div>
  </section>
</template>

<style scoped>
.home__projects {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
.project__view--0 {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
