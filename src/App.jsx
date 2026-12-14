import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Diamond,
  Gem, Heart, Instagram, Menu, Search, Send, SlidersHorizontal, Sparkles,
  X, MapPin, Mail, Phone, MessageCircle, Clock3
} from "lucide-react";
import { productImageUrl } from "./lib/productImage.js";
import ResolutionAwareImage from "./ResolutionAwareImage.jsx";
import {
  getCatalogSnapshot, retryCatalogStore, startCatalogStore,
  stopCatalogStore, subscribeToCatalogState, refreshCatalogStore
} from "./lib/catalogStore.js";
import useCustomer from "./customer/useCustomer.js";
import CustomerTools from "./customer/CustomerTools.jsx";
import CustomerToast from "./customer/CustomerToast.jsx";
import getCustomerMessages from "./customer/messages.js";
const CustomerPages = lazy(() => import("./customer/CustomerPages.jsx"));
const AdminRoute = lazy(() => import("./customer/AdminRoute.jsx"));

const photos = {
  hero: "/images/hero-jewelry-set.png",
  collections: [
    { image: "/images/hero-jewelry-set.png", width: 1199, height: 1312 },
    { image: "/images/collections/fleur-de-lune.png", width: 1199, height: 1312 },
    { image: "/images/collections/infinity-diamond.png", width: 1086, height: 1448 },
    { image: "/images/collections/eternal-glow.png", width: 1086, height: 1448 }
  ],
  story: "/images/collections/wild-luxe.png",
  watch: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1400&q=90",
  watchGold: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1400&q=90"
};

const storeMapSearch = encodeURIComponent(
  "Vosiq Mirzo, 15/1 Bunyodkor Avenue, Chilanzar District, Tashkent, Uzbekistan"
);
const mapProviders = [
  { key: "mapYandex", href: "https://yandex.uz/maps/org/vosiq_mirzo/45782225576/", mark: "Y" },
  { key: "mapGoogle", href: `https://www.google.com/maps/search/?api=1&query=${storeMapSearch}`, mark: "G" },
  { key: "mapApple", href: `https://maps.apple.com/?q=${storeMapSearch}`, mark: "A" },
  { key: "map2gis", href: `https://2gis.uz/tashkent/search/${encodeURIComponent("Vosiq Mirzo, Bunyodkor 15/1")}`, mark: "2" }
];

const productTypes = [
  "Rings", "Earrings", "Pendant", "Bracelets",
  "Necklaces", "Chains", "Brooches", "Watches", "Other"
];

const brands = ["Messika", "Dior", "Van Cleef & Arpels", "Baku Brilliant"];
const gemstones = [
  "Diamond", "Emerald", "Sapphire", "Ruby", "Amethyst",
  "Topaz", "Peridot", "Citrine", "Garnet"
];

