import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDown, ArrowLeft, ArrowRight, Award, Bell, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardList, Compass, Crown, Eye, FileText, Filter, Heart, Home, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings, Shield, Sparkles, Star, Trophy, User, Users, X, Zap
} from "lucide-react";
import { api } from "./api.js";

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ocai-user") || "null"); } catch { return null; }
  });
  const login = (data) => {
    localStorage.setItem("ocai-token", data.token);
    localStorage.setItem("ocai-user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const logout = () => {
    localStorage.removeItem("ocai-token");
    localStorage.removeItem("ocai-user");
    setUser(null);
  };
  const value = useMemo(() => ({ user, login, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useScrollReveals(refreshKey) {
  useEffect(() => {
    const targets = document.querySelectorAll(".scroll-reveal:not(.is-visible)");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return undefined;
    }
    document.documentElement.classList.add("scroll-animations-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    let frame = 0;
    const revealInViewport = () => {
      frame = 0;
      targets.forEach((target) => {
        const bounds = target.getBoundingClientRect();
        if (bounds.top < window.innerHeight * 0.94 && bounds.bottom > window.innerHeight * 0.06) {
          target.classList.add("is-visible");
          observer.unobserve(target);
        }
      });
    };
    const scheduleReveal = () => {
      if (!frame) frame = window.requestAnimationFrame(revealInViewport);
    };
    targets.forEach((target) => observer.observe(target));
    window.addEventListener("scroll", scheduleReveal, { passive: true });
    window.addEventListener("resize", scheduleReveal);
    revealInViewport();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleReveal);
      window.removeEventListener("resize", scheduleReveal);
      if (frame) window.cancelAnimationFrame(frame);
      document.documentElement.classList.remove("scroll-animations-ready");
    };
  }, [refreshKey]);
}

function App() {
  const [showLoader, setShowLoader] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShowLoader(false);
      return;
    }
    const timer = window.setTimeout(() => setShowLoader(false), 780);
    return () => window.clearTimeout(timer);
  }, []);
  return <AuthProvider>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/dashboard" element={<Protected><UserDashboard /></Protected>} />
      <Route path="/admin" element={<Protected admin><AdminDashboard /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    {showLoader && <div className="app-loader" role="status" aria-label="Loading OCAI Awards">
      <div className="app-loader-content">
        <span className="app-loader-ring" />
        <img src="/ocai-awards-logo.png" alt="" />
        <strong>OCAI AWARDS · 2026</strong>
        <span>Preparing your award experience</span>
      </div>
    </div>}
  </AuthProvider>;
}

function Protected({ children, admin = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  if (!admin && user.role === "admin") return <Navigate to="/admin" replace />;
  return children;
}

const categoryFallback = [
  { _id: "tech", title: "Tech Innovator", description: "For groundbreaking technology and solutions.", eligibility: "Open to creators turning bold ideas into meaningful impact.", icon: "⚙️", accent: "blue" },
  { _id: "young", title: "Young Achiever", description: "For exceptional achievements and leadership.", eligibility: "Open to emerging leaders making a difference.", icon: "🚀", accent: "violet" },
  { _id: "social", title: "Social Impact", description: "For positive social change and community service.", eligibility: "Open to changemakers serving their communities.", icon: "💖", accent: "rose" },
  { _id: "creative", title: "Creative Genius", description: "For excellence in art, design, and creative expression.", eligibility: "Open to original thinkers whose work inspires others.", icon: "💡", accent: "mint" }
];

const showcaseHonorees = [
  { initials: "AM", name: "Aarav Mehta", award: "Tech Innovator", achievement: "Built accessible learning tools for students in remote communities.", accent: "blue" },
  { initials: "SR", name: "Sana Rao", award: "Creative Genius", achievement: "Created a neighborhood arts program that gives young creators a stage.", accent: "violet" },
  { initials: "ZK", name: "Zoya Khan", award: "Social Impact", achievement: "Organized local support networks for families facing difficult times.", accent: "rose" },
  { initials: "IP", name: "Ishaan Patel", award: "Young Achiever", achievement: "Inspired a student-led initiative for cleaner, greener communities.", accent: "mint" }
];

const showcaseMedia = [
  { label: "AWARDS NIGHT", title: "A moment in the spotlight", description: "A fictional glimpse of the celebration behind every award.", accent: "gold" },
  { label: "THE STORIES", title: "Every journey matters", description: "A sample showcase of the people and ideas that move us forward.", accent: "violet" },
  { label: "THE COMMUNITY", title: "Together, we celebrate", description: "A visual preview of a community built around recognition.", accent: "blue" }
];

function useAwards() {
  const [awards, setAwards] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/awards").then(setAwards).catch((err) => setError(err.message));
  }, []);
  return { awards, error };
}

function Header({ compact = false }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return <header className="topbar">
    <Link className="brand" to="/" aria-label="OCAI Awards home">
      <div className="brand-mark"><img src="/ocai-awards-logo.png" alt="" /></div>
      <div><strong>OCAI Awards <em>2026</em></strong><span>Nomination &amp; Management System</span></div>
    </Link>
    {!compact && <nav className="top-links">
      <a href="/#home">Home</a><a href="/#awards">Awards</a><a href="/#winners">Winners</a><a href="/#media">Media</a>{user?.role === "user" && <Link to="/dashboard" state={{ section: "nominations" }}>My nominations</Link>}<a href="/#about">About</a><a href="/#contact">Contact</a>
    </nav>}
    <div className="top-actions">
      {user ? <>
        <Link className="avatar-link" to={user.role === "admin" ? "/admin" : "/dashboard"}><span className="avatar">{user.name?.[0]?.toUpperCase()}</span><span className="user-name">{user.name?.split(" ")[0]}</span></Link>
        <button className="icon-btn" title="Log out" onClick={() => { logout(); nav("/"); }}><LogOut size={17} /></button>
      </> : <>
        <Link className="signin-link" to="/login">Sign in</Link><Link className="btn btn-small btn-gold" to="/register">Get nominated <ArrowRight size={15} /></Link>
      </>}
    </div>
  </header>;
}

function ParticleField({ className }) {
  return <div className={`particle-field ${className}`} aria-hidden="true">
    {Array.from({ length: 26 }, (_, index) => <span
      className="particle-dot"
      key={index}
      style={{
        left: `${((index * 37) % 93) + 3}%`,
        top: `${((index * 53) % 82) + 7}%`,
        animationDelay: `${-((index * 7) % 18) / 2}s`,
        animationDuration: `${9 + (index % 6) * 1.4}s`
      }}
    />)}
  </div>;
}

