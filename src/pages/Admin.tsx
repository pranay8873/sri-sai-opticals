import { useState } from 'react';
import { useFrames } from '../context/FramesContext';
import { FrameImage } from '../components/FrameImage';
import type { Category } from '../lib/types';
import { removeBackground } from '../lib/imageProcessing';

const categories: Category[] = ["Men's", "Women's", "Unisex", "Sunglasses"];

export function Admin() {
  const { frames, addFrame, updateFrame, deleteFrame } = useFrames();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<Category>("Men's");
  const [description, setDescription] = useState('');
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setBrand('');
    setPrice('');
    setCategory("Men's");
    setDescription('');
    setProcessedBlob(null);
    setPreviewUrl(null);
    setError('');
  };

  const startEdit = (f: any) => {
    setEditingId(f.id);
    setName(f.name);
    setBrand(f.brand);
    setPrice(String(f.price));
    setCategory(f.category);
    setDescription(f.description);
    setPreviewUrl(null);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0] || null;
    if (fl) {
      const result = await removeBackground(fl);
      if (!result.ok) {
        setError(result.error || 'Failed to process image.');
        setProcessedBlob(null);
        setPreviewUrl(null);
        return;
      }
      setProcessedBlob(result.blob || null);
      setPreviewUrl(result.dataUrl || null);
    } else {
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !brand.trim()) {
      setError('Name and brand are required.');
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      setError('Enter a valid price.');
      return;
    }
    if (!editingId && !processedBlob) {
      setError('Please upload a frame image.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const existing = frames.find(f => f.id === editingId)!;
        const updated = { ...existing, name, brand, price: priceNum, category, description };
        await updateFrame(updated, processedBlob ? processedBlob : undefined);
      } else {
        await addFrame(
          { name, brand, price: priceNum, category, description, imageId: '' },
          (processedBlob as Blob)
        );
      }
      resetForm();
    } catch (err: any) {
      setError(err?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this frame?')) return;
    await deleteFrame(id);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {editingId ? 'Edit Frame' : 'Add New Frame'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Frame Name</label>
              <input value={name} onChange={e => setName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
              <input value={brand} onChange={e => setBrand(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                <input type="number" value={price} onChange={e => setPrice(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select value={category} onChange={e => setCategory(e.target.value as Category)} className="w-full border border-gray-300 rounded-lg px-3 py-2">
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Frame Photograph (front-facing on plain background)</label>
              <input type="file" accept="image/*" onChange={handleFile} className="w-full text-sm" />
              {previewUrl && (
                <div className="mt-2">
                  <p className="text-xs text-gray-500 mb-1">Processed transparent preview:</p>
                  <div className="bg-gray-100 rounded p-2 inline-block" style={{ backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)', backgroundSize: '16px 16px', backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px' }}>
                    <img src={previewUrl} alt="processed preview" className="h-24 object-contain" />
                  </div>
                </div>
              )}
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Saving...' : editingId ? 'Update Frame' : 'Save Frame'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Uploaded Frames ({frames.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2">Image</th>
                  <th className="py-2">Name</th>
                  <th className="py-2">Brand</th>
                  <th className="py-2">Price</th>
                  <th className="py-2">Category</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {frames.map(f => (
                  <tr key={f.id} className="border-b last:border-0">
                    <td className="py-2">
                      <div className="w-12 h-10 bg-gray-100 rounded flex items-center justify-center">
                        <FrameImage imageId={f.imageId} alt={f.name} className="max-h-full max-w-full object-contain" />
                      </div>
                    </td>
                    <td className="py-2 font-medium">{f.name}</td>
                    <td className="py-2">{f.brand}</td>
                    <td className="py-2">₹{f.price}</td>
                    <td className="py-2">{f.category}</td>
                    <td className="py-2">
                      <div className="flex gap-2">
                        <button onClick={() => startEdit(f)} className="text-blue-600 hover:underline">Edit</button>
                        <button onClick={() => handleDelete(f.id)} className="text-red-600 hover:underline">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {frames.length === 0 && (
                  <tr><td colSpan={6} className="py-4 text-center text-gray-500">No frames yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
