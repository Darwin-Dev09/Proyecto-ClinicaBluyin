// backend/routes/usuarios.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const bcrypt = require('bcrypt');

// =====================================================
// GET /api/usuarios - Obtener todos los usuarios
// =====================================================
router.get('/', async (req, res) => {
  try {
    const [usuarios] = await db.query(
      'SELECT Id_Usuario, Nombre, Cedula, Rol FROM Usuarios ORDER BY Nombre ASC'
    );

    res.json({
      success: true,
      count: usuarios.length,
      data: usuarios
    });

  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    res.status(500).json({ 
      error: 'Error al obtener usuarios',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/usuarios/:id - Obtener un usuario por ID
// =====================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [usuarios] = await db.query(
      'SELECT Id_Usuario, Nombre, Cedula, Rol FROM Usuarios WHERE Id_Usuario = ?',
      [id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ 
        error: 'Usuario no encontrado' 
      });
    }

    res.json({
      success: true,
      data: usuarios[0]
    });

  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({ 
      error: 'Error al obtener usuario',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/usuarios - Crear nuevo usuario
// =====================================================
router.post('/', async (req, res) => {
  try {
    const { nombre, cedula, rol, contrasena } = req.body;

    // Validaciones
    if (!nombre || !cedula || !rol || !contrasena) {
      return res.status(400).json({ 
        error: 'Todos los campos son requeridos' 
      });
    }

    // Validar rol
    if (!['admin', 'employee'].includes(rol.toLowerCase())) {
      return res.status(400).json({ 
        error: 'Rol inválido. Debe ser "admin" o "employee"' 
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
      success: true,
      message: 'Usuario creado exitosamente',
      data: {
        id: result.insertId,
        nombre,
        cedula,
        rol
      }
    });

  } catch (error) {
    console.error('Error al crear usuario:', error);
    res.status(500).json({ 
      error: 'Error al crear usuario',
      details: error.message 
    });
  }
});

// =====================================================
// PUT /api/usuarios/:id - Actualizar usuario
// =====================================================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, cedula, rol, contrasena } = req.body;

    // Verificar que existe
    const [existing] = await db.query(
      'SELECT * FROM Usuarios WHERE Id_Usuario = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ 
        error: 'Usuario no encontrado' 
      });
    }

    // Verificar si la cédula está en uso por otro usuario
    if (cedula) {
      const [duplicate] = await db.query(
        'SELECT * FROM Usuarios WHERE Cedula = ? AND Id_Usuario != ?',
        [cedula, id]
      );

      if (duplicate.length > 0) {
        return res.status(409).json({ 
          error: 'La cédula ya está en uso por otro usuario' 
        });
      }
    }

    // Preparar datos a actualizar
    let updateQuery = 'UPDATE Usuarios SET Nombre = ?, Cedula = ?, Rol = ?';
    let params = [nombre, cedula, rol];

    // Si hay nueva contraseña, encriptarla
    if (contrasena) {
      const hashedPassword = await bcrypt.hash(contrasena, 10);
      updateQuery += ', Contrasena = ?';
      params.push(hashedPassword);
    }

    updateQuery += ' WHERE Id_Usuario = ?';
    params.push(id);

    // Actualizar usuario
    await db.query(updateQuery, params);

    res.json({
      success: true,
      message: 'Usuario actualizado exitosamente'
    });

  } catch (error) {
    console.error('Error al actualizar usuario:', error);
    res.status(500).json({ 
      error: 'Error al actualizar usuario',
      details: error.message 
    });
  }
});

// =====================================================
// DELETE /api/usuarios/:id - Eliminar usuario
// =====================================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si tiene arreglos asociados
    const [arreglos] = await db.query(
      'SELECT COUNT(*) as count FROM Arreglos WHERE Id_Usuario = ?',
      [id]
    );

    if (arreglos[0].count > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el usuario porque tiene arreglos registrados' 
      });
    }

    // Eliminar usuario
    const [result] = await db.query(
      'DELETE FROM Usuarios WHERE Id_Usuario = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        error: 'Usuario no encontrado' 
      });
    }

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar usuario:', error);
    res.status(500).json({ 
      error: 'Error al eliminar usuario',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/usuarios/:id/cambiar-contrasena - Cambiar contraseña
// =====================================================
router.post('/:id/cambiar-contrasena', async (req, res) => {
  try {
    const { id } = req.params;
    const { contrasena_actual, contrasena_nueva } = req.body;

    // Validaciones
    if (!contrasena_actual || !contrasena_nueva) {
      return res.status(400).json({ 
        error: 'Contraseña actual y nueva son requeridas' 
      });
    }

    // Obtener usuario
    const [usuarios] = await db.query(
      'SELECT * FROM Usuarios WHERE Id_Usuario = ?',
      [id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ 
        error: 'Usuario no encontrado' 
      });
    }

    const usuario = usuarios[0];

    // Verificar contraseña actual
    const isValidPassword = await bcrypt.compare(contrasena_actual, usuario.Contrasena);
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        error: 'Contraseña actual incorrecta' 
      });
    }

    // Encriptar nueva contraseña
    const hashedPassword = await bcrypt.hash(contrasena_nueva, 10);

    // Actualizar contraseña
    await db.query(
      'UPDATE Usuarios SET Contrasena = ? WHERE Id_Usuario = ?',
      [hashedPassword, id]
    );

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente'
    });

  } catch (error) {
    console.error('Error al cambiar contraseña:', error);
    res.status(500).json({ 
      error: 'Error al cambiar contraseña',
      details: error.message 
    });
  }
});

module.exports = router;