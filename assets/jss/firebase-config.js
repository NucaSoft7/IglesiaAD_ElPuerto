// Configuración de Firebase del sitio. Es el ÚNICO lugar donde viven estos valores.
//
// OJO: estos valores NO son contraseñas. Firebase está diseñado para que vayan en el navegador, y cualquier
// persona puede verlos al abrir el sitio. Lo que realmente protege tus datos es:
//   1) las reglas de la base de datos (database.rules.json),
//   2) App Check (APP_CHECK_SITE_KEY, más abajo) y
//   3) restringir la clave de API a tus dominios (ver README, sección "Seguridad").
// Las contraseñas de verdad (correo SMTP) NUNCA están aquí: viven en Secret Manager (functions/).
//
// Para cambiar de proyecto, copia firebase-config.example.js y rellénalo.

export const firebaseConfig = {
    apiKey: "AIzaSyC9FJeG8zvS5vfE1IQJqqJ5k0XYua4MP60",
    authDomain: "iglesia-web-af46b.firebaseapp.com",
    databaseURL: "https://iglesia-web-af46b-default-rtdb.firebaseio.com",
    projectId: "iglesia-web-af46b",
    storageBucket: "iglesia-web-af46b.firebasestorage.app",
    messagingSenderId: "146671260938",
    appId: "1:146671260938:web:8ed62022fd1d08c3fe56f3",
    measurementId: "G-4KQERH17LR"
};

// Clave de sitio de reCAPTCHA v3 para App Check (Consola de Firebase → App Check → Aplicaciones web → reCAPTCHA v3).
// Mientras esté vacía, App Check queda desactivado y el sitio funciona igual.
export const APP_CHECK_SITE_KEY = "";

// Avisos por correo (Google Apps Script, ver CONFIGURACION.md sección 4). Mientras estén vacíos no se envían correos.
// OJO: el token se ve en el navegador; solo sirve para descartar peticiones al azar. El límite real de abuso
// (tope por hora, por destinatario, validaciones) está dentro de apps-script/Code.gs.
export const NOTIFICACIONES_URL = "";    // URL de la aplicación web (termina en /exec)
export const NOTIFICACIONES_TOKEN = "";  // el mismo valor que pusiste como propiedad TOKEN en el script
