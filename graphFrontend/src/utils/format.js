export const STATUS_LABELS = {
    ACTIVE: 'В работе',
    PLANNED: 'Запланировано',
    COMPLETED: 'Завершено',
    CANCELLED: 'Отменено',
    NOT_ACTIVE: 'Неактивен',
};

export function getStatusLabel(status) {
    return STATUS_LABELS[status] || status || '—';
}

export function formatDate(value) {
    if (!value) return '—';
    const parts = String(value).slice(0, 10).split('-');
    if (parts.length !== 3) return String(value);
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatDateRange(startDate, endDate) {
    return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    const initials = parts.map((part) => part[0]?.toUpperCase() || '').join('');
    return initials || 'CG';
}
