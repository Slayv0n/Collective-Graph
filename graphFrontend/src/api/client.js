const API_BASE = '/api';

export class ApiError extends Error {
    constructor(message, status = 0, payload = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.payload = payload;
    }
}

function errorMessageFromResponse(status, payload) {
    if (payload && typeof payload === 'object') {
        if (typeof payload.message === 'string' && payload.message.trim()) return payload.message;
        if (typeof payload.error === 'string' && payload.error.trim()) return payload.error;
        if (typeof payload.detail === 'string' && payload.detail.trim()) return payload.detail;
    }
    if (status === 401) return 'Неверный email или пароль';
    if (status === 403) return 'Недостаточно прав для выполнения операции';
    if (status === 404) return 'Запись не найдена';
    if (status === 409) return 'Такая запись уже существует';
    if (status >= 500) return 'Ошибка сервера. Попробуйте ещё раз';
    return `Ошибка сервера (${status})`;
}

export async function apiRequest(path, {
    method = 'GET',
    body,
    headers = {},
    signal,
    auth = true,
} = {}) {
    const token = localStorage.getItem('access_token');
    const requestHeaders = { Accept: 'application/json', ...headers };

    if (body !== undefined && !(body instanceof FormData)) {
        requestHeaders['Content-Type'] = 'application/json';
    }
    if (auth && token) {
        requestHeaders.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            method,
            headers: requestHeaders,
            body: body !== undefined
                ? (body instanceof FormData ? body : JSON.stringify(body))
                : undefined,
            signal,
        });
    } catch (error) {
        if (error?.name === 'AbortError') throw error;
        throw new ApiError('Не удалось подключиться к серверу. Проверьте, что бэкенд запущен.', 0);
    }

    const contentType = response.headers.get('content-type') || '';
    let payload = null;
    if (response.status !== 204) {
        if (contentType.includes('application/json')) {
            payload = await response.json().catch(() => null);
        } else {
            payload = await response.text().catch(() => '');
        }
    }

    if (!response.ok) {
        throw new ApiError(errorMessageFromResponse(response.status, payload), response.status, payload);
    }
    return payload;
}

export const api = {
    get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
    post: (path, body, options = {}) => apiRequest(path, { ...options, method: 'POST', body }),
    put: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options = {}) => apiRequest(path, { ...options, method: 'PATCH', body }),
    delete: (path, options = {}) => apiRequest(path, { ...options, method: 'DELETE' }),
};