const i18n = {
  ru: {
    navHome: "Главная", navCatalog: "Каталог", navAbout: "О бренде", navContacts: "Контакты",
    appointment: "Консультация", topLine: "ЮВЕЛИРНОЕ ИСКУССТВО В ДЕТАЛЯХ", city: "ТАШКЕНТ",
    heroEyebrow: "ЮВЕЛИРНЫЙ МАГАЗИН В ТАШКЕНТЕ", heroTitle: "Искусство совершенства.", heroTitleEm: "Вечность в каждом бриллианте.",
    heroCopy: "Откройте мир исключительных ювелирных украшений, где каждая деталь создана для тех, кто ценит истинную роскошь.",
    heroButton: "ОТКРЫТЬ КАТАЛОГ", heroAbout: "О БРЕНДЕ", brandSlogan: "Создано, чтобы сиять.", scroll: "ПРОКРУТИТЬ",
    editorialGroups: ["ÉCLAT ROYAL", "FLEUR DE LUNE", "INFINITY DIAMOND", "ETERNAL GLOW"],
    collectionSubtitles: ["Королевское сияние", "Цветок Луны", "Бесконечное сияние", "Вечное сияние"],
    collectionLabel: "КОЛЛЕКЦИЯ",
    collectionMaterial: "Золото 750 пробы и бриллианты",
    wildLuxeName: "WILD LUXE", wildLuxeSubtitle: "Дикая роскошь",
    wildLuxeImageAlt: "Комплект WILD LUXE: колье, серьги, браслет и кольцо.",
    intro: "Fotimaxon Diamond —", introEm: "искусство сиять ярче.",
    collectionEyebrow: "THE DUBAI DIAMOND EDIT", collectionTitle: "Коллекции", collectionTitleEm: "бриллиантового света",
    collectionCopy: "Выберите направление и откройте для себя мир Fotimaxon Diamond.",
    collectionNotes: ["Бриллиантовый акцент", "Искусство огранки", "Драгоценное сияние", "Ювелирная механика"],
    aboutEyebrow: "ИСТОРИЯ FOTIMAXON DIAMOND", aboutTitle: "О бренде", aboutTitleEm: "Fotimaxon Diamond.",
    aboutLead: "Смелый масштаб, выразительные камни и сияние, которое невозможно не заметить.",
    aboutText: "Fotimaxon Diamond — пространство ювелирной эстетики, где встречаются золото 750 пробы, бриллианты и выразительные драгоценные и полудрагоценные вставки. Каждое украшение раскрывает характер через форму, свет и детали.",
    aboutButton: "Подробнее о бренде", promiseEyebrow: "THE FOTIMAXON EXPERIENCE", promiseTitle: "Красота в каждой", promiseTitleEm: "драгоценной детали.",
    promises: [
      ["Индивидуальный подход", "Поможем найти украшение, которое гармонично дополнит ваш стиль."],
      ["Внимание к деталям", "Ценим эстетику исполнения, красоту формы и качество каждой детали."],
      ["Моменты на память", "Украшения для подарков, важных событий и особенных моментов."]
    ],
    homeCtaEyebrow: "ENTER THE WORLD OF DIAMONDS", homeCtaTitle: "Почувствуйте", homeCtaTitleEm: "роскошь Дубая.",
    homeCtaCopy: "Откройте каталог Fotimaxon Diamond и найдите украшение, которое станет частью вашей истории.",
    viewCatalog: "Смотреть каталог", footerTag: "Искусство быть неповторимой.", footerNav: "НАВИГАЦИЯ",
    footerContact: "СВЯЗЬ", footerConsult: "Связаться с нами", footerTop: "Наверх ↑",
    footerMade: "СОЗДАНО, ЧТОБЫ СИЯТЬ", footerCity: "ТАШКЕНТ, УЗБЕКИСТАН",
    catalogEyebrow: "FOTIMAXON DIAMOND COLLECTION", catalogTitle: "Каталог украшений",
    catalogIntro: "Золото 750 пробы, бриллианты и тщательно подобранные драгоценные и полудрагоценные камни.",
    catalogLoading: "Загружаем каталог…", catalogRefreshing: "Обновляем каталог в фоне…",
    catalogUnavailable: "Каталог временно недоступен. Попробуйте позже.", retryCatalog: "Повторить",
    photoUnavailable: "Фотография временно недоступна",
    gold750: "Золото 750 пробы", diamondsEvery: "Бриллианты в каждом изделии", stoneVariety: "Драгоценные и полудрагоценные вставки",
    searchPlaceholder: "Поиск по названию, бренду или камню", sortLabel: "Сортировка",
    sortNewest: "Сначала новые", sortName: "По названию", sortBrand: "По бренду",
    filters: "Фильтры", reset: "Сбросить", brand: "Бренд", type: "Тип изделия", stones: "Вставки",
    all: "Все", found: "Найдено", products: "изделий", clear: "Очистить фильтры", details: "Подробнее",
    goldSpec: "750 проба золота", diamondSpec: "бриллианты", price: "Стоимость и наличие — по запросу",
    demo: "Демонстрационная подборка. Названия и фотографии служат примером оформления каталога. Фактический ассортимент, бренд, характеристики и наличие необходимо подтвердить перед публикацией.",
    emptyTitle: "Ничего не найдено", emptyCopy: "Измените фильтры или поисковый запрос.", resetFilters: "Сбросить фильтры",
    contactEyebrow: "WE WOULD LOVE TO HEAR FROM YOU", contactTitle: "Свяжитесь", contactTitleEm: "с нами.",
    contactIntro: "Мы поможем подобрать украшение, ответим на вопросы о коллекции и организуем персональную консультацию.",
    socialTitle: "Мы на связи", socialCopy: "Выберите удобный способ связаться с Fotimaxon Diamond.",
    telegramChannel: "Telegram-канал", telegramChannelCopy: "Коллекции, новые поступления и новости бренда.",
    telegramDirect: "Личные сообщения", telegramDirectCopy: "Напишите консультанту для подбора украшения и уточнения деталей.",
    instagram: "Instagram", instagramCopy: "Официальный Instagram Fotimaxon — новости, украшения и новые коллекции.",
    instagramHandle: "@_fotimaxon_zuxraxon_", phoneValue: "+998 97 700 79 97", callUs: "Позвонить", whatsapp: "Написать в WhatsApp",
    location: "Адрес магазина", locationValue: "Ташкент, Чиланзарский район, проспект Бунёдкор, 15/1",
    openMaps: "Выбрать карту", mapChooserTitle: "Выберите карту",
    mapChooserHint: "Откройте адрес магазина Vosiq Mirzo в удобном приложении.",
    mapYandex: "Яндекс Карты", mapGoogle: "Google Maps", mapApple: "Apple Карты", map2gis: "2GIS", mapOpen: "Открыть",
    hours: "Часы работы", hoursValue: "Понедельник–воскресенье, с 10:00 до 19:30",
    phone: "Телефон / WhatsApp", email: "Электронная почта", pending: "Контакт будет добавлен после подтверждения",
    writeTelegram: "Написать в Telegram", openChannel: "Открыть канал", sendMessage: "Отправить сообщение",
    contactNote: "Свяжитесь с нами по телефону, в WhatsApp, Telegram или Instagram.",
    modalRequest: "Запросить информацию", modalDetails: "Характеристики", modalGold: "Золото 750 пробы",
    close: "Закрыть", noPrice: "Стоимость и наличие уточняйте у консультанта",
    language: "Язык"
  },
  en: {
    navHome: "Home", navCatalog: "Catalog", navAbout: "About the Brand", navContacts: "Contact",
    appointment: "Book a consultation", topLine: "THE ART OF FINE JEWELLERY", city: "TASHKENT",
    heroEyebrow: "JEWELRY STORE IN TASHKENT", heroTitle: "The art of perfection.", heroTitleEm: "Eternity in every diamond.",
    heroCopy: "Discover exceptional jewellery, where every detail is made for those who recognize true luxury.",
    heroButton: "EXPLORE THE CATALOG", heroAbout: "ABOUT THE BRAND", brandSlogan: "Made to shine.", scroll: "SCROLL",
    editorialGroups: ["ÉCLAT ROYAL", "FLEUR DE LUNE", "INFINITY DIAMOND", "ETERNAL GLOW"],
    collectionSubtitles: ["Royal Radiance", "Flower of the Moon", "Endless Brilliance", "Eternal Glow"],
    collectionLabel: "COLLECTION",
    collectionMaterial: "750 gold and diamonds",
    wildLuxeName: "WILD LUXE", wildLuxeSubtitle: "Wild Luxury",
    wildLuxeImageAlt: "WILD LUXE jewellery set with a necklace, earrings, bracelet and ring.",
    intro: "Fotimaxon Diamond —", introEm: "the art of shining brighter.",
    collectionEyebrow: "THE DUBAI DIAMOND EDIT", collectionTitle: "Collections of", collectionTitleEm: "brilliant light",
    collectionCopy: "Choose a category and discover the world of Fotimaxon Diamond.",
    collectionNotes: ["A touch of diamonds", "The art of cutting", "Precious brilliance", "Jewellery timepieces"],
    aboutEyebrow: "THE FOTIMAXON DIAMOND STORY", aboutTitle: "About the Brand", aboutTitleEm: "Fotimaxon Diamond.",
    aboutLead: "Bold proportions, expressive stones and brilliance that cannot go unnoticed.",
    aboutText: "Fotimaxon Diamond is a jewellery destination where 750 gold, diamonds and carefully selected precious and semi-precious stones meet. Every piece expresses its character through form, light and detail.",
    aboutButton: "About the Brand", promiseEyebrow: "THE FOTIMAXON EXPERIENCE", promiseTitle: "Beauty in every", promiseTitleEm: "precious detail.",
    promises: [
      ["A personal approach", "We help you find a piece that complements your individual style."],
      ["Attention to detail", "We value fine craftsmanship, beautiful forms and thoughtful details."],
      ["Made for memories", "Jewellery for meaningful gifts, celebrations and moments to remember."]
    ],
    homeCtaEyebrow: "ENTER THE WORLD OF DIAMONDS", homeCtaTitle: "Experience", homeCtaTitleEm: "Dubai luxury.",
    homeCtaCopy: "Explore the Fotimaxon Diamond catalog and find a piece that becomes part of your story.",
    viewCatalog: "View the catalog", footerTag: "The art of being unique.", footerNav: "NAVIGATION",
    footerContact: "CONTACT", footerConsult: "Get in touch", footerTop: "Back to top ↑",
    footerMade: "MADE TO SHINE", footerCity: "TASHKENT, UZBEKISTAN",
    catalogEyebrow: "FOTIMAXON DIAMOND COLLECTION", catalogTitle: "Jewellery catalog",
    catalogIntro: "750 gold, diamonds and a considered selection of precious and semi-precious stones.",
    catalogLoading: "Loading the catalog…", catalogRefreshing: "Refreshing the catalog in the background…",
    catalogUnavailable: "The catalog is temporarily unavailable. Please try again later.", retryCatalog: "Try again",
    photoUnavailable: "Photo temporarily unavailable",
    gold750: "750 gold", diamondsEvery: "Diamonds in every piece", stoneVariety: "Precious & semi-precious stones",
    searchPlaceholder: "Search by name, brand or gemstone", sortLabel: "Sort by",
    sortNewest: "Latest first", sortName: "Name", sortBrand: "Brand",
    filters: "Filters", reset: "Reset", brand: "Brand", type: "Jewellery type", stones: "Gemstones",
    all: "All", found: "Found", products: "pieces", clear: "Clear filters", details: "View details",
    goldSpec: "750 gold", diamondSpec: "diamonds", price: "Price and availability on request",
    demo: "Demonstration selection. Product names and photos illustrate the catalog layout. Actual assortment, brand, specifications and availability must be confirmed before publication.",
    emptyTitle: "No items found", emptyCopy: "Try changing the filters or search query.", resetFilters: "Reset filters",
    contactEyebrow: "WE WOULD LOVE TO HEAR FROM YOU", contactTitle: "Get in", contactTitleEm: "touch.",
    contactIntro: "We will help you choose a piece, answer questions about the collection and arrange a personal consultation.",
    socialTitle: "Connect with us", socialCopy: "Choose the most convenient way to contact Fotimaxon Diamond.",
    telegramChannel: "Telegram channel", telegramChannelCopy: "Collections, new arrivals and brand updates.",
    telegramDirect: "Direct messages", telegramDirectCopy: "Message our consultant for assistance and product details.",
    instagram: "Instagram", instagramCopy: "Follow Fotimaxon for jewellery, new collections and brand updates.",
    instagramHandle: "@_fotimaxon_zuxraxon_", phoneValue: "+998 97 700 79 97", callUs: "Call", whatsapp: "Message on WhatsApp",
    location: "Store Address", locationValue: "Tashkent, Chilanzar District, 15/1 Bunyodkor Avenue",
    openMaps: "Choose a map", mapChooserTitle: "Choose a map",
    mapChooserHint: "Open the Vosiq Mirzo store address in your preferred map app.",
    mapYandex: "Yandex Maps", mapGoogle: "Google Maps", mapApple: "Apple Maps", map2gis: "2GIS", mapOpen: "Open",
    hours: "Opening hours", hoursValue: "Monday–Sunday, 10:00–19:30",
    phone: "Phone / WhatsApp", email: "Email", pending: "Contact details will be added once confirmed",
    writeTelegram: "Message on Telegram", openChannel: "Open channel", sendMessage: "Send a message",
    contactNote: "Contact us by phone, WhatsApp, Telegram or Instagram.",
    modalRequest: "Request information", modalDetails: "Details", modalGold: "750 gold",
    close: "Close", noPrice: "Ask our consultant for price and availability",
    language: "Language"
  },
  uz: {
    navHome: "Bosh sahifa", navCatalog: "Katalog", navAbout: "Brend haqida", navContacts: "Aloqa",
    appointment: "Maslahat olish", topLine: "ZARGARLIK SAN’ATI — HAR BIR DETALDA", city: "TOSHKENT",
    heroEyebrow: "TOSHKENTDAGI ZARGARLIK DO‘KONI", heroTitle: "Mukammallik san’ati.", heroTitleEm: "Har bir brilliantda abadiyat.",
    heroCopy: "Har bir detali haqiqiy hashamatni qadrlaydiganlar uchun yaratilgan betakror zargarlik buyumlari olamini kashf eting.",
    heroButton: "KATALOGNI OCHISH", heroAbout: "BREND HAQIDA", brandSlogan: "Porlash uchun yaratilgan.", scroll: "PASTGA",
    editorialGroups: ["ÉCLAT ROYAL", "FLEUR DE LUNE", "INFINITY DIAMOND", "ETERNAL GLOW"],
    collectionSubtitles: ["Qirollik jilosi", "Oy guli", "Cheksiz porlash", "Abadiy jilo"],
    collectionLabel: "KOLLEKSIYA",
    collectionMaterial: "750 probali oltin va brilliantlar",
    wildLuxeName: "WILD LUXE", wildLuxeSubtitle: "Yovvoyi hashamat",
    wildLuxeImageAlt: "WILD LUXE taqinchoqlar to‘plami: marjon, ziraklar, bilaguzuk va uzuk.",
    intro: "Fotimaxon Diamond —", introEm: "yanada yorqin porlash san’ati.",
    collectionEyebrow: "THE DUBAI DIAMOND EDIT", collectionTitle: "Brilliant", collectionTitleEm: "jilosidagi kolleksiyalar",
    collectionCopy: "Yo‘nalishni tanlang va Fotimaxon Diamond olamini kashf eting.",
    collectionNotes: ["Brilliant jilosi", "Qirralar san’ati", "Qimmatbaho yaltirash", "Zargarlik soatlari"],
    aboutEyebrow: "FOTIMAXON DIAMOND TARIXI", aboutTitle: "Brend haqida", aboutTitleEm: "Fotimaxon Diamond.",
    aboutLead: "Dadillik bilan tanlangan shakllar, yorqin toshlar va ko‘zga tashlanadigan jilo.",
    aboutText: "Fotimaxon Diamond — 750 probali oltin, brilliantlar hamda saralangan qimmatbaho va yarim qimmatbaho toshlar uyg‘unlashgan zargarlik olami. Har bir taqinchoq o‘z xarakterini shakl, nur va detallarda namoyon etadi.",
    aboutButton: "Brend haqida", promiseEyebrow: "THE FOTIMAXON EXPERIENCE", promiseTitle: "Har bir qimmatbaho", promiseTitleEm: "detalda go‘zallik.",
    promises: [
      ["Individual yondashuv", "Uslubingizga mos taqinchoqni tanlashda yordam beramiz."],
      ["Har bir detalga e’tibor", "Nafis mahorat, chiroyli shakl va puxta detallarga qadriyat sifatida qaraymiz."],
      ["Unutilmas lahzalar", "Sovg‘alar, muhim sanalar va esda qolarli onlar uchun taqinchoqlar."]
    ],
    homeCtaEyebrow: "ENTER THE WORLD OF DIAMONDS", homeCtaTitle: "Dubay", homeCtaTitleEm: "hashamatini his eting.",
    homeCtaCopy: "Fotimaxon Diamond katalogini ko‘ring va hikoyangizning bir qismiga aylanadigan taqinchoqni toping.",
    viewCatalog: "Katalogni ko‘rish", footerTag: "Betakror bo‘lish san’ati.", footerNav: "BO‘LIMLAR",
    footerContact: "ALOQA", footerConsult: "Biz bilan bog‘laning", footerTop: "Yuqoriga ↑",
    footerMade: "PORLASH UCHUN YARATILGAN", footerCity: "TOSHKENT, O‘ZBEKISTON",
    catalogEyebrow: "FOTIMAXON DIAMOND COLLECTION", catalogTitle: "Taqinchoqlar katalogi",
    catalogIntro: "750 probali oltin, brilliantlar va saralangan qimmatbaho hamda yarim qimmatbaho toshlar.",
    catalogLoading: "Katalog yuklanmoqda…", catalogRefreshing: "Katalog fonda yangilanmoqda…",
    catalogUnavailable: "Katalog vaqtincha ishlamayapti. Keyinroq qayta urinib ko‘ring.", retryCatalog: "Qayta urinish",
    photoUnavailable: "Surat vaqtincha mavjud emas",
    gold750: "750 probali oltin", diamondsEvery: "Har bir buyumda brilliantlar", stoneVariety: "Qimmatbaho va yarim qimmatbaho toshlar",
    searchPlaceholder: "Nomi, brendi yoki tosh bo‘yicha qidirish", sortLabel: "Saralash",
    sortNewest: "Avval yangilari", sortName: "Nomi bo‘yicha", sortBrand: "Brend bo‘yicha",
    filters: "Filtrlar", reset: "Tozalash", brand: "Brend", type: "Buyum turi", stones: "Toshlar",
    all: "Barchasi", found: "Topildi", products: "ta buyum", clear: "Filtrlarni tozalash", details: "Batafsil",
    goldSpec: "750 probali oltin", diamondSpec: "brilliantlar", price: "Narxi va mavjudligi — so‘rov bo‘yicha",
    demo: "Namoyish uchun tanlangan buyumlar. Nomlar va suratlar katalog ko‘rinishini namoyish etadi. Haqiqiy assortiment, brend, xususiyatlar va mavjudlik e’lon qilishdan oldin tasdiqlanishi kerak.",
    emptyTitle: "Hech narsa topilmadi", emptyCopy: "Filtrlarni yoki qidiruv so‘zini o‘zgartiring.", resetFilters: "Filtrlarni tozalash",
    contactEyebrow: "WE WOULD LOVE TO HEAR FROM YOU", contactTitle: "Biz bilan", contactTitleEm: "bog‘laning.",
    contactIntro: "Taqinchoq tanlashda yordam beramiz, kolleksiya haqidagi savollarga javob beramiz va shaxsiy maslahat tashkil qilamiz.",
    socialTitle: "Biz bilan aloqada bo‘ling", socialCopy: "Fotimaxon Diamond bilan bog‘lanish uchun qulay usulni tanlang.",
    telegramChannel: "Telegram kanal", telegramChannelCopy: "Kolleksiyalar, yangi kelgan buyumlar va brend yangiliklari.",
    telegramDirect: "Shaxsiy xabarlar", telegramDirectCopy: "Taqinchoq tanlash va batafsil ma’lumot uchun konsultantga yozing.",
    instagram: "Instagram", instagramCopy: "Fotimaxon yangiliklari, taqinchoqlar va yangi kolleksiyalar uchun Instagram sahifamizni kuzating.",
    instagramHandle: "@_fotimaxon_zuxraxon_", phoneValue: "+998 97 700 79 97", callUs: "Qo‘ng‘iroq qilish", whatsapp: "WhatsApp orqali yozish",
    location: "Do‘kon manzili", locationValue: "Toshkent, Chilonzor tumani, Bunyodkor shoh ko‘chasi, 15/1",
    openMaps: "Xaritani tanlang", mapChooserTitle: "Xaritani tanlang",
    mapChooserHint: "Vosiq Mirzo do‘koni manzilini o‘zingizga qulay xarita ilovasida oching.",
    mapYandex: "Yandex Xaritalari", mapGoogle: "Google Maps", mapApple: "Apple Xaritalar", map2gis: "2GIS", mapOpen: "Ochish",
    hours: "Ish vaqti", hoursValue: "Dushanbadan yakshanbagacha, 10:00 dan 19:30 gacha",
    phone: "Telefon / WhatsApp", email: "Elektron pochta", pending: "Ma’lumot tasdiqlangach qo‘shiladi",
    writeTelegram: "Telegram orqali yozish", openChannel: "Kanalni ochish", sendMessage: "Xabar yuborish",
    contactNote: "Biz bilan telefon, WhatsApp, Telegram yoki Instagram orqali bog‘laning.",
    modalRequest: "Ma’lumot so‘rash", modalDetails: "Xususiyatlar", modalGold: "750 probali oltin",
    close: "Yopish", noPrice: "Narx va mavjudlikni konsultantdan aniqlang",
    language: "Til"
  }
};

