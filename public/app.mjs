import { CAUSES, DAYS, EMPTY_PROFILE, PROFILES, SKILLS } from './profiles.mjs';
import { match, pickTags, validSlot } from './matching.mjs';
import { adminApp } from './admin.mjs';

const root = document.querySelector('#app');
const csv = location.pathname.startsWith('/csv');
const csvTest = location.pathname.startsWith('/csv/prova');

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ENTITIES[char]);
let fieldId = 0;
export function field(label, content) {
  const id = 'field-' + ++fieldId;
  return '<label class="field"><span id="' + id + '">' + esc(label) + '</span>'
    + content.replace(/^<(input|select|textarea)\b/, '$& aria-labelledby="' + id + '"') + '</label>';
}
export function options(items, selected) {
  return items.map(([value, name]) => '<option value="' + esc(value) + '"'
    + (String(value) === String(selected) ? ' selected' : '') + '>' + esc(name) + '</option>').join('');
}
export function chips(name, values, selected) {
  return '<div class="chips">' + values.map(value => '<label class="chip"><input type="checkbox" name="' + esc(name)
    + '" value="' + esc(value) + '"' + (selected.includes(value) ? ' checked' : '') + '> ' + esc(value) + '</label>').join('') + '</div>';
}
export async function api(path, data) {
  const response = await fetch(path, data === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Operazione non riuscita.');
  return result;
}
function hero(title, description) {
  return '<section class="hero"><h1>' + esc(title) + '</h1><p>' + esc(description) + '</p></section>';
}
export function slotRow(slot = { day: 5, start: '09:00', end: '12:00' }) {
  return '<div class="slot">' + field('Giorno', '<select data-day>' + options(DAYS.map((day, index) => [index, day]), slot.day) + '</select>')
    + field('Dalle', '<input data-start type="time" value="' + esc(slot.start) + '" required>')
    + field('Alle', '<input data-end type="time" value="' + esc(slot.end) + '" required>')
    + '<button type="button" class="secondary" data-remove-slot aria-label="Rimuovi fascia">×</button></div>';
}
export function readSlots(container) {
  return [...container.querySelectorAll('.slot')].map(row => ({
    day: Number(row.querySelector('[data-day]').value),
    start: row.querySelector('[data-start]').value, end: row.querySelector('[data-end]').value,
  }));
}
function safeLink(url) {
  return /^(https:\/\/|mailto:|tel:)/i.test(url || '') ? esc(url) : '';
}

function contactLink(contact, csvContact, recipient) {
  const destination = safeLink(contact);
  const link = destination || safeLink(csvContact);
  return link ? '<a class="button secondary" href="' + link + '">Chiedi informazioni</a><small class="muted">'
    + esc(destination ? recipient : 'CSV Terre Estensi') + '</small>' : '';
}

function renderResults(result, catalog) {
  const { csvContact } = catalog;
  const activities = result.activities.map(item => '<article class="card">'
    + (item.status === 'demo' ? '<span class="badge demo">Esempio demo</span>'
      : '<span class="badge">' + (item.confirmed ? 'Compatibile' : 'Da concordare') + '</span>')
    + '<h3>' + esc(item.title) + '</h3><p class="muted">' + esc(item.association.name) + ' · ' + esc(item.location) + '</p>'
    + (item.causes.length ? '<p>Interessi in comune: ' + esc(item.causes.join(', ')) + '</p>' : '')
    + '<ul>' + item.roles.map(role => '<li><strong>' + esc(role.name) + '</strong> — ' + esc(role.description)
      + '<div class="muted">' + esc([...role.times, ...role.notes,
        role.seats === null ? 'Posti da confermare' : role.seats + (role.seats === 1 ? ' posto' : ' posti')
      ].join(' · ')) + '</div>'
      + (role.relevantSkills.length ? '<small>Competenze utili: ' + esc(role.relevantSkills.join(', ')) + '</small>' : '')
      + '</li>').join('') + '</ul>'
    + (item.status === 'demo' ? '<p class="muted">Attività simulata per il prototipo.</p>'
      : '<div class="actions">' + contactLink(item.contact || item.association.contact, csvContact,
        item.contactName || item.association.contactName || item.association.name) + '</div>') + '</article>');
  const associations = result.associations.map(item => {
    const documented = catalog.activities.filter(activity => activity.associationId === item.id && activity.status === 'documented');
    const details = documented.length ? '<details><summary>Attività documentate</summary><ul>'
      + documented.map(activity => '<li>' + esc(activity.title) + (safeLink(activity.source)
        ? ' · <a href="' + safeLink(activity.source) + '">Fonte</a>' : '') + '</li>').join('') + '</ul></details>' : '';
    return '<article class="card"><h3>' + esc(item.name)
    + '</h3><p>' + esc(item.description) + '</p><p class="muted">' + esc(item.city) + ' · ' + item.count
    + (item.count === 1 ? ' attività compatibile' : ' attività compatibili') + '</p>' + details + '<div class="actions">'
    + contactLink(item.contact, csvContact, item.contactName || item.name) + '</div></article>';
  });
  return '<section><h2 id="risultati-titolo" tabindex="-1">Attività per te</h2>'
    + (activities.length ? '<div class="result-grid">' + activities.join('') + '</div>'
      : '<p class="muted">Non ci sono attività praticabili con questa disponibilità.</p>') + '</section>'
    + '<section><h2>Associazioni da conoscere</h2>'
    + (associations.length ? '<div class="result-grid">' + associations.join('') + '</div>'
      : '<p class="muted">Seleziona un interesse per vedere le associazioni affini.</p>') + '</section>';
}

async function orientation() {
  const catalog = await api('/api/catalogo');
  let selected = '';
  let profile = structuredClone(EMPTY_PROFILE);
  let requestVersion = 0;
  let aiApplied = false;
  function show() {
    requestVersion++;
    aiApplied = false;
    root.innerHTML = hero(csvTest ? 'Prova l’orientamento' : 'Trova il tuo modo di fare volontariato',
      'Indica quando puoi esserci e cosa ti interessa. Scopri attività e associazioni a Modena e provincia.')
      + '<div class="layout"><section class="panel"><h2>Il tuo profilo</h2><form id="profilo">'
      + '<fieldset><legend>Quando sei disponibile?</legend>'
      + field('Disponibilità', '<select name="availability">' + options([['fixed','In fasce precise'],['flexible','Flessibile, da concordare'],['none','Al momento nessuna']], profile.availability) + '</select>')
      + '<div id="slot-group"><div id="slots">' + profile.slots.map(slotRow).join('') + '</div>'
      + '<button class="link" data-add-slot type="button">Aggiungi una fascia</button></div>'
      + '<div class="fields">' + field('Ore massime', '<input name="hours" type="number" min="0.5" max="168" step="0.5" required value="' + esc(profile.hours) + '">')
      + field('Periodo', '<select name="period">' + options([['week','A settimana'],['month','Al mese']], profile.period) + '</select>') + '</div></fieldset>'
      + '<fieldset><legend>Quali cause ti interessano?</legend>' + chips('causes', CAUSES, profile.causes) + '</fieldset>'
      + '<fieldset><legend>Cosa sai o vuoi fare?</legend>' + chips('skills', SKILLS, profile.skills)
      + field('Patente di guida', '<select name="licence">' + options([['unknown','Da confermare'],['yes','Sì'],['no','No']], profile.licence) + '</select>')
      + (csvTest || selected ? field('Racconta qualcosa di te', '<textarea name="story" maxlength="1600"'
        + (csvTest ? '' : ' readonly') + '>' + esc(profile.story) + '</textarea>') : '')
      + (csvTest ? '<p class="hint">Per la prova usa dati inventati o privi di informazioni identificative.</p>' : '')
      + (csvTest || selected ? '<div class="actions"><button type="button" class="secondary" id="ai">Suggerisci etichette con l’AI</button></div>' : '')
      + '<p class="notice" id="ai-status" role="status"></p></fieldset>'
      + '<div class="actions"><button type="submit">Mostra i risultati</button>'
      + '<span id="form-error" class="error" role="alert"></span></div></form></section>'
      + '<aside class="panel stack"><h3>Prova un profilo</h3><p class="hint">Carica un esempio e modifica le risposte prima di vedere i risultati.</p>'
      + Object.entries(PROFILES).map(([id, preset]) => '<button class="secondary preset" data-preset="' + id + '" type="button">'
        + esc(preset.name) + '</button>').join('')
      + '<button class="link" data-preset="" type="button">Inizia da zero</button>'
      + (csvTest ? '<a href="/csv">Torna al gestionale</a>' : '')
      + '</aside></div><div class="results" id="results"></div>';
    const form = root.querySelector('form');
    const slots = form.querySelector('#slots');
    const slotGroup = form.querySelector('#slot-group');
    function availabilityChanged() {
      slotGroup.hidden = form.elements.availability.value !== 'fixed';
      for (const input of slotGroup.querySelectorAll('input,select,button')) input.disabled = slotGroup.hidden;
    }
    availabilityChanged();
    form.elements.availability.addEventListener('change', availabilityChanged);
    form.addEventListener('click', event => {
      if (event.target.matches('[data-add-slot]')) {
        slots.insertAdjacentHTML('beforeend', slotRow());
        slots.lastElementChild.querySelector('select').focus();
      }
      if (event.target.matches('[data-remove-slot]')) event.target.closest('.slot').remove();
    });
    for (const button of root.querySelectorAll('[data-preset]')) button.addEventListener('click', () => {
      selected = button.dataset.preset;
      profile = structuredClone(PROFILES[selected] || EMPTY_PROFILE);
      show();
      root.querySelector('form select').focus();
    });
    async function applyAi() {
      const button = form.querySelector('#ai');
      const status = form.querySelector('#ai-status');
      const version = ++requestVersion;
      button.disabled = true;
      status.textContent = 'Analisi del testo in corso…';
      try {
        const labels = await api(csvTest ? '/csv/api/interpreta' : '/api/interpreta',
          csvTest ? { story: form.elements.story.value } : { preset: selected });
        if (version !== requestVersion) return;
        for (const name of ['causes', 'skills']) {
          for (const input of form.querySelectorAll('[name="' + name + '"]')) {
            if (labels[name].includes(input.value)) input.checked = true;
          }
        }
        status.textContent = 'Etichette suggerite. Puoi correggerle nel questionario.';
        aiApplied = true;
      } catch (error) {
        if (version === requestVersion) status.textContent = error.message;
        aiApplied = true;
      } finally {
        button.disabled = false;
      }
    }
    form.querySelector('#ai')?.addEventListener('click', applyAi);
    form.elements.story?.addEventListener('input', () => {
      requestVersion++;
      aiApplied = false;
      form.querySelector('#ai-status').textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(form);
      const availability = values.get('availability');
      const fixedSlots = availability === 'fixed' ? readSlots(slots) : [];
      const error = form.querySelector('#form-error');
      error.textContent = '';
      if (availability === 'fixed' && (!fixedSlots.length || !fixedSlots.every(validSlot))) {
        error.textContent = 'Aggiungi almeno una fascia valida.';
        return;
      }
      const enteredProfile = { availability, slots: fixedSlots, period: values.get('period'),
        hours: availability === 'none' ? 0 : Number(values.get('hours')), licence: values.get('licence'),
        causes: pickTags(values.getAll('causes'), CAUSES), skills: pickTags(values.getAll('skills'), SKILLS) };
      const target = root.querySelector('#results');
      target.innerHTML = renderResults(match(catalog, enteredProfile), catalog);
      target.querySelector('h2').focus();
      if (publicStoryAvailable() && !aiApplied) form.querySelector('#ai-status').textContent = 'Puoi aggiungere i suggerimenti AI e aggiornare i risultati.';
    });
    function publicStoryAvailable() {
      return Boolean(form.querySelector('#ai') && form.elements.story?.value.trim());
    }
  }
  show();
}

async function start() {
  if (csv && !csvTest) return adminApp(root, { api, esc, field, options, chips, slotRow, readSlots, hero });
  return orientation();
}
start().catch(error => {
  root.innerHTML = '<div class="results"><p class="error" role="alert">' + esc(error.message) + '</p></div>';
});
