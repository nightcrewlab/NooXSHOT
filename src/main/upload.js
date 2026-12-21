'use strict';
// Ücretsiz, anonim yükleme servisleri. Birincisi başarısız olursa diğerleri sırayla denenir.
const { t } = require('./i18n');

const UA = 'NooXSHOT/1.0';
const TIMEOUT = 60000;

function makeForm(fields, fileField, buf, name) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  f.append(fileField, new Blob([buf], { type: 'image/png' }), name);
  return f;
}

async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    body,
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(TIMEOUT)
  });
  const text = (await res.text()).trim();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return text;
}

const litter = (time) => (buf, name) =>
  post(
    'https://litterbox.catbox.moe/resources/internals/api.php',
    makeForm({ reqtype: 'fileupload', time }, 'fileToUpload', buf, name)
  );

const SERVICES = {
  catbox: (buf, name) =>
    post('https://catbox.moe/user/api.php', makeForm({ reqtype: 'fileupload' }, 'fileToUpload', buf, name)),
  litterbox: litter('24h'),
  litterbox1h: litter('1h'),
  uguu: (buf, name) => post('https://uguu.se/upload?output=text', makeForm({}, 'files[]', buf, name))
};

function check(text) {
  if (!/^https?:\/\/\S+$/.test(text)) throw new Error(text.slice(0, 120) || t('upload.badReply'));
  return text;
}

async function tryChain(order, buf) {
  const name = `NooXSHOT_${Date.now()}.png`;
  let lastErr;
  for (const id of order) {
    try {
      return check(await SERVICES[id](buf, name));
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(t('upload.failed', { msg: lastErr && lastErr.message ? lastErr.message : t('upload.unknown') }));
}

// Kullanıcının seçtiği servis önce, sonra diğerleri.
// Süreli bir servis seçildiyse yedek olarak kalıcı Catbox'a düşülmez: görsel istemeden kalıcı olarak yayınlanmasın.
function uploadImage(buf, preferred = 'catbox') {
  const temporary = ['litterbox', 'uguu'];
  const pool = preferred === 'catbox' ? ['catbox', ...temporary] : temporary;
  const order = [preferred, ...pool.filter((k) => k !== preferred)].filter((k) => SERVICES[k]);
  return tryChain(order, buf);
}

// Google Lens araması için kısa ömürlü (1 saat) geçici yükleme. Başarısız olursa çağıran panoya kopyalar.
function uploadTemporary(buf) {
  return tryChain(['litterbox1h', 'uguu'], buf);
}

module.exports = { uploadImage, uploadTemporary };
