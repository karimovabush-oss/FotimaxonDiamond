export default function FieldError({ children, id }) {
  return children ? <span id={id} className="admin-field-error">{children}</span> : null;
}
