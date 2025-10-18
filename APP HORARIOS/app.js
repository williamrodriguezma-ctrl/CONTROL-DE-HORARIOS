// --- VARIABLES GLOBALES Y SETUP DE LOCALSTORAGE ---

// Admin inicial (SuperAdmin) se mantiene como una constante de respaldo
const SUPER_ADMIN_USER = "admin";
const SUPER_ADMIN_PASS = "1234";

// Funciones de utilidad para manejar LocalStorage
const getStorage = (key) => {
    const data = localStorage.getItem(key);
    // Manejo de errores por si los datos no son JSON válidos
    try {
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error("Error al parsear datos de localStorage para la clave:", key, e);
        return [];
    }
}

const setStorage = (key, data) => {
    localStorage.setItem(key, JSON.stringify(data));
}

// Inicializar datos si no existen
if (!localStorage.getItem('employees')) {
    setStorage('employees', [
        { id: "EMP001", nombre: "Ada Lovelace", rol: "Ingeniera de Sistemas" },
    ]);
}
if (!localStorage.getItem('timeRecords')) {
    setStorage('timeRecords', []);
}
// Inicializar el almacenamiento de novedades/ausencias
if (!localStorage.getItem('novedades')) {
    setStorage('novedades', []);
}

// Inicializar usuarios administradores.
if (!localStorage.getItem('adminUsers')) {
    setStorage('adminUsers', [
        // El primer admin siempre será el SuperAdmin
        { user: SUPER_ADMIN_USER, pass: SUPER_ADMIN_PASS, rol: 'superAdmin' }
    ]);
}

// Variable para guardar el usuario actualmente logueado y su rol
let currentAdminUser = null; 


// --- FUNCIÓN DE NAVEGACIÓN POR MÓDULOS ---

const showModule = (moduleId) => {
    // Oculta todos los contenedores de módulo
    document.querySelectorAll('.module-content').forEach(content => {
        content.style.display = 'none';
    });

    // Muestra el módulo seleccionado
    const selectedModule = document.getElementById(`module-${moduleId}`);
    if (selectedModule) {
        selectedModule.style.display = 'block';
    }

    // Gestiona la clase 'active' en el sidebar
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });
    const activeItem = document.querySelector(`.sidebar-item[data-module="${moduleId}"]`);
    if (activeItem) {
        activeItem.classList.add('active');
    }

    // Acciones específicas al cambiar de módulo
    if (moduleId === 'dashboard') {
        renderEmployeeStatus(); // Refrescar la tabla al volver a la vista principal
    }
    if (moduleId === 'gestion-empleados') {
        populateEmployeeNovedadSelect(); // Rellenar el selector de empleados para novedades
    }
    if (moduleId === 'admin-management') {
         const adminMgmtSection = document.getElementById('admin-management-section');
         
         if (!currentAdminUser) {
             const loggedInUser = localStorage.getItem('currentAdminUser');
             if(loggedInUser) {
                 try {
                     currentAdminUser = JSON.parse(loggedInUser);
                 } catch (e) {
                     currentAdminUser = null;
                 }
             }
         }
         
         if (currentAdminUser && currentAdminUser.rol === 'superAdmin') {
            adminMgmtSection.style.display = 'block';
            renderAdminList();
         } else {
            // Ocultar al StandardAdmin y el botón del sidebar
            adminMgmtSection.style.display = 'none'; 
            document.querySelector('.sidebar-item[data-module="admin-management"]').style.display = 'none';
         }
    } else {
        // Asegurar que el item del sidebar de admin management esté visible si está logueado (solo si es superAdmin)
        if (localStorage.getItem('isAdminLoggedIn') === 'true' && currentAdminUser && currentAdminUser.rol === 'superAdmin') {
             document.querySelector('.sidebar-item[data-module="admin-management"]').style.display = 'flex';
        }
    }
    
    if (localStorage.getItem('isAdminLoggedIn') === 'true') {
        populateEmployeeSelect(); // Rellenar el selector manual en la vista principal
    }
}


// --- GESTIÓN DE PANTALLAS Y ADMINISTRADOR ---