function HomePage() {
  const { awards, error } = useAwards();
  const { user } = useAuth();
  const [myNominations, setMyNominations] = useState([]);
  const [nominationsError, setNominationsError] = useState("");
  const shownAwards = awards.length ? awards : categoryFallback;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All categories");
  useScrollReveals();
  useEffect(() => {
    if (user?.role !== "user") {
      setMyNominations([]);
      setNominationsError("");
      return;
    }
    let active = true;
    api("/nominations/me")
      .then((items) => { if (active) setMyNominations(items); })
      .catch((err) => { if (active) setNominationsError(err.message); });
    return () => { active = false; };
  }, [user]);
  const usedCategories = new Set(myNominations.map((item) => item.award?._id || item.award)).size;
  const nominationRoute = user?.role === "admin" ? "/admin" : user ? "/dashboard" : "/register";
  const nominationState = user?.role === "user" ? { section: "nominate" } : undefined;
  const hasNominationSlots = user?.role !== "user" || usedCategories < 2;
  const filtered = shownAwards.filter((award) =>
    `${award.title} ${award.description}`.toLowerCase().includes(search.toLowerCase()) &&
    (filter === "All categories" || award.accent === filter)
  );
  return <div className="site-shell">
    <Header />
    <main>
      <section id="home" className="hero wrap">
        <ParticleField className="section-particles home-particles" />
        <div className="hero-copy scroll-reveal reveal-from-left">
          <div className="eyebrow hero-eyebrow"><img src="/ocai-awards-logo.png" alt="" /> <span className="eyebrow-dot" /> OCAI AWARDS · ROUND 02</div>
          <h1>Celebrate excellence.<br /><span>Inspire tomorrow.</span></h1>
          <p>Recognizing the bold thinkers, kind hearts, and remarkable achievers shaping a brighter future.</p>
          <div className="hero-buttons"><Link to="/register" className="btn btn-gold">Nominate someone <ArrowRight size={17} /></Link><a className="btn btn-ghost" href="#awards">Explore awards <ArrowDown size={16} /></a></div>
          <div className="hero-proof"><div className="avatar-stack"><i>R</i><i>A</i><i>M</i><i>+</i></div><span><b>Join a community of changemakers</b><small>Every story deserves to be celebrated.</small></span></div>
        </div>
        <div className="hero-art scroll-reveal reveal-from-right" aria-label="Award trophy illustration">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div><div className="spark spark-c">✦</div>
          <div className="hero-trophy"><img src="/ocai-awards-trophy.png" alt="Golden OCAI Awards trophy with finalists celebrating" fetchpriority="high" /></div>
          <div className="art-caption"><span className="caption-star">✦</span><div><b>Dream · Nominate · Inspire</b><small>OCAI Awards 2026</small></div></div>
          <div className="floating-badge badge-top"><Sparkles size={16} /> Your moment to shine</div>
          <div className="floating-badge badge-bottom"><span className="live-dot" /> Nominations are open</div>
          <div className="hero-horizon" />
        </div>
        <div className="hero-scroll"><span /> SCROLL TO EXPLORE</div>
      </section>
      <section id="about" className="mission-section scroll-reveal"><ParticleField className="section-particles about-particles" /><div className="wrap mission-inner">
        <div className="mission-seal"><img src="/ocai-awards-trophy.png" alt="Golden OCAI Awards trophy with finalists" /></div>
        <div className="mission-copy">
          <div className="eyebrow">ABOUT OCAI AWARDS 2026</div>
          <h2>Making room for the stories that <span>move us forward.</span></h2>
          <p>OCAI Awards celebrates people whose creativity, leadership, and compassion make a positive difference. The nomination experience brings their stories into focus and gives communities a way to recognize meaningful work.</p>
          <div className="mission-pillars">
            <article className="mission-pillar">
              <span className="mission-pillar-index">01</span>
              <div><h3>Recognize real impact</h3><p>Celebrate ideas and actions that make a difference in people's lives.</p></div>
            </article>
            <article className="mission-pillar">
              <span className="mission-pillar-index">02</span>
              <div><h3>Choose with clarity</h3><p>Explore award categories and eligibility before starting a nomination.</p></div>
            </article>
            <article className="mission-pillar">
              <span className="mission-pillar-index">03</span>
              <div><h3>Follow each story</h3><p>Registered nominators can check their submission status from their dashboard.</p></div>
            </article>
          </div>
        </div>
        <aside className="mission-stat"><b>2026</b><span>Celebrating innovation, creativity, leadership, and community impact.</span></aside>
      </div></section>
      <section id="awards" className="section wrap scroll-reveal">
        <ParticleField className="section-particles awards-particles" />
        <SectionHeading kicker="THE SPOTLIGHT IS YOURS" title="Find your category" copy="Four ways to celebrate the people making a difference." />
        <div className="award-tools">
          <label className="searchbox"><Search size={17} /><input placeholder="Search award categories..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <CategoryFilter value={filter} onChange={setFilter} />
        </div>
        {error && <p className="inline-note">Showing preview categories. Connect the API to load live award data.</p>}
        <div className="award-grid">{filtered.map((award, i) => <AwardCard key={award._id} award={award} index={i} />)}</div>
        {!filtered.length && <div className="empty-state">No categories match that search. Try another keyword.</div>}
      </section>
      <section className="client-workspace wrap">
        <section className="home-widget nomination-widget scroll-reveal reveal-delay-1">
          <div className="home-widget-heading"><div><span className="eyebrow">YOUR NEXT STEP</span><h2>Nomination form</h2></div><FileText size={19} /></div>
          <div className="home-form-preview">
            <div className="home-form-art"><img src="/ocai-awards-trophy.png" alt="" /><span>Be the reason<br />they shine.</span></div>
            <div className="home-form-content">
              <div className="home-mini-steps"><span className="current"><i>1</i>Personal info</span><span><i>2</i>Award details</span><span><i>3</i>Review &amp; submit</span></div>
              <p>Recognize a remarkable person. Share their story in a quick, guided nomination.</p>
              <div className="home-form-hints"><span><User size={13} /> Nominate yourself or someone else</span><span><Shield size={13} /> Guardian details for ages 8–17</span></div>
              <Link to={nominationRoute} state={nominationState} className="btn btn-gold" aria-disabled={!hasNominationSlots} onClick={(event) => { if (!hasNominationSlots) event.preventDefault(); }}>{user?.role === "admin" ? "Open admin console" : user ? "Continue nomination" : "Sign up to nominate"} <ArrowRight size={15} /></Link>
              {!hasNominationSlots && <small className="slot-message">You've used both category slots.</small>}
            </div>
          </div>
        </section>
        <section className="home-widget home-nominations-widget scroll-reveal reveal-delay-2">
          <div className="home-widget-heading"><div><span className="eyebrow">TRACK YOUR STORIES</span><h2>My nominations</h2></div><Link className="subtle-link" to={user?.role === "admin" ? "/admin" : user ? "/dashboard" : "/login"} state={user?.role === "user" ? { section: "nominations" } : undefined}>View all <ArrowRight size={14} /></Link></div>
          {nominationsError && <p className="home-load-error">{nominationsError}</p>}
          {user?.role === "user" && myNominations.length > 0
            ? myNominations.slice(0, 3).map((nomination) => <NominationRow key={nomination._id} nomination={nomination} />)
            : <div className="home-nominations-empty"><div className="home-empty-icon"><Trophy size={18} /></div><b>{user?.role === "user" ? "Your nominations will appear here" : user?.role === "admin" ? "Switch to the admin console" : "Your award journey starts here"}</b><span>{user?.role === "user" ? "Submit your first nomination to get started." : user?.role === "admin" ? "Review submissions and manage awards." : "Sign in to track nominations and review updates."}</span><Link to={user?.role === "admin" ? "/admin" : user ? "/dashboard" : "/login"} state={user?.role === "user" ? { section: "nominations" } : undefined} className="text-link">{user?.role === "admin" ? "Open dashboard" : user ? "Open my dashboard" : "Sign in"} <ArrowRight size={14} /></Link></div>}
        </section>
      </section>
      <section id="how" className="section wrap how-section scroll-reveal">
        <SectionHeading kicker="SIMPLE BY DESIGN" title="Your nomination, in 3 steps" copy="A little recognition can go a long way. It only takes a few minutes." />
        <div className="steps-grid">{[
          ["01", "Choose a category", "Find the award that best celebrates your nominee's impact.", <Compass />],
          ["02", "Tell their story", "Share a few details that make their work extraordinary.", <FileText />],
          ["03", "Make it official", "Submit your nomination and follow its status from your dashboard.", <Sparkles />]
        ].map(([number, title, copy, icon]) => <div className="step-card" key={number}><div className="step-icon">{icon}</div><span className="step-number">{number}</span><h3>{title}</h3><p>{copy}</p></div>)}</div>
      </section>
      <section id="winners" className="showcase-section wrap scroll-reveal">
        <ParticleField className="section-particles winners-particles" />
        <div className="showcase-heading"><div><div className="eyebrow">PREVIOUS WINNERS · FICTIONAL SHOWCASE</div><h2>Stories worth<br /><span>remembering.</span></h2></div><p>Meet a few fictional honorees created to preview the OCAI Awards experience.</p></div>
        <div className="honoree-grid">{showcaseHonorees.map((honoree) => <article className={`honoree-card ${honoree.accent}`} key={honoree.initials}>
          <div className="honoree-art"><span className="honoree-year">2025 · SAMPLE</span><span className="honoree-initials">{honoree.initials}</span><span className="honoree-star">✦</span><span className="honoree-laurel">OCAI HONOREE</span></div>
          <div className="honoree-copy"><span className="honoree-category">{honoree.award}</span><h3>{honoree.name}</h3><p>{honoree.achievement}</p></div>
        </article>)}</div>
        <p className="showcase-disclaimer"><Shield size={14} /> All names and achievements in this showcase are fictional sample content.</p>
      </section>
      <section id="media" className="media-section scroll-reveal"><ParticleField className="section-particles media-particles" /><div className="wrap">
        <SectionHeading kicker="OCAI IN THE SPOTLIGHT" title="Moments that move us" copy="A preview gallery celebrating the spirit of recognition and community." />
        <div className="media-grid">{showcaseMedia.map((item) => <article className={`media-card ${item.accent}`} key={item.label}>
          <div className="media-art"><img src="/ocai-awards-trophy.png" alt="" loading="lazy" /><span className="media-art-label">FICTIONAL PREVIEW</span><span className="media-art-icon"><Trophy size={22} /></span></div>
          <div className="media-copy"><span className="eyebrow">{item.label}</span><h3>{item.title}</h3><p>{item.description}</p></div>
        </article>)}</div>
      </div></section>
      <section id="contact" className="cta-section wrap scroll-reveal">
        <ParticleField className="section-particles contact-particles" />
        <div className="contact-intro">
          <div className="cta-stars">✦ <span>✧</span> ✦</div>
          <div className="cta-copy">
            <div className="eyebrow">CONTACT · OCAI AWARDS 2026</div>
            <h2>We'd love to hear from you.</h2>
            <p>Have a question about the awards? Send us a message or explore the categories.</p>
          </div>
          <div className="cta-actions">
            <a className="btn btn-ghost" href="#awards">Explore awards <ArrowDown size={15} /></a>
            <Link to={nominationRoute} state={nominationState} className="btn btn-gold">Start a nomination <ArrowRight size={17} /></Link>
          </div>
        </div>
        <form className="contact-form" aria-label="Contact form preview" onSubmit={(event) => event.preventDefault()}>
          <div className="contact-form-heading">
            <h3>Send us a message</h3>
            <span>PREVIEW</span>
          </div>
          <label className="contact-field">
            <span>Your name</span>
            <input name="name" type="text" autoComplete="name" placeholder="Enter your name" required />
          </label>
          <label className="contact-field">
            <span>Email address</span>
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label className="contact-field contact-field-wide">
            <span>Subject</span>
            <input name="subject" type="text" placeholder="How can we help?" required />
          </label>
          <label className="contact-field contact-field-wide">
            <span>Your message</span>
            <textarea name="message" rows="4" placeholder="Write your message..." required />
          </label>
          <div className="contact-form-footer">
            <small>Message delivery isn't enabled in this preview.</small>
            <button type="button" className="btn btn-gold" disabled>Send message <ArrowRight size={15} /></button>
          </div>
        </form>
      </section>
    </main>
    <Footer />
  </div>;
}

function SectionHeading({ kicker, title, copy }) {
  return <div className="section-heading"><div className="eyebrow">{kicker}</div><h2>{title}</h2><p>{copy}</p></div>;
}

const awardFilters = [
  { value: "All categories", label: "All categories", tone: "all" },
  { value: "blue", label: "Innovation", tone: "blue" },
  { value: "violet", label: "Achievement", tone: "violet" },
  { value: "rose", label: "Social impact", tone: "rose" },
  { value: "mint", label: "Creativity", tone: "mint" }
];

function CategoryFilter({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, awardFilters.findIndex((option) => option.value === value)));
  const filterRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const selectedIndex = Math.max(0, awardFilters.findIndex((option) => option.value === value));
  const selectedOption = awardFilters[selectedIndex];

  useEffect(() => {
    if (!open) return undefined;
    const frame = window.requestAnimationFrame(() => optionRefs.current[activeIndex]?.focus());
    const handlePointerDown = (event) => {
      if (!filterRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open, activeIndex]);

  function moveActiveOption(event, direction) {
    event.preventDefault();
    setActiveIndex((current) => (current + direction + awardFilters.length) % awardFilters.length);
  }

  return <div ref={filterRef} className={`select-wrap category-filter ${open ? "is-open" : ""}`}>
    <Filter size={16} aria-hidden="true" />
    <button
      ref={triggerRef}
      className="category-filter-trigger"
      type="button"
      aria-label={`Filter categories: ${selectedOption.label}`}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls="award-category-listbox"
      onClick={() => {
        if (!open) setActiveIndex(selectedIndex);
        setOpen((current) => !current);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setActiveIndex(selectedIndex);
          setOpen(true);
        }
      }}
    >
      <span>{selectedOption.label}</span>
      <ChevronDown className="category-filter-chevron" size={15} aria-hidden="true" />
    </button>
    {open && <div className="category-filter-menu" id="award-category-listbox" role="listbox" aria-label="Award categories">
      {awardFilters.map((option, index) => <button
        key={option.value}
        ref={(element) => { optionRefs.current[index] = element; }}
        className={`category-filter-option ${value === option.value ? "selected" : ""}`}
        type="button"
        role="option"
        aria-selected={value === option.value}
        tabIndex={activeIndex === index ? 0 : -1}
        onClick={() => {
          onChange(option.value);
          setOpen(false);
          triggerRef.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") moveActiveOption(event, 1);
          else if (event.key === "ArrowUp") moveActiveOption(event, -1);
          else if (event.key === "Home") { event.preventDefault(); setActiveIndex(0); }
          else if (event.key === "End") { event.preventDefault(); setActiveIndex(awardFilters.length - 1); }
          else if (event.key === "Escape") {
            event.preventDefault();
            setOpen(false);
            triggerRef.current?.focus();
          }
        }}
      >
        <span className={`category-filter-dot ${option.tone}`} aria-hidden="true" />
        <span>{option.label}</span>
        {value === option.value && <Check size={14} className="category-filter-check" aria-hidden="true" />}
      </button>)}
    </div>}
  </div>;
}

function AwardCard({ award, index = 0 }) {
  const Icon = [Zap, Star, Heart, Sparkles][index % 4];
  return <article className={`award-card ${award.accent || "blue"}`}>
    <div className="card-card-top"><div className="award-icon">{award.icon || <Icon size={23} />}</div><span className="card-arrow"><ArrowUpRightIcon /></span></div>
    <div className="card-kicker">CATEGORY 0{index + 1}</div><h3>{award.title}</h3><p>{award.description}</p>
    <div className="eligibility"><span>ELIGIBILITY</span><p>{award.eligibility}</p></div>
    <Link to="/register" className="text-link">Nominate now <ArrowRight size={15} /></Link>
  </article>;
}

function ArrowUpRightIcon() { return <ArrowRight size={17} className="diagonal-arrow" />; }

function Footer() {
  return <footer className="footer wrap"><Link className="brand" to="/"><div className="brand-mark"><img src="/ocai-awards-logo.png" alt="" /></div><div><strong>OCAI Awards <em>2026</em></strong><span>Celebrating excellence, together.</span></div></Link><span>© 2026 OCAI Awards · Built for excellence</span><div className="footer-links"><a href="#about">About</a><a href="#awards">Categories</a><a href="#winners">Winners</a><a href="#media">Media</a><Link to="/login">Admin</Link></div></footer>;
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const data = await api(`/auth/${mode}`, { method: "POST", body: JSON.stringify(form) });
      login(data);
      nav(location.state?.from || (data.user.role === "admin" ? "/admin" : "/dashboard"), { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className={`auth-page auth-page-${mode}`}><Header compact /><main className="auth-layout">
    <section className="auth-art" aria-label="OCAI Awards 2026">
      <img className="auth-art-image" src="/ocai-awards-trophy.png" alt="Golden OCAI Awards trophy surrounded by finalists" />
      <div className="auth-art-copy">
        <div className="auth-art-kicker"><Sparkles size={14} /> OCAI AWARDS · 2026</div>
        <h2>{isRegister ? "Give an extraordinary story its moment." : "Your award journey continues here."}</h2>
        <p>{isRegister ? "Celebrate the people whose ideas, courage, and compassion inspire us all." : "Sign in to follow your nominations and share another story worth celebrating."}</p>
      </div>
      <div className="auth-art-footer">
        <span className="auth-art-footer-icon"><Trophy size={18} /></span>
        <div><b>{isRegister ? "Make their story count" : "Pick up where you left off"}</b><span>Nominate in up to two award categories</span></div>
        <span className="auth-art-badge"><Check size={13} /> 2026</span>
      </div>
    </section>
    <form className="auth-card" onSubmit={submit}>
      <Link to="/" className="back-link"><ArrowLeft size={15} /> Back to home</Link>
      <div className="auth-form-heading">
        <span className="auth-form-icon"><User size={20} /></span>
        <div><div className="eyebrow">{isRegister ? "YOUR STORY STARTS HERE" : "WELCOME BACK"}</div><h1>{isRegister ? "Create your account" : "Sign in to OCAI"}</h1></div>
      </div>
      <p className="auth-subtitle">{isRegister ? "Join us in celebrating excellence." : "Your nominations are just a moment away."}</p>
      {isRegister && <FormField label="Full name" required><input autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Maya Sharma" required maxLength={100} /></FormField>}
      <FormField label="Email address" required><input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></FormField>
      <FormField label="Password" required><input type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} minLength={isRegister ? 8 : undefined} required /></FormField>
      {error && <div className="form-error">{error}</div>}
      <button className="btn btn-gold btn-full" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"} <ArrowRight size={16} /></button>
      <p className="auth-switch">{isRegister ? "Already have an account?" : "New to OCAI Awards?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link></p>
      {!isRegister && <div className="demo-hint"><Shield size={15} /> Admin access is managed through your seeded administrator account.</div>}
    </form>
  </main></div>;
}

function FormField({ label, required, children, hint }) {
  return <label className="field"><span>{label}{required && <i> *</i>}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function UserDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const { awards } = useAwards();
  const [nominations, setNominations] = useState([]);
  const [active, setActive] = useState(location.state?.section || "overview");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ isSelf: true, nomineeName: user.name, awardId: "", ageGroup: "", mobile: "", email: user.email, socialUrl: "", bio: "", guardian: { name: "", relationship: "", mobile: "" } });
  const [formError, setFormError] = useState("");
  const currentAward = awards.find((award) => award._id === form.awardId);
  const isMinor = ["8-12", "13-17"].includes(form.ageGroup);
  const nominatedAwardIds = new Set(nominations.map((n) => String(n.award?._id || n.award)));
  const alreadyNominated = (awardId) => nominatedAwardIds.has(String(awardId));

  async function loadNominations() {
    try { setNominations(await api("/nominations/me")); }
    catch (err) { setMessage(err.message); }
  }
  useEffect(() => { loadNominations(); }, []);
  function startNomination(awardId = "") {
    if (!remainingSlots) {
      setMessage("You have used all nomination category slots.");
      setActive("overview");
      return;
    }
    if (awardId && alreadyNominated(awardId)) {
      setMessage("You have already nominated in this category.");
      setActive("overview");
      return;
    }
    setForm({ isSelf: true, nomineeName: user.name, awardId, ageGroup: "", mobile: "", email: user.email, socialUrl: "", bio: "", guardian: { name: "", relationship: "", mobile: "" } });
    setStep(1); setFormError(""); setActive("nominate");
  }
  async function submitNomination(e) {
    e.preventDefault(); setFormError("");
    if (alreadyNominated(form.awardId)) {
      setFormError("You have already submitted a nomination in this category.");
      setStep(2);
      return;
    }
    if (!remainingSlots) {
      setFormError("You can nominate in a maximum of two distinct categories.");
      setStep(2);
      return;
    }
    setBusy(true);
    try {
      const result = await api("/nominations", { method: "POST", body: JSON.stringify(form) });
      setNominations((prev) => [{ ...result, award: currentAward }, ...prev]); setMessage(`Nomination ${result.nominationId} submitted successfully.`); setActive("nominations");
    } catch (err) {
      const details = err.details && typeof err.details === "object" ? Object.entries(err.details) : [];
      if (details.length) {
        const personalFields = ["nomineeName", "ageGroup", "mobile", "email", "guardian.name", "guardian.relationship", "guardian.mobile"];
        setStep(details.some(([field]) => personalFields.includes(field)) ? 1 : 2);
        setFormError(details.map(([field, detail]) => {
          const label = {
            awardId: "Award category",
            nomineeName: "Nominee name",
            ageGroup: "Age group",
            mobile: "Mobile number",
            email: "Email address",
            socialUrl: "Social profile URL",
            bio: "Introduction",
            "guardian.name": "Guardian name",
            "guardian.relationship": "Guardian relationship",
            "guardian.mobile": "Guardian mobile"
          }[field] || field;
          const message = typeof detail === "string" ? detail : detail?.message;
          return `${label}: ${message || "Invalid value."}`;
        }).join(" "));
      } else {
        setFormError(err.message);
      }
    }
    finally { setBusy(false); }
  }
  const uniqueCategories = new Set(nominations.map((n) => n.award?._id || n.award)).size;
  const remainingSlots = Math.max(0, 2 - uniqueCategories);
  const tab = (id, label, Icon) => <button onClick={() => id === "nominate" ? startNomination() : setActive(id)} disabled={id === "nominate" && !remainingSlots} className={`client-nav-item ${active === id ? "active" : ""}`}><Icon size={17} />{label}{id === "nominations" && <span className="nav-count">{nominations.length}</span>}</button>;

  return <div className="portal-shell"><ParticleField className="dashboard-particles" /><Header compact /><div className="portal-layout">
    <aside className="portal-sidebar"><div className="sidebar-label">YOUR SPACE</div>{tab("overview", "Overview", LayoutDashboard)}{tab("nominate", "New nomination", Plus)}{tab("nominations", "My nominations", ClipboardList)}
      <div className="sidebar-spacer" /><div className="sidebar-help"><CircleHelp size={17} /><div><b>Need a hand?</b><span>We're here to help.</span></div></div><div className="user-mini"><span className="avatar">{user.name?.[0]?.toUpperCase()}</span><div><b>{user.name}</b><small>Nominee account</small></div></div></aside>
    <main className="portal-content">
      {message && <div className="notice-success"><Check size={17} />{message}<button onClick={() => setMessage("")}><X size={15} /></button></div>}
      {active === "overview" && <><div className="portal-welcome"><div><div className="eyebrow">YOUR OCAI JOURNEY</div><h1>Welcome back, {user.name?.split(" ")[0]} <span className="wave">✦</span></h1><p>Your next great story is waiting to be told.</p></div><button className="btn btn-gold" onClick={() => startNomination()} disabled={!remainingSlots}>Start a nomination <ArrowRight size={16} /></button></div>
        <div className="user-stats"><StatCard icon={<ClipboardList />} value={nominations.length} label="Total nominations" accent="blue" /><StatCard icon={<Eye />} value={nominations.filter((n) => n.status === "Pending").length} label="Under review" accent="amber" /><StatCard icon={<Check />} value={nominations.filter((n) => n.status === "Accepted").length} label="Recognized" accent="mint" /><StatCard icon={<Award />} value={`${remainingSlots} / 2`} label="Category slots left" accent="violet" /></div>
        <div className="content-grid"><section className="panel recent-panel"><PanelHeading title="Recent nominations" action={<button className="subtle-link" onClick={() => setActive("nominations")}>View all <ArrowRight size={14} /></button>} />
          {nominations.slice(0, 4).map((n) => <NominationRow key={n._id || n.nominationId} nomination={n} />)}
          {!nominations.length && <EmptyPanel text="Your nominations will show up here." action="Start your first nomination" onClick={() => startNomination()} />}
        </section><section className="panel slot-panel"><div className="panel-heading"><div><span className="eyebrow">MAKE IT COUNT</span><h3>Your award journey</h3></div><Trophy size={21} /></div><p>You can submit nominations in up to two distinct categories.</p><div className="slot-track">{[0, 1].map((i) => <span className={i < uniqueCategories ? "filled" : ""} key={i}><Star size={16} /></span>)}</div><div className="slot-caption"><b>{uniqueCategories} of 2 categories used</b><span>{remainingSlots} remaining</span></div><button className="btn btn-outline btn-full" onClick={() => startNomination()} disabled={!remainingSlots}>Explore award categories <ArrowRight size={15} /></button></section></div>
        <section className="portal-awards"><PanelHeading title="Explore categories" action={<span className="eyebrow">AWARDS 2026</span>} /><div className="mini-awards">{(awards.length ? awards : categoryFallback).slice(0, 4).map((award, i) => <button key={award._id} className={`mini-award ${award.accent}`} onClick={() => startNomination(award._id)} disabled={!remainingSlots || alreadyNominated(award._id)}><span>{award.icon || "✦"}</span><b>{award.title}</b><small>{alreadyNominated(award._id) ? "Already nominated" : "View details"} <ArrowRight size={12} /></small></button>)}</div></section>
      </>}
      {active === "nominate" && <><div className="portal-welcome"><div><div className="eyebrow">GIVE RECOGNITION</div><h1>New nomination</h1><p>Every detail helps their story shine.</p></div><button className="back-link" onClick={() => setActive("overview")}><ArrowLeft size={15} /> Back to overview</button></div>
        <div className="panel nomination-panel"><div className="stepper">{["Personal details", "Award details", "Review & submit"].map((label, i) => <button className={`stepper-item ${step === i + 1 ? "active" : ""} ${step > i + 1 ? "done" : ""}`} key={label} onClick={() => i + 1 < step && setStep(i + 1)}><span>{step > i + 1 ? <Check size={14} /> : i + 1}</span><small>{label}</small></button>)}</div>
        <form onSubmit={submitNomination}>
          {step === 1 && <div className="form-step"><h2>Who's being celebrated?</h2><p>Start with a few details about your nominee.</p><div className="choice-row"><button type="button" className={`choice-card ${form.isSelf ? "selected" : ""}`} onClick={() => setForm({ ...form, isSelf: true, nomineeName: user.name })}><User size={19} /><span><b>Myself</b><small>I'm nominating myself</small></span></button><button type="button" className={`choice-card ${!form.isSelf ? "selected" : ""}`} onClick={() => setForm({ ...form, isSelf: false, nomineeName: "" })}><Heart size={19} /><span><b>Someone else</b><small>I want to celebrate a person</small></span></button></div>
            <div className="field-grid"><FormField label="Nominee name" required><input value={form.nomineeName} onChange={(e) => setForm({ ...form, nomineeName: e.target.value })} required maxLength={100} placeholder="Full name" /></FormField><FormField label="Age group" required><select value={form.ageGroup} onChange={(e) => setForm({ ...form, ageGroup: e.target.value })} required><option value="">Select age group</option>{["8-12", "13-17", "18-25", "26-40", "41+"].map((v) => <option key={v}>{v}</option>)}</select></FormField><FormField label="Mobile number" required><input type="tel" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required placeholder="+91 98765 43210" /></FormField><FormField label="Email address" required><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="nominee@example.com" /></FormField></div>
            {isMinor && <div className="guardian-box"><div className="guardian-heading"><Shield size={17} /><span><b>Parent / legal guardian information</b><small>Required for nominees aged 8–17.</small></span></div><div className="field-grid"><FormField label="Guardian name" required><input value={form.guardian.name} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, name: e.target.value } })} required /></FormField><FormField label="Relationship" required><input value={form.guardian.relationship} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, relationship: e.target.value } })} required placeholder="e.g. Parent, guardian" /></FormField><FormField label="Guardian mobile" required><input type="tel" value={form.guardian.mobile} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, mobile: e.target.value } })} required /></FormField></div></div>}</div>}
          {step === 2 && <div className="form-step"><h2>Tell us what makes them extraordinary</h2><p>Choose an award category and share their story.</p><div className="award-choice-grid">{(awards.length ? awards : categoryFallback).map((award, i) => { const used = alreadyNominated(award._id); return <button type="button" key={award._id} className={`award-choice ${form.awardId === award._id ? "selected" : ""} ${award.accent}`} onClick={() => setForm({ ...form, awardId: award._id })} disabled={used || !remainingSlots}><span>{award.icon}</span><b>{award.title}</b><small>{used ? "Already nominated in this category" : award.description}</small>{form.awardId === award._id && <Check size={16} className="choice-check" />}</button>; })}</div>
            <div className="field-grid"><FormField label="Social profile URL" hint="Optional — add a public profile to support the nomination."><input type="url" value={form.socialUrl} onChange={(e) => setForm({ ...form, socialUrl: e.target.value })} placeholder="https://..." /></FormField><div /></div><FormField label="Introduction / short biography" required hint="Tell us about their achievements and impact (up to 1,200 characters)."><textarea rows="5" maxLength={1200} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} required placeholder="What have they achieved? How have they inspired others?" /><small className="char-count">{form.bio.length}/1200</small></FormField></div>}
          {step === 3 && <div className="form-step"><h2>Ready to celebrate?</h2><p>Review your details before sending this nomination.</p><div className="review-card"><div className="review-top"><span className="review-icon">{currentAward?.icon || "🏆"}</span><div><small>AWARD CATEGORY</small><h3>{currentAward?.title || "Choose a category"}</h3></div></div><div className="review-grid"><div><small>NOMINEE</small><b>{form.nomineeName || "—"}</b></div><div><small>AGE GROUP</small><b>{form.ageGroup || "—"}</b></div><div><small>EMAIL</small><b>{form.email || "—"}</b></div><div><small>MOBILE</small><b>{form.mobile || "—"}</b></div></div><div className="review-bio"><small>THEIR STORY</small><p>{form.bio || "Add a short biography in the previous step."}</p></div>{isMinor && <div className="review-guardian"><Shield size={16} /> Guardian details included for under-18 nominee.</div>}</div><label className="consent"><input type="checkbox" required /><span>I confirm that the information is accurate and consent to it being reviewed by the OCAI Awards team.</span></label></div>}
          {formError && <div className="form-error" role="alert">{formError}</div>}
          <div className="form-footer">{step > 1 ? <button type="button" className="btn btn-outline" onClick={() => setStep(step - 1)}><ArrowLeft size={15} /> Back</button> : <span className="form-footnote"><Shield size={14} /> Your information is kept private.</span>}
            {step < 3 ? <button type="button" className="btn btn-gold" onClick={() => {
              if (step === 1 && (!form.nomineeName || !form.ageGroup || !form.mobile || !form.email || (isMinor && (!form.guardian.name || !form.guardian.relationship || !form.guardian.mobile)))) { setFormError("Complete all required details to continue."); return; }
              if (step === 2 && (!form.awardId || !form.bio)) { setFormError("Choose an award and add a short biography."); return; }
              setFormError(""); setStep(step + 1);
            }}>Continue <ArrowRight size={15} /></button> : <button type="submit" className="btn btn-gold" disabled={busy}>{busy ? "Submitting..." : "Submit nomination"} <Check size={16} /></button>}</div>
        </form></div></>}
      {active === "nominations" && <><div className="portal-welcome"><div><div className="eyebrow">YOUR SUBMISSIONS</div><h1>My nominations</h1><p>Keep track of every story you've put forward.</p></div><button className="btn btn-gold" onClick={() => startNomination()} disabled={!remainingSlots}><Plus size={16} /> New nomination</button></div><div className="panel nominations-list"><div className="list-toolbar"><b>{nominations.length} nominations</b><span>Newest first</span></div>{nominations.map((n) => <NominationRow key={n._id || n.nominationId} nomination={n} detailed />)}{!nominations.length && <EmptyPanel text="No nominations submitted yet." action="Start a nomination" onClick={() => startNomination()} />}</div></>}
    </main>
  </div></div>;
}

