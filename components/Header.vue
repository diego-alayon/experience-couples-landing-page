<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

// Brand-and-nav header. Rendered only on the home route — on detail
// pages the page renders its own ← Back link in the same spot. The
// .header selector is part of the click expansion fade list, so the
// header dims out as the detail page comes in.
const route = useRoute();
const isHome = computed(() => route.path === '/' || route.path === '');

const navItems = [
  { label: 'List', href: '#list' },
  { label: 'Projects', href: '#projects' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];
</script>

<template>
  <header v-if="isHome" class="header">
    <NuxtLink to="/" class="brand">
      <span class="brand__name">Carlos Prado</span>
      <span class="brand__sep">·</span>
      <span class="brand__role">Creative Developer</span>
    </NuxtLink>
    <nav class="nav" aria-label="Primary">
      <a
        v-for="item in navItems"
        :key="item.label"
        :href="item.href"
        class="nav__link"
      >
        {{ item.label }}
      </a>
    </nav>
  </header>
</template>

<style scoped>
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 32px;
  pointer-events: none;
}
.header > * {
  pointer-events: auto;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: #0b0b0b;
  font-size: 13px;
  letter-spacing: 0.02em;
}
.brand__role {
  opacity: 0.5;
}
.brand__sep {
  opacity: 0.35;
}

.nav {
  display: flex;
  gap: 24px;
}
.nav__link {
  color: #0b0b0b;
  text-decoration: none;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.7;
  transition: opacity 0.2s ease;
}
.nav__link:hover,
.nav__link:focus-visible {
  opacity: 1;
}
</style>
