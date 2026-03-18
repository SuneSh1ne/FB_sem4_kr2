import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleName = (role) => {
    const roles = {
      admin: 'Администратор',
      seller: 'Продавец',
      user: 'Пользователь'
    };
    return roles[role] || role;
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          ShopManager
        </Link>
        
        <ul className="nav-menu">
          <li className="nav-item">
            <Link to="/products" className="nav-link">
              Товары
            </Link>
          </li>
          
          {isAuthenticated() && isAdmin() && (
            <li className="nav-item">
              <Link to="/users" className="nav-link">
                Пользователи
              </Link>
            </li>
          )}
          
          {isAuthenticated() ? (
            <>
              <li className="nav-item">
                <span className="nav-user">
                  {user?.first_name} {user?.last_name}
                  <span className="nav-user-role">({getRoleName(user?.role)})</span>
                </span>
              </li>
              <li className="nav-item">
                <button onClick={handleLogout} className="nav-button">
                  Выйти
                </button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/login" className="nav-link">
                  Вход
                </Link>
              </li>
              <li className="nav-item">
                <Link to="/register" className="nav-link">
                  Регистрация
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;