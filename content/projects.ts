export interface Project {
  slug: string;
  src: string;
  title: string;
  place?: string;
  type?: string;
  category?: string;
  year?: string;
}

// Nine projects with native 3:2 landscape images. The carousel slide
// is portrait-ish (32vw × 70vh), so the cover-fit shader crops the
// sides; the detail hero is sized to 3:2, revealing the cropped strips
// during the FLIP arrival.
export const projects: Project[] = [
  { slug: 'soul-911', src: 'https://picsum.photos/seed/p1/1600/1067', title: 'The soul of the 911', place: 'Stuttgart', type: 'Editorial', category: 'Automotive', year: '2025' },
  { slug: 'silent-coast', src: 'https://picsum.photos/seed/p2/1600/1067', title: 'Silent Coast', place: 'Galicia', type: 'Film', category: 'Nature', year: '2025' },
  { slug: 'morning-rituals', src: 'https://picsum.photos/seed/p3/1600/1067', title: 'Morning Rituals', place: 'Kyoto', type: 'Branding', category: 'Wellness', year: '2024' },
  { slug: 'after-sunset', src: 'https://picsum.photos/seed/p4/1600/1067', title: 'After Sunset', place: 'Lisbon', type: 'Editorial', category: 'Lifestyle', year: '2024' },
  { slug: 'high-altitude', src: 'https://picsum.photos/seed/p5/1600/1067', title: 'High Altitude', place: 'Patagonia', type: 'Documentary', category: 'Adventure', year: '2024' },
  { slug: 'paper-lights', src: 'https://picsum.photos/seed/p6/1600/1067', title: 'Paper Lights', place: 'Tokyo', type: 'Installation', category: 'Art', year: '2023' },
  { slug: 'open-water', src: 'https://picsum.photos/seed/p7/1600/1067', title: 'Open Water', place: 'Iceland', type: 'Campaign', category: 'Tourism', year: '2023' },
  { slug: 'glass-canopy', src: 'https://picsum.photos/seed/p8/1600/1067', title: 'Glass Canopy', place: 'Milan', type: 'Architecture', category: 'Design', year: '2023' },
  { slug: 'red-thread', src: 'https://picsum.photos/seed/p9/1600/1067', title: 'Red Thread', place: 'Marrakech', type: 'Editorial', category: 'Fashion', year: '2022' },
];
