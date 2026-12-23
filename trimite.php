<?php
ini_set('display_errors', '0'); // nu expune detalii de eroare vizitatorilor
header('Content-Type: application/json; charset=utf-8');

require __DIR__ . '/administrare/throttle.php';
require __DIR__ . '/administrare/turnstile.php';

function fail($msg, $code = 422, $field = '') {
  http_response_code($code);
  echo json_encode(['errors' => [['message' => $msg] + ($field !== '' ? ['field' => $field] : [])]]);
  exit;
}

// Curăță CRLF din valorile ce ajung în header-e de email (anti header injection).
function hdr($s) { return trim(preg_replace('/[\r\n]+/', ' ', (string)$s)); }

// Plafonează lungimea inputurilor (anti bloat / abuz).
function cap($s, $n) { return mb_substr((string)$s, 0, $n); }

function strip_ctrl($s, $nl = false) {
  return preg_replace($nl ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/' : '/[\x00-\x1F\x7F]/', '', (string)$s);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Metodă invalidă.', 405);
if (!empty($_POST['_gotcha'])) { echo json_encode(['ok' => true]); exit; }
if (isset($_POST['ts']) && (int)$_POST['ts'] > 0 && (int)$_POST['ts'] < 3000) fail('Încercați din nou.');

// Rate limiting pe IP.
if (rate_blocked('form_' . client_ip(), 10, 3600)) {
  fail('Au fost trimise prea multe mesaje. Încercați mai târziu sau scrieți-ne pe WhatsApp.', 429);
}
rate_register('form_' . client_ip(), 3600);

$cfg    = require __DIR__ . '/administrare/private/config.php';
$thost  = strtolower(parse_url($cfg['base_url'] ?? 'https://smart-web.ro', PHP_URL_HOST) ?: 'smart-web.ro');
$thosts = [$thost, 'www.' . $thost, 'localhost', '127.0.0.1'];
if (!turnstile_ok($cfg['turnstile_secret'] ?? '', $_POST['cf-turnstile-response'] ?? '', client_ip(), $thosts, 'contact')) {
  fail('Verificarea anti-spam a eșuat. Încercați din nou.');
}

$nume    = cap(trim(strip_ctrl($_POST['nume'] ?? '')), 80);
$email   = cap(trim(strip_ctrl($_POST['email'] ?? '')), 254);
$telefon = preg_replace('/[^\d+]/', '', cap(trim(strip_ctrl($_POST['telefon'] ?? '')), 40));
$firma   = cap(trim(strip_ctrl($_POST['firma'] ?? '')), 80);
$mesaj   = cap(trim(strip_ctrl($_POST['mesaj'] ?? '', true)), 300);
$interes = cap(trim(strip_ctrl($_POST['interes'] ?? '')), 60);
if (!in_array($interes, ['Prezență online', 'Clienți noi', 'Creștere', 'Proiect la cerere', 'Discuție generală'], true)) $interes = '';
$consimt = $_POST['consimtamant'] ?? '';

if ($nume === '')    fail('Completați numele.', 422, 'nume');
if (!preg_match('/^[\p{L} .\'-]+$/u', $nume)) fail('Numele conține caractere nepermise.', 422, 'nume');
if ($telefon === '') fail('Completați numărul de telefon.', 422, 'telefon');
if (!preg_match('/^(0\d{9}|(\+|00)\d{8,15})$/', $telefon)) {
  fail('Verificați numărul de telefon.', 422, 'telefon');
}
// Emailul este opțional; dacă e completat, trebuie să fie valid.
if ($email !== '') {
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Verificați adresa de e-mail.', 422, 'email');
  $dom = substr(strrchr($email, '@'), 1);
  if ($dom === '' || $dom === false || !checkdnsrr($dom, 'MX')) fail('Domeniul adresei de e-mail nu pare să existe. Verificați adresa.', 422, 'email');
}
if ($firma !== '' && !preg_match('/^[\p{L}\p{N} .,&\'()\/-]+$/u', $firma)) fail('Numele firmei conține caractere nepermise.');
if ($mesaj !== '' && !preg_match('/^[\p{L}\p{N}\p{P}\p{S}\s]*$/u', $mesaj)) fail('Mesajul conține caractere nepermise.', 422, 'mesaj');
if ($consimt !== 'da') fail('Bifați acordul pentru prelucrarea datelor.', 422, 'consimtamant');

if ($interes !== '') $mesaj = trim("Interes: $interes\n" . $mesaj);

// Pagina și campania din care a venit cererea
$pagina = (string)($_POST['pagina'] ?? '');
if (!preg_match('#^/[a-z0-9/_-]{0,120}$#i', $pagina)) $pagina = '';
parse_str(cap($_POST['campanie'] ?? '', 1500), $camp);
$cv = function ($k) use ($camp) { $v = $camp[$k] ?? ''; return is_string($v) ? cap(preg_replace('/[^\p{L}\p{N} ._+-]/u', '', $v) ?? '', 200) : ''; };
$clic = '';
foreach (['gclid', 'gbraid', 'wbraid'] as $k) if ($cv($k) !== '') { $clic = "$k: " . $cv($k); break; }
$sursa = $clic !== '' ? 'Google Ads' : ($cv('utm_source') !== '' ? $cv('utm_source') : '');
if ($sursa !== '' && $cv('utm_campaign') !== '') $sursa .= ', campania ' . $cv('utm_campaign');
if ($sursa !== '' && $cv('utm_term') !== '') $sursa .= ', căutarea ' . $cv('utm_term');
if ($pagina !== '') $mesaj = trim($mesaj . "\nPagina: $pagina");
if ($sursa !== '')  $mesaj .= "\nSursa: $sursa";
$nota = trim($mesaj . ($clic !== '' ? "\n$clic" : '')); // identificatorul clicului rămâne doar în CRM

$token  = bin2hex(random_bytes(32));
$expira = date('Y-m-d H:i:s', time() + 7 * 86400);

try {
  require __DIR__ . '/administrare/db.php';
  $st = db()->prepare('INSERT INTO clienti (nume, firma, email, telefon, sursa, status, data_lead, observatii, token_confirmare, token_expira) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  $st->execute([
    $nume,
    ($firma !== '' ? $firma : null),
    ($email !== '' ? $email : null),
    $telefon,
    'formular', 'lead_nou', date('Y-m-d'),
    ($nota !== '' ? $nota : null),
    ($email !== '' ? $token : null),
    ($email !== '' ? $expira : null),
  ]);
  $cid = (int) db()->lastInsertId();
} catch (Throwable $ex) {
  fail('A apărut o eroare la salvare. Încercați din nou sau scrieți-ne pe WhatsApp.', 500);
}

