// Plantilla de configuración. Copia este archivo como firebase-config.js y rellena tus valores
// (Consola de Firebase → Configuración del proyecto → Tus apps → Configuración del SDK).
export const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_PROYECTO.firebaseapp.com",
    databaseURL: "https://TU_PROYECTO-default-rtdb.firebaseio.com",
    projectId: "TU_PROYECTO",
    storageBucket: "TU_PROYECTO.firebasestorage.app",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:xxxxxxxxxxxxxxxx"
};
export const APP_CHECK_SITE_KEY = ""; // clave de sitio reCAPTCHA v3 (opcional pero recomendada)
export const NOTIFICACIONES_URL = "";   // URL /exec de Google Apps Script (avisos por correo)
export const NOTIFICACIONES_TOKEN = ""; // debe coincidir con la propiedad TOKEN del script
