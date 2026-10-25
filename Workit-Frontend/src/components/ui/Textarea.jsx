const Textarea = ({ className = '', ...props }) => (
  <textarea
    className={`w-full rounded-xl border border-white/[0.1] bg-white/[0.045] px-3 py-2.5 text-sm text-white shadow-inner shadow-black/10 outline-none placeholder:text-zinc-600 focus:border-white/35 focus:bg-white/[0.07] focus:ring-2 focus:ring-white/10 ${className}`}
    {...props}
  />
);

export default Textarea;
