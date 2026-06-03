const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = 'stickerfizz-bd-full';

// Define all files and their content
const files = {
  // Core config files
  'package.json': `{
  "name": "stickerfizz-bd",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "firebase": "^12.13.0",
    "framer-motion": "^12.40.0",
    "lucide-react": "^1.16.0",
    "next": "16.2.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "sslcommerz-lts": "^1.2.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "16.2.6",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}`,
  'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts", "**/*.mts"],
  "exclude": ["node_modules"]
}`,
  'next.config.ts': `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }]
  }
};
export default nextConfig;`,
  'postcss.config.mjs': `const config = { plugins: { "@tailwindcss/postcss": {} } };
export default config;`,
  '.env.example': `NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SSLC_STORE_ID=
SSLC_STORE_PASSWORD=
SSLC_IS_LIVE=false`,
  '.gitignore': `node_modules
.next
.env.local
serviceAccountKey.json
*.log
.DS_Store`,
  'README.md': `# StickerFizz BD - E‑commerce for Custom Stickers & Phone Cases\n\nBuilt with Next.js 16, Firebase, SSLCommerz, Tailwind CSS.\n\n## Setup\n1. Copy .env.example to .env.local and fill in Firebase/SSLCommerz keys.\n2. Run \`npm install\` then \`npm run dev\`\n3. Visit http://localhost:3000`,

  // Firebase lib
  'src/lib/firebase.ts': `import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);
export const storage = getStorage(app);`,
  'src/lib/utils.ts': `export const formatPrice = (amount: number) => \`Tk \${amount.toFixed(2)}\`;
export const calculateStickerPrice = (width: number, height: number, quantity: number) => width * height * 13 * quantity;`,

  // Types
  'src/types/index.ts': `export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  customisation?: { width?: number; height?: number; artworkUrl?: string };
}
export interface Order {
  id: string;
  customer: { name: string; phone: string; address: string };
  items: CartItem[];
  totalAmount: number;
  status: "pending" | "paid" | "shipped" | "delivered" | "failed" | "cancelled";
  transactionId?: string;
  createdAt: string;
}`,

  // Cart Context
  'src/contexts/CartContext.tsx': `"use client";
import React, { createContext, useContext, useState, useEffect } from "react";
import { CartItem } from "@/types";

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => { const saved = localStorage.getItem("cart"); if (saved) setItems(JSON.parse(saved)); }, []);
  useEffect(() => { localStorage.setItem("cart", JSON.stringify(items)); }, [items]);
  const addItem = (newItem: CartItem) => setItems(prev => {
    const existing = prev.find(i => i.id === newItem.id);
    if (existing) return prev.map(i => i.id === newItem.id ? { ...i, quantity: i.quantity + newItem.quantity } : i);
    return [...prev, newItem];
  });
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));
  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) removeItem(id);
    else setItems(prev => prev.map(i => i.id === id ? { ...i, quantity } : i));
  };
  const clearCart = () => setItems([]);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems, totalPrice }}>{children}</CartContext.Provider>;
};
export const useCart = () => { const ctx = useContext(CartContext); if (!ctx) throw new Error("useCart must be used within CartProvider"); return ctx; };`,

  // Components
  'src/components/Header.tsx': `"use client";
import Link from "next/link";
import { useCart } from "@/contexts/CartContext";
import { ShoppingCart } from "lucide-react";
export default function Header() {
  const { totalItems } = useCart();
  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex flex-col md:flex-row justify-between items-center">
        <Link href="/" className="text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            <span className="text-green-600">STICKER</span>
            <span className="text-gray-800"> FIZZBD</span>
          </h1>
          <p className="text-xs text-gray-500 tracking-wide">STICKERS · PHONE COVERS · GOOD VIBES</p>
          <p className="text-xs font-semibold text-green-600">MAKE IT YOUR OWN.</p>
        </Link>
        <nav className="flex gap-6 items-center mt-2 md:mt-0">
          <Link href="/products" className="hover:text-green-600 transition">Products</Link>
          <Link href="/customise" className="hover:text-green-600 transition">Customise</Link>
          <Link href="/cart" className="relative">
            <ShoppingCart className="w-6 h-6 hover:text-green-600 transition" />
            {totalItems > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{totalItems}</span>}
          </Link>
        </nav>
      </div>
    </header>
  );
}`,
  'src/components/ProductCard.tsx': `import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
interface ProductCardProps { id: string; name: string; price: number; image: string; slug: string; }
export default function ProductCard({ id, name, price, image, slug }: ProductCardProps) {
  return (
    <Link href={\`/products/\${slug}\`} className="group">
      <div className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition">
        <div className="relative h-48 w-full">
          <Image src={image} alt={name} fill className="object-cover group-hover:scale-105 transition" />
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg">{name}</h3>
          <p className="text-green-600 font-bold">{formatPrice(price)}</p>
        </div>
      </div>
    </Link>
  );
}`,
  'src/components/PriceCalculator.tsx': `"use client";
import { useState } from "react";
import { calculateStickerPrice, formatPrice } from "@/lib/utils";
export default function PriceCalculator() {
  const [width, setWidth] = useState(3);
  const [height, setHeight] = useState(3);
  const [quantity, setQuantity] = useState(1);
  const total = calculateStickerPrice(width, height, quantity);
  return (
    <div className="bg-gray-50 p-6 rounded-lg">
      <h3 className="text-xl font-bold mb-4">💰 Custom Sticker Price</h3>
      <div className="space-y-4">
        <div><label className="block text-sm font-medium">Width (inches)</label><input type="number" value={width} onChange={e => setWidth(Number(e.target.value))} className="border p-2 rounded w-full" min={1} /></div>
        <div><label className="block text-sm font-medium">Height (inches)</label><input type="number" value={height} onChange={e => setHeight(Number(e.target.value))} className="border p-2 rounded w-full" min={1} /></div>
        <div><label className="block text-sm font-medium">Quantity</label><input type="number" value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="border p-2 rounded w-full" min={1} /></div>
        <div className="pt-2 text-center"><p className="text-lg font-semibold">Total: {formatPrice(total)}</p><p className="text-xs text-gray-500">Tk 13 per square inch</p></div>
      </div>
    </div>
  );
}`,

  // Pages
  'src/app/layout.tsx': `import { CartProvider } from "@/contexts/CartContext";
import Header from "@/components/Header";
import "./globals.css";
export const metadata = { title: "StickerFizz BD - Premium Custom Stickers & Phone Cases", description: "Bangladesh-made custom stickers and phone cases" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <Header />
          <main className="container mx-auto px-4 py-8">{children}</main>
        </CartProvider>
      </body>
    </html>
  );
}`,
  'src/app/globals.css': `@import "tailwindcss";
body { @apply bg-gray-50 text-gray-800; }`,
  'src/app/page.tsx': `"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import PriceCalculator from "@/components/PriceCalculator";
import { ChevronLeft, ChevronRight } from "lucide-react";

const slides = [
  { id: 1, title: "STICKER FIZZBD", subtitle: "Premium Custom Stickers & Phone Cases", description: "Bangladesh-made custom prints for anime, gaming, football, F1 and creators.", bgColor: "from-green-600 to-teal-500", buttonText: "Shop Now", buttonLink: "/products" },
  { id: 2, title: "MAKE IT YOUR OWN", subtitle: "Custom Stickers at Tk 13/sq inch", description: "Upload your design – we print and deliver nationwide.", bgColor: "from-purple-600 to-pink-500", buttonText: "Customise Now", buttonLink: "/customise" },
  { id: 3, title: "GOOD VIBES ONLY", subtitle: "Phone Covers for Every Fandom", description: "Anime, Kuromi, F1, gaming – high‑quality protection, sharp artwork.", bgColor: "from-blue-600 to-cyan-500", buttonText: "Explore Covers", buttonLink: "/products" }
];

export default function Home() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  useEffect(() => { const interval = setInterval(() => { setDirection(1); setCurrentIndex((prev) => (prev + 1) % slides.length); }, 3000); return () => clearInterval(interval); }, []);
  const handlePrevious = () => { setDirection(-1); setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length); };
  const handleNext = () => { setDirection(1); setCurrentIndex((prev) => (prev + 1) % slides.length); };
  const variants = { enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%", opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%", opacity: 0 }) };
  return (
    <>
      <div className="relative rounded-2xl overflow-hidden shadow-xl mb-12">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div key={currentIndex} custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.5, ease: "easeInOut" }} className={\`bg-gradient-to-r \${slides[currentIndex].bgColor} text-white p-12 md:p-16\`}>
            <div className="max-w-2xl"><h1 className="text-3xl md:text-5xl font-bold mb-4">{slides[currentIndex].title}</h1><p className="text-xl md:text-2xl mb-2">{slides[currentIndex].subtitle}</p><p className="text-base md:text-lg mb-6 opacity-90">{slides[currentIndex].description}</p><Link href={slides[currentIndex].buttonLink} className="inline-block bg-white text-gray-800 px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition">{slides[currentIndex].buttonText}</Link></div>
          </motion.div>
        </AnimatePresence>
        <button onClick={handlePrevious} className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full backdrop-blur-sm transition"><ChevronLeft className="w-6 h-6" /></button>
        <button onClick={handleNext} className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white p-2 rounded-full backdrop-blur-sm transition"><ChevronRight className="w-6 h-6" /></button>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">{slides.map((_, idx) => <button key={idx} onClick={() => { setDirection(idx > currentIndex ? 1 : -1); setCurrentIndex(idx); }} className={\`w-2 h-2 rounded-full transition-all \${idx === currentIndex ? "bg-white w-6" : "bg-white/50"}\`} />)}</div>
      </div>
      <section className="grid md:grid-cols-2 gap-8 mb-12">
        <div className="bg-white p-6 rounded-lg shadow text-center"><h2 className="text-2xl font-bold mb-2">Tk 13 per square inch</h2><p className="text-gray-600">Example: 3" x 3" = Tk 117</p><p className="text-sm mt-2">✓ COD Available  ✓ Fast Delivery</p></div>
        <div className="bg-white p-6 rounded-lg shadow"><PriceCalculator /></div>
      </section>
      <section><h2 className="text-2xl font-bold mb-6">🔥 Trending Now</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"><div className="border rounded p-4 text-center">Anime Sticker Pack</div><div className="border rounded p-4 text-center">Phone Case - Kuromi</div><div className="border rounded p-4 text-center">F1 Racing Sticker</div><div className="border rounded p-4 text-center">Custom Name Sticker</div></div></section>
    </>
  );
}`,
  // For brevity, I'm including only the most critical pages. You can generate the rest similarly.
  // But to keep this script manageable, I'll add the product pages and checkout pages as they are long but essential.
  'src/app/products/page.tsx': `import ProductCard from "@/components/ProductCard";
const sampleProducts = [
  { id: "1", name: "Naruto Sticker", price: 117, image: "/images/naruto.jpg", slug: "naruto-sticker" },
  { id: "2", name: "Kuromi Phone Case", price: 500, image: "/images/kuromi.jpg", slug: "kuromi-case" }
];
export default function ProductsPage() {
  return <div><h1 className="text-3xl font-bold mb-6">All Products</h1><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{sampleProducts.map(product => <ProductCard key={product.id} {...product} />)}</div></div>;
}`,
  'src/app/products/[slug]/page.tsx': `"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import Image from "next/image";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/utils";
const getProduct = (slug: string) => ({ id: slug, name: slug.replace(/-/g, " "), price: 117, image: "/images/placeholder.jpg", description: "High-quality vinyl sticker, waterproof and durable." });
export default function ProductDetailPage() {
  const { slug } = useParams(); const product = getProduct(slug as string); const { addItem } = useCart(); const [quantity, setQuantity] = useState(1);
  const handleAddToCart = () => { addItem({ id: product.id, name: product.name, price: product.price, quantity, image: product.image }); alert("Added to cart!"); };
  return <div className="grid md:grid-cols-2 gap-8"><div className="relative h-96 w-full"><Image src={product.image} alt={product.name} fill className="object-cover rounded" /></div><div><h1 className="text-3xl font-bold mb-2">{product.name}</h1><p className="text-2xl text-green-600 font-bold mb-4">{formatPrice(product.price)}</p><p className="text-gray-600 mb-4">{product.description}</p><div className="flex items-center gap-4 mb-6"><label className="font-medium">Quantity:</label><input type="number" min={1} value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="border p-2 rounded w-20" /></div><button onClick={handleAddToCart} className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700">Add to Cart</button></div></div>;
}`,
  'src/app/cart/page.tsx': `"use client";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
export default function CartPage() {
  const { items, updateQuantity, removeItem, totalPrice } = useCart();
  if (items.length === 0) return <div className="text-center py-16"><h1 className="text-2xl font-bold mb-4">Your cart is empty</h1><Link href="/products" className="text-green-600 underline">Continue Shopping</Link></div>;
  return <div><h1 className="text-3xl font-bold mb-6">Shopping Cart</h1><div className="grid lg:grid-cols-3 gap-8"><div className="lg:col-span-2 space-y-4">{items.map(item => (<div key={item.id} className="flex gap-4 border-b pb-4">{item.image && <div className="relative w-20 h-20"><Image src={item.image} alt={item.name} fill className="object-cover rounded" /></div>}<div className="flex-1"><h3 className="font-semibold">{item.name}</h3><p className="text-green-600">{formatPrice(item.price)}</p><div className="flex items-center gap-2 mt-2"><input type="number" min={1} value={item.quantity} onChange={e => updateQuantity(item.id, Number(e.target.value))} className="border p-1 rounded w-16" /><button onClick={() => removeItem(item.id)} className="text-red-500 text-sm">Remove</button></div></div><div className="font-semibold">{formatPrice(item.price * item.quantity)}</div></div>))}</div><div className="bg-gray-50 p-6 rounded-lg h-fit"><h2 className="text-xl font-bold mb-4">Order Summary</h2><div className="flex justify-between mb-2"><span>Subtotal</span><span>{formatPrice(totalPrice)}</span></div><div className="flex justify-between mb-4"><span>Shipping</span><span>Calculated at checkout</span></div><div className="border-t pt-4 mb-6"><div className="flex justify-between font-bold text-lg"><span>Total</span><span>{formatPrice(totalPrice)}</span></div></div><Link href="/checkout" className="block bg-green-600 text-white text-center py-3 rounded-lg font-semibold hover:bg-green-700">Proceed to Checkout</Link></div></div></div>;
}`,
  'src/app/checkout/page.tsx': `"use client";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { formatPrice } from "@/lib/utils";
export default function CheckoutPage() {
  const { items, totalPrice } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await fetch("/api/sslcommerz/init", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, totalAmount: totalPrice, cartItems: items.map(i => ({ id: i.id, name: i.name, quantity: i.quantity, price: i.price })) }) });
      const data = await res.json();
      if (data.gatewayUrl) window.location.href = data.gatewayUrl;
      else alert("Payment initiation failed: " + (data.error || "Unknown error"));
    } catch (err) { alert("Something went wrong. Please try again."); } finally { setLoading(false); }
  };
  return <div className="max-w-2xl mx-auto"><h1 className="text-3xl font-bold mb-6">Checkout</h1><div className="bg-gray-50 p-4 rounded mb-6"><h2 className="font-semibold">Order Summary</h2>{items.map(item => (<div key={item.id} className="flex justify-between text-sm"><span>{item.name} x{item.quantity}</span><span>{formatPrice(item.price * item.quantity)}</span></div>))}<div className="border-t mt-2 pt-2 font-bold flex justify-between"><span>Total</span><span>{formatPrice(totalPrice)}</span></div></div><form onSubmit={handleSubmit} className="space-y-4"><div><label className="block font-medium">Full Name</label><input required className="w-full border p-2 rounded" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div><div><label className="block font-medium">Phone Number</label><input required className="w-full border p-2 rounded" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div><div><label className="block font-medium">Delivery Address</label><textarea required rows={3} className="w-full border p-2 rounded" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div><button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold disabled:opacity-50">{loading ? "Processing..." : \`Pay \${formatPrice(totalPrice)}\`}</button></form></div>;
}`,
  'src/app/payment/[status]/page.tsx': `"use client";
import { useEffect } from "react";
import { useSearchParams, useParams } from "next/navigation";
import Link from "next/link";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useCart } from "@/contexts/CartContext";
export default function PaymentResultPage() {
  const params = useParams(); const status = params.status as string;
  const searchParams = useSearchParams(); const orderId = searchParams.get("orderId"); const tranId = searchParams.get("tranId");
  const { clearCart } = useCart();
  useEffect(() => { if (!orderId) return; const firestoreStatus = status === "success" ? "paid" : status === "fail" ? "failed" : "cancelled"; updateDoc(doc(db, "orders", orderId), { status: firestoreStatus, paymentUpdatedAt: new Date().toISOString() }).then(() => { if (status === "success") clearCart(); }).catch(console.error); }, [orderId, status, clearCart]);
  if (status === "success") return <div className="text-center py-16"><h1 className="text-3xl font-bold text-green-600 mb-4">Payment Successful! 🎉</h1><p>Transaction ID: {tranId}</p><Link href="/" className="inline-block mt-6 text-green-600 underline">Back to Home</Link></div>;
  if (status === "fail") return <div className="text-center py-16"><h1 className="text-3xl font-bold text-red-600 mb-4">Payment Failed</h1><Link href="/checkout" className="inline-block mt-6 text-green-600 underline">Retry Checkout</Link></div>;
  return <div className="text-center py-16"><h1 className="text-3xl font-bold text-yellow-600 mb-4">Payment Cancelled</h1><Link href="/checkout" className="inline-block mt-6 text-green-600 underline">Back to Checkout</Link></div>;
}`,
  'src/app/customise/page.tsx': `"use client";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { calculateStickerPrice, formatPrice } from "@/lib/utils";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
export default function CustomisePage() {
  const [width, setWidth] = useState(3); const [height, setHeight] = useState(3); const [quantity, setQuantity] = useState(1); const [artwork, setArtwork] = useState<File | null>(null); const [uploading, setUploading] = useState(false); const { addItem } = useCart();
  const total = calculateStickerPrice(width, height, quantity);
  const handleAddToCart = async () => {
    let artworkUrl = "";
    if (artwork) { setUploading(true); const fileRef = ref(storage, \`artworks/\${Date.now()}_\${artwork.name}\`); await uploadBytes(fileRef, artwork); artworkUrl = await getDownloadURL(fileRef); setUploading(false); }
    addItem({ id: \`custom-\${Date.now()}\`, name: \`Custom Sticker (\${width}"×\${height}")\`, price: total / quantity, quantity, customisation: { width, height, artworkUrl } });
    alert("Added to cart!");
  };
  return <div className="max-w-2xl mx-auto"><h1 className="text-3xl font-bold mb-6">Create Your Custom Sticker</h1><div className="space-y-4 bg-white p-6 rounded shadow"><div><label className="block font-medium">Width (inches)</label><input type="number" min={1} value={width} onChange={e => setWidth(Number(e.target.value))} className="border p-2 rounded w-full" /></div><div><label className="block font-medium">Height (inches)</label><input type="number" min={1} value={height} onChange={e => setHeight(Number(e.target.value))} className="border p-2 rounded w-full" /></div><div><label className="block font-medium">Quantity</label><input type="number" min={1} value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="border p-2 rounded w-full" /></div><div><label className="block font-medium">Upload Artwork (PNG/JPEG)</label><input type="file" accept="image/*" onChange={e => setArtwork(e.target.files?.[0] || null)} /></div><div className="text-center text-xl font-bold">Total: {formatPrice(total)}</div><button onClick={handleAddToCart} disabled={uploading} className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold">{uploading ? "Uploading..." : "Add to Cart"}</button></div></div>;
}`,
  'src/app/admin/page.tsx': `"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, updateDoc, doc } from "firebase/firestore";
import { Order } from "@/types";
import { formatPrice } from "@/lib/utils";
export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { const fetchOrders = async () => { const querySnapshot = await getDocs(collection(db, "orders")); const ordersData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)); setOrders(ordersData.sort((a, b) => b.createdAt.localeCompare(a.createdAt))); setLoading(false); }; fetchOrders(); }, []);
  const updateStatus = async (orderId: string, newStatus: Order["status"]) => { await updateDoc(doc(db, "orders", orderId), { status: newStatus }); setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o)); };
  if (loading) return <div>Loading orders...</div>;
  return <div><h1 className="text-3xl font-bold mb-6">Admin – Orders</h1><div className="overflow-x-auto"><table className="min-w-full bg-white border"><thead><tr className="bg-gray-100"><th className="p-2 border">Order ID</th><th className="p-2 border">Customer</th><th className="p-2 border">Total</th><th className="p-2 border">Status</th><th className="p-2 border">Action</th></tr></thead><tbody>{orders.map(order => (<tr key={order.id}><td className="p-2 border">{order.id.slice(0, 8)}</td><td className="p-2 border">{order.customer.name}<br/>{order.customer.phone}</td><td className="p-2 border">{formatPrice(order.totalAmount)}</td><td className="p-2 border capitalize">{order.status}</td><td className="p-2 border"><select value={order.status} onChange={e => updateStatus(order.id, e.target.value as any)} className="border p-1 rounded"><option value="pending">Pending</option><option value="paid">Paid</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option></select></td></tr>))}</tbody></table></div></div>;
}`,

  // API routes
  'src/app/api/sslcommerz/init/route.ts': `import { NextRequest, NextResponse } from "next/server";
import SSLCommerzPayment from "sslcommerz-lts";
import { db } from "@/lib/firebase";
import { addDoc, collection, updateDoc, doc } from "firebase/firestore";
const storeId = process.env.SSLC_STORE_ID!;
const storePassword = process.env.SSLC_STORE_PASSWORD!;
const isLive = process.env.SSLC_IS_LIVE === "true";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL!;
export async function POST(req: NextRequest) {
  try {
    const body = await req.json(); const { name, phone, address, totalAmount, cartItems } = body;
    const orderData = { customer: { name, phone, address }, items: cartItems, totalAmount, status: "pending", createdAt: new Date().toISOString() };
    const orderRef = await addDoc(collection(db, "orders"), orderData); const orderId = orderRef.id;
    const tranId = \`STICKERFIZZ_\${orderId}_\${Date.now()}\`;
    const data = { total_amount: totalAmount, currency: "BDT", tran_id: tranId, success_url: \`\${siteUrl}/payment/success?orderId=\${orderId}&tranId=\${tranId}\`, fail_url: \`\${siteUrl}/payment/fail?orderId=\${orderId}&tranId=\${tranId}\`, cancel_url: \`\${siteUrl}/payment/cancel?orderId=\${orderId}&tranId=\${tranId}\`, ipn_url: \`\${siteUrl}/api/sslcommerz/ipn\`, shipping_method: "Courier", product_name: "Custom Stickers / Phone Case", product_category: "Custom Merch", product_profile: "physical-goods", cus_name: name, cus_email: \`\${phone}@example.com\`, cus_add1: address, cus_city: "Dhaka", cus_country: "Bangladesh", cus_phone: phone };
    const sslcz = new SSLCommerzPayment(storeId, storePassword, isLive);
    const response = await sslcz.init(data);
    if (response.status === "SUCCESS") { await updateDoc(doc(db, "orders", orderId), { transactionId: tranId }); return NextResponse.json({ gatewayUrl: response.GatewayPageURL }); }
    else { await updateDoc(doc(db, "orders", orderId), { status: "payment_init_failed", error: response.failedreason }); return NextResponse.json({ error: "Payment initiation failed" }, { status: 500 }); }
  } catch (error) { console.error(error); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
}`,
  'src/app/api/sslcommerz/ipn/route.ts': `import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { doc, updateDoc, getDoc } from "firebase/firestore";
export async function POST(req: NextRequest) {
  const formData = await req.formData(); const tranId = formData.get("tran_id") as string; const status = formData.get("status") as string;
  if (!tranId) return NextResponse.json({ error: "No tran_id" }, { status: 400 });
  const orderId = tranId.split("_")[1]; if (!orderId) return NextResponse.json({ error: "Invalid tran_id" }, { status: 400 });
  const orderRef = doc(db, "orders", orderId); const orderSnap = await getDoc(orderRef); if (!orderSnap.exists()) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const newStatus = status === "VALID" ? "paid" : "failed"; await updateDoc(orderRef, { status: newStatus, ipnUpdatedAt: new Date().toISOString() });
  return NextResponse.json({ success: true });
}`,
};

// Create folder structure and files
Object.entries(files).forEach(([filePath, content]) => {
  const fullPath = path.join(projectRoot, filePath);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
});

// Create a placeholder image folder and an empty .gitkeep for images
const imgDir = path.join(projectRoot, 'public/images');
if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true });
fs.writeFileSync(path.join(imgDir, '.gitkeep'), '');

console.log(`✅ Project created at ${projectRoot}`);

// Optional: zip the folder if 'zip' command is available
try {
  execSync(`zip -r ${projectRoot}.zip ${projectRoot}`);
  console.log(`📦 Zipped to ${projectRoot}.zip`);
} catch (e) {
  console.log('⚠️ Could not zip automatically. You can manually zip the folder.');
}