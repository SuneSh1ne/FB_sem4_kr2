import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import apiClient from '../../services/api';
import './Products.css';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/products/${id}`);
      setProduct(response.data);
      setError(null);
    } catch (err) {
      setError('Ошибка при загрузке товара');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      try {
        await apiClient.delete(`/products/${id}`);
        navigate('/products');
      } catch (err) {
        setError('Ошибка при удалении товара');
        console.error(err);
      }
    }
  };

  if (loading) return <div className="loading">Загрузка товара...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!product) return <div className="error">Товар не найден</div>;

  return (
    <div className="product-details">
      <h2>{product.title}</h2>
      
      <div className="product-info">
        <p><strong>Категория:</strong> {product.category}</p>
        <p><strong>Описание:</strong> {product.description}</p>
        <p><strong>Цена:</strong> {product.price} ₽</p>
        {product.createdAt && (
          <p><strong>Создан:</strong> {new Date(product.createdAt).toLocaleString()}</p>
        )}
        {product.updatedAt && (
          <p><strong>Обновлен:</strong> {new Date(product.updatedAt).toLocaleString()}</p>
        )}
      </div>

      <div className="product-actions">
        <Link to="/products" className="btn btn-secondary">
          Назад к списку
        </Link>
        <Link to={`/products/edit/${id}`} className="btn btn-warning">
          Редактировать
        </Link>
        <button onClick={handleDelete} className="btn btn-danger">
          Удалить
        </button>
      </div>
    </div>
  );
};

export default ProductDetails;