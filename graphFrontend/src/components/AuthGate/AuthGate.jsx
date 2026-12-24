import { useLocation } from 'react-router-dom';
import { useAuth } from '../../AuthContext';
import { useAuthModal } from '../../context/AuthModalContext';
import { useSeo } from '../../hooks/useSeo';
import logo from '../../assets/icons/logo.svg';

function LoginRequired() {
    const location = useLocation();
    const { openAuth } = useAuthModal();
    useSeo({
        title: 'Требуется вход — CoGraph',
        description: 'Войдите в аккаунт CoGraph или зарегистрируйтесь, чтобы просматривать данные компании.',
        path: location.pathname,
    });

    return (
        <section className="main-container">
            <div className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-5 rounded-[24px] border border-dashed border-[color:var(--black-color-30)] bg-white px-6 py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--acsent-color-10)]">
                    <img
                        src={logo}
                        alt=""
                        width="48"
                        height="48"
                    />
                </div>
                <h1 className="m-0 text-[2rem] font-bold">Требуется вход</h1>
                <p className="m-0 max-w-[520px] text-[1.1rem] [color:var(--black-color-70)]">
                    Войдите в аккаунт или зарегистрируйтесь, чтобы просматривать сотрудников,
                    проекты, отделы и граф связей вашей компании.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-3">
                    <button type="button" className="btn-primary" onClick={() => openAuth('login')}>
                        Войти
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => openAuth('register')}>
                        Зарегистрироваться
                    </button>
                </div>
            </div>
        </section>
    );
}

export default function AuthGate({ children }) {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <section className="main-container">
                <div className="empty-card">Проверка авторизации...</div>
            </section>
        );
    }
    if (!user?.id) return <LoginRequired />;
    return children;
}
