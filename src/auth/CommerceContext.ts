import { createContext, useContext } from 'react';

export const CommerceContext = createContext(true);
export const useCommerce = () => useContext(CommerceContext);