const checkLoginStatus = () => {
    const isLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
    const loginBox = document.getElementById('login-container');
    const mainApp = document.getElementById('main-app-content');
    
    // Si loginBox es null, algo falló en la carga del HTML.
    if (!loginBox) {
        console.error("Error: Elemento login-container no encontrado.");
        return; 
    }
    
    // Recuperar el usuario actual si existe un token de sesión
    const loggedInUser = localStorage.getItem('currentAdminUser');
    if (isLoggedIn && loggedInUser) {
        try {
            currentAdminUser = JSON.parse(loggedInUser);
        } catch (e) {
            console.error("Error al parsear usuario logueado. Reiniciando sesión.");
            localStorage.setItem('isAdminLoggedIn', 'false');
            localStorage.removeItem('currentAdminUser');
            currentAdminUser = null;
        }
    } else {
        currentAdminUser = null;
    }

    if (isLoggedIn && currentAdminUser) {
        loginBox.style.display = 'none';
        mainApp.style.display = 'flex'; 
        
        // Manejar visibilidad del sidebar item de administración al loguear
        const adminMgmtItem = document.querySelector('.sidebar-item[data-module="admin-management"]');
        
        // Si adminMgmtItem es null, algo falló en la carga del HTML.
        if (!adminMgmtItem) {
             console.error("Error: Elemento admin-management del sidebar no encontrado.");
             // Continuar la ejecución, pero no intentar modificar el estilo
        } else {
             if (currentAdminUser.rol !== 'superAdmin') {
                 adminMgmtItem.style.display = 'none';
             } else {
                 adminMgmtItem.style.display = 'flex';
             }
        }
        
        // Inicializa mostrando el módulo principal
        showModule('dashboard'); 
        
    } else {
        loginBox.style.display = 'block';
        mainApp.style.display = 'none';
    }
}

const loginAdmin = () => {
    const user = document.getElementById('admin-user').value;
    const pass = document.getElementById('admin-pass').value;
    const adminUsers = getStorage('adminUsers');

    const admin = adminUsers.find(a => a.user === user && a.pass === pass);

    if (admin) {
        localStorage.setItem('isAdminLoggedIn', 'true');
        localStorage.setItem('currentAdminUser', JSON.stringify(admin)); // Persistir el objeto del admin
        currentAdminUser = admin; 
        checkLoginStatus(); 
        alert(`Acceso de Administrador concedido. Rol: ${admin.rol}`);
    } else {
        alert('Credenciales incorrectas o usuario no registrado.');
    }
}

const logoutAdmin = () => {
    localStorage.setItem('isAdminLoggedIn', 'false');
    localStorage.removeItem('currentAdminUser'); // Eliminar la persistencia
    currentAdminUser = null; 
    
    document.getElementById('admin-user').value = '';
    document.getElementById('admin-pass').value = '';
    
    // Asegurar que el item del sidebar de admin se muestre para el próximo login
    const adminMgmtItem = document.querySelector('.sidebar-item[data-module="admin-management"]');
    if (adminMgmtItem) adminMgmtItem.style.display = 'flex'; 
    
    checkLoginStatus(); 
}

// --- GESTIÓN DE EMPLEADOS ---

const addEmployee = () => {
    const id = document.getElementById('new-emp-id').value.toUpperCase().trim();
    const nombre = document.getElementById('new-emp-name').value.trim();
    const rol = document.getElementById('new-emp-role').value.trim();

    if (!id || !nombre || !rol) {
        alert('Todos los campos de empleado son obligatorios.');
        return;
    }

    let employees = getStorage('employees');
    if (employees.some(emp => emp.id === id)) {
        alert('El ID de empleado ya existe.');
        return;
    }

    employees.push({ id, nombre, rol });
    setStorage('employees', employees);
    
    document.getElementById('new-emp-id').value = '';
    document.getElementById('new-emp-name').value = '';
    document.getElementById('new-emp-role').value = '';
    
    populateEmployeeSelect(); // Refresca el selector manual
    populateEmployeeNovedadSelect(); // Refresca el selector de novedades
    alert(`Empleado ${nombre} (${id}) registrado con éxito.`);
}

