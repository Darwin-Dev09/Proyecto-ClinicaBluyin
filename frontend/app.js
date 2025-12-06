// app.js - Sistema completo con todas las correcciones
// PARTE 1: Configuración inicial y helpers

const DEFAULT = {
  users: [
    { id: 'u1', name: 'Ana García', cedula: '12345678', username: 'ana.garcia', password: '1234', role: 'employee' },
    { id: 'u2', name: 'Carlos López', cedula: '87654321', username: 'carlos.lopez', password: 'admin', role: 'admin' }
  ],
  serviceTypes: [
    { id: 's1', name: 'Ruedo de pantalón', price: 8000 },
    { id: 's2', name: 'Ajuste de camisa', price: 12000 }
  ],
  repairs: [],
  clients: [],
  expenses: [],
  payments: [],
  cashMovements: [],
  currentUser: null
};

const CODES_DRAWERS = {
  drawer1: { range: [1, 26], label: 'Cajón 1' },
  drawer2: { range: [27, 53], label: 'Cajón 2' },
  drawer3: { range: [54, 80], label: 'Cajón 3' },
  drawer4: { range: [81, 107], label: 'Cajón 4' },
  drawer5: { range: [108, 134], label: 'Cajón 5' },
  drawer6: { range: [135, 145], label: 'Cajón 6 (Paquetes 5+)' },
  drawer7: { range: [146, 172], label: 'Cajón 7' },
  drawer8: { range: [173, 199], label: 'Cajón 8' },
  drawer9: { range: [200, 226], label: 'Cajón 9' },
  drawer10: { range: [227, 253], label: 'Cajón 10' },
  drawer11: { range: [254, 280], label: 'Cajón 11' },
  drawer12: { range: [281, 307], label: 'Cajón 12' },
  drawer13: { range: ['B'], label: 'Cajón 13 (Bodega)' },
  drawer14: { range: [308, 334], label: 'Cajón 14 (Tintes)' }
};

function getDrawerFromCode(code) {
  if (code === 'B' || code === 'Bodega') return 'Cajón 13 (Bodega)';
  const numCode = parseInt(code);
  if (isNaN(numCode)) return '';
  for (let key in CODES_DRAWERS) {
    const drawer = CODES_DRAWERS[key];
    if (Array.isArray(drawer.range) && drawer.range.length === 2) {
      if (numCode >= drawer.range[0] && numCode <= drawer.range[1]) {
        return drawer.label;
      }
    }
  }
  return '';
}

// CORRECCIÓN #2: Generar códigos con validación de disponibilidad
function generateCodeOptions() {
  const data = window.__clinica_read();

  // Obtener códigos en uso (solo de arreglos NO entregados)
  const usedCodes = new Set();
  if (data.repairs) {
    data.repairs.forEach(repair => {
      if (repair.status !== 'Entregado' && repair.items) {
        repair.items.forEach(item => {
          if (item.code) {
            usedCodes.add(item.code.toString());
          }
        });
      }
    });
  }

  let options = '<option value="">Seleccionar código</option>';

  // Opción Bodega
  if (usedCodes.has('B')) {
    options += '<option value="B" disabled>B - Bodega (En uso)</option>';
  } else {
    options += '<option value="B">B - Bodega</option>';
  }

  // Códigos numéricos del 1 al 334
  for (let i = 1; i <= 334; i++) {
    if (usedCodes.has(i.toString())) {
      options += `<option value="${i}" disabled>${i} (En uso)</option>`;
    } else {
      options += `<option value="${i}">${i}</option>`;
    }
  }

  return options;
}

window.__clinica_read = function () {
  let raw = sessionStorage.getItem('clinica_data');
  if (!raw) {
    sessionStorage.setItem('clinica_data', JSON.stringify(DEFAULT));
    raw = sessionStorage.getItem('clinica_data');
  }
  return JSON.parse(raw);
};

function gen(prefix = 'id') { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function money(v) { return '$' + (Number(v) || 0).toLocaleString('es-CO'); }

function validateCedula(cedula) {
  const cleaned = cedula.replace(/\D/g, '');
  return cleaned.length >= 6;
}

function validatePhone(phone) {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10;
}

function validateRequired(value) {
  return value && value.trim().length > 0;
}

function validateDates(startDate, endDate) {
  if (!startDate || !endDate) return false;
  return new Date(endDate) >= new Date(startDate);
}

function showValidationError(inputId, message) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.classList.add('is-invalid');
  let feedback = input.nextElementSibling;
  if (!feedback || !feedback.classList.contains('invalid-feedback')) {
    feedback = document.createElement('div');
    feedback.className = 'invalid-feedback';
    input.parentNode.appendChild(feedback);
  }
  feedback.textContent = message;
}

function clearValidationError(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.classList.remove('is-invalid');
  const feedback = input.nextElementSibling;
  if (feedback && feedback.classList.contains('invalid-feedback')) {
    feedback.remove();
  }
}

function addInputValidation(inputId, validationFn, errorMsg) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener('blur', function () {
    if (this.value.trim() && !validationFn(this.value)) {
      showValidationError(inputId, errorMsg);
    } else if (this.value.trim()) {
      clearValidationError(inputId);
    }
  });
  input.addEventListener('input', function () {
    if (this.classList.contains('is-invalid')) {
      if (validationFn(this.value)) {
        clearValidationError(inputId);
      }
    }
  });
}

function translateRole(role) {
  return role === 'admin' ? 'administrador' : 'empleado';
}

// PARTE 2: Inicialización del dashboard y paneles de admin

