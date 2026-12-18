/**
 * TAREAS · Backend en Google Apps Script
 * ------------------------------------------------------------
 * Guarda grupos, tareas pendientes, orden e historial en un archivo
 * JSON dentro de la carpeta "Datos app Tareas" de tu Google Drive.
 * Hace sola una copia de seguridad al día en esa misma carpeta.
 *
 * Opción A (recomendada): este mismo script sirve la app (archivo HTML "index").
 * Opción B: la app vive en otro hosting (GitHub Pages…) y llama a este script
 *           por POST. En ese caso rellena TOKEN y ponlo también en Ajustes de la app.
 */

const TOKEN = 'claveadmin';       // Debe ser igual al token de Ajustes de la app. Cámbialo por uno largo.
const FOLDER_NAME = 'Datos app Tareas';
const OLD_FOLDER_NAMES = ['TareasApp']; // de aquí se mueven los datos la primera vez
const FILE_NAME = 'tareas-datos.json';
const TOMBSTONE_DAYS = 30;        // días que se recuerdan los borrados para sincronizar dispositivos
const MAX_BACKUPS = 60;           // copias de seguridad que se conservan en la carpeta

/* ---------- Entrada web ---------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.api) return json_(handle_({ action: 'get', token: p.token }));
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Tareas')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  return json_(handle_(body));
}

function handle_(b) {
  if (TOKEN && b.token !== TOKEN) return { ok: false, error: 'Token incorrecto' };
  try {
    if (b.action === 'backup') return { ok: true, data: backup() };
    if (b.action === 'get') return { ok: true, data: sync(null) };
    return { ok: true, data: sync(b.data || null) };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Funciones llamadas desde la app (google.script.run) ---------- */

/** Combina los datos del dispositivo con los de Drive y devuelve el resultado.
 *  Con clientData = null solo lee. Gana siempre la versión más reciente de cada
 *  grupo/tarea, así varios dispositivos pueden editar sin pisarse. */
function sync(clientData) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const file = dataFile_();
    const server = read_(file);
    if (!clientData) return server;
    const merged = {
      groups: mergeList_(server.groups, clientData.groups),
      tasks: mergeList_(server.tasks, clientData.tasks),
      savedAt: Date.now()
    };
    file.setContent(JSON.stringify(merged));
    backupDiario_(merged);
    return merged;
  } finally {
    lock.releaseLock();
  }
}

/** Crea una copia con fecha en la carpeta de datos (botón «Copia en Drive» y copia nocturna). */
function backup() {
  return guardarCopia_(sync(null));
}

/** Una copia al día como máximo: la primera vez que se guardan cambios cada día. */
function backupDiario_(data) {
  try {
    const props = PropertiesService.getScriptProperties();
    const hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    if (props.getProperty('LAST_BACKUP_DAY') === hoy) return;
    guardarCopia_(data);
    props.setProperty('LAST_BACKUP_DAY', hoy);
  } catch (e) { /* una copia fallida nunca debe impedir guardar */ }
}

function guardarCopia_(data) {
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd_HH-mm');
  const name = 'backup-' + stamp + '.json';
  const folder = folder_();
  const f = folder.createFile(name, JSON.stringify(data, null, 2), 'application/json');
  pruneBackups_(folder);
  return { name: name, url: f.getUrl() };
}

/* ---------- Utilidades de instalación (ejecutar a mano una vez) ---------- */

/** Ejecútala una vez desde el editor para dar permisos y crear la carpeta y el archivo. */
function setup() {
  const f = dataFile_();
  activarBackupDiario();
  const n = read_(f).tasks.filter(function (t) { return !t.del; }).length;
  Logger.log('Listo. %s tareas en la carpeta "%s": %s', n, FOLDER_NAME, f.getUrl());
}

/** Opcional: crea una copia de seguridad automática cada noche (03:00). */
function activarBackupDiario() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'backup'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('backup').timeBased().everyDays(1).atHour(3).create();
  Logger.log('Copia diaria activada.');
}

/* ---------- Internas ---------- */

function mergeList_(a, b) {
  const map = {};
  (a || []).forEach(function (x) { if (x && x.id) map[x.id] = x; });
  (b || []).forEach(function (x) {
    if (!x || !x.id) return;
    const cur = map[x.id];
    if (!cur || (x.u || 0) > (cur.u || 0)) map[x.id] = x;
  });
  const cutoff = Date.now() - TOMBSTONE_DAYS * 864e5;
  return Object.keys(map).map(function (k) { return map[k]; })
    .filter(function (x) { return !(x.del && (x.u || 0) < cutoff); });
}

function read_(file) {
  const txt = file.getBlob().getDataAsString('UTF-8').trim();
  if (!txt) return { groups: [], tasks: [], savedAt: 0 };
  const d = JSON.parse(txt); // si el archivo estuviera dañado, falla aquí y NO se sobrescribe
  return { groups: d.groups || [], tasks: d.tasks || [], savedAt: d.savedAt || 0 };
}

/** Busca una carpeta por nombre sin distinguir mayúsculas. */
function findFolder_(name) {
  const it = DriveApp.searchFolders("title contains '" + name.replace(/'/g, "\\'") + "' and trashed = false");
  while (it.hasNext()) {
    const f = it.next();
    if (f.getName().trim().toLowerCase() === name.toLowerCase()) return f;
  }
  return null;
}

function folder_() {
  const props = PropertiesService.getScriptProperties();
  let stored = null;
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) stored = f; } catch (e) {}
  }
  if (stored && stored.getName().trim().toLowerCase() === FOLDER_NAME.toLowerCase()) return stored;

  // La carpeta correcta, si ya existe; si no, se crea.
  let target = findFolder_(FOLDER_NAME);
  if (!target) target = DriveApp.createFolder(FOLDER_NAME);

  // Se traen el archivo de datos y las copias de la carpeta antigua.
  const old = stored || OLD_FOLDER_NAMES.map(findFolder_).filter(Boolean)[0];
  if (old && old.getId() !== target.getId()) {
    const files = old.getFiles();
    while (files.hasNext()) {
      const f = files.next(), n = f.getName();
      if (n === FILE_NAME || n.indexOf('backup-') === 0) f.moveTo(target);
    }
  }
  props.setProperty('FOLDER_ID', target.getId());
  return target;
}

function dataFile_() {
  const props = PropertiesService.getScriptProperties();
  const folder = folder_();
  const id = props.getProperty('FILE_ID');
  if (id) {
    try {
      const f = DriveApp.getFileById(id);
      if (!f.isTrashed()) {
        if (!f.getParents().hasNext() || f.getParents().next().getId() !== folder.getId()) f.moveTo(folder);
        return f;
      }
    } catch (e) {}
  }
  const it = folder.getFilesByName(FILE_NAME);
  const file = it.hasNext()
    ? it.next()
    : folder.createFile(FILE_NAME, JSON.stringify({ groups: [], tasks: [], savedAt: 0 }), 'application/json');
  props.setProperty('FILE_ID', file.getId());
  return file;
}

function pruneBackups_(folder) {
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getName().indexOf('backup-') === 0) files.push(f);
  }
  files.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
  files.slice(MAX_BACKUPS).forEach(function (f) { f.setTrashed(true); });
}