const editEmployee = (id) => {
    const employees = getStorage('employees');
    const emp = employees.find(e => e.id === id);
    if (!emp) return;

    const newName = prompt(`Editar Nombre para ${id}:`, emp.nombre);
    if (newName === null || newName.trim() === "") return; 

    const newRole = prompt(`Editar Rol para ${id}:`, emp.rol);
    if (newRole === null || newRole.trim() === "") return; 

    emp.nombre = newName.trim();
    emp.rol = newRole.trim();
    setStorage('employees', employees);
    renderEmployeeStatus();
    populateEmployeeSelect(); 
    populateEmployeeNovedadSelect();
    alert(`Empleado ${id} actualizado.`);
}

const deleteEmployee = (id) => {
    if (!confirm(`¿Está seguro de eliminar al empleado con ID: ${id}? Esto también eliminará todos sus registros de fichaje.`)) {
        return;
    }

    let employees = getStorage('employees');
    employees = employees.filter(emp => emp.id !== id);
    setStorage('employees', employees);

    let records = getStorage('timeRecords');
    records = records.filter(record => record.empleadoId !== id);
    setStorage('timeRecords', records);
    
    // NUEVO: Eliminar novedades del empleado
    let novedades = getStorage('novedades');
    novedades = novedades.filter(nov => nov.empleadoId !== id);
    setStorage('novedades', novedades);


    renderEmployeeStatus();
    populateEmployeeSelect(); 
    populateEmployeeNovedadSelect(); 
    alert(`Empleado ${id} y sus registros han sido eliminados.`);
}


// --- UTILIDAD DE ESTADO Y REGISTRO ---

const getEmployeeStatus = (employeeId) => {
    const records = getStorage('timeRecords').filter(r => r.empleadoId === employeeId);
    if (records.length === 0) return { estado: 'Inactivo', hora: '-' };

    const lastRecord = records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
    
    return {
        estado: lastRecord.tipo === 'entrada' ? 'Activo' : 'Inactivo',
        hora: new Date(lastRecord.timestamp).toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit', second: '2-digit'})
    };
}

const renderEmployeeStatus = () => {
    let employees = getStorage('employees'); // Usar 'let' para poder reordenar
    const tbody = document.getElementById('employee-status-table')?.querySelector('tbody'); 
    if (!tbody) return;
    
    tbody.innerHTML = '';

    // --------------------------------------------------------
    // CÓDIGO ACTUALIZADO: Ordenar empleados por estado (Activo primero)
    // --------------------------------------------------------
    employees = employees.map(emp => {
        const statusData = getEmployeeStatus(emp.id);
        return { 
            ...emp, 
            estado: statusData.estado, 
            hora: statusData.hora 
        };
    });
    
    employees.sort((a, b) => {
        // Asigna 0 a Activo y 1 a Inactivo
        const estadoA = (a.estado === 'Activo') ? 0 : 1;
        const estadoB = (b.estado === 'Activo') ? 0 : 1;
        
        // Ordena primero por estado (Activo antes que Inactivo)
        if (estadoA !== estadoB) {
            return estadoA - estadoB;
        }
        
        // Si los estados son iguales, ordena por nombre para consistencia
        return a.nombre.localeCompare(b.nombre);
    });
    // --------------------------------------------------------

    // Iterar sobre la lista de empleados ya ordenada
    employees.forEach(emp => {
        // Los datos de estado y hora ya están adjuntos al objeto 'emp' después del .map
        const { estado, hora } = emp; 
        const statusClass = estado === 'Activo' ? 'status-active' : 'status-inactive';
        
        const row = tbody.insertRow();
        row.insertCell().textContent = emp.id;
        row.insertCell().textContent = emp.nombre;
        row.insertCell().textContent = emp.rol;
        
        const statusCell = row.insertCell();
        statusCell.innerHTML = `<span class="${statusClass}">${estado}</span>`;
        
        row.insertCell().textContent = hora;
        
        const actionsCell = row.insertCell();
        
        let actionButtons = `
            <button class="btn btn-edit" onclick="editEmployee('${emp.id}')">Editar</button>
            <button class="btn btn-delete" onclick="deleteEmployee('${emp.id}')">Eliminar</button>
        `;
        
        // Botón de Salida/Entrada Rápida
        if (estado === 'Activo') {
            actionButtons = `<button class="btn btn-info" onclick="registrarFichajeFromTable('${emp.id}', 'salida')">Fichar Salida Rápida 🏃‍♀️</button>` + actionButtons;
        } else {
            actionButtons = `<button class="btn btn-success" onclick="registrarFichajeFromTable('${emp.id}', 'entrada')">Fichar Entrada Rápida 🟢</button>` + actionButtons;
        }

        actionsCell.innerHTML = actionButtons;
    });
    
    populateEmployeeSelect(); 
}

