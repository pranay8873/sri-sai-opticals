import { Link } from 'react-router-dom';
import { FrameCard } from '../components/FrameCard';
import { useFrames } from '../context/FramesContext';

const categories = ["Men's", "Women's", "Unisex", "Sunglasses"];

export function Home() {
  const { frames } = useFrames();
  const featured = frames.slice(0, 4);

  return (
    <div>
      <section className="bg-gradient-to-br from-blue-50 to-white py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900">Find Your Perfect Look</h1>
          <p className="text-lg text-gray-600 mt-4">Try on your favourite frames virtually before you buy.</p>
          <Link
            to="/gallery"
            className="inline-block mt-8 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
          >
            Explore Frames
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map(c => (
            <Link
              key={c}
              to={`/gallery?category=${encodeURIComponent(c)}`}
              className="bg-white rounded-xl border border-gray-100 p-6 text-center hover:shadow-md transition-shadow"
            >
              <div className="text-lg font-semibold text-gray-900">{c}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Featured Frames</h2>
          <Link to="/gallery" className="text-blue-600 hover:underline">View all</Link>
        </div>
        {featured.length === 0 ? (
          <p className="text-gray-500">No frames available yet. Check back soon.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {featured.map(f => <FrameCard key={f.id} frame={f} />)}
          </div>
        )}
      </section>
    </div>
  );
}
