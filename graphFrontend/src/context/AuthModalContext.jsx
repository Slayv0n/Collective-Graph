import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import AuthModal from '../components/AuthModal/AuthModal.jsx';

const AuthModalContext = createContext(null);

export function AuthModalProvider({ children }) {
    const [open, setOpen] = useState(false);
    const [initialMode, setInitialMode] = useState('login');

    const openAuth = useCallback((mode = 'login') => {
        setInitialMode(mode === 'register' ? 'register' : 'login');
        setOpen(true);
    }, []);
    const closeAuth = useCallback(() => setOpen(false), []);

    const value = useMemo(() => ({ openAuth, closeAuth }), [openAuth, closeAuth]);
    return (
        <AuthModalContext.Provider value={value}>
            {children}
            <AuthModal open={open} initialMode={initialMode} onClose={closeAuth} />
        </AuthModalContext.Provider>
    );
}

export const useAuthModal = () => {
    const context = useContext(AuthModalContext);
    if (!context) throw new Error('useAuthModal должен использоваться внутри AuthModalProvider');
    return context;
};
