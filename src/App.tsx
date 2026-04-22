import { useEffect, useState, useRef } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Menu, X } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import './index.css';

// ─── DATA ─────────────────────────────────────────────────────────────────────

const DOMAINS = [
  {
    icon: '🧠',
    name: 'AI / ML',
    roles: 'Product Discovery · Research · Strategy',
  },
  {
    icon: '📦',
    name: 'Product',
    roles: 'Lean PM · UX Flow · Prototype Dev',
  },
  {
    icon: '📣',
    name: 'Marketing & Brand',
    roles: 'Brand Narrative · Messaging · Go-to-Market',
  },
  {
    icon: '📊',
    name: 'Business Strategy',
    roles: 'Market Entry · Feasibility · Ops',
  },
  {
    icon: '🎨',
    name: 'Design',
    roles: 'Visual Storytelling · UX · Identity',
  },
  {
    icon: '⚙️',
    name: 'Operations',
    roles: 'Process Design · Systems · Coordination',
  },
];

const VENTURE_IDEAS = [
  { title: "What if houseplants were paired with mini-CO₂ sensors to prove impact?", category: "Carbon Capture & Utilization" },
  { title: "What if office printers sequestered CO₂ into recyclable ink?", category: "Carbon Capture & Utilization" },
  { title: "What if rooftops rented carbon credits to nearby factories?", category: "Carbon Capture & Utilization" },
  { title: "What if cafés 3D-printed custom-texture chicken for seniors?", category: "Alt-Protein & Cellular Ag" },
  { title: "What if pet food subscriptions used cultured meat waste streams?", category: "Alt-Protein & Cellular Ag" },
  { title: "What if school lunches swapped one dish a week for micro-algae nuggets?", category: "Alt-Protein & Cellular Ag" },
  { title: "What if steak “doneness” sliders let diners pick fat-marbling levels?", category: "Alt-Protein & Cellular Ag" },
  { title: "What if lab dairy produced region-specific terroir cheeses?", category: "Alt-Protein & Cellular Ag" },
  { title: "What if scooters self-reported potholes to city repair bots?", category: "e-Micromobility" },
  { title: "What if helmets unlocked rides only after selfie fit-check pass?", category: "e-Micromobility" },
  { title: "What if e-bikes drained slower when riders chose eco routes?", category: "e-Micromobility" },
  { title: "What if sidewalks flashed LED lanes for slow walkers vs fast boarders?", category: "e-Micromobility" },
  { title: "What if collars translated dog cough patterns to vet alerts?", category: "Smart Pet Health" },
  { title: "What if cat litter boxes sent hydration stats to owners?", category: "Smart Pet Health" },
  { title: "What if fish tanks balanced pH automatically via micro-dosing robots?", category: "Smart Pet Health" },
  { title: "What if pet-cams used facial recognition to detect pain grimaces?", category: "Smart Pet Health" },
  { title: "What if bird perches tracked beak strength for early illness?", category: "Smart Pet Health" },
  { title: "What if smart contracts unlocked inheritance automatically?", category: "Decentralized Finance" },
  { title: "What if VR treated specialized phobias via micro-exposures?", category: "Digital Therapeutics" },
  { title: "What if haptic gloves allowed remote surgical practice?", category: "MedTech" },
  { title: "What if kinetic tiles powered subway station lighting?", category: "Clean Energy" },
  { title: "What if personal AI optimized diets for gut microbes?", category: "Health & Wellness" },
  { title: "What if shipping containers housed automated emergency ICUs?", category: "Infrastructure" },
  { title: "What if low-frequency soundwaves extinguished contained fires?", category: "Safety Tech" },
  { title: "What if drones mapped urban heat islands in real-time?", category: "Smart Cities" }
];

const STEPS = [
  {
    num: '01',
    title: 'Apply',
    desc: 'Submit your application in under 5 minutes. No resume parsing, no essays.',
    tag: 'Entry Point',
  },
  {
    num: '02',
    title: 'Choose Domain',
    desc: 'Pick from 6 high-stakes domains. Your interest determines your venture ideas.',
    tag: 'Specialization',
  },
  {
    num: '03',
    title: 'Work on Real Problems',
    desc: 'Dive into live venture ideas used by actual startups inside the caarya ecosystem.',
    tag: 'Execution',
  },
  {
    num: '04',
    title: 'Earn Experience',
    desc: 'Walk away with real work artifacts. Experienced candidates qualify for stipends.',
    tag: 'Outcome',
  },
];

const MARQUEE_ITEMS = [
  'Real Venture Ideas', 'Domain-Based', 'Stipends Available', 'Enterprise Work',
  'No Fluff', 'Summer 2026', 'Real Venture Ideas', 'Domain-Based', 'Stipends Available',
  'Enterprise Work', 'No Fluff', 'Summer 2026',
];

