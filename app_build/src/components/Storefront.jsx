import React, { useState } from 'react';
import { ShoppingBag, Eye, X, ArrowRight, Heart } from 'lucide-react';

const PRODUCTS = [
  {
    id: 1,
    name: 'Quantum Smart Glasses',
    category: 'Wearables',
    price: 299.99,
    description: 'Immersive AR display with adaptive tinting, gesture control, and spatial sound. Live your life in the future.',
    tag: 'Popular',
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 2,
    name: 'Bending Spoon Replica',
    category: 'Decor',
    price: 45.00,
    description: 'A finely crafted pewter spoon. Disclaimer: The spoon does not bend on its own. You must realize the truth.',
    tag: 'Limited',
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 3,
    name: 'Cyberdyne Neural CPU',
    category: 'Tech',
    price: 1249.99,
    description: 'A detailed replica of the microprocessor that changed the world. Strictly for demonstration purposes.',
    tag: 'High Tech',
    image: 'https://images.unsplash.com/photo-1591453089816-0fbb971b454c?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 4,
    name: 'Gravity Boot Pro',
    category: 'Wearables',
    price: 599.00,
    description: 'Simulates low gravity environments. Walk on air, leap over obstacles, and glide smoothly on any terrain.',
    tag: 'New',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 5,
    name: 'Holographic Ambient Lamp',
    category: 'Decor',
    price: 180.00,
    description: 'Projects stunning 3D cosmic scenes and relaxing geometric light formations in any room. Fully programmable.',
    tag: 'Sale',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 6,
    name: 'Antigravity Orgone Pyramid',
    category: 'Decor',
    price: 95.00,
    description: 'Handcrafted resonance crystals set in organic resin to stabilize surrounding EM fields and promote focus.',
    tag: 'Niche',
    image: 'https://images.unsplash.com/photo-1515586000433-45f3674e8f3f?auto=format&fit=crop&q=80&w=400'
  }
];

export default function Storefront({ onPageView }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [cartCount, setCartCount] = useState(0);

  const categories = ['All', 'Wearables', 'Decor', 'Tech'];

  const filteredProducts = activeCategory === 'All'
    ? PRODUCTS
    : PRODUCTS.filter(p => p.category === activeCategory);

  const handleProductClick = (product) => {
    setSelectedProduct(product);
    onPageView(`Viewing Product: ${product.name}`);
  };

  const handleCloseModal = () => {
    setSelectedProduct(null);
    onPageView('Boutique Storefront');
  };

  const handleAddToCart = (e, product) => {
    e.stopPropagation();
    setCartCount(prev => prev + 1);
    onPageView(`Added to Cart: ${product.name}`);
    setTimeout(() => {
      // Revert page status back to viewing product after 3s
      onPageView(selectedProduct ? `Viewing Product: ${selectedProduct.name}` : 'Boutique Storefront');
    }, 3000);
  };

  return (
    <div className="storefront-layout">
      {/* Store Header / Nav Mockup */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', letterSpacing: '-0.03em' }}>
            NEXUS <span style={{ color: 'var(--color-primary)' }}>BOUTIQUE</span>
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Premium Futuristic Concept Store</p>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--color-success)' }}></span>
            Support Online
          </span>
          <div style={{ position: 'relative', cursor: 'pointer' }}>
            <ShoppingBag size={22} className="text-secondary" />
            {cartCount > 0 && (
              <span style={{
                position: 'absolute',
                top: -6,
                right: -6,
                background: 'var(--color-accent)',
                color: 'white',
                fontSize: 10,
                fontWeight: 700,
                width: 16,
                height: 16,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {cartCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="store-hero">
        <span className="store-active-badge">🚀 New Arrivals Just Landed</span>
        <h1>Curating the Future.</h1>
        <p>Explore our limited edition high-tech products and handpicked design elements. Made for the next generation of builders.</p>
      </div>

      {/* Category Filters */}
      <div className="store-filters">
        {categories.map(cat => (
          <button
            key={cat}
            className={`filter-chip ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => {
              setActiveCategory(cat);
              onPageView(`Browsing Category: ${cat}`);
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      <div className="product-grid">
        {filteredProducts.map(product => (
          <div key={product.id} className="product-card" onClick={() => handleProductClick(product)}>
            <div className="product-img-wrapper">
              <img src={product.image} alt={product.name} className="product-img" />
              <span className="product-tag">{product.tag}</span>
            </div>
            <div className="product-info">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                <h3>{product.name}</h3>
                <span className="product-price">${product.price.toFixed(2)}</span>
              </div>
              <p>{product.description}</p>
              <div className="product-footer">
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{product.category}</span>
                <button
                  className="add-cart-btn"
                  onClick={(e) => handleAddToCart(e, product)}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="product-detail-modal" onClick={handleCloseModal}>
          <div className="product-detail-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={handleCloseModal}>
              <X size={18} />
            </button>
            <div className="detail-img-col">
              <img src={selectedProduct.image} alt={selectedProduct.name} />
            </div>
            <div className="detail-info-col">
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'block' }}>
                {selectedProduct.category}
              </span>
              <h2>{selectedProduct.name}</h2>
              <div className="price">${selectedProduct.price.toFixed(2)}</div>
              <p>{selectedProduct.description}</p>
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
                <button
                  style={{
                    flexGrow: 1,
                    background: 'var(--color-primary)',
                    border: 'none',
                    color: 'white',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                  onClick={(e) => handleAddToCart(e, selectedProduct)}
                >
                  <ShoppingBag size={18} />
                  Add to Shopping Bag
                </button>
                <button
                  style={{
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'white',
                    width: '52px',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <Heart size={18} />
                </button>
              </div>

              <div style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Need help with this item? Click the chat launcher in the bottom right corner to speak directly with an expert!
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
