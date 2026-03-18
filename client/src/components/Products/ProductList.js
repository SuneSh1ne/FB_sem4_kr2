import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../services/api';
import ProductItem from './ProductItem';
import './Products.css';

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isSeller, isAdmin } = useAuth();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/products');
      setProducts(response.data);
      setError(null);
    } catch (err) {
      setError('Ошибка при загрузке товаров');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      try {
        await apiClient.delete(`/products/${id}`);
        setProducts(products.filter(product => product.id !== id));
      } catch (err) {
        setError('Ошибка при удалении товара');
        console.error(err);
      }
    }
  };

  if (loading) return <div className="loading">Загрузка товаров...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="products-container">
      <div className="products-header">
        <h2>Список товаров</h2>
        {(isSeller() || isAdmin()) && (
          <Link to="/products/new" className="btn btn-primary">
            Создать товар
          </Link>
        )}
      </div>

      {products.length === 0 ? (
        <p className="no-products">Товары отсутствуют</p>
      ) : (
        <div className="products-grid">
          {products.map(product => (
            <ProductItem 
              key={product.id} 
              product={product} 
              onDelete={handleDelete}
              canDelete={isAdmin()}
              canEdit={isSeller() || isAdmin()}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductList;