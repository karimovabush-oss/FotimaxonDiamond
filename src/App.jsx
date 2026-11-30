import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Diamond,
  Heart, Menu, Sparkles, X
} from "lucide-react";

const photos = {
  hero: "https://images.pexels.com/photos/32988525/pexels-photo-32988525.jpeg?auto=compress&cs=tinysrgb&w=2400",
  ring: "/images/dubai-ring.webp",
  necklace: "https://images.pexels.com/photos/32988525/pexels-photo-32988525.jpeg?auto=compress&cs=tinysrgb&w=1600",
  earrings: "/images/dubai-earrings-v3.webp",
  bracelet: "/images/dubai-bracelet-v3.webp",
  story: "https://images.pexels.com/photos/32988525/pexels-photo-32988525.jpeg?auto=compress&cs=tinysrgb&w=2400",
  detail: "/images/dubai-ring.webp"
};

const categories = [
  { name: "Кольца", image: photos.ring, count: "01", note: "Бриллиантовый акцент" },
  { name: "Колье", image: photos.necklace, count: "02", note: "Драгоценное сияние" },
  { name: "Серьги", image: photos.earrings, count: "03", note: "Искусство огранки" },
  { name: "Браслеты", image: photos.bracelet, count: "04", note: "Сияние в движении" }
];

const products = [
  { id: 1, name: "Dubai Royal Oval", category: "Кольца", description: "Крупный овальный центральный камень, сияющая дорожка по шинке и выразительная посадка — вдохновение роскошью Дубая.", image: photos.ring, label: "DUBAI DIAMOND" },
  { id: 2, name: "Royal Cascade", category: "Колье", description: "Многоуровневая композиция из сияющих камней с эффектным центральным подвесом. Парадный акцент для особенного выхода.", image: photos.necklace, label: "DUBAI DIAMOND" },
  { id: 3, name: "Pear Drop Éclat", category: "Серьги", description: "Удлинённый силуэт, грушевидные камни и каскадная посадка создают выразительную игру света при каждом движении.", image: photos.earrings, label: "DUBAI DIAMOND" },
  { id: 4, name: "Eternal Tennis", category: "Браслеты", description: "Непрерывная линия круглых бриллиантовых акцентов — узнаваемая эстетика вечерней роскоши.", image: photos.bracelet, label: "DUBAI DIAMOND" }
];

function BrandMark({ light = false }) {
  return (
    <a className={`brand-mark ${light ? "brand-mark-light" : ""}`} href="#top" aria-label="Fotimaxon Diamond — на главную">
      <span className="brand-symbol"><Diamond size={25} strokeWidth={1.15} /></span>
      <span className="brand-wording">
        <span className="brand-name">FOTIMAXON</span>
        <span className="brand-subtitle">D I A M O N D</span>
      </span>
    </a>
  );
}

function SectionEyebrow({ children }) {
  return <div className="eyebrow"><span />{children}</div>;
}

