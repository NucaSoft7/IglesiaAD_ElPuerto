// Inicializa Firebase (y App Check si hay clave). Lo importan index.html y admin.html.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app-check.js";
import { firebaseConfig, APP_CHECK_SITE_KEY } from "./firebase-config.js";

export const app = initializeApp(firebaseConfig);

// App Check: demuestra a Firebase que las peticiones vienen de TU sitio y no de un script externo.
// Debe inicializarse antes de usar la base de datos.
export let appCheckActivo = false;
if (APP_CHECK_SITE_KEY) {
    // En desarrollo local se usa un token de depuración (se imprime en la consola del navegador;
    // regístralo en Consola de Firebase → App Check → Administrar tokens de depuración).
    if (["localhost", "127.0.0.1"].includes(location.hostname)) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    try {
        initializeAppCheck(app, { provider: new ReCaptchaV3Provider(APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
        appCheckActivo = true;
    } catch (e) { console.error("No se pudo iniciar App Check:", e); }
} else {
    console.info("App Check desactivado: falta APP_CHECK_SITE_KEY en assets/jss/firebase-config.js");
}
