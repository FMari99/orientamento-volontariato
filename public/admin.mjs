import { CAUSES, SKILLS } from './profiles.mjs';
import { validSlot } from './matching.mjs';

const STATUS = [['open','Opportunità pubblicata'], ['documented','Attività documentata'], ['demo','Esempio demo']];
const SECTIONS = {
  associations: { label: 'Associazioni', add: 'Aggiungi associazione', heading: 'Scheda associazione' },
  activities: { label: 'Attività', add: 'Aggiungi attività', heading: 'Scheda attività' },
  referents: { label: 'Referenti', add: 'Aggiungi referente', heading: 'Scheda referente' },
};
const nameOf = item => item.name || item.title || [item.firstName, item.lastName].filter(Boolean).join(' ');
const SCHEDULE = [['flexible','Concordabile'], ['weekly','Settimanale'], ['once','Occasionale'],
  ['fixed','Fisso, frequenza da verificare'], ['unknown','Da verificare']];

export async function adminApp(root, ui) {
  const { api, esc, field, options, chips, slotRow, readSlots, hero } = ui;
  let catalog = await api('/csv/api/catalogo');
  let section = 'associations';
  let edit = null;

  function input(name, value, required = false, extra = '') {
    return '<input name="' + name + '" value="' + esc(value) + '"' + (required ? ' required' : '') + ' ' + extra + '>';
  }
  function textarea(name, value) {
    return '<textarea name="' + name + '" maxlength="1200" required>' + esc(value) + '</textarea>';
  }
  function roleForm(role = {}) {
    return '<fieldset class="role"><legend>Figura</legend><div class="fields">'
      + field('Nome figura', input('role-name', role.name, true, 'maxlength="140"'))
      + field('Posti aperti', input('role-seats', role.seats, false, 'type="number" min="0" max="1000" placeholder="Da confermare"'))
      + '</div>' + field('Mansioni', textarea('role-description', role.description))
      + '<div class="fields">' + field('Tipo di orario', '<select name="role-schedule">'
        + options(SCHEDULE, role.schedule || 'flexible') + '</select>')
      + field('Ore minime settimanali', input('role-hours', role.weeklyHours, false, 'type="number" min="0.5" max="168" step="0.5"'))
      + '</div><div class="role-slots">' + (role.slots || []).map(slotRow).join('') + '</div>'
      + '<button type="button" class="link" data-add-slot>Aggiungi turno</button>'
      + '<label><input type="checkbox" name="role-all-slots"' + (role.allSlots ? ' checked' : '')
      + '> Tutti i turni sono obbligatori</label>'
      + '<label><input type="checkbox" name="role-licence"' + (role.licence ? ' checked' : '') + '> Patente obbligatoria</label>'
      + '<div><strong>Competenze utili</strong>' + chips('role-skills', SKILLS, role.skills || []) + '</div>'
      + '<button type="button" class="link" data-remove-role>Rimuovi figura</button></fieldset>';
  }

  function editor() {
    if (!edit) return '<p class="hint">Seleziona una scheda da modificare oppure aggiungine una.</p>';
    const association = section === 'associations';
    const personFields = field('Nome', input('firstName', edit.firstName, true))
      + field('Cognome', input('lastName', edit.lastName, true))
      + field('Email pubblica', input('email', edit.email, false, 'type="email"'))
      + field('Telefono pubblico', input('phone', edit.phone, false, 'type="tel"'))
      + field('Fonte pubblica del recapito', input('source', edit.source, true, 'type="url"'));
    const common = field('Descrizione', textarea('description', edit.description))
      + field('Recapito pubblico', input('contact', edit.contact, false, 'placeholder="https://… oppure mailto:…"'))
      + field('Referente', '<select name="referentId">' + options([['','Nessun referente nominativo'],
        ...catalog.referents.filter(item => !item.archived).map(item => [item.id, nameOf(item)])], edit.referentId || '') + '</select>');
    return '<form id="edit-form">' + (section === 'referents' ? personFields : association
      ? field('Nome', input('name', edit.name, true, 'maxlength="140"'))
        + field('Comune', input('city', edit.city, true, 'maxlength="120"'))
        + common + '<fieldset><legend>Ambiti</legend>' + chips('causes', CAUSES, edit.causes || []) + '</fieldset>'
      : field('Titolo', input('title', edit.title, true, 'maxlength="140"'))
        + field('Associazione', '<select name="associationId" required>'
          + options([['','Seleziona'], ...catalog.associations.filter(item => !item.archived)
            .map(item => [item.id, item.name])], edit.associationId) + '</select>')
        + field('Luoghi, uno per riga', '<textarea name="location" maxlength="300" required>' + esc(edit.location) + '</textarea>')
        + field('Stato', '<select name="status">' + options(STATUS, edit.status || 'documented') + '</select>')
        + common + field('Fonte pubblica', input('source', edit.source, false, 'placeholder="https://…"'))
        + '<div id="roles" class="stack">' + (edit.roles?.length ? edit.roles : [{}]).map(roleForm).join('') + '</div>'
        + '<button type="button" class="secondary" id="add-role">Aggiungi figura</button>')
      + '<p id="editor-status" class="error" role="alert"></p>'
      + '<div class="actions"><button type="submit">Salva</button>'
      + (edit.id ? '<button type="button" class="secondary" id="archive">Archivia</button>' : '')
      + '<button type="button" class="link" id="cancel">Annulla</button></div></form>';
  }

  function render(message = '') {
    const config = SECTIONS[section];
    const items = [...catalog[section]].sort((left, right) =>
      Number(left.archived) - Number(right.archived) || nameOf(left).localeCompare(nameOf(right), 'it'));
    root.innerHTML = hero('Area CSV', 'Aggiorna il catalogo o prova l’orientamento con un profilo di test.')
      + '<div class="actions"><a href="/csv/prova" class="button secondary">Prova l’orientamento</a>'
      + (catalog.passwordAccess ? '<form method="post" action="/csv/logout"><button class="link">Esci</button></form>' : '')
      + '</div>'
      + '<p class="notice" role="status">' + esc(message) + '</p>'
      + '<div class="layout"><section class="panel stack"><div class="actions">'
      + Object.entries(SECTIONS).map(([key, item]) => '<button class="secondary" type="button" data-section="' + key
        + '" aria-pressed="' + (key === section) + '">' + item.label + '</button>').join('') + '</div>'
      + '<button type="button" id="new">' + config.add + '</button>'
      + '<ul class="admin-list">' + items.map(item => '<li><span>' + esc(nameOf(item))
        + (item.archived ? ' <small>Archiviata</small>' : '') + '</span>'
        + (item.archived ? '' : '<button type="button" class="link" data-edit="' + esc(item.id) + '">Modifica</button>')
        + '</li>').join('') + '</ul></section><section class="panel" id="editor"><h2>'
      + config.heading + '</h2>' + editor() + '</section></div>';
    for (const button of root.querySelectorAll('[data-section]')) button.addEventListener('click', () => {
      section = button.dataset.section;
      edit = null;
      render();
    });
    function open(item) {
      edit = item;
      render();
      root.querySelector('#edit-form input, #edit-form select')?.focus();
    }
    root.querySelector('#new').onclick = () => open({});
    for (const button of root.querySelectorAll('[data-edit]')) {
      button.onclick = () => open(items.find(item => item.id === button.dataset.edit));
    }
    const form = root.querySelector('#edit-form');
    if (!form) return;
    form.querySelector('#cancel').onclick = () => { edit = null; render(); };
    form.querySelector('#add-role')?.addEventListener('click', () => {
      form.querySelector('#roles').insertAdjacentHTML('beforeend', roleForm());
    });
    form.addEventListener('click', event => {
      if (event.target.matches('[data-remove-role]')) event.target.closest('.role').remove();
      if (event.target.matches('[data-add-slot]')) event.target.closest('.role').querySelector('.role-slots')
        .insertAdjacentHTML('beforeend', slotRow());
      if (event.target.matches('[data-remove-slot]')) event.target.closest('.slot').remove();
    });
    async function save(data, message) {
      form.querySelector('#editor-status').textContent = '';
      for (const button of form.querySelectorAll('button')) button.disabled = true;
      try {
        await api('/csv/api/' + section + (edit.id ? '/' + edit.id : ''), data);
        catalog = await api('/csv/api/catalogo');
        edit = null;
        render(message);
      } catch (error) {
        form.querySelector('#editor-status').textContent = error.message;
        for (const button of form.querySelectorAll('button')) button.disabled = false;
      }
    }
    form.querySelector('#archive')?.addEventListener('click', () => {
      if (window.confirm('Archiviare la scheda e rimuoverla dal portale?')) void save({ archive: true }, 'Scheda archiviata.');
    });
    form.onsubmit = event => {
      event.preventDefault();
      const values = new FormData(form);
      const data = Object.fromEntries([...values].filter(([key]) => !key.startsWith('role-')));
      if (section === 'associations') data.causes = values.getAll('causes');
      else if (section === 'activities') {
        const get = (role, key) => role.querySelector('[name="role-' + key + '"]').value;
        const optionalNumber = value => value === '' ? null : Number(value);
        data.roles = [...form.querySelectorAll('.role')].map(role => ({
          name: get(role, 'name'), description: get(role, 'description'), seats: optionalNumber(get(role, 'seats')),
          weeklyHours: optionalNumber(get(role, 'hours')), schedule: get(role, 'schedule'), slots: readSlots(role),
          allSlots: role.querySelector('[name="role-all-slots"]').checked,
          licence: role.querySelector('[name="role-licence"]').checked,
          skills: [...role.querySelectorAll('[name="role-skills"]:checked')].map(input => input.value),
        }));
        if (data.roles.some(role => !role.slots.every(validSlot))) {
          form.querySelector('#editor-status').textContent = 'Correggi gli orari delle figure.';
          return;
        }
      }
      void save(data, 'Scheda salvata.');
    };
  }
  render();
}
