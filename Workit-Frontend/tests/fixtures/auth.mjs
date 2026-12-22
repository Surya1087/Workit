const id = localStorage.getItem('account');
const user = id ? { id } : null;
const getToken = async () => id;

export const useClerk = () => ({ signOut: async ({ redirectUrl }) => {
  localStorage.removeItem('account');
  location.assign(redirectUrl);
} });
export const useAuth = () => ({ isLoaded: true, isSignedIn: !!user, getToken });
export const useUser = () => ({ ...useAuth(), user });
export const ClerkProvider = ({ children }) => children;
export const SignedIn = ({ children }) => user && children;
export const SignedOut = ({ children }) => !user && children;
export const UserButton = () => 'Account';
export const SignIn = () => 'Sign in';
export const SignUp = () => 'Register';

export const ClerkLoading = () => null;
export const ClerkFailed = ({ children }) => sessionStorage.clerkFailure ? children : null;
