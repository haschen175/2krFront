const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { nanoid } = require('nanoid');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;
const ACCESS_SECRET = "access_secret_key";
const REFRESH_SECRET = "refresh_secret_key";

let users = [];
let refreshTokens = []; 
let products = [
    { id: "1", title: "телефон", category: "телефоны", description: "выфп", price: 80000 }
];

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: "токен отсутствует" });

    jwt.verify(token, ACCESS_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "токен невалиден" });
        req.user = user; 
        next();
    });
};

const checkRole = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: "недостаточно прав" });
        }
        next();
    };
};

app.post('/api/auth/register', async (req, res) => {
    const { email, password, first_name, last_name, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { 
        id: nanoid(), email, first_name, last_name, 
        password: hashedPassword, 
        role: role || 'user', 
        isBlocked: false 
    };
    users.push(newUser);
    res.status(201).json({ id: newUser.id, email: newUser.email, role: newUser.role });
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    if (!user) return res.status(401).json({ error: "юзер не найден" });
    if (user.isBlocked) return res.status(403).json({ error: "вы заблокированы" });

    if (await bcrypt.compare(password, user.password)) {
        const payload = { sub: user.id, email: user.email, role: user.role };
        const accessToken = jwt.sign(payload, ACCESS_SECRET, { expiresIn: '15m' });
        const refreshToken = jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
        refreshTokens.push(refreshToken);
        res.json({ accessToken, refreshToken, role: user.role });
    } else {
        res.status(401).json({ error: "неверный пароль" });
    }
});

app.get('/api/products', (req, res) => res.json(products));

app.get('/api/products/:id', authenticateToken, (req, res) => {
    const product = products.find(p => p.id === req.params.id);
    product ? res.json(product) : res.status(404).send();
});

app.post('/api/products', authenticateToken, checkRole(['seller', 'admin']), (req, res) => {
    const product = { id: nanoid(), ...req.body };
    products.push(product);
    res.status(201).json(product);
});

app.put('/api/products/:id', authenticateToken, checkRole(['seller', 'admin']), (req, res) => {
    const idx = products.findIndex(p => p.id === req.params.id);
    if (idx !== -1) {
        products[idx] = { ...products[idx], ...req.body, id: req.params.id };
        res.json(products[idx]);
    } else res.status(404).send();
});

app.delete('/api/products/:id', authenticateToken, checkRole(['seller', 'admin']), (req, res) => {
    products = products.filter(p => p.id !== req.params.id);
    res.status(204).send();
});


app.get('/api/users', authenticateToken, checkRole(['admin']), (req, res) => {
    res.json(users.map(({ password, ...u }) => u));
});

app.put('/api/users/:id', authenticateToken, checkRole(['admin']), (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    if (user) {
        user.role = req.body.role || user.role;
        user.first_name = req.body.first_name || user.first_name;
        res.json(user);
    } else res.status(404).send();
});

app.patch('/api/users/:id/block', authenticateToken, checkRole(['admin']), (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    if (user) {
        user.isBlocked = !user.isBlocked;
        res.json(user);
    } else res.status(404).send();
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

/*
пост для первой проверки 
http://localhost:3000/api/auth/register
{
  "email": "test@gmail.com",
  "first_name": "dao",
  "last_name": "asdufn",
  "password": "1234"
}

пост для второй
http://localhost:3000/api/auth/login
{
  "email": "test@gmail.com",
  "password": "1234"
}

гет для третьей СНАЧАЛА БЕЗ ТОКЕНА
http://localhost:3000/api/auth/me

----------------------------------------------------
ПРОДУКТЫ
пост для первого
http://localhost:3000/api/products
{
    "id": "2",
    "title": "ноутбук",
    "category": "ноутбуки",
    "description": "эффективный легкий дешевый",
    "price": 50000
}

потом гет для второго по айди
и потом делит/пут по айди
----------------------------------------------------------------------------------------
9пр
проверка: 
пост для регистрации: http://localhost:3000/api/auth/register
{
  "email": "test@gmail.com",
  "first_name": "dao",
  "last_name": "asdufn",
  "password": "101112"
}

для логина: http://localhost:3000/api/auth/login
{
    "email": "test@gmail.com",
    "password": "101112"
}

должны выйти токены 
{
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJZbk1ZMGFIaGZkUkRKWjFGTGxPOW0iLCJlbWFpbCI6InRlc3RAZ21haWwuY29tIiwiaWF0IjoxNzczMTM4ODk4LCJleHAiOjE3NzMxMzk3OTh9.ZNsg5sVhMRofM8N2HPVrkBps4_3WRGwalQ1ES2HniAo",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJZbk1ZMGFIaGZkUkRKWjFGTGxPOW0iLCJlbWFpbCI6InRlc3RAZ21haWwuY29tIiwiaWF0IjoxNzczMTM4ODk4LCJleHAiOjE3NzM3NDM2OTh9.sfRQ9USCyuK7RUrLkK_GZn1iqaAO_1sSCsU3d27w9o0"
}

потом заходим на http://localhost:3000/api/auth/me с ацес токеном в хедере
и потом рефреш через http://localhost:3000/api/auth/refresh
{
    "refreshToken": "токен"
}
*/