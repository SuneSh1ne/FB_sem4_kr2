const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { nanoid } = require('nanoid');
const cors = require('cors');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const authMiddleware = require('./middleware/auth');
const { ROLES, roleMiddleware, canManageUserMiddleware } = require('./middleware/roles');

const app = express();
const port = 3001;

const JWT_ACCESS_SECRET = 'your-access-secret-key';
const JWT_REFRESH_SECRET = 'your-refresh-secret-key';
const ACCESS_EXPIRES_IN = '15m';
const REFRESH_EXPIRES_IN = '7d';

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API с RBAC',
      version: '1.0.0',
      description: 'Управление доступом на основе ролей',
    },
    servers: [
      {
        url: `http://localhost:${port}`,
        description: 'Локальный сервер',
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./app.js'],
};

const specs = swaggerJsdoc(swaggerOptions);

app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

const users = [];
const products = [];
const refreshTokens = new Set();

async function initTestUsers() {
  const hashedPasswordAdmin = await bcrypt.hash('admin123', 10);
  const hashedPasswordSeller = await bcrypt.hash('seller123', 10);
  const hashedPasswordUser = await bcrypt.hash('user123', 10);

  users.push({
    id: nanoid(),
    email: 'admin@example.com',
    first_name: 'Admin',
    last_name: 'Adminov',
    hashedPassword: hashedPasswordAdmin,
    role: ROLES.ADMIN,
    createdAt: new Date().toISOString(),
    isBlocked: false
  });

  users.push({
    id: nanoid(),
    email: 'seller@example.com',
    first_name: 'Seller',
    last_name: 'Sellers',
    hashedPassword: hashedPasswordSeller,
    role: ROLES.SELLER,
    createdAt: new Date().toISOString(),
    isBlocked: false
  });

  users.push({
    id: nanoid(),
    email: 'user@example.com',
    first_name: 'User',
    last_name: 'Users',
    hashedPassword: hashedPasswordUser,
    role: ROLES.USER,
    createdAt: new Date().toISOString(),
    isBlocked: false
  });

  console.log('Тестовые пользователи созданы:');
  console.log('admin@example.com / admin123');
  console.log('seller@example.com / seller123');
  console.log('user@example.com / user123');
}

initTestUsers();

async function hashPassword(password) {
  const rounds = 10;
  return bcrypt.hash(password, rounds);
}

async function verifyPassword(password, hashedPassword) {
  return bcrypt.compare(password, hashedPassword);
}

function findUserByEmail(email) {
  return users.find(user => user.email === email && !user.isBlocked);
}

function findUserById(id) {
  return users.find(user => user.id === id && !user.isBlocked);
}

function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role
    },
    JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { 
      sub: user.id,
      jti: nanoid() 
    },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );
}

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Регистрация нового пользователя
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - first_name
 *               - last_name
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: Пользователь успешно создан
 *       400:
 *         description: Неверные данные
 */
app.post('/api/auth/register', async (req, res) => {
  const { email, first_name, last_name, password } = req.body;

  if (!email || !first_name || !last_name || !password) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Неверный формат email' });
  }

  if (findUserByEmail(email)) {
    return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
  }

  const hashedPassword = await hashPassword(password);
  const newUser = {
    id: nanoid(),
    email,
    first_name,
    last_name,
    hashedPassword,
    role: ROLES.USER,
    createdAt: new Date().toISOString(),
    isBlocked: false
  };

  users.push(newUser);

  const { hashedPassword: _, ...userWithoutPassword } = newUser;
  res.status(201).json(userWithoutPassword);
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Вход в систему
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Успешный вход
 *       401:
 *         description: Неверные учетные данные
 */
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }

  const user = findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  const isValid = await verifyPassword(password, user.hashedPassword);
  if (!isValid) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  refreshTokens.add(refreshToken);

  const { hashedPassword: _, ...userWithoutPassword } = user;

  res.status(200).json({
    accessToken,
    refreshToken,
    user: userWithoutPassword
  });
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Обновление пары токенов
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Новая пара токенов
 *       401:
 *         description: Невалидный refresh токен
 */
app.post('/api/auth/refresh', (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken обязателен' });
  }

  if (!refreshTokens.has(refreshToken)) {
    return res.status(401).json({ error: 'Невалидный refresh токен' });
  }

  try {
    const payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    
    const user = findUserById(payload.sub);
    if (!user) {
      refreshTokens.delete(refreshToken);
      return res.status(401).json({ error: 'Пользователь не найден' });
    }

    refreshTokens.delete(refreshToken);
    
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    
    refreshTokens.add(newRefreshToken);

    res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (err) {
    refreshTokens.delete(refreshToken);
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh токен истек' });
    }
    return res.status(401).json({ error: 'Невалидный refresh токен' });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Получить информацию о текущем пользователе
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Информация о пользователе
 *       401:
 *         description: Не авторизован
 */
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const userId = req.user.sub;
  const user = findUserById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }
  
  const { hashedPassword: _, ...userWithoutPassword } = user;
  res.status(200).json(userWithoutPassword);
});

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Получить список всех пользователей (только для администратора)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список пользователей
 *       403:
 *         description: Доступ запрещен
 */
app.get('/api/users', 
  authMiddleware, 
  roleMiddleware([ROLES.ADMIN]), 
  (req, res) => {
    const usersWithoutPasswords = users.map(({ hashedPassword, ...user }) => user);
    res.status(200).json(usersWithoutPasswords);
});

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Получить пользователя по ID (только для администратора)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Информация о пользователе
 *       403:
 *         description: Доступ запрещен
 *       404:
 *         description: Пользователь не найден
 */
