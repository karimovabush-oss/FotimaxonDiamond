import AdminAccessGate from "./AdminAccessGate.jsx";
import AdminPage from "../AdminPage.jsx";

export default function AdminRoute({ user, language, categories, typeLabel }) {
  return <AdminAccessGate user={user} language={language}>
    <AdminPage language={language} categories={categories} typeLabel={typeLabel} />
  </AdminAccessGate>;
}
