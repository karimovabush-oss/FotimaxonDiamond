const messages = {
  ru: {
    label: "Ссылка на фотографию",
    hint: "Вставьте прямую публичную HTTPS-ссылку на изображение изделия.",
    placeholder: "https://example.com/photo.jpg",
    requiredForPublish: "Обязательно для публикации",
    checking: "Проверяем, что фото открывается…",
    loaded: "Фото загружено и готово к сохранению.",
    loadError: "Не удалось открыть фото. Проверьте ссылку",
    publicOnly: "Ссылка должна быть публичной и доступной посетителям сайта.",
    invalid: "Укажите прямую публичную HTTPS-ссылку на изображение.",
    required: "Добавьте публичную HTTPS-ссылку на фото, чтобы опубликовать изделие."
  },
  en: {
    label: "Photo link",
    hint: "Paste a direct, public HTTPS link to the product image.",
    placeholder: "https://example.com/photo.jpg",
    requiredForPublish: "Required to publish",
    checking: "Checking that the photo opens…",
    loaded: "Photo loaded and ready to save.",
    loadError: "Could not open the photo. Check the link.",
    publicOnly: "Use a public link that visitors can open.",
    invalid: "Enter a direct, public HTTPS image link.",
    required: "Add a public HTTPS photo link before publishing."
  },
  uz: {
    label: "Surat havolasi",
    hint: "Buyum suratining to‘g‘ridan-to‘g‘ri, ochiq HTTPS havolasini kiriting.",
    placeholder: "https://example.com/photo.jpg",
    requiredForPublish: "E’lon qilish uchun majburiy",
    checking: "Surat ochilishi tekshirilmoqda…",
    loaded: "Surat yuklandi va saqlashga tayyor.",
    loadError: "Suratni ochib bo‘lmadi. Havolani tekshiring.",
    publicOnly: "Havola ochiq va saytga tashrif buyuruvchilar uchun mavjud bo‘lishi kerak.",
    invalid: "Surat uchun to‘g‘ridan-to‘g‘ri ochiq HTTPS havolasini kiriting.",
    required: "E’lon qilishdan oldin ochiq HTTPS surat havolasini kiriting."
  }
};

export function getPhotoUrlMessages(language = "ru") {
  return messages[language] || messages.ru;
}
