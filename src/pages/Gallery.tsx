import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FrameCard } from '../components/FrameCard';
import { useFrames } from '../context/FramesContext';
import type { Category } from '../lib/types';

const categories: (Category | 'All')[] = ['All', "Men's", "Women's", 'Unisex', 'Sunglasses'];

export function Gallery() {
  const { frames } = useFrames();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const raw = params.get('category');
  const category = raw && (raw === 'All' || categories.includes(raw as Category)) ? (raw === 'All' ? 'All' : raw as Category) : 'All';

  const filtered = useMemo(() => {
    return frames.filter(f => {
      if (category !== 'All' && f.category !== category) return false;
      if (search && !f.name.toLowerCase().includes(search.toLowerCase()) && !f.brand.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [frames, category, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Frame Gallery</h1>
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or brand..."
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex gap-2 flex-wrap">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => {
                if (c === 'All') params.delete('category');
                else params.set('category', c);
                setParams(params);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm border ${
                category === c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <p className="text-gray-500">No frames found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filtered.map(f => <FrameCard key={f.id} frame={f} />)}
        </div>
      )}
    </div>
  );
}
