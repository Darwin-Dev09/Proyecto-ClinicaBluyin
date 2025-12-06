// backend/routes/reportes.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// =====================================================
// GET /api/reportes/movimientos-caja - Reporte de movimientos
// =====================================================
router.get('/movimientos-caja', async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin } = req.query;

    let query = `
      SELECT 
        a.Id_Arreglo,
        a.Fecha_Inicio,
        c.Nombre_Completo as cliente_nombre,
        u.Nombre as empleado_nombre,
        a.Monto as monto_total,
        (SELECT SUM(Valor) FROM Abonos WHERE Id_Arreglo = a.Id_Arreglo) as total_abonos,
        (SELECT SUM(Monto) FROM Pagos WHERE Id_Arreglo = a.Id_Arreglo) as total_pagos
      FROM Arreglos a
      LEFT JOIN Clientes c ON a.Id_Cliente = c.Id_Cliente
      LEFT JOIN Usuarios u ON a.Id_Usuario = u.Id_Usuario
      WHERE 1=1
    `;

    const params = [];

    if (fecha_inicio) {
      query += ' AND a.Fecha_Inicio >= ?';
      params.push(fecha_inicio);
    }

    if (fecha_fin) {
      query += ' AND a.Fecha_Inicio <= ?';
      params.push(fecha_fin);
    }

    query += ' ORDER BY a.Fecha_Inicio DESC';

    const [movimientos] = await db.query(query, params);

    // Calcular totales
    const totalIngresos = movimientos.reduce((sum, m) => sum + (m.monto_total || 0), 0);
    const totalAbonos = movimientos.reduce((sum, m) => sum + (m.total_abonos || 0), 0);
    const totalPagos = movimientos.reduce((sum, m) => sum + (m.total_pagos || 0), 0);

    res.json({
      success: true,
      count: movimientos.length,
      totales: {
        ingresos: totalIngresos,
        abonos: totalAbonos,
        pagos: totalPagos
      },
      data: movimientos
    });

  } catch (error) {
    console.error('Error al obtener movimientos de caja:', error);
    res.status(500).json({ 
      error: 'Error al obtener movimientos de caja',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/reportes/arreglos-estado - Arreglos por estado
// =====================================================
router.get('/arreglos-estado', async (req, res) => {
  try {
    const [estados] = await db.query(`
      SELECT 
        Estado,
        COUNT(*) as cantidad,
        SUM(Monto) as monto_total
      FROM Arreglos
      GROUP BY Estado
    `);

    res.json({
      success: true,
      data: estados
    });

  } catch (error) {
    console.error('Error al obtener reporte de estados:', error);
    res.status(500).json({ 
      error: 'Error al obtener reporte de estados',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/reportes/empleados-productividad - Productividad empleados
// =====================================================
router.get('/empleados-productividad', async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin } = req.query;

    let query = `
      SELECT 
        u.Id_Usuario,
        u.Nombre as empleado_nombre,
        COUNT(a.Id_Arreglo) as total_arreglos,
        SUM(a.Monto) as monto_total,
        AVG(a.Monto) as monto_promedio
      FROM Usuarios u
      LEFT JOIN Arreglos a ON u.Id_Usuario = a.Id_Usuario
      WHERE 1=1
    `;

    const params = [];

    if (fecha_inicio) {
      query += ' AND a.Fecha_Inicio >= ?';
      params.push(fecha_inicio);
    }

    if (fecha_fin) {
      query += ' AND a.Fecha_Inicio <= ?';
      params.push(fecha_fin);
    }

    query += ' GROUP BY u.Id_Usuario, u.Nombre ORDER BY total_arreglos DESC';

    const [productividad] = await db.query(query, params);

    res.json({
      success: true,
      data: productividad
    });

  } catch (error) {
    console.error('Error al obtener productividad:', error);
    res.status(500).json({ 
      error: 'Error al obtener productividad',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/reportes/tipos-arreglo-mas-vendidos
// =====================================================
router.get('/tipos-arreglo-mas-vendidos', async (req, res) => {
  try {
    const [tipos] = await db.query(`
      SELECT 
        t.Nombre as tipo_arreglo,
        COUNT(d.Id_Detalle) as cantidad_vendida,
        SUM(d.Total) as ingreso_total
      FROM Tipos_Arreglo t
      LEFT JOIN Detalle_Arreglos d ON t.Id_Tipo = d.Id_Tipo
      GROUP BY t.Id_Tipo, t.Nombre
      ORDER BY cantidad_vendida DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: tipos
    });

  } catch (error) {
    console.error('Error al obtener tipos más vendidos:', error);
    res.status(500).json({ 
      error: 'Error al obtener tipos más vendidos',
      details: error.message 
    });
  }
});

// =====================================================
// GET /api/reportes/clientes-frecuentes
// =====================================================
router.get('/clientes-frecuentes', async (req, res) => {
  try {
    const [clientes] = await db.query(`
      SELECT 
        c.Id_Cliente,
        c.Nombre_Completo,
        c.Cedula,
        c.Celular,
        COUNT(a.Id_Arreglo) as total_arreglos,
        SUM(a.Monto) as monto_total
      FROM Clientes c
      LEFT JOIN Arreglos a ON c.Id_Cliente = a.Id_Cliente
      GROUP BY c.Id_Cliente
      ORDER BY total_arreglos DESC
      LIMIT 20
    `);

    res.json({
      success: true,
      data: clientes
    });

  } catch (error) {
    console.error('Error al obtener clientes frecuentes:', error);
    res.status(500).json({ 
      error: 'Error al obtener clientes frecuentes',
      details: error.message 
    });
  }
});

module.exports = router;