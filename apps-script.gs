/**
 * AIESEC × NVS Hackathon — приём решений: PDF в Google Диск, данные в Google Таблицу.
 *
 * Подключение (5 минут):
 * 1. script.google.com → «Новый проект» → удали всё и вставь этот файл → сохрани.
 * 2. Выбери функцию setup и нажми «Выполнить», разреши доступ к Диску и Таблицам.
 *    Скрипт создаст папку «AIESEC × NVS — решения» и таблицу «Сдача решений — AIESEC × NVS»,
 *    ссылки появятся в журнале выполнения.
 * 3. «Развернуть» → «Новое развертывание» → «Веб-приложение».
 *    Запуск от имени: «Я». Доступ: «Все». Скопируй адрес …/exec и вставь в CONFIG.endpoint в index.html.
 *
 * Таблица: лист «Все отправки» — каждая отправка; лист «По командам» — одна строка на команду
 * (по названию), последняя версия PDF и число отправок.
 */
const TZ = 'Asia/Almaty';

function setup() {
  const s = store_();
  Logger.log('Папка: ' + DriveApp.getFolderById(s.folder).getUrl());
  Logger.log('Таблица: ' + SpreadsheetApp.openById(s.sheet).getUrl());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    const teamName = String(d.teamName || '').trim();
    if (!d.file) throw new Error('Нет файла');
    if (!teamName) throw new Error('Нет названия команды');
    const s = store_();
    const safe = teamName.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60);
    const name = `${safe}_${Utilities.formatDate(new Date(), TZ, 'HHmm')}.pdf`;
    const file = DriveApp.getFolderById(s.folder)
      .createFile(Utilities.newBlob(Utilities.base64Decode(d.file), 'application/pdf', name));
    const now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm:ss');
    const ss = SpreadsheetApp.openById(s.sheet);
    ss.getSheetByName('Все отправки')
      .appendRow([now, teamName, d.captain, d.tg, d.members, d.product, d.link || '', file.getUrl()]);

    const by = ss.getSheetByName('По командам');
    const key = teamName.toLowerCase().replace(/\s+/g, ' ');
    const names = by.getLastRow() > 1 ? by.getRange(2, 1, by.getLastRow() - 1, 1).getValues() : [];
    let row = names.findIndex(r => String(r[0]).toLowerCase().replace(/\s+/g, ' ') === key);
    const count = row >= 0 ? Number(by.getRange(row + 2, 9).getValue() || 0) + 1 : 1;
    const values = [[teamName, d.captain, d.tg, d.members, d.product, d.link || '', file.getUrl(), now, count]];
    if (row >= 0) by.getRange(row + 2, 1, 1, 9).setValues(values);
    else by.appendRow(values[0]);
    return json_({ ok: true, name: name, version: count });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, info: 'AIESEC × NVS submissions endpoint' });
}

function store_() {
  const p = PropertiesService.getScriptProperties();
  let folder = p.getProperty('FOLDER_ID'), sheet = p.getProperty('SHEET_ID');
  if (!folder) {
    folder = DriveApp.createFolder('AIESEC × NVS — решения').getId();
    p.setProperty('FOLDER_ID', folder);
  }
  if (!sheet) {
    const ss = SpreadsheetApp.create('Сдача решений — AIESEC × NVS');
    DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(folder));
    const all = ss.getSheets()[0];
    all.setName('Все отправки');
    all.appendRow(['Время', 'Команда', 'Капитан', 'Telegram', 'Участники', 'Продукт', 'Ссылка', 'PDF']);
    all.setFrozenRows(1);
    const by = ss.insertSheet('По командам');
    by.appendRow(['Команда', 'Капитан', 'Telegram', 'Участники', 'Продукт', 'Ссылка', 'Последний PDF', 'Время последней отправки', 'Отправок']);
    by.setFrozenRows(1);
    sheet = ss.getId();
    p.setProperty('SHEET_ID', sheet);
  }
  return { folder: folder, sheet: sheet };
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
