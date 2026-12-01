import { verifyAdminAccess } from "./firebaseCatalog.js";

const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "").trim();
const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "").trim();
export const cloudinaryUploadConfigured = Boolean(cloudName && uploadPreset &&
  /^[\w-]+$/.test(cloudName) && /^[\w.-]+$/.test(uploadPreset));
export const MAX_PHOTO_BYTES = 8_000_000;
export const PRODUCT_PHOTO_FOLDER = "fotimaxon/products";
const SCRIPT_URL = "https://upload-widget.cloudinary.com/latest/global/all.js";
const formats = ["jpg", "jpeg", "png", "webp"];
const mimeTypes = ["image/jpeg", "image/png", "image/webp"];
let sdkPromise;

function loadWidget() {
  if (window.cloudinary?.createUploadWidget) return Promise.resolve(window.cloudinary);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    const timeout = setTimeout(() => fail(), 20_000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      reject(new Error("WIDGET_NETWORK_ERROR"));
    }
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (window.cloudinary?.createUploadWidget) resolve(window.cloudinary);
      else fail();
    };
    document.head.append(script);
  }).catch(error => { sdkPromise = undefined; throw error; });
  return sdkPromise;
}

function readableError(error) {
  const message = String(error?.statusText || error?.message || error || "");
  if (/folder|public.?id/i.test(message)) return "Не удалось подтвердить папку загрузки. Обратитесь к руководителю магазина.";
  if (/quota|credits|too many|limit exceeded|rate.limit/i.test(message) || [402, 420, 429].includes(error?.status)) {
    return "Достигнут лимит загрузки фотографий. Обратитесь к руководителю магазина.";
  }
  if (/size|large|exceed.*bytes/i.test(message)) return "Выберите фотографию размером не больше 8 МБ.";
  if (/format|file.type|unsupported|invalid image/i.test(message)) return "Подойдут только фотографии JPEG, PNG или WebP.";
  if (/preset|cloud name|not found|disabled/i.test(message)) return "Загрузка фотографий пока не настроена правильно. Обратитесь к руководителю.";
  if (/ADMIN_REQUIRED/.test(message)) return "Доступ к загрузке закрыт. Войдите в кабинет заново.";
  return "Не удалось загрузить фотографию. Проверьте соединение и попробуйте ещё раз.";
}

export function validatePhotoSelection(files) {
  if (!Array.isArray(files) || files.length !== 1) throw new Error("unsupported file type");
  for (const file of files) {
    const extension = String(file.name || "").split(".").pop().toLowerCase();
    if (!formats.includes(extension) ||
      (file.type?.includes("/") && !mimeTypes.includes(file.type))) throw new Error("unsupported file type");
    if (Number(file.size) > MAX_PHOTO_BYTES) throw new Error("file size too large");
  }
}

function uploadedUrl(info) {
  if (info?.bytes > MAX_PHOTO_BYTES) throw new Error("file size too large");
  if (info?.resource_type !== "image" || !formats.includes(info.format) ||
    !Number.isFinite(info.bytes) || info.bytes <= 0) throw new Error("unsupported image format");
  if (!info.public_id?.startsWith(PRODUCT_PHOTO_FOLDER + "/")) throw new Error("invalid photo folder");
  const url = new URL(info.secure_url);
  if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com" ||
    url.username || url.password || url.search || url.hash ||
    !url.pathname.startsWith(`/${cloudName}/image/upload/`)) throw new Error("invalid image URL");
  return info.secure_url;
}

