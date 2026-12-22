// Envío de formularios a Firebase Realtime Database.
// Los formularios se cargan dinámicamente, por eso se usa delegación de eventos.
// Cada envío se guarda en: formularios/<id del formulario>/<id automático>
document.addEventListener("submit", async function (e) {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.hasAttribute("data-custom")) return; // formularios con su propio manejo (reservas)
    e.preventDefault();

    let status = form.querySelector(".form-status");
    if (!status) {
        status = document.createElement("p");
        status.className = "form-status";
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");
        form.appendChild(status);
    }
    const mostrar = (texto, ok) => {
        status.textContent = texto;
        status.className = "form-status " + (ok ? "ok" : "error");
    };

    const fd = new FormData(form);
    // Trampa anti-spam: si el campo oculto tiene contenido, es un robot
    if (fd.get("website")) { form.reset(); mostrar("¡Gracias! Tu mensaje fue enviado.", true); return; }

    const datos = {};
    for (const [clave, valor] of fd.entries()) {
        if (clave === "website" || typeof valor !== "string") continue;
        if (valor.trim() !== "") datos[clave] = valor.trim();
    }
    // Guardar también el texto legible de cada lista desplegable
    form.querySelectorAll("select[name]").forEach(sel => {
        if (sel.value && sel.selectedOptions[0]) datos[sel.name + "_texto"] = sel.selectedOptions[0].textContent.trim();
    });
    if (form.dataset.asunto && !datos.subject) datos.subject = form.dataset.asunto;
    if (form.dataset.ministerio && !datos.ministerio) datos.ministerio = form.dataset.ministerio;

    // Validación
    if (!datos.name || !datos.email) { mostrar("Por favor completa tu nombre y correo electrónico.", false); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email)) { mostrar("El correo electrónico no es válido.", false); return; }
    if (form.querySelector("[name=message][required]") && !datos.message) { mostrar("Por favor escribe tu mensaje.", false); return; }

    if (form.querySelector("[name=consentimiento]") && !datos.consentimiento) { mostrar("Marca la casilla de aceptación para continuar.", false); return; }

    // Límite simple para evitar envíos repetidos
    const claveLimite = "ultimoEnvio:" + (form.id || "formularios");
    try {
        if (Date.now() - Number(localStorage.getItem(claveLimite) || 0) < 20000) {
            mostrar("Espera unos segundos antes de enviar otro mensaje.", false); return;
        }
    } catch (_) { /* localStorage no disponible */ }

    if (!window.push || !window.db) { mostrar("No se pudo conectar con el servidor. Intenta de nuevo en unos segundos.", false); return; }

    datos.formulario = form.id || "formularios";
    datos.pagina = location.hash || "#home";
    datos.estado = "nuevo";
    datos.fecha = new Date().toISOString();
    datos.timestamp = window.serverTimestamp();

    const boton = form.querySelector('button[type="submit"]');
    const textoBoton = boton ? boton.innerHTML : "";
    if (boton) { boton.disabled = true; boton.textContent = "Enviando..."; }
    mostrar("", true);

    try {
        const nuevo = await window.push(window.ref(window.db, "formularios/" + datos.formulario), datos);
        if (window.notificarCorreo) window.notificarCorreo("formulario", nuevo.key, datos, datos.formulario);
        try { localStorage.setItem(claveLimite, String(Date.now())); } catch (_) { }
        form.reset();
        mostrar("¡Gracias! Tu mensaje fue enviado. Te contactaremos pronto.", true);
    } catch (error) {
        console.error(error);
        mostrar("Ocurrió un error al enviar. Intenta de nuevo o contáctanos por WhatsApp.", false);
    } finally {
        if (boton) { boton.disabled = false; boton.innerHTML = textoBoton; }
    }
});