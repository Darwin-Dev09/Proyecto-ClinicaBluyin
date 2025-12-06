// backend/routes/pagos.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// =====================================================
// GET /api/pagos - Obtener todos los pagos
// =====================================================
router.get('/', async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin, medio_pago } = req.query;

    let query = `
      SELECT 
        p.*,
        a.Id_Cliente,
        c.Nombre_Completo as cliente_nombre,
        c.Cedula as cliente_cedula
      FROM Pagos p
      LEFT JOIN Arreglos a ON p.Id_Arreglo = a.Id_Arreglo
      LEFT JOIN Clientes c ON a.Id_Cliente = c.Id_Cliente
      WHERE 1=1
    `;

    const params = [];

    // Filtros opcionales
    if (fecha_inicio) {
      query += ' AND p.Fecha >= ?';
      params.push(fecha_inicio);
    }

    if (fecha_fin) {
      query += ' AND p.Fecha <= ?';
      params.push(fecha_fin);
    }

    if (medio_pago) {
      query += ' AND p.Medio_Pago = ?';
      params.push(medio_pago);
    }

    query += ' ORDER BY p.Fecha DESC';

    const [pagos] = await db.query(query, params);

    res.json({
      success: true,
      count: pagos.length,
      data: pagos
    });

  } catch (error) {
    console.error('Error al obtener pagos:', error);
    res.status(500).json({ 
      error: 'Error al obtener pagos',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/pagos/:id - Obtener un pago por ID
// =====================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [pagos] = await db.query(
      `SELECT 
        p.*,
        a.Id_Cliente,
        c.Nombre_Completo as cliente_nombre,
        c.Cedula as cliente_cedula
      FROM Pagos p
      LEFT JOIN Arreglos a ON p.Id_Arreglo = a.Id_Arreglo
      LEFT JOIN Clientes c ON a.Id_Cliente = c.Id_Cliente
      WHERE p.Id_Pago = ?`,
      [id]
    );

    if (pagos.length === 0) {
      return res.status(404).json({ 
        error: 'Pago no encontrado' 
      });
    }

    res.json({
      success: true,
      data: pagos[0]
    });

  } catch (error) {
    console.error('Error al obtener pago:', error);
    res.status(500).json({ 
      error: 'Error al obtener pago',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/pagos/arreglo/:id_arreglo - Pagos de un arreglo
// =====================================================
router.get('/arreglo/:id_arreglo', async (req, res) => {
  try {
    const { id_arreglo } = req.params;

    const [pagos] = await db.query(
      'SELECT * FROM Pagos WHERE Id_Arreglo = ? ORDER BY Fecha DESC',
      [id_arreglo]
    );

    res.json({
      success: true,
      count: pagos.length,
      data: pagos
    });

  } catch (error) {
    console.error('Error al obtener pagos del arreglo:', error);
    res.status(500).json({ 
      error: 'Error al obtener pagos del arreglo',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/pagos - Registrar nuevo pago
// =====================================================
router.post('/', async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const {
      id_arreglo,
      fecha,
      monto,
      medio_pago,
      cambio
    } = req.body;

    // Validaciones
    if (!id_arreglo || !fecha || !monto || monto <= 0) {
      await connection.rollback();
      return res.status(400).json({ 
        error: 'ID de arreglo, fecha y monto son requeridos' 
      });
    }

    // Verificar que el arreglo existe
    const [arreglos] = await connection.query(
      'SELECT * FROM Arreglos WHERE Id_Arreglo = ?',
      [id_arreglo]
    );

    if (arreglos.length === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        error: 'Arreglo no encontrado' 
      });
    }

    // Insertar pago
    const [result] = await connection.query(
      'INSERT INTO Pagos (Id_Arreglo, Fecha, Monto, Medio_Pago, Cambio) VALUES (?, ?, ?, ?, ?)',
      [id_arreglo, fecha, monto, medio_pago || 'Efectivo', cambio || 0]
    );

    // Actualizar estado del arreglo a "Entregado"
    await connection.query(
      'UPDATE Arreglos SET Estado = ? WHERE Id_Arreglo = ?',
      ['Entregado', id_arreglo]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Pago registrado exitosamente',
      data: {
        id: result.insertId,
        id_arreglo,
        monto,
        medio_pago
      }
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error al registrar pago:', error);
    res.status(500).json({ 
      error: 'Error al registrar pago',
      details: error.message 
    });
  } finally {
    connection.release();
  }
});

// =====================================================
// DELETE /api/pagos/:id - Eliminar pago
// =====================================================
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      'DELETE FROM Pagos WHERE Id_Pago = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        error: 'Pago no encontrado' 
      });
    }

    res.json({
      success: true,
      message: 'Pago eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar pago:', error);
    res.status(500).json({ 
      error: 'Error al eliminar pago',
      details: error.message 
    });
  }
});

module.exports = router;