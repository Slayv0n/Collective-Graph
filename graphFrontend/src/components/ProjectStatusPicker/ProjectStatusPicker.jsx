import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client';
import { getStatusLabel } from '../../utils/format';

export const PROJECT_STATUS_OPTIONS = [
    'PLANNED',
    'ACTIVE',
    'COMPLETED',
    'CANCELLED',
    'NOT_ACTIVE',
];

function ProjectStatusPicker({ project, onChanged }) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const rootRef = useRef(null);
    const status = project?.status || 'ACTIVE';

    useEffect(() => {
        if (!open) return undefined;
        const handleOutside = (event) => {
            if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setOpen(false);
                rootRef.current?.querySelector('.project-status-trigger')?.focus();
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    useEffect(() => {
        setOpen(false);
        setError('');
    }, [project?.id]);

    if (!project) return null;

    const selectStatus = async (nextStatus) => {
        if (busy) return;
        if (nextStatus === status) {
            setOpen(false);
            return;
        }
        setBusy(true);
        setError('');
        try {
            await api.patch(`/projects/${project.id}/status`, { status: nextStatus });
            setOpen(false);
            await onChanged?.();
        } catch (requestError) {
            setError(requestError.message || 'Не удалось изменить статус проекта');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            ref={rootRef}
            className="project-status-picker"
            onClick={(event) => event.stopPropagation()}
        >
            <button
                type="button"
                className={`status-pill project-status-trigger status-${String(status).toLowerCase()}${busy ? ' is-busy' : ''}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Статус проекта: ${getStatusLabel(status)}. Изменить статус`}
                title="Изменить статус"
                disabled={busy}
                onClick={(event) => {
                    event.stopPropagation();
                    setError('');
                    setOpen((value) => !value);
                }}
            >
                <span>{busy ? 'Сохранение…' : getStatusLabel(status)}</span>
                <span className="project-status-caret" aria-hidden="true">▾</span>
            </button>

            {open && (
                <div className="project-status-menu" role="listbox" aria-label="Выберите статус проекта">
                    {PROJECT_STATUS_OPTIONS.map((option) => (
                        <button
                            key={option}
                            type="button"
                            role="option"
                            aria-selected={option === status}
                            className={`project-status-option${option === status ? ' is-current' : ''}`}
                            disabled={busy}
                            onClick={() => selectStatus(option)}
                        >
                            <span>{getStatusLabel(option)}</span>
                            {option === status && <span aria-hidden="true">✓</span>}
                        </button>
                    ))}
                </div>
            )}
            {error && <span className="project-status-error" role="alert">{error}</span>}
        </div>
    );
}

export default ProjectStatusPicker;
