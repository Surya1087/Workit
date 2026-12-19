import AuthLayout from '../components/ui/AuthLayout';
import { SignIn } from '@clerk/clerk-react';
import { useLocation } from 'react-router-dom';
import { authPath, returnPath } from '../services/authPath';

export default function Login() {
  const destination = returnPath(useLocation().search);
  return (
    <AuthLayout>
      <SignIn
        routing="path"
        path="/login"
        signUpUrl={authPath('/register', destination)}
        forceRedirectUrl={destination}
        signUpForceRedirectUrl={destination}
      />
    </AuthLayout>
  );
}
