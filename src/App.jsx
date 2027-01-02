import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Menu, Search, X, Sparkles, MessageCircle, Phone, UserRound } from 'lucide-react';
import { products, categories } from './data/products.js';
import ProductCard from './components/ProductCard.jsx';
import ProductDetails from './components/ProductDetails.jsx';
import LaunchWelcome from './components/LaunchWelcome.jsx';
import AnnouncementTicker from './components/AnnouncementTicker.jsx';
import EnquiryDialog from './components/EnquiryDialog.jsx';
import ContactDialog from './components/ContactDialog.jsx';
import OfferPopup from './components/OfferPopup.jsx';
import { supabase } from './lib/supabase.js';
import { productFromDatabase } from './lib/catalog.js';

const AdminPanel = lazy(() => import('./components/AdminPanel.jsx'));

function isPasswordSetupLink() {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const params = new URLSearchParams(window.location.search);
  return ['invite', 'recovery'].includes(hash.get('type') || params.get('type'));
}

export default function App() {
  const [category, setCategory] = useState('All pieces');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showLaunchWelcome, setShowLaunchWelcome] = useState(true);
  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [enquiryStatus, setEnquiryStatus] = useState('');
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState(products);
  const [catalogError, setCatalogError] = useState('');
  const [isAdminRoute, setIsAdminRoute] = useState(window.location.hash === '#admin' || window.location.pathname === '/admin' || isPasswordSetupLink());

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(window.location.hash === '#admin' || window.location.pathname === '/admin' || isPasswordSetupLink());
    const selectCategory = (event) => setCategory(categories.includes(event.detail) ? event.detail : 'All pieces');
    window.addEventListener('lavera-category', selectCategory);
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('lavera-category', selectCategory);
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) setCatalogProducts(data.map(productFromDatabase));
        else {
          setCatalogError('The live catalog could not be reached. Showing the preview products for now.');
          console.error('Could not load the Supabase catalog:', error?.message);
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.getElementById('initial-loader')?.remove();
  }, []);

  const finishLaunch = useCallback(() => {
    setShowLaunchWelcome(false);
    window.requestAnimationFrame(() => {
      document.getElementById('collection')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    });
  }, []);

  const prepareProductEnquiry = useCallback((product) => {
    setEnquiryStatus('');
    setEnquiryProduct(product);
  }, []);
  const closeEnquiry = useCallback(() => setEnquiryProduct(null), []);
  const openContact = () => { setMenuOpen(false); setEnquiryStatus(''); setContactOpen(true); };
  const closeProduct = useCallback(() => setSelectedProduct(null), []);

  const openProductDetails = useCallback((product) => {
    setSelectedProduct(product);
    if (!supabase) return;

    const sessionKey = `lavera-product-view:${product.id}`;
    try {
      if (window.sessionStorage.getItem(sessionKey)) return;
      window.sessionStorage.setItem(sessionKey, 'counted');
    } catch {
      // Continue without browser-side de-duplication when storage is unavailable.
    }
    supabase.rpc('record_product_view', { p_product_id: product.id })
      .then(({ error }) => { if (error) console.warn('Could not record this product view:', error.message); });
  }, []);

  const submitEnquiry = async (event) => {
    event.preventDefault();
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
    setIsSubmittingEnquiry(true);
    setEnquiryStatus('');
    const form = event.currentTarget;
    try {
      const values = Object.fromEntries(new FormData(form).entries());
      const enquiry = {
        name: values.name,
        category: contactOpen ? values.category : enquiryProduct.category,
        reference: contactOpen ? 'GENERAL' : enquiryProduct.id,
        productName: contactOpen ? '' : enquiryProduct.name,
        price: contactOpen ? '' : String(enquiryProduct.price ?? ''),
        material: contactOpen ? '' : enquiryProduct.material || '',
        finish: contactOpen ? '' : enquiryProduct.finish || '',
        phone: values.phone,
        message: values.message || '',
        priority: contactOpen ? values.priority : 'normal',
      };
      let savedToInbox = false;
      if (supabase) {
        const { error } = await supabase.from('enquiries').insert({
          name: values.name,
          category: contactOpen ? values.category : enquiryProduct.category,
          product_reference: contactOpen ? 'GENERAL' : enquiryProduct.id,
          product_name: contactOpen ? '' : enquiryProduct.name,
          email: '',
          phone: values.phone,
          message: values.message || '',
          ...(contactOpen ? { priority: values.priority } : {}),
        });
        if (error) throw new Error(`Could not save enquiry: ${error.message}`);
        savedToInbox = true;
      }

      let emailSent = false;
      let emailError = '';
      try {
        const response = await fetch('/.netlify/functions/send-enquiry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(enquiry),
        });
        const result = await response.json().catch(() => null);
        emailSent = response.ok && result?.sent === true;
        if (!emailSent) emailError = 'Email delivery is temporarily unavailable.';
      } catch {
        emailError = 'Email delivery is temporarily unavailable.';
      }
      if (!emailSent && accessKey && accessKey !== 'replace_with_your_web3forms_access_key') {
        try {
          const response = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              ...values, category: contactOpen ? values.category : enquiryProduct.category, 'product-reference': contactOpen ? 'GENERAL' : enquiryProduct.id, product_name: contactOpen ? '' : enquiryProduct.name,
              access_key: accessKey,
              subject: contactOpen ? 'Lavéra contact request' : `Lavéra product enquiry — ${enquiryProduct.id}`,
              from_name: 'Lavéra website',
            }),
          });
          const result = await response.json();
          if (!response.ok || !result.success) throw new Error(result.message || 'Email could not be sent');
          emailSent = true;
        } catch (error) {
          emailError = error.message;
        }
      }
      if (!savedToInbox && !emailSent) throw new Error(emailError || 'Could not send your enquiry. Please try again.');
      form.reset();
      setEnquiryStatus('sent');
    } catch (error) {
      setEnquiryStatus(error.message || 'We could not send that just now. Please try again in a moment.');
    } finally {
      setIsSubmittingEnquiry(false);
    }
  };
