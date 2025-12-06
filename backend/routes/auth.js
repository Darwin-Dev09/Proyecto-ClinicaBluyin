// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// =====================================================
// POST /api/auth/login - Iniciar sesión
// =====================================================
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    console.log('📝 Intento de login:', { username, password: '***' });

    // Validaciones
    if (!username || !password) {
      return res.status(400).json({
        error: 'Usuario/cédula y contraseña son requeridos',
        field: 'general'
      });
    }

    // Buscar por cédula O por nombre de usuario
    const isNumeric = /^\d+$/.test(username);

    let query, params;
    if (isNumeric) {
      query = 'SELECT * FROM Usuarios WHERE Cedula = ?';
      params = [parseInt(username)];
    } else {
      query = 'SELECT * FROM Usuarios WHERE Nombre = ?';
      params = [username];
    }

    console.log('🔍 Buscando usuario con query:', query, params);

    const [users] = await db.query(query, params);

    if (users.length === 0) {
      console.log('❌ Usuario no encontrado');
      if (isNumeric) {
        return res.status(401).json({
          error: 'Cédula incorrecta',
          field: 'username'
        });
      } else {
        return res.status(401).json({
          error: 'Usuario incorrecto',
          field: 'username'
        });
      }
    }

    const user = users[0];
    console.log('✅ Usuario encontrado:', {
      nombre: user.Nombre,
      rol: user.Rol,
      passwordEnBD: user.Contrasena
    });

    // COMPARACIÓN SIN BCRYPT (para contraseñas en texto plano)
    const isValidPassword = (password === user.Contrasena);

    console.log('🔐 Verificación de contraseña:', {
      passwordIngresado: password,
      passwordEnBD: user.Contrasena,
      coincide: isValidPassword
    });

    if (!isValidPassword) {
      console.log('❌ Contraseña incorrecta');
      return res.status(401).json({
        error: 'Contraseña incorrecta',
        field: 'password'
      });
    }

    console.log('✅ Login exitoso');

    // Generar token JWT
    const token = jwt.sign(
      {
        id: user.Id_Usuario,
        cedula: user.Cedula,
        rol: user.Rol
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    res.json({
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.Id_Usuario,
        nombre: user.Nombre,
        cedula: user.Cedula,
        rol: user.Rol
      }
    });

  } catch (error) {
    console.error('❌ Error en login:', error);
    res.status(500).json({
      error: 'Error al iniciar sesión',
      details: error.message
    });
  }
});

// =====================================================
// POST /api/auth/register - Registrar usuario (solo admin)
// =====================================================
router.post('/register', async (req, res) => {
  try {
    const { nombre, cedula, rol, contrasena } = req.body;

    // Validaciones
    if (!nombre || !cedula || !rol || !contrasena) {
      return res.status(400).json({
        error: 'Todos los campos son requeridos'
      });
    }

    // Verificar si ya existe
    const [existing] = await db.query(
      'SELECT * FROM Usuarios WHERE Cedula = ?',
      [cedula]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        error: 'Ya existe un usuario con esa cédula'
      });
    }

    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(contrasena, 10);

    // Insertar usuario
    const [result] = await db.query(
      'INSERT INTO Usuarios (Nombre, Cedula, Rol, Contrasena) VALUES (?, ?, ?, ?)',
      [nombre, cedula, rol, hashedPassword]
    );

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      userId: result.insertId
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      error: 'Error al registrar usuario',
      details: error.message
    });
  }
});

module.exports = router;