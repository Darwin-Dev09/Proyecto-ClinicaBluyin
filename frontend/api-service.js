// frontend/api-service.js

// =====================================================
// SERVICIO: AUTENTICACIÓN
// =====================================================
const AuthService = {
  async login(cedula, password) {
    return await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ 
        username: cedula, 
        password: password 
      })
    });
  },
  
  async register(userData) {
    return await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },
  
  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    sessionStorage.clear();
  }
};

// =====================================================
// SERVICIO: CLIENTES
// =====================================================
const ClientesService = {
  async getAll() {
    return await apiRequest('/clientes');
  },
  
  async getById(id) {
    return await apiRequest(`/clientes/${id}`);
  },
  
  async getByCedula(cedula) {
    return await apiRequest(`/clientes/cedula/${cedula}`);
  },
  
  async create(clienteData) {
    return await apiRequest('/clientes', {
      method: 'POST',
      body: JSON.stringify(clienteData)
    });
  },
  
  async update(id, clienteData) {
    return await apiRequest(`/clientes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(clienteData)
    });
  },
  
  async delete(id) {
    return await apiRequest(`/clientes/${id}`, {
      method: 'DELETE'
    });
  }
};

// =====================================================
// SERVICIO: TIPOS DE ARREGLO
// =====================================================
const TiposArregloService = {
  async getAll() {
    return await apiRequest('/tipos-arreglo');
  },
  
  async getById(id) {
    return await apiRequest(`/tipos-arreglo/${id}`);
  },
  
  async create(tipoData) {
    return await apiRequest('/tipos-arreglo', {
      method: 'POST',
      body: JSON.stringify(tipoData)
    });
  },
  
  async update(id, tipoData) {
    return await apiRequest(`/tipos-arreglo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(tipoData)
    });
  },
  
  async delete(id) {
    return await apiRequest(`/tipos-arreglo/${id}`, {
      method: 'DELETE'
    });
  }
};

// =====================================================
// SERVICIO: ARREGLOS
// =====================================================
const ArreglosService = {
  async getAll(filtros = {}) {
    const params = new URLSearchParams(filtros);
    return await apiRequest(`/arreglos?${params}`);
  },
  
  async getById(id) {
    return await apiRequest(`/arreglos/${id}`);
  },
  
  async create(arregloData) {
    return await apiRequest('/arreglos', {
      method: 'POST',
      body: JSON.stringify(arregloData)
    });
  },
  
  async update(id, arregloData) {
    return await apiRequest(`/arreglos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(arregloData)
    });
  },
  
  async delete(id) {
    return await apiRequest(`/arreglos/${id}`, {
      method: 'DELETE'
    });
  },
  
  async addAbono(idArreglo, abonoData) {
    return await apiRequest(`/arreglos/${idArreglo}/abonos`, {
      method: 'POST',
      body: JSON.stringify(abonoData)
    });
  }
};

// =====================================================
// SERVICIO: USUARIOS
// =====================================================
const UsuariosService = {
  async getAll() {
    return await apiRequest('/usuarios');
  },
  
  async getById(id) {
    return await apiRequest(`/usuarios/${id}`);
  },
  
  async create(usuarioData) {
    return await apiRequest('/usuarios', {
      method: 'POST',
      body: JSON.stringify(usuarioData)
    });
  },
  
  async update(id, usuarioData) {
    return await apiRequest(`/usuarios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(usuarioData)
    });
  },
  
  async delete(id) {
    return await apiRequest(`/usuarios/${id}`, {
      method: 'DELETE'
    });
  }
};

// =====================================================
// SERVICIO: PAGOS
// =====================================================
const PagosService = {
  async getAll(filtros = {}) {
    const params = new URLSearchParams(filtros);
    return await apiRequest(`/pagos?${params}`);
  },
  
  async getByArreglo(idArreglo) {
    return await apiRequest(`/pagos/arreglo/${idArreglo}`);
  },
  
  async create(pagoData) {
    return await apiRequest('/pagos', {
      method: 'POST',
      body: JSON.stringify(pagoData)
    });
  }
};

// =====================================================
// SERVICIO: REPORTES
// =====================================================
const ReportesService = {
  async getMovimientosCaja(filtros = {}) {
    const params = new URLSearchParams(filtros);
    return await apiRequest(`/reportes/movimientos-caja?${params}`);
  },
  
  async getArreglosPorEstado() {
    return await apiRequest('/reportes/arreglos-estado');
  },
  
  async getProductividadEmpleados(filtros = {}) {
    const params = new URLSearchParams(filtros);
    return await apiRequest(`/reportes/empleados-productividad?${params}`);
  }
};

// Exportar servicios
window.AuthService = AuthService;
window.ClientesService = ClientesService;
window.TiposArregloService = TiposArregloService;
window.ArreglosService = ArreglosService;
window.UsuariosService = UsuariosService;
window.PagosService = PagosService;
window.ReportesService = ReportesService;