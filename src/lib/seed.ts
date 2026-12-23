import type { Frame } from './types';
import { saveImage } from './db';
import { loadFrames, saveFrames } from './storage';

const SEED_FLAG = 'optical_seeded_v1';

const samples: Array<Omit<Frame, 'id' | 'createdAt' | 'imageId'> & { file: string }> = [
  { name: 'Classic Black', brand: 'Sri Sai Opticals', price: 1499, category: "Men's", description: 'Timeless rectangular frame in matte black.', file: '/frames/classic-black.svg' },
  { name: 'Round Gold', brand: 'Aurelia', price: 2199, category: "Women's", description: 'Elegant round frames in gold metal.', file: '/frames/round-gold.svg' },
  { name: 'Aviator Classic', brand: 'Skyline', price: 2499, category: 'Unisex', description: 'Iconic aviator style with thin metal rim.', file: '/frames/aviator.svg' },
  { name: 'Cat Eye', brand: 'Bella', price: 1899, category: "Women's", description: 'Retro cat-eye frame for a bold look.', file: '/frames/cat-eye.svg' },
  { name: 'Sun Shield', brand: 'RayGuard', price: 2999, category: 'Sunglasses', description: 'Dark lens sunglasses for sunny days.', file: '/frames/sunglasses.svg' },
  { name: 'Urban Purple', brand: 'Metro', price: 1699, category: 'Unisex', description: 'Lightweight rectangular frame in purple.', file: '/frames/unisex.svg' },
];

export async function seedIfNeeded(): Promise<void> {
  if (localStorage.getItem(SEED_FLAG)) return;
  const existing = loadFrames();
  if (existing.length > 0) {
    localStorage.setItem(SEED_FLAG, '1');
    return;
  }
  const frames: Frame[] = [];
  for (const s of samples) {
    try {
      const res = await fetch(s.file);
      const blob = await res.blob();
      const id = crypto.randomUUID();
      await saveImage(id, blob);
      frames.push({
        id,
        name: s.name,
        brand: s.brand,
        price: s.price,
        category: s.category as Frame['category'],
        description: s.description,
        imageId: id,
        createdAt: Date.now(),
      });
    } catch (e) {
      console.warn('seed failed', e);
    }
  }
  saveFrames(frames);
  localStorage.setItem(SEED_FLAG, '1');
}
