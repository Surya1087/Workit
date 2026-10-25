import { SignUp } from '@clerk/clerk-react';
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

const Register = () => (
  <div className="min-h-screen bg-transparent px-4 py-8 sm:px-6 lg:px-10">
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[0.85fr_0.95fr] lg:gap-20">
      <div className="hidden lg:block lg:order-2">
        <Link to="/" className="font-display text-lg font-extrabold text-white">Workit</Link>
        <p className="page-kicker mt-20">Start with intention</p>
        <h1 className="page-title mt-5 max-w-xl text-5xl font-extrabold leading-[1.05] text-white">Build a workspace around the work you want.</h1>
        <p className="mt-6 max-w-lg text-base leading-8 text-slate-400">Whether you are hiring or building, Workit gives you a focused place to make the next collaboration count.</p>
        <div className="mt-10 space-y-3 text-sm text-slate-300"><div className="flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-white" /> Share a clear brief</div><div className="flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-zinc-400" /> Meet thoughtful talent</div><div className="flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-zinc-600" /> Keep progress visible</div></div>
      </div>
      <div className="mx-auto w-full max-w-md lg:order-1">
        <div className="mb-6 flex items-center justify-between lg:hidden"><Link to="/" className="font-display text-lg font-extrabold text-white">Workit</Link><Link to="/login" className="text-sm font-semibold text-zinc-200">Sign in</Link></div>
        <SignUp routing="path" path="/register" signInUrl="/login" appearance={clerkAppearance} />
      </div>
    </div>
  </div>
);

export default Register;
