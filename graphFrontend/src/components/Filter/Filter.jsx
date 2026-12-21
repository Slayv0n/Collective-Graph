import { useState, useRef, useEffect } from 'react';
import './Filter.css';
import arr from '../../assets/icons/arr-down.svg';

function Filter() {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedValue, setSelectedValue] = useState('Новые');
    const filterRef = useRef(null);

    const filterOptions = [
        'Новые',
        'Старые',
        'По алфавиту',
        'По статусу'
    ];

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (filterRef.current && !filterRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (value) => {
        setSelectedValue(value);
        setIsOpen(false);
    };

    return (
        <div className="filter-container" ref={filterRef}>
            {/* Кнопка фильтра */}
            <button 
                className="filter-button"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span>{selectedValue}</span>
                <img src={arr} className={`arrow ${isOpen ? 'open' : ''}`}></img>
            </button>

            {/* Выпадающий список */}
            {isOpen && (
                <div className="filter-dropdown">
                    {filterOptions.map((option) => (
                        <div
                            key={option}
                            className={`filter-option ${selectedValue === option ? 'selected' : ''}`}
                            onClick={() => handleSelect(option)}
                        >
                            {option}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Filter;