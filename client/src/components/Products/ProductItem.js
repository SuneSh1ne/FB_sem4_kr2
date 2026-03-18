import React from 'react';
import { Link } from 'react-router-dom';
import './Products.css';

const ProductItem = ({ product, onDelete, canDelete, canEdit }) => {
  return (
    <div className="product-card">
      <div className="product-content">
        <h3 className="product-title">{product.title}</h3>
        <p className="product-category">Категория: {product.category}</p>
        <p className="product-description">{product.description}</p>
        <p className="product-price">{product.price} ₽</p>
      </div>
      
      <div className="product-actions">
        <Link to={`/products/${product.id}`} className="btn btn-info">
          Просмотр
        </Link>
        
        {canEdit && (
          <Link to={`/products/edit/${product.id}`} className="btn btn-warning">
            Редактировать
          </Link>
        )}
        
        {canDelete && (
          <button 
            onClick={() => onDelete(product.id)} 
            className="btn btn-danger"
          >
            Удалить
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductItem;