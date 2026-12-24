import { useEffect } from 'react';
import xIcon from '../../assets/icons/x.svg';

function Modal({ open, onClose, title, size = '', children }) {
    useEffect(() => {
        if (!open) return undefined;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    const sizeClass = size === 'wide' ? ' modal-wide' : (size === 'xl' ? ' modal-xl' : '');
    return (
        <div
            className="modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose?.();
            }}
        >
            <div
                className={`modal-card${sizeClass}`}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className="modal-header">
                    <h2 className="modal-title">{title}</h2>
                    <button type="button" className="modal-close" data-cg-close-modal onClick={onClose} aria-label="Закрыть">
                        <img src={xIcon} alt="Закрыть" width="28" height="28" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export default Modal;
