import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../AuthContext';
import Modal from '../Modal/Modal.jsx';

const EMPTY_FORM = {
    company: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
};

function AuthModal({ open, onClose, initialMode = 'login' }) {
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setMode(initialMode);
        setForm(EMPTY_FORM);
        setError('');
        setBusy(false);
    }, [open, initialMode]);

    const updateField = (field) => (event) => {
        setForm((previous) => ({ ...previous, [field]: event.target.value }));
        if (error) setError('');
    };

    const switchMode = (nextMode) => {
        setMode(nextMode);
        setError('');
    };

    const handleLogin = async (event) => {
        event.preventDefault();
        if (!form.email.trim() || !form.password) {
            setError('Введите email и пароль');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await login(form.email, form.password);
            onClose();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось войти');
        } finally {
            setBusy(false);
        }
    };

    const handleRegister = async (event) => {
        event.preventDefault();
        if (!form.company.trim() || !form.name.trim() || !form.email.trim() || !form.password) {
            setError('Заполните все обязательные поля');
            return;
        }
        if (form.password.length < 6) {
            setError('Пароль должен содержать минимум 6 символов');
            return;
        }
        if (form.password !== form.confirmPassword) {
            setError('Пароли не совпадают');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const createdUser = await register(form);
            onClose();
            navigate(`/account/${createdUser.id}`);
        } catch (requestError) {
            setError(requestError.message || 'Не удалось зарегистрироваться');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="Вход и регистрация">
            <div className="auth-tabs" role="tablist">
                <button
                    type="button"
                    className={`auth-tab${mode === 'login' ? ' active' : ''}`}
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => switchMode('login')}
                >
                    Вход
                </button>
                <button
                    type="button"
                    className={`auth-tab${mode === 'register' ? ' active' : ''}`}
                    role="tab"
                    aria-selected={mode === 'register'}
                    onClick={() => switchMode('register')}
                >
                    Регистрация
                </button>
            </div>

            {mode === 'login' && (
                <form className="modal-form" onSubmit={handleLogin} noValidate>
                    <label className="form-field">
                        <span>Email</span>
                        <input
                            type="email"
                            name="email"
                            className="field-input"
                            placeholder="a.sokolov@cograph.local"
                            autoComplete="email"
                            value={form.email}
                            onChange={updateField('email')}
                        />
                    </label>
                    <label className="form-field">
                        <span>Пароль</span>
                        <input
                            type="password"
                            name="password"
                            className="field-input"
                            placeholder="••••••"
                            autoComplete="current-password"
                            value={form.password}
                            onChange={updateField('password')}
                        />
                    </label>
                    {error && <div className="form-error">{error}</div>}
                    <div className="modal-actions">
                        <button type="submit" className="btn-primary" disabled={busy}>
                            {busy ? 'Вход...' : 'Войти'}
                        </button>
                    </div>
                </form>
            )}

            {mode === 'register' && (
                <form className="modal-form" onSubmit={handleRegister} noValidate>
                    <label className="form-field">
                        <span>Название компании</span>
                        <input
                            type="text"
                            name="company"
                            className="field-input"
                            placeholder="Например, CoGraph Tech"
                            value={form.company}
                            onChange={updateField('company')}
                        />
                    </label>
                    <label className="form-field">
                        <span>ФИО</span>
                        <input
                            type="text"
                            name="name"
                            className="field-input"
                            placeholder="Петров Пётр"
                            autoComplete="name"
                            value={form.name}
                            onChange={updateField('name')}
                        />
                    </label>
                    <label className="form-field">
                        <span>Email</span>
                        <input
                            type="email"
                            name="email"
                            className="field-input"
                            placeholder="petrov@cograph.local"
                            autoComplete="email"
                            value={form.email}
                            onChange={updateField('email')}
                        />
                    </label>
                    <div className="form-col">
                        <label className="form-field">
                            <span>Пароль</span>
                            <input
                                type="password"
                                name="password"
                                className="field-input"
                                placeholder="Минимум 6 символов"
                                autoComplete="new-password"
                                value={form.password}
                                onChange={updateField('password')}
                            />
                        </label>
                        <label className="form-field">
                            <span>Повторите пароль</span>
                            <input
                                type="password"
                                name="confirmPassword"
                                className="field-input"
                                placeholder="Ещё раз"
                                autoComplete="new-password"
                                value={form.confirmPassword}
                                onChange={updateField('confirmPassword')}
                            />
                        </label>
                    </div>
                    {error && <div className="form-error">{error}</div>}
                    <div className="modal-actions">
                        <button type="submit" className="btn-primary" disabled={busy}>
                            {busy ? 'Регистрация...' : 'Зарегистрироваться'}
                        </button>
                    </div>
                </form>
            )}
        </Modal>
    );
}

export default AuthModal;
