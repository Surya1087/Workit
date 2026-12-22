import { ClerkFailed, ClerkLoading } from '@clerk/clerk-react';
import { Loading, Notice } from './Feedback';
import Brand from './Brand';

export default function AuthLayout({ registering, children }) {
  return (
    <div className="auth-screen shell">
      <div className="auth-intro">
        <Brand />
        <div className="auth-summary hidden lg:block mt-10">
          <p>{registering ? 'Find your next gig or hire a freelancer.' : 'Pick up where you left off.'}</p>
          <span className="text-muted text-lg">{registering
            ? 'One account lets you send proposals and post projects.'
            : 'Return to your saved gigs, bids and conversations.'}</span>
        </div>
      </div>
      <div className="auth-form">
        <ClerkLoading><Loading>Loading account access…</Loading></ClerkLoading>
        <ClerkFailed>
          <Notice retry={() => window.location.reload()}>Account access couldn’t load. Check your connection and try again.</Notice>
        </ClerkFailed>
        {children}
        <a className="inline-link inline-flex items-center min-h-11" href="/privacy.html">Privacy policy</a>
      </div>
    </div>
  );
}
