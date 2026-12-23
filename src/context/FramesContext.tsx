import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { Frame } from '../lib/types';
import { loadFrames, saveFrames } from '../lib/storage';
import { saveImage, deleteImage } from '../lib/db';

interface FramesContextValue {
  frames: Frame[];
  addFrame: (frame: Omit<Frame, 'id' | 'createdAt'>, imageBlob: Blob) => Promise<void>;
  updateFrame: (frame: Frame, newImageBlob?: Blob) => Promise<void>;
  deleteFrame: (id: string) => Promise<void>;
  getFrame: (id: string) => Frame | undefined;
}

const FramesContext = createContext<FramesContextValue | null>(null);

export function FramesProvider({ children }: { children: React.ReactNode }) {
  const [frames, setFrames] = useState<Frame[]>(() => loadFrames());

  useEffect(() => {
    saveFrames(frames);
  }, [frames]);

  const addFrame = useCallback(async (frame: Omit<Frame, 'id' | 'createdAt'>, imageBlob: Blob) => {
    const id = crypto.randomUUID();
    const imageId = frame.imageId || id;
    await saveImage(imageId, imageBlob);
    const newFrame: Frame = { ...frame, id, imageId, createdAt: Date.now() };
    setFrames(prev => [...prev, newFrame]);
  }, []);

  const updateFrame = useCallback(async (frame: Frame, newImageBlob?: Blob) => {
    if (newImageBlob) {
      await saveImage(frame.imageId, newImageBlob);
    }
    setFrames(prev => prev.map(f => (f.id === frame.id ? frame : f)));
  }, []);

  const deleteFrame = useCallback(async (id: string) => {
    const f = frames.find(x => x.id === id);
    if (f) await deleteImage(f.imageId);
    setFrames(prev => prev.filter(x => x.id !== id));
  }, [frames]);

  const getFrame = useCallback((id: string) => frames.find(f => f.id === id), [frames]);

  return (
    <FramesContext.Provider value={{ frames, addFrame, updateFrame, deleteFrame, getFrame }}>
      {children}
    </FramesContext.Provider>
  );
}

export function useFrames() {
  const ctx = useContext(FramesContext);
  if (!ctx) throw new Error('useFrames must be used within FramesProvider');
  return ctx;
}