function App() {
  const [activeCategory, setActiveCategory] = useState("Все");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      document.documentElement.style.setProperty("--scroll-progress", String(Math.min(window.scrollY / 1000, 1)));
      document.documentElement.style.setProperty("--hero-shift", `${Math.min(window.scrollY, 1000) * 0.034}px`);
    };
    const onPointerMove = (event) => {
      document.documentElement.style.setProperty("--pointer-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--pointer-y", `${event.clientY}px`);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  useEffect(() => {
    const targets = document.querySelectorAll(
      ".intro-strip, .section-heading, .collection-card, .product-card, .story-visual, .story-copy, .promise-item, .contact-inner"
    );
    targets.forEach((node) => node.classList.add("reveal-on-scroll"));
    if (!("IntersectionObserver" in window)) {
      targets.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [activeCategory]);

  useEffect(() => {
    document.body.style.overflow = selectedProduct || menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [selectedProduct, menuOpen]);

  const filteredProducts = useMemo(
    () => activeCategory === "Все" ? products : products.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const toggleFavorite = (id) => {
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="site-shell" id="top">
      <div className="topline">
        <span>ЮВЕЛИРНОЕ ИСКУССТВО В ДЕТАЛЯХ</span>
        <span className="topline-center"><Sparkles size={11} /> TASHKENT</span>
        <span>СИЯЙТЕ ПО-СВОЕМУ</span>
      </div>

      <header className={`site-header ${scrolled ? "header-scrolled" : ""}`}>
        <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen(true)} aria-label="Открыть меню"><Menu size={22} /></button>
        <nav className="desktop-nav" aria-label="Основная навигация">
          <a href="#collections">Коллекции</a>
          <a href="#selection">Украшения</a>
        </nav>
        <BrandMark />
        <nav className="desktop-nav desktop-nav-right" aria-label="Дополнительная навигация">
          <a href="#about">О ювелирном доме</a>
          <a href="#contact">Контакты <ArrowUpRight size={12} /></a>
        </nav>
        <a className="header-appointment" href="#contact">Консультация <ArrowUpRight size={14} /></a>
      </header>

      <main>
        <div className="ambient-cursor-glow" aria-hidden="true" />
        <section className="hero">
          <div className="hero-image" />
          <div className="hero-shade" />
          <div className="hero-sparkles" aria-hidden="true">
            {Array.from({ length: 26 }, (_, index) => (
              <span key={index} style={{
                left: `${(index * 37 + 9) % 100}%`,
                top: `${(index * 61 + 7) % 100}%`,
                animationDelay: `${(index % 8) * -0.55}s`,
                animationDuration: `${3.2 + (index % 5) * 0.7}s`
              }} />
            ))}
          </div>
          <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
          <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
          <div className="hero-content page-gutter">
            <SectionEyebrow>DUBAI DIAMOND COLLECTION</SectionEyebrow>
            <h1>Роскошь Дубая.<br /><em>Бриллиантовый свет.</em></h1>
            <p className="hero-copy">Выразительные силуэты, сияние камней и драгоценная эстетика восточной роскоши — в коллекции Fotimaxon Diamond.</p>
            <div className="hero-actions">
              <a href="#selection" className="button button-gold">Открыть коллекцию <ArrowUpRight size={16} /></a>
              <a href="#about" className="text-link-light">О ювелирном доме <ArrowRight size={15} /></a>
            </div>
          </div>
          <div className="hero-side-note"><span>01 / 04</span><i />DESIGNED TO BE REMEMBERED</div>
          <a className="hero-scroll" href="#collections"><span>ПРОКРУТИТЬ</span><ArrowDown size={14} /></a>
          <div className="hero-seal"><span>F</span><small>FD</small></div>
        </section>

        <section className="intro-strip">
          <p>Dubai Diamond — <em>искусство сиять ярче.</em></p>
          <div className="intro-ornament"><span /><Diamond size={16} /><span /></div>
          <p className="intro-caption">FOTIMAXON DIAMOND · TASHKENT</p>
        </section>

        <section className="collections-section section-pad" id="collections">
          <div className="section-heading">
            <div>
              <SectionEyebrow>THE DUBAI DIAMOND EDIT</SectionEyebrow>
              <h2>Коллекции <em>бриллиантового света</em></h2>
            </div>
            <p>Кольца, колье, серьги и браслеты<br />в эстетике роскошных ювелирных домов Дубая.</p>
          </div>
          <div className="collection-grid">
            {categories.map((item) => (
              <a className="collection-card" href="#selection" key={item.name} onClick={() => setActiveCategory(item.name)}>
                <div className="collection-image-wrap">
                  <img src={item.image} alt={item.name} loading="lazy" />
                  <span className="collection-number">{item.count}</span>
                  <span className="collection-arrow"><ArrowUpRight size={19} /></span>
                </div>
                <div className="collection-meta">
                  <div><h3>{item.name}</h3><span>{item.note}</span></div>
                  <span className="collection-count">01 — 04</span>
                </div>
              </a>
            ))}
          </div>
        </section>

        <section className="selection-section section-pad" id="selection">
          <div className="section-heading selection-heading">
            <div>
              <SectionEyebrow>EXCLUSIVE DIAMOND MOOD</SectionEyebrow>
              <h2>Dubai Diamond <em>selection</em></h2>
            </div>
            <p>Четыре направления сияния.<br />Одна эстетика — без компромиссов.</p>
          </div>
          <div className="filter-row" role="group" aria-label="Фильтр украшений">
            {["Все", "Кольца", "Колье", "Серьги", "Браслеты"].map((category) => (
              <button key={category} className={activeCategory === category ? "filter active" : "filter"} onClick={() => setActiveCategory(category)}>{category}</button>
            ))}
            <span className="filter-note">{String(filteredProducts.length).padStart(2, "0")} / 04</span>
          </div>
          <div className="product-grid">
            {filteredProducts.map((item, index) => (
              <article className="product-card" key={item.id} style={{ "--delay": `${index * 90}ms` }}>
                <button className="product-image-button" onClick={() => setSelectedProduct(item)} aria-label={`Подробнее: ${item.name}`}>
                  <img src={item.image} alt={item.name} loading="lazy" />
                  <span className="product-label">{item.label}</span>
                  <span className="product-view">Смотреть <ArrowUpRight size={14} /></span>
                </button>
                <button className={`favorite-button ${favorites.includes(item.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(item.id)} aria-label={favorites.includes(item.id) ? "Убрать из избранного" : "В избранное"}>
                  <Heart size={17} fill={favorites.includes(item.id) ? "currentColor" : "none"} />
                </button>
                <div className="product-info">
                  <div><span className="product-category">{item.category}</span><h3>{item.name}</h3></div>
                  <button className="product-more" onClick={() => setSelectedProduct(item)} aria-label={`Подробнее о ${item.name}`}><ArrowUpRight size={19} /></button>
                </div>
                <div className="product-price">Стоимость и наличие — по запросу</div>
              </article>
            ))}
          </div>
          <div className="selection-footer">
            <span>ПОДБОРКА FOTIMAXON DIAMOND</span>
            <a href="#contact">Получить персональную консультацию <ArrowRight size={15} /></a>
          </div>
        </section>

        <section className="story-section" id="about">
          <div className="story-visual">
            <img src={photos.story} alt="Детали ювелирного украшения" loading="lazy" />
            <div className="story-image-caption"><span>THE BEAUTY IS IN THE DETAILS</span><Diamond size={15} /></div>
          </div>
          <div className="story-copy">
            <SectionEyebrow>THE DUBAI INSPIRED AESTHETIC</SectionEyebrow>
            <h2>Бриллиантовая роскошь,<br /><em>вдохновлённая Дубаем.</em></h2>
            <p className="story-lead">Смелый масштаб, выразительные камни и сияние, которое невозможно не заметить.</p>
            <p className="story-description">Fotimaxon Diamond представляет ювелирную эстетику, вдохновлённую роскошью Дубая: эффектные кольца, сияющие колье, каскадные серьги и теннисные браслеты. Визуальные образы на этой версии сайта — концепт-подача коллекции; фактические характеристики и наличие подтверждаются отдельно.</p>
            <a href="#contact" className="button button-outline">Познакомиться ближе <ArrowUpRight size={16} /></a>
            <div className="story-signature">F<span>.</span>D</div>
          </div>
        </section>

        <section className="promise-section section-pad">
          <div className="promise-heading">
            <SectionEyebrow>THE DUBAI DIAMOND EXPERIENCE</SectionEyebrow>
            <h2>Сияние в каждой <em>драгоценной детали.</em></h2>
          </div>
          <div className="promise-grid">
            <div className="promise-item"><span className="promise-index">01</span><div className="promise-icon"><Diamond size={22} strokeWidth={1.2} /></div><h3>Индивидуальный подход</h3><p>Поможем найти украшение, которое гармонично дополнит ваш стиль и станет личной историей.</p></div>
            <div className="promise-item"><span className="promise-index">02</span><div className="promise-icon"><Sparkles size={22} strokeWidth={1.2} /></div><h3>Внимание к деталям</h3><p>Мы ценим эстетику исполнения, красоту формы и то особое впечатление, которое создают детали.</p></div>
            <div className="promise-item"><span className="promise-index">03</span><div className="promise-icon"><Heart size={22} strokeWidth={1.2} /></div><h3>Моменты на память</h3><p>Украшения для подарков, важных событий и моментов, которые хочется сохранить.</p></div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-glow" />
          <div className="contact-inner">
            <SectionEyebrow>ENTER THE WORLD OF DIAMONDS</SectionEyebrow>
            <h2>Почувствуйте<br /><em>роскошь Дубая.</em></h2>
            <p>Откройте подборку Fotimaxon Diamond и найдите украшение, которое станет главным акцентом вашего образа.</p>
            <a className="button button-gold" href="#selection">Смотреть украшения <ArrowUpRight size={16} /></a>
            <span className="contact-footnote">БУТИК · ТАШКЕНТ</span>
          </div>
          <div className="contact-decoration"><Diamond size={170} strokeWidth={0.45} /></div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand"><BrandMark light /><p>Искусство быть неповторимой.</p></div>
          <div className="footer-nav"><span>НАВИГАЦИЯ</span><a href="#collections">Коллекции</a><a href="#selection">Украшения</a><a href="#about">О ювелирном доме</a></div>
          <div className="footer-nav"><span>СВЯЗЬ</span><a href="#contact">Консультация</a><a href="#top">Наверх ↑</a></div>
          <div className="footer-note"><span>FOTIMAXON DIAMOND</span><p>Создано с любовью к красоте, которая остаётся.</p></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} FOTIMAXON DIAMOND</span><span>MADE TO SHINE <Diamond size={12} /></span><span>ТАШКЕНТ, УЗБЕКИСТАН</span></div>
      </footer>

      {menuOpen && (
        <div className="mobile-menu-overlay" role="dialog" aria-modal="true" aria-label="Мобильное меню">
          <div className="mobile-menu-panel">
            <div className="mobile-menu-head"><BrandMark light /><button className="icon-button" onClick={closeMenu} aria-label="Закрыть меню"><X /></button></div>
            <nav>{[["Коллекции", "#collections"], ["Украшения", "#selection"], ["О ювелирном доме", "#about"], ["Контакты", "#contact"]].map(([label, href]) => <a key={href} href={href} onClick={closeMenu}>{label}<ArrowUpRight size={18} /></a>)}</nav>
            <span className="mobile-menu-caption">FOTIMAXON DIAMOND · TASHKENT</span>
          </div>
          <button className="mobile-menu-backdrop" onClick={closeMenu} aria-label="Закрыть меню" />
        </div>
      )}

      {selectedProduct && (
        <div className="modal-backdrop" role="presentation" onClick={() => setSelectedProduct(null)}>
          <div className="product-modal" role="dialog" aria-modal="true" aria-label={selectedProduct.name} onClick={(event) => event.stopPropagation()}>
            <button className="modal-close icon-button" onClick={() => setSelectedProduct(null)} aria-label="Закрыть"><X size={20} /></button>
            <div className="modal-image"><img src={selectedProduct.image} alt={selectedProduct.name} /></div>
            <div className="modal-copy">
              <SectionEyebrow>{selectedProduct.category}</SectionEyebrow>
              <h2>{selectedProduct.name}</h2>
              <p>{selectedProduct.description}</p>
              <div className="modal-divider" />
              <span className="modal-price">Стоимость и наличие уточняйте у консультанта</span>
              <a href="#contact" className="button button-gold" onClick={() => setSelectedProduct(null)}>Запросить информацию <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;