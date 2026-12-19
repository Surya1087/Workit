const readEnv = (key, { optional = false, fallback } = {}) => {
  const value = import.meta.env[key];
  if (value === undefined || value === null || value === '') {
    if (optional) return fallback;
    console.error(`❌ Missing environment variable: ${key}`);
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  apiBaseUrl: readEnv('VITE_API_BASE_URL'),
  clerkPublishableKey: import.meta.env.VITE_CLERK_PRODUCTION_PUBLISHABLE_KEY ||
    readEnv('VITE_CLERK_PUBLISHABLE_KEY'),
};