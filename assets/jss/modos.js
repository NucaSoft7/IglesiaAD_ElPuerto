// Botón de modo claro / oscuro
(function () {
    var boton = document.getElementById('theme-toggle');
    var raiz = document.documentElement;
    function actualizar() {
        var oscuro = raiz.getAttribute('data-theme') === 'dark';
        var texto = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
        boton.setAttribute('aria-label', texto);
        boton.setAttribute('title', texto);
        boton.setAttribute('aria-pressed', oscuro ? 'true' : 'false');
    }
    boton.addEventListener('click', function () {
        var nuevo = raiz.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        raiz.setAttribute('data-theme', nuevo);
        try { localStorage.setItem('tema', nuevo); } catch (e) { }
        actualizar();
    });
    actualizar();
})();