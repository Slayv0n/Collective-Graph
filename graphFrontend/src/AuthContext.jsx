import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import { api } from './api/client';

const AuthContext = createContext(null);

const clearTokens = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
};

const decodeAccessToken = (token) => {
    const decoded = jwtDecode(token);
    if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
        throw new Error('Срок действия токена истёк');
    }
    return {
        id: Number(decoded.userId),
        role: decoded.role,
        email: decoded.sub,
        companyId: Number(decoded.companyId) || 1,
        name: '',
    };
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const restoreSession = async () => {
            const token = localStorage.getItem('access_token');
            if (!token) {
                if (!cancelled) setIsLoading(false);
                return;
            }

            let decodedUser;
            try {
                decodedUser = decodeAccessToken(token);
            } catch {
                clearTokens();
                if (!cancelled) setIsLoading(false);
                return;
            }

            try {
                const profile = await api.get(`/users/get/${decodedUser.id}`);
                decodedUser = { ...decodedUser, name: profile?.name || '' };
            } catch {
                // Токен корректен, профиль может быть недоступен — работаем с данными из JWT.
            }

            if (!cancelled) {
                setUser(decodedUser);
                setIsLoading(false);
            }
        };

        restoreSession();
        return () => { cancelled = true; };
    }, []);

    const login = useCallback(async (email, password) => {
        const tokens = await api.post('/auth/login', { email: email.trim(), password }, { auth: false });
        localStorage.setItem('access_token', tokens.access_token);
        localStorage.setItem('refresh_token', tokens.refresh_token);

        let nextUser = decodeAccessToken(tokens.access_token);
        try {
            const profile = await api.get(`/users/get/${nextUser.id}`);
            nextUser = { ...nextUser, name: profile?.name || '' };
        } catch {
            // Имя не критично для входа.
        }
        setUser(nextUser);
        return nextUser;
    }, []);

    const register = useCallback(async (data) => {
        const created = await api.post('/users/create', {
            company: data.company.trim(),
            name: data.name.trim(),
            email: data.email.trim(),
            password: data.password,
            role: 'ADMIN',
        }, { auth: false });

        if (created.access_token) {
            localStorage.setItem('access_token', created.access_token);
            localStorage.setItem('refresh_token', created.refresh_token);
            const nextUser = {
                id: Number(created.id),
                role: 'ADMIN',
                email: created.email,
                companyId: Number(created.companyId) || 1,
                name: created.name || data.name,
            };
            setUser(nextUser);
            return nextUser;
        }
        return await login(data.email, data.password);
    }, [login]);

    const logout = useCallback(async () => {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
            try {
                await api.post('/auth/logout', { refreshToken }, { auth: false });
            } catch {
                // Выход должен работать и при недоступном сервере.
            }
        }
        clearTokens();
        setUser(null);
    }, []);

    const value = useMemo(
        () => ({ user, isLoading, login, register, logout }),
        [user, isLoading, login, register, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider');
    return context;
};
