// backend/routes/tipos-arreglo.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// =====================================================
// GET /api/tipos-arreglo - Obtener todos los tipos
// =====================================================
router.get('/', async (req, res) => {
  try {
    const [tipos] = await db.query(
      'SELECT * FROM Tipos_Arreglo ORDER BY Nombre ASC'
    );

    res.json({
      success: true,
      count: tipos.length,
      data: tipos
    });

  } catch (error) {
    console.error('Error al obtener tipos de arreglo:', error);
    res.status(500).json({ 
      error: 'Error al obtener tipos de arreglo',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/tipos-arreglo/:id - Obtener un tipo por ID
// =====================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [tipos] = await db.query(
      'SELECT * FROM Tipos_Arreglo WHERE Id_Tipo = ?',
      [id]
    );

    if (tipos.length === 0) {
      return res.status(404).json({ 
        error: 'Tipo de arreglo no encontrado' 
      });
    }

    res.json({
      success: true,
      data: tipos[0]
    });

  } catch (error) {
    console.error('Error al obtener tipo:', error);
    res.status(500).json({ 
      error: 'Error al obtener tipo',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/tipos-arreglo - Crear nuevo tipo
// =====================================================
router.post('/', async (req, res) => {
  try {
    const { nombre, costo_unitario } = req.body;

    // Validaciones
    if (!nombre || !costo_unitario) {
      return res.status(400).json({ 
        error: 'Nombre y costo son requeridos' 
      });
    }

    // Insertar tipo
    const [result] = await db.query(
      'INSERT INTO Tipos_Arreglo (Nombre, Costo_Unitario) VALUES (?, ?)',
      [nombre, costo_unitario]
    );

    res.status(201).json({
      success: true,
      message: 'Tipo de arreglo creado exitosamente',
      data: {
        id: result.insertId,
        nombre,
        costo_unitario
      }
    });

  } catch (error) {
    console.error('Error al crear tipo:', error);
    res.status(500).json({ 
      error: 'Error al crear tipo',
      details: error.message 
    });
  }
});

// =====================================================
// PUT /api/tipos-arreglo/:id - Actualizar tipo
// =====================================================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, costo_unitario } = req.body;

    // Verificar que existe
    const [existing] = await db.query(
      'SELECT * FROM Tipos_Arreglo WHERE Id_Tipo = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ 
        error: 'Tipo no encontrado' 
      });
    }

    // Actualizar
    await db.query(
      'UPDATE Tipos_Arreglo SET Nombre = ?, Costo_Unitario = ? WHERE Id_Tipo = ?',
      [nombre, costo_unitario, id]
    );

    res.json({
      success: true,
      message: 'Tipo actualizado exitosamente'
    });

  } catch (error) {
    console.error('Error al actualizar tipo:', error);
    res.status(500).json({ 
      error: 'Error al actualizar tipo',
      details: error.message 
    });
  }
});

// =====================================================
// DELETE /api/tipos-arreglo/:id - Eliminar tipo
// =====================================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar si está en uso
    const [detalles] = await db.query(
      'SELECT COUNT(*) as count FROM Detalle_Arreglos WHERE Id_Tipo = ?',
      [id]
    );

    if (detalles[0].count > 0) {
      return res.status(400).json({ 
        error: 'No se puede eliminar el tipo porque está en uso' 
      });
    }

    // Eliminar
    const [result] = await db.query(
      'DELETE FROM Tipos_Arreglo WHERE Id_Tipo = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        error: 'Tipo no encontrado' 
      });
    }

    res.json({
      success: true,
      message: 'Tipo eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar tipo:', error);
    res.status(500).json({ 
      error: 'Error al eliminar tipo',
      details: error.message 
    });
  }
});

module.exports = router;