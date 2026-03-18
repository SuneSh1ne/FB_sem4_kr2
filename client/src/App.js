import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Layout/Navbar';
import PrivateRoute from './components/Layout/PrivateRoute';
import HomePage from './pages/HomePage';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import ProductList from './components/Products/ProductList';
import ProductDetails from './components/Products/ProductDetails';
import ProductForm from './components/Products/ProductForm';
import UserList from './components/Users/UserList';
import UserForm from './components/Users/UserForm';
import './App.css';

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route 
                path="/products" 
                element={
                  <PrivateRoute>
                    <ProductList />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/products/:id" 
                element={
                  <PrivateRoute>
                    <ProductDetails />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/products/new" 
                element={
                  <PrivateRoute allowedRoles={['seller', 'admin']}>
                    <ProductForm />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/products/edit/:id" 
                element={
                  <PrivateRoute allowedRoles={['seller', 'admin']}>
                    <ProductForm />
                  </PrivateRoute>
                } 
              />
              
              <Route 
                path="/users" 
                element={
                  <PrivateRoute allowedRoles={['admin']}>
                    <UserList />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/users/edit/:id" 
                element={
                  <PrivateRoute allowedRoles={['admin']}>
                    <UserForm />
                  </PrivateRoute>
                } 
              />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;