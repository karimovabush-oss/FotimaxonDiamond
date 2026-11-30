// Existing editorial demo catalog, shared by the Preview adapter and DB seeder.
// Production never falls back to this file when its API or database is unavailable.
export const demoProducts = [
  {
    id: 1, name: "Move Uno", brand: "Messika", type: "Rings", stones: ["Diamond"],
    image: "/images/dubai-ring.webp",
    desc: {
      ru: "Кольцо с выразительной центральной огранкой и бриллиантовым сиянием по шинке.",
      en: "A statement ring with a brilliant-cut centre and a sparkling diamond-set band.",
      uz: "Markaziy nafis qirrali tosh va brilliantlar bilan bezatilgan nafis uzuk."
    }
  },
  {
    id: 2, name: "Move Classique", brand: "Messika", type: "Necklaces", stones: ["Diamond"],
    image: "https://images.pexels.com/photos/32988525/pexels-photo-32988525.jpeg?auto=compress&cs=tinysrgb&w=1800",
    desc: {
      ru: "Изящное колье с бриллиантовым акцентом для повседневного и вечернего образа.",
      en: "An elegant diamond-accent necklace for day-to-evening styling.",
      uz: "Kundalik va kechki obraz uchun brilliant aksentli nafis marjon."
    }
  },
  {
    id: 3, name: "Move Joaillerie", brand: "Messika", type: "Bracelets", stones: ["Diamond", "Sapphire"],
    image: "/images/dubai-bracelet-v3.webp",
    desc: {
      ru: "Браслет с выразительной линией камней и современным силуэтом.",
      en: "A modern bracelet defined by a striking line of precious stones.",
      uz: "Qimmatbaho toshlar qatori va zamonaviy shaklga ega bilaguzuk."
    }
  },
  {
    id: 4, name: "Rose des Vents", brand: "Dior", type: "Pendant", stones: ["Diamond", "Sapphire"],
    image: "/images/dubai-ring.webp",
    desc: {
      ru: "Кулон с графичным мотивом и глубоким цветным акцентом.",
      en: "A pendant with a graphic motif and a rich coloured-stone accent.",
      uz: "Grafik naqsh va chuqur rangli tosh aksentiga ega kulon."
    }
  },
  {
    id: 5, name: "Dior Joaillerie", brand: "Dior", type: "Earrings", stones: ["Diamond", "Amethyst"],
    image: "/images/dubai-earrings-v3.webp",
    desc: {
      ru: "Серьги с сияющими вставками и утончённым цветовым акцентом.",
      en: "Earrings with luminous stones and a refined touch of colour.",
      uz: "Yorqin toshlar va nafis rang aksentiga ega ziraklar."
    }
  },
  {
    id: 6, name: "La D de Dior", brand: "Dior", type: "Watches", stones: ["Diamond", "Sapphire"],
    image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1400&q=90",
    desc: {
      ru: "Ювелирные часы с бриллиантовыми деталями и элегантным циферблатом.",
      en: "A jewellery watch with diamond details and an elegant dial.",
      uz: "Brilliant detallari va nafis siferblatga ega zargarlik soati."
    }
  },
  {
    id: 7, name: "Alhambra Éclat", brand: "Van Cleef & Arpels", type: "Necklaces", stones: ["Diamond", "Emerald"],
    image: "https://images.pexels.com/photos/32988525/pexels-photo-32988525.jpeg?auto=compress&cs=tinysrgb&w=1800",
    desc: {
      ru: "Колье с четырёхлистным мотивом и драгоценными зелёными акцентами.",
      en: "A necklace with a four-leaf motif and precious green accents.",
      uz: "To‘rt bargli naqsh va yashil qimmatbaho tosh aksentlariga ega marjon."
    }
  },
  {
    id: 8, name: "Perlée Signature", brand: "Van Cleef & Arpels", type: "Rings", stones: ["Diamond", "Garnet"],
    image: "/images/dubai-ring.webp",
    desc: {
      ru: "Кольцо с деликатной фактурой и выразительным цветным камнем.",
      en: "A ring with delicate texture and a distinctive coloured gemstone.",
      uz: "Nafis tekstura va yorqin rangli qimmatbaho toshga ega uzuk."
    }
  },
  {
    id: 9, name: "Charms Joaillerie", brand: "Van Cleef & Arpels", type: "Watches", stones: ["Diamond", "Ruby"],
    image: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1400&q=90",
    desc: {
      ru: "Часы с декоративными драгоценными акцентами и утончённой подачей.",
      en: "A watch with decorative gemstone accents and a refined finish.",
      uz: "Bezakli qimmatbaho tosh aksentlari va nafis ko‘rinishga ega soat."
    }
  },
  {
    id: 10, name: "Emerald Royal", brand: "Baku Brilliant", type: "Rings", stones: ["Diamond", "Emerald"],
    image: "/images/dubai-ring.webp",
    desc: {
      ru: "Кольцо с центральным изумрудным акцентом и бриллиантовым обрамлением.",
      en: "A ring centred on an emerald accent framed by brilliant diamonds.",
      uz: "Markazida zumrad aksenti va brilliant gardishli uzuk."
    }
  },
  {
    id: 11, name: "Sapphire Wings", brand: "Baku Brilliant", type: "Earrings", stones: ["Diamond", "Sapphire"],
    image: "/images/dubai-earrings-v3.webp",
    desc: {
      ru: "Серьги с глубокими синими оттенками сапфиров и сияющими деталями.",
      en: "Earrings featuring deep blue sapphire tones and brilliant details.",
      uz: "To‘q ko‘k safir tuslari va yaltiragan detallarga ega ziraklar."
    }
  },
  {
    id: 12, name: "Topaz Bloom", brand: "Baku Brilliant", type: "Brooches", stones: ["Diamond", "Topaz"],
    image: "/images/dubai-ring.webp",
    desc: {
      ru: "Брошь с ярким полудрагоценным камнем в бриллиантовой оправе.",
      en: "A brooch with a vivid semi-precious stone in a diamond setting.",
      uz: "Brilliant gardishdagi yorqin yarim qimmatbaho toshli brosh."
    }
  }
];
