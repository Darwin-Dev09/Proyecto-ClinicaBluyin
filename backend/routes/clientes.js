// backend/routes/clientes.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// =====================================================
// GET /api/clientes - Obtener todos los clientes
// =====================================================
router.get('/', async (req, res) => {
  try {
    const [clientes] = await db.query(
      'SELECT * FROM Clientes ORDER BY Nombre_Completo ASC'
    );

    res.json({
      success: true,
      count: clientes.length,
      data: clientes
    });

  } catch (error) {
    console.error('Error al obtener clientes:', error);
    res.status(500).json({ 
      error: 'Error al obtener clientes',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/clientes/:id - Obtener un cliente por ID
// =====================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [clientes] = await db.query(
      'SELECT * FROM Clientes WHERE Id_Cliente = ?',
      [id]
    );

    if (clientes.length === 0) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado' 
      });
    }

    res.json({
      success: true,
      data: clientes[0]
    });

  } catch (error) {
    console.error('Error al obtener cliente:', error);
    res.status(500).json({ 
      error: 'Error al obtener cliente',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/clientes/cedula/:cedula - Buscar por cédula
// =====================================================
router.get('/cedula/:cedula', async (req, res) => {
  try {
    const { cedula } = req.params;

    const [clientes] = await db.query(
      'SELECT * FROM Clientes WHERE Cedula = ?',
      [cedula]
    );

    if (clientes.length === 0) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado' 
      });
    }

    res.json({
      success: true,
      data: clientes[0]
    });

  } catch (error) {
    console.error('Error al buscar cliente:', error);
    res.status(500).json({ 
      error: 'Error al buscar cliente',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/clientes - Crear nuevo cliente
// =====================================================
router.post('/', async (req, res) => {
  try {
    const { nombre_completo, cedula, celular, direccion } = req.body;

    // Validaciones
    if (!nombre_completo || !cedula) {
      return res.status(400).json({ 
        error: 'Nombre y cédula son requeridos' 
      });
    }

    // Verificar si ya existe
    const [existing] = await db.query(
      'SELECT * FROM Clientes WHERE Cedula = ?',
      [cedula]
    );

    if (existing.length > 0) {
      return res.status(409).json({ 
        error: 'Ya existe un cliente con esa cédula' 
      });
    }

    // Insertar cliente
    const [result] = await db.query(
      'INSERT INTO Clientes (Nombre_Completo, Cedula, Celular, Direccion) VALUES (?, ?, ?, ?)',
      [nombre_completo, cedula, celular || null, direccion || null]
    );

    res.status(201).json({
      success: true,
      message: 'Cliente creado exitosamente',
      data: {
        id: result.insertId,
        nombre_completo,
        cedula,
        celular,
        direccion
      }
    });

  } catch (error) {
    console.error('Error al crear cliente:', error);
    res.status(500).json({ 
      error: 'Error al crear cliente',
      details: error.message 
    });
  }
});

// =====================================================
// PUT /api/clientes/:id - Actualizar cliente
// =====================================================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre_completo, cedula, celular, direccion } = req.body;

    // Verificar que el cliente existe
    const [existing] = await db.query(
      'SELECT * FROM Clientes WHERE Id_Cliente = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado' 
      });
    }

    // Verificar si la cédula está en uso por otro cliente
    if (cedula) {
      const [duplicate] = await db.query(
        'SELECT * FROM Clientes WHERE Cedula = ? AND Id_Cliente != ?',
        [cedula, id]
      );

      if (duplicate.length > 0) {
        return res.status(409).json({ 
          error: 'La cédula ya está en uso por otro cliente' 
        });
      }
    }

    // Actualizar cliente
    await db.query(
      'UPDATE Clientes SET Nombre_Completo = ?, Cedula = ?, Celular = ?, Direccion = ? WHERE Id_Cliente = ?',
      [nombre_completo, cedula, celular || null, direccion || null, id]
    );

    res.json({
      success: true,
      message: 'Cliente actualizado exitosamente'
    });

  } catch (error) {
    console.error('Error al actualizar cliente:', error);
    res.status(500).json({ 
      error: 'Error al actualizar cliente',
      details: error.message 
    });
  }
});

// =====================================================
// DELETE /api/clientes/:id - Eliminar cliente
// =====================================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si tiene arreglos asociados
    const [arreglos] = await db.query(
      'SELECT COUNT(*) as count FROM Arreglos WHERE Id_Cliente = ?',
      [id]
    );

    if (arreglos[0].count > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el cliente porque tiene arreglos registrados' 
      });
    }

    // Eliminar cliente
    const [result] = await db.query(
      'DELETE FROM Clientes WHERE Id_Cliente = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        error: 'Cliente no encontrado' 
      });
    }

    res.json({
      success: true,
      message: 'Cliente eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar cliente:', error);
    res.status(500).json({ 
      error: 'Error al eliminar cliente',
      details: error.message 
    });
  }
});

module.exports = router;