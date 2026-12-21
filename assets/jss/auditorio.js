// Reservas de asientos con Firebase Realtime Database
// Estructura:
//   servicios/<id>            { nombre, fecha (YYYY-MM-DD), hora, filas, columnas, activo }  (lectura pública)
//   asientos/<servicio>/<A1>  true  → asiento ocupado                                        (lectura pública)
//   reservas/<servicio>/<id>  datos de la persona (solo el administrador puede listarlas)
// La reserva y los asientos se guardan en UNA sola escritura atómica: si alguien tomó un asiento
// antes, Firebase rechaza todo y no quedan reservas a medias.

const MAX_ASIENTOS_POR_RESERVA = 6;
let _auditorioCierres = [];

function destroyAuditorio() {
    _auditorioCierres.forEach(fn => { try { fn(); } catch (_) { } });
    _auditorioCierres = [];
}

function initAuditorio() {
    destroyAuditorio();
    const auditorium = document.getElementById('auditorium');
    if (!auditorium) return;

    const $ = (id) => document.getElementById(id);
    const selServicio = $('res-servicio'), info = $('res-info'), status = $('res-status');
    const listaSel = $('res-seleccion'), btnConfirmar = $('res-confirmar');
    const formReserva = $('formulario-reserva'), formConsulta = $('formulario-consulta');
    const resultado = $('res-resultado'), resultadoConsulta = $('res-consulta-resultado');

    const fb = window.fb;
    if (!fb) {
        selServicio.innerHTML = '<option value="">No disponible</option>';
        info.textContent = 'No se pudo conectar con el servidor de reservas. Recarga la página.';
        return;
    }

    let servicios = {};            // todos los servicios publicados
    let servicioId = '';
    let ocupados = new Set();
    const seleccion = new Set();
    let cierreAsientos = null;

    const letra = (i) => String.fromCharCode(65 + i);
    const mostrar = (el, texto, ok) => { el.textContent = texto; el.className = 'form-status ' + (ok ? 'ok' : 'error'); };
    const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const fechaLarga = (f) => { try { return new Date(f + 'T12:00:00').toLocaleDateString('es-DO', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (_) { return f; } };
    const servicioActual = () => servicios[servicioId];

    // --- Servicios disponibles (en vivo) ---
    const cierreServicios = fb.onValue(fb.ref(fb.db, 'servicios'), (snap) => {
        servicios = {};
        const lista = [];
        snap.forEach((hijo) => {
            const v = hijo.val();
            if (v && v.activo === true && v.fecha >= hoy()) { servicios[hijo.key] = v; lista.push([hijo.key, v]); }
        });
        lista.sort((a, b) => (a[1].fecha + (a[1].hora || '')).localeCompare(b[1].fecha + (b[1].hora || '')));
        const previo = servicioId;
        selServicio.innerHTML = lista.length
            ? lista.map(([id, v]) => `<option value="${id}"></option>`).join('')
            : '<option value="">No hay servicios habilitados por ahora</option>';
        [...selServicio.options].forEach((op, i) => { if (lista[i]) op.textContent = `${lista[i][1].nombre} — ${fechaLarga(lista[i][1].fecha)}${lista[i][1].hora ? ', ' + lista[i][1].hora : ''}`; });
        servicioId = servicios[previo] ? previo : (lista[0] ? lista[0][0] : '');
        selServicio.value = servicioId;
        info.textContent = lista.length ? '' : 'Cuando se habilite un culto para reservas aparecerá aquí.';
        cambiarServicio();
    }, (err) => { console.error(err); info.textContent = 'No se pudieron cargar los servicios. Intenta de nuevo más tarde.'; selServicio.innerHTML = '<option value="">No disponible</option>'; });
    _auditorioCierres.push(cierreServicios);

    function cambiarServicio() {
        if (cierreAsientos) { cierreAsientos(); cierreAsientos = null; }
        seleccion.clear(); ocupados = new Set();
        resultado.hidden = true;
        const sv = servicioActual();
        if (!sv) { dibujar(); actualizarSeleccion(); return; }
        cierreAsientos = fb.onValue(fb.ref(fb.db, 'asientos/' + servicioId), (snap) => {
            ocupados = new Set();
            snap.forEach((h) => { if (h.val() === true) ocupados.add(h.key); });
            // si alguien se llevó un asiento que yo había marcado, se quita de mi selección
            const perdidos = [...seleccion].filter(s => ocupados.has(s));
            perdidos.forEach(s => seleccion.delete(s));
            if (perdidos.length) mostrar(status, `El asiento ${perdidos.join(', ')} acaba de ser reservado por otra persona.`, false);
            dibujar(); actualizarSeleccion();
        }, (err) => { console.error(err); mostrar(status, 'No se pudo leer la disponibilidad.', false); });
        _auditorioCierres.push(() => { if (cierreAsientos) cierreAsientos(); });
    }

    // --- Dibujo del mapa ---
    function dibujar() {
        const sv = servicioActual();
        auditorium.innerHTML = '';
        if (!sv) { $('occupiedCount').textContent = '0'; $('availableCount').textContent = '0'; return; }
        const filas = Math.min(Number(sv.filas) || 10, 26), cols = Math.min(Number(sv.columnas) || 10, 30);
        auditorium.style.display = 'grid';
        auditorium.style.gridTemplateColumns = `auto repeat(${cols}, var(--seat-size, 32px))`;
        auditorium.style.gap = '5px';
        auditorium.appendChild(document.createElement('span'));
        for (let j = 1; j <= cols; j++) { const h = document.createElement('span'); h.className = 'seat-head'; h.textContent = j; auditorium.appendChild(h); }
        let total = 0, ocup = 0;
        for (let i = 0; i < filas; i++) {
            const lab = document.createElement('span'); lab.className = 'seat-head'; lab.textContent = letra(i); auditorium.appendChild(lab);
            for (let j = 1; j <= cols; j++) {
                const id = letra(i) + j; total++;
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'seat'; b.dataset.seat = id;
                const ocupado = ocupados.has(id); if (ocupado) ocup++;
                if (ocupado) { b.classList.add('occupied'); b.disabled = true; b.textContent = '✕'; b.setAttribute('aria-label', `Fila ${letra(i)}, asiento ${j}, ocupado`); }
                else {
                    const sel = seleccion.has(id);
                    if (sel) b.classList.add('selected');
                    b.textContent = sel ? '✓' : id;
                    b.setAttribute('aria-pressed', sel ? 'true' : 'false');
                    b.setAttribute('aria-label', `Fila ${letra(i)}, asiento ${j}, ${sel ? 'seleccionado' : 'disponible'}`);
                    b.onclick = () => alternar(id);
                }
                auditorium.appendChild(b);
            }
        }
        $('occupiedCount').textContent = ocup; $('availableCount').textContent = total - ocup;
    }

    function alternar(id) {
        if (seleccion.has(id)) seleccion.delete(id);
        else if (seleccion.size >= MAX_ASIENTOS_POR_RESERVA) { mostrar(status, `Máximo ${MAX_ASIENTOS_POR_RESERVA} asientos por reserva.`, false); return; }
        else seleccion.add(id);
        status.textContent = ''; status.className = 'form-status';
        dibujar(); actualizarSeleccion();
    }

    function actualizarSeleccion() {
        const lista = [...seleccion].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        listaSel.textContent = lista.length ? `Asientos seleccionados (${lista.length}): ${lista.join(', ')}` : 'Aún no has elegido asientos.';
        btnConfirmar.disabled = lista.length === 0;
    }

    selServicio.onchange = () => { servicioId = selServicio.value; cambiarServicio(); };

    // --- Confirmar reserva (escritura atómica) ---
    formReserva.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(formReserva);
        if (fd.get('website')) return;                       // trampa anti-spam
        const sv = servicioActual();
        const nombre = (fd.get('nombre') || '').trim(), telefono = (fd.get('telefono') || '').trim(), email = (fd.get('email') || '').trim();
        if (!sv) { mostrar(status, 'Selecciona un servicio disponible.', false); return; }
        if (!seleccion.size) { mostrar(status, 'Elige al menos un asiento.', false); return; }
        if (!nombre || !telefono) { mostrar(status, 'Escribe tu nombre y tu teléfono.', false); return; }
        if (telefono.replace(/\D/g, '').length < 7) { mostrar(status, 'El teléfono no parece válido.', false); return; }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { mostrar(status, 'El correo no es válido.', false); return; }
        if (!fd.get('consentimiento')) { mostrar(status, 'Marca la casilla de aceptación para continuar.', false); return; }
        try { if (Date.now() - Number(localStorage.getItem('ultimaReserva') || 0) < 20000) { mostrar(status, 'Espera unos segundos antes de hacer otra reserva.', false); return; } } catch (_) { }

        const lista = [...seleccion].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        const id = fb.push(fb.ref(fb.db, 'reservas/' + servicioId)).key;
        const datos = {
            nombre, telefono, asientos: lista.join(','), cantidad: lista.length,
            servicio: servicioId, servicioNombre: sv.nombre, servicioFecha: sv.fecha,
            consentimiento: 'aceptado', estado: 'confirmada', fecha: new Date().toISOString(), timestamp: fb.serverTimestamp()
        };
        if (sv.hora) datos.servicioHora = sv.hora;
        if (email) datos.email = email;
        const cambios = {};
        cambios[`reservas/${servicioId}/${id}`] = datos;
        lista.forEach(s => { cambios[`asientos/${servicioId}/${s}`] = true; });

        btnConfirmar.disabled = true; const textoBtn = btnConfirmar.textContent; btnConfirmar.textContent = 'Reservando...';
        mostrar(status, '', true);
        try {
            await fb.update(fb.ref(fb.db), cambios);
            if (window.notificarCorreo) window.notificarCorreo('reserva', id, datos);
            try { localStorage.setItem('ultimaReserva', String(Date.now())); localStorage.setItem('ultimoCodigo', id); } catch (_) { }
            seleccion.clear(); formReserva.reset(); actualizarSeleccion(); dibujar();
            mostrarTarjeta(resultado, { ...datos, codigo: id }, '¡Reserva confirmada!');
            mostrar(status, '', true);
            resultado.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (err) {
            console.error(err);
            mostrar(status, 'No se pudo completar la reserva: es posible que alguno de los asientos ya haya sido tomado. El mapa se actualizó; elige otros e intenta de nuevo.', false);
            seleccion.clear(); actualizarSeleccion(); dibujar();
        } finally { btnConfirmar.textContent = textoBtn; btnConfirmar.disabled = seleccion.size === 0; }
    };

    function mostrarTarjeta(el, r, titulo) {
        el.innerHTML = '';
        const h = document.createElement('h4'); h.textContent = titulo; el.appendChild(h);
        const linea = (k, v) => { const p = document.createElement('p'); const b = document.createElement('strong'); b.textContent = k + ': '; p.appendChild(b); p.appendChild(document.createTextNode(v)); el.appendChild(p); };
        linea('Servicio', `${r.servicioNombre || ''} — ${fechaLarga(r.servicioFecha)}${r.servicioHora ? ', ' + r.servicioHora : ''}`);
        linea('Asientos', String(r.asientos).replace(/,/g, ', '));
        linea('A nombre de', r.nombre);
        if (r.estado) linea('Estado', r.estado);
        if (r.codigo) {
            const p = document.createElement('p'); p.className = 'res-codigo';
            const b = document.createElement('strong'); b.textContent = 'Código: '; const c = document.createElement('code'); c.textContent = r.codigo;
            const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn secondary-btn res-copiar'; btn.textContent = 'Copiar código';
            btn.onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(r.codigo) : Promise.reject()).then(() => { btn.textContent = '¡Copiado!'; }).catch(() => { btn.textContent = 'Selecciona y copia el código'; }); };
            p.append(b, c, btn); el.appendChild(p);
            const n = document.createElement('p'); n.className = 'res-nota'; n.textContent = 'Guarda este código: lo necesitas para consultar o cancelar tu reserva.'; el.appendChild(n);
        }
        el.hidden = false;
    }

    // --- Consultar reserva por código ---
    try { const ultimo = localStorage.getItem('ultimoCodigo'); if (ultimo) $('res-codigo').value = ultimo; } catch (_) { }
    formConsulta.onsubmit = async (e) => {
        e.preventDefault();
        const codigo = $('res-codigo').value.trim();
        resultadoConsulta.hidden = true;
        if (!servicioId) { resultadoConsulta.textContent = 'Primero selecciona el servicio arriba.'; resultadoConsulta.hidden = false; return; }
        if (!/^[-\w]{10,40}$/.test(codigo)) { resultadoConsulta.textContent = 'El código no es válido.'; resultadoConsulta.hidden = false; return; }
        try {
            const snap = await fb.get(fb.ref(fb.db, `reservas/${servicioId}/${codigo}`));
            if (!snap.exists()) { resultadoConsulta.textContent = 'No encontramos una reserva con ese código para este servicio.'; resultadoConsulta.hidden = false; return; }
            mostrarTarjeta(resultadoConsulta, snap.val(), 'Tu reserva');
        } catch (err) { console.error(err); resultadoConsulta.textContent = 'No se pudo consultar. Intenta de nuevo.'; resultadoConsulta.hidden = false; }
    };

    actualizarSeleccion();
}
