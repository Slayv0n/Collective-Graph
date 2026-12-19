import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useNavigate } from 'react-router-dom'; // <-- Для редиректа
import './Registration.css';
import Checkbox from '../Checkbox/Checkbox.jsx';
import IconInput from '../IconInput/IconInput.jsx';
import eyeClosed from '../../assets/icons/eye closed.svg';
import eyeOpen from '../../assets/icons/eye open.svg';
import x from '../../assets/icons/x.svg';

function Registration({ isOpen, onClose }) {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
    const [apiError, setApiError] = useState(null); // Для ошибок от сервера

    const {
        register,
        handleSubmit,
        control,
        watch,
        reset,
        formState: { errors, isValid, isSubmitting }
    } = useForm({
        mode: "onChange",
        defaultValues: {
            company: "",
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
            personalData: false
        }
    });

    const password = watch("password");

    useEffect(() => {
        if (isOpen) {
            const originalStyle = window.getComputedStyle(document.body).overflow;
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = originalStyle; };
        }
    }, [isOpen]);

    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    const onSubmit = async (data) => {
        setApiError(null);

        try {
            const response = await fetch('http://localhost:8080/api/users/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    company: data.company,
                    name: data.name,
                    email: data.email,
                    password: data.password,
                    role: "ADMIN"
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            const result = await response.json();

            localStorage.setItem('access_token', result.access_token);
            localStorage.setItem('refresh_token', result.refresh_token);

            reset();

            navigate(`/account/${result.id}`);

            onClose();

        } catch (error) {
            console.error("Ошибка регистрации:", error);
            setApiError(error.message || "Не удалось зарегистрироваться. Проверьте данные и попробуйте снова.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="reg-container" onClick={(e) => e.stopPropagation()}>
                <div className='reg-content'>
                    <h1 className='reg-title'>Регистрация</h1>
                    <img className='exit-icon' src={x} onClick={onClose} alt="Закрыть" />

                    <form className='reg-form' onSubmit={handleSubmit(onSubmit)}>
                        <div className='reg-fields'>

                            <div className="field-wrapper">
                                <input
                                    className='reg-field'
                                    placeholder='Название компании'
                                    {...register("company", { required: "Обязательное поле" })}
                                />
                                {errors.company && <span className="error-field">{errors.company.message}</span>}
                            </div>

                            <div className="field-wrapper">
                                <input
                                    className='reg-field'
                                    placeholder='ФИО'
                                    {...register("name", {
                                        required: "Обязательное поле",
                                        pattern: {
                                            value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                            message: "Только буквы, пробелы и дефисы"
                                        },
                                        onChange: (e) => {
                                            // Фильтруем ДО того, как react-hook-form сохранит значение
                                            e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                        }
                                    })}
                                />
                                {errors.name && <span className="error-field">{errors.name.message}</span>}
                            </div>

                            <div className="field-wrapper">
                                <input
                                    className='reg-field'
                                    type='email'
                                    placeholder='Электронная почта'
                                    {...register("email", {
                                        required: "Обязательное поле",
                                        pattern: {
                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                            message: "Некорректный адрес почты"
                                        }
                                    })}
                                />
                                {errors.email && <span className="error-field">{errors.email.message}</span>}
                            </div>

                            <div className="field-wrapper">
                                <IconInput
                                    wrapperClassName='reg-field-wrapper'
                                    className='reg-field'
                                    position='right'
                                    placeholder='Пароль'
                                    icon={showPassword ? eyeOpen : eyeClosed}
                                    type={showPassword ? 'text' : 'password'}
                                    {...register("password", {
                                        required: "Обязательное поле",
                                        minLength: { value: 8, message: "Минимум 8 символов" },
                                        pattern: {
                                            value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                                            message: "Нужны буквы в разном регистре и цифры"
                                        }
                                    })}
                                    onIconClick={() => setShowPassword(!showPassword)}
                                />
                                {errors.password && <span className="error-field">{errors.password.message}</span>}
                            </div>

                            <div className="field-wrapper">
                                <IconInput
                                    wrapperClassName='reg-field-wrapper'
                                    className='reg-field'
                                    position='right'
                                    placeholder='Повторите пароль'
                                    icon={showPasswordConfirm ? eyeOpen : eyeClosed}
                                    type={showPasswordConfirm ? 'text' : 'password'}
                                    {...register("confirmPassword", {
                                        required: "Обязательное поле",
                                        validate: (val) => val === password || "Пароли не совпадают"
                                    })}
                                    onIconClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                                />
                                {errors.confirmPassword && <span className="error-field">{errors.confirmPassword.message}</span>}
                            </div>
                        </div>

                        <div className='personal-data-container'>
                            <Controller
                                name="personalData"
                                control={control}
                                rules={{
                                    validate: (value) => value === true || "Необходимо согласие на обработку данных"
                                }}
                                render={({ field }) => (
                                    <Checkbox
                                        id="personal-data-checkbox"
                                        label="Согласен на обработку персональных данных"
                                        checked={field.value}
                                        onChange={field.onChange}
                                    />
                                )}
                            />
                        </div>

                        {apiError && (
                            <div className="api-error-message">
                                {apiError}
                            </div>
                        )}

                        <button
                            type="submit"
                            className='reg-button'
                            disabled={!isValid || isSubmitting}
                        >
                            {isSubmitting ? "Регистрация..." : "Зарегистрироваться"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default Registration;