import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FramesProvider } from './context/FramesContext';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Home } from './pages/Home';
import { Gallery } from './pages/Gallery';
import { FrameDetail } from './pages/FrameDetail';
import { TryOn } from './pages/TryOn';
import { Admin } from './pages/Admin';
import { Cart } from './pages/Cart';
import { useEffect } from 'react';
import { seedIfNeeded } from './lib/seed';

export default function App() {
  useEffect(() => {
    seedIfNeeded().catch(console.error);
  }, []);

  return (
    <BrowserRouter>
      <FramesProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/gallery/:id" element={<FrameDetail />} />
                <Route path="/try-on" element={<TryOn />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/cart" element={<Cart />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </CartProvider>
      </FramesProvider>
    </BrowserRouter>
  );
}
