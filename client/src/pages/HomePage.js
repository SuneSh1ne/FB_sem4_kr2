import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const HomePage = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="home-page">
      <div className="hero-section">
        <h1>Добро пожаловать в ShopManager</h1>
        <p>Управляйте своими товарами легко и удобно</p>
        
        {isAuthenticated() ? (
          <div className="welcome-message">
            <h2>С возвращением, {user?.first_name}!</h2>
            <Link to="/products" className="btn btn-primary">
              Перейти к товарам
            </Link>
          </div>
        ) : (
          <div className="auth-buttons">
            <Link to="/login" className="btn btn-primary">
              Войти
            </Link>
            <Link to="/register" className="btn btn-secondary">
              Зарегистрироваться
            </Link>
          </div>
        )}
      </div>

      <div className="features-section">
        <h2>Возможности приложения</h2>
        <div className="features-grid">
          <div className="feature-card">
            <h3>📦 Управление товарами</h3>
            <p>Создавайте, просматривайте, редактируйте и удаляйте товары</p>
          </div>
          <div className="feature-card">
            <h3>🔐 Безопасность</h3>
            <p>JWT аутентификация с access и refresh токенами</p>
          </div>
          <div className="feature-card">
            <h3>🔄 Автоматическое обновление</h3>
            <p>Токены обновляются автоматически при истечении срока действия</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;