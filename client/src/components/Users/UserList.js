import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../services/api';
import UserItem from './UserItem';
import './Users.css';

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/users');
      setUsers(response.data);
      setError(null);
    } catch (err) {
      setError('Ошибка при загрузке пользователей');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBlockUser = async (id) => {
    if (window.confirm('Вы уверены, что хотите заблокировать этого пользователя?')) {
      try {
        await apiClient.delete(`/users/${id}`);
        setUsers(users.filter(user => user.id !== id));
      } catch (err) {
        setError('Ошибка при блокировке пользователя');
        console.error(err);
      }
    }
  };

  if (loading) return <div className="loading">Загрузка пользователей...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="users-container">
      <div className="users-header">
        <h2>Управление пользователями</h2>
      </div>

      {users.length === 0 ? (
        <p className="no-users">Пользователи отсутствуют</p>
      ) : (
        <div className="users-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Email</th>
                <th>Имя</th>
                <th>Фамилия</th>
                <th>Роль</th>
                <th>Дата регистрации</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <UserItem 
                  key={user.id} 
                  user={user} 
                  onBlock={handleBlockUser}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UserList;