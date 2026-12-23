import type { Frame, CartItem } from './types';

const FRAMES_KEY = 'optical_frames';
const CART_KEY = 'optical_cart';
const PREFS_KEY = 'optical_prefs';

export function loadFrames(): Frame[] {
  try {
    const raw = localStorage.getItem(FRAMES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveFrames(frames: Frame[]): void {
  localStorage.setItem(FRAMES_KEY, JSON.stringify(frames));
}

export function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCart(cart: CartItem[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function loadPrefs(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function savePrefs(prefs: Record<string, unknown>): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}
