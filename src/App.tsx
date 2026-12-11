import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { DEFAULT_PRODUCTS, DEFAULT_TESTIMONIALS } from './data/defaults.ts';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './firebase.ts';
import type { Product, Testimonial } from './types.ts';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { ServicesCatalog } from './components/ServicesCatalog.tsx';
import { QuickQuoteSection } from './components/QuickQuoteSection.tsx';
import { OrderTrackingSection } from './components/OrderTrackingSection.tsx';
import { TestimonialsSection } from './components/TestimonialsSection.tsx';
import { AboutAndContactSection } from './components/AboutAndContactSection.tsx';
import { ChatbotWidget } from './components/ChatbotWidget.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';

export default function App() {
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(DEFAULT_TESTIMONIALS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedQuoteProductId, setSelectedQuoteProductId] = useState(DEFAULT_PRODUCTS[0].id);
  const [activeTrackingCode, setActiveTrackingCode] = useState('');

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadPublicCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [prodSnap, testSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), where('active', '==', true), limit(50))),
        getDocs(query(collection(db, 'testimonials'), where('featured', '==', true), limit(20))),
      ]);

      if (!prodSnap.empty) {
        const fetchedProducts: Product[] = prodSnap.docs.map((d) => ({
          ...(d.data() as Omit<Product, 'id'>),
          id: d.id,
        }));
        setProducts(fetchedProducts);
        setSelectedQuoteProductId((prev) =>
          fetchedProducts.some((p) => p.id === prev) ? prev : fetchedProducts[0].id,
        );
      } else {
        setProducts(DEFAULT_PRODUCTS);
      }

      if (!testSnap.empty) {
        const fetchedTestimonials: Testimonial[] = testSnap.docs.map((d) => ({
          ...(d.data() as Omit<Testimonial, 'id'>),
          id: d.id,
        }));
        setTestimonials(fetchedTestimonials);
      } else {
        setTestimonials(DEFAULT_TESTIMONIALS);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'products/testimonials');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicCatalog();
  }, [loadPublicCatalog]);

  const scrollToSection = (sectionId: string) => {
    if (view !== 'store') {
      setView('store');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectForQuote = (product: Product) => {
    setSelectedQuoteProductId(product.id);
    scrollToSection('orcamento');
  };

  const handleOrderCreated = (trackingCode: string) => {
    setActiveTrackingCode(trackingCode);
    scrollToSection('rastrear');
  };

  if (view === 'admin') {
    return (
      <AdminDashboard
        user={user}
        authReady={authReady}
        products={products}
        onRefreshPublicCatalog={loadPublicCatalog}
        onBackToStore={() => setView('store')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar onOpenAdmin={() => setView('admin')} onJumpToSection={scrollToSection} />
      <main className="flex-1">
        <HeroSection onJumpToSection={scrollToSection} />
        <ServicesCatalog
          products={products}
          loading={loadingCatalog}
          onSelectForQuote={handleSelectForQuote}
        />
        <QuickQuoteSection
          products={products}
          selectedProductId={selectedQuoteProductId}
          onSelectProductId={setSelectedQuoteProductId}
          onOrderCreated={handleOrderCreated}
        />
        <OrderTrackingSection externalTrackingCode={activeTrackingCode} />
        <TestimonialsSection testimonials={testimonials} />
        <AboutAndContactSection onOpenAdmin={() => setView('admin')} />
      </main>
      <ChatbotWidget products={products} />
    </div>
  );
}
