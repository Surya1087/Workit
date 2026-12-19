import Brand from '../components/ui/Brand';
import { SignIn } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { authPath, returnPath } from '../services/authPath';

export default function Login() {
  const destination = returnPath(useLocation().search);
  return (
    <div className="auth-screen min-h-dvh flex flex-col gap-7 items-center justify-center bg-canvas p-4">
      <Brand />
      <SignIn
        routing="path"
        path="/login"
        signUpUrl={authPath('/register', destination)}
        forceRedirectUrl={destination}
        signUpForceRedirectUrl={destination}
      />
    </div>
  );
}