// This UI gate is NOT Cloudinary server authorization. Unsigned presets remain
// public; server-side preset restrictions and quota monitoring are mandatory.
export function startProductImageUpload({ onStatus, onSuccess, onError, onClose }) {
  let widget;
  let alive = true;
  let completing = false;
  let ownerUid;
  function destroy() {
    if (!alive) return;
    alive = false;
    widget?.destroy();
  }
  function close() {
    if (!alive) return;
    destroy();
    onClose?.();
  }
  function fail(error) {
    if (!alive) return;
    onError?.(readableError(error));
    close();
  }
  async function authorize() {
    const uid = await verifyAdminAccess();
    if (ownerUid && uid !== ownerUid) throw new Error("ADMIN_REQUIRED");
    return uid;
  }
  async function event(error, result) {
    if (!alive) return;
    if (error) { fail(error); return; }
    if (result?.event === "success" && !completing) {
      completing = true;
      onStatus?.("validating");
      try {
        await authorize();
        if (!alive) return;
        const url = uploadedUrl(result.info);
        onSuccess?.(url);
        close();
      } catch (failure) { fail(failure); }
    } else if (result?.event === "queues-start") onStatus?.("uploading");
    else if (!completing && (result?.event === "close" ||
      (result?.event === "display-changed" && result.info === "hidden"))) close();
  }
  (async () => {
    if (!cloudinaryUploadConfigured) throw new Error("upload preset not configured");
    onStatus?.("preparing");
    ownerUid = await authorize();
    if (!alive) return;
    const sdk = await loadWidget();
    await authorize();
    if (!alive) return;
    widget = sdk.createUploadWidget({
      cloudName, uploadPreset,
      sources: ["local"], defaultSource: "local", resourceType: "image",
      multiple: false, maxFiles: 1, clientAllowedFormats: formats,
      maxFileSize: MAX_PHOTO_BYTES, maxImageFileSize: MAX_PHOTO_BYTES,
      folder: PRODUCT_PHOTO_FOLDER, asset_folder: PRODUCT_PHOTO_FOLDER,
      useAssetFolderAsPublicIdPrefix: true,
      cropping: false, showAdvancedOptions: false, showUploadMoreButton: false,
      showCompletedButton: true, showPoweredBy: true, secure: true,
      language: "ru",
      text: { ru: {
        or: "или", back: "Назад", close: "Закрыть", no_results: "Ничего не найдено",
        menu: { files: "На устройстве" },
        local: {
          browse: "Выбрать фото", dd_title_single: "Перетащите фотографию сюда",
          dd_title_multi: "Перетащите фотографию сюда",
          drop_title_single: "Отпустите файл для загрузки", drop_title_multiple: "Отпустите фотографию"
        },
        actions: { upload: "Загрузить", clear_all: "Убрать", log_out: "Выйти" },
        queue: {
          title: "Фотография изделия", title_uploading: "Загружаем фотографию…",
          title_uploading_with_counter: "Загружаем фотографию…",
          mini_title: "Загружено", mini_title_uploading: "Загружаем",
          show_completed: "Показать результат", retry_failed: "Повторить",
          abort_all: "Отменить", upload_more: "Выбрать другую", done: "Готово",
          statuses: { uploading: "Загружаем…", error: "Ошибка", uploaded: "Готово", aborted: "Отменено" }
        },
        uploader: { errors: {
          file_too_large: "Выберите фотографию не больше 8 МБ.",
          max_file_size: "Выберите фотографию не больше 8 МБ.",
          allowed_formats: "Подойдут только JPEG, PNG и WebP.",
          max_number_of_files: "Выберите одну фотографию."
        } },
        notifications: {
          general_error: "Не удалось загрузить фотографию. Попробуйте ещё раз.",
          general_prompt: "Продолжить?", limit_reached: "Выберите одну фотографию.",
          no_new_files: "Эта фотография уже загружена.", great: "Готово"
        },
        crop: { close_prompt: "Прервать загрузку фотографии?", close_btn: "Да" },
        landscape_overlay: {
          title: "Поверните телефон", description: "Для выбора фотографии используйте вертикальное положение."
        }
      } },
      preBatch: async (callback, data) => {
        try {
          if (!alive) { callback({ cancel: true }); return; }
          await authorize();
          validatePhotoSelection(data.files);
          if (!alive) { callback({ cancel: true }); return; }
          callback();
        } catch (failure) {
          callback({ cancel: true });
          fail(failure);
        }
      }
    }, event);
    onStatus?.("choosing");
    widget.open("local");
  })().catch(fail);
  return { close, destroy };
}
