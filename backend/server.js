// backend/server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================================
// MIDDLEWARES
// =====================================================
app.use(cors()); // Permitir peticiones desde el frontend
app.use(express.json()); // Parsear JSON
app.use(express.urlencoded({ extended: true })); // Parsear formularios

// Middleware de logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

// =====================================================
// IMPORTAR RUTAS
// =====================================================
const authRoutes = require('./routes/auth');
const clientesRoutes = require('./routes/clientes');
const arreglosRoutes = require('./routes/arreglos');
const usuariosRoutes = require('./routes/usuarios');
const pagosRoutes = require('./routes/pagos');
const reportesRoutes = require('./routes/reportes');
const tiposArregloRoutes = require('./routes/tipos-arreglo');

// =====================================================
// USAR RUTAS
// =====================================================
app.use('/api/auth', authRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/arreglos', arreglosRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/tipos-arreglo', tiposArregloRoutes);

// =====================================================
// RUTA DE PRUEBA
// =====================================================
app.get('/', (req, res) => {
  res.json({ 
    message: 'API de Clínica del Bluyin funcionando correctamente',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      clientes: '/api/clientes',
      arreglos: '/api/arreglos',
      usuarios: '/api/usuarios',
      pagos: '/api/pagos',
      reportes: '/api/reportes'
    }
  });
});

// =====================================================
// MANEJO DE ERRORES 404
// =====================================================
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Ruta no encontrada',
    path: req.path 
  });
});

// =====================================================
// MANEJO DE ERRORES GENERALES
// =====================================================
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    message: err.message 
  });
});

// =====================================================
// INICIAR SERVIDOR
// =====================================================
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📅 Fecha: ${new Date().toLocaleString('es-CO')}`);
  console.log(`🌍 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log('='.repeat(50));
});

// Manejo de cierre graceful
process.on('SIGTERM', () => {
  console.log('⚠️ Señal SIGTERM recibida. Cerrando servidor...');
  server.close(() => {
    console.log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});