// --- REGISTRO DE FICHAJES (EMPLEADO RAPIDO Y MANUAL) ---

const registrarFichajeFromTable = (employeeId, tipo) => {
    const { estado } = getEmployeeStatus(employeeId);
    
    if (tipo === 'entrada' && estado === 'Activo') {
        alert(`Error: El empleado ${employeeId} ya está ACTIVO.`);
        return;
    }
    if (tipo === 'salida' && estado === 'Inactivo') {
        alert(`Error: El empleado ${employeeId} ya está INACTIVO.`);
        return;
    }

    const msg = `Fichaje de ${tipo.toUpperCase()} registrado para ${employeeId} a las ${new Date().toLocaleTimeString()}.`;
    registrarFichaje(employeeId, tipo, msg);
}


const registrarFichaje = (employeeId, tipo, message) => {
    const records = getStorage('timeRecords');
    records.push({
        empleadoId: employeeId,
        tipo: tipo,
        timestamp: new Date().toISOString()
    });
    setStorage('timeRecords', records);

    alert(message);
    
    if (localStorage.getItem('isAdminLoggedIn') === 'true') {
        renderEmployeeStatus();
    }
}


const populateEmployeeSelect = () => {
    const employees = getStorage('employees');
    const select = document.getElementById('manual-emp-select');
    if (!select) return; // Salir si el elemento no existe

    select.innerHTML = '<option value="">Seleccione Empleado</option>'; 

    employees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = `${emp.nombre} (${emp.id})`;
        select.appendChild(option);
    });
}

const registerManualFichaje = (tipo) => {
    const employeeId = document.getElementById('manual-emp-select').value;
    const dateValue = document.getElementById('manual-date').value;
    const timeValue = document.getElementById('manual-time').value;
    const msgElement = document.getElementById('manual-fichaje-msg');

    if (!employeeId || !dateValue || !timeValue) {
        msgElement.style.color = 'red';
        msgElement.textContent = 'Error: Debe seleccionar un empleado, fecha y hora.';
        return;
    }

    const datetimeString = `${dateValue}T${timeValue}:00`;
    const fichajeTime = new Date(datetimeString);

    if (isNaN(fichajeTime.getTime())) {
        msgElement.style.color = 'red';
        msgElement.textContent = 'Error: Fecha u hora no válidas.';
        return;
    }

    const records = getStorage('timeRecords');
    records.push({
        empleadoId: employeeId,
        tipo: tipo,
        timestamp: fichajeTime.toISOString()
    });
    setStorage('timeRecords', records);

    const employeeName = getStorage('employees').find(e => e.id === employeeId)?.nombre || employeeId;
    
    msgElement.style.color = (tipo === 'entrada' ? 'var(--color-green)' : 'var(--color-red)');
    msgElement.textContent = `Fichaje MANUAL de ${tipo.toUpperCase()} registrado para ${employeeName} el ${dateValue} a las ${timeValue}.`;

    renderEmployeeStatus();
}

// --- NUEVAS FUNCIONES DE GESTIÓN DE NOVEDADES ---

/**
 * Rellena el selector de empleados en la sección de Novedades.
 */
