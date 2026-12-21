// Aviso por correo vía Google Apps Script (ver apps-script/Code.gs).
// Se llama DESPUÉS de guardar en Firebase. Es "dispara y olvida": si falla, la persona no se entera
// y el mensaje/reserva ya quedó guardado (y visible en el panel de administración).
import { NOTIFICACIONES_URL, NOTIFICACIONES_TOKEN } from "./firebase-config.js";

export function notificarCorreo(tipo, id, datos, formulario) {
    if (!NOTIFICACIONES_URL || !NOTIFICACIONES_TOKEN) return; // sin configurar: no hace nada
    try {
        // Solo valores simples (se descartan marcas de tiempo del servidor y objetos)
        const limpio = {};
        Object.entries(datos || {}).forEach(([k, v]) => { if (["string", "number", "boolean"].includes(typeof v)) limpio[k] = v; });
        fetch(NOTIFICACIONES_URL, {
            method: "POST",
            mode: "no-cors",                                   // Apps Script no devuelve cabeceras CORS; no necesitamos leer la respuesta
            headers: { "Content-Type": "text/plain;charset=utf-8" }, // "simple request": evita el preflight que Apps Script rechaza
            body: JSON.stringify({ token: NOTIFICACIONES_TOKEN, tipo, id, formulario, datos: limpio }),
            keepalive: true,
        }).catch(() => { });
    } catch (_) { /* nunca debe romper el envío del formulario */ }
}
