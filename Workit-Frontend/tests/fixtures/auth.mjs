const id = localStorage.getItem('account');
const user = id ? { id } : null;
const getToken = async () => id;

export const useAuth = () => ({ isLoaded: true, isSignedIn: !!user, getToken });
export const useUser = () => ({ ...useAuth(), user });
export const ClerkProvider = ({ children }) => children;
export const SignedIn = ({ children }) => user && children;
export const SignedOut = ({ children }) => !user && children;
export const UserButton = () => 'Account';
export const SignIn = () => 'Sign in';
export const SignUp = () => 'Register';