const populateEmployeeNovedadSelect = () => {
    const employees = getStorage('employees');
    const select = document.getElementById('novedad-emp-select');
    if (!select) return; 

    select.innerHTML = '<option value="">Seleccione Empleado</option>'; 

    employees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = `${emp.nombre} (${emp.id})`;
        select.appendChild(option);
    });
}

/**
 * Registra una nueva novedad para un empleado en un rango de fechas.
 */
const addNovedad = () => {
    const employeeId = document.getElementById('novedad-emp-select').value;
    const tipo = document.getElementById('novedad-tipo').value;
    const fechaInicio = document.getElementById('novedad-fecha-inicio').value;
    const fechaFin = document.getElementById('novedad-fecha-fin').value;
    const msgElement = document.getElementById('novedad-msg');
    
    msgElement.textContent = ''; // Limpiar mensaje anterior

    if (!employeeId || !tipo || !fechaInicio) {
        msgElement.style.color = 'red';
        msgElement.textContent = 'Error: Debe seleccionar empleado, tipo de novedad y fecha de inicio.';
        return;
    }
    
    // Validación de rango de fechas
    if (fechaFin && new Date(fechaInicio) > new Date(fechaFin)) {
        msgElement.style.color = 'red';
        msgElement.textContent = 'Error: La fecha de inicio no puede ser posterior a la fecha de fin.';
        return;
    }

    const novedades = getStorage('novedades');
    novedades.push({
        empleadoId: employeeId,
        tipo: tipo,
        inicio: fechaInicio,
        fin: fechaFin || fechaInicio, // Si no hay fecha fin, es el mismo día
        timestampRegistro: new Date().toISOString()
    });
    setStorage('novedades', novedades);

    const employeeName = getStorage('employees').find(e => e.id === employeeId)?.nombre || employeeId;
    
    msgElement.style.color = 'var(--color-secondary)';
    msgElement.textContent = `Novedad "${tipo}" registrada para ${employeeName} desde ${fechaInicio}` + 
                             (fechaFin ? ` hasta ${fechaFin}.` : '.');

    // Limpiar campos después del registro
    document.getElementById('novedad-emp-select').value = '';
    document.getElementById('novedad-tipo').value = '';
    document.getElementById('novedad-fecha-inicio').value = '';
    document.getElementById('novedad-fecha-fin').value = '';
}


// --- GESTIÓN DE OTROS ADMINISTRADORES ---

const addAdminUser = () => {
    const user = document.getElementById('new-admin-user').value.trim();
    const pass = document.getElementById('new-admin-pass').value.trim();

    if (!user || !pass) {
        alert('El nombre de usuario y la contraseña son obligatorios.');
        return;
    }
    
    if (user === SUPER_ADMIN_USER) {
        alert('No puede usar el nombre del Super Administrador predeterminado.');
        return;
    }

    let adminUsers = getStorage('adminUsers');
    if (adminUsers.some(a => a.user === user)) {
        alert('El nombre de usuario ya existe. Elija otro.');
        return;
    }

    // Los nuevos administradores se registran como 'standardAdmin'
    adminUsers.push({ user, pass, rol: 'standardAdmin' });
    setStorage('adminUsers', adminUsers);

    document.getElementById('new-admin-user').value = '';
    document.getElementById('new-admin-pass').value = '';
    
    alert(`Nuevo administrador (${user}) creado con rol: standardAdmin.`);
    renderAdminList();
}

/**
 * Permite al SuperAdmin editar la contraseña de un administrador existente.
 * @param {string} userToEdit El nombre de usuario del administrador a editar.
 */
const editAdminPassword = (userToEdit) => {
    if (userToEdit === SUPER_ADMIN_USER) {
        alert('ERROR: La contraseña del Administrador Principal predeterminado no puede ser modificada desde esta interfaz.');
        return;
    }

    const newPass = prompt(`Ingrese la NUEVA CONTRASEÑA para el administrador ${userToEdit}:`);
    
    if (newPass === null || newPass.trim() === "") {
        alert("Operación cancelada o contraseña vacía.");
        return;
    }

    let adminUsers = getStorage('adminUsers');
    const adminIndex = adminUsers.findIndex(admin => admin.user === userToEdit);

    if (adminIndex !== -1) {
        adminUsers[adminIndex].pass = newPass.trim();
        setStorage('adminUsers', adminUsers);
        alert(`Contraseña del administrador ${userToEdit} actualizada con éxito.`);
        renderAdminList(); 
    } else {
        alert("Error: Administrador no encontrado.");
    }
}


