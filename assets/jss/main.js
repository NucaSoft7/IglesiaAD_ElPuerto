// This file can be used for interactive elements, animations, or other JavaScript functionalities
// specific to your sections.
// For now, it's empty, but ready for future additions.

import '@fortawesome/fontawesome-free/js/all.min.js';

console.log("main.js loaded. Ready for interactive features!");

// Get dynamic content area
const dynamicContentArea = document.getElementById('dynamic-content-area');
const mainHeader = document.getElementById('main-header');

// Páginas con su propio archivo .html
const STANDALONE_PAGES = [
    'home', 'nosotros', 'doctrina', 'ministerios', 'eventos-noticias', 'contacto', 'mapa-asientos',
    'aviso-privacidad', 'terminos'
];
// Páginas agrupadas: varias rutas en un solo archivo. Cada una es un <section data-ruta="..."> dentro del archivo.
const PAGE_GROUPS = {
    'recursos': ['recursos', 'medios'],
    'ministerios-generales': ['escuela-dominical', 'missions', 'evangelismo', 'desead', 'multimedia'],
    'ministerios-especificos': ['femenil', 'juventud', 'varones', 'misioneritas', 'exploradores', 'danza', 'adoracion', 'musica']
};
// ruta → archivo que la contiene
const FILE_OF = {};
STANDALONE_PAGES.forEach((id) => { FILE_OF[id] = `${id}.html`; });
Object.entries(PAGE_GROUPS).forEach(([archivo, ids]) => ids.forEach((id) => { FILE_OF[id] = `${archivo}.html`; }));
const VALID_SECTIONS = Object.keys(FILE_OF);
// Para resaltar el menú principal cuando se está en una subpágina
const MINISTRY_PAGES = [...PAGE_GROUPS['ministerios-generales'], ...PAGE_GROUPS['ministerios-especificos']];
const RESOURCE_PAGES = ['mapa-asientos', 'medios'];

// Los archivos se descargan una vez por visita; al cambiar entre ministerios del mismo grupo no se vuelve a pedir
const paginaCache = new Map();
async function obtenerHtml(archivo) {
    if (!paginaCache.has(archivo)) {
        const response = await fetch(archivo);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        paginaCache.set(archivo, await response.text());
    }
    return paginaCache.get(archivo);
}
// Saca solo la sección pedida de un archivo agrupado (el resto ni se inserta, así no se cargan sus imágenes)
function extraerSeccion(html, ruta) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const el = doc.querySelector(`section[data-ruta="${ruta}"]`);
    return el ? el.outerHTML : null;
}

