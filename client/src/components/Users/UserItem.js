import React from 'react';
import { Link } from 'react-router-dom';
import './Users.css';

const UserItem = ({ user, onBlock }) => {
  const getRoleName = (role) => {
    const roles = {
      admin: 'Администратор',
      seller: 'Продавец',
      user: 'Пользователь'
    };
    return roles[role] || role;
  };

  const getRoleClass = (role) => {
    const classes = {
      admin: 'role-admin',
      seller: 'role-seller',
      user: 'role-user'
    };
    return classes[role] || '';
  };

  return (
    <tr className={user.isBlocked ? 'blocked' : ''}>
      <td>{user.id.substring(0, 8)}...</td>
      <td>{user.email}</td>
      <td>{user.first_name}</td>
      <td>{user.last_name}</td>
      <td>
        <span className={`role-badge ${getRoleClass(user.role)}`}>
          {getRoleName(user.role)}
        </span>
      </td>
      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
      <td className="user-actions">
        <Link to={`/users/edit/${user.id}`} className="btn btn-sm btn-warning">
          Редактировать
        </Link>
        {!user.isBlocked && user.role !== 'admin' && (
          <button 
            onClick={() => onBlock(user.id)} 
            className="btn btn-sm btn-danger"
          >
            Заблокировать
          </button>
        )}
      </td>
    </tr>
  );
};

export default UserItem;