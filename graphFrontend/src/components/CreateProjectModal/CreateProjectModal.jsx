import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import './CreateProjectModal.css'
import { useState, useEffect } from 'react';
import IconInput from '../IconInput/IconInput.jsx';
import down from '../../assets/icons/arr-down.svg'
import x from '../../assets/icons/x.svg'

function CreateProjectModal({isOpen, onClose}) {
    const [range, setRange] = useState([0, 100]);
    const [isEnabled, setIsEnabled] = useState(false);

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

        return(
            <div className="modal-overlay" onClick={onClose}>
            <div className="create-container" onClick={(e) => e.stopPropagation()}>
                <div className='form-container'>
                    <h1 className='form-title'>Новый проект</h1>
                    <img className='exit-icon' src={x} onClick={onClose}/>
                    <div className='create-form'>
                        <div className='left-section-create'>
                            <div className='field-container'>
                                <span className='field-title'>Название проекта</span>
                                <input className='field-input' placeholder='Название'/>
                            </div>
                            <div className='field-container'>
                                <span className='field-title'>Руководитель</span>
                                <IconInput
                                    icon={down}
                                    position='right'
                                    wrapperClassName='wrapper-field'
                                    className='field-input'
                                    placeholder='ФИО'/>
                            </div>
                            <div className='field-container'>
                                <span className='field-title'>Размер команды</span>
                                <div className='team-quantity'>
                                    <div className='num-container'>
                                        <span className='num-text'>От</span>
                                        <input className='num-input'/>
                                    </div>
                                    <div className='num-container'>
                                        <span className='num-text'>До</span>
                                        <input className='num-input'/>
                                    </div>
                                </div>
                            </div>
                            <div className='field-container'>
                                <span className='field-title'>Необходимые навыки</span>
                                <IconInput
                                    icon={down}
                                    position='right'
                                    wrapperClassName='wrapper-field'
                                    className='field-input'
                                    placeholder='Программирование'/>
                            </div>
                        </div>
                        <div className='right-section-create'>
                            <div className='field-container'>
                                <span className='field-title'>Необходимые сотрудники</span>
                                <IconInput
                                    icon={down}
                                    position='right'
                                    wrapperClassName='wrapper-field'
                                    className='field-input'
                                    placeholder='ФИО'/>
                            </div>
                            <div className='field-container'>
                                <span className='field-title'>Процент новых связей</span>
                                <div className='slider-container'>
                                    <div className='slider-nums-container'>
                                        <input className='slider-num' value={range[0]}/>
                                        <input className='slider-num' value={range[1]}/>
                                    </div>
                                    <Slider className='slider'
                                    range
                                    min={0}
                                    max={100}
                                    value={range}
                                    onChange={(newRange) => setRange(newRange)}
                                    />
                                </div>                                
                            </div>
                            <div className='field-container'>
                                <label className='switch-container'>
                                    <input className='switch'
                                        type="checkbox"
                                        checked={isEnabled}
                                        onChange={(e) => setIsEnabled(e.target.checked)}
                                    />
                                    <span className='switch-slider'></span>
                                    <span className='field-title'>Расширенные настройки</span>
                                </label>
                                <span className='switch-info'>Автоматические</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className='buttons-container'>
                    <button className='cancel-button' onClick={onClose}>Отмена</button>
                    <button className='create-button'>Создать</button>
                </div>
            </div>
        </div>
        )
}

export default CreateProjectModal