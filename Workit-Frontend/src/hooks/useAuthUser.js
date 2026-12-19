import { createContext, useContext } from 'react';

export const AccountContext = createContext({ authUser: null, NotificationBell: null });
export const useAuthUser = () => useContext(AccountContext);
