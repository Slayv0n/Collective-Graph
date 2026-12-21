import { useState, useEffect, useRef } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { jwtDecode } from "jwt-decode";
import { useAuth } from "../../AuthContext";
import x from '../../assets/icons/x.svg';
import copy from "../../assets/icons/copy.svg";
import PlusIcon from "../../assets/icons/plus.svg?react";
import "./CreateEmployeeModal.css";
import Checkbox from "../Checkbox/Checkbox.jsx";

function CreateEmployeeModal({ isOpen, onClose, onEmployeeCreated }) {
    const { user } = useAuth();

    const [createChoose, setCreateChoose] = useState(1);
    const [sliderPos, setSliderPos] = useState({ left: 0, width: 0 });
    const listRef = useRef(null);
    const [apiError, setApiError] = useState(null);

    const { register,
        handleSubmit,
        control,
        reset,
        formState: { errors, isSubmitting, isValid } } = useForm({
        defaultValues: {
            employers: [{ email: "", name: "", position: "" }],
            skipInvite: false
        },
        mode: "onChange"
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "employers"
    });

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

    useEffect(() => {
        if (!isOpen || !listRef.current) return;
        const activeButton = listRef.current.children[createChoose];
        if (activeButton) {
            setSliderPos({
                left: activeButton.offsetLeft,
                width: activeButton.offsetWidth,
            });
        }
    }, [createChoose, isOpen]);

    const onSubmit = async (data) => {
        setApiError(null);

        let currentCompanyId = user?.companyId;
        if (!currentCompanyId) {
            const token = localStorage.getItem('access_token');
            if (token) {
                try {
                    currentCompanyId = jwtDecode(token).companyId;
                } catch (e) {
                    console.error("Ошибка декодирования токена", e);
                }
            }
        }

        if (!currentCompanyId) {
            setApiError("Не удалось определить компанию. Пожалуйста, войдите в систему заново.");
            return;
        }

        const payload = {
            employers: data.employers.map(emp => ({
                companyId: currentCompanyId,
                name: emp.name,
                position: emp.position,
                email: emp.email
            }))
        };

        try {
            const response = await fetch('http://localhost:8080/api/users/create-employee', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `Ошибка сервера: ${response.status}`);
            }

            reset();

            if (onEmployeeCreated) {
                onEmployeeCreated();
            }

            onClose();

        } catch (error) {
            console.error("Ошибка создания сотрудников:", error);
            setApiError(error.message || "Не удалось создать сотрудников. Проверьте данные и попробуйте снова.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="create-employee-container" onClick={(e) => e.stopPropagation()}>
                <div className='create-employee-content'>
                    <h1 className='create-employee-title'>Новый сотрудник</h1>
                    <img className='exit-icon' src={x} onClick={onClose} alt="Закрыть" />

                    <div className="create-employee-main-container">
                        <div className="employee-create-choose-list" ref={listRef}>
                            <div
                                className="slider"
                                style={{
                                    left: `${sliderPos.left}px`,
                                    width: `${sliderPos.width}px`
                                }}
                            />
                            <div className={`employee-create-choose ${createChoose === 1 ? "active" : ""}`} onClick={() => setCreateChoose(1)}>По ссылке</div>
                            <div className={`employee-create-choose ${createChoose === 2 ? "active" : ""}`} onClick={() => setCreateChoose(2)}>По почте</div>
                        </div>

                        {createChoose === 1 && (
                            <div className="link-form-container">
                                <input className="form-input" value="https://example_link/sth" readOnly />
                                <button className="copy-link-button" type="button">
                                    <img className="copy-link-image" src={copy} alt="Копировать" />
                                    <span className="copy-button-text">Копировать</span>
                                </button>
                            </div>
                        )}

                        {createChoose === 2 && (
                            <form className="email-form-container" onSubmit={handleSubmit(onSubmit)}>
                                <div className="fields-container">
                                    <div className="fields-list">
                                        {fields.map((field, index) => (
                                            <div key={field.id} className="employee-row">
                                                <div>
                                                    <input
                                                        {...register(`employers.${index}.email`, {
                                                            required: "Обязательное поле",
                                                            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Некорректный адрес почты" }
                                                        })}
                                                        className="form-input"
                                                        placeholder="Почта"
                                                        type="email"
                                                    />
                                                    {errors.employers?.[index]?.email && (
                                                        <span className="error-field">{errors.employers[index].email.message}</span>
                                                    )}
                                                </div>

                                                <div>
                                                    <input
                                                        {...register(`employers.${index}.name`, {
                                                            required: "Обязательное поле",
                                                            pattern: {
                                                                value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                                                message: "Только буквы, пробелы и дефисы"
                                                            },
                                                            onChange: (e) => {
                                                                e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                                            }
                                                        })}
                                                        className="form-input"
                                                        placeholder="ФИО"
                                                    />
                                                    {errors.employers?.[index]?.name && (
                                                        <span className="error-field">
                                                            {errors.employers[index].name.message}
                                                        </span>
                                                    )}
                                                </div>

                                                <div>
                                                    <input
                                                        {...register(`employers.${index}.position`, {
                                                            required: "Обязательное поле",
                                                            pattern: {
                                                                value: /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/,
                                                                message: "Только буквы, пробелы и дефисы"
                                                            },
                                                            onChange: (e) => {
                                                                e.target.value = e.target.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s\-]/g, '');
                                                            }
                                                        })}
                                                        className="form-input"
                                                        placeholder="Должность"
                                                    />
                                                    {errors.employers?.[index]?.position && (
                                                        <span className="error-field">
                                                            {errors.employers[index].position.message}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="fields-buttons">
                                        <button className="field-employee-button"
                                                type="button"
                                                onClick={() => append({ email: "", name: "", position: "" })}
                                                disabled={isSubmitting}
                                        >
                                            <PlusIcon fill="var(--black-color-50)" width={24} height={24} />
                                            Добавить ещё
                                        </button>
                                        <button className="field-employee-button"
                                                type="button"
                                                onClick={() => remove(fields.length - 1)}
                                                disabled={fields.length <= 1 || isSubmitting}
                                        >
                                            Убрать
                                        </button>
                                    </div>
                                </div>

                                <div className="submit-container">
                                    <div>
                                        <Controller
                                            name="skipInvite"
                                            control={control}
                                            render={({ field }) => (
                                                <Checkbox
                                                    id="skipInvite"
                                                    label="Не отправлять приглашение"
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

                                    <button className="submit-button"
                                            type="submit"
                                            disabled={!isValid || isSubmitting}
                                    >
                                        {isSubmitting ? "Создание..." : "Добавить"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CreateEmployeeModal;