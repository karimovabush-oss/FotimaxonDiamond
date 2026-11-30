import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, ChevronUp,
  Diamond, Gem, Heart, Menu, Search, SlidersHorizontal, Sparkles, X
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

const productTypes = [
  "Кольца", "Серьги", "Подвесы", "Шармы", "Браслеты",
  "Колье и цепи", "Броши", "Часы", "Другое"
];

const brands = ["Messika", "Dior", "Van Cleef & Arpels", "Baku Brilliant"];

const gemstones = [
  "Бриллиант", "Изумруд", "Сапфир", "Рубин",
  "Аметист", "Топаз", "Хризолит", "Цитрин", "Гранат"
];

const categories = [
  { name: "Кольца", image: photos.ring, count: "01", note: "Бриллиантовый акцент" },
  { name: "Серьги", image: photos.earrings, count: "02", note: "Искусство огранки" },
  { name: "Колье и цепи", image: photos.necklace, count: "03", note: "Драгоценное сияние" },
  { name: "Часы", image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=90", count: "04", note: "Ювелирная механика" }
];

const products = [
  { id: 1, name: "Move Uno", brand: "Messika", category: "Кольца", stones: ["Бриллиант"], description: "Лаконичное кольцо с подвижными бриллиантовыми акцентами в современной ювелирной эстетике.", image: photos.ring, label: "MESSIKA", created: 12 },
  { id: 2, name: "Move Classique", brand: "Messika", category: "Колье и цепи", stones: ["Бриллиант"], description: "Изящное колье с лаконичным бриллиантовым мотивом для повседневного и вечернего образа.", image: photos.necklace, label: "MESSIKA", created: 11 },
  { id: 3, name: "Move Joaillerie", brand: "Messika", category: "Браслеты", stones: ["Бриллиант", "Сапфир"], description: "Браслет с выразительной дорожкой камней и современным силуэтом.", image: photos.bracelet, label: "MESSIKA", created: 10 },
  { id: 4, name: "Rose des Vents", brand: "Dior", category: "Подвесы", stones: ["Бриллиант", "Сапфир"], description: "Подвес с графичным мотивом и цветным драгоценным акцентом.", image: photos.detail, label: "DIOR", created: 9 },
  { id: 5, name: "Dior Joaillerie", brand: "Dior", category: "Серьги", stones: ["Бриллиант", "Аметист"], description: "Парные серьги с сияющими вставками и насыщенным цветовым акцентом.", image: photos.earrings, label: "DIOR", created: 8 },
  { id: 6, name: "La D de Dior", brand: "Dior", category: "Часы", stones: ["Бриллиант", "Сапфир"], description: "Ювелирные часы с бриллиантовыми деталями и элегантным циферблатом.", image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=90", label: "DIOR", created: 7 },
  { id: 7, name: "Alhambra Éclat", brand: "Van Cleef & Arpels", category: "Колье и цепи", stones: ["Бриллиант", "Изумруд"], description: "Колье с узнаваемым четырёхлистным мотивом и драгоценными зелёными акцентами.", image: photos.necklace, label: "VAN CLEEF & ARPELS", created: 6 },
  { id: 8, name: "Perlée Signature", brand: "Van Cleef & Arpels", category: "Кольца", stones: ["Бриллиант", "Гранат"], description: "Кольцо с деликатной фактурой и выразительным цветным камнем.", image: photos.ring, label: "VAN CLEEF & ARPELS", created: 5 },
  { id: 9, name: "Charms Joaillerie", brand: "Van Cleef & Arpels", category: "Часы", stones: ["Бриллиант", "Рубин"], description: "Часы с декоративными драгоценными акцентами и утончённой подачей.", image: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=90", label: "VAN CLEEF & ARPELS", created: 4 },
  { id: 10, name: "Emerald Royal", brand: "Baku Brilliant", category: "Кольца", stones: ["Бриллиант", "Изумруд"], description: "Кольцо с центральным изумрудом и бриллиантовым обрамлением.", image: photos.ring, label: "BAKU BRILLIANT", created: 3 },
  { id: 11, name: "Sapphire Wings", brand: "Baku Brilliant", category: "Серьги", stones: ["Бриллиант", "Сапфир"], description: "Серьги с глубоким синим оттенком сапфиров и сияющими акцентами.", image: photos.earrings, label: "BAKU BRILLIANT", created: 2 },
  { id: 12, name: "Topaz Bloom", brand: "Baku Brilliant", category: "Броши", stones: ["Бриллиант", "Топаз"], description: "Брошь с ярким полудрагоценным камнем в бриллиантовой оправе.", image: photos.detail, label: "BAKU BRILLIANT", created: 1 }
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
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectedStones, setSelectedStones] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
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

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("ru");
    const result = products.filter((item) => {
      const categoryMatch = activeCategory === "Все" || item.category === activeCategory;
      const brandMatch = selectedBrands.length === 0 || selectedBrands.includes(item.brand);
      const stoneMatch = selectedStones.length === 0 || selectedStones.some((stone) => item.stones.includes(stone));
      const textMatch = !query || [item.name, item.brand, item.category, item.description, ...item.stones]
        .join(" ").toLocaleLowerCase("ru").includes(query);
      return categoryMatch && brandMatch && stoneMatch && textMatch;
    });
    if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    else if (sortBy === "brand") result.sort((a, b) => a.brand.localeCompare(b.brand, "ru"));
    else result.sort((a, b) => b.created - a.created);
    return result;
  }, [activeCategory, selectedBrands, selectedStones, searchQuery, sortBy]);

  const toggleFilter = (value, setter) => {
    setter((current) => current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value]);
  };

  const clearCatalogFilters = () => {
    setActiveCategory("Все");
    setSelectedBrands([]);
    setSelectedStones([]);
    setSearchQuery("");
    setSortBy("newest");
  };

  const countByBrand = (brand) => products.filter((item) => item.brand === brand).length;
  const countByType = (type) => products.filter((item) => item.category === type).length;
  const countByStone = (stone) => products.filter((item) => item.stones.includes(stone)).length;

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
              <SectionEyebrow>FOTIMAXON DIAMOND CATALOG</SectionEyebrow>
              <h2>Каталог <em>украшений</em></h2>
            </div>
            <p>Выбирайте по типу изделия, бренду<br />и драгоценным или полудрагоценным вставкам.</p>
          </div>
          <div className="catalog-assurance">
            <div><Gem size={18} /><span>Золото 750 пробы</span></div>
            <i />
            <div><Diamond size={18} /><span>Бриллианты в каждом изделии</span></div>
            <i />
            <div><Sparkles size={18} /><span>Драгоценные и полудрагоценные вставки</span></div>
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-search">
              <Search size={17} />
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Поиск по названию, бренду или камню" aria-label="Поиск по каталогу" />
              {searchQuery && <button onClick={() => setSearchQuery("")} aria-label="Очистить поиск"><X size={15} /></button>}
            </div>
            <div className="catalog-sort">
              <span>Сортировка</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Сортировка каталога">
                <option value="newest">Сначала новые</option>
                <option value="name">По названию</option>
                <option value="brand">По бренду</option>
              </select>
            </div>
          </div>

          <div className="catalog-layout">
            <aside className="catalog-sidebar" aria-label="Фильтры каталога">
              <div className="sidebar-heading"><SlidersHorizontal size={16} /><span>Фильтры</span><button onClick={clearCatalogFilters}>Сбросить</button></div>
              <details className="filter-group" open>
                <summary>Бренд <ChevronDown size={15} /></summary>
                <div className="filter-options">
                  {brands.map((brand) => (
                    <label key={brand} className="filter-option">
                      <input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleFilter(brand, setSelectedBrands)} />
                      <span>{brand}</span><small>{countByBrand(brand)}</small>
                    </label>
                  ))}
                </div>
              </details>
              <details className="filter-group" open>
                <summary>Тип изделия <ChevronDown size={15} /></summary>
                <div className="filter-options">
                  {productTypes.map((type) => (
                    <label key={type} className="filter-option">
                      <input type="checkbox" checked={activeCategory === type} onChange={() => setActiveCategory(activeCategory === type ? "Все" : type)} />
                      <span>{type}</span><small>{countByType(type)}</small>
                    </label>
                  ))}
                </div>
              </details>
              <details className="filter-group" open>
                <summary>Вставки <ChevronDown size={15} /></summary>
                <div className="filter-options">
                  {gemstones.map((stone) => (
                    <label key={stone} className="filter-option">
                      <input type="checkbox" checked={selectedStones.includes(stone)} onChange={() => toggleFilter(stone, setSelectedStones)} />
                      <span>{stone}</span><small>{countByStone(stone)}</small>
                    </label>
                  ))}
                </div>
              </details>
              <div className="sidebar-note"><Diamond size={17} /><p>Все изделия — из золота 750 пробы с бриллиантами. Дополнительные вставки указаны в карточках.</p></div>
            </aside>

            <div className="catalog-results">
              <div className="catalog-categories" role="group" aria-label="Категории изделий">
                {["Все", ...productTypes].map((category) => (
                  <button key={category} className={activeCategory === category ? "category-chip active" : "category-chip"} onClick={() => setActiveCategory(category)}>{category}</button>
                ))}
              </div>
              <div className="catalog-result-count">
                <span>Найдено <strong>{filteredProducts.length}</strong> изделий</span>
                {(selectedBrands.length > 0 || selectedStones.length > 0 || activeCategory !== "Все" || searchQuery) &&
                  <button onClick={clearCatalogFilters}>Очистить фильтры <X size={13} /></button>}
              </div>
              {filteredProducts.length > 0 ? (
                <div className="product-grid catalog-product-grid">
                  {filteredProducts.map((item, index) => (
                    <article className="product-card catalog-product-card" key={item.id} style={{ "--delay": `${index * 45}ms` }}>
                      <button className="product-image-button" onClick={() => setSelectedProduct(item)} aria-label={`Подробнее: ${item.name}`}>
                        <img src={item.image} alt={item.name} loading="lazy" />
                        <span className="product-label">{item.label}</span>
                        <span className="product-view">Подробнее <ArrowUpRight size={14} /></span>
                      </button>
                      <button className={`favorite-button ${favorites.includes(item.id) ? "is-favorite" : ""}`} onClick={() => toggleFavorite(item.id)} aria-label={favorites.includes(item.id) ? "Убрать из избранного" : "В избранное"}>
                        <Heart size={17} fill={favorites.includes(item.id) ? "currentColor" : "none"} />
                      </button>
                      <div className="catalog-product-meta"><span>{item.brand}</span><small>{item.category}</small></div>
                      <div className="product-info">
                        <div><h3>{item.name}</h3></div>
                        <button className="product-more" onClick={() => setSelectedProduct(item)} aria-label={`Подробнее о ${item.name}`}><ArrowUpRight size={19} /></button>
                      </div>
                      <div className="catalog-stones">{item.stones.join(" · ")}</div>
                      <div className="catalog-product-spec">750 проба золота <span>·</span> бриллианты</div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="catalog-empty"><Gem size={28} /><h3>Ничего не найдено</h3><p>Измените фильтры или поисковый запрос.</p><button className="button button-outline" onClick={clearCatalogFilters}>Сбросить фильтры</button></div>
              )}
              <div className="catalog-demo-note">Демонстрационная подборка. Фотографии и названия позиций будут заменены на фактический ассортимент Fotimaxon Diamond.</div>
            </div>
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
              <SectionEyebrow>{selectedProduct.brand} · {selectedProduct.category}</SectionEyebrow>
              <h2>{selectedProduct.name}</h2>
              <p>{selectedProduct.description}</p>
              <div className="modal-product-specs">
                <span><Gem size={15} /> Золото 750 пробы</span>
                <span><Diamond size={15} /> Бриллианты</span>
                <span><Sparkles size={15} /> {selectedProduct.stones.join(", ")}</span>
              </div>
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