function StatCard({ icon, value, label, accent }) {
  return <div className={`stat-card ${accent}`}><span className="stat-icon">{icon}</span><b>{value}</b><small>{label}</small></div>;
}

function PanelHeading({ title, action }) {
  return <div className="panel-heading"><h3>{title}</h3>{action}</div>;
}

function NominationRow({ nomination, detailed = false }) {
  return <div className={`nomination-row ${detailed ? "detailed" : ""}`}><div className="nomination-award-icon">{nomination.award?.icon || "🏆"}</div><div className="nomination-info"><b>{nomination.award?.title || "Award category"}</b><small>{nomination.nominationId || "Nomination pending"} · {nomination.nomineeName}</small>{detailed && <p>{nomination.bio}</p>}</div><div className="nomination-meta"><StatusPill status={nomination.status || "Pending"} /><small>{new Date(nomination.createdAt || Date.now()).toLocaleDateString()}</small></div><ChevronRight size={16} className="row-chevron" /></div>;
}

function StatusPill({ status }) {
  return <span className={`status-pill ${String(status).toLowerCase()}`}><i />{status}</span>;
}

function EmptyPanel({ text, action, onClick }) {
  return <div className="empty-panel"><div className="empty-icon"><FileText size={22} /></div><p>{text}</p>{action && <button className="text-link" onClick={onClick}>{action} <ArrowRight size={14} /></button>}</div>;
}