// Istoricul clientului; mesajul este deja în observatii, deci o eroare aici nu oprește cererea.
if ($mesaj !== '') {
  try {
    db()->prepare('INSERT INTO evenimente (client_id, tip, text) VALUES (?, ?, ?)')->execute([$cid, 'mesaj_formular', $mesaj]);
  } catch (Throwable $ex) {
    error_log('Istoric nesalvat pentru lead #' . $cid . ': ' . $ex->getMessage());
  }
}

// Referință pentru măsurarea conversiei (fără date personale)
$ok = json_encode(['ok' => true, 'lead' => substr(hash('sha256', $token), 0, 16)]);

// Notificare instant pe Telegram (via n8n) — best-effort, nu blochează răspunsul.
$n8nUrl   = $cfg['n8n_webhook'] ?? 'https://ubuntu-server.tail3549b5.ts.net/webhook/smart-web-lead';
$n8nToken = $cfg['n8n_token'] ?? '';
if ($n8nUrl) {
  $ch = curl_init($n8nUrl);
  curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => http_build_query(['nume' => $nume, 'telefon' => $telefon, 'email' => $email, 'firma' => $firma, 'mesaj' => $mesaj]),
    CURLOPT_HTTPHEADER     => $n8nToken !== '' ? ['X-Webhook-Token: ' . $n8nToken] : [],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 5,
    CURLOPT_CONNECTTIMEOUT => 4,
  ]);
  if (curl_exec($ch) === false) {
    error_log('Forward n8n/Telegram eșuat pentru lead #' . $cid . ': ' . curl_error($ch));
  }
  curl_close($ch);
}

require __DIR__ . '/administrare/mailer.php';
$base = rtrim($cfg['base_url'] ?? 'https://smart-web.ro', '/');

// Notificare internă (către agenție)
$to = $cfg['notify_email'] ?? 'contact@smart-web.ro';
$corp = "Lead nou de pe site:\n\nNume: $nume\nFirmă: $firma\nEmail: $email\nTelefon: $telefon\n\nMesaj:\n$mesaj";
$replyTo = $email;
$internInner = email_h('Lead nou de pe site')
  . email_p('<strong>Nume:</strong> ' . email_esc($nume)
          . '<br><strong>Firmă:</strong> ' . (email_esc($firma) ?: '-')
          . '<br><strong>Email:</strong> ' . (email_esc($email) ?: '-')
          . '<br><strong>Telefon:</strong> ' . email_esc($telefon))
  . ($mesaj !== '' ? email_p('<strong>Mesaj:</strong><br>' . nl2br(email_esc($mesaj))) : '')
  . email_button('Vezi în panou &rarr;', $base . '/administrare/index.php');
if (!smtp_send($cfg, $to, '[SmartWeb] Lead nou: ' . hdr($nume), $corp, $replyTo, email_layout($cfg, $internInner))) {
  mail_log("Notificare internă EȘUATĂ pentru lead #$cid ($email). Lead salvat în DB — verifică panoul.");
}

// Fără email nu există confirmare; clientul este sunat.
if ($email === '') { echo $ok; exit; }

// Confirmare către client; pentru site, cu link către formularul cu detalii
$body  = "Bună ziua, $nume,\n\nAm primit cererea trimisă de pe smart-web.ro. Vă contactăm la numărul $telefon.\n\n";
$inner = email_h('Am primit cererea')
  . email_p('Bună ziua, ' . email_esc($nume) . ',')
  . email_p('Am primit cererea trimisă de pe smart-web.ro. Vă contactăm la numărul ' . email_esc($telefon) . '.');
if ($interes !== 'Proiect la cerere') {
  $intro  = in_array($interes, ['Prezență online', 'Clienți noi', 'Creștere'], true)
    ? 'Detaliile despre site se pot completa'
    : 'Dacă aveți nevoie de un site, detaliile se pot completa';
  $link   = $base . '/confirma.php?token=' . $token;
  $body  .= "$intro aici (link valabil 7 zile):\n$link\n\n";
  $inner .= email_p($intro . ' în formularul de mai jos. Linkul este valabil 7 zile.')
    . email_button('Completați detaliile', $link);
}
$body  .= "Dacă nu ați trimis această cerere, ignorați mesajul.\n\nSmart Web\n0727 959 331";
$inner .= email_small('Dacă nu ați trimis această cerere, ignorați mesajul.');
if (!smtp_send($cfg, $email, 'Am primit cererea, Smart Web', $body, '', email_layout($cfg, $inner))) {
  mail_log("Email de confirmare EȘUAT către $email (lead #$cid). Clientul trebuie contactat telefonic.");
}

echo $ok;