const categoryKeys = {
  "Rings": { ru: "Кольца", en: "Rings", uz: "Uzuklar" },
  "Earrings": { ru: "Серьги", en: "Earrings", uz: "Ziraklar" },
  "Pendant": { ru: "Кулон", en: "Pendant", uz: "Kulon" },
  "Bracelets": { ru: "Браслеты", en: "Bracelets", uz: "Bilaguzuklar" },
  "Necklaces": { ru: "Колье", en: "Necklaces", uz: "Marjonlar" },
  "Chains": { ru: "Цепочки", en: "Chains", uz: "Zanjirlar" },
  "Brooches": { ru: "Броши", en: "Brooches", uz: "Broshlar" },
  "Watches": { ru: "Часы", en: "Watches", uz: "Soatlar" },
  "Other": { ru: "Другое", en: "Other", uz: "Boshqa" }
};

const gemstoneKeys = {
  Diamond: { ru: "Бриллиант", en: "Diamond", uz: "Brilliant" },
  Emerald: { ru: "Изумруд", en: "Emerald", uz: "Zumrad" },
  Sapphire: { ru: "Сапфир", en: "Sapphire", uz: "Safir" },
  Ruby: { ru: "Рубин", en: "Ruby", uz: "Yoqut" },
  Amethyst: { ru: "Аметист", en: "Amethyst", uz: "Ametist" },
  Topaz: { ru: "Топаз", en: "Topaz", uz: "Topaz" },
  Peridot: { ru: "Хризолит", en: "Peridot", uz: "Xrizolit" },
  Citrine: { ru: "Цитрин", en: "Citrine", uz: "Sitrin" },
  Garnet: { ru: "Гранат", en: "Garnet", uz: "Granat" }
};

