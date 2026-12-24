import { useEffect, useId, useMemo, useRef, useState } from 'react';
import arrowDown from '../../assets/icons/arr-down.svg';

function SelectDropdown({
    options = [],
    value,
    onChange,
    multiple = false,
    placeholder = 'Начните вводить для поиска',
    emptyText = 'Ничего не найдено',
    onCreate = null,
    createLabel = 'Создать',
    disabled = false,
    ariaLabel,
}) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [highlighted, setHighlighted] = useState(0);
    const [creating, setCreating] = useState(false);
    const rootRef = useRef(null);
    const listboxId = useId();

    const normalizedOptions = useMemo(() => options.map((option) => ({
        value: String(option.value),
        label: option.label ?? String(option.value),
        sublabel: option.sublabel ?? '',
    })), [options]);

    const selectedValues = useMemo(() => {
        if (multiple) return Array.isArray(value) ? value.map(String) : [];
        return value === null || value === undefined || value === '' ? [] : [String(value)];
    }, [multiple, value]);

    const selectedOptions = selectedValues.map((selectedValue) => (
        normalizedOptions.find((option) => option.value === selectedValue)
        || { value: selectedValue, label: selectedValue, sublabel: '' }
    ));

    const normalizedQuery = query.trim().toLowerCase();
    const availableOptions = normalizedOptions.filter((option) => !selectedValues.includes(option.value));
    const filteredOptions = availableOptions.filter((option) => (
        !normalizedQuery
        || option.label.toLowerCase().includes(normalizedQuery)
        || option.sublabel.toLowerCase().includes(normalizedQuery)
    ));
    const exactMatch = normalizedOptions.some((option) => option.label.toLowerCase() === normalizedQuery);
    const canCreate = Boolean(onCreate && normalizedQuery && !exactMatch);
    const entries = canCreate
        ? [...filteredOptions, {
            value: '__create__',
            label: `${createLabel} «${query.trim()}»`,
            sublabel: '',
            isCreate: true,
        }]
        : filteredOptions;

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (rootRef.current && !rootRef.current.contains(event.target)) {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    useEffect(() => {
        setHighlighted(0);
    }, [query, open]);

    const handleCreate = async () => {
        if (!onCreate || !query.trim() || creating) return;
        setCreating(true);
        try {
            await onCreate(query.trim());
            setQuery('');
            setOpen(false);
        } catch {
        } finally {
            setCreating(false);
        }
    };

    const selectOption = (option) => {
        if (option.isCreate) {
            handleCreate();
            return;
        }
        if (multiple) {
            if (!selectedValues.includes(option.value)) {
                onChange([...selectedValues, option.value]);
            }
        } else {
            onChange(option.value);
        }
        setQuery('');
        setOpen(false);
    };

    const removeValue = (removedValue) => {
        if (multiple) onChange(selectedValues.filter((item) => item !== removedValue));
        else onChange('');
    };

    const handleKeyDown = (event) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!open) {
                setOpen(true);
                setHighlighted(0);
            } else {
                setHighlighted((previous) => (entries.length ? (previous + 1) % entries.length : 0));
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            setHighlighted((previous) => (entries.length ? (previous - 1 + entries.length) % entries.length : 0));
        } else if (event.key === 'Enter') {
            if (open && entries[highlighted]) {
                event.preventDefault();
                selectOption(entries[highlighted]);
            }
        } else if (event.key === 'Escape') {
            setOpen(false);
            setQuery('');
        } else if (event.key === 'Backspace' && !query && multiple && selectedValues.length) {
            removeValue(selectedValues[selectedValues.length - 1]);
        }
    };

    const handleBlur = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setOpen(false);
            setQuery('');
        }
    };

    return (
        <div ref={rootRef} className="relative w-full" onBlur={handleBlur}>
            <div className="relative">
                <input
                    type="text"
                    className="field-input w-full pr-10"
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => !disabled && setOpen(true)}
                    onClick={() => !disabled && setOpen(true)}
                    onKeyDown={handleKeyDown}
                    placeholder={disabled ? 'Загрузка...' : placeholder}
                    disabled={disabled}
                    autoComplete="off"
                    role="combobox"
                    aria-label={ariaLabel}
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                />
                <img
                    src={arrowDown}
                    alt=""
                    width="16"
                    height="16"
                    className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </div>

            {selectedOptions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedOptions.map((option) => (
                        <span
                            key={option.value}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--acsent-color-30)] bg-[var(--acsent-color-5)] px-2.5 py-1 text-[0.84rem] [color:var(--black-color-100)]"
                        >
                            {option.label}
                            <button
                                type="button"
                                className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[0.95rem] leading-none [color:var(--black-color-50)] hover:bg-[var(--acsent-color-10)] hover:[color:var(--black-color-100)]"
                                onClick={() => removeValue(option.value)}
                                aria-label={`Убрать ${option.label}`}
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {open && !disabled && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="absolute top-[calc(100%+0.25rem)] right-0 left-0 z-50 max-h-56 overflow-y-auto rounded-[14px] border border-[color:var(--black-color-15)] bg-white p-1 shadow-[0_8px_24px_rgba(2,7,58,0.14)]"
                >
                    {entries.length === 0 && (
                        <div className="px-3 py-2 text-[0.9rem] [color:var(--black-color-50)]">
                            {emptyText}
                        </div>
                    )}
                    {entries.map((option, index) => (
                        <button
                            key={option.value}
                            type="button"
                            role="option"
                            aria-selected={index === highlighted}
                            disabled={creating && option.isCreate}
                            className={`flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-[10px] border-none px-3 py-2 text-left text-[0.95rem] [color:var(--black-color-100)] ${
                                index === highlighted ? 'bg-[var(--acsent-color-10)]' : 'bg-transparent'
                            } ${option.isCreate ? '[color:var(--acsent-color-100)]' : ''}`}
                            onMouseEnter={() => setHighlighted(index)}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectOption(option)}
                        >
                            <span>{creating && option.isCreate ? 'Создание...' : option.label}</span>
                            {option.sublabel && (
                                <span className="text-[0.8rem] [color:var(--black-color-50)]">
                                    {option.sublabel}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default SelectDropdown;