// ─── FIREBASE SETUP ───────────────────────────────────────────────────────────

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize only if config exists to prevent crashing before setup
const app = firebaseConfig.projectId ? initializeApp(firebaseConfig) : null;
const db = app ? getFirestore(app) : null;

// ─── HOOKS ────────────────────────────────────────────────────────────────────

function useScrolled(threshold = 50) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > threshold);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, [threshold]);
  return scrolled;
}

function useFadeUp(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('visible'); obs.unobserve(el); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);
}

/** Mobile layout breakpoint — matches venture list “preview” behavior */
const MOBILE_VENTURE_MQ = '(max-width: 767px)';
const MOBILE_VENTURE_PREVIEW_COUNT = 4;

function useMatchMedia(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

// ─── COMPONENTS ───────────────────────────────────────────────────────────────

function Header() {
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className={`header${scrolled ? ' scrolled' : ''}`}>
      <div className="container">
        <div className="header-inner">
          <a href="/" className="logo" onClick={closeMenu}>
            <div className="logo-icon">
              <div className="logo-inner">
                <div className="logo-triangle" />
              </div>
            </div>
            <span className="logo-text">caarya</span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            <a href="#domains" className="nav-link">Domains</a>
            <a href="#venture-ideas" className="nav-link">Venture Ideas</a>
            <a href="#how-it-works" className="nav-link">How it Works</a>
            <a href="#apply" className="btn-primary nav-apply">
              Apply Now <ArrowRight size={15} aria-hidden />
            </a>
          </nav>
          <button
            type="button"
            className="nav-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
          </button>
        </div>
      </div>
      <div
        id="mobile-nav"
        className={`mobile-nav-backdrop${menuOpen ? ' open' : ''}`}
        aria-hidden={!menuOpen}
        onClick={closeMenu}
      />
      <div className={`mobile-nav-panel${menuOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Menu">
        <nav className="mobile-nav-links" onClick={closeMenu}>
          <a href="#domains" className="mobile-nav-link">Domains</a>
          <a href="#venture-ideas" className="mobile-nav-link">Venture Ideas</a>
          <a href="#how-it-works" className="mobile-nav-link">How it Works</a>
          <a href="#apply" className="btn-primary mobile-nav-apply">
            Apply Now <ArrowRight size={16} aria-hidden />
          </a>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero">
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div className="hero-eyebrow">
          <div className="hero-eyebrow-dot" />
          <span className="hero-eyebrow-text">Summer Internship 2026</span>
        </div>

        <h1 className="hero-headline">
          Summer Internship<br />
          by <span className="accent">caarya.</span>
        </h1>

        <p className="hero-sub">
          Pick a domain. Work on 25+ real venture ideas.<br />
          Build what actually matters.
        </p>

        <div className="hero-ctas">
          <a href="#apply" className="btn-primary" style={{ padding: '0.85rem 2rem', fontSize: '0.95rem' }}>
            Apply Now <ArrowRight size={16} />
          </a>
          <a href="#domains" className="btn-outline" style={{ padding: '0.85rem 2rem', fontSize: '0.95rem' }}>
            Explore Domains
          </a>
        </div>

        <div className="hero-stats">
          <div>
            <div className="stat-num">25+</div>
            <div className="stat-label">Venture Ideas</div>
          </div>
          <div>
            <div className="stat-num">6</div>
            <div className="stat-label">Domains</div>
          </div>
          <div>
            <div className="stat-num">Real</div>
            <div className="stat-label">Venture Work, Not Theory</div>
          </div>
          <div>
            <div className="stat-num">₹</div>
            <div className="stat-label">Experience Stipends</div>
          </div>
        </div>
      </div>

      {/* Concentric rings — size from CSS for viewport fit */}
      <div className="hero-rings" aria-hidden>
        <div className="hero-rings-inner">
          <div className="ring ring-1" />
          <div className="ring ring-2" />
          <div className="ring ring-3" />
          <div className="ring-center" />
        </div>
      </div>
    </section>
  );
}

function MarqueeStrip() {
  return (
    <div className="marquee-strip">
      <div className="marquee-track">
        {MARQUEE_ITEMS.map((item, i) => (
          <div key={i} className="marquee-item">
            <span className="marquee-sep" />
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function DomainsSection() {
  const ref = useRef<HTMLDivElement>(null);
  useFadeUp(ref);
  return (
    <section className="section" id="domains">
      <div className="container">
        <div ref={ref} className="fade-up">
          <div className="section-eyebrow">
            <div className="section-eyebrow-line" />
            <span className="section-eyebrow-text">Pick Your Domain</span>
          </div>
          <h2 className="section-title">
            Specialize.<br />Don't just participate.
          </h2>
          <p className="section-description">
            Every domain maps to real ventures. You don't shadow someone — you work on actual venture ideas live inside the caarya ecosystem.
          </p>
        </div>

        <div className="domains-grid">
          {DOMAINS.map((d, i) => (
            <div key={i} className="domain-card">
              <div className="domain-icon-wrap">
                <span className="domain-icon">{d.icon}</span>
              </div>
              <div className="domain-name">{d.name}</div>
              <div className="domain-roles">{d.roles}</div>
              <div className="domain-arrow">
                <ArrowUpRight size={16} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function VentureIdeasSection() {
  const ref = useRef<HTMLDivElement>(null);
  useFadeUp(ref);

  const isMobileVentureList = useMatchMedia(MOBILE_VENTURE_MQ);
  const [venturesExpanded, setVenturesExpanded] = useState(false);

  useEffect(() => {
    if (!isMobileVentureList) setVenturesExpanded(false);
  }, [isMobileVentureList]);

  const categories = Array.from(new Set(VENTURE_IDEAS.map(idea => idea.category)));

  const showMobilePreview =
    isMobileVentureList && !venturesExpanded && VENTURE_IDEAS.length > MOBILE_VENTURE_PREVIEW_COUNT;
  const displayedIdeas = showMobilePreview
    ? VENTURE_IDEAS.slice(0, MOBILE_VENTURE_PREVIEW_COUNT)
    : VENTURE_IDEAS;
  const showVentureToggle =
    isMobileVentureList && VENTURE_IDEAS.length > MOBILE_VENTURE_PREVIEW_COUNT;

  return (
    <section className="section" id="venture-ideas" style={{ paddingTop: '0', borderTop: '1px solid var(--color-border)' }}>
      <div className="container">
        <div className="case-studies-layout">
          <div ref={ref} className="fade-up venture-intro-sticky">
            <div className="section-eyebrow">
              <div className="section-eyebrow-line" />
              <span className="section-eyebrow-text">25+ Venture Ideas</span>
            </div>
            <h2 className="section-title">
              Solve real<br />problems.
            </h2>
            <p className="section-description" style={{ marginBottom: '2rem' }}>
              Not a simulation. Not a textbook exercise. Every venture idea is drawn from a live challenge inside the caarya ecosystem.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Explore Categories</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {categories.slice(0, 5).map(cat => (
                  <span key={cat} className="category-pill">{cat}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="case-studies-list-wrap">
            <div className="case-studies-list">
              {displayedIdeas.map((idea, i) => (
                <div key={`${idea.title}-${i}`} className="case-item">
                  <div>
                    <div className="case-item-title">{idea.title}</div>
                  </div>
                  <div className="case-item-badges">
                    <span className="category-tag">{idea.category}</span>
                  </div>
                </div>
              ))}
            </div>
            {showVentureToggle && (
              <button
                type="button"
                className="venture-list-toggle"
                aria-expanded={venturesExpanded}
                onClick={() => setVenturesExpanded((v) => !v)}
              >
                {venturesExpanded ? 'View less' : 'View more'}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function PaidSection() {
  const ref = useRef<HTMLDivElement>(null);
  useFadeUp(ref);
  return (
    <section className="paid-section">
      <div className="container">
        <div ref={ref} className="fade-up experience-card">
          <div className="experience-content">
            <div className="section-eyebrow" style={{ marginBottom: '1.5rem' }}>
              <div className="section-eyebrow-line" style={{ backgroundColor: 'var(--color-root-red)', opacity: 0.5 }} />
              <span className="section-eyebrow-text">We Value Experience</span>
            </div>
            <h2 className="experience-headline">
              Not an entry-level student?<br />
              <span style={{ color: 'var(--color-root-red)' }}>Let's talk stipends.</span>
            </h2>
            <p className="experience-description">
              If you’ve already shipped a product, built a venture, or led a team, you shouldn’t be working for free. We actively seek experienced candidates for performance-based paid tracks.
            </p>
            <div className="experience-checklist">
              {[
                'Merit-based compensation',
                'Evaluated on past work artifacts',
                'Ownership over final deliverables',
              ].map((pt, i) => (
                <div key={i} className="experience-check-item">
                  <CheckCircle2 size={18} color="var(--color-root-red)" strokeWidth={2} />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="experience-action">
            <a href="#apply" className="btn-primary">
              Apply as Experienced <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  useFadeUp(ref);
  return (
    <section className="section" id="how-it-works">
      <div className="container">
        <div ref={ref} className="fade-up">
          <div className="section-eyebrow">
            <div className="section-eyebrow-line" />
            <span className="section-eyebrow-text">Process</span>
          </div>
          <h2 className="section-title">How it works.</h2>
          <p className="section-description">
            Simple to enter. High on output. You'll know exactly where you stand from day one.
          </p>
        </div>

        <div className="how-steps">
          {STEPS.map((s, i) => (
            <div key={i} className="step-item">
              {i < STEPS.length - 1 && <div className="step-arrow" />}
              <div className="step-num">{s.num}</div>
              <div className="step-title">{s.title}</div>
              <div className="step-desc">{s.desc}</div>
              <div className="step-tag">{s.tag}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ApplicationForm() {
  const [form, setForm] = useState({
    name: '', email: '', phone: '', college: '', domain: '', experience: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useFadeUp(ref);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    if (db) {
      try {
        await addDoc(collection(db, 'applications'), {
          ...form,
          submittedAt: serverTimestamp()
        });
        setSubmitted(true);
      } catch (error) {
        console.error("Error submitting form: ", error);
        alert("There was an error submitting your application. Please try again.");
      }
    } else {
      // Fallback if Firebase is not yet configured
      console.warn("Firebase not configured. Simulating submission.");
      await new Promise(r => setTimeout(r, 1200));
      setSubmitted(true);
    }
    
    setLoading(false);
  };

  return (
    <section className="section form-section" id="apply">
      <div className="container">
        <div ref={ref} className="fade-up form-layout">
          <div className="form-left">
            <div className="section-eyebrow">
              <div className="section-eyebrow-line" />
              <span className="section-eyebrow-text">Application</span>
            </div>
            <h2>Apply for the<br /><span style={{ color: 'var(--color-root-red)' }}>Summer Internship.</span></h2>
            <p>
              Not a course. Not a fake internship. This is real work with real stakes. Submit your application below — we'll reach out within 48 hours.
            </p>
            <div className="form-meta">
              {[
                { icon: '⏱', text: 'Application takes less than 5 minutes' },
                { icon: '📋', text: 'No resume uploads or long essays required' },
                { icon: '💬', text: 'We\'ll reach out within 48 hours of applying' },
                { icon: '🔒', text: 'Your data is kept private and never sold' },
              ].map((m, i) => (
                <div key={i} className="form-meta-item">
                  <div className="form-meta-icon">{m.icon}</div>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="form-card">
            {submitted ? (
              <div className="form-success">
                <div className="form-success-icon">✓</div>
                <h3>You're in the queue.</h3>
                <p>We've received your application and will reach out within 48 hours. Check your email (and spam).</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="form-fields">
                <div className="form-row">
                  <div className="field-group">
                    <label className="field-label">Full Name</label>
                    <input
                      className="field-input"
                      name="name"
                      placeholder="Aryan Sharma"
                      required
                      value={form.name}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Email</label>
                    <input
                      className="field-input"
                      name="email"
                      type="email"
                      placeholder="you@email.com"
                      required
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="field-group">
                    <label className="field-label">Phone</label>
                    <input
                      className="field-input"
                      name="phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      required
                      value={form.phone}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">College / Institute</label>
                    <input
                      className="field-input"
                      name="college"
                      placeholder="IIT, BITS, Christ..."
                      required
                      value={form.college}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Domain of Interest</label>
                  <select
                    className="field-select"
                    name="domain"
                    required
                    value={form.domain}
                    onChange={handleChange}
                  >
                    <option value="">— Select a domain —</option>
                    <option>AI / ML</option>
                    <option>Product</option>
                    <option>Marketing & Brand</option>
                    <option>Business Strategy</option>
                    <option>Design</option>
                    <option>Operations</option>
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Do you have prior experience?</label>
                  <div className="experience-toggle">
                    {['Yes, I have experience', 'No, I\'m just starting'].map((opt, i) => (
                      <div
                        key={i}
                        className={`experience-option${form.experience === opt ? ' active' : ''}`}
                        onClick={() => setForm(prev => ({ ...prev, experience: opt }))}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="form-submit"
                  disabled={loading || !form.experience}
                >
                  {loading ? 'Submitting...' : <>Submit Application <ArrowRight size={16} /></>}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div className="logo">
            <div className="logo-icon">
              <div className="logo-inner">
                <div className="logo-triangle" />
              </div>
            </div>
            <span className="logo-text">caarya</span>
          </div>
          <div className="footer-copy">
            © {new Date().getFullYear()} caarya. Summer Internship 2026. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <div className="app">
      <Header />
      <main>
        <Hero />
        <MarqueeStrip />
        <DomainsSection />
        <VentureIdeasSection />
        <PaidSection />
        <HowItWorks />
        <ApplicationForm />
      </main>
      <Footer />
    </div>
  );
}
