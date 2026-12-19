export default function Input({ className = '', ...props }) {
  return <input className={`field ${className}`} {...props} />;
}