function AdminDashboard() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("overview");
  const [activePopover, setActivePopover] = useState("");
  const [stats, setStats] = useState(null);
  const [nominations, setNominations] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [users, setUsers] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [awards, setAwards] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const popoverRef = useRef(null);
  useScrollReveals(`${tab}:${awards.length}`);
  useEffect(() => {
    if (!activePopover) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!popoverRef.current?.contains(event.target)) setActivePopover("");
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setActivePopover("");
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [activePopover]);
  async function loadDashboard() {
    try {
      const [dashboard, allAwards] = await Promise.all([api("/admin/dashboard"), api("/awards")]);
      setStats(dashboard); setAwards(allAwards);
    } catch (err) { setNotice(err.message); }
  }
  async function loadNominations(page = 1) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 8 });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      setNominations(await api(`/admin/nominations?${params}`));
    } catch (err) { setNotice(err.message); }
    finally { setLoading(false); }
  }
  async function loadUsers(page = 1) {
    setLoading(true);
    try { setUsers(await api(`/admin/users?page=${page}&limit=8&search=${encodeURIComponent(search)}`)); }
    catch (err) { setNotice(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadDashboard(); }, []);
  useEffect(() => { if (tab === "nominations") loadNominations(); if (tab === "users") loadUsers(); }, [tab, status]);
  useEffect(() => { if (tab !== "nominations" && tab !== "users") return; const timer = setTimeout(() => tab === "nominations" ? loadNominations() : loadUsers(), 250); return () => clearTimeout(timer); }, [search]);
  async function updateStatus(item, nextStatus) {
    setBusy(true);
    try {
      await api(`/admin/nominations/${item._id}/status`, { method: "PATCH", body: JSON.stringify({ status: nextStatus, adminRemarks: remarks }) });
      setNotice(`${item.nominationId} marked ${nextStatus.toLowerCase()}.`); setModal(null); setRemarks(""); await loadDashboard(); await loadNominations(nominations.page);
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }
  async function saveAward(event) {
    event.preventDefault(); setBusy(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    payload.isActive = payload.isActive === "on";
    try {
      await api(modal?.award ? `/awards/${modal.award._id}` : "/awards", { method: modal?.award ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setNotice(modal?.award ? "Award category updated." : "Award category created."); setModal(null); setAwards(await api("/awards"));
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }
  async function toggleAward(award) {
    try {
      await api(`/awards/${award._id}`, { method: "PATCH", body: JSON.stringify({ isActive: !award.isActive }) });
      setAwards(await api("/awards")); setNotice(`${award.title} ${award.isActive ? "deactivated" : "activated"}.`);
    } catch (err) { setNotice(err.message); }
  }
  const sideItem = (id, label, Icon) => <button className={`admin-nav-item ${tab === id ? "active" : ""}`} onClick={() => { setTab(id); setSearch(""); setActivePopover(""); }}><Icon size={17} />{label}</button>;
  return <div className="admin-shell"><ParticleField className="dashboard-particles" /><aside className="admin-sidebar"><Link className="admin-logo" to="/"><div className="brand-mark"><img src="/ocai-awards-logo.png" alt="" /></div><div><b>OCAI <em>AWARDS</em></b><small>MANAGEMENT CONSOLE</small></div></Link><div className="admin-nav-label">WORKSPACE</div>
    {sideItem("overview", "Dashboard", LayoutDashboard)}{sideItem("nominations", "Nominations", ClipboardList)}{sideItem("awards", "Awards", Trophy)}{sideItem("users", "Users", Users)}{sideItem("reports", "Reports", FileText)}
    <div className="admin-sidebar-bottom">{sideItem("settings", "Settings", Settings)}<button className="admin-nav-item" onClick={() => { logout(); nav("/"); }}><LogOut size={17} />Log out</button></div></aside>
    <main className="admin-main"><header className="admin-topbar"><div className="admin-crumb">OCAI Awards <ChevronRight size={13} /><b>{tab[0].toUpperCase() + tab.slice(1)}</b></div><div className="admin-top-right"><label className="admin-search"><Search size={15} /><input placeholder="Search here..." value={search} onChange={(e) => setSearch(e.target.value)} /></label><div className="admin-header-menus" ref={popoverRef}><div className="admin-header-menu">
      <button className={`notification-btn ${activePopover === "notifications" ? "open" : ""}`} aria-label="Notifications" aria-expanded={activePopover === "notifications"} onClick={() => setActivePopover(activePopover === "notifications" ? "" : "notifications")}><Bell size={17} />{(stats?.pending || 0) > 0 && <i />}</button>
      {activePopover === "notifications" && <div className="admin-popover notification-popover"><div className="admin-popover-heading"><b>Notifications</b><span>{stats?.pending || 0} pending</span></div>{(stats?.recent || []).filter((item) => item.status === "Pending").slice(0, 5).length ? (stats.recent.filter((item) => item.status === "Pending").slice(0, 5).map((item) => <button className="admin-notification-item" key={item._id} onClick={() => { setTab("nominations"); setStatus("Pending"); setSearch(""); setActivePopover(""); setRemarks(item.adminRemarks || ""); setModal({ type: "nomination", item }); }}><span className="notification-indicator" /><span><b>{item.nomineeName}</b><small>Awaiting review · {item.award?.title || "Award nomination"}</small></span><ChevronRight size={14} /></button>)) : <div className="notifications-empty"><Check size={16} /><span>You're all caught up.</span></div>}<button className="notifications-view-all" onClick={() => { setTab("nominations"); setStatus("Pending"); setSearch(""); setActivePopover(""); }}>View pending nominations <ArrowRight size={14} /></button></div>}
      </div><div className="admin-header-menu">
      <button className={`admin-profile-button ${activePopover === "profile" ? "open" : ""}`} aria-label="Administrator profile" aria-expanded={activePopover === "profile"} onClick={() => setActivePopover(activePopover === "profile" ? "" : "profile")}><span className="avatar">{user.name?.[0]?.toUpperCase()}</span><span className="admin-name">{user.name}</span><ChevronDown size={13} /></button>
      {activePopover === "profile" && <div className="admin-popover profile-popover"><div className="profile-popover-user"><span className="avatar">{user.name?.[0]?.toUpperCase()}</span><span><b>{user.name}</b><small>{user.email}</small></span></div><div className="profile-popover-role"><Shield size={14} /> Administrator account</div><button className="profile-settings-link" onClick={() => { setTab("settings"); setSearch(""); setActivePopover(""); }}><Settings size={15} /> Account settings</button><button className="profile-logout-link" onClick={() => { logout(); nav("/"); }}><LogOut size={15} /> Log out</button></div>}
      </div></div></div></header>
      <div className="admin-content">{notice && <div className="notice-success"><Check size={17} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
      {tab === "overview" && <><div className="admin-welcome-banner scroll-reveal reveal-from-left"><div><div className="eyebrow">ADMIN UI · MANAGEMENT CONSOLE</div><h1>Welcome, Admin! <span>✦</span></h1><p>Here's what's happening with OCAI Awards today.</p></div><div className="banner-trophy"><img src="/ocai-awards-trophy.png" alt="" /></div><span className="banner-spark">✦</span></div>
        <div className="admin-stat-grid scroll-reveal reveal-delay-1"><StatCard icon={<Users />} value={stats?.users ?? "—"} label="Total users" accent="blue" /><StatCard icon={<Trophy />} value={stats?.nominations ?? "—"} label="Total nominations" accent="violet" /><StatCard icon={<CircleHelp />} value={stats?.pending ?? "—"} label="Pending review" accent="amber" /><StatCard icon={<Check />} value={stats?.accepted ?? "—"} label="Accepted" accent="mint" /><StatCard icon={<X />} value={stats?.rejected ?? "—"} label="Rejected" accent="rose" /></div>
        <div className="admin-charts"><section className="admin-panel chart-panel scroll-reveal reveal-delay-1"><PanelHeading title="Nomination overview" action={<span className="chart-period">This year <ChevronDown size={13} /></span>} /><MiniChart data={stats?.monthly || []} /></section><section className="admin-panel chart-panel scroll-reveal reveal-delay-2"><PanelHeading title="Status distribution" /><DonutChart stats={stats} /></section></div>
        <div className="admin-lower-grid"><section className="admin-panel scroll-reveal reveal-delay-1"><PanelHeading title="Recent nominations" action={<button className="subtle-link" onClick={() => setTab("nominations")}>View all <ArrowRight size={14} /></button>} /><AdminTable rows={stats?.recent || []} compact onReview={(item) => setModal({ type: "nomination", item })} /></section><section className="admin-panel quick-panel scroll-reveal reveal-delay-2"><PanelHeading title="Quick actions" /><button onClick={() => { setTab("awards"); setModal({ type: "award" }); }}><span className="quick-icon violet"><Plus size={16} /></span><span><b>Create award</b><small>Add a new category</small></span><ChevronRight size={15} /></button><button onClick={() => setTab("users")}><span className="quick-icon blue"><Users size={16} /></span><span><b>View users</b><small>Manage member accounts</small></span><ChevronRight size={15} /></button><button onClick={() => setTab("nominations")}><span className="quick-icon mint"><ClipboardList size={16} /></span><span><b>Review nominations</b><small>See pending submissions</small></span><ChevronRight size={15} /></button></section></div>
      </>}
      {tab === "nominations" && <><AdminPageTitle eyebrow="REVIEW & DECIDE" title="Nomination management" copy="Review submissions and record your decision." /><div className="admin-panel table-panel scroll-reveal reveal-delay-1"><div className="table-toolbar"><div><b>{nominations.total} submissions</b><span> · Search or filter to find a nomination</span></div><select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option>Pending</option><option>Accepted</option><option>Rejected</option></select></div><div className="table-scroll"><AdminTable rows={nominations.items} onReview={(item) => { setModal({ type: "nomination", item }); setRemarks(item.adminRemarks || ""); }} /></div>{loading && <div className="table-loading">Loading records...</div>}<Pagination page={nominations.page} pages={nominations.pages} onChange={loadNominations} /></div></>}
      {tab === "awards" && <><AdminPageTitle eyebrow="CATEGORIES" title="Award management" copy="Create and maintain the categories that celebrate excellence." action={<button className="btn btn-gold" onClick={() => setModal({ type: "award" })}><Plus size={16} /> Create category</button>} /><div className="admin-award-grid">{awards.map((award, i) => <div className={`admin-award-card ${award.accent} scroll-reveal reveal-delay-${(i % 3) + 1}`} key={award._id}><div className="admin-award-top"><span>{award.icon || "🏆"}</span><button className={`toggle ${award.isActive ? "on" : ""}`} aria-label={award.isActive ? "Deactivate category" : "Activate category"} onClick={() => toggleAward(award)}><i /></button></div><h3>{award.title}</h3><p>{award.description}</p><small>{award.eligibility}</small><div className="admin-award-footer"><span className={award.isActive ? "active-label" : "inactive-label"}><i />{award.isActive ? "Active" : "Inactive"}</span><button className="text-link" onClick={() => setModal({ type: "award", award })}>Edit <ArrowRight size={14} /></button></div></div>)}</div></>}
      {tab === "users" && <><AdminPageTitle eyebrow="COMMUNITY" title="Registered users" copy="View member profiles and their nomination activity." /><div className="admin-panel table-panel scroll-reveal reveal-delay-1"><div className="table-toolbar"><b>{users.total} registered users</b></div><div className="table-scroll"><UserTable users={users.items} onView={async (u) => { try { const data = await api(`/admin/users/${u._id}`); setModal({ type: "user", data }); } catch (err) { setNotice(err.message); } }} /></div>{loading && <div className="table-loading">Loading users...</div>}<Pagination page={users.page} pages={users.pages} onChange={loadUsers} /></div></>}
      {tab === "reports" && <><AdminPageTitle eyebrow="INSIGHTS" title="Awards reports" copy="A quick snapshot of this year's nomination outcomes." /><div className="admin-stat-grid scroll-reveal reveal-delay-1"><StatCard icon={<Users />} value={stats?.users ?? "—"} label="Registered users" accent="blue" /><StatCard icon={<Trophy />} value={stats?.nominations ?? "—"} label="Total nominations" accent="violet" /><StatCard icon={<Check />} value={stats?.accepted ?? "—"} label="Accepted" accent="mint" /><StatCard icon={<X />} value={stats?.rejected ?? "—"} label="Rejected" accent="rose" /></div><div className="admin-panel report-panel scroll-reveal reveal-delay-2"><PanelHeading title="Monthly nomination activity" /><MiniChart data={stats?.monthly || []} /></div></>}
      {tab === "settings" && <><AdminPageTitle eyebrow="PREFERENCES" title="Administrator settings" copy="Review your account and award workspace details." /><div className="admin-settings-grid scroll-reveal reveal-delay-1"><section className="admin-panel admin-settings-card"><div className="settings-card-icon"><User size={19} /></div><div><span className="settings-label">SIGNED-IN PROFILE</span><h2>{user.name}</h2><p>{user.email}</p></div><div className="settings-detail-row"><span>Account type</span><b>Administrator</b></div><div className="settings-detail-row"><span>Workspace</span><b>OCAI Awards 2026</b></div></section><section className="admin-panel admin-settings-card"><div className="settings-card-icon violet"><Shield size={19} /></div><div><span className="settings-label">SECURITY</span><h2>Protected access</h2><p>Your administrator tools are available to authorized accounts only.</p></div><div className="settings-detail-row"><span>Session</span><b>Authenticated</b></div><div className="settings-detail-row"><span>Configuration</span><b>Managed by deployment environment</b></div></section><section className="admin-panel admin-settings-card"><div className="settings-card-icon amber"><Bell size={19} /></div><div><span className="settings-label">REVIEW ACTIVITY</span><h2>{stats?.pending ?? "—"} nominations pending</h2><p>New submissions waiting for an administrator decision.</p></div><button className="btn btn-outline settings-action" onClick={() => { setTab("nominations"); setStatus("Pending"); setSearch(""); }}>Review pending nominations <ArrowRight size={14} /></button></section></div></>}
      </div>
    </main>
    {modal && <Modal onClose={() => { setModal(null); setRemarks(""); }}>
      {modal.type === "nomination" && <div className="modal-body"><div className="eyebrow">NOMINATION REVIEW</div><h2>{modal.item.nomineeName}</h2><p className="modal-id">{modal.item.nominationId} · {modal.item.award?.title}</p><div className="modal-detail-grid"><div><small>SUBMITTED BY</small><b>{modal.item.user?.name}</b><span>{modal.item.user?.email}</span></div><div><small>AGE GROUP</small><b>{modal.item.ageGroup}</b><span>{modal.item.mobile}</span></div><div><small>EMAIL</small><b>{modal.item.email}</b></div><div><small>SOCIAL PROFILE</small><b>{modal.item.socialUrl ? <a href={modal.item.socialUrl} target="_blank" rel="noreferrer">Open profile <ArrowRight size={12} /></a> : "Not provided"}</b></div></div><div className="modal-bio"><small>INTRODUCTION</small><p>{modal.item.bio}</p></div>{["8-12", "13-17"].includes(modal.item.ageGroup) && <div className="modal-guardian"><Shield size={16} /><div><small>PARENT / LEGAL GUARDIAN</small><b>{modal.item.guardian?.name} · {modal.item.guardian?.relationship}</b><span>{modal.item.guardian?.mobile}</span></div></div>}<FormField label="Admin remarks"><textarea rows="3" maxLength="1000" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add a note for the review record..." /></FormField><div className="modal-actions"><button className="btn btn-outline" onClick={() => updateStatus(modal.item, "Pending")} disabled={busy || modal.item.status === "Pending"}>Keep pending</button><button className="btn btn-outline" onClick={() => updateStatus(modal.item, "Rejected")} disabled={busy}>Reject</button><button className="btn btn-gold" onClick={() => updateStatus(modal.item, "Accepted")} disabled={busy}>{busy ? "Saving..." : "Accept nomination"} <Check size={15} /></button></div></div>}
      {modal.type === "award" && <form className="modal-body" onSubmit={saveAward}><div className="eyebrow">CATEGORY SETTINGS</div><h2>{modal.award ? "Edit award category" : "Create award category"}</h2><FormField label="Award title" required><input name="title" defaultValue={modal.award?.title} required maxLength={100} placeholder="e.g. Community Champion" /></FormField><FormField label="Description" required><textarea name="description" defaultValue={modal.award?.description} required maxLength={1000} rows="3" /></FormField><FormField label="Eligibility criteria" required><textarea name="eligibility" defaultValue={modal.award?.eligibility} required maxLength={1000} rows="3" /></FormField><div className="field-grid"><FormField label="Icon (emoji)"><input name="icon" defaultValue={modal.award?.icon || "✨"} maxLength={8} /></FormField><FormField label="Accent theme"><select name="accent" defaultValue={modal.award?.accent || "blue"}><option value="blue">Blue</option><option value="violet">Violet</option><option value="rose">Rose</option><option value="mint">Mint</option><option value="amber">Amber</option></select></FormField></div><label className="checkbox-field"><input name="isActive" type="checkbox" defaultChecked={modal.award?.isActive ?? true} /> Active and available for nominations</label><div className="modal-actions"><button type="button" className="btn btn-outline" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-gold" disabled={busy}>{busy ? "Saving..." : "Save category"} <Check size={15} /></button></div></form>}
      {modal.type === "user" && <div className="modal-body"><div className="eyebrow">USER PROFILE</div><h2>{modal.data.user.name}</h2><p className="modal-id">{modal.data.user.email} · Joined {new Date(modal.data.user.createdAt).toLocaleDateString()}</p><h3 className="modal-subheading">Associated nominations ({modal.data.nominations.length})</h3>{modal.data.nominations.map((n) => <NominationRow key={n._id} nomination={n} detailed />)}{!modal.data.nominations.length && <p className="muted-copy">This user has not submitted a nomination yet.</p>}</div>}
    </Modal>}
  </div>;
}

function AdminPageTitle({ eyebrow, title, copy, action }) {
  return <div className="admin-page-title scroll-reveal reveal-from-left"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{copy}</p></div>{action}</div>;
}

function MiniChart({ data }) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const counts = months.map((_, i) => data.find((item) => item._id === i + 1)?.count || 0);
  const max = Math.max(5, ...counts);
  const points = counts.map((count, i) => `${24 + i * 48},${132 - (count / max) * 112}`).join(" ");
  return <div className="mini-chart"><div className="chart-y-labels"><span>{max}</span><span>{Math.round(max / 2)}</span><span>0</span></div><div className="chart-plot"><div className="chart-gridline one" /><div className="chart-gridline two" /><div className="chart-gridline three" /><svg viewBox="0 0 575 150" preserveAspectRatio="none" role="img" aria-label="Monthly nomination activity"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#7985ff" stopOpacity=".32" /><stop offset="100%" stopColor="#7985ff" stopOpacity="0" /></linearGradient></defs><polygon points={`24,145 ${points} 552,145`} fill="url(#chartFill)" /><polyline points={points} fill="none" stroke="#667aff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />{counts.map((count, i) => <circle key={i} cx={24 + i * 48} cy={132 - (count / max) * 112} r="3.5" fill="#fff" stroke="#667aff" strokeWidth="2" />)}</svg><div className="chart-x-labels">{months.map((month) => <span key={month}>{month}</span>)}</div></div></div>;
}

function DonutChart({ stats }) {
  const total = stats?.nominations || 0;
  const accepted = total ? Math.round((stats.accepted / total) * 100) : 0;
  const rejected = total ? Math.round((stats.rejected / total) * 100) : 0;
  const pending = Math.max(0, 100 - accepted - rejected);
  return <div className="donut-wrap"><div className="donut" style={{ "--accepted": `${accepted}%`, "--pending": `${accepted + pending}%` }}><div><b>{total}</b><small>Total</small></div></div><div className="donut-legend"><span><i className="dot-pending" />Pending <b>{pending}%</b></span><span><i className="dot-accepted" />Accepted <b>{accepted}%</b></span><span><i className="dot-rejected" />Rejected <b>{rejected}%</b></span></div></div>;
}

function AdminTable({ rows, compact = false, onReview }) {
  return <table className={`admin-table ${compact ? "compact" : ""}`}><thead><tr><th>Nominee</th><th>Category</th><th>Status</th>{!compact && <th>Submitted</th>}<th>Action</th></tr></thead><tbody>{rows.map((n) => <tr key={n._id}><td><div className="table-person"><span className="table-avatar">{n.nomineeName?.[0]?.toUpperCase() || "?"}</span><div><b>{n.nomineeName}</b><small>{n.nominationId}</small></div></div></td><td>{n.award?.title || "—"}</td><td><StatusPill status={n.status} /></td>{!compact && <td>{new Date(n.createdAt).toLocaleDateString()}</td>}<td><button className="table-action" onClick={() => onReview?.(n)} title="View details"><Eye size={16} /></button></td></tr>)}{!rows.length && <tr><td className="table-empty" colSpan={compact ? 4 : 5}>No nominations found.</td></tr>}</tbody></table>;
}

function UserTable({ users, onView }) {
  return <table className="admin-table"><thead><tr><th>User</th><th>Joined</th><th>Nominations</th><th>Action</th></tr></thead><tbody>{users.map((u) => <tr key={u._id}><td><div className="table-person"><span className="table-avatar">{u.name?.[0]?.toUpperCase()}</span><div><b>{u.name}</b><small>{u.email}</small></div></div></td><td>{new Date(u.createdAt).toLocaleDateString()}</td><td>{u.nominationCount}</td><td><button className="table-action" onClick={() => onView(u)} title="View user"><Eye size={16} /></button></td></tr>)}{!users.length && <tr><td className="table-empty" colSpan="4">No users found.</td></tr>}</tbody></table>;
}

function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return <div className="pagination"><span>Page {page} of {pages}</span><div><button disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /></button><button disabled={page >= pages} onClick={() => onChange(page + 1)}><ChevronRight size={16} /></button></div></div>;
}

function Modal({ children, onClose }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal-card"><button className="modal-close" onClick={onClose}><X size={17} /></button>{children}</section></div>;
}

export default App;
