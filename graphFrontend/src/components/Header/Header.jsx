import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from "../../AuthContext";
import Registration from '../Registration/Registration.jsx';
import CreateEmployeeModal from '../CreateEmployeeModal/CreateEmployeeModal.jsx';

import logo from '../../assets/icons/logo.svg';
import plus from '../../assets/icons/plus.svg';
import userIcon from '../../assets/icons/user.svg';

function Header() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
    const [isEmployeeCreateOpen, setIsEmployeeCreateOpen] = useState(false);

    const handleNavigate = () => {
        navigate(`/account/${user?.id}`);
    };

    const getNavLinkClass = ({ isActive }) =>
        `no-underline text-2xl transition-all duration-200 max-[1300px]:hidden ${
            isActive
                ? 'text-[var(--black-color-100)]'
                : 'text-[var(--black-color-70)] hover:text-[var(--black-color-80)]'
        }`;

    return (
        <header className="flex flex-row items-center justify-between px-[3.75rem] py-3 border-b border-[var(--acsent-color-100)] relative">

            <div className="flex flex-row items-center justify-start gap-8 relative">
                <img className="w-10 h-auto max-w-full" src={logo} alt="Logo" />

                <nav className="flex gap-8">
                    <NavLink to="/" className={getNavLinkClass} end>
                        Корпоративный граф
                    </NavLink>
                    <NavLink to="/history" className={`${getNavLinkClass} max-[1032px]:hidden`}>
                        История проектов
                    </NavLink>
                    <NavLink to="/department" className={`${getNavLinkClass} max-[810px]:hidden`}>
                        Отделы и сотрудники
                    </NavLink>
                </nav>
            </div>

            <div className="flex flex-row items-center justify-start gap-5 relative">
                <button
                    className="bg-white rounded-[32px] border-2 border-[var(--acsent-color-100)] py-2 pl-3 pr-4 flex-shrink-0 flex items-center gap-2 transition-all duration-250 cursor-pointer"
                    onClick={() => setIsEmployeeCreateOpen(true)}
                >
                    <img className="flex-shrink-0 w-6 h-auto max-w-full" src={plus} alt="plus" />
                    <span className="text-[var(--black-color-100)] text-right text-xl">Добавить сотрудника</span>
                </button>

                {!user && (
                    <button
                        className="bg-[var(--acsent-color-100)] border-none rounded-[32px] py-2 pl-3 pr-4 flex flex-row gap-2 items-center justify-start flex-shrink-0 transition-all duration-250 cursor-pointer hover:opacity-90"
                        onClick={() => setIsRegistrationOpen(true)}
                    >
                        <img className="flex-shrink-0 w-6 h-auto max-w-full" src={userIcon} alt="user" />
                        <span className="text-white text-xl">Вход</span>
                    </button>
                )}

                {user && (
                    <button
                        className="bg-[var(--acsent-color-100)] border-none rounded-full p-2 flex flex-row gap-2 items-center justify-start flex-shrink-0 transition-all duration-250 cursor-pointer hover:opacity-90"
                        onClick={handleNavigate}
                    >
                        <img className="flex-shrink-0 w-6 h-auto max-w-full" src={userIcon} alt="profile" />
                    </button>
                )}
            </div>

            <Registration
                isOpen={isRegistrationOpen}
                onClose={() => setIsRegistrationOpen(false)}
            />

            <CreateEmployeeModal
                isOpen={isEmployeeCreateOpen}
                onClose={() => setIsEmployeeCreateOpen(false)}
            />
        </header>
    );
}

export default Header;