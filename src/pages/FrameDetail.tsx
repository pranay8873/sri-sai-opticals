import { useParams, Link } from 'react-router-dom';
import { useFrames } from '../context/FramesContext';
import { useCart } from '../context/CartContext';
import { FrameImage } from '../components/FrameImage';

export function FrameDetail() {
  const { id } = useParams();
  const { getFrame } = useFrames();
  const { addItem } = useCart();
  const frame = id ? getFrame(id) : undefined;

  if (!frame) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-gray-500">Frame not found.</p>
        <Link to="/gallery" className="text-blue-600 hover:underline">Back to gallery</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8">
      <div className="bg-gray-50 rounded-xl p-6 flex items-center justify-center">
        <FrameImage imageId={frame.imageId} alt={frame.name} className="max-h-80 object-contain" />
      </div>
      <div>
        <div className="text-sm text-blue-600 font-medium">{frame.category}</div>
        <h1 className="text-3xl font-bold text-gray-900 mt-1">{frame.name}</h1>
        <p className="text-gray-500 mt-1">{frame.brand}</p>
        <p className="text-2xl font-bold text-gray-900 mt-4">₹{frame.price.toLocaleString()}</p>
        <p className="text-gray-600 mt-4">{frame.description}</p>
        <div className="flex gap-3 mt-6">
          <Link to={`/try-on?frame=${frame.id}`} className="px-5 py-2.5 rounded-lg border border-blue-600 text-blue-600 hover:bg-blue-50">
            Try On
          </Link>
          <button onClick={() => addItem(frame.id)} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}
