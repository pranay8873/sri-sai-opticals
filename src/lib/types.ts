export type Category = "Men's" | "Women's" | "Unisex" | "Sunglasses";

export interface Frame {
  id: string;
  name: string;
  brand: string;
  price: number;
  category: Category;
  description: string;
  imageId: string; // key in IndexedDB
  createdAt: number;
}

export interface CartItem {
  frameId: string;
  quantity: number;
}

export interface Preferences {
  lastCategory?: string;
}