//sm tech private limited
  const filteredProducts = useMemo(() => catalogProducts.filter((product) => {
    const inCategory = category === 'All pieces' || product.category === category;
    const text = `${product.name} ${product.category} ${product.material}`.toLowerCase();
    return inCategory && text.includes(query.toLowerCase());
  }), [catalogProducts, category, query]);

  if (isAdminRoute) return <Suspense fallback={<div className="admin-loading">Opening the owner studio…</div>}><AdminPanel /></Suspense>;

  return (
    <>
      {showLaunchWelcome && <LaunchWelcome onFinish={finishLaunch} />}
      <AnnouncementTicker />
      <header className="site-header">
        <button className="icon-button menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X /> : <Menu />}</button>
        <a className="wordmark" href="#home" aria-label="Lavéra home">Lavéra<span>✦</span></a>
        <nav className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`}>
          <a href="#collection" onClick={() => setMenuOpen(false)}>The collection</a>
          <a href="#story" onClick={() => setMenuOpen(false)}>Our story</a>
          <a href="#care" onClick={() => setMenuOpen(false)}>Care guide</a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
          <button className="mobile-contact-action" type="button" onClick={openContact}>Get in touch</button>
        </nav>
        <div className="header-actions">
          <button className="icon-button search-toggle" aria-label="Search pieces" onClick={() => setSearchOpen(!searchOpen)}>{searchOpen ? <X /> : <Search />}</button>
          <button className="header-contact" type="button" onClick={openContact}>Get in touch <ArrowRight size={15} /></button>
        </div>
      </header>
      {searchOpen && <div className="search-panel"><Search size={17} /><input autoFocus placeholder="Search the collection…" value={query} onChange={(e) => setQuery(e.target.value)} /><button className="text-button" onClick={() => { setQuery(''); setSearchOpen(false); }}>Close</button></div>}

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> THE LAVÉRA EDIT</p>
            <h1>Shine in<br /><em>your own</em><br />way.</h1>
            <p className="hero-description">Little treasures, lasting feelings. Discover jewellery made to bring a touch of elegance to the everyday.</p>
            <a className="button button--gold" href="#collection">Explore the collection <ArrowRight size={16} /></a>
            <a className="hero-scroll" href="#collection"><span>SCROLL TO DISCOVER</span><ArrowDown size={14} /></a>
          </div>
          <div className="hero-art" aria-label="Lavéra brand emblem">
            <div className="hero-art__frame"><img src="/images/laveralogo.jpeg" alt="Lavéra — shine with elegance" /></div>
            <div className="hero-art__caption"><span>THE ART OF THE LITTLE THINGS</span><span>01 — 04</span></div>
            <span className="hero-art__sparkle sparkle-one">✦</span><span className="hero-art__sparkle sparkle-two">✧</span>
          </div>
          <div className="hero-index">01 <span>/</span> 04</div>
        </section>

        <section className="intro-strip" id="story">
          <span className="intro-strip__mark">L</span>
          <p>For the moments you keep.<br /><em>And the ones you make.</em></p>
          <div className="intro-strip__right"><Sparkles size={17} /><span>Thoughtful style, everyday beauty</span></div>
        </section>

        <section className="category-discovery section-wrap" aria-labelledby="category-title">
          <div className="discovery-heading"><p className="eyebrow">A LITTLE SOMETHING FOR EVERY YOU</p><h2 id="category-title">Find your kind of <em>shine</em></h2></div>
          <div className="category-cards">
            {[
              { name: 'Earrings', note: 'A little light around the face', number: '01' },
              { name: 'Necklaces', note: 'The finishing touch, close to heart', number: '02' },
              { name: 'Rings', note: 'Small details, lovely gestures', number: '03' },
              { name: 'Bracelets', note: 'A golden detail in motion', number: '04' },
            ].map((item) => <button className="category-card" key={item.name} onClick={() => { setCategory(item.name); document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }); }}>
              <span className="category-card__number">{item.number}</span><span className="category-card__title">{item.name}</span><span className="category-card__note">{item.note}</span><span className="category-card__arrow"><ArrowRight size={16} /></span>
            </button>)}
          </div>
        </section>

        <section className="collection section-wrap" id="collection">
          <div className="section-heading">
            <div><p className="eyebrow">CURATED FOR YOU</p><h2>Discover <em>the collection</em></h2></div>
            <p className="section-heading__aside">A little something to make<br />every day feel special.</p>
          </div>
          <div className="collection-toolbar">
            <div className="category-tabs" role="tablist" aria-label="Filter products by category">
              {categories.map((item) => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'category-tab category-tab--active' : 'category-tab'} onClick={() => setCategory(item)}>{item}</button>)}
            </div>
            <span className="product-count">{filteredProducts.length} PIECES</span>
          </div>
          {catalogError && <p className="catalog-connection-note" role="status">{catalogError}</p>}
          
          {filteredProducts.length ? <div className="product-grid">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={openProductDetails} />)}</div> : <div className="empty-state">No pieces found. Try another search or category.</div>}
          <div className="collection-footnote"><span>✦</span> Each piece is a small celebration of you.</div>
        </section>

        <section className="care-section" id="care">
          <div className="care-inner">
            <div className="care-copy"><p className="eyebrow">THE LITTLE THINGS MATTER</p><h2>A little care<br />goes a <em>long way.</em></h2><p>Keep your favourite pieces looking their best with a few simple habits. For material-specific guidance, check the care notes on each product.</p><a href="#collection" className="care-link">Browse the pieces <ArrowRight size={15} /></a></div>
            <div className="care-tips">
              <article><span>01</span><div><h3>Last on, first off</h3><p>Put jewellery on after perfume, lotion and hair products. Take it off before showering, swimming or exercise.</p></div></article>
              <article><span>02</span><div><h3>A gentle clean</h3><p>After wearing, wipe gently with a soft, dry cloth. Follow the specific care instructions listed with each piece.</p></div></article>
              <article><span>03</span><div><h3>A place of its own</h3><p>Store pieces dry and separately to help prevent tangles and scratches.</p></div></article>
            </div>
          </div>
        </section>

        <section className="brand-note">
          <div className="brand-note__ornament">✳</div><p>Adornment is the art of<br /><em>feeling like yourself.</em></p><span>LAVÉRA — SHINE WITH ELEGANCE</span>
        </section>

        <section className="contact-note" id="contact">
          <div className="contact-note__inner">
            <div className="contact-note__intro"><p className="eyebrow">LAVÉRA · CUSTOMER CARE</p><h2>Let’s get in <em>touch.</em></h2><p>Questions about a piece or looking for a little guidance? Send us a note and we’ll be happy to help.</p><button className="button button--gold" type="button" onClick={openContact}>Send a message <ArrowRight size={16} /></button></div>
            <div className="contact-note__details">
              <div><UserRound size={19} /><span><small>BUSINESS OWNER</small><strong>Lavanya Priya M</strong></span></div>
              <a href="tel:+917867058517"><Phone size={19} /><span><small>PHONE</small><strong>+91 78670 58517</strong></span></a>
              <a href="https://wa.me/917867058517" target="_blank" rel="noreferrer"><MessageCircle size={19} /><span><small>WHATSAPP</small><strong>Message Lavéra</strong></span></a>
              <a href="https://www.instagram.com/lavera_25/" target="_blank" rel="noreferrer"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg><span><small>INSTAGRAM</small><strong>@lavera_25</strong></span></a>
              <a href="mailto:lavanyamahesh2525@gmail.com"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m3 6 9 7 9-7" /></svg><span><small>EMAIL</small><strong>lavanyamahesh2525@gmail.com</strong></span></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand"><a className="wordmark wordmark--footer" href="#home">Lavéra<span>✦</span></a><p>Shine with elegance.</p></div>
        <div className="footer-contact"><span>HAVE A QUESTION ABOUT A PIECE?</span><a href="#collection">Explore the collection <ArrowRight size={15} /></a></div>
        <a className="social-link" href="#contact" aria-label="Contact Lavéra"><Sparkles size={19} /></a>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Lavéra. All rights reserved.</span><a href="#admin">Owner login</a><span>Made with a little sparkle <span className="gold-text">✦</span></span></div>
      </footer>
      <ProductDetails product={selectedProduct} onClose={closeProduct} onEnquire={prepareProductEnquiry} />
      <EnquiryDialog key={enquiryProduct?.id} product={enquiryProduct} onClose={closeEnquiry} onSubmit={submitEnquiry} sending={isSubmittingEnquiry} status={enquiryStatus} />
      {contactOpen && <ContactDialog categories={categories.filter((item) => item !== 'All pieces')} onClose={() => setContactOpen(false)} onSubmit={submitEnquiry} sending={isSubmittingEnquiry} status={enquiryStatus} />}
      <OfferPopup />
    </>
  );
}
