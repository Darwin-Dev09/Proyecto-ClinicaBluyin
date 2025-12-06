// frontend/config.js
const API_CONFIG = {
  BASE_URL: 'http://localhost:3000/api',
  TIMEOUT: 30000 // 30 segundos
};

// Helper para hacer peticiones a la API
async function apiRequest(endpoint, options = {}) {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json'
    },
    timeout: API_CONFIG.TIMEOUT
  };
  
  const config = { ...defaultOptions, ...options };
  
  // Agregar token si existe
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  
  try {
    const response = await fetch(url, config);
    
    // Si no hay contenido (204), retornar null
    if (response.status === 204) {
      return { success: true, data: null };
    }
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || `Error ${response.status}`);
    }
    
    return data;
    
  } catch (error) {
    console.error('Error en API request:', error);
    throw error;
  }
}

// Exportar para uso global
window.apiRequest = apiRequest;
window.API_CONFIG = API_CONFIG;