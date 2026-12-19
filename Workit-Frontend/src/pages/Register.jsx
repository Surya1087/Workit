import Brand from '../components/ui/Brand';
import { SignUp } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { authPath, returnPath } from '../services/authPath';

export default function Register() {
  const destination = returnPath(useLocation().search);
  return (
    <div className="auth-screen min-h-dvh flex flex-col gap-7 items-center justify-center bg-canvas p-4">
      <Brand />
      <SignUp
        routing="path"
        path="/register"
        signInUrl={authPath('/login', destination)}
        forceRedirectUrl={destination}
        signInForceRedirectUrl={destination}
      />
    </div>
  );
}
