// backend/routes/arreglos.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// =====================================================
// GET /api/arreglos - Obtener todos los arreglos
// =====================================================
router.get('/', async (req, res) => {
  try {
    const { estado, fecha_inicio, fecha_fin } = req.query;

    let query = `
      SELECT 
        a.*,
        c.Nombre_Completo as cliente_nombre,
        c.Cedula as cliente_cedula,
        c.Celular as cliente_celular,
        u.Nombre as empleado_nombre
      FROM Arreglos a
      LEFT JOIN Clientes c ON a.Id_Cliente = c.Id_Cliente
      LEFT JOIN Usuarios u ON a.Id_Usuario = u.Id_Usuario
      WHERE 1=1
    `;

    const params = [];

    // Filtros opcionales
    if (estado) {
      query += ' AND a.Estado = ?';
      params.push(estado);
    }

    if (fecha_inicio) {
      query += ' AND a.Fecha_Inicio >= ?';
      params.push(fecha_inicio);
    }

    if (fecha_fin) {
      query += ' AND a.Fecha_Inicio <= ?';
      params.push(fecha_fin);
    }

    query += ' ORDER BY a.Fecha_Inicio DESC';

    const [arreglos] = await db.query(query, params);

    // Obtener detalles de cada arreglo
    for (let arreglo of arreglos) {
      const [detalles] = await db.query(
        `SELECT 
          d.*,
          t.Nombre as tipo_nombre,
          t.Costo_Unitario as costo_unitario
        FROM Detalle_Arreglos d
        LEFT JOIN Tipos_Arreglo t ON d.Id_Tipo = t.Id_Tipo
        WHERE d.Id_Arreglo = ?`,
        [arreglo.Id_Arreglo]
      );
      arreglo.detalles = detalles;

      // Obtener abonos
      const [abonos] = await db.query(
        'SELECT * FROM Abonos WHERE Id_Arreglo = ? ORDER BY Fecha DESC',
        [arreglo.Id_Arreglo]
      );
      arreglo.abonos = abonos;
    }

    res.json({
      success: true,
      count: arreglos.length,
      data: arreglos
    });

  } catch (error) {
    console.error('Error al obtener arreglos:', error);
    res.status(500).json({ 
      error: 'Error al obtener arreglos',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/arreglos/:id - Obtener un arreglo por ID
// =====================================================
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [arreglos] = await db.query(
      `SELECT 
        a.*,
        c.Nombre_Completo as cliente_nombre,
        c.Cedula as cliente_cedula,
        c.Celular as cliente_celular,
        u.Nombre as empleado_nombre
      FROM Arreglos a
      LEFT JOIN Clientes c ON a.Id_Cliente = c.Id_Cliente
      LEFT JOIN Usuarios u ON a.Id_Usuario = u.Id_Usuario
      WHERE a.Id_Arreglo = ?`,
      [id]
    );

    if (arreglos.length === 0) {
      return res.status(404).json({ 
        error: 'Arreglo no encontrado' 
      });
    }

    const arreglo = arreglos[0];

    // Obtener detalles
    const [detalles] = await db.query(
      `SELECT 
        d.*,
        t.Nombre as tipo_nombre,
        t.Costo_Unitario as costo_unitario
      FROM Detalle_Arreglos d
      LEFT JOIN Tipos_Arreglo t ON d.Id_Tipo = t.Id_Tipo
      WHERE d.Id_Arreglo = ?`,
      [id]
    );
    arreglo.detalles = detalles;

    // Obtener abonos
    const [abonos] = await db.query(
      'SELECT * FROM Abonos WHERE Id_Arreglo = ? ORDER BY Fecha DESC',
      [id]
    );
    arreglo.abonos = abonos;

    res.json({
      success: true,
      data: arreglo
    });

  } catch (error) {
    console.error('Error al obtener arreglo:', error);
    res.status(500).json({ 
      error: 'Error al obtener arreglo',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/arreglos - Crear nuevo arreglo
// =====================================================
router.post('/', async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const {
      id_cliente,
      id_cajon,
      id_usuario,
      fecha_inicio,
      fecha_entrega,
      estado,
      observaciones,
      subtotal,
      descuento,
      monto,
      detalles // Array de items
    } = req.body;

    // Validaciones
    if (!id_cliente || !fecha_inicio || !detalles || detalles.length === 0) {
      await connection.rollback();
      return res.status(400).json({ 
        error: 'Cliente, fecha de inicio y detalles son requeridos' 
      });
    }

    // Insertar arreglo
    const [resultArreglo] = await connection.query(
      `INSERT INTO Arreglos 
      (Id_Cliente, Id_Cajon, Id_Usuario, Fecha_Inicio, Fecha_Entrega, Estado, Observaciones, Subtotal, Descuento, Monto) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_cliente,
        id_cajon || null,
        id_usuario || null,
        fecha_inicio,
        fecha_entrega || null,
        estado || 'Pendiente',
        observaciones || null,
        subtotal || 0,
        descuento || 0,
        monto || 0
      ]
    );

    const idArreglo = resultArreglo.insertId;

    // Insertar detalles
    for (const detalle of detalles) {
      await connection.query(
        `INSERT INTO Detalle_Arreglos 
        (Id_Arreglo, Id_Tipo, Tipo_Prenda, Cantidad, Total) 
        VALUES (?, ?, ?, ?, ?)`,
        [
          idArreglo,
          detalle.id_tipo,
          detalle.tipo_prenda || null,
          detalle.cantidad || 1,
          detalle.total || 0
        ]
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Arreglo creado exitosamente',
      data: {
        id: idArreglo
      }
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error al crear arreglo:', error);
    res.status(500).json({ 
      error: 'Error al crear arreglo',
      details: error.message 
    });
  } finally {
    connection.release();
  }
});

// =====================================================
// PUT /api/arreglos/:id - Actualizar arreglo
// =====================================================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      fecha_entrega,
      estado,
      observaciones,
      subtotal,
      descuento,
      monto
    } = req.body;

    // Verificar que existe
    const [existing] = await db.query(
      'SELECT * FROM Arreglos WHERE Id_Arreglo = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ 
        error: 'Arreglo no encontrado' 
      });
    }

    // Actualizar
    await db.query(
      `UPDATE Arreglos 
      SET Fecha_Entrega = ?, Estado = ?, Observaciones = ?, Subtotal = ?, Descuento = ?, Monto = ?
      WHERE Id_Arreglo = ?`,
      [
        fecha_entrega || null,
        estado || 'Pendiente',
        observaciones || null,
        subtotal || 0,
        descuento || 0,
        monto || 0,
        id
      ]
    );

    res.json({
      success: true,
      message: 'Arreglo actualizado exitosamente'
    });

  } catch (error) {
    console.error('Error al actualizar arreglo:', error);
    res.status(500).json({ 
      error: 'Error al actualizar arreglo',
      details: error.message 
    });
  }
});

// =====================================================
// POST /api/arreglos/:id/abonos - Agregar abono
// =====================================================
router.post('/:id/abonos', async (req, res) => {
  try {
    const { id } = req.params;
    const { fecha, valor } = req.body;

    // Validaciones
    if (!fecha || !valor || valor <= 0) {
      return res.status(400).json({ 
        error: 'Fecha y valor son requeridos' 
      });
    }

    // Verificar que el arreglo existe
    const [arreglos] = await db.query(
      'SELECT * FROM Arreglos WHERE Id_Arreglo = ?',
      [id]
    );

    if (arreglos.length === 0) {
      return res.status(404).json({ 
        error: 'Arreglo no encontrado' 
      });
    }

    // Insertar abono
    const [result] = await db.query(
      'INSERT INTO Abonos (Id_Arreglo, Fecha, Valor) VALUES (?, ?, ?)',
      [id, fecha, valor]
    );

    res.status(201).json({
      success: true,
      message: 'Abono agregado exitosamente',
      data: {
        id: result.insertId,
        valor
      }
    });

  } catch (error) {
    console.error('Error al agregar abono:', error);
    res.status(500).json({ 
      error: 'Error al agregar abono',
      details: error.message 
    });
  }
});

// =====================================================
// DELETE /api/arreglos/:id - Eliminar arreglo
// =====================================================
router.delete('/:id', async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // Eliminar detalles
    await connection.query(
      'DELETE FROM Detalle_Arreglos WHERE Id_Arreglo = ?',
      [id]
    );

    // Eliminar abonos
    await connection.query(
      'DELETE FROM Abonos WHERE Id_Arreglo = ?',
      [id]
    );

    // Eliminar pagos
    await connection.query(
      'DELETE FROM Pagos WHERE Id_Arreglo = ?',
      [id]
    );

    // Eliminar arreglo
    const [result] = await connection.query(
      'DELETE FROM Arreglos WHERE Id_Arreglo = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ 
        error: 'Arreglo no encontrado' 
      });
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Arreglo eliminado exitosamente'
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error al eliminar arreglo:', error);
    res.status(500).json({ 
      error: 'Error al eliminar arreglo',
      details: error.message 
    });
  } finally {
    connection.release();
  }
});

module.exports = router;