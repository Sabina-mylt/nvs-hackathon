/**
 * AIESEC × NVS Hackathon — приём решений в Google Диск.
 *
 * Как подключить (5 минут, из аккаунта, на чьём Диске будут храниться работы):
 * 1. Создай на Google Диске папку «AIESEC × NVS — решения» и открой её.
 *    ID папки — часть ссылки после /folders/ — вставь в FOLDER_ID ниже.
 * 2. Открой script.google.com → «Новый проект», удали всё и вставь этот файл.
 * 3. «Развернуть» → «Новое развертывание» → тип «Веб-приложение».
 *    Запуск от имени: «Я». Доступ: «Все». Нажми «Развернуть» и разреши доступ к Диску.
 * 4. Скопируй адрес веб-приложения (…/exec) и вставь в CONFIG.endpoint в index.html
 *    (или пришли его — вставлю сама).
 *
 * Каждая отправка: PDF кладётся в папку как Team07_Название.pdf,
 * а строка с данными команды и ссылкой на файл — в таблицу «Сдача решений» в той же папке.
 */
const FOLDER_ID = 'ВСТАВЬ_ID_ПАПКИ';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d.file) throw new Error('Нет файла');
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const team = String(d.team || '').padStart(2, '0');
    const safe = String(d.teamName || 'team').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60);
    const stamp = Utilities.formatDate(new Date(), 'Asia/Almaty', 'HHmm');
    const name = `Team${team}_${safe}_${stamp}.pdf`;
    const blob = Utilities.newBlob(Utilities.base64Decode(d.file), 'application/pdf', name);
    const file = folder.createFile(blob);
    sheet_(folder).appendRow([
      Utilities.formatDate(new Date(), 'Asia/Almaty', 'dd.MM.yyyy HH:mm:ss'),
      d.team, d.teamName, d.captain, d.tg, d.members, d.product, d.link || '', file.getUrl()
    ]);
    return json_({ ok: true, name: name });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() {
  return json_({ ok: true, info: 'AIESEC × NVS submissions endpoint' });
}

function sheet_(folder) {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (e) {} }
  const ss = SpreadsheetApp.create('Сдача решений — AIESEC × NVS');
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  const sh = ss.getSheets()[0];
  sh.appendRow(['Время', 'Команда №', 'Название', 'Капитан', 'Telegram', 'Участники', 'Продукт', 'Ссылка', 'PDF']);
  sh.setFrozenRows(1);
  props.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
