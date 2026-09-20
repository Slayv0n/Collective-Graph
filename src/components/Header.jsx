import { useState } from 'react';
import './Header.css'
import { NavLink } from 'react-router-dom'
import logo from '../assets/icons/logo.svg'
import plus from '../assets/icons/plus.svg'
import user from '../assets/icons/user.svg'
import Registration from './Registration'

function Header() {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return(
        <div className="header">
            <div className="left-section">
                <img className="logo" src={logo} />
                <div className="nav-links">
                    <NavLink to="/" className="link-graph" end>
                        Корпоративный граф
                    </NavLink>
                    <NavLink to="/history" className="link-history">
                        История проектов
                    </NavLink>
                </div>
            </div>
            <div className="right-section">
                <button className="employee-button">
                    <img className="employee-image" src={plus} />
                    <span className="employee-text">Добавить сотрудника</span>
                </button>
                <button className="auth-button" onClick={() => setIsModalOpen(true)}>
                    <img className="auth-image" src={user} />
                    <span className="auth-text">Вход</span>
                </button>

                <Registration
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    title="Регистрация"    
                >
                </Registration>
            </div>
        </div>
    )
}

export default Header