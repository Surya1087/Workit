import { Link } from 'react-router-dom';

const ArrowUpRight = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M7 7h10v10" />
  </svg>
);

const ArrowRight = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Check = () => (
  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white">
    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
  </span>
);

const opportunities = [
  {
    title: 'Design a conversion-focused product page',
    category: 'Product design',
    budget: '$1,200',
    image: 'https://images.unsplash.com/photo-1558655146-d09347e92766?q=80&w=1200&auto=format&fit=crop',
  },
  {
    title: 'Build a visual identity for a new brand',
    category: 'Brand strategy',
    budget: '$850',
    image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?q=80&w=1200&auto=format&fit=crop',
  },
  {
    title: 'Ship a polished React dashboard',
    category: 'Development',
    budget: '$2,400',
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=1200&auto=format&fit=crop',
  },
];

const Home = () => (
  <div className="overflow-hidden bg-[#f3f1eb] text-zinc-950">
    <section className="relative px-4 pb-20 pt-32 sm:px-6 lg:px-10 lg:pb-28 lg:pt-40">
      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="relative z-10">
          <p className="mb-6 text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">Independent work, better connected</p>
          <h1 className="font-display max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-[-0.065em] text-zinc-950 sm:text-6xl lg:text-[5.8rem]">
            Good work starts with a <span className="text-[#a65f3b]">good match.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-zinc-600 sm:text-lg">
            Workit brings ambitious clients and independent talent together around clear briefs, thoughtful proposals, and work that moves forward.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className="group inline-flex items-center justify-center gap-2 rounded-full bg-zinc-950 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-zinc-950/15 transition hover:-translate-y-1 hover:bg-zinc-800">
              Start building on Workit <ArrowUpRight />
            </Link>
            <Link to="/gigs" className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-950/15 bg-white/50 px-6 py-3.5 text-sm font-bold text-zinc-900 transition hover:-translate-y-1 hover:bg-white">
              Explore opportunities <ArrowRight />
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-zinc-600">
            <span className="inline-flex items-center gap-2"><Check /> Clear briefs</span>
            <span className="inline-flex items-center gap-2"><Check /> Direct collaboration</span>
            <span className="inline-flex items-center gap-2"><Check /> Better outcomes</span>
          </div>
        </div>

        <div className="relative min-h-[520px] lg:min-h-[620px]">
          <div className="absolute inset-0 overflow-hidden rounded-[2rem] bg-zinc-300 shadow-2xl shadow-zinc-950/15">
            <img
              src="https://images.unsplash.com/photo-1752650736024-d6aac18abc2d?q=80&w=2000&auto=format&fit=crop"
              alt="Two collaborators reviewing work together at a desk"
              className="h-full w-full object-cover object-[68%_center]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-zinc-950/10" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <div className="max-w-sm rounded-2xl border border-white/25 bg-white/70 p-4 shadow-xl backdrop-blur-xl">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">The Workit principle</p>
                <p className="mt-2 font-display text-xl font-bold tracking-tight text-zinc-950">The best work feels collaborative from the start.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-24 max-w-7xl border-y border-zinc-950/10 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
          <span>For independent talent</span><span>For ambitious teams</span><span>For work with momentum</span><span>For better collaboration</span>
        </div>
      </div>
    </section>

    <section className="px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#a65f3b]">Explore the marketplace</p><h2 className="font-display mt-4 text-4xl font-extrabold tracking-[-0.05em] text-zinc-950 sm:text-5xl">A better brief deserves the right person.</h2></div>
          <Link to="/gigs" className="inline-flex items-center gap-2 text-sm font-bold text-zinc-700 transition hover:text-zinc-950">View all opportunities <ArrowRight /></Link>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {opportunities.map((opportunity) => (
            <Link to="/gigs" key={opportunity.title} className="group overflow-hidden rounded-[1.5rem] border border-zinc-950/10 bg-white transition hover:-translate-y-1 hover:shadow-2xl hover:shadow-zinc-950/10">
              <div className="relative aspect-[1.25] overflow-hidden bg-zinc-200"><img src={opportunity.image} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0" /><span className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-bold text-zinc-900 backdrop-blur">Open</span></div>
              <div className="p-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">{opportunity.category}</p><h3 className="mt-3 font-display text-xl font-bold tracking-tight text-zinc-950">{opportunity.title}</h3><div className="mt-8 flex items-center justify-between border-t border-zinc-950/10 pt-4"><span className="text-sm text-zinc-500">Project opportunity</span><span className="font-display text-lg font-extrabold text-zinc-950">{opportunity.budget}</span></div></div>
            </Link>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-zinc-950 px-4 py-20 text-white sm:px-6 lg:px-10 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[0.75fr_1.25fr] lg:items-start">
        <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">A simple rhythm</p><h2 className="font-display mt-4 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">From idea to done, without the drag.</h2><p className="mt-5 max-w-md text-base leading-8 text-zinc-400">A focused workflow for both sides of the marketplace, from the first project brief to the final milestone.</p><Link to="/register" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-white hover:text-zinc-300">Create your workspace <ArrowUpRight /></Link></div>
        <div className="grid gap-4">
          {['Create a clear brief', 'Review thoughtful proposals', 'Collaborate and ship confidently'].map((step, index) => (
            <div key={step} className="flex gap-5 border-t border-white/15 py-6"><span className="font-display text-3xl font-extrabold text-zinc-500">0{index + 1}</span><div><h3 className="font-display text-xl font-bold">{step}</h3><p className="mt-2 max-w-lg text-sm leading-7 text-zinc-400">{index === 0 ? 'Give great people the context they need to do great work.' : index === 1 ? 'Compare experience, ideas, and fit in one calm workspace.' : 'Keep communication, decisions, and progress close to the work.'}</p></div></div>
          ))}
        </div>
      </div>
    </section>

    <section className="px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="overflow-hidden rounded-[1.75rem] bg-zinc-300"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?q=80&w=1600&auto=format&fit=crop" alt="People collaborating around a table" loading="lazy" className="h-[420px] w-full object-cover grayscale" /></div>
        <div className="lg:pl-10"><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#a65f3b]">Built around people</p><blockquote className="mt-5 font-display text-3xl font-bold leading-tight tracking-[-0.04em] text-zinc-950 sm:text-4xl">“The strongest projects start with clarity, but they grow through trust.”</blockquote><p className="mt-7 text-sm font-semibold text-zinc-500">The Workit approach</p><div className="mt-8 grid grid-cols-3 gap-4 border-t border-zinc-950/10 pt-5 text-sm"><div><p className="font-display text-2xl font-extrabold">01</p><p className="mt-1 text-zinc-500">Clear briefs</p></div><div><p className="font-display text-2xl font-extrabold">02</p><p className="mt-1 text-zinc-500">Thoughtful bids</p></div><div><p className="font-display text-2xl font-extrabold">03</p><p className="mt-1 text-zinc-500">Work in motion</p></div></div></div>
      </div>
    </section>

    <section className="px-4 pb-20 sm:px-6 lg:px-10 lg:pb-28">
      <div className="mx-auto max-w-7xl rounded-[2rem] bg-[#d8c5b5] p-8 sm:p-12 lg:p-16"><div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-700">Make room for better work</p><h2 className="font-display mt-4 max-w-2xl text-4xl font-extrabold tracking-[-0.05em] text-zinc-950 sm:text-5xl">Your next meaningful collaboration starts here.</h2></div><Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-full bg-zinc-950 px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-zinc-800">Join Workit <ArrowUpRight /></Link></div></div>
    </section>

    <footer className="border-t border-zinc-950/10 px-4 py-10 sm:px-6 lg:px-10"><div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div><Link to="/" className="font-display text-lg font-extrabold text-zinc-950">Workit</Link><p className="mt-3 text-sm text-zinc-500">A focused marketplace for work that matters.</p></div><div className="flex flex-wrap gap-5 text-sm font-semibold text-zinc-500"><Link to="/gigs" className="hover:text-zinc-950">Explore</Link><Link to="/register" className="hover:text-zinc-950">Create account</Link><Link to="/login" className="hover:text-zinc-950">Sign in</Link></div></div></footer>
  </div>
);

export default Home;
