import React, { useState, useEffect } from 'react';
import api from './api';

function App() {
  const [products, setProducts] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [role, setRole] = useState(localStorage.getItem('role') || 'guest');
  const [isAuth, setIsAuth] = useState(!!localStorage.getItem('accessToken'));
  const [view, setView] = useState('list'); 
  
  const [formData, setFormData] = useState({ email: '', password: '', role: 'user' });
  const [selectedProduct, setSelectedProduct] = useState(null);

  const fetchData = async () => {
    try {
      const res = await api.get('/products');
      setProducts(res.data);
      if (isAuth && role === 'admin') {
        const uRes = await api.get('/users');
        setUsersList(uRes.data);
      }
    } catch (e) { console.error("ошибка загрузки данных"); }
  };

  useEffect(() => { fetchData(); }, [isAuth, role]);

  const handleCreate = async () => {
    const title = prompt("название товара:", "новый товар");
    if (title) {
      await api.post('/products', { title, price: 1000, category: 'общее', description: 'описание' });
      fetchData();
    }
  };

  const handleUpdate = async (id) => {
    const newTitle = prompt("введите новое название товара:");
    const newCategory = prompt("введите новую категорию товара:");
    const newDescription = prompt("введите новое описание товара:");
    const newPrice = prompt("введите новую цену товара:");
    if (newTitle && newCategory && newDescription && newPrice) {
      await api.put(`/products/${id}`, { title: newTitle, category: newCategory, description: newDescription, price: newPrice });
      fetchData();
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("удалить товар?")) {
      await api.delete(`/products/${id}`);
      fetchData();
    }
  };

  const handleLogin = async () => {
    try {
      const { data } = await api.post('/auth/login', formData);
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('role', data.role);
      setRole(data.role);
      setIsAuth(true);
      setView('list');
    } catch (e) { alert("ошибка входа"); }
  };

  const logout = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div style={{ padding: '20px', background: '#121212', color: '#fff', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333', paddingBottom: '10px' }}>
        <h2>магазин (роль: {isAuth ? role : 'guest'})</h2>
        <div>
          {isAuth ? <button onClick={logout}>выйти</button> : 
          <button onClick={() => setView(view === 'login' ? 'list' : 'login')}>
            {view === 'login' ? 'к товарам' : 'войти'}
          </button>}
          {!isAuth && <button style={{marginLeft: '10px'}} onClick={() => setView('register')}>регистрация</button>}
        </div>
      </header>

      {view === 'login' && !isAuth && (
        <div style={{ margin: '20px 0', background: '#1e1e1e', padding: '20px', borderRadius: '8px' }}>
          <h3>вход</h3>
          <input placeholder="Email" style={{display: 'block', marginBottom: '10px'}} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input type="password" placeholder="Пароль" style={{display: 'block', marginBottom: '10px'}} onChange={e => setFormData({...formData, password: e.target.value})} />
          <button onClick={handleLogin}>войти</button>
        </div>
      )}

      {view === 'register' && !isAuth && (
        <div style={{ margin: '20px 0', background: '#1e1e1e', padding: '20px', borderRadius: '8px' }}>
          <h3>регистрация</h3>
          <input placeholder="Email" style={{display: 'block', marginBottom: '10px'}} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input type="password" placeholder="Пароль" style={{display: 'block', marginBottom: '10px'}} onChange={e => setFormData({...formData, password: e.target.value})} />
          <select style={{display: 'block', marginBottom: '10px'}} onChange={e => setFormData({...formData, role: e.target.value})}>
            <option value="user">пользователь (User)</option>
            <option value="seller">продавец (Seller)</option>
            <option value="admin">администратор (Admin)</option>
          </select>
          <button onClick={async () => { await api.post('/auth/register', formData); setView('login'); }}>создать аккаунт</button>
        </div>
      )}

      {view === 'list' && (
        <div style={{ display: 'flex', gap: '20px', marginTop: '20px', flexWrap: 'wrap' }}>
          
          <div style={{ flex: '1.5', minWidth: '300px' }}>
            <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <h3>товары</h3>
                {(role === 'seller' || role === 'admin') && isAuth && <button onClick={handleCreate}>+ добавить товар</button>}
            </div>
            {products.map(p => (
              <div key={p.id} style={{ border: '1px solid #333', padding: '15px', margin: '10px 0', borderRadius: '5px', background: '#1e1e1e' }}>
                <div style={{fontSize: '18px', fontWeight: 'bold'}}>{p.title}</div>
                <div style={{color: '#aaa', marginBottom: '10px'}}>{p.price} руб.</div>
                
                <div style={{display: 'flex', gap: '5px'}}>
                    {isAuth && <button onClick={() => api.get(`/products/${p.id}`).then(res => setSelectedProduct(res.data))}>Инфо</button>}
                    
                    {(role === 'seller' || role === 'admin') && isAuth && (
                        <>
                            <button onClick={() => handleUpdate(p.id)} style={{background: '#444'}}>редакт.</button>
                            <button onClick={() => handleDelete(p.id)} style={{ background: '#611', color: '#ff9999' }}>удалить</button>
                        </>
                    )}
                </div>
              </div>
            ))}
          </div>

          {selectedProduct && (
            <div style={{ flex: '1', border: '1px solid #007bff', padding: '20px', background: '#1e1e1e', borderRadius: '5px', height: 'fit-content' }}>
              <h4>детальная информация</h4>
              <p><strong>id:</strong> {selectedProduct.id}</p>
              <p><strong>категория:</strong> {selectedProduct.category}</p>
              <p><strong>описание:</strong> {selectedProduct.description}</p>
              <button onClick={() => setSelectedProduct(null)}>закрыть</button>
            </div>
          )}

          {role === 'admin' && isAuth && (
            <div style={{ flex: '1', border: '1px solid gold', padding: '20px', background: '#1e1e1e', borderRadius: '5px' }}>
              <h3>админ-панель (юзеры)</h3>
              {usersList.map(u => (
                <div key={u.id} style={{ fontSize: '13px', padding: '10px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{u.email} <br/><small style={{color: 'gold'}}>{u.role}</small></span>
                  <button onClick={() => api.patch(`/users/${u.id}/block`).then(fetchData)} style={{fontSize: '10px'}}>
                    {u.isBlocked ? 'разблок' : 'блок'}
                  </button>
                </div>
              ))}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

export default App;