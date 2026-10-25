const base =
  'inline-flex items-center justify-center rounded-xl border text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111f] disabled:cursor-not-allowed disabled:opacity-60 shadow-lg shadow-black/10';

const variants = {
  primary: 'border-white/20 bg-white text-zinc-950 hover:-translate-y-0.5 hover:bg-zinc-200 focus-visible:ring-white',
  secondary: 'border-white/10 bg-white/[0.06] text-slate-100 hover:-translate-y-0.5 hover:bg-white/[0.1] focus-visible:ring-slate-300',
  ghost: 'border-transparent bg-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white focus-visible:ring-slate-300',
};

const sizes = {
  md: 'px-4 py-2',
  sm: 'px-3 py-1.5 text-xs',
};

const Button = ({ as = 'button', variant = 'primary', size = 'md', className = '', ...props }) => {
  const Component = as;
  return (
    <Component
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    />
  );
};

export default Button;