let carouselTimer = null;
async function initEventCarousel() {
    if (carouselTimer) { clearInterval(carouselTimer); carouselTimer = null; }
    const carousel = document.getElementById('event-carousel');
    if (!carousel) return; // esta sección no tiene carrusel
    try {
        const response = await fetch('assets/jss/eventos.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const eventos = await response.json();
        if (!carousel.isConnected) return; // el usuario ya cambió de sección
        carousel.innerHTML = '';
        eventos.forEach((evento, index) => {
            const img = document.createElement('img');
            img.src = evento.imagen;
            img.alt = evento.titulo;
            if (index === 0) img.classList.add('active');
            carousel.appendChild(img);
        });
        const images = carousel.querySelectorAll('img');
        if (images.length < 2) return;
        let current = 0;
        carouselTimer = setInterval(() => {
            images[current].classList.remove('active');
            current = (current + 1) % images.length;
            images[current].classList.add('active');
        }, 6000);
    } catch (error) {
        console.error("Error cargando el carrusel:", error);
    }
}

// ---- Asunto automático del formulario de contacto ----
// Al pulsar un botón que lleva a #contacto desde una página, se recuerda qué botón fue y desde qué sección,
// y al cargar el formulario se rellenan el asunto y el ministerio/área.
const SECTION_TO_AREA = {
    'escuela-dominical': 'escuela-biblica', 'missions': 'misiones', 'evangelismo': 'evangelismo', 'desead': 'desead',
    'multimedia': 'multimedia', 'femenil': 'femenil', 'juventud': 'juventud', 'varones': 'varones',
    'misioneritas': 'misioneritas', 'exploradores': 'exploradores', 'danza': 'danza', 'adoracion': 'adoracion',
    'musica': 'musica', 'mapa-asientos': 'asientos'
};
const quitarAcentos = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const limpiarTexto = (t) => (t || '').replace(/\s+/g, ' ').trim();

document.addEventListener('click', (e) => {
    const link = e.target.closest ? e.target.closest('a[href="#contacto"]') : null;
    if (!link) return;
    if (!link.closest('#dynamic-content-area')) {
        sessionStorage.removeItem('contacto_intent'); // menú o pie de página: sin asunto
        return;
    }
    const origen = window.location.hash.substring(1) || 'home';
    const boton = limpiarTexto(link.dataset.asunto || link.textContent);
    const titulo = limpiarTexto(dynamicContentArea.querySelector('section h2')?.textContent);
    // Si el botón ya menciona el ministerio, basta con el texto del botón; si no, se antepone el título de la página
    const asunto = (titulo && !quitarAcentos(boton).includes(quitarAcentos(titulo)) && !link.dataset.asunto)
        ? `${titulo}: ${boton}` : boton;
    try {
        sessionStorage.setItem('contacto_intent', JSON.stringify({ asunto, boton, origen }));
    } catch (_) { /* sessionStorage no disponible */ }
});

function prefillContactForm() {
    const form = document.getElementById('formulario-contacto');
    if (!form) return;
    let intent = null;
    try {
        intent = JSON.parse(sessionStorage.getItem('contacto_intent') || 'null');
        sessionStorage.removeItem('contacto_intent'); // se usa una sola vez
    } catch (_) { }
    if (!intent) return;
    const subject = form.querySelector('[name="subject"]');
    if (subject) subject.value = intent.asunto;
    const area = form.querySelector('[name="ministerio"]');
    if (area && SECTION_TO_AREA[intent.origen]) area.value = SECTION_TO_AREA[intent.origen];
    const origen = form.querySelector('[name="origen"]');
    if (origen) origen.value = intent.origen;
    const boton = form.querySelector('[name="boton"]');
    if (boton) boton.value = intent.boton;
}

/**
 * Loads content for a given section ID into the dynamic content area.
 * @param {string} sectionId - The ID of the section to load (e.g., 'home', 'nosotros').
 */
async function loadSection(sectionId) {
    if (sectionId === 'empty-seats') sectionId = 'mapa-asientos'; // enlaces antiguos
    if (!VALID_SECTIONS.includes(sectionId)) {
        console.warn(`Attempted to load invalid section: ${sectionId}. Loading home instead.`);
        sectionId = 'home';
    }

    try {
        const archivo = FILE_OF[sectionId];
        let content = await obtenerHtml(archivo);
        if (Object.keys(PAGE_GROUPS).some((g) => archivo === `${g}.html`)) {
            content = extraerSeccion(content, sectionId);
            if (!content) throw new Error(`No se encontró la sección "${sectionId}" en ${archivo}`);
        }
        if (typeof destroyAuditorio === 'function') destroyAuditorio(); // cierra escuchas de Firebase de la página anterior
        dynamicContentArea.innerHTML = content;

        // NUEVA LÓGICA DE INTEGRACIÓN:
        if (sectionId === 'mapa-asientos') {
            // Esperamos un milisegundo para asegurar que el DOM se procesó
            setTimeout(() => {
                if (typeof initAuditorio === 'function') {
                    initAuditorio();
                } else {
                    console.error("La función initAuditorio no se encuentra. Revisa auditorio.js")
                }
            }, 100);
        }
        /*/ ... resto del código ...
        // Dentro de loadSection, después de dynamicContentArea.innerHTML = content;
        if (sectionId === 'mapa-asientos') {
            // Verificamos si la función existe en auditorio.js antes de llamarla
            if (typeof initMapaAsientos === 'function') {
                initMapaAsientos();
            }
        } */

        // Scroll to the top of the loaded content, accounting for sticky header
        const headerHeight = mainHeader ? mainHeader.offsetHeight : 0;
        window.scrollTo({
            top: dynamicContentArea.offsetTop - headerHeight - 20, // 20px extra padding
            behavior: 'smooth'
        });

        // Update active class for navigation links
        document.querySelectorAll('#main-nav ul li a').forEach(link => {
            link.classList.remove('active');
            // Resalta la sección principal aunque se esté en una subpágina
            const navSection = MINISTRY_PAGES.includes(sectionId) ? 'ministerios'
                : RESOURCE_PAGES.includes(sectionId) ? 'recursos' : sectionId;
            if (link.getAttribute('href') === `#${navSection}`) {
                link.classList.add('active');
            }
        });

        if (sectionId === 'contacto') prefillContactForm();

        // Cargar el carrusel de eventos (solo si la sección lo tiene)
        initEventCarousel();

        // Initialize FAQ accordion functionality for newly loaded content
        initFaqAccordion();

    } catch (error) {
        console.error(`Failed to load section ${sectionId}:`, error);
        dynamicContentArea.innerHTML = `<section class="error-section"><h2>Error al cargar la sección</h2><p>No pudimos cargar el contenido de esta página. Por favor, intente de nuevo más tarde o navegue a la <a href="#home">página de inicio</a>.</p></section>`;
    } finally {
        // Close mobile nav if open after clicking a link
        const mainNav = document.getElementById('main-nav');
        const navToggle = document.getElementById('nav-toggle');
        if (mainNav.classList.contains('active')) {
            mainNav.classList.remove('active');
            navToggle.classList.remove('active');
            document.body.classList.remove('nav-open'); // Remove body scroll lock
        }
    }
}
/**
 * Initializes FAQ accordion functionality.
 */
function initFaqAccordion() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    faqQuestions.forEach(question => {
        question.removeEventListener('click', toggleFaqAnswer); // Prevent duplicate listeners
        question.addEventListener('click', toggleFaqAnswer);
    });
}

