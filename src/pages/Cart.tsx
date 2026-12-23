import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useFrames } from '../context/FramesContext';
import { FrameImage } from '../components/FrameImage';

export function Cart() {
  const { items, removeItem, clear } = useCart();
  const { getFrame } = useFrames();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const cartFrames = items.map(i => ({ item: i, frame: getFrame(i.frameId) })).filter(x => x.frame);
  const total = cartFrames.reduce((s, x) => s + (x.frame!.price * x.item.quantity), 0);

  const submitEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitted(true);
    clear();
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Enquiry Submitted</h1>
        <p className="text-gray-600 mt-2">Thank you, {name}. We will contact you shortly about your selected frames.</p>
        <button onClick={() => setSubmitted(false)} className="mt-6 px-5 py-2.5 bg-blue-600 text-white rounded-lg">Back</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Your Cart</h1>
      {cartFrames.length === 0 ? (
        <p className="text-gray-500">Your cart is empty. <a href="/gallery" className="text-blue-600 hover:underline">Browse frames</a>.</p>
      ) : (
        <>
          <div className="space-y-4">
            {cartFrames.map(({ item, frame }) => (
              <div key={item.frameId} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
                <div className="w-20 h-16 bg-gray-100 rounded flex items-center justify-center">
                  <FrameImage imageId={frame!.imageId} alt={frame!.name} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{frame!.name}</div>
                  <div className="text-sm text-gray-500">{frame!.brand} · {frame!.category}</div>
                </div>
                <div className="font-bold text-gray-900">₹{frame!.price.toLocaleString()}</div>
                <button onClick={() => removeItem(item.frameId)} className="text-red-600 hover:underline text-sm">Remove</button>
              </div>
            ))}
          </div>
          <div className="mt-6 text-right">
            <div className="text-xl font-bold text-gray-900">Total: ₹{total.toLocaleString()}</div>
          </div>

          <form onSubmit={submitEnquiry} className="mt-8 bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Enquiry Form</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
              <input value={name} onChange={e => setName(e.target.value)} required className="w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} required className="w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Submit Enquiry</button>
          </form>
        </>
      )}
    </div>
  );
}