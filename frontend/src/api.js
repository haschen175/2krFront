import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:3000/api' });

//добавляем токен в хедер каждого запроса
api.interceptors.request.use(config => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

//если 403 то пробуем рефрешнуть токен и повторить запрос
api.interceptors.response.use(r => r, async error => {
    if (error.response.status === 403 && localStorage.getItem('refreshToken')) {
        const { data } = await axios.post('http://localhost:3000/api/auth/refresh', {
            refreshToken: localStorage.getItem('refreshToken')
        });
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        return api(error.config); //повтор запроса с новым токеном
    }
    return Promise.reject(error);
});

export default api;