app.get('/api/users/:id', 
  authMiddleware, 
  roleMiddleware([ROLES.ADMIN]), 
  (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    const { hashedPassword, ...userWithoutPassword } = user;
    res.status(200).json(userWithoutPassword);
});

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Обновить информацию пользователя (только для администратора)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               email:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [user, seller, admin]
 *     responses:
 *       200:
 *         description: Пользователь обновлен
 *       403:
 *         description: Доступ запрещен
 *       404:
 *         description: Пользователь не найден
 */
app.put('/api/users/:id', 
  authMiddleware, 
  roleMiddleware([ROLES.ADMIN]), 
  async (req, res) => {
    const userIndex = users.findIndex(u => u.id === req.params.id);
    
    if (userIndex === -1) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const { first_name, last_name, email, role } = req.body;

    if (first_name) users[userIndex].first_name = first_name;
    if (last_name) users[userIndex].last_name = last_name;
    if (email) {
      const existingUser = users.find(u => u.email === email && u.id !== req.params.id);
      if (existingUser) {
        return res.status(400).json({ error: 'Email уже используется' });
      }
      users[userIndex].email = email;
    }
    if (role && Object.values(ROLES).includes(role)) {
      users[userIndex].role = role;
    }

    users[userIndex].updatedAt = new Date().toISOString();

    const { hashedPassword, ...userWithoutPassword } = users[userIndex];
    res.status(200).json(userWithoutPassword);
});

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Заблокировать пользователя (только для администратора)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Пользователь заблокирован
 *       403:
 *         description: Доступ запрещен
 *       404:
 *         description: Пользователь не найден
 */
app.delete('/api/users/:id', 
  authMiddleware, 
  roleMiddleware([ROLES.ADMIN]), 
  (req, res) => {
    const userIndex = users.findIndex(u => u.id === req.params.id);
    
    if (userIndex === -1) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    // Нельзя заблокировать самого себя
    if (users[userIndex].id === req.user.sub) {
      return res.status(400).json({ error: 'Нельзя заблокировать самого себя' });
    }

    // Вместо удаления помечаем как заблокированного
    users[userIndex].isBlocked = true;
    users[userIndex].blockedAt = new Date().toISOString();
    
    res.status(204).send();
});

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Получить список всех товаров (доступно всем)
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Список товаров
 */
app.get('/api/products', (req, res) => {
  const publicProducts = products.map(({ createdBy, ...product }) => product);
  res.status(200).json(publicProducts);
});

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Создать новый товар (только для продавца и администратора)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - category
 *               - description
 *               - price
 *             properties:
 *               title:
 *                 type: string
 *               category:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *     responses:
 *       201:
 *         description: Товар создан
 *       403:
 *         description: Доступ запрещен
 */
app.post('/api/products', 
  authMiddleware, 
  roleMiddleware([ROLES.SELLER, ROLES.ADMIN]), 
  (req, res) => {
    const { title, category, description, price } = req.body;

    if (!title || !category || !description || price === undefined) {
      return res.status(400).json({ error: 'Все поля обязательны' });
    }

    if (typeof price !== 'number' || price <= 0) {
      return res.status(400).json({ error: 'Цена должна быть положительным числом' });
    }

    const newProduct = {
      id: nanoid(),
      title,
      category,
      description,
      price: Number(price),
      createdBy: req.user.sub,
      createdAt: new Date().toISOString(),
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
});

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Получить товар по ID (доступно всем)
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Товар найден
 *       404:
 *         description: Товар не найден
 */
app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Товар не найден' });
  }
  res.status(200).json(product);
});

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Обновить товар по ID (только для продавца и администратора)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               category:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *     responses:
 *       200:
 *         description: Товар обновлён
 *       403:
 *         description: Доступ запрещен
 *       404:
 *         description: Товар не найден
 */
app.put('/api/products/:id', 
  authMiddleware, 
  roleMiddleware([ROLES.SELLER, ROLES.ADMIN]), 
  (req, res) => {
    const product = products.find(p => p.id === req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    if (req.user.role === ROLES.SELLER && product.createdBy !== req.user.sub) {
      return res.status(403).json({ error: 'Нет прав на редактирование этого товара' });
    }

    const { title, category, description, price } = req.body;

    if (title) product.title = title;
    if (category) product.category = category;
    if (description) product.description = description;
    if (price !== undefined) {
      if (typeof price !== 'number' || price <= 0) {
        return res.status(400).json({ error: 'Цена должна быть положительным числом' });
      }
      product.price = Number(price);
    }

    product.updatedAt = new Date().toISOString();
    res.status(200).json(product);
});

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Удалить товар по ID (только для администратора)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Товар удалён
 *       403:
 *         description: Доступ запрещен
 *       404:
 *         description: Товар не найден
 */
app.delete('/api/products/:id', 
  authMiddleware, 
  roleMiddleware([ROLES.ADMIN]), 
  (req, res) => {
    const index = products.findIndex(p => p.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    products.splice(index, 1);
    res.status(204).send();
});

setInterval(() => {
  for (const token of refreshTokens) {
    try {
      jwt.verify(token, JWT_REFRESH_SECRET);
    } catch (err) {
      refreshTokens.delete(token);
    }
  }
}, 24 * 60 * 60 * 1000);

app.listen(port, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${port}`);
  console.log(`📚 Swagger UI: http://localhost:${port}/api-docs`);
});