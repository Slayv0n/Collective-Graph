import { useState } from 'react';
import './Accordion.css';

const accordionData = [
    {
        title: 'Что такое корпоративный граф?',
        content: 'Это визуальное представление связей между сотрудниками, отделами и проектами компании.'
    },
    {
        title: 'Как добавить сотрудника?',
        content: 'Нажмите на кнопку "Добавить сотрудника" в правом верхнем углу хедера и заполните форму.'
    },
    {
        title: 'Как изменить тему?',
        content: 'Перейдите в настройки профиля и выберите предпочтительную цветовую схему.'
    }
];

function Accordion() {
    const [activeIndex, setActiveIndex] = useState(null);

    const handleClick = (index) => {
        setActiveIndex(activeIndex === index ? null : index);
    };

    return (
        <div className="accordion">
            {accordionData.map((item, index) => (
                <div className="accordion-item" key={index}>
                    {/* Заголовок (кнопка) */}
                    <button 
                        className={`accordion-header ${activeIndex === index ? 'active' : ''}`}
                        onClick={() => handleClick(index)}
                    >
                        <span>{item.title}</span>
                        <span className="arrow">▼</span>
                    </button>
                    
                    {/* Скрытый контент */}
                    <div className={`accordion-body ${activeIndex === index ? 'open' : ''}`}>
                        <div className="accordion-inner">
                            <p>{item.content}</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default Accordion;