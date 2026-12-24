import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../AuthContext';
import { useCompanyData } from '../../context/CompanyDataContext';
import { useAuthModal } from '../../context/AuthModalContext';
import CreateEmployeeModal from '../CreateEmployeeModal/CreateEmployeeModal.jsx';

import logo from '../../assets/icons/logo.svg';
import plus from '../../assets/icons/plus.svg';
import userIcon from '../../assets/icons/user.svg';

function Header() {
    const { user } = useAuth();
    const { refresh } = useCompanyData();
    const { openAuth } = useAuthModal();
    const navigate = useNavigate();
    const [isEmployeeCreateOpen, setIsEmployeeCreateOpen] = useState(false);

    const handleAuthClick = () => {
        if (user?.id) {
            navigate(`/account/${user.id}`);
            return;
        }
        openAuth('login');
    };

    const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;
    const profileLabel = user?.name ? user.name.split(' ')[0] : 'Профиль';

    return (
        <>
            <header className="site-header">
                <div className="header-left">
                    <Link to="/" className="header-logo-link" title="CoGraph">
                        <img className="header-logo" src={logo} alt="CoGraph" />
                    </Link>
                    <nav className="header-nav" aria-label="Основная навигация">
                        <NavLink to="/" end className={navClass}>Корпоративный граф</NavLink>
                        <NavLink to="/history" className={navClass}>История проектов</NavLink>
                        <NavLink to="/department" className={navClass}>Отделы и сотрудники</NavLink>
                    </nav>
                </div>

                <div className="header-right">
                    <button
                        type="button"
                        className="btn-outline-pill"
                        onClick={() => {
                            if (user?.id) setIsEmployeeCreateOpen(true);
                            else openAuth('login');
                        }}
                    >
                        <img src={plus} alt="" width="22" height="22" />
                        <span>Добавить сотрудника</span>
                    </button>

                    <button
                        type="button"
                        className="btn-primary-pill"
                        onClick={handleAuthClick}
                    >
                        <img src={userIcon} alt="" width="22" height="22" />
                        <span>{user?.id ? profileLabel : 'Вход'}</span>
                    </button>
                </div>
            </header>

            <CreateEmployeeModal
                open={isEmployeeCreateOpen}
                onClose={() => setIsEmployeeCreateOpen(false)}
                onCreated={() => refresh({ silent: true })}
            />
        </>
    );
}

export default Header;
