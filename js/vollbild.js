/* Vollbild-Ebene für Einstufung, Tageseinheit und freies Üben (ohne Leiste). */
import { $, stopp } from './ui.js';
import { aufnahmeBeenden } from './sprechen.js';

export function vollbild(html) {
  const v = $('#vollbild');
  stopp(); aufnahmeBeenden();
  v.hidden = false;
  document.body.classList.add('im-vollbild');
  $('#app').inert = true;
  v.innerHTML = html;
  v.scrollTop = 0;
  const innen = v.querySelector('.v-innen'); if (innen) innen.scrollTop = 0;
  return v;
}
export function vollbildZu() {
  stopp(); aufnahmeBeenden();
  const v = $('#vollbild');
  v.hidden = true; v.innerHTML = '';
  document.body.classList.remove('im-vollbild');
  $('#app').inert = false;
}
