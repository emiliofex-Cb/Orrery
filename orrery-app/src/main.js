import './styles.css';
import { App } from './App.js';
import { loadData } from './data/loadData.js';

const container = document.getElementById('app');
const loading = document.createElement('div');
loading.className = 'loading';
loading.textContent = 'Cargando efemérides de NASA/JPL…';
container.appendChild(loading);

loadData()
  .then((data) => {
    const app = new App(container, data);
    if (import.meta.env.DEV) window.__orrery = app; // solo desarrollo: depuración y pruebas E2E
    app.start();
    loading.remove();
  })
  .catch((err) => {
    console.error(err);
    loading.textContent = `Error al cargar los datos: ${err.message}`;
  });
