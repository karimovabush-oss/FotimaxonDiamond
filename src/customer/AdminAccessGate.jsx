import { useEffect, useRef, useState } from "react";
import { verifyAdminAccess } from "../lib/firebaseCatalog.js";

// Keep the existing admin gate intact. Do not mount its sign-out-on-denial
// observer for a signed-in customer who has merely followed an admin URL.
export default function AdminAccessGate({ user, language, children }) {
  const [access, setAccess] = useState(null);
  const enteredSignedIn = useRef(Boolean(user));
  useEffect(() => {
    let current = true;
    let timer;
    if (user) {
      timer = setTimeout(() => current && setAccess({ uid: user.uid, allowed: false }), 8000);
      verifyAdminAccess().then(() => {
        if (current) setAccess({ uid: user.uid, allowed: true });
      }).catch(() => {
        if (current) setAccess({ uid: user.uid, allowed: false });
      }).finally(() => clearTimeout(timer));
    }
    return () => { current = false; clearTimeout(timer); };
  }, [user?.uid]);
  if (!enteredSignedIn.current || !user || (access?.uid === user.uid && access.allowed)) return children;
  const t = {
    ru: ["Проверяем доступ…", "Этот раздел доступен только сотрудникам магазина.", "Мой аккаунт"],
    en: ["Checking access…", "This area is for store staff only.", "My account"],
    uz: ["Ruxsat tekshirilmoqda…", "Bu bo‘lim faqat do‘kon xodimlari uchun.", "Mening hisobim"]
  }[language];
  return <main className="standalone-page customer-page"><div className="customer-wrap" role="status">
    <h1>{access?.uid === user.uid ? t[1] : t[0]}</h1>
    <a className="customer-button" href="#/account">{t[2]}</a>
  </div></main>;
}