const deleteAdmin = (userToDelete) => {
    if (userToDelete === SUPER_ADMIN_USER) {
        alert('ERROR: El Administrador Principal no puede ser eliminado.');
        return;
    }
    
    if (!confirm(`¿Está seguro de eliminar al administrador: ${userToDelete}?`)) {
        return;
    }
    
    let adminUsers = getStorage('adminUsers');
    adminUsers = adminUsers.filter(admin => admin.user !== userToDelete);
    setStorage('adminUsers', adminUsers);
    
    alert(`Administrador ${userToDelete} eliminado.`);
    renderAdminList();
}

const renderAdminList = () => {
    const adminUsers = getStorage('adminUsers');
    const tbody = document.getElementById('admin-list-table')?.querySelector('tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    adminUsers.forEach(admin => {
        const row = tbody.insertRow();
        row.insertCell().textContent = admin.user;
        
        const rolCell = row.insertCell();
        rolCell.textContent = admin.rol === 'superAdmin' ? 'Principal (SuperAdmin) 👑' : 'Estándar';
        
        const actionsCell = row.insertCell();
        
        if (admin.rol !== 'superAdmin') {
            actionsCell.innerHTML = `
                <button class="btn btn-admin-edit" onclick="editAdminPassword('${admin.user}')">Editar Contraseña ✏️</button>
                <button class="btn btn-delete" onclick="deleteAdmin('${admin.user}')">Eliminar</button>
            `;
        } else {
             actionsCell.textContent = 'Acceso Total (No editable)';
             actionsCell.style.color = 'var(--color-yellow)';
        }
    });
}


// --- CÁLCULO DE HORAS TRABAJADAS Y NOVEDADES (REPORTE DIARIO DETALLADO) ---

