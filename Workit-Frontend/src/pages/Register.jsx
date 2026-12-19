import AuthLayout from '../components/ui/AuthLayout';
import { SignUp } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { authPath, returnPath } from '../services/authPath';

export default function Register() {
  const destination = returnPath(useLocation().search);
  return (
    <AuthLayout registering>
      <SignUp
        routing="path"
        path="/register"
        signInUrl={authPath('/login', destination)}
        forceRedirectUrl={destination}
        signInForceRedirectUrl={destination}
      />
    </AuthLayout>
  );
}