/**
 * Toggles the visibility of the FAQ answer.
 * @param {Event} event - The click event.
 */
function toggleFaqAnswer(event) {
    const question = event.currentTarget;
    const answer = question.nextElementSibling; // The .faq-answer div
    const icon = question.querySelector('i'); // The icon inside the question

    // Close other open FAQ items within the same accordion
    const parentAccordion = question.closest('.faq-accordion');
    if (parentAccordion) {
        parentAccordion.querySelectorAll('.faq-question.active').forEach(activeQuestion => {
            if (activeQuestion !== question) { // Don't close the current one if it's already active
                activeQuestion.classList.remove('active');
                activeQuestion.nextElementSibling.classList.remove('active');
                activeQuestion.querySelector('i').style.transform = 'rotate(0deg)';
            }
        });
    }

    // Toggle current FAQ item
    question.classList.toggle('active');
    answer.classList.toggle('active');

    if (question.classList.contains('active')) {
        icon.style.transform = 'rotate(180deg)';
    } else {
        icon.style.transform = 'rotate(0deg)';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const currentYearSpan = document.getElementById('current-year');
    if (currentYearSpan) {
        currentYearSpan.textContent = new Date().getFullYear();
    }

    // Load initial section based on URL hash or default to 'home'
    const initialSection = window.location.hash ? window.location.hash.substring(1) : 'home';
    loadSection(initialSection);

    // Listen for hash changes to load new sections
    window.addEventListener('hashchange', () => {
        const newSection = window.location.hash.substring(1);
        loadSection(newSection);
    });

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            // Check if the target is a dynamically loaded section
            const targetId = this.getAttribute('href').substring(1);

            // Enlaces vacíos (href="#"): no hacer nada en vez de lanzar un error
            if (targetId === '') {
                e.preventDefault();
                return;
            }

            if (VALID_SECTIONS.includes(targetId)) {
                e.preventDefault(); // Prevent default only if it's a dynamic section
                loadSection(targetId);
            } else {
                // For non-dynamic anchors (e.g., within the same loaded section), allow default smooth scroll
                const targetElement = document.querySelector(this.getAttribute('href'));
                if (targetElement) {
                    e.preventDefault(); // Prevent default link behavior if it's an internal anchor
                    const header = document.getElementById('main-header');
                    const headerHeight = header ? header.offsetHeight : 0;
                    window.scrollTo({
                        top: targetElement.offsetTop - headerHeight - 20,
                        behavior: 'smooth'
                    });
                }
            }

            // Close mobile nav if open after clicking a link
            const mainNav = document.getElementById('main-nav');
            const navToggle = document.getElementById('nav-toggle');
            if (mainNav.classList.contains('active')) {
                mainNav.classList.remove('active');
                navToggle.classList.remove('active');
                document.body.classList.remove('nav-open'); // Remove body scroll lock
            }
        });
    });

    // Sticky header
    if (mainHeader) {
        let headerOffset = mainHeader.offsetTop;

        const stickyHeader = () => {
            if (window.scrollY > headerOffset) {
                mainHeader.classList.add('sticky');
            } else {
                mainHeader.classList.remove('sticky');
            }
        };

        window.addEventListener('scroll', stickyHeader);
    }

    // Mobile Navigation Toggle
    const navToggle = document.getElementById('nav-toggle');
    const mainNav = document.getElementById('main-nav');

    if (navToggle && mainNav) {
        navToggle.addEventListener('click', () => {
            mainNav.classList.toggle('active');
            navToggle.classList.toggle('active');
            document.body.classList.toggle('nav-open'); // Add/remove class to body to disable scroll
        });
    }

});
