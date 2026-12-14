import { CAUSES, DAYS, EMPTY_PROFILE, PROFILES, SKILLS } from './profiles.mjs';
import { match, pickTags, validSlot } from './matching.mjs';
import { DEMO } from './demo.mjs';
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
export function slotRow(slot = { day: 5, start: '09:00', end: '12:00' }, protectLast = false) {
  return '<div class="slot">' + field('Giorno', '<select data-day>' + options(DAYS.map((day, index) => [index, day]), slot.day) + '</select>')
    + field('Dalle', '<input data-start type="time" value="' + esc(slot.start) + '" required>')
    + field('Alle', '<input data-end type="time" value="' + esc(slot.end) + '" required>')
    + (protectLast ? '<span class="slot-remove"><span class="slot-tooltip" role="tooltip">Serve almeno una fascia oraria.</span>' : '')
    + '<button type="button" class="secondary" data-remove-slot aria-label="Rimuovi fascia">×</button>'
    + (protectLast ? '</span>' : '') + '</div>';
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

function renderResults(result, catalog, top = []) {
  const { csvContact } = catalog;
  const activityCard = (item, reason = '', rank = 0) => '<article class="card">'
    + (rank ? '<span class="rank">Consiglio ' + rank + '</span>' : '')
    + (item.status === 'demo' ? '<span class="badge demo">Esempio demo</span>'
      : '<span class="badge">' + (item.confirmed ? 'Compatibile' : 'Da concordare') + '</span>')
    + '<h3>' + esc(item.title) + '</h3><p class="muted">' + esc(item.association.name) + ' · ' + esc(item.location) + '</p>'
    + (reason ? '<div class="reason"><strong>Perché te la consigliamo</strong><p>' + esc(reason) + '</p></div>' : '')
    + '<p>' + esc(item.description) + '</p>'
    + (item.causes.length ? '<p>Interessi in comune: ' + esc(item.causes.join(', ')) + '</p>' : '')
    + '<ul>' + item.roles.map(role => '<li><strong>' + esc(role.name) + '</strong> — ' + esc(role.description)
      + '<div class="muted">' + esc([...role.times, ...role.notes,
        role.seats === null ? 'Posti da confermare' : role.seats + (role.seats === 1 ? ' posto' : ' posti')
      ].join(' · ')) + '</div>'
      + (role.relevantSkills.length ? '<small>Competenze utili: ' + esc(role.relevantSkills.join(', ')) + '</small>' : '')
      + '</li>').join('') + '</ul>'
    + (item.status === 'demo' ? '<p class="muted">Attività simulata per il prototipo.</p>'
      : '<div class="actions">' + contactLink(item.contact || item.association.contact, csvContact,
        item.contactName || item.association.contactName || item.association.name) + '</div>') + '</article>';
  const items = new Map(result.activities.map(item => [item.id, item]));
  const recommended = top.filter(item => items.has(item.id));
  const suggested = new Set(recommended.map(item => item.id));
  const activities = result.activities.filter(item => !suggested.has(item.id)).map(item => activityCard(item));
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
    + (recommended.length ? '<div class="activity-list">' + recommended
      .map((item, index) => activityCard(items.get(item.id), item.reason, index + 1)).join('') + '</div>' : '')
    + (recommended.length && activities.length ? '<h3 class="other-results">Altre attività</h3>' : '')
    + (activities.length ? '<div class="activity-list">' + activities.join('') + '</div>'
      : recommended.length ? '' : '<p class="muted">Non ci sono attività praticabili con questa disponibilità.</p>') + '</section>'
    + '<section><h2>Associazioni da conoscere</h2>'
    + (associations.length ? '<div class="result-grid">' + associations.join('') + '</div>'
      : '<p class="muted">Seleziona un interesse per vedere le associazioni affini.</p>') + '</section>';
}

function frame(step, total, title, description, content) {
  return '<section class="wizard"><header class="wizard-header">'
    + '<div class="step-counter">Passaggio ' + step + ' di ' + total + '</div>'
    + '<progress aria-label="Avanzamento" max="' + total + '" value="' + step + '"></progress>'
    + '<h1 tabindex="-1">' + esc(title) + '</h1>'
    + (description ? '<p>' + esc(description) + '</p>' : '') + '</header>'
    + '<div class="wizard-body">' + content + '</div></section>';
}

function chooseProfiles(buttonLabel) {
  return '<div class="profile-grid">' + Object.entries(PROFILES).map(([id, profile]) =>
    '<button class="profile-option" type="button" data-preset="' + id + '"><strong>' + esc(profile.name)
    + '</strong><span>' + esc(DEMO[id].summary) + '</span><span class="profile-arrow">' + buttonLabel + ' →</span></button>')
    .join('') + '</div>';
}

function publicDemo() {
  const csvContact = document.querySelector('.footer a').href;

  function select() {
    root.innerHTML = frame(1, 2, 'Trova il tuo modo di fare volontariato',
      'Scegli un profilo di esempio per vedere quali attività e associazioni potrebbe esplorare.',
      chooseProfiles('Vedi esempio'));
    for (const button of root.querySelectorAll('[data-preset]')) {
      button.addEventListener('click', () => show(button.dataset.preset));
    }
  }

  function show(id) {
    const { activities, associations, summary } = DEMO[id];
    root.innerHTML = frame(2, 2, PROFILES[id].name, summary,
      '<p class="sample-story">' + esc(PROFILES[id].story) + '</p>'
      + '<button class="secondary" id="change-profile" type="button">← Cambia profilo</button>')
      + '<div class="results"><section><h2>Attività di esempio</h2>'
      + (activities.length ? '<div class="activity-list">' + activities.map(item => '<article class="card">'
        + (item.simulated ? '<span class="badge demo">Esempio simulato</span>' : '')
        + '<h3>' + esc(item.title) + '</h3><p class="muted">' + esc(item.detail) + '</p><p>'
        + esc(item.description) + '</p>'
        + (item.contact ? '<div class="actions">' + contactLink(item.contact, csvContact, 'Telefono Amico Modenese') + '</div>' : '')
        + '</article>').join('') + '</div>' : '<p class="muted">Nessuna attività compatibile in questo esempio.</p>')
      + '</section><section><h2>Associazioni da conoscere</h2><div class="result-grid">'
      + associations.map(([name, description, contact]) => '<article class="card"><h3>' + esc(name)
        + '</h3><p>' + esc(description) + '</p><div class="actions">' + contactLink(contact, csvContact, name)
        + '</div></article>').join('') + '</div></section></div>';
    root.querySelector('#change-profile').addEventListener('click', () => {
      select();
      root.querySelector('[data-preset="' + id + '"]').focus();
    });
    focusHeading();
  }

  select();
}

function focusHeading() {
  root.querySelector('h1').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

async function orientation() {
  const catalog = await api('/api/catalogo');
  let profile;
  let analysis;
  let assisted = true;
  let analysisError = '';

  function picker(initial = false) {
    root.innerHTML = frame(1, 5, 'Prova l’orientamento', 'Compila un profilo o parti da un esempio modificabile.',
      chooseProfiles('Usa profilo') + '<div class="wizard-nav"><button type="button" data-preset="">Inizia da zero</button>'
      + '<a href="/csv">Torna al gestionale</a></div>');
    for (const button of root.querySelectorAll('[data-preset]')) button.addEventListener('click', () => {
      profile = structuredClone(PROFILES[button.dataset.preset] || EMPTY_PROFILE);
      analysis = null;
      assisted = true;
      analysisError = '';
      availabilitySlide();
    });
    if (!initial) focusHeading();
  }

  function slide(step, title, description, content, back, primary, proceed, alternative = '') {
    root.innerHTML = frame(step, 5, title, description,
      '<form><div class="wizard-fields">' + content + '</div><p class="error" role="alert"></p>'
      + '<p class="notice" role="status"></p><div class="wizard-nav">'
      + '<button class="secondary" type="button" data-back>← Indietro</button><div class="actions">' + alternative
      + '<button type="submit">' + primary + '</button></div></div></form>');
    const form = root.querySelector('form');
    form.querySelector('[data-back]').addEventListener('click', back);
    form.addEventListener('submit', event => {
      event.preventDefault();
      proceed(form);
    });
    focusHeading();
    return form;
  }

  function availabilitySlide() {
    const form = slide(2, 'Quando sei disponibile?', 'Indica le fasce in cui ci sei e il tempo massimo che vuoi dedicare.',
      field('Disponibilità', '<select name="availability">' + options([
        ['fixed', 'In fasce precise'], ['flexible', 'Flessibile, da concordare'], ['none', 'Al momento nessuna'],
      ], profile.availability) + '</select>')
      + '<div id="slot-group"><div id="slots">' + profile.slots.map(slot => slotRow(slot, true)).join('') + '</div>'
      + '<button class="link" data-add-slot type="button">+ Aggiungi una fascia</button></div>'
      + '<div id="hours" class="fields">' + field('Ore massime', '<input name="hours" type="number" min="0.5" max="168" step="0.5" required value="'
        + esc(profile.hours) + '">')
      + field('Periodo', '<select name="period">' + options([['week', 'A settimana'], ['month', 'Al mese']], profile.period) + '</select>') + '</div>'
      + field('Hai la patente di guida?', '<select name="licence">' + options([['no', 'No'], ['yes', 'Sì']], profile.licence) + '</select>'),
      () => picker(), 'Continua', () => {
        const enteredSlots = readSlots(slots);
        const fixed = form.elements.availability.value === 'fixed';
        if (fixed && (!enteredSlots.length || !enteredSlots.every(validSlot))) {
          form.querySelector('.error').textContent = 'Per ogni fascia, l’orario di fine deve essere successivo a quello di inizio.';
          return;
        }
        Object.assign(profile, {
          availability: form.elements.availability.value, slots: enteredSlots, hours: Number(form.elements.hours.value),
          period: form.elements.period.value, licence: form.elements.licence.value,
        });
        storySlide();
      });
    const slots = form.querySelector('#slots');
    const slotGroup = form.querySelector('#slot-group');
    const hours = form.querySelector('#hours');
    const add = form.querySelector('[data-add-slot]');
    function updateSlots() {
      const buttons = [...slots.querySelectorAll('[data-remove-slot]')];
      const single = buttons.length === 1;
      for (const button of buttons) {
        button.disabled = slotGroup.hidden || single;
        const wrapper = button.closest('.slot-remove');
        wrapper.tabIndex = single && !slotGroup.hidden ? 0 : -1;
        wrapper.setAttribute('aria-label', single ? 'Serve almeno una fascia oraria.' : 'Rimuovi fascia');
      }
      add.disabled = slotGroup.hidden || buttons.length >= 28;
    }
    function sync() {
      const availability = form.elements.availability.value;
      slotGroup.hidden = availability !== 'fixed';
      if (!slotGroup.hidden && !slots.children.length) {
        slots.insertAdjacentHTML('beforeend', slotRow({ day: 0, start: '', end: '' }, true));
      }
      for (const input of slots.querySelectorAll('select,input')) input.disabled = slotGroup.hidden;
      hours.hidden = availability === 'none';
      for (const input of hours.querySelectorAll('select,input')) input.disabled = hours.hidden;
      updateSlots();
    }
    form.elements.availability.addEventListener('change', sync);
    add.addEventListener('click', () => {
      slots.insertAdjacentHTML('beforeend', slotRow({ day: 0, start: '', end: '' }, true));
      updateSlots();
      slots.lastElementChild.querySelector('select').focus();
    });
    slots.addEventListener('click', event => {
      if (!event.target.matches('[data-remove-slot]') || slots.children.length <= 1) return;
      const row = event.target.closest('.slot');
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      updateSlots();
      next.querySelector('select').focus();
    });
    sync();
  }

  function storySlide() {
    const form = slide(3, 'Racconta qualcosa di te',
      'Quali cause ti interessano? Cosa sai fare o cosa vorresti provare come volontario?',
      field('Il tuo racconto', '<textarea name="story" maxlength="1600" rows="5">' + esc(profile.story) + '</textarea>')
      + '<p class="hint">Con l’AI puoi ricevere fino a cinque consigli motivati tra le attività compatibili.</p>'
      + '<p class="hint">Per la prova usa dati inventati o privi di informazioni identificative.</p>',
      () => { saveStory(form); availabilitySlide(); }, 'Continua con l’AI', async () => {
        saveStory(form);
        if (!profile.story) {
          form.querySelector('.error').textContent = 'Aggiungi un breve racconto oppure scegli la selezione manuale.';
          return;
        }
        assisted = true;
        analysisError = '';
        if (analysis?.story !== profile.story) {
          wait(form, 'L’AI sta individuando interessi e competenze…');
          try {
            const weights = await api('/csv/api/interpreta', { story: profile.story });
            for (const group of ['causes', 'skills']) profile[group] = [...new Set([...profile[group], ...Object.keys(weights[group])])];
            analysis = { story: profile.story, weights };
          } catch (error) {
            assisted = false;
            analysisError = 'L’analisi AI del racconto non è riuscita. ' + error.message;
          }
        }
        tagsSlide();
      }, '<button class="link" type="button" data-manual>Seleziona a mano</button>');
    form.querySelector('[data-manual]').addEventListener('click', () => {
      saveStory(form);
      assisted = false;
      analysisError = '';
      tagsSlide();
    });
  }

  function saveStory(form) {
    profile.story = form.elements.story.value.trim();
    if (analysis && analysis.story !== profile.story) {
      for (const group of ['causes', 'skills']) profile[group] = profile[group].filter(tag => !analysis.weights[group][tag]);
      analysis = null;
    }
  }

  function wait(form, message) {
    form.querySelector('.notice').textContent = message;
    for (const input of form.querySelectorAll('button,input,textarea')) input.disabled = true;
  }

  function tagsSlide() {
    const form = slide(4, 'Interessi e competenze',
      assisted ? 'Controlla le selezioni e aggiungi o togli ciò che preferisci.' : 'Scegli le cause e le attività che ti interessano.',
      (analysisError ? '<p class="notice">' + esc(analysisError) + '</p>' : '')
      + '<fieldset><legend>Quali cause ti interessano?</legend>' + chips('causes', CAUSES, profile.causes) + '</fieldset>'
      + '<fieldset><legend>Cosa sai o vuoi fare?</legend>' + chips('skills', SKILLS, profile.skills) + '</fieldset>',
      () => { saveTags(form); storySlide(); }, 'Mostra i risultati', async () => {
        saveTags(form);
        const entered = {
          ...profile, hours: profile.availability === 'none' ? 0 : profile.hours,
          slots: profile.availability === 'fixed' ? profile.slots : [],
          weights: assisted ? analysis.weights : undefined,
        };
        delete entered.story;
        const result = match(catalog, entered);
        let top = [];
        let notice = analysisError;
        if (assisted && result.activities.length) {
          wait(form, 'L’AI sta scegliendo le attività da consigliarti…');
          try {
            const response = await api('/csv/api/consiglia', { story: profile.story, profile: entered });
            top = response.top.filter(item => result.activities.some(activity => activity.id === item.id));
            if (!top.length) notice = 'Nessun consiglio AI disponibile per queste attività. Vedi l’ordine calcolato dal questionario.';
          } catch (error) {
            notice = 'I consigli motivati dell’AI non sono disponibili. ' + error.message;
          }
        } else if (assisted) {
          notice = 'L’AI non ha attività compatibili da consigliare con questa disponibilità.';
        } else if (!notice) {
          notice = 'Risultati calcolati dalle risposte selezionate. Per ricevere consigli motivati, scegli «Continua con l’AI» nella schermata del racconto.';
        }
        resultsSlide(result, top, notice);
      });
  }

  function saveTags(form) {
    const values = new FormData(form);
    profile.causes = pickTags(values.getAll('causes'), CAUSES);
    profile.skills = pickTags(values.getAll('skills'), SKILLS);
  }

  function resultsSlide(result, top, notice) {
    root.innerHTML = frame(5, 5, 'Le tue opportunità',
      top.length ? 'Le attività consigliate sono in cima. Più sotto trovi le altre opportunità e le associazioni affini.'
        : 'Esplora le attività praticabili e le associazioni affini al tuo profilo.',
      (notice ? '<p class="notice">' + esc(notice) + '</p>' : '')
      + '<div class="wizard-nav"><button type="button" class="secondary" id="edit-tags">← Modifica le risposte</button>'
      + '<button type="button" class="link" id="restart">Prova un altro profilo</button></div>')
      + '<div class="results">' + renderResults(result, catalog, top) + '</div>';
    root.querySelector('#edit-tags').addEventListener('click', tagsSlide);
    root.querySelector('#restart').addEventListener('click', () => picker());
    focusHeading();
  }

  picker(true);
}

async function start() {
  if (csv && !csvTest) return adminApp(root, { api, esc, field, options, chips, slotRow, readSlots, hero });
  if (csvTest) return orientation();
  publicDemo();
}
start().catch(error => {
  root.innerHTML = '<div class="results"><p class="error" role="alert">' + esc(error.message) + '</p></div>';
});
