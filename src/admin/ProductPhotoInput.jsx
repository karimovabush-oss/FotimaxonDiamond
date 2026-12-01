import { useEffect, useRef, useState } from "react";
import { ChevronDown, Image as ImageIcon, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import Photo from "./Photo.jsx";
import { cloudinaryUploadConfigured, startProductImageUpload } from "../lib/cloudinaryUpload.js";
import "./photo-upload.css";

const uploadStages = {
  preparing: "Подготавливаем окно загрузки…",
  choosing: "Выберите фотографию на устройстве.",
  uploading: "Загружаем фотографию…",
  validating: "Проверяем фотографию…"
};

function isVerifiedPhotoUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function isMalformedUrlError(message) {
  return Boolean(message && /корректн|некоррект|неверн|формат.*ссылк|ссылк.*формат|invalid|malformed/i.test(message));
}

export default function ProductPhotoInput({
  value = "",
  onChange,
  disabled = false,
  error,
  onBusyChange
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadError, setUploadError] = useState("");
  const controllerRef = useRef(null);
  const activeRef = useRef(false);
  const mountedRef = useRef(true);
  const sessionRef = useRef(0);
  const onChangeRef = useRef(onChange);
  const onBusyChangeRef = useRef(onBusyChange);

  onChangeRef.current = onChange;
  onBusyChangeRef.current = onBusyChange;

  const hasValue = Boolean(value);
  const malformedError = isMalformedUrlError(error);
  const missingPhotoError = Boolean(error && !hasValue && !malformedError);

  useEffect(() => {
    if (malformedError) setDetailsOpen(true);
  }, [malformedError]);

  function finishSession(session) {
    if (!mountedRef.current || session !== sessionRef.current || !activeRef.current) return;
    activeRef.current = false;
    controllerRef.current = null;
    setUploadStatus("");
    onBusyChangeRef.current?.(false);
  }

  function startUpload() {
    if (disabled || !cloudinaryUploadConfigured || activeRef.current) return;
    const session = ++sessionRef.current;
    activeRef.current = true;
    setUploadError("");
    setUploadStatus(uploadStages.preparing);
    onBusyChangeRef.current?.(true);

    try {
      const controller = startProductImageUpload({
        onStatus(status) {
          if (!mountedRef.current || !activeRef.current || session !== sessionRef.current) return;
          setUploadStatus(uploadStages[status] || uploadStages.preparing);
        },
        onSuccess(secureUrl) {
          if (!mountedRef.current || !activeRef.current || session !== sessionRef.current) return;
          if (isVerifiedPhotoUrl(secureUrl)) {
            onChangeRef.current?.(secureUrl);
          } else {
            setUploadError("Не удалось подтвердить фотографию. Попробуйте загрузить её ещё раз.");
          }
        },
        onError(message) {
          if (!mountedRef.current || !activeRef.current || session !== sessionRef.current) return;
          setUploadError(typeof message === "string" && message.trim()
            ? message
            : "Не удалось загрузить фотографию. Попробуйте ещё раз.");
        },
        onClose() {
          finishSession(session);
        }
      });

      if (mountedRef.current && activeRef.current && session === sessionRef.current) {
        controllerRef.current = controller;
      } else {
        controller?.destroy?.();
      }
    } catch {
      if (mountedRef.current && session === sessionRef.current) {
        setUploadError("Не удалось открыть окно загрузки. Попробуйте ещё раз.");
        finishSession(session);
      }
    }
  }

  function closeUpload() {
    const controller = controllerRef.current;
    const session = sessionRef.current;
    try {
      controller?.close?.();
    } finally {
      finishSession(session);
    }
  }

  function clearPhoto() {
    if (disabled) return;
    setUploadError("");
    onChangeRef.current?.("");
  }

  function editUrl(nextValue) {
    setUploadError("");
    onChangeRef.current?.(nextValue);
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionRef.current += 1;
      activeRef.current = false;
      const controller = controllerRef.current;
      controllerRef.current = null;
      try {
        controller?.destroy?.();
      } finally {
        onBusyChangeRef.current?.(false);
      }
    };
  }, []);

  return (
    <section className="admin-photo-input" aria-label="Фотография изделия" tabIndex={-1}
      aria-invalid={missingPhotoError ? "true" : undefined} aria-describedby={error ? "err-image" : undefined}>
      {hasValue && (
        <div className="admin-photo-input__preview">
          <Photo
            src={value}
            alt="Предпросмотр фотографии изделия"
            className="admin-photo-input__image"
          />
          <div className="admin-photo-input__copy">
            <span className="admin-photo-input__caption">Фотография изделия</span>
            <strong className="admin-photo-input__filename">Фото добавлено</strong>
            <button
              type="button"
              className="admin-photo-input__remove"
              aria-label="Убрать фото"
              onClick={clearPhoto}
              disabled={disabled || activeRef.current}
            >
              <Trash2 size={15} aria-hidden="true" />
              Убрать фото
            </button>
            <p className="admin-photo-input__remote-note">
              Файл останется в хранилище; здесь фото убирается только из этой формы.
            </p>
          </div>
        </div>
      )}

      <div className="admin-photo-input__actions">
        <button
          type="button"
          className="admin-button admin-button--primary admin-photo-input__upload"
          onClick={startUpload}
          disabled={disabled || !cloudinaryUploadConfigured || activeRef.current}
          aria-invalid={missingPhotoError ? "true" : undefined}
          aria-describedby={error ? "err-image" : undefined}
        >
          {activeRef.current
            ? <LoaderCircle size={16} aria-hidden="true" />
            : hasValue
              ? <ImageIcon size={16} aria-hidden="true" />
              : <Upload size={16} aria-hidden="true" />}
          {hasValue ? "Заменить фото" : "Загрузить фото"}
        </button>
        <p className="admin-photo-input__hint">
          Выберите файл или фотографию из галереи телефона; на компьютере можно перетащить файл в открытое окно загрузки.
        </p>
        <p className="admin-photo-input__limits">JPEG, PNG или WebP · до 8 МБ</p>
        {!cloudinaryUploadConfigured && (
          <p className="admin-photo-input__unavailable" role="status">
            Загрузка фотографий пока не подключена.
          </p>
        )}
        {activeRef.current && (
          <div className="admin-photo-input__status" role="status" aria-live="polite">
            <span className="admin-photo-input__status-mark" aria-hidden="true" />
            {uploadStatus || uploadStages.preparing}
            <button type="button" className="admin-photo-input__remove" onClick={closeUpload}>
              <X size={15} aria-hidden="true" />
              Закрыть окно
            </button>
          </div>
        )}
        {uploadError && (
          <p className="admin-photo-input__error" role="alert">{uploadError}</p>
        )}
        {error && (
          <p className="admin-photo-input__error" id="err-image">{error}</p>
        )}
      </div>

      <details
        className="admin-photo-input__details"
        open={detailsOpen}
        onToggle={event => setDetailsOpen(event.currentTarget.open)}
      >
        <summary>
          <span>Дополнительный способ: ссылка на фото</span>
          <ChevronDown className="admin-photo-input__chevron" size={17} aria-hidden="true" />
        </summary>
        <label className="admin-photo-input__url-field">
          Ссылка на фотографию
          <input
            type="url"
            value={value || ""}
            onChange={event => editUrl(event.target.value)}
            placeholder="https://…"
            aria-label="Ссылка на фотографию"
            aria-invalid={malformedError ? "true" : undefined}
            aria-describedby={error ? "err-image" : undefined}
            disabled={disabled || activeRef.current}
          />
        </label>
      </details>
    </section>
  );
}