window.__clinica_mount_dashboard = function (role) {
  console.log('🚀 Montando dashboard con rol:', role);
  
  let data = JSON.parse(sessionStorage.getItem('clinica_data') || JSON.stringify(DEFAULT));
  const tabsContainer = document.getElementById('tabsContainer');

  const adminTabs = [
    { id: 'tab-users', label: 'Gestión de Empleados' },
    { id: 'tab-movements', label: 'Movimientos de Caja' },
    { id: 'tab-services', label: 'Tipos de Arreglos' }
  ];
  const employeeTabs = [
    { id: 'tab-register', label: 'Registro de Arreglos' },
    { id: 'tab-expenses', label: 'Registro de Gastos' },
    { id: 'tab-history', label: 'Historial de Arreglos' },
    { id: 'tab-payments', label: 'Historial de Pagos' },
    { id: 'tab-clients', label: 'Clientes' }
  ];

  // CORRECCIÓN: Comparar con roles en español
  console.log('🔍 Comparando rol:', { role, esAdmin: role === 'administrador' });
  
  const tabs = (role === 'administrador') ? adminTabs : employeeTabs;
  
  console.log('📋 Tabs seleccionados:', tabs);

  tabsContainer.innerHTML = `
    <div class="tab-pill panel-section">
      <ul class="nav nav-tabs" id="roleTabs" role="tablist">
        ${tabs.map((t, i) => `<li class="nav-item" role="presentation"><a class="nav-link ${i === 0 ? 'active' : ''}" data-bs-toggle="tab" href="#${t.id}" role="tab">${t.label}</a></li>`).join('')}
      </ul>
    </div>
    <div class="tab-content mt-3 panel-section" id="roleTabContent"></div>
  `;

  const roleTabContent = document.getElementById('roleTabContent');
  roleTabContent.innerHTML = tabs.map((t, i) => `<div class="tab-pane ${i === 0 ? 'show active' : ''}" id="${t.id}" role="tabpanel"></div>`).join('');

  const read = () => JSON.parse(sessionStorage.getItem('clinica_data') || JSON.stringify(DEFAULT));
  const write = (d) => sessionStorage.setItem('clinica_data', JSON.stringify(d));

  // CORRECCIÓN: Comparar con rol en español
  if (role === 'administrador') {
    console.log('✅ Renderizando paneles de ADMINISTRADOR');
    renderUsers();
    renderMovements();
    renderServices();
  } else {
    console.log('✅ Renderizando paneles de EMPLEADO');
    renderRegister();
    renderExpenses();
    renderHistory();
    renderPayments();
    renderClients();
  }

  // ADMIN PANELS
  function renderUsers() {
    const el = document.getElementById('tab-users');
    const s = read();
    el.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3"><h5>Registrar Empleado</h5></div>
      <form id="fUser" class="row g-3">
        <div class="col-md-6">
          <label class="small-muted">Nombre completo *</label>
          <input id="nu_name" class="form-control" placeholder="Nombre completo" required>
        </div>
        <div class="col-md-6">
          <label class="small-muted">Cédula * (mín. 6 dígitos)</label>
          <input id="nu_ced" class="form-control" placeholder="Cédula" required>
        </div>
        <div class="col-md-6">
          <label class="small-muted">Usuario *</label>
          <input id="nu_user" class="form-control" placeholder="Usuario" required>
        </div>
        <div class="col-md-6">
          <label class="small-muted">Contraseña *</label>
          <input id="nu_pass" type="password" class="form-control" placeholder="Contraseña" required>
        </div>
        <div class="col-md-6">
          <label class="small-muted">Rol *</label>
          <select id="nu_role" class="form-select">
            <option value="employee">Empleado</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <div class="col-md-6 d-grid align-self-end">
          <button type="submit" class="btn btn-primary">Crear Empleado</button>
        </div>
      </form>
      <div id="usersArea" class="mt-4"></div>
    `;

    setTimeout(() => {
      const nameInput = document.getElementById('nu_name');
      const cedInput = document.getElementById('nu_ced');

      // CORRECCIÓN #9: Solo letras en nombre de empleado
      nameInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
      });

      addInputValidation('nu_ced', validateCedula, 'La cédula debe tener mínimo 6 dígitos');
      cedInput.addEventListener('input', function () {
        this.value = this.value.replace(/\D/g, '');
      });
    }, 0);

    document.getElementById('fUser').onsubmit = function (e) {
      e.preventDefault();
      const name = document.getElementById('nu_name').value.trim();
      const ced = document.getElementById('nu_ced').value.trim();
      const user = document.getElementById('nu_user').value.trim();
      const pass = document.getElementById('nu_pass').value.trim();
      const role = document.getElementById('nu_role').value;

      let isValid = true;
      if (!validateRequired(name)) { showValidationError('nu_name', 'El nombre es obligatorio'); isValid = false; }
      if (!validateRequired(ced)) { showValidationError('nu_ced', 'La cédula es obligatoria'); isValid = false; }
      else if (!validateCedula(ced)) { showValidationError('nu_ced', 'La cédula debe tener mínimo 6 dígitos'); isValid = false; }
      if (!validateRequired(user)) { showValidationError('nu_user', 'El usuario es obligatorio'); isValid = false; }
      if (!validateRequired(pass)) { showValidationError('nu_pass', 'La contraseña es obligatoria'); isValid = false; }

      if (!isValid) { Swal.fire({ title: 'Error', text: 'Por favor corrija los campos marcados', icon: 'error', showCloseButton: true }); return; }

      // CORRECCIÓN #8: Validar empleado duplicado
      const d = read();
      const employeeExists = d.users.find(u => u.cedula === ced || u.username === user);
      if (employeeExists) {
        Swal.fire({
          title: 'Empleado ya registrado',
          text: `Ya existe un empleado con esa cédula o nombre de usuario.`,
          icon: 'warning',
          showCloseButton: true
        });
        return;
      }

      Swal.fire({
        title: '¿Confirmar registro?',
        html: `<p><strong>Nombre:</strong> ${name}</p><p><strong>Cédula:</strong> ${ced}</p><p><strong>Usuario:</strong> ${user}</p><p><strong>Rol:</strong> ${translateRole(role)}</p>`,
        icon: 'question',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, registrar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          d.users.push({ id: gen('u'), name, cedula: ced, username: user, password: pass, role });
          write(d);
          renderUsers();
          Swal.fire({ title: 'Registrado', text: 'Empleado registrado exitosamente', icon: 'success', showCloseButton: true });
        }
      });
    };

    // CORRECCIÓN #10: Información vertical de empleados
    const area = document.getElementById('usersArea');
    area.innerHTML = s.users.map(u => `
  <div class="p-3 border rounded mb-2">
    <div class="d-flex justify-content-between align-items-start">
      <div style="flex: 1;">
        <h6 class="mb-2"><strong>${u.name}</strong></h6>
        <p class="mb-1"><strong>Cédula:</strong> ${u.cedula}</p>
        <p class="mb-1"><strong>Usuario:</strong> ${u.username}</p>
        <p class="mb-0"><strong>Rol:</strong> ${translateRole(u.role)}</p>
      </div>
      <div class="d-flex flex-column gap-1">
        <button class="btn btn-outline-secondary btn-sm edit-u" data-id="${u.id}">
          <i class="bi bi-pencil"></i> Editar
        </button>
        <button class="btn btn-danger btn-sm del-u" data-id="${u.id}">
          <i class="bi bi-trash"></i> Eliminar
        </button>
      </div>
    </div>
  </div>
`).join('');

    area.querySelectorAll('.del-u').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      Swal.fire({
        title: '¿Está seguro?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      }).then(result => {
        if (result.isConfirmed) {
          const d = read();
          d.users = d.users.filter(x => x.id !== id);
          write(d);
          renderUsers();
          Swal.fire({ title: 'Eliminado', text: 'Empleado eliminado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });

    area.querySelectorAll('.edit-u').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      const d = read();
      const u = d.users.find(x => x.id === id);

      // CORRECCIÓN #9: Modal con todos los campos
      Swal.fire({
        title: 'Editar empleado',
        html: `
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label text-start d-block"><strong>Nombre completo:</strong></label>
          <input id="eu_name" class="form-control" value="${u.name}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label text-start d-block"><strong>Cédula:</strong></label>
          <input id="eu_ced" class="form-control" value="${u.cedula}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label text-start d-block"><strong>Usuario:</strong></label>
          <input id="eu_user" class="form-control" value="${u.username}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label text-start d-block"><strong>Contraseña:</strong></label>
          <input id="eu_pass" type="password" class="form-control" value="${u.password}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label text-start d-block"><strong>Rol:</strong></label>
          <select id="eu_role" class="form-select" style="background-color: #E9ECEF;">
            <option value="employee" ${u.role === 'employee' ? 'selected' : ''}>Empleado</option>
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Administrador</option>
          </select>
        </div>
      </div>
    `,
        didOpen: () => {
          // Solo letras en nombre - VERSIÓN SEGURA
          const nameInput = document.getElementById('ec_name');
          if (nameInput) {
            nameInput.addEventListener('input', function () {
              this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
            });
          }

          // Solo números en cédula - VERSIÓN SEGURA
          const cedInput = document.getElementById('ec_ced');
          if (cedInput) {
            cedInput.addEventListener('input', function () {
              this.value = this.value.replace(/\D/g, '');
            });
          }

          // Solo números en teléfono - VERSIÓN SEGURA
          const phoneInput = document.getElementById('ec_phone');
          if (phoneInput) {
            phoneInput.addEventListener('input', function () {
              this.value = this.value.replace(/\D/g, '');
            });
          }
        },
        preConfirm: () => ({
          name: document.getElementById('eu_name').value.trim(),
          cedula: document.getElementById('eu_ced').value.trim(),
          username: document.getElementById('eu_user').value.trim(),
          password: document.getElementById('eu_pass').value.trim(),
          role: document.getElementById('eu_role').value
        }),
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        width: 600
      }).then(res => {
        if (res.isConfirmed) {
          if (!validateRequired(res.value.name) || !validateRequired(res.value.cedula) || !validateRequired(res.value.username) || !validateRequired(res.value.password)) {
            Swal.fire({ title: 'Error', text: 'Todos los campos son obligatorios', icon: 'error', showCloseButton: true });
            return;
          }
          if (!validateCedula(res.value.cedula)) {
            Swal.fire({ title: 'Error', text: 'La cédula debe tener mínimo 6 dígitos', icon: 'error', showCloseButton: true });
            return;
          }
          u.name = res.value.name;
          u.cedula = res.value.cedula;
          u.username = res.value.username;
          u.password = res.value.password;
          u.role = res.value.role;
          write(d);
          renderUsers();
          Swal.fire({ title: 'Actualizado', text: 'Empleado actualizado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });
  }

  function renderMovements() {
    const el = document.getElementById('tab-movements');
    const s = read();
    el.innerHTML = `<h5>Movimientos de Caja</h5><div id="movArea" class="mt-3">${s.cashMovements.length === 0 ? '<div class="text-muted text-center py-3">No hay movimientos registrados</div>' : '<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Cliente</th><th>Servicio</th><th>Empleado</th><th>Fecha</th><th>Monto</th></tr></thead><tbody>' + s.cashMovements.map(m => `<tr><td>${m.clientName}</td><td>${m.serviceType}</td><td>${m.employee}</td><td>${m.date}</td><td>${money(m.amount)}</td></tr>`).join('') + '</tbody></table></div>'}</div>`;
  }

  function renderServices() {
    const el = document.getElementById('tab-services');
    const s = read();
    el.innerHTML = `<h5>Tipos de Arreglos</h5><form id="fSvc" class="row g-3 mb-3"><div class="col-md-7"><label class="small-muted">Nombre del servicio *</label><input id="svc_name" class="form-control" placeholder="Nombre del servicio" required></div><div class="col-md-3"><label class="small-muted">Precio *</label><input id="svc_price" class="form-control" type="number" placeholder="Precio" min="0" required></div><div class="col-md-2 d-grid align-self-end"><button type="submit" class="btn btn-primary">Agregar</button></div></form><div id="svcArea" class="mt-3"></div>`;

    document.getElementById('fSvc').onsubmit = function (e) {
      e.preventDefault();
      const name = document.getElementById('svc_name').value.trim();
      const price = parseFloat(document.getElementById('svc_price').value) || 0;
      let isValid = true;
      if (!validateRequired(name)) { showValidationError('svc_name', 'El nombre es obligatorio'); isValid = false; }
      if (price <= 0) { showValidationError('svc_price', 'El precio debe ser mayor a 0'); isValid = false; }
      if (!isValid) { Swal.fire({ title: 'Error', text: 'Por favor corrija los campos marcados', icon: 'error', showCloseButton: true }); return; }

      Swal.fire({
        title: '¿Confirmar registro?',
        html: `<p><strong>Nombre:</strong> ${name}</p><p><strong>Precio:</strong> ${money(price)}</p>`,
        icon: 'question',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, registrar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          const d = read();
          d.serviceTypes.push({ id: gen('s'), name, price });
          write(d);
          renderServices();
          Swal.fire({ title: 'Registrado', text: 'Servicio registrado exitosamente', icon: 'success', showCloseButton: true });
          document.getElementById('fSvc').reset();
        }
      });
    };

    const area = document.getElementById('svcArea');
    area.innerHTML = s.serviceTypes.map(t => `<div class="p-3 border rounded mb-2 d-flex justify-content-between align-items-center"><div><b>${t.name}</b><div class="small text-muted">${money(t.price)}</div></div><div><button class="btn btn-outline-secondary btn-sm me-2 edit-s" data-id="${t.id}">Editar</button><button class="btn btn-danger btn-sm del-s" data-id="${t.id}">Eliminar</button></div></div>`).join('');

    area.querySelectorAll('.del-s').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      Swal.fire({
        title: '¿Está seguro?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      }).then(result => {
        if (result.isConfirmed) {
          const d = read();
          d.serviceTypes = d.serviceTypes.filter(x => x.id !== id);
          write(d);
          renderServices();
          Swal.fire({ title: 'Eliminado', text: 'Servicio eliminado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });

    area.querySelectorAll('.edit-s').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      const d = read();
      const t = d.serviceTypes.find(x => x.id === id);
      Swal.fire({
        title: 'Editar servicio',
        html: `
          <div class="row g-3">
            <div class="col-md-8">
              <label class="form-label text-start d-block"><strong>Nombre del servicio:</strong></label>
              <input id="es_name" class="form-control" value="${t.name}" style="background-color: #E9ECEF;">
            </div>
            <div class="col-md-4">
              <label class="form-label text-start d-block"><strong>Precio:</strong></label>
              <input id="es_price" class="form-control" type="number" value="${t.price}" style="background-color: #E9ECEF;">
            </div>
          </div>
        `,
        preConfirm: () => ({
          name: document.getElementById('es_name').value.trim(),
          price: parseFloat(document.getElementById('es_price').value) || 0
        }),
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        width: 600
      }).then(res => {
        if (res.isConfirmed) {
          if (!validateRequired(res.value.name)) {
            Swal.fire({ title: 'Error', text: 'El nombre es obligatorio', icon: 'error', showCloseButton: true });
            return;
          }
          if (res.value.price <= 0) {
            Swal.fire({ title: 'Error', text: 'El precio debe ser mayor a 0', icon: 'error', showCloseButton: true });
            return;
          }
          t.name = res.value.name;
          t.price = res.value.price;
          write(d);
          renderServices();
          Swal.fire({ title: 'Actualizado', text: 'Servicio actualizado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });
  }

  // PARTE 3: Panel de registro de arreglos (empleado)

  function renderRegister() {
    const el = document.getElementById('tab-register');
    const s = read();
    el.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5>Registrar Nuevo Arreglo</h5>
        <button id="clr" class="btn btn-outline-secondary">Limpiar campos</button>
      </div>
      <div class="search-box mb-3">
        <input id="gSearch" class="form-control" placeholder="🔍 Buscar arreglo por nombre, cédula o teléfono del cliente...">
        <div id="searchResults" class="mt-2"></div>
      </div>
      <div class="panel-section">
        <form id="fRep" class="row g-3">
          <div class="col-md-6">
            <label class="small-muted">Fecha inicio *</label>
            <input id="r_start" type="date" class="form-control" required>
          </div>
          <div class="col-md-6">
            <label class="small-muted">Fecha entrega *</label>
            <input id="r_delivery" type="date" class="form-control" required>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Nombre del cliente * (solo letras)</label>
            <input id="r_clientName" class="form-control" required>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Cédula * (solo números, mín. 6)</label>
            <input id="r_clientCed" class="form-control" required>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Teléfono * (solo números, 10 dígitos)</label>
            <input id="r_clientPhone" class="form-control" maxlength="10" required>
          </div>
          <div class="col-12"><hr></div>
          <div class="col-md-4">
            <label class="small-muted">Tipo de prenda * (solo letras)</label>
            <input id="r_garment" class="form-control" placeholder="Ej: Pantalón" required>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Tipo de arreglo *</label>
            <select id="r_service" class="form-select" required>
              <option value="">Cargando tipos de arreglo...</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Costo del arreglo</label>
            <input id="r_cost" class="form-control" readonly style="background-color: #E9ECEF;">
          </div>
          <div class="col-md-4">
            <label class="small-muted">Código *</label>
            <select id="r_code" class="form-select" required>
              ${generateCodeOptions()}
            </select>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Cajón</label>
            <input id="r_drawer" class="form-control" readonly style="background-color: #E9ECEF;">
          </div>
          <div class="col-md-4">
            <label class="small-muted">Cantidad *</label>
            <input id="r_qty" type="number" class="form-control" value="1" min="1" required>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Estado *</label>
            <select id="r_status" class="form-select" required>
              <option value="Pendiente">Pendiente</option>
              <option value="Finalizado">Finalizado</option>
              <option value="Entregado">Entregado</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="small-muted">Subtotal</label>
            <input id="r_subtotal" class="form-control" readonly style="background-color: #E9ECEF;">
          </div>
          <div class="col-md-4">
            <label class="small-muted">Observaciones</label>
            <input id="r_observations" class="form-control" placeholder="Opcional">
          </div>
          <div class="col-12 d-grid">
            <button id="addItem" type="button" class="btn btn-success btn-lg">➕ Agregar Item</button>
          </div>
          <div class="col-12">
            <div id="itemsAreaRep"></div>
          </div>
          <div class="col-12"><hr></div>
          <div class="col-md-3">
            <label class="small-muted">Descuento</label>
            <input id="r_discount" type="number" class="form-control" min="0" value="0">
          </div>
          <div class="col-md-3">
            <label class="small-muted">Abono</label>
            <input id="r_advance" type="number" class="form-control" min="0" value="0">
          </div>
          <div class="col-md-6 d-grid align-self-end">
            <button id="saveRep" type="button" class="btn btn-primary btn-lg">💾 Guardar Arreglo</button>
          </div>
        </form>
      </div>
    `;

    // CARGAR TIPOS DE ARREGLO DESDE LA API
    async function cargarTiposArreglo() {
      try {
        const response = await TiposArregloService.getAll();
        const select = document.getElementById('r_service');

        if (select && response.success) {
          select.innerHTML = '<option value="">Seleccionar tipo de arreglo</option>';

          response.data.forEach(tipo => {
            const option = document.createElement('option');
            option.value = tipo.Id_Tipo;
            option.setAttribute('data-price', tipo.Costo_Unitario);
            option.textContent = `${tipo.Nombre} - ${money(tipo.Costo_Unitario)}`;
            select.appendChild(option);
          });
        }
      } catch (error) {
        console.error('Error al cargar tipos de arreglo:', error);
        Swal.fire({
          title: 'Error',
          text: 'No se pudieron cargar los tipos de arreglo',
          icon: 'error',
          showCloseButton: true
        });
      }
    }

    // Llamar la función para cargar los tipos
    cargarTiposArreglo();

    let temp = [];

    // Búsqueda de arreglos (NO autocompletar, mostrar modal)
    const searchInput = document.getElementById('gSearch');
    const searchResults = document.getElementById('searchResults');

    searchInput.addEventListener('input', function () {
      const searchTerm = this.value.toLowerCase().trim();
      if (searchTerm.length < 2) {
        searchResults.innerHTML = '';
        return;
      }

      const data = read();
      const matchedRepairs = data.repairs.filter(r =>
        r.clientName.toLowerCase().includes(searchTerm) ||
        r.clientCedula.includes(searchTerm) ||
        r.clientPhone.includes(searchTerm)
      );

      if (matchedRepairs.length === 0) {
        searchResults.innerHTML = '<div class="small text-muted p-2">No se encontraron arreglos</div>';
      } else {
        searchResults.innerHTML = matchedRepairs.map(r => `
      <div class="search-result-item p-2 border rounded mb-1" style="cursor: pointer; background: #f8f9fa;" data-id="${r.id}">
        <strong>${r.clientName}</strong> - CC: ${r.clientCedula} - Tel: ${r.clientPhone}
        <div class="small text-muted">Código: ${r.items[0]?.code} - Estado: ${r.status} - Saldo: ${money(r.balance)}</div>
      </div>
    `).join('');

        // Mostrar modal al hacer clic (NO autocompletar formulario)
        searchResults.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', function () {
            const repairId = this.dataset.id;
            showRepairDetailFromSearch(repairId);
            searchResults.innerHTML = '';
            searchInput.value = '';
          });
        });
      }
    });

    function showRepairDetailFromSearch(id) {
      const d = read();
      const r = d.repairs.find(x => x.id === id);

      const detailHTML = `
    <div style="text-align: left;">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label"><strong>Cliente:</strong></label>
          <input type="text" class="form-control" value="${r.clientName}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Cédula:</strong></label>
          <input type="text" class="form-control" value="${r.clientCedula}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Teléfono:</strong></label>
          <input id="detail_phone" type="text" class="form-control" value="${r.clientPhone}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Estado:</strong></label>
          <select id="detail_status" class="form-select" style="background-color: #E9ECEF;">
            <option value="Pendiente" ${r.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            <option value="Finalizado" ${r.status === 'Finalizado' ? 'selected' : ''}>Finalizado</option>
            <option value="Entregado" ${r.status === 'Entregado' ? 'selected' : ''}>Entregado</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Total:</strong></label>
          <input type="text" class="form-control" value="${money(r.total)}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Descuento:</strong></label>
          <input id="detail_discount" type="number" class="form-control" value="${r.discount}" min="0" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Abono:</strong></label>
          <input type="text" class="form-control" value="${money(r.advance)}" readonly style="background-color: #E9ECEF;">
          <button id="addAdvance" class="btn btn-sm btn-success mt-2">+ Nuevo abono</button>
          <button id="viewAdvanceHistory" class="btn btn-sm btn-info mt-2">Ver historial</button>
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Saldo:</strong></label>
          <input id="detail_balance" type="text" class="form-control" value="${money(r.balance)}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label"><strong>Observaciones:</strong></label>
          <textarea id="detail_obs" class="form-control" rows="2" style="background-color: #E9ECEF;">${r.observations || ''}</textarea>
        </div>
      </div>
      <hr>
      <h6><strong>Arreglos:</strong></h6>
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Prenda</th>
            <th>Cantidad</th>
            <th>Tipo Arreglo</th>
            <th>Código</th>
            <th>Cajón</th>
          </tr>
        </thead>
        <tbody>
          ${r.items.map(it => `<tr><td>${it.garmentType}</td><td>${it.garmentQuantity}</td><td>${it.serviceType}</td><td><span class="badge bg-primary">${it.code}</span></td><td><small>${it.drawer}</small></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

      Swal.fire({
        title: 'Detalles del Arreglo',
        html: detailHTML,
        width: 800,
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Guardar Cambios',
        cancelButtonText: 'Cancelar',
        didOpen: () => {
          // Botón nuevo abono - CORRECCIÓN #3: Actualizar saldo en tiempo real
          // Botón nuevo abono - CORRECCIÓN #1 y #3: Actualizar saldo automáticamente
          document.getElementById('addAdvance')?.addEventListener('click', function (e) {
            e.preventDefault();
            Swal.fire({
              title: 'Nuevo Abono',
              input: 'number',
              inputLabel: 'Monto del abono',
              inputPlaceholder: 'Ingrese el monto',
              showCancelButton: true,
              showCloseButton: true,
              confirmButtonText: 'Agregar',
              cancelButtonText: 'Cancelar',
              inputValidator: (value) => {
                if (!value || parseFloat(value) <= 0) {
                  return 'Debe ingresar un monto válido';
                }
                // CORRECCIÓN #3: Validar que el abono no sea mayor al saldo
                if (parseFloat(value) > r.balance) {
                  return `El abono no puede ser mayor al saldo disponible (${money(r.balance)})`;
                }
              }
            }).then((result) => {
              if (result.isConfirmed) {
                const amount = parseFloat(result.value);

                // CORRECCIÓN #4: Confirmación antes de agregar abono
                Swal.fire({
                  title: '¿Confirmar abono?',
                  html: `<p><strong>Monto del abono:</strong> ${money(amount)}</p><p><strong>Saldo actual:</strong> ${money(r.balance)}</p><p><strong>Nuevo saldo:</strong> ${money(r.balance - amount)}</p>`,
                  icon: 'question',
                  showCancelButton: true,
                  showCloseButton: true,
                  confirmButtonText: 'Sí, agregar',
                  cancelButtonText: 'Cancelar'
                }).then((confirmResult) => {
                  if (confirmResult.isConfirmed) {
                    r.advance += amount;
                    r.balance = r.total - r.discount - r.advance;
                    if (!r.advanceHistory) r.advanceHistory = [];
                    const now = new Date();
                    r.advanceHistory.push({
                      date: now.toISOString().split('T')[0],
                      time: now.toTimeString().split(' ')[0],
                      amount: amount
                    });
                    write(d);

                    // CORRECCIÓN #1: Cerrar modal y actualizar automáticamente
                    Swal.close(); // Cierra el modal actual
                    renderHistory(); // Actualiza la tabla del historial

                    Swal.fire({
                      title: 'Abono agregado',
                      text: `Abono de ${money(amount)} agregado correctamente. Nuevo saldo: ${money(r.balance)}`,
                      icon: 'success',
                      showCloseButton: true
                    });
                  }
                });
              }
            });
          });

          // Botón ver historial de abonos
          document.getElementById('viewAdvanceHistory')?.addEventListener('click', function (e) {
            e.preventDefault();
            const historyHTML = r.advanceHistory && r.advanceHistory.length > 0
              ? `<div class="text-start"><h6><strong>Historial de abonos</strong></h6>${r.advanceHistory.map(h => `<p><strong>${money(h.amount)}</strong> - ${h.date} - ${h.time || '00:00:00'}</p>`).join('')}</div>`
              : '<p>No hay abonos registrados</p>';

            Swal.fire({
              title: 'Historial de abonos',
              html: historyHTML,
              showCloseButton: true,
              confirmButtonText: 'Cerrar'
            });
          });
        },
        preConfirm: () => {
          return {
            phone: document.getElementById('detail_phone').value.trim(),
            status: document.getElementById('detail_status').value,
            discount: parseFloat(document.getElementById('detail_discount').value) || 0,
            observations: document.getElementById('detail_obs').value.trim()
          };
        }
      }).then((result) => {
        if (result.isConfirmed) {
          r.clientPhone = result.value.phone;
          r.status = result.value.status;
          r.discount = result.value.discount;
          r.observations = result.value.observations;
          r.balance = r.total - r.discount - r.advance;
          write(d);
          renderHistory();
          Swal.fire({ title: 'Actualizado', text: 'Arreglo actualizado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    }

    setTimeout(() => {
      const cedulaInput = document.getElementById('r_clientCed');
      const phoneInput = document.getElementById('r_clientPhone');
      const nameInput = document.getElementById('r_clientName');
      const garmentInput = document.getElementById('r_garment');

      cedulaInput.addEventListener('input', function () { this.value = this.value.replace(/\D/g, ''); });
      phoneInput.addEventListener('input', function () { this.value = this.value.replace(/\D/g, ''); });
      nameInput.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ''); });
      garmentInput.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ''); });

      addInputValidation('r_clientCed', validateCedula, 'La cédula debe tener mínimo 6 dígitos');
      addInputValidation('r_clientPhone', validatePhone, 'El teléfono debe tener exactamente 10 dígitos');

      const serviceSelect = document.getElementById('r_service');
      const costInput = document.getElementById('r_cost');
      const qtyInput = document.getElementById('r_qty');
      const subtotalInput = document.getElementById('r_subtotal');

      function updateCostAndSubtotal() {
        if (!serviceSelect || !costInput || !subtotalInput || !qtyInput) return;

        const selectedOption = serviceSelect.options[serviceSelect.selectedIndex];

        // Verificar que hay una opción seleccionada y tiene precio
        if (!selectedOption || !selectedOption.value || selectedOption.value === '') {
          costInput.value = '';
          subtotalInput.value = '';
          return;
        }

        const price = parseFloat(selectedOption.getAttribute('data-price')) || 0;
        const qty = parseInt(qtyInput.value) || 1;
        const subtotal = price * qty;

        costInput.value = price > 0 ? money(price) : '';
        subtotalInput.value = subtotal > 0 ? money(subtotal) : '';
      }

      serviceSelect.addEventListener('change', updateCostAndSubtotal);
      qtyInput.addEventListener('input', updateCostAndSubtotal);

      const codeSelect = document.getElementById('r_code');
      const drawerInput = document.getElementById('r_drawer');
      codeSelect.addEventListener('change', function () {
        const code = this.value;
        const drawer = getDrawerFromCode(code);
        drawerInput.value = drawer;
      });

      const startInput = document.getElementById('r_start');
      const deliveryInput = document.getElementById('r_delivery');
      const validateDateRange = () => {
        if (startInput.value && deliveryInput.value) {
          if (!validateDates(startInput.value, deliveryInput.value)) {
            showValidationError('r_delivery', 'La fecha de entrega debe ser posterior o igual a la fecha de inicio');
          } else {
            clearValidationError('r_delivery');
          }
        }
      };
      startInput.addEventListener('change', validateDateRange);
      deliveryInput.addEventListener('change', validateDateRange);
    }, 0);

    // Funcion del boton agregar item
    document.getElementById('addItem').onclick = function () {
      const g = document.getElementById('r_garment').value.trim();
      const q = parseInt(document.getElementById('r_qty').value) || 1;
      const sid = document.getElementById('r_service').value;
      const code = document.getElementById('r_code').value;
      const drawer = document.getElementById('r_drawer').value;
      const status = document.getElementById('r_status').value;
      const obs = document.getElementById('r_observations').value.trim();

      let isValid = true;
      if (!validateRequired(g)) { showValidationError('r_garment', 'El tipo de prenda es obligatorio'); isValid = false; }
      if (!sid) { showValidationError('r_service', 'Debe seleccionar un tipo de arreglo'); isValid = false; }
      if (!code) { showValidationError('r_code', 'Debe seleccionar un código'); isValid = false; }
      if (q < 1) { showValidationError('r_qty', 'La cantidad debe ser al menos 1'); isValid = false; }
      if (!isValid) { Swal.fire({ title: 'Error', text: 'Complete todos los campos del item', icon: 'error', showCloseButton: true }); return; }

      // Obtener el precio del select directamente
      const selectedOption = document.getElementById('r_service').options[document.getElementById('r_service').selectedIndex];
      const serviceName = selectedOption.textContent.split(' - ')[0];
      const servicePrice = parseFloat(selectedOption.getAttribute('data-price')) || 0;
      const subtotal = servicePrice * q;
      temp.push({ id: gen('it'), garmentType: g, garmentQuantity: q, serviceType: serviceName, serviceCost: servicePrice, code: code, drawer: drawer, status: status, observations: obs, subtotal: subtotal });
      renderTemp();

      // Actualizar select de códigos después de agregar item
      document.getElementById('r_code').innerHTML = generateCodeOptions();

      document.getElementById('r_garment').value = '';
      document.getElementById('r_qty').value = '1';
      document.getElementById('r_service').value = '';
      document.getElementById('r_code').value = '';
      document.getElementById('r_drawer').value = '';
      document.getElementById('r_cost').value = '';
      document.getElementById('r_subtotal').value = '';
      document.getElementById('r_status').value = 'Pendiente';
      document.getElementById('r_observations').value = '';
      clearValidationError('r_garment');
      clearValidationError('r_service');
      clearValidationError('r_qty');
      clearValidationError('r_code');
    };

    function renderTemp() {
      const a = document.getElementById('itemsAreaRep');
      if (temp.length === 0) { a.innerHTML = '<div class="text-muted text-center py-3">📝 No hay items agregados</div>'; return; }
      const total = temp.reduce((sum, it) => sum + it.subtotal, 0);
      a.innerHTML = `<div class="table-responsive"><table class="table table-sm"><thead><tr><th>Prenda</th><th>Cant</th><th>Tipo</th><th>Costo Unit.</th><th>Código</th><th>Cajón</th><th>Estado</th><th>Subtotal</th><th>Acción</th></tr></thead><tbody>${temp.map((it, idx) => `<tr><td>${it.garmentType}</td><td>${it.garmentQuantity}</td><td>${it.serviceType}</td><td>${money(it.serviceCost)}</td><td><span class="badge bg-primary">${it.code}</span></td><td><small>${it.drawer}</small></td><td><span class="badge bg-${it.status === 'Entregado' ? 'success' : it.status === 'Finalizado' ? 'info' : 'warning'}">${it.status}</span></td><td><strong>${money(it.subtotal)}</strong></td><td><button data-idx="${idx}" class="btn btn-danger btn-sm rem-it">🗑️</button></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="7" class="text-end"><strong>Total:</strong></td><td colspan="2"><strong>${money(total)}</strong></td></tr></tfoot></table></div>`;
      a.querySelectorAll('.rem-it').forEach(b => b.onclick = () => { temp.splice(b.dataset.idx, 1); renderTemp(); });
    }

    document.getElementById('saveRep').onclick = function () {
      if (temp.length === 0) { Swal.fire({ title: 'Error', text: 'Debe agregar al menos un item', icon: 'error', showCloseButton: true }); return; }
      const d = read();
      const start = document.getElementById('r_start').value;
      const delivery = document.getElementById('r_delivery').value;
      const cName = document.getElementById('r_clientName').value.trim();
      const cCed = document.getElementById('r_clientCed').value.trim();
      const cPhone = document.getElementById('r_clientPhone').value.trim();
      const disc = parseFloat(document.getElementById('r_discount').value) || 0;
      const adv = parseFloat(document.getElementById('r_advance').value) || 0;

      let isValid = true;
      if (!validateRequired(start)) { showValidationError('r_start', 'La fecha de inicio es obligatoria'); isValid = false; }
      if (!validateRequired(delivery)) { showValidationError('r_delivery', 'La fecha de entrega es obligatoria'); isValid = false; }
      else if (!validateDates(start, delivery)) { showValidationError('r_delivery', 'La fecha de entrega debe ser posterior o igual a la de inicio'); isValid = false; }
      if (!validateRequired(cName)) { showValidationError('r_clientName', 'El nombre del cliente es obligatorio'); isValid = false; }
      if (!validateRequired(cCed)) { showValidationError('r_clientCed', 'La cédula es obligatoria'); isValid = false; }
      else if (!validateCedula(cCed)) { showValidationError('r_clientCed', 'La cédula debe tener mínimo 6 dígitos'); isValid = false; }
      if (!validateRequired(cPhone)) { showValidationError('r_clientPhone', 'El teléfono es obligatorio'); isValid = false; }
      else if (!validatePhone(cPhone)) { showValidationError('r_clientPhone', 'El teléfono debe tener exactamente 10 dígitos'); isValid = false; }
      if (disc < 0) { showValidationError('r_discount', 'El descuento no puede ser negativo'); isValid = false; }
      if (adv < 0) { showValidationError('r_advance', 'El abono no puede ser negativo'); isValid = false; }
      if (!isValid) { Swal.fire({ title: 'Error', text: 'Por favor corrija los campos marcados', icon: 'error', showCloseButton: true }); return; }

      const total = temp.reduce((acc, it) => acc + it.subtotal, 0);
      const bal = total - disc - adv;
      const facturaHTML = `<div style="text-align: left; max-width: 600px; margin: 0 auto;"><h4 style="text-align: center; margin-bottom: 20px;">📄 Factura de Arreglo</h4><hr><p><strong>Cliente:</strong> ${cName}</p><p><strong>Cédula:</strong> ${cCed}</p><p><strong>Teléfono:</strong> ${cPhone}</p><p><strong>Fecha inicio:</strong> ${start}</p><p><strong>Fecha entrega:</strong> ${delivery}</p><hr><table style="width: 100%; font-size: 14px;"><thead><tr style="background: #f8f9fa;"><th style="padding: 8px; text-align: left;">Prenda</th><th style="padding: 8px; text-align: center;">Cant</th><th style="padding: 8px; text-align: center;">Código</th><th style="padding: 8px; text-align: center;">Cajón</th><th style="padding: 8px; text-align: right;">Subtotal</th></tr></thead><tbody>${temp.map(it => `<tr><td style="padding: 8px;">${it.garmentType} - ${it.serviceType}</td><td style="padding: 8px; text-align: center;">${it.garmentQuantity}</td><td style="padding: 8px; text-align: center;"><strong>${it.code}</strong></td><td style="padding: 8px; text-align: center;"><small>${it.drawer}</small></td><td style="padding: 8px; text-align: right;">${money(it.subtotal)}</td></tr>`).join('')}</tbody></table><hr><p style="text-align: right;"><strong>Total:</strong> ${money(total)}</p>${disc > 0 ? `<p style="text-align: right;">Descuento: -${money(disc)}</p>` : ''}${adv > 0 ? `<p style="text-align: right;">Abono: -${money(adv)}</p>` : ''}<p style="text-align: right; font-size: 18px;"><strong>Saldo:</strong> ${money(bal)}</p></div>`;

      // Datos para guardar
      const newR = {
        id: gen('r'),
        startDate: start,
        deliveryDate: delivery,
        clientName: cName,
        clientCedula: cCed,
        clientPhone: cPhone,
        items: temp.slice(),
        observations: '',
        status: 'Pendiente',
        total,
        discount: disc,
        advance: adv,
        balance: bal,
        advanceHistory: adv > 0 ? [{ date: new Date().toISOString().split('T')[0], time: new Date().toTimeString().split(' ')[0], amount: adv }] : [],
        registeredBy: sessionStorage.getItem('clinica_tabs_session') ? JSON.parse(sessionStorage.getItem('clinica_tabs_session')).username || 'Empleado' : 'Empleado'
      };

      // Botones "OK" e "Imprimir" horizontales
      Swal.fire({
        title: '¿Confirmar registro?',
        html: facturaHTML,
        icon: 'question',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: '✓ OK',
        cancelButtonText: 'Cancelar',
        showDenyButton: true,
        denyButtonText: '🖨️ Imprimir',
        width: 700
      }).then((result) => {
        if (result.isConfirmed || result.isDenied) {
          d.repairs.push(newR);

          // Agregar cliente automáticamente si no existe
          const clientExists = d.clients.find(c => c.cedula === cCed);
          if (!clientExists) {
            d.clients.push({ id: gen('cl'), fullName: cName, cedula: cCed, phone: cPhone });
          }

          d.cashMovements.push({
            id: gen('m'),
            clientName: cName,
            serviceType: temp[0]?.serviceType || 'Servicio',
            amount: total,
            date: new Date().toISOString().split('T')[0],
            employee: newR.registeredBy
          });
          write(d);
          temp = [];

          // Refrescar paneles
          renderRegister();
          renderClients();
          renderHistory();

          // Si presionó Imprimir
          if (result.isDenied) {
            printInvoiceFromData(newR);
          }

          Swal.fire({ title: 'Guardado', text: 'Arreglo registrado exitosamente', icon: 'success', showCloseButton: true });
        }
      });
    };

    function printInvoiceFromData(r) {
      const printWindow = window.open('', '', 'width=800,height=600');
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Factura - ${r.clientName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { text-align: center; color: #1d3f8d; }
            .header { border-bottom: 2px solid #1d3f8d; padding-bottom: 10px; margin-bottom: 20px; }
            .info { margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f8f9fa; font-weight: bold; }
            .totals { text-align: right; margin-top: 20px; }
            .totals p { margin: 5px 0; }
            .total-final { font-size: 18px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>CLÍNICA DEL BLUYIN</h2>
            <p style="text-align: center;">Factura de Arreglo</p>
          </div>
          <div class="info">
            <p><strong>Cliente:</strong> ${r.clientName}</p>
            <p><strong>Cédula:</strong> ${r.clientCedula}</p>
            <p><strong>Teléfono:</strong> ${r.clientPhone}</p>
            <p><strong>Fecha inicio:</strong> ${r.startDate}</p>
            <p><strong>Fecha entrega:</strong> ${r.deliveryDate}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Prenda</th>
                <th>Cantidad</th>
                <th>Tipo de Arreglo</th>
                <th>Código</th>
                <th>Cajón</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${r.items.map(it => `
                <tr>
                  <td>${it.garmentType}</td>
                  <td>${it.garmentQuantity}</td>
                  <td>${it.serviceType}</td>
                  <td>${it.code}</td>
                  <td>${it.drawer}</td>
                  <td>${money(it.subtotal)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="totals">
            <p><strong>Total:</strong> ${money(r.total)}</p>
            ${r.discount > 0 ? `<p><strong>Descuento:</strong> -${money(r.discount)}</p>` : ''}
            ${r.advance > 0 ? `<p><strong>Abono:</strong> -${money(r.advance)}</p>` : ''}
            <p class="total-final"><strong>Saldo:</strong> ${money(r.balance)}</p>
          </div>
          ${r.observations ? `<p><strong>Observaciones:</strong> ${r.observations}</p>` : ''}
          <script>window.print(); window.onafterprint = function(){ window.close(); }</script>
        </body>
        </html>
      `);
      printWindow.document.close();
    }

    document.getElementById('clr').onclick = function () {
      document.getElementById('fRep').reset();
      temp = [];
      renderTemp();
      document.querySelectorAll('.is-invalid').forEach(el => clearValidationError(el.id));
    };
  }

  // PARTE 3 COMPLETADA - Continúa con PARTE 4
  // PARTE 4: Paneles de gastos, historial y pagos (empleado)

  function renderExpenses() {
    const el = document.getElementById('tab-expenses');
    const s = read();
    el.innerHTML = `
      <h5>Registrar Gasto</h5>
      <form id="fExp" class="row g-3 mb-3">
        <div class="col-md-4">
          <label class="small-muted">Código factura *</label>
          <input id="ex_code" class="form-control" placeholder="Código factura" required>
        </div>
        <div class="col-md-4">
          <label class="small-muted">Descripción *</label>
          <input id="ex_desc" class="form-control" placeholder="Descripción" required>
        </div>
        <div class="col-md-2">
          <label class="small-muted">Valor *</label>
          <input id="ex_price" class="form-control" type="number" placeholder="Valor" min="0" step="0.01" required>
        </div>
        <div class="col-md-2 d-grid align-self-end">
          <button type="submit" class="btn btn-primary">Registrar</button>
        </div>
      </form>
      <div id="expArea" class="mt-3"></div>
    `;

    document.getElementById('fExp').onsubmit = function (e) {
      e.preventDefault();
      const code = document.getElementById('ex_code').value.trim();
      const desc = document.getElementById('ex_desc').value.trim();
      const price = parseFloat(document.getElementById('ex_price').value) || 0;

      let isValid = true;
      if (!validateRequired(code)) { showValidationError('ex_code', 'El código de factura es obligatorio'); isValid = false; }
      if (!validateRequired(desc)) { showValidationError('ex_desc', 'La descripción es obligatoria'); isValid = false; }
      if (price <= 0) { showValidationError('ex_price', 'El valor debe ser mayor a 0'); isValid = false; }
      if (!isValid) {
        Swal.fire({ title: 'Error', text: 'Por favor corrija los campos marcados', icon: 'error', showCloseButton: true });
        return;
      }

      Swal.fire({
        title: '¿Confirmar registro?',
        html: `<p><strong>Código factura:</strong> ${code}</p><p><strong>Descripción:</strong> ${desc}</p><p><strong>Valor:</strong> ${money(price)}</p>`,
        icon: 'question',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, registrar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          const d = read();
          d.expenses.push({ id: gen('exp'), invoiceCode: code, description: desc, price, date: new Date().toISOString().split('T')[0] });
          write(d);
          renderExpenses();
          Swal.fire({ title: 'Registrado', text: 'Gasto registrado correctamente', icon: 'success', showCloseButton: true });
          document.getElementById('fExp').reset();
        }
      });
    };

    document.getElementById('expArea').innerHTML = s.expenses.length === 0
      ? '<div class="text-muted text-center py-3">No hay gastos registrados</div>'
      : s.expenses.map(x => `<div class="p-3 border rounded mb-2 d-flex justify-content-between align-items-center"><div><strong>${x.description}</strong><div class="small text-muted">Factura: ${x.invoiceCode} • ${x.date}</div></div><div class="text-end"><strong class="me-3">${money(x.price)}</strong><button data-id="${x.id}" class="btn btn-sm btn-outline-secondary edit-exp">Editar</button></div></div>`).join('');

    document.querySelectorAll('.edit-exp').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      const d = read();
      const exp = d.expenses.find(x => x.id === id);
      Swal.fire({
        title: 'Editar gasto',
        html: `
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label text-start d-block"><strong>Código factura:</strong></label>
              <input id="ee_code" class="form-control" placeholder="Código factura" value="${exp.invoiceCode}" style="background-color: #E9ECEF;">
            </div>
            <div class="col-md-6">
              <label class="form-label text-start d-block"><strong>Valor:</strong></label>
              <input id="ee_price" class="form-control" type="number" placeholder="Valor" value="${exp.price}" style="background-color: #E9ECEF;">
            </div>
            <div class="col-12">
              <label class="form-label text-start d-block"><strong>Descripción:</strong></label>
              <input id="ee_desc" class="form-control" placeholder="Descripción" value="${exp.description}" style="background-color: #E9ECEF;">
            </div>
          </div>
        `,
        preConfirm: () => ({
          code: document.getElementById('ee_code').value.trim(),
          desc: document.getElementById('ee_desc').value.trim(),
          price: parseFloat(document.getElementById('ee_price').value) || 0
        }),
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        width: 600
      }).then(res => {
        if (res.isConfirmed) {
          if (!validateRequired(res.value.code) || !validateRequired(res.value.desc)) {
            Swal.fire({ title: 'Error', text: 'El código y descripción son obligatorios', icon: 'error', showCloseButton: true });
            return;
          }
          if (res.value.price <= 0) {
            Swal.fire({ title: 'Error', text: 'El valor debe ser mayor a 0', icon: 'error', showCloseButton: true });
            return;
          }
          exp.invoiceCode = res.value.code;
          exp.description = res.value.desc;
          exp.price = res.value.price;
          write(d);
          renderExpenses();
          Swal.fire({ title: 'Actualizado', text: 'Gasto actualizado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });
  }

  function renderHistory() {
    const el = document.getElementById('tab-history');
    const s = read();
    el.innerHTML = `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5>Historial de Arreglos</h5>
        <p class="text-muted small mb-0">Haz doble clic en un arreglo para editarlo directamente</p>
      </div>
      <div class="search-box mb-3">
        <input id="histSearch" class="form-control" placeholder="🔍 Buscar por nombre, cédula o teléfono...">
        <div class="row g-2 mt-2">
          <div class="col-md-6">
            <label class="small-muted">Fecha de inicio</label>
            <input id="histStartDate" type="date" class="form-control">
          </div>
          <div class="col-md-6">
            <label class="small-muted">Fecha final</label>
            <input id="histEndDate" type="date" class="form-control">
          </div>
        </div>
      </div>
      <div id="histArea" class="mt-3"></div>
    `;

    function renderHistoryTable(filteredRepairs = null) {
      const repairs = filteredRepairs || s.repairs;
      const area = document.getElementById('histArea');

      if (repairs.length === 0) {
        area.innerHTML = '<div class="text-muted text-center py-3">No hay arreglos registrados</div>';
        return;
      }

      // CORRECCIÓN #2: Columnas reorganizadas según imagen
      area.innerHTML = `<div class="table-responsive"><table class="table table-hover">
<thead>
  <tr>
    <th>Código</th>
    <th>Cliente</th>
    <th>Teléfono</th>
    <th>Prenda</th>
    <th>Tipo Arreglo</th>
    <th>Estado</th>
    <th>Total</th>
    <th>Abono</th>
    <th>Saldo</th>
    <th>Fecha Inicio</th>
    <th>Fecha Entrega</th>
    <th>Acciones</th>
  </tr>
</thead>
<tbody>${repairs.map(r => `
  <tr class="repair-row" data-id="${r.id}" style="cursor: pointer;">
    <td>
      <span class="badge bg-primary">${r.items[0]?.code || '-'}</span><br>
      <small class="text-muted">${r.items[0]?.drawer || ''}</small>
    </td>
    <td><strong>${r.clientName}</strong></td>
    <td>${r.clientPhone}</td>
    <td>
      ${r.items.map(it => it.garmentType).join(', ')}<br>
      <small class="text-muted">Cant: ${r.items.reduce((sum, it) => sum + it.garmentQuantity, 0)}</small>
    </td>
    <td>${r.items.map(it => it.serviceType).join(', ')}</td>
    <td>
      <span class="badge bg-${r.status === 'Entregado' ? 'success' : r.status === 'Finalizado' ? 'info' : 'warning'}">${r.status || 'Pendiente'}</span>
    </td>
    <td><strong>${money(r.total)}</strong></td>
    <td>${money(r.advance)}</td>
    <td><strong>${money(r.balance)}</strong></td>
    <td>${r.startDate}</td>
    <td>${r.deliveryDate}</td>
    <td>
      <button data-id="${r.id}" class="btn btn-sm btn-outline-secondary edit-r me-1" title="Editar">
        <i class="bi bi-pencil"></i>
      </button>
      <button data-id="${r.id}" class="btn btn-sm btn-success whatsapp-r me-1" title="WhatsApp">
        <i class="bi bi-whatsapp"></i>
      </button>
      <button data-id="${r.id}" class="btn btn-sm btn-info print-r" title="Imprimir">
        <i class="bi bi-printer"></i>
      </button>
    </td>
  </tr>
`).join('')}</tbody></table></div>`;

      area.querySelectorAll('.edit-r').forEach(b => b.onclick = (e) => { e.stopPropagation(); showRepairDetail(b.dataset.id); });
      area.querySelectorAll('.whatsapp-r').forEach(b => b.onclick = (e) => { e.stopPropagation(); sendWhatsApp(b.dataset.id); });
      area.querySelectorAll('.print-r').forEach(b => b.onclick = (e) => { e.stopPropagation(); printInvoice(b.dataset.id); });
      area.querySelectorAll('.repair-row').forEach(row => { row.ondblclick = () => { showRepairDetail(row.dataset.id); }; });
    }

    function sendWhatsApp(id) {
      const d = read();
      const r = d.repairs.find(x => x.id === id);

      const message = `*CLÍNICA DEL BLUYIN - Factura de Arreglo*%0A%0A` +
        `*Cliente:* ${r.clientName}%0A` +
        `*Cédula:* ${r.clientCedula}%0A` +
        `*Teléfono:* ${r.clientPhone}%0A` +
        `*Fecha inicio:* ${r.startDate}%0A` +
        `*Fecha entrega:* ${r.deliveryDate}%0A%0A` +
        `*Arreglos:*%0A` +
        r.items.map(it => `• ${it.garmentType} (${it.garmentQuantity}) - ${it.serviceType} - Código: ${it.code} - ${money(it.subtotal)}`).join('%0A') +
        `%0A%0A*Total:* ${money(r.total)}%0A` +
        (r.discount > 0 ? `*Descuento:* -${money(r.discount)}%0A` : '') +
        (r.advance > 0 ? `*Abono:* -${money(r.advance)}%0A` : '') +
        `*Saldo pendiente:* ${money(r.balance)}`;

      const phoneNumber = r.clientPhone.replace(/\D/g, '');
      window.open(`https://wa.me/57${phoneNumber}?text=${message}`, '_blank');
    }

    function printInvoice(id) {
      const d = read();
      const r = d.repairs.find(x => x.id === id);

      const printWindow = window.open('', '', 'width=800,height=600');
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Factura - ${r.clientName}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h2 { text-align: center; color: #1d3f8d; }
            .header { border-bottom: 2px solid #1d3f8d; padding-bottom: 10px; margin-bottom: 20px; }
            .info { margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f8f9fa; font-weight: bold; }
            .totals { text-align: right; margin-top: 20px; }
            .totals p { margin: 5px 0; }
            .total-final { font-size: 18px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>CLÍNICA DEL BLUYIN</h2>
            <p style="text-align: center;">Factura de Arreglo</p>
          </div>
          <div class="info">
            <p><strong>Cliente:</strong> ${r.clientName}</p>
            <p><strong>Cédula:</strong> ${r.clientCedula}</p>
            <p><strong>Teléfono:</strong> ${r.clientPhone}</p>
            <p><strong>Fecha inicio:</strong> ${r.startDate}</p>
            <p><strong>Fecha entrega:</strong> ${r.deliveryDate}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Prenda</th>
                <th>Cantidad</th>
                <th>Tipo de Arreglo</th>
                <th>Código</th>
                <th>Cajón</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${r.items.map(it => `
                <tr>
                  <td>${it.garmentType}</td>
                  <td>${it.garmentQuantity}</td>
                  <td>${it.serviceType}</td>
                  <td>${it.code}</td>
                  <td>${it.drawer}</td>
                  <td>${money(it.subtotal)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="totals">
            <p><strong>Total:</strong> ${money(r.total)}</p>
            ${r.discount > 0 ? `<p><strong>Descuento:</strong> -${money(r.discount)}</p>` : ''}
            ${r.advance > 0 ? `<p><strong>Abono:</strong> -${money(r.advance)}</p>` : ''}
            <p class="total-final"><strong>Saldo:</strong> ${money(r.balance)}</p>
          </div>
          ${r.observations ? `<p><strong>Observaciones:</strong> ${r.observations}</p>` : ''}
          <script>window.print(); window.onafterprint = function(){ window.close(); }</script>
        </body>
        </html>
      `);
      printWindow.document.close();
    }

    function showRepairDetail(id) {
      const d = read();
      const r = d.repairs.find(x => x.id === id);

      const detailHTML = `
    <div style="text-align: left;">
      <div class="row g-3">
        <div class="col-md-6">
          <label class="form-label"><strong>Cliente:</strong></label>
          <input type="text" class="form-control" value="${r.clientName}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Cédula:</strong></label>
          <input type="text" class="form-control" value="${r.clientCedula}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Teléfono:</strong></label>
          <input id="detail_phone" type="text" class="form-control" value="${r.clientPhone}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Estado:</strong></label>
          <select id="detail_status" class="form-select" style="background-color: #E9ECEF;">
            <option value="Pendiente" ${r.status === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            <option value="Finalizado" ${r.status === 'Finalizado' ? 'selected' : ''}>Finalizado</option>
            <option value="Entregado" ${r.status === 'Entregado' ? 'selected' : ''}>Entregado</option>
          </select>
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Total:</strong></label>
          <input type="text" class="form-control" value="${money(r.total)}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Descuento:</strong></label>
          <input id="detail_discount" type="number" class="form-control" value="${r.discount}" min="0" style="background-color: #E9ECEF;">
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Abono:</strong></label>
          <input type="text" class="form-control" value="${money(r.advance)}" readonly style="background-color: #E9ECEF;">
          <button id="addAdvance" class="btn btn-sm btn-success mt-2">+ Nuevo abono</button>
          <button id="viewAdvanceHistory" class="btn btn-sm btn-info mt-2">Ver historial</button>
        </div>
        <div class="col-md-6">
          <label class="form-label"><strong>Saldo:</strong></label>
          <input id="detail_balance" type="text" class="form-control" value="${money(r.balance)}" readonly style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label"><strong>Observaciones:</strong></label>
          <textarea id="detail_obs" class="form-control" rows="2" style="background-color: #E9ECEF;">${r.observations || ''}</textarea>
        </div>
      </div>
      <hr>
      <h6><strong>Arreglos:</strong></h6>
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Prenda</th>
            <th>Cantidad</th>
            <th>Tipo Arreglo</th>
            <th>Código</th>
            <th>Cajón</th>
          </tr>
        </thead>
        <tbody>
          ${r.items.map(it => `<tr><td>${it.garmentType}</td><td>${it.garmentQuantity}</td><td>${it.serviceType}</td><td><span class="badge bg-primary">${it.code}</span></td><td><small>${it.drawer}</small></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;

      Swal.fire({
        title: 'Detalles del Arreglo',
        html: detailHTML,
        width: 800,
        showCancelButton: true,
        showCloseButton: true,
        showDenyButton: true, // CORRECCIÓN #6.1: Botón Pagar
        confirmButtonText: 'Guardar Cambios',
        cancelButtonText: 'Cancelar',
        denyButtonText: '💳 Pagar',
        didOpen: () => {
          // Botón nuevo abono - CORRECCIÓN #3: Actualizar saldo en tiempo real
          document.getElementById('addAdvance')?.addEventListener('click', function (e) {
            e.preventDefault();
            Swal.fire({
              title: 'Nuevo Abono',
              input: 'number',
              inputLabel: 'Monto del abono',
              inputPlaceholder: 'Ingrese el monto',
              showCancelButton: true,
              showCloseButton: true,
              confirmButtonText: 'Agregar',
              cancelButtonText: 'Cancelar',
              inputValidator: (value) => {
                if (!value || parseFloat(value) <= 0) {
                  return 'Debe ingresar un monto válido';
                }
              }
            }).then((result) => {
              if (result.isConfirmed) {
                const amount = parseFloat(result.value);
                r.advance += amount;
                r.balance = r.total - r.discount - r.advance;
                if (!r.advanceHistory) r.advanceHistory = [];
                const now = new Date();
                r.advanceHistory.push({
                  date: now.toISOString().split('T')[0],
                  time: now.toTimeString().split(' ')[0],
                  amount: amount
                });
                write(d);

                // ACTUALIZAR SALDO EN EL MODAL EN TIEMPO REAL
                const balanceInput = document.getElementById('detail_balance');
                if (balanceInput) {
                  balanceInput.value = money(r.balance);
                }

                Swal.fire({ title: 'Agregado', text: `Abono de ${money(amount)} agregado correctamente`, icon: 'success', showCloseButton: true });
                renderHistory(); // Actualizar historial
              }
            });
          });

          // CORRECCIÓN #6.2: Botón ver historial de abonos
          document.getElementById('viewAdvanceHistory')?.addEventListener('click', function (e) {
            e.preventDefault();
            const historyHTML = r.advanceHistory && r.advanceHistory.length > 0
              ? `<div class="text-start"><h6><strong>Historial de abonos</strong></h6>${r.advanceHistory.map(h => `<p><strong>${money(h.amount)}</strong> - ${h.date} - ${h.time || '00:00:00'}</p>`).join('')}</div>`
              : '<p>No hay abonos registrados</p>';

            Swal.fire({
              title: 'Historial de abonos',
              html: historyHTML,
              showCloseButton: true,
              confirmButtonText: 'Cerrar'
            });
          });
        },
        preConfirm: () => {
          return {
            phone: document.getElementById('detail_phone').value.trim(),
            status: document.getElementById('detail_status').value,
            discount: parseFloat(document.getElementById('detail_discount').value) || 0,
            observations: document.getElementById('detail_obs').value.trim()
          };
        }
      }).then((result) => {
        if (result.isConfirmed) {
          // Guardar cambios
          r.clientPhone = result.value.phone;
          r.status = result.value.status;
          r.discount = result.value.discount;
          r.observations = result.value.observations;
          r.balance = r.total - r.discount - r.advance;
          write(d);
          renderHistory();
          Swal.fire({ title: 'Actualizado', text: 'Arreglo actualizado correctamente', icon: 'success', showCloseButton: true });
        } else if (result.isDenied) {
          // CORRECCIÓN #6.1: Procesar pago
          showPaymentModal(id);
        }
      });
    }

    // CORRECCIÓN #6.1: Modal de procesamiento de pago
    function showPaymentModal(repairId) {
      const d = read();
      const r = d.repairs.find(x => x.id === repairId);

      const paymentHTML = `
    <div style="text-align: left;">
      <p><strong>Saldo pendiente:</strong> ${money(r.balance)}</p>
      <div class="row g-3 mt-3">
        <div class="col-12">
          <label class="form-label"><strong>Medio de pago</strong></label>
          <select id="payment_method" class="form-select" style="background-color: #E9ECEF;">
            <option value="Efectivo">Efectivo</option>
            <option value="Nequi">Nequi</option>
            <option value="Datafono">Datafono</option>
          </select>
        </div>
        <div class="col-12">
          <label class="form-label"><strong>Efectivo entregado</strong></label>
          <input id="payment_amount" type="number" class="form-control" placeholder="Ingrese el monto" min="0" style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label"><strong>Cambio</strong></label>
          <input id="payment_change" type="text" class="form-control" value="$0" readonly style="background-color: #E9ECEF;">
        </div>
      </div>
    </div>
  `;

      Swal.fire({
        title: 'Procesar Pago',
        html: paymentHTML,
        width: 500,
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: '$ Pagar',
        cancelButtonText: 'Cancelar',
        didOpen: () => {
          const methodSelect = document.getElementById('payment_method');
          const amountInput = document.getElementById('payment_amount');
          const changeInput = document.getElementById('payment_change');

          // Calcular cambio en tiempo real
          amountInput.addEventListener('input', function () {
            const amount = parseFloat(this.value) || 0;
            const change = amount - r.balance;
            changeInput.value = change >= 0 ? money(change) : '$0';
          });

          // Si no es efectivo, ocultar campo de cambio
          methodSelect.addEventListener('change', function () {
            if (this.value !== 'Efectivo') {
              amountInput.value = r.balance;
              changeInput.value = '$0';
              amountInput.readOnly = true;
            } else {
              amountInput.readOnly = false;
              amountInput.value = '';
            }
          });
        },
        preConfirm: () => {
          const method = document.getElementById('payment_method').value;
          const amount = parseFloat(document.getElementById('payment_amount').value) || 0;

          if (amount <= 0) {
            Swal.showValidationMessage('Debe ingresar un monto válido');
            return false;
          }

          if (amount < r.balance) {
            Swal.showValidationMessage('El monto debe cubrir el saldo pendiente');
            return false;
          }

          return { method, amount };
        }
      }).then((result) => {
        if (result.isConfirmed) {
          const { method, amount } = result.value;
          const change = amount - r.balance;

          // CORRECCIÓN #5: Confirmación antes de procesar pago
          Swal.fire({
            title: '¿Confirmar pago?',
            html: `
        <div style="text-align: left;">
          <p><strong>Cliente:</strong> ${r.clientName}</p>
          <p><strong>Saldo a pagar:</strong> ${money(r.balance)}</p>
          <p><strong>Medio de pago:</strong> ${method}</p>
          ${method === 'Efectivo' ? `
            <p><strong>Efectivo recibido:</strong> ${money(amount)}</p>
            <p><strong>Cambio:</strong> ${money(change)}</p>
          ` : ''}
          <hr>
          <p class="text-success"><strong>El estado del arreglo cambiará a: Entregado</strong></p>
        </div>
      `,
            icon: 'question',
            showCancelButton: true,
            showCloseButton: true,
            confirmButtonText: 'Sí, procesar pago',
            cancelButtonText: 'Cancelar'
          }).then((confirmResult) => {
            if (confirmResult.isConfirmed) {
              // Registrar pago
              const now = new Date();
              const payment = {
                id: gen('pay'),
                repairId: r.id,
                clientName: r.clientName,
                clientCedula: r.clientCedula,
                amount: r.balance,
                paymentMethod: method,
                amountReceived: amount,
                change: change,
                date: now.toISOString().split('T')[0],
                time: now.toTimeString().split(' ')[0]
              };

              // Actualizar arreglo
              r.advance += r.balance;
              r.balance = 0;
              r.status = 'Entregado'; // Cambiar estado automáticamente

              // Guardar pago
              if (!d.payments) d.payments = [];
              d.payments.push(payment);

              write(d);
              renderHistory();
              renderPayments(); // Actualizar panel de pagos

              Swal.fire({
                title: 'Pago procesado',
                html: `
            <div style="text-align: left;">
              <p><strong>Cliente:</strong> ${r.clientName}</p>
              <p><strong>Monto pagado:</strong> ${money(payment.amount)}</p>
              <p><strong>Medio de pago:</strong> ${method}</p>
              ${method === 'Efectivo' ? `<p><strong>Efectivo recibido:</strong> ${money(amount)}</p><p><strong>Cambio:</strong> ${money(change)}</p>` : ''}
              <p class="text-success"><strong>Estado:</strong> Entregado</p>
            </div>
          `,
                icon: 'success',
                showCloseButton: true,
                confirmButtonText: 'Cerrar'
              });
            }
          });
        }
      });
    }

    renderHistoryTable();

    const searchInput = document.getElementById('histSearch');
    const startDateInput = document.getElementById('histStartDate');
    const endDateInput = document.getElementById('histEndDate');

    function filterRepairs() {
      const searchTerm = searchInput.value.toLowerCase().trim();
      const startDate = startDateInput.value;
      const endDate = endDateInput.value;
      let filtered = s.repairs;
      if (searchTerm) { filtered = filtered.filter(r => r.clientName.toLowerCase().includes(searchTerm) || r.clientCedula.includes(searchTerm) || r.clientPhone.includes(searchTerm)); }
      if (startDate) { filtered = filtered.filter(r => r.startDate >= startDate); }
      if (endDate) { filtered = filtered.filter(r => r.startDate <= endDate); }
      renderHistoryTable(filtered);
    }

    searchInput.addEventListener('input', filterRepairs);
    startDateInput.addEventListener('change', filterRepairs);
    endDateInput.addEventListener('change', filterRepairs);
  }

  function renderPayments() {
    const el = document.getElementById('tab-payments');
    const s = read();

    el.innerHTML = `
    <h5>Historial de Pagos</h5>
    <div id="payArea" class="mt-3"></div>
  `;

    const payArea = document.getElementById('payArea');

    if (!s.payments || s.payments.length === 0) {
      payArea.innerHTML = '<div class="text-muted text-center py-3">No hay pagos registrados</div>';
    } else {
      payArea.innerHTML = `
      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Cédula</th>
              <th>Monto</th>
              <th>Medio de Pago</th>
              <th>Fecha</th>
              <th>Hora</th>
            </tr>
          </thead>
          <tbody>
            ${s.payments.map(p => `
              <tr>
                <td><strong>${p.clientName}</strong></td>
                <td>${p.clientCedula}</td>
                <td><strong>${money(p.amount)}</strong></td>
                <td>
                  <span class="badge bg-${p.paymentMethod === 'Efectivo' ? 'success' : p.paymentMethod === 'Nequi' ? 'info' : 'primary'}">
                    ${p.paymentMethod}
                  </span>
                </td>
                <td>${p.date}</td>
                <td>${p.time || '00:00:00'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    }
  }


  // PARTE 5 (FINAL): Panel de clientes y cierre del dashboard

  function renderClients() {
    const el = document.getElementById('tab-clients');
    const s = read();
    el.innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3"><h5>Clientes</h5></div>
    <form id="fCl" class="row g-3 mb-3">
      <div class="col-md-4">
        <label class="small-muted">Nombre completo * (solo letras)</label>
        <input id="cl_name" class="form-control" placeholder="Nombre completo" required>
      </div>
      <div class="col-md-3">
        <label class="small-muted">Cédula * (mín. 6 dígitos)</label>
        <input id="cl_ced" class="form-control" placeholder="Cédula" required>
      </div>
      <div class="col-md-3">
        <label class="small-muted">Teléfono (10 dígitos)</label>
        <input id="cl_phone" class="form-control" placeholder="Teléfono" maxlength="10">
      </div>
      <div class="col-md-2 d-grid align-self-end">
        <button type="submit" class="btn btn-primary">Guardar</button>
      </div>
    </form>
    <div id="clArea" class="mt-3"></div>
  `;

    setTimeout(() => {
      const nameInput = document.getElementById('nu_name');
      const cedInput = document.getElementById('nu_ced');

      // CORRECCIÓN #8: Solo letras en nombre de empleado
      nameInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
      });

      addInputValidation('nu_ced', validateCedula, 'La cédula debe tener mínimo 6 dígitos');
      cedInput.addEventListener('input', function () {
        this.value = this.value.replace(/\D/g, '');
      });
    }, 0);

    document.getElementById('fCl').onsubmit = function (e) {
      e.preventDefault();
      const name = document.getElementById('cl_name').value.trim();
      const ced = document.getElementById('cl_ced').value.trim();
      const phone = document.getElementById('cl_phone').value.trim();

      let isValid = true;
      if (!validateRequired(name)) { showValidationError('cl_name', 'El nombre es obligatorio'); isValid = false; }
      if (!validateRequired(ced)) { showValidationError('cl_ced', 'La cédula es obligatoria'); isValid = false; }
      else if (!validateCedula(ced)) { showValidationError('cl_ced', 'La cédula debe tener mínimo 6 dígitos'); isValid = false; }
      if (phone && !validatePhone(phone)) { showValidationError('cl_phone', 'El teléfono debe tener exactamente 10 dígitos'); isValid = false; }

      if (!isValid) {
        Swal.fire({ title: 'Error', text: 'Por favor corrija los campos marcados', icon: 'error', showCloseButton: true });
        return;
      }

      // CORRECCIÓN #5: Validar cliente duplicado
      const d = read();
      const clientExists = d.clients.find(c => c.cedula === ced);
      if (clientExists) {
        Swal.fire({
          title: 'Cliente ya registrado',
          text: `El cliente con cédula ${ced} ya está registrado en el sistema.`,
          icon: 'warning',
          showCloseButton: true
        });
        return;
      }

      // CORRECCIÓN #6: Confirmación detallada al registrar cliente
      Swal.fire({
        title: '¿Confirmar registro de cliente?',
        html: `
    <div style="text-align: left;">
      <p><strong>Nombre completo:</strong> ${name}</p>
      <p><strong>Cédula:</strong> ${ced}</p>
      <p><strong>Teléfono:</strong> ${phone || 'No proporcionado'}</p>
      <hr>
      <p class="text-muted small">¿Está seguro de registrar este cliente?</p>
    </div>
  `,
        icon: 'question',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, registrar cliente',
        cancelButtonText: 'Cancelar',
        width: 500
      }).then((result) => {
        if (result.isConfirmed) {
          d.clients.push({ id: gen('cl'), fullName: name, cedula: ced, phone: phone });
          write(d);
          renderClients();
          Swal.fire({
            title: 'Cliente registrado',
            text: 'El cliente se registró exitosamente en el sistema',
            icon: 'success',
            showCloseButton: true
          });
          document.getElementById('fCl').reset();
        }
      });
    };

    document.getElementById('clArea').innerHTML = s.clients.length === 0
      ? '<div class="text-muted text-center py-3">No hay clientes registrados</div>'
      : s.clients.map(c => `
        <div class="p-3 border rounded mb-2">
          <div class="d-flex justify-content-between align-items-start">
            <div style="flex: 1;">
              <h6 class="mb-2"><strong>${c.fullName}</strong></h6>
              <p class="mb-1"><strong>Cédula:</strong> ${c.cedula}</p>
              <p class="mb-0"><strong>Teléfono:</strong> ${c.phone || 'No registrado'}</p>
            </div>
            <div class="d-flex flex-column gap-1">
              <button data-id="${c.id}" class="btn btn-sm btn-outline-secondary edit-cl">Editar</button>
              <button data-id="${c.id}" class="btn btn-sm btn-danger del-cl">Eliminar</button>
            </div>
          </div>
        </div>
      `).join('');

    document.querySelectorAll('.del-cl').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      Swal.fire({
        title: '¿Está seguro?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      }).then(result => {
        if (result.isConfirmed) {
          const d = read();
          d.clients = d.clients.filter(x => x.id !== id);
          write(d);
          renderClients();
          Swal.fire({ title: 'Eliminado', text: 'Cliente eliminado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });

    document.querySelectorAll('.edit-cl').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      const d = read();
      const c = d.clients.find(x => x.id === id);
      Swal.fire({
        title: 'Editar cliente',
        html: `
      <div class="row g-3">
        <div class="col-12">
          <label class="form-label text-start d-block"><strong>Nombre:</strong></label>
          <input id="ec_name" class="form-control" placeholder="Nombre" value="${c.fullName}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label text-start d-block"><strong>Cédula:</strong></label>
          <input id="ec_ced" class="form-control" placeholder="Cédula" value="${c.cedula}" style="background-color: #E9ECEF;">
        </div>
        <div class="col-12">
          <label class="form-label text-start d-block"><strong>Teléfono:</strong></label>
          <input id="ec_phone" class="form-control" placeholder="Teléfono" value="${c.phone || ''}" maxlength="10" style="background-color: #E9ECEF;">
        </div>
      </div>
    `,
        didOpen: () => {
          // Solo letras en nombre
          const nameInput = document.getElementById('ec_name');
          if (nameInput) {
            nameInput.addEventListener('input', function () {
              this.value = this.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
            });
          }
          // Solo números en cédula
          const cedInput = document.getElementById('ec_ced');
          if (cedInput) {
            cedInput.addEventListener('input', function () {
              this.value = this.value.replace(/\D/g, '');
            });
          }
          // Solo números en teléfono
          const phoneInput = document.getElementById('ec_phone');
          if (phoneInput) {
            phoneInput.addEventListener('input', function () {
              this.value = this.value.replace(/\D/g, '');
            });
          }
        },
        preConfirm: () => {
          const nameInput = document.getElementById('ec_name');
          const cedInput = document.getElementById('ec_ced');
          const phoneInput = document.getElementById('ec_phone');

          if (!nameInput || !cedInput || !phoneInput) {
            Swal.showValidationMessage('Error al leer los campos');
            return false;
          }

          return {
            name: nameInput.value.trim(),
            ced: cedInput.value.trim(),
            phone: phoneInput.value.trim()
          };
        },
        showCancelButton: true,
        showCloseButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        width: 500
      }).then(res => {
        if (res.isConfirmed) {
          // Validaciones
          if (!validateRequired(res.value.name) || !validateRequired(res.value.ced)) {
            Swal.fire({ title: 'Error', text: 'El nombre y cédula son obligatorios', icon: 'error', showCloseButton: true });
            return;
          }
          if (!validateCedula(res.value.ced)) {
            Swal.fire({ title: 'Error', text: 'La cédula debe tener mínimo 6 dígitos', icon: 'error', showCloseButton: true });
            return;
          }
          if (res.value.phone && !validatePhone(res.value.phone)) {
            Swal.fire({ title: 'Error', text: 'El teléfono debe tener exactamente 10 dígitos', icon: 'error', showCloseButton: true });
            return;
          }

          // CORRECCIÓN #7: Validar que la cédula no esté en uso por otro cliente
          const cedulaExists = d.clients.find(cl => cl.cedula === res.value.ced && cl.id !== c.id);
          if (cedulaExists) {
            Swal.fire({
              title: 'Cédula duplicada',
              text: 'Ya existe otro cliente registrado con esa cédula',
              icon: 'warning',
              showCloseButton: true
            });
            return;
          }

          c.fullName = res.value.name;
          c.cedula = res.value.ced;
          c.phone = res.value.phone;
          write(d);
          renderClients();
          Swal.fire({ title: 'Actualizado', text: 'Cliente actualizado correctamente', icon: 'success', showCloseButton: true });
        }
      });
    });
  }

}; // 