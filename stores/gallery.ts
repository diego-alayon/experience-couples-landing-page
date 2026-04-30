import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { MediaPlane } from '~/utils/MediaPlane';
import { projects, type Project } from '~/content/projects';

// Single source of truth for the gallery: project list, active index,
// and the persistent MediaPlane registry. The map is non-reactive on
// purpose — Three.js handles are mutated imperatively each frame.
export const useGalleryStore = defineStore('gallery', () => {
  const planes = new Map<string, MediaPlane>();
  const activeIndex = ref(0);

  const activeProject = computed<Project | null>(
    () => projects[activeIndex.value] ?? null
  );

  return {
    projects,
    activeIndex,
    activeProject,
    getPlane: (slug: string): MediaPlane | undefined => planes.get(slug),
    hasPlane: (slug: string): boolean => planes.has(slug),
    registerPlane: (slug: string, plane: MediaPlane): void => {
      planes.set(slug, plane);
    },
    removePlane: (slug: string): void => {
      const p = planes.get(slug);
      if (!p) return;
      p.dispose();
      planes.delete(slug);
    },
  };
});