function getPageFromHash() {
  const hash = window.location.hash || "#/";
  if (!hash.startsWith("#/")) return "home";
  const path = hash.slice(2).split("?")[0];
  return ["catalog", "contacts", "about", "admin", "favorites", "cart", "account"].includes(path) ? path : "home";
}

function BrandMark({ light = false }) {
  return (
    <a className={"brand-mark " + (light ? "brand-mark-light" : "")} href="#/" aria-label="Fotimaxon Diamond — home">
      <span className="brand-symbol">
        <picture>
          <source media="(max-width: 700px)" srcSet="/brand-mobile.png" type="image/png" />
          <img src="/brand-emblem.png" alt="" aria-hidden="true" />
        </picture>
      </span>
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

function AssuranceSticker({ type }) {
  return (
    <span className={"assurance-sticker assurance-sticker--" + type} aria-hidden="true">
      {type === "gold" ? (
        <svg viewBox="0 0 40 40" fill="none">
          <path className="sticker-metal" d="m8 15 6-7h12l6 7-3 17H11L8 15Z" />
          <path className="sticker-facet" d="M8 15h24M14 8l-2 7 3 17m11-24 2 7-3 17" />
          <path className="sticker-glint" d="m11 14 4-4h9" />
          <text className="sticker-stamp" x="20" y="24">750</text>
        </svg>
      ) : type === "diamond" ? (
        <svg viewBox="0 0 40 40" fill="none">
          <path className="sticker-stone" d="m6 14 6-7h16l6 7-14 20L6 14Z" />
          <path className="sticker-facet" d="M6 14h28M12 7l3 7 5 20m8-27-3 7-5 20" />
          <path className="sticker-sparkle" d="M34 5v5m-2.5-2.5h5" />
        </svg>
      ) : (
        <svg viewBox="0 0 40 40" fill="none">
          <path className="sticker-stone" d="M20 5C15 10 9 16 9 23a11 11 0 0 0 22 0C31 16 25 10 20 5Z" />
          <path className="sticker-facet" d="M14 15h12m-6-8v25m-8-17 8 5 8-5" />
          <path className="sticker-sparkle" d="M33 8v4m-2-2h4" />
        </svg>
      )}
    </span>
  );
}

function App() {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = window.localStorage.getItem("fotimaxon-language");
      return ["ru", "en", "uz"].includes(saved) ? saved : "ru";
    } catch {
      return "ru";
    }
  });
  const [page, setPage] = useState(getPageFromHash);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [selectedStones, setSelectedStones] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isProductClosing, setIsProductClosing] = useState(false);
  const customer = useCustomer(["favorites", "cart", "account", "admin"].includes(page));
  const customerT = getCustomerMessages(language);
  const catalogSnapshot = useSyncExternalStore(
    subscribeToCatalogState, getCatalogSnapshot, getCatalogSnapshot
  );
  const catalogRecords = catalogSnapshot.records;
  const catalogLoadState = catalogSnapshot.status;
  const [menuOpen, setMenuOpen] = useState(false);
  const [mapChooserOpen, setMapChooserOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const overlayRef = useRef(null);
  const t = i18n[language];
  const products = useMemo(() => catalogRecords.map((record) => ({
    ...record,
    name: record.names?.[language] || record.names?.ru || "",
    type: record.category,
    stones: record.gemstones || [],
    image: productImageUrl(record.imageUrl),
    desc: record.descriptions || { ru: "", en: "", uz: "" }
  })), [catalogRecords, language]);
  const availableBrands = useMemo(() => [...new Set([...brands, ...products.map((item) => item.brand)])], [products]);
  const availableGemstones = useMemo(() => [...new Set([...gemstones, ...products.flatMap((item) => item.stones)])], [products]);
  const hasDemoProducts = products.some((item) => item.isDemo);

  const openProduct = (product) => {
    setIsProductClosing(false);
    setSelectedProduct(product);
  };

  const closeProduct = () => {
    if (!selectedProduct || isProductClosing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSelectedProduct(null);
      setIsProductClosing(false);
      return;
    }
    setIsProductClosing(true);
  };

  const finishProductClose = (event) => {
    if (event.target !== event.currentTarget || event.animationName !== "modalScrimOut") return;
    setSelectedProduct(null);
    setIsProductClosing(false);
  };

  useEffect(() => {
    const onHashChange = () => {
      setPage(getPageFromHash());
      setMenuOpen(false);
      setSelectedProduct(null);
      setIsProductClosing(false);
      setMapChooserOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) window.location.hash = "/";
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem("fotimaxon-language", language); } catch {}
    document.documentElement.lang = language === "uz" ? "uz" : language;
  }, [language]);

  useEffect(() => {
    if (["catalog", "favorites", "cart", "account"].includes(page)) startCatalogStore();
  }, [page]);

  useEffect(() => () => stopCatalogStore(), []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = selectedProduct || menuOpen || mapChooserOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [selectedProduct, menuOpen, mapChooserOpen]);

  useEffect(() => {
    if (!selectedProduct && !menuOpen && !mapChooserOpen) return undefined;
    const previousFocus = document.activeElement;
    const panel = overlayRef.current;
    const focusables = () => [...(panel?.querySelectorAll('a[href], button:not([disabled]), input, select, summary, [tabindex="0"]') || [])]
      .filter((element) => element.getClientRects().length);
    focusables()[0]?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeProduct();
        setMenuOpen(false);
        setMapChooserOpen(false);
      } else if (event.key === "Tab") {
        const elements = focusables();
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [selectedProduct, menuOpen, mapChooserOpen]);

  const typeLabel = (type) => categoryKeys[type]?.[language] || type;
  const stoneLabel = (stone) => gemstoneKeys[stone]?.[language] || stone;
  const formatPrice = (item) => {
    if (item.priceAmount === null || item.priceAmount === undefined || !item.priceCurrency) return t.noPrice;
    const amount = Number(item.priceAmount);
    if (!Number.isFinite(amount)) return t.noPrice;
    try {
      return new Intl.NumberFormat(language === "uz" ? "uz-UZ" : language === "en" ? "en-US" : "ru-RU", {
        style: "currency",
        currency: item.priceCurrency,
        maximumFractionDigits: 2
      }).format(amount);
    } catch {
      return t.noPrice;
    }
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase(language === "uz" ? "uz" : language);
    const result = products.filter((item) => {
      const categoryMatch = activeCategory === "All" || item.type === activeCategory;
      const brandMatch = selectedBrands.length === 0 || selectedBrands.includes(item.brand);
      const stoneMatch = selectedStones.length === 0 || selectedStones.some((stone) => item.stones.includes(stone));
      const textMatch = !query || [item.name, item.brand, item.type, typeLabel(item.type), ...item.stones, ...item.stones.map(stoneLabel), item.desc[language]].join(" ").toLocaleLowerCase().includes(query);
      return categoryMatch && brandMatch && stoneMatch && textMatch;
    });
    if (sortBy === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "brand") result.sort((a, b) => a.brand.localeCompare(b.brand));
    return result;
  }, [activeCategory, selectedBrands, selectedStones, searchQuery, sortBy, language, products]);

  useEffect(() => {
    const nodes = document.querySelectorAll(
      ".intro-strip, .section-heading, .collection-card, .product-card, .story-visual, .story-copy, .promise-heading, .promise-item, .contact-inner, .contact-card, .contacts-intro, .page-heading, .catalog-demo-banner, .catalog-assurance, .catalog-toolbar, .catalog-sidebar, .catalog-result-count, .catalog-empty"
    );
    const revealImmediately = () => {
      nodes.forEach((node) => {
        node.classList.add("reveal-on-scroll", "is-visible");
      });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      revealImmediately();
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    nodes.forEach((node) => {
      if (node.classList.contains("is-visible")) return;
      node.classList.add("reveal-on-scroll");
      observer.observe(node);
    });
    return () => observer.disconnect();
  }, [page, filteredProducts]);

  const toggleFilter = (value, setter) => {
    setter((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const clearCatalogFilters = () => {
    setActiveCategory("All");
    setSelectedBrands([]);
    setSelectedStones([]);
    setSearchQuery("");
    setSortBy("newest");
  };

  const goTo = (route) => {
    const hash = route === "home" ? "#/" : "#/" + route;
    if (window.location.hash === hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.location.hash = hash;
    }
    setMenuOpen(false);
  };

  const goToHomeSection = (id) => {
    if (page !== "home") {
      window.location.hash = "#/";
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 100);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }
    setMenuOpen(false);
  };

  const countByBrand = (brand) => products.filter((item) => item.brand === brand).length;
  const countByType = (type) => products.filter((item) => item.type === type).length;
  const countByStone = (stone) => products.filter((item) => item.stones.includes(stone)).length;

  const renderProductCard = (item, index) => (
    <article
      className="product-card catalog-product-card"
      key={item.id}
      style={{ "--reveal-delay": `${Math.min(index * 65, 260)}ms` }}
    >
      <button className="product-image-button" onClick={() => openProduct(item)} aria-label={t.details + ": " + item.name}>
        <ResolutionAwareImage src={item.image} alt={item.name} placeholderLabel={t.photoUnavailable}
          width={640} height={640} loading={index < 3 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : undefined} />
        <span className="product-label">{item.brand}</span>
        <span className="product-view">{t.details} <ArrowUpRight size={14} /></span>
      </button>
      <button className={"favorite-button " + (customer.isFavorite(item.id) ? "is-favorite" : "")}
        onClick={() => customer.toggleFavorite(item)}
        aria-label={customer.isFavorite(item.id) ? customerT.removeFavorite : customerT.addFavorite}
        title={customer.isFavorite(item.id) ? customerT.remove : customerT.favorites}>
        <Heart size={17} fill={customer.isFavorite(item.id) ? "currentColor" : "none"} />
      </button>
      <div className="catalog-product-meta"><span>{item.brand}</span><small>{typeLabel(item.type)}</small></div>
      <p className="product-price">{formatPrice(item)}</p>
      <div className="product-info">
        <div><h3>{item.name}</h3></div>
        <button className="product-more" onClick={() => openProduct(item)} aria-label={t.details + ": " + item.name}><ArrowUpRight size={19} /></button>
      </div>
      <div className="catalog-stones">{item.stones.map(stoneLabel).join(" · ")}</div>
      <div className="catalog-product-spec">{t.goldSpec} <span>·</span> {t.diamondSpec}</div>
      <button type="button" className="customer-add-cart" onClick={() => customer.addToCart(item)}
        disabled={catalogLoadState !== "ready"}>
        {customerT.addCart || { ru: "В корзину", en: "Add to cart", uz: "Savatga qo‘shish" }[language]}
      </button>
    </article>
  );

  const renderFooter = () => (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand"><a className="footer-brand-logo-link" href="#/" aria-label="Fotimaxon Diamond — home"><img className="footer-brand-logo" src="/brand-full.png" alt="Fotimaxon Diamond — Timeless Beauty, Eternal Brilliance" width="1254" height="1254" loading="lazy" decoding="async" /></a><p>{t.footerTag}</p></div>
        <div className="footer-nav"><span>{t.footerNav}</span>
          <a href="#/" onClick={(e) => { e.preventDefault(); goTo("home"); }}>{t.navHome}</a>
          <a href="#/catalog" onClick={(e) => { e.preventDefault(); goTo("catalog"); }}>{t.navCatalog}</a>
          <a href="#/about" onClick={(e) => { e.preventDefault(); goTo("about"); }}>{t.navAbout}</a>
        </div>
        <div className="footer-nav"><span>{t.footerContact}</span>
          <a href="#/contacts" onClick={(e) => { e.preventDefault(); goTo("contacts"); }}>{t.navContacts}</a>
          <a href="https://t.me/fotimaxon_gold" target="_blank" rel="noreferrer">{t.footerConsult}</a>
          <a href="#/" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{t.footerTop}</a>
        </div>
        <div className="footer-note"><span>FOTIMAXON DIAMOND</span><p>{t.footerMade}</p></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} FOTIMAXON DIAMOND</span><span>{t.footerMade} <Diamond size={12} /></span><span>{t.footerCity}</span></div>
    </footer>
  );

  return (
    <div className={"site-shell page-" + page} id="top">
      <div className="topline">
        <span>{t.topLine}</span>
        <span className="topline-center"><Sparkles size={11} /> {t.city}</span>
        <span>FOTIMAXON DIAMOND</span>
      </div>

      <header className={"site-header " + (scrolled ? "header-scrolled" : "")}>
        <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a className={page === "home" ? "nav-active" : ""} href="#/" onClick={(e) => { e.preventDefault(); goTo("home"); }}>{t.navHome}</a>
          <a className={page === "catalog" ? "nav-active" : ""} href="#/catalog" onClick={(e) => { e.preventDefault(); goTo("catalog"); }}>{t.navCatalog}</a>
        </nav>
        <BrandMark />
        <nav className="desktop-nav desktop-nav-right" aria-label="Additional navigation">
          <a className={page === "about" ? "nav-active" : ""} href="#/about" onClick={(e) => { e.preventDefault(); goTo("about"); }}>{t.navAbout}</a>
          <a className={page === "contacts" ? "nav-active" : ""} href="#/contacts" onClick={(e) => { e.preventDefault(); goTo("contacts"); }}>{t.navContacts} <ArrowUpRight size={12} /></a>
        </nav>
        <div className="header-tools">
          <CustomerTools language={language} favoriteCount={customer.favoriteCount} cartCount={customer.cartCount}
            user={customer.user} onNavigate={goTo} />
          <div className="language-switcher" aria-label={t.language}>
            {["ru", "en", "uz"].map((lang) => (
              <button key={lang} className={language === lang ? "language-active" : ""} onClick={() => setLanguage(lang)} aria-pressed={language === lang}>{lang.toUpperCase()}</button>
            ))}
          </div>
          <a className="header-appointment" href="#/contacts" onClick={(e) => { e.preventDefault(); goTo("contacts"); }}>{t.appointment} <ArrowUpRight size={14} /></a>
        </div>
      </header>

      {page === "home" && (
        <main>
          <section className="hero">
            <div className="hero-visual" aria-hidden="true">
              <img className="hero-image" src={photos.hero} alt="" width="1199" height="1312" fetchpriority="high" decoding="async" />
            </div>
            <div className="hero-content page-gutter">
              <SectionEyebrow>{t.heroEyebrow}</SectionEyebrow>
              <h1>{t.heroTitle}<br /><em>{t.heroTitleEm}</em></h1>
              <p className="hero-copy">{t.heroCopy}</p>
              <p className="hero-brand-slogan">{t.brandSlogan}</p>
              <div className="hero-actions">
                <a href="#/catalog" onClick={(e) => { e.preventDefault(); goTo("catalog"); }} className="button button-gold">{t.heroButton} <ArrowUpRight size={16} /></a>
                <a href="#/about" onClick={(e) => { e.preventDefault(); goTo("about"); }} className="text-link-light">{t.heroAbout} <ArrowRight size={15} /></a>
              </div>
            </div>
            <a className="hero-scroll" href="#collections" onClick={(e) => { e.preventDefault(); goToHomeSection("collections"); }}><span>{t.scroll}</span><ArrowDown size={14} /></a>
          </section>

          <section className="intro-strip">
            <p>{t.intro} <em>{t.introEm}</em></p>
            <div className="intro-ornament"><span /><Diamond size={16} /><span /></div>
            <p className="intro-caption">FOTIMAXON DIAMOND · {t.city}</p>
          </section>

          <section className="collections-section section-pad" id="collections">
            <div className="section-heading">
              <div><SectionEyebrow>{t.collectionEyebrow}</SectionEyebrow><h2>{t.collectionTitle} <em>{t.collectionTitleEm}</em></h2></div>
              <p>{t.collectionCopy}</p>
            </div>
            <div className="collection-grid">
              {[
                { name: t.editorialGroups[0], subtitle: t.collectionSubtitles[0], ...photos.collections[0], count: "01", type: "Rings" },
                { name: t.editorialGroups[1], subtitle: t.collectionSubtitles[1], ...photos.collections[1], count: "02", type: "Bracelets" },
                { name: t.editorialGroups[2], subtitle: t.collectionSubtitles[2], ...photos.collections[2], count: "03", type: "Earrings" },
                { name: t.editorialGroups[3], subtitle: t.collectionSubtitles[3], ...photos.collections[3], count: "04", type: "Necklaces" }
              ].map((item, index) => (
                <a
                  className="collection-card"
                  href="#/catalog"
                  key={item.type}
                  style={{ "--reveal-delay": `${index * 65}ms` }}
                  onClick={(e) => { e.preventDefault(); setActiveCategory(item.type); goTo("catalog"); }}
                >
                  <div className="collection-image-wrap"><ResolutionAwareImage src={item.image} alt={`${item.name} — ${item.subtitle}`}
                    placeholderLabel={t.photoUnavailable} width={item.width} height={item.height} loading="lazy" /></div>
                  <div className="collection-meta"><div><span className="editorial-index">{item.count} / {t.collectionLabel}</span><h3>{item.name}</h3><span className="collection-subtitle">{item.subtitle}</span><span className="collection-material">{t.collectionMaterial}</span></div><span className="collection-arrow"><ArrowUpRight size={19} /></span></div>
                </a>
              ))}
            </div>
          </section>

          <section className="story-section" id="about">
            <div className="story-visual">
              <img src={photos.story} alt={t.wildLuxeImageAlt} width="1086" height="1448" loading="lazy" decoding="async" />
              <div className="story-product-label"><span>{t.wildLuxeName}</span><strong>{t.wildLuxeSubtitle}</strong><small>{t.collectionMaterial}</small></div>
              <div className="story-image-caption"><span>THE BEAUTY IS IN THE DETAILS</span><Diamond size={15} /></div>
            </div>
            <div className="story-copy">
              <SectionEyebrow>{t.aboutEyebrow}</SectionEyebrow>
              <h2>{t.aboutTitle}<br /><em>{t.aboutTitleEm}</em></h2>
              <p className="story-lead">{t.aboutLead}</p>
              <p className="story-description">{t.aboutText}</p>
              <p className="story-brand-slogan">{t.brandSlogan}</p>
              <a href="#/about" onClick={(e) => { e.preventDefault(); goTo("about"); }} className="button button-outline">{t.aboutButton} <ArrowUpRight size={16} /></a>
              <div className="story-signature">F<span>.</span>D</div>
            </div>
          </section>

          <section className="promise-section section-pad">
            <div className="promise-heading"><SectionEyebrow>{t.promiseEyebrow}</SectionEyebrow><h2>{t.promiseTitle} <em>{t.promiseTitleEm}</em></h2></div>
            <div className="promise-grid">
              {t.promises.map((item, index) => (
                <div className="promise-item" key={item[0]} style={{ "--reveal-delay": `${index * 75}ms` }}><span className="promise-index">0{index + 1}</span><div className="promise-icon">{index === 0 ? <Diamond size={22} strokeWidth={1.2} /> : index === 1 ? <Sparkles size={22} strokeWidth={1.2} /> : <Heart size={22} strokeWidth={1.2} />}</div><h3>{item[0]}</h3><p>{item[1]}</p></div>
              ))}
            </div>
          </section>

          <section className="contact-section" id="contact">
            <div className="contact-glow" />
            <div className="contact-inner">
              <SectionEyebrow>{t.homeCtaEyebrow}</SectionEyebrow>
              <h2>{t.homeCtaTitle}<br /><em>{t.homeCtaTitleEm}</em></h2>
              <p>{t.homeCtaCopy}</p>
              <a className="button button-gold" href="#/catalog" onClick={(e) => { e.preventDefault(); goTo("catalog"); }}>{t.viewCatalog} <ArrowUpRight size={16} /></a>
              <span className="contact-footnote">FOTIMAXON DIAMOND · {t.city}</span>
            </div>
            <div className="contact-decoration"><Diamond size={170} strokeWidth={0.45} /></div>
          </section>
        </main>
      )}

      {page === "catalog" && (
        <main className="standalone-page catalog-page">
          <section className="page-heading page-gutter">
            <SectionEyebrow>{t.catalogEyebrow}</SectionEyebrow>
            <h1>{t.catalogTitle}</h1>
            <p>{t.catalogIntro}</p>
          </section>
          <section className="section-pad catalog-content">
            {hasDemoProducts && <p className="catalog-demo-banner">{t.demo}</p>}
            <div className="catalog-assurance">
              <div><AssuranceSticker type="gold" /><span>{t.gold750}</span></div><i />
              <div><AssuranceSticker type="diamond" /><span>{t.diamondsEvery}</span></div><i />
              <div><AssuranceSticker type="stone" /><span>{t.stoneVariety}</span></div>
            </div>
            <div className="catalog-toolbar">
              <div className="catalog-search"><Search size={17} /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder={t.searchPlaceholder} aria-label={t.searchPlaceholder} />{searchQuery && <button onClick={() => setSearchQuery("")} aria-label="Clear search"><X size={15} /></button>}</div>
              <div className="catalog-sort"><span>{t.sortLabel}</span><select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label={t.sortLabel}><option value="newest">{t.sortNewest}</option><option value="name">{t.sortName}</option><option value="brand">{t.sortBrand}</option></select></div>
            </div>
            <div className="catalog-layout">
              <aside className={"catalog-sidebar " + (filtersOpen ? "filters-expanded" : "")} aria-label={t.filters}>
                <div className="sidebar-heading"><SlidersHorizontal size={16} /><span>{t.filters}</span><button className="mobile-filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)} aria-label={t.filters}><ChevronDown size={18} /></button><button onClick={clearCatalogFilters}>{t.reset}</button></div>
                <details className="filter-group" open>
                  <summary>{t.brand}<ChevronDown size={15} /></summary>
                  <div className="filter-options">
                    {availableBrands.map((brand) => <label key={brand} className="filter-option"><input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleFilter(brand, setSelectedBrands)} /><span>{brand}</span><small>{countByBrand(brand)}</small></label>)}
                  </div>
                </details>
                <details className="filter-group" open>
                  <summary>{t.type}<ChevronDown size={15} /></summary>
                  <div className="filter-options">
                    {productTypes.map((type) => <label key={type} className="filter-option"><input type="checkbox" checked={activeCategory === type} onChange={() => setActiveCategory(activeCategory === type ? "All" : type)} /><span>{typeLabel(type)}</span><small>{countByType(type)}</small></label>)}
                  </div>
                </details>
                <details className="filter-group" open>
                  <summary>{t.stones}<ChevronDown size={15} /></summary>
                  <div className="filter-options">
                    {availableGemstones.map((stone) => <label key={stone} className="filter-option"><input type="checkbox" checked={selectedStones.includes(stone)} onChange={() => toggleFilter(stone, setSelectedStones)} /><span>{stoneLabel(stone)}</span><small>{countByStone(stone)}</small></label>)}
                  </div>
                </details>
                <div className="sidebar-note"><Diamond size={17} /><p>{t.catalogIntro}</p></div>
              </aside>
              <div className="catalog-results" data-catalog-state={catalogLoadState}>
                <div className="catalog-categories" role="group" aria-label={t.type}>
                  {["All", ...productTypes].map((type) => <button key={type} className={activeCategory === type ? "category-chip active" : "category-chip"} onClick={() => setActiveCategory(type)}>{type === "All" ? t.all : typeLabel(type)}</button>)}
                </div>
                <div className="catalog-result-count"><span>{t.found} <strong>{filteredProducts.length}</strong> {t.products}</span>
                  {(selectedBrands.length > 0 || selectedStones.length > 0 || activeCategory !== "All" || searchQuery) && <button onClick={clearCatalogFilters}>{t.clear} <X size={13} /></button>}
                </div>
                {catalogLoadState === "error" && products.length > 0 && (
                  <p className="customer-catalog-note" role="status">{{
                    ru: "Показана сохранённая копия каталога. Актуальное наличие пока не подтверждено.",
                    en: "Showing a saved catalog. Current availability cannot be confirmed.",
                    uz: "Katalogning saqlangan nusxasi. Hozirgi mavjudlik hali tasdiqlanmagan."
                  }[language]}</p>
                )}
                {catalogLoadState === "loading" && products.length > 0 && (
                  <p className="catalog-refresh-note" role="status">{t.catalogRefreshing}</p>
                )}
                {(catalogLoadState === "idle" || catalogLoadState === "loading") && products.length === 0 ? (
                  <div className="catalog-skeleton-grid" role="status" aria-label={t.catalogLoading} aria-busy="true">
                    {Array.from({ length: 6 }, (_, index) => <div className="catalog-skeleton-card" key={index}>
                      <span className="catalog-skeleton-photo" />
                      <span className="catalog-skeleton-line" />
                      <span className="catalog-skeleton-line short" />
                    </div>)}
                  </div>
                ) : catalogLoadState === "error" && products.length === 0 ? (
                  <div className="catalog-empty catalog-api-state" role="alert">
                    <h3>{t.catalogUnavailable}</h3>
                    <button className="button button-outline" type="button" onClick={retryCatalogStore}>{t.retryCatalog}</button>
                  </div>
                ) : filteredProducts.length > 0 ? (
                  <div className="product-grid catalog-product-grid">{filteredProducts.map(renderProductCard)}</div>
                ) : (
                  <div className="catalog-empty"><Gem size={28} /><h3>{t.emptyTitle}</h3><p>{t.emptyCopy}</p><button className="button button-outline" onClick={clearCatalogFilters}>{t.resetFilters}</button></div>
                )}
                {hasDemoProducts && <div className="catalog-demo-note">{t.demo}</div>}
              </div>
            </div>
          </section>
        </main>
      )}

      {page === "about" && (
        <main className="standalone-page about-page">
          <section className="story-section" id="about">
            <div className="story-visual">
              <img src={photos.story} alt={t.wildLuxeImageAlt} width="1086" height="1448" loading="lazy" decoding="async" />
              <div className="story-product-label"><span>{t.wildLuxeName}</span><strong>{t.wildLuxeSubtitle}</strong><small>{t.collectionMaterial}</small></div>
              <div className="story-image-caption"><span>THE BEAUTY IS IN THE DETAILS</span><Diamond size={15} /></div>
            </div>
            <div className="story-copy">
              <SectionEyebrow>{t.aboutEyebrow}</SectionEyebrow>
              <h1>{t.aboutTitle}<br /><em>{t.aboutTitleEm}</em></h1>
              <p className="story-lead">{t.aboutLead}</p>
              <p className="story-description">{t.aboutText}</p>
              <p className="story-brand-slogan">{t.brandSlogan}</p>
              <a href="#/catalog" onClick={(e) => { e.preventDefault(); goTo("catalog"); }} className="button button-outline">{t.viewCatalog} <ArrowUpRight size={16} /></a>
              <div className="story-signature">F<span>.</span>D</div>
            </div>
          </section>
        </main>
      )}

      {page === "contacts" && (
        <main className="standalone-page contacts-page">
          <section className="page-heading page-gutter contacts-heading">
            <SectionEyebrow>{t.contactEyebrow}</SectionEyebrow>
            <h1>{t.contactTitle} <em>{t.contactTitleEm}</em></h1>
            <p>{t.contactIntro}</p>
          </section>
          <section className="contacts-content section-pad">
            <div className="contacts-intro"><div><SectionEyebrow>FOTIMAXON DIAMOND · TASHKENT</SectionEyebrow><h2>{t.socialTitle}</h2><p>{t.socialCopy}</p></div><Diamond size={58} strokeWidth={0.7} /></div>
            <div className="contact-cards">
              <a className="contact-card contact-card-featured" href="https://t.me/fotimaxondiamond" target="_blank" rel="noreferrer">
                <span className="contact-card-icon"><Send size={24} /></span><span className="contact-card-label">{t.telegramChannel}</span><strong>@fotimaxondiamond</strong><p>{t.telegramChannelCopy}</p><span className="contact-card-action">{t.openChannel} <ArrowUpRight size={16} /></span>
              </a>
              <a className="contact-card" href="https://t.me/fotimaxon_gold" target="_blank" rel="noreferrer">
                <span className="contact-card-icon"><MessageCircle size={24} /></span><span className="contact-card-label">{t.telegramDirect}</span><strong>@fotimaxon_gold</strong><p>{t.telegramDirectCopy}</p><span className="contact-card-action">{t.writeTelegram} <ArrowUpRight size={16} /></span>
              </a>
              <a className="contact-card contact-card-muted" href="https://www.instagram.com/_fotimaxon_zuxraxon_/" target="_blank" rel="noreferrer">
                <span className="contact-card-icon"><Instagram size={24} /></span><span className="contact-card-label">{t.instagram}</span><strong>{t.instagramHandle}</strong><p>{t.instagramCopy}</p><span className="contact-card-action">{t.instagram} <ArrowUpRight size={16} /></span>
              </a>
              <button className="contact-card contact-card-muted contact-card-button" type="button" onClick={() => setMapChooserOpen(true)}>
                <span className="contact-card-icon"><MapPin size={24} /></span>
                <span className="contact-card-label">{t.location}</span>
                <strong>Vosiq Mirzo</strong>
                <p>{t.locationValue}</p>
                <span className="contact-card-action">{t.openMaps} <ArrowUpRight size={16} /></span>
              </button>
            </div>
            <div className="contact-details-strip">
              <div><Phone size={18} /><span><strong>{t.phone}</strong><a href="tel:+998977007997">{t.phoneValue}</a><a href="https://wa.me/998977007997" target="_blank" rel="noreferrer">{t.whatsapp} <ArrowUpRight size={12} /></a></span></div>
              <div><Mail size={18} /><span><strong>{t.email}</strong><small>{t.pending}</small></span></div>
              <div><Clock3 size={18} /><span><strong>{t.hours}</strong><small>{t.hoursValue}</small></span></div>
            </div>
            <div className="contact-note"><Sparkles size={18} /><p>{t.contactNote}</p></div>
          </section>
        </main>
      )}

      {["favorites", "cart", "account"].includes(page) && (
        <Suspense fallback={<main className="standalone-page customer-page" role="status" aria-busy="true">{customerT.loading}</main>}>
        <CustomerPages page={page} language={language} store={customer} products={products}
          catalogState={catalogLoadState} renderProductCard={renderProductCard}
          formatPrice={formatPrice} refreshCatalog={refreshCatalogStore} onNavigate={goTo} />
        </Suspense>
      )}

      <CustomerToast store={customer} language={language} />

      {page === "admin" && (
        <Suspense fallback={<main className="admin-page standalone-page" aria-busy="true" />}>
          <AdminRoute user={customer.user} language={language}
            categories={Object.keys(categoryKeys)} typeLabel={typeLabel} />
        </Suspense>
      )}

      {renderFooter()}

      {menuOpen && (
        <div className="mobile-menu-overlay" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div className="mobile-menu-panel" ref={menuOpen ? overlayRef : undefined}>
            <div className="mobile-menu-head"><BrandMark light /><button className="icon-button" onClick={() => setMenuOpen(false)} aria-label={t.close}><X /></button></div>
            <nav>
              {[
                [t.navHome, "home"], [t.navCatalog, "catalog"], [customerT.favorites, "favorites"],
                [customerT.cart, "cart"], [customerT.account, "account"],
                [t.navAbout, "about"], [t.navContacts, "contacts"]
              ].map(([label, route]) => <a key={route} href={"#/" + (route === "home" ? "" : route)} onClick={(e) => { e.preventDefault(); goTo(route); }}>{label}<ArrowUpRight size={18} /></a>)}
              <div className="mobile-language-switcher">{["ru", "en", "uz"].map((lang) => <button key={lang} className={language === lang ? "language-active" : ""} onClick={() => setLanguage(lang)}>{lang.toUpperCase()}</button>)}</div>
            </nav>
            <span className="mobile-menu-caption">FOTIMAXON DIAMOND · TASHKENT</span>
          </div>
          <button className="mobile-menu-backdrop" onClick={() => setMenuOpen(false)} aria-label={t.close} />
        </div>
      )}

      {mapChooserOpen && (
        <div
          className="map-chooser-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setMapChooserOpen(false); }}
        >
          <section
            className="map-chooser"
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="map-chooser-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button className="map-chooser-close icon-button" type="button" onClick={() => setMapChooserOpen(false)} aria-label={t.close}><X size={19} /></button>
            <SectionEyebrow>{t.location}</SectionEyebrow>
            <h2 id="map-chooser-title">{t.mapChooserTitle}</h2>
            <p className="map-chooser-hint">{t.mapChooserHint}</p>
            <div className="map-chooser-address">
              <strong>Vosiq Mirzo</strong>
              <span>{t.locationValue}</span>
            </div>
            <div className="map-provider-list">
              {mapProviders.map((provider) => (
                <a className="map-provider-link" href={provider.href} target="_blank" rel="noopener noreferrer" key={provider.key}>
                  <span><i className="map-provider-mark" aria-hidden="true">{provider.mark}</i>{t[provider.key]}</span>
                  <span>{t.mapOpen} <ArrowUpRight size={15} /></span>
                </a>
              ))}
            </div>
          </section>
        </div>
      )}

      {selectedProduct && (
        <div
          className={"modal-backdrop" + (isProductClosing ? " is-closing" : "")}
          role="presentation"
          onClick={(event) => { if (event.target === event.currentTarget) closeProduct(); }}
          onAnimationEnd={finishProductClose}
        >
          <div
            className={"product-modal" + (isProductClosing ? " is-closing" : "")}
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label={selectedProduct.name}
            onClick={(event) => event.stopPropagation()}
          >
            <button className="modal-close icon-button" onClick={closeProduct} aria-label={t.close}><X size={20} /></button>
            <div className="modal-image">
              <ResolutionAwareImage src={selectedProduct.image} alt={selectedProduct.name}
                placeholderLabel={t.photoUnavailable} width={900} height={900}
                loading="eager" fetchPriority="high" />
            </div>
            <div className="modal-copy">
              <SectionEyebrow>{selectedProduct.brand} · {typeLabel(selectedProduct.type)}</SectionEyebrow>
              <h2>{selectedProduct.name}</h2>
              <p>{selectedProduct.desc[language]}</p>
              {selectedProduct.characteristics?.[language] && <p>{selectedProduct.characteristics[language]}</p>}
              {selectedProduct.isDemo && <p className="modal-demo-note">{t.demo}</p>}
              <div className="modal-product-specs"><span><Gem size={15} /> {t.modalGold}</span><span><Diamond size={15} /> {t.diamondSpec}</span><span><Sparkles size={15} /> {selectedProduct.stones.map(stoneLabel).join(", ")}</span></div>
              <div className="modal-divider" />
              <span className="modal-price">{formatPrice(selectedProduct)}</span>
              <button type="button" className="button button-gold customer-modal-cart"
                disabled={catalogLoadState !== "ready" || !products.some(item => String(item.id) === String(selectedProduct.id))}
                onClick={() => customer.addToCart(selectedProduct)}>
                {customerT.addCart || { ru: "В корзину", en: "Add to cart", uz: "Savatga qo‘shish" }[language]}
              </button>
              <a href="https://t.me/fotimaxon_gold" target="_blank" rel="noreferrer" className="button button-gold">{t.modalRequest} <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
