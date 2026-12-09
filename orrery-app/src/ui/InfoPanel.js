import { dateFromJd } from '../astro/ephemeris.js';

const fmt = (n, digits) => n.toLocaleString('es', { minimumFractionDigits: digits, maximumFractionDigits: digits });

// Panel de información del cuerpo seleccionado.
export class InfoPanel {
  constructor(container) {
    this.el = document.createElement('aside');
    this.el.className = 'info-panel';
    this.el.hidden = true;
    container.appendChild(this.el);
  }

  show(info) {
    const rows = [];
    const has = (v) => v !== undefined && v !== null && v !== '';
    const add = (label, value) => { if (has(value)) rows.push([label, value]); };

    add('Distancia al Sol', has(info.distSunAu) ? `${fmt(info.distSunAu, 3)} UA` : undefined);
    add('Distancia a la Tierra', has(info.distEarthAu) ? `${fmt(info.distEarthAu, 3)} UA` : undefined);
    add('Semieje mayor (a)', has(info.a) ? `${fmt(info.a, 3)} UA` : undefined);
    add('Excentricidad (e)', has(info.e) ? fmt(info.e, 4) : undefined);
    add('Inclinación (i)', has(info.i) ? `${fmt(info.i, 2)}°` : undefined);
    if (has(info.periodDays)) {
      const dias = `${fmt(info.periodDays, 1)} días`;
      add('Período', info.periodDays > 365 ? `${dias} (${fmt(info.periodDays / 365.25, 2)} años)` : dias);
    }
    if (has(info.diameterKm)) {
      const km = info.diameterKm >= 10 ? Math.round(info.diameterKm).toLocaleString('es') : fmt(info.diameterKm, 2);
      add('Diámetro', `${info.diameterEstimated ? '≈ ' : ''}${km} km${info.diameterEstimated ? ' (estimado por H)' : ''}`);
    }
    add('Magnitud absoluta (H)', has(info.H) ? fmt(info.H, 2) : undefined);
    if (info.pha !== undefined) add('Potencialmente peligroso', info.pha ? 'Sí' : 'No');
    if (has(info.epochJd)) {
      add('Elementos para', dateFromJd(info.epochJd).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }));
    }

    this.el.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = info.nombreEs || info.name;
    const dl = document.createElement('dl');
    for (const [label, value] of rows) {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      dl.append(dt, dd);
    }
    this.el.append(title, dl);
    if (info.source) {
      const src = document.createElement('p');
      src.className = 'info-source';
      src.textContent = `Fuente: ${info.source}`;
      this.el.appendChild(src);
    }
    this.el.hidden = false;
  }

  hide() {
    this.el.hidden = true;
  }
}
