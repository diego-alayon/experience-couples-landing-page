<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useGallery } from '~/composables/useGallery';
import { useExpansion } from '~/composables/useExpansion';
import { projects } from '~/content/projects';

const galleryEl = useTemplateRef<HTMLDivElement>('galleryEl');
const { activeIndex, activeProject, total, wasDragged, stopTicker } =
  useGallery(galleryEl);
const { expandActive } = useExpansion();

const open = (): void => {
  if (wasDragged.value) return;
  expandActive(stopTicker);
};

const onKeydown = (e: KeyboardEvent): void => {
  if (e.key === 'Enter') {
    e.preventDefault();
    expandActive(stopTicker);
  }
};
</script>

<template>
  <div class="gallery-root">
    <div
      ref="galleryEl"
      class="gallery"
      tabindex="0"
      role="button"
      data-lenis-prevent
      :aria-label="`Open ${activeProject?.title ?? ''} (${activeIndex + 1} of ${total})`"
      @click="open"
      @keydown="onKeydown"
    />
    <div class="gallery__progress" aria-hidden="true">
      <div
        v-for="(p, i) in projects"
        :key="p.slug"
        class="seg"
        :class="{ 'seg--active': i === activeIndex }"
      />
    </div>
    <div class="gallery__card__title mask" aria-live="polite">
      <Transition name="title" mode="out-in">
        <span :key="activeProject?.slug" class="title-text">
          {{ activeProject?.title }}
        </span>
      </Transition>
    </div>
    <div class="gallery__hint" aria-hidden="true">Scroll / Drag · Click to open</div>
  </div>
</template>

<style scoped>
.gallery-root {
  position: absolute;
  inset: 0;
}

.gallery {
  position: absolute;
  inset: 0;
  cursor: grab;
  outline: none;
  touch-action: none;
}
.gallery:active {
  cursor: grabbing;
}
.gallery:focus-visible {
  outline: 2px solid #0b0b0b;
  outline-offset: -8px;
}

.gallery__progress {
  position: absolute;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
  pointer-events: none;
}
.seg {
  width: 28px;
  height: 2px;
  background: rgba(0, 0, 0, 0.15);
  transition: background 0.3s ease, width 0.3s ease;
}
.seg--active {
  background: #0b0b0b;
  width: 44px;
}

.gallery__card__title {
  position: absolute;
  bottom: 120px;
  left: 50%;
  transform: translateX(-50%);
  font-size: clamp(28px, 4vw, 56px);
  font-weight: 400;
  letter-spacing: -0.01em;
  line-height: 1.1;
  overflow: hidden;
  pointer-events: none;
  white-space: nowrap;
  padding: 0 4px;
}
.title-text {
  display: block;
  will-change: transform;
}
.title-enter-active,
.title-leave-active {
  transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1);
}
.title-enter-from {
  transform: translateY(110%);
}
.title-leave-to {
  transform: translateY(-110%);
}

.gallery__hint {
  position: absolute;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.5;
  pointer-events: none;
}
</style>
