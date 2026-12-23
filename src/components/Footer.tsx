export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-12">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="text-white font-semibold mb-2">Sri Sai Opticals</h3>
          <p className="text-sm">Your trusted eyewear partner. Try on frames virtually before you buy.</p>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-2">Contact</h3>
          <p className="text-sm">Email: support@srisaiopticals.com</p>
          <p className="text-sm">Phone: +91 98765 43210</p>
          <p className="text-sm">Address: 12, MG Road, Bengaluru, India</p>
        </div>
        <div>
          <h3 className="text-white font-semibold mb-2">Hours</h3>
          <p className="text-sm">Mon - Sat: 10:00 AM - 8:00 PM</p>
          <p className="text-sm">Sunday: Closed</p>
        </div>
      </div>
      <div className="text-center text-xs text-gray-500 py-4 border-t border-gray-800">
        &copy; 2026 Sri Sai Opticals. All rights reserved.
      </div>
    </footer>
  );
}
