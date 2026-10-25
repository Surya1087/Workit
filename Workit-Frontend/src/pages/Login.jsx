import { SignIn } from '@clerk/clerk-react';
import { Link } from 'react-router-dom';

const clerkAppearance = {
  variables: {
    colorPrimary: '#f4f4f0',
    colorBackground: '#101d32',
    colorInputBackground: 'rgba(255,255,255,0.045)',
    colorInputText: '#f8fafc',
    colorText: '#f8fafc',
    colorTextSecondary: '#8ea0b8',
    borderRadius: '14px',
  },
  elements: {
    rootBox: 'w-full',
    card: 'w-full border border-white/[0.1] bg-[#101d32]/95 shadow-2xl shadow-slate-950/50 backdrop-blur-xl',
    headerTitle: 'font-display text-2xl font-extrabold tracking-tight text-white',
    headerSubtitle: 'text-slate-400',
    formFieldLabel: 'text-slate-300',
    formFieldInput: 'border-white/[0.1] bg-white/[0.045] text-white shadow-none',
    formButtonPrimary: 'bg-white text-zinc-950 shadow-lg shadow-black/30 hover:bg-zinc-200',
    footerActionLink: 'text-zinc-200 hover:text-white',
    socialButtonsBlockButton: 'border-white/[0.1] bg-white/[0.04] text-slate-100 hover:bg-white/[0.08]',
    dividerLine: 'bg-white/[0.1]',
    dividerText: 'text-slate-500',
  },
};

const Login = () => (
  <div className="min-h-screen bg-transparent px-4 py-8 sm:px-6 lg:px-10">
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[0.95fr_0.85fr] lg:gap-20">
      <div className="hidden lg:block">
        <Link to="/" className="font-display text-lg font-extrabold text-white">Workit</Link>
        <p className="page-kicker mt-20">Welcome back</p>
        <h1 className="page-title mt-5 max-w-xl text-5xl font-extrabold leading-[1.05] text-white">Good work is easier to find when the workspace feels right.</h1>
        <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">Pick up where you left off, review new opportunities, and keep your next project moving.</p>
        <div className="mt-10 grid max-w-lg gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4"><p className="text-sm font-semibold text-white">Focused discovery</p><p className="mt-2 text-xs leading-6 text-slate-500">Find relevant work without the noise.</p></div><div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4"><p className="text-sm font-semibold text-white">Clear collaboration</p><p className="mt-2 text-xs leading-6 text-slate-500">Keep proposals and progress together.</p></div></div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between lg:hidden"><Link to="/" className="font-display text-lg font-extrabold text-white">Workit</Link><Link to="/register" className="text-sm font-semibold text-zinc-200">Create account</Link></div>
        <SignIn routing="path" path="/login" signUpUrl="/register" redirectUrl="/" appearance={clerkAppearance} />
      </div>
    </div>
  </div>
);

export default Login;