const getFormattedTime = (ms) => {
    const totalMinutes = Math.floor(ms / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const calculateAndRenderReport = () => {
    const start = document.getElementById('report-start-date').value;
    const end = document.getElementById('report-end-date').value;

    if (!start || !end) {
        alert('Por favor, seleccione un rango de fechas válido.');
        return;
    }

    const employees = getStorage('employees');
    const records = getStorage('timeRecords');
    const novedades = getStorage('novedades');
    const reportData = [];

    // 1. Pre-procesar Novedades: Crear un mapa (EmpleadoId -> Fecha -> Novedad)
    const novedadMap = {}; // { EMP001: { "2023-10-15": "INCAPACIDAD", ... } }
    novedades.forEach(nov => {
        let currentDate = new Date(nov.inicio + 'T00:00:00');
        const endDay = new Date(nov.fin + 'T00:00:00');

        while (currentDate <= endDay) {
            const dateKey = currentDate.toISOString().split('T')[0];
            
            if (!novedadMap[nov.empleadoId]) {
                novedadMap[nov.empleadoId] = {};
            }
            // Almacenar el tipo de novedad en el mapa del día
            novedadMap[nov.empleadoId][dateKey] = nov.tipo; 

            // Avanzar al siguiente día
            currentDate.setDate(currentDate.getDate() + 1);
        }
    });

    // 2. Iterar por empleado y por día en el rango de fechas
    employees.forEach(emp => {
        
        let currentDate = new Date(start + 'T00:00:00');
        const endDay = new Date(end + 'T00:00:00');

        while (currentDate <= endDay) {
            const dateKey = currentDate.toISOString().split('T')[0];
            const currentDayNovedad = novedadMap[emp.id]?.[dateKey] || '---'; // '---' si no hay novedad

            // Buscar todos los registros de fichaje para este empleado y este día
            const dayRecords = records
                .filter(r => r.empleadoId === emp.id && r.timestamp.startsWith(dateKey))
                .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

            let entryTime = null;
            let foundFichaje = false;

            dayRecords.forEach(record => {
                const recordTime = new Date(record.timestamp);
                
                if (record.tipo === 'entrada') {
                    entryTime = recordTime;
                } else if (record.tipo === 'salida' && entryTime) {
                    
                    foundFichaje = true;
                    const exitTime = recordTime;
                    const durationMs = exitTime.getTime() - entryTime.getTime();
                    
                    let salidaDisplay = exitTime.toLocaleTimeString('es-ES');
                    
                    // Caso 1: Fichaje completo (Entrada y Salida)
                    reportData.push({
                        fecha: dateKey, 
                        id: emp.id,
                        nombre: emp.nombre,
                        entrada: entryTime.toLocaleTimeString('es-ES'),
                        salida: salidaDisplay,
                        horas: getFormattedTime(durationMs),
                        novedad: currentDayNovedad
                    });

                    entryTime = null; // Limpiar después de un par completo
                }
            });
            
            // Caso 2: Entrada pendiente (sin salida)
            if (entryTime) {
                foundFichaje = true;
                reportData.push({
                    fecha: dateKey, 
                    id: emp.id,
                    nombre: emp.nombre,
                    entrada: entryTime.toLocaleTimeString('es-ES'),
                    salida: 'PENDIENTE',
                    horas: '00:00',
                    novedad: currentDayNovedad
                });
            }
            
            // Caso 3: No hay fichajes pero hay novedad (Ej: INASISTENCIA, VACACIONES)
            if (!foundFichaje && currentDayNovedad !== '---') {
                 reportData.push({
                    fecha: dateKey, 
                    id: emp.id,
                    nombre: emp.nombre,
                    entrada: '---', // No hay hora de entrada
                    salida: '---', // No hay hora de salida
                    horas: '00:00',
                    novedad: currentDayNovedad
                });
            }
            
            // Caso 4: No hay fichajes ni novedad (Día sin actividad) - Se podría ignorar o registrar como "Sin Fichaje"
            // Por simplicidad y evitar filas vacías, SOLO registramos si hubo fichaje O novedad.

            // Avanzar al siguiente día
            currentDate.setDate(currentDate.getDate() + 1);
        }
    });

    // 3. Ordenar la data final por fecha y luego por ID para el reporte
    reportData.sort((a, b) => {
        if (a.fecha < b.fecha) return -1;
        if (a.fecha > b.fecha) return 1;
        if (a.id < b.id) return -1;
        if (a.id > b.id) return 1;
        // Asumiendo que si hay múltiples registros el mismo día, la entrada va primero
        if (a.entrada === 'PENDIENTE' || a.entrada === '---') return 1; 
        if (b.entrada === 'PENDIENTE' || b.entrada === '---') return -1;
        return 0;
    });

    renderReportTable(reportData);
}


const renderReportTable = (reportData) => {
    const table = document.getElementById('report-table');
    const tbody = table?.querySelector('tbody');
    const theadRow = table?.querySelector('thead tr');
    const resultadosDiv = document.getElementById('reporte-resultados');
    
    if (!tbody || !resultadosDiv || !theadRow) return;

    // Asegurar que el encabezado esté correcto (aunque ya lo hicimos en index.html)
    theadRow.innerHTML = `
        <th>Fecha</th>
        <th>ID</th>
        <th>Nombre</th>
        <th>Entrada</th>
        <th>Salida</th>
        <th>Horas Diarias (hh:mm)</th>
        <th>Novedad Registrada</th>
    `;
    
    tbody.innerHTML = '';
    
    if (reportData.length === 0) {
        resultadosDiv.style.display = 'none';
        return;
    }

    reportData.forEach(item => {
        const row = tbody.insertRow();
        row.insertCell().textContent = item.fecha;
        row.insertCell().textContent = item.id;
        row.insertCell().textContent = item.nombre;
        
        // Celda de Entrada
        row.insertCell().textContent = item.entrada;

        // Celda de Salida
        row.insertCell().textContent = item.salida;
        
        // Celda de Horas
        row.insertCell().textContent = item.horas;

        // Celda de Novedad (Resaltada si es diferente de '---')
        const novedadCell = row.insertCell();
        novedadCell.textContent = item.novedad;
        if (item.novedad !== '---') {
             novedadCell.style.backgroundColor = 'var(--color-yellow)';
             novedadCell.style.fontWeight = 'bold';
        }
    });
    
    resultadosDiv.style.display = 'block';
}


// ------------------------------------------------------------------------------------
// 4. Función de Exportación a Excel (ACTUALIZADA con título, fecha y estilos)
// ------------------------------------------------------------------------------------

const exportToExcel = () => {
    const table = document.getElementById('report-table');
    if (!table || table.querySelector('tbody').rows.length === 0) {
        alert('No hay datos en el reporte para exportar. Calcule el reporte detallado primero. 🧐');
        return;
    }
    
    const startDate = document.getElementById('report-start-date').value;
    const endDate = document.getElementById('report-end-date').value;
    const reportDateRange = `${startDate} al ${endDate}`;
    
    // Clonar la tabla para manipularla sin afectar la vista del DOM
    const tableClone = table.cloneNode(true);

    // 1. Limpiar estilos específicos del DOM que no son útiles en Excel
    tableClone.querySelectorAll('td').forEach(td => {
        td.style.backgroundColor = '';
        td.style.fontWeight = '';
    });
    
    // 2. Crear el encabezado del reporte (Título y Fechas)
    const title = 'REPORTE DE HORARIOS Y NOVEDADES';
    const dateLine = `Período del Reporte: ${reportDateRange}`;
    const dateToday = `Fecha de Generación: ${new Date().toLocaleDateString('es-ES')}`;
    
    // Encabezado usando tags <H1> y <P> que Excel puede interpretar como texto simple
    let headerHTML = `
        <style>
            .excel-title { 
                font-size: 24pt; 
                font-weight: bold; 
                text-align: center; 
                text-decoration: underline;
            }
            .excel-subtitle { 
                font-size: 14pt; 
                text-align: center; 
                margin: 5px 0;
            }
        </style>
        <div class="excel-title">${title}</div>
        <div class="excel-subtitle">${dateLine}</div>
        <div class="excel-subtitle">${dateToday}</div>
        <br>
    `;

    // 3. Aplicar estilos básicos de cuadrícula y centrado a la tabla
    tableClone.setAttribute('border', '1');
    tableClone.setAttribute('rules', 'all');
    tableClone.setAttribute('cellpadding', '5');
    tableClone.setAttribute('style', 'border-collapse: collapse; width: 100%; text-align: center;');

    // Estilo para el encabezado de la tabla (TH)
    tableClone.querySelector('thead tr').setAttribute('style', 'background-color: #e9ecef; font-weight: bold; text-align: center;');
    
    // 4. Combinar el encabezado y la tabla
    const finalHTML = headerHTML + tableClone.outerHTML;
    
    const filename = `Reporte_Horarios_Novedades_${startDate}_a_${endDate}.xls`;
    
    const downloadLink = document.createElement("a");
    document.body.appendChild(downloadLink);

    // Tipo MIME para exportar a Excel. encodeURIComponent() es crucial para caracteres especiales y estilos.
    downloadLink.href = 'data:application/vnd.ms-excel;charset=utf-8,' + encodeURIComponent(finalHTML);
    downloadLink.download = filename;
    downloadLink.click();
    document.body.removeChild(downloadLink);
}

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    checkLoginStatus(); 

    // Asignación de fechas y horas por defecto
    const today = new Date().toISOString().split('T')[0];
    
    const reportStart = document.getElementById('report-start-date');
    if (reportStart) reportStart.value = today;

    const reportEnd = document.getElementById('report-end-date');
    if (reportEnd) reportEnd.value = today;

    const now = new Date();
    const timeNow = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const manualDate = document.getElementById('manual-date');
    if (manualDate) manualDate.value = today;
    
    const manualTime = document.getElementById('manual-time');
    if (manualTime) manualTime.value = timeNow;
});
