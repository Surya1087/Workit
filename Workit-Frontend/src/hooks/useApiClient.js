import { createContext, useContext } from 'react';

export const ApiContext = createContext(null);
export function useApiClient() {
  const api = useContext(ApiContext);
  if (!api) throw new Error('Missing API provider');
  return api;
}
