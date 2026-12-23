import { Link } from 'react-router-dom';
import type { Frame } from '../lib/types';
import { FrameImage } from './FrameImage';
import { useCart } from '../context/CartContext';

export function FrameCard({ frame }: { frame: Frame }) {
  const { addItem } = useCart();
  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden border border-gray-100">
      <div className="aspect-[4/3] bg-gray-50 flex items-center justify-center p-4">
        <FrameImage imageId={frame.imageId} alt={frame.name} className="max-h-full max-w-full object-contain" />
      </div>
      <div className="p-4">
        <div className="text-xs text-blue-600 font-medium">{frame.category}</div>
        <h3 className="font-semibold text-gray-900 mt-1">{frame.name}</h3>
        <p className="text-sm text-gray-500">{frame.brand}</p>
        <div className="flex items-center justify-between mt-3">
          <span className="font-bold text-gray-900">₹{frame.price.toLocaleString()}</span>
          <div className="flex gap-2">
            <Link
              to={`/try-on?frame=${frame.id}`}
              className="text-sm px-3 py-1.5 rounded-lg border border-blue-600 text-blue-600 hover:bg-blue-50"
            >
              Try On
            </Link>
            <button
              onClick={() => addItem(frame.id)}
              className="text-sm px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        </div>
        <Link to={`/gallery/${frame.id}`} className="block text-xs text-gray-500 mt-2 hover:text-blue-600">
          View Details
        </Link>
      </div>
    </div>
  );
}
