export default function Textarea({ className = '', ...props }) {
  return <textarea className={`field resize-y ${className}`} {...props} />;
}
