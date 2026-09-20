import { useEffect, useState } from 'react';
import './Registration.css';
import Checkbox from './Checkbox';
import IconInput from './IconInput';
import eyeClosed from '../assets/icons/eye closed.svg'
import eyeOpen from '../assets/icons/eye open.svg'
import x from '../assets/icons/x.svg'

function Registration({ isOpen, onClose, children, title }) {
    const [personalDataCheck, setPersonalDataCheck] = useState(false);
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';

            return () => {
                document.body.style.overflow = originalStyle;
            };
        }
    }, [isOpen]);
    
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="reg-container" onClick={(e) => e.stopPropagation()}>
                <div className='reg-content'>
                    <h1 className='reg-title'>Регистрация</h1>
                    <img className='exit-icon' src={x} onClick={onClose}/>
                    <form className='reg-form'>
                            <div className='reg-fields'>
                                <input className='reg-field' placeholder='Название компании'/>
                                <input className='reg-field' type='email' placeholder='Электронная почта'/>
                                <IconInput wrapperClassName='reg-fields'
                                    className='reg-field'
                                    position='right'
                                    placeholder='Пароль'
                                    icon = {showPassword ? eyeOpen : eyeClosed}
                                    type= {showPassword ? 'text' : 'password'}
                                    value = {password}
                                    onChange ={(e) => setPassword(e.target.value)}
                                    onIconClick={() => setShowPassword(!showPassword)}        
                                />
                                <IconInput wrapperClassName='reg-fields'
                                    className='reg-field'
                                    position='right'
                                    placeholder='Повторите пароль'     
                                    icon = {showPasswordConfirm ? eyeOpen : eyeClosed}
                                    type= {showPasswordConfirm ? 'text' : 'password'}
                                    value = {passwordConfirm}
                                    onChange ={(e) => setPasswordConfirm(e.target.value)}
                                    onIconClick={() => setShowPasswordConfirm(!showPasswordConfirm)}                       
                                />
                            </div>
                            <div className='personal-data-container'>
                                <Checkbox 
                                    id="personal-data-checkbox"
                                    label="Согласен на обработку перональных данных"
                                    checked={personalDataCheck}
                                    onChange={(e) => setPersonalDataCheck(e.target.checked)}
                                />
                            </div>
                    </form>
                </div>
                <button className='reg-button'>Зарегистрироваться</button>
            </div>
        </div>
    );
}

export default Registration;