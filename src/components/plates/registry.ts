/** Drawings and 3D scenes that exist in this build. Content can name one that is still being drawn: pages leave it out. */
const plates = new Set(Object.keys(import.meta.glob('./art/*.astro')).map((k) => k.slice(6, -6)));
const metas = new Set(Object.keys(import.meta.glob('./meta/*.json')).map((k) => k.slice(7, -5)));
const scenes = new Set(Object.keys(import.meta.glob('/src/three/scenes/*/index.ts')).map((k) => k.split('/').at(-2)!));
export const hasPlate = (id: string): boolean => plates.has(id) && metas.has(id);
export const hasScene = (id: string): boolean => scenes.has(id);
