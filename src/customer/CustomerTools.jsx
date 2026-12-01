import { Heart, ShoppingBag, UserRound } from "lucide-react";
import getCustomerMessages from "./messages.js";
import "./customer.css";

export default function CustomerTools({ language, favoriteCount, cartCount, onNavigate }) {
  const t = getCustomerMessages(language);
  const links = [
    { page: "favorites", label: t.favoritesShort, count: favoriteCount, icon: Heart },
    { page: "cart", label: t.cartShort, count: cartCount, icon: ShoppingBag },
    { page: "account", label: t.account, count: null, icon: UserRound },
  ];
  return (
    <nav className="customer-tools" aria-label={t.account}>
      {links.map(({ page, label, count, icon: Icon }) => (
        <button
          className="customer-tool"
          type="button"
          key={page}
          onClick={() => onNavigate?.(page)}
          aria-label={count > 0 ? `${label}, ${count}` : label}
          title={label}
        >
          <span className="customer-tool-icon"><Icon size={18} strokeWidth={1.55} aria-hidden="true" />
            {count > 0 && <span className="customer-tool-count" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
          </span>
          <span className="customer-tool-label">{label}</span>
        </button>
      ))}
    </nav>
  );
}
