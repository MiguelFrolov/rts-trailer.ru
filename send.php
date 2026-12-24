<?php
// Приём заявок с сайта: проверяет поля и отправляет письмо.
declare(strict_types=1);

const MAIL_TO = 'rts.trailer@ya.ru';
// Ящик должен быть на домене сайта, иначе письма попадут в спам.
const MAIL_FROM = 'noreply@rts-trailer.ru';
const MAX_PER_HOUR = 5;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $status, bool $ok): void
{
    http_response_code($status);
    echo json_encode(['ok' => $ok]);
    exit;
}

function field(string $name, int $max): string
{
    $value = $_POST[$name] ?? '';
    if (!is_string($value) || preg_match('/^.{0,' . $max . '}$/usD', $value) !== 1) {
        respond(422, false);
    }
    // Переводы строк и управляющие символы не должны попасть в письмо.
    $clean = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $value);
    if ($clean === null) {
        respond(422, false);
    }
    return trim($clean);
}

// Не больше MAX_PER_HOUR заявок в час с одного адреса, чтобы бот не исчерпал почтовый лимит.
function rateLimited(string $ip): bool
{
    $file = sys_get_temp_dir() . '/rts-form-' . hash('sha256', $ip);
    $handle = @fopen($file, 'c+');
    if ($handle === false) {
        return false;
    }
    flock($handle, LOCK_EX);
    $since = time() - 3600;
    $times = array_filter(
        array_map('intval', explode(',', (string) stream_get_contents($handle))),
        static function (int $time) use ($since): bool {
            return $time > $since;
        }
    );
    $limited = count($times) >= MAX_PER_HOUR;
    if (!$limited) {
        $times[] = time();
        rewind($handle);
        ftruncate($handle, 0);
        fwrite($handle, implode(',', $times));
    }
    fclose($handle);
    return $limited;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, false);
}

// Скрытое поле заполняют только боты: отвечаем успехом, письмо не шлём.
if (field('website', 200) !== '') {
    respond(200, true);
}

$name = field('name', 100);
$phone = field('phone', 40);
$email = field('email', 150);

$digits = strlen((string) preg_replace('/\D/', '', $phone));
if ($name === '' || $digits < 10 || $digits > 15) {
    respond(422, false);
}
if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    respond(422, false);
}

if (rateLimited($_SERVER['REMOTE_ADDR'] ?? '')) {
    respond(429, false);
}

$body = "Имя: $name\nТелефон: $phone\nE-mail: " . ($email !== '' ? $email : 'не указан') . "\n";
$headers = [
    'From' => MAIL_FROM,
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
    'MIME-Version' => '1.0',
];
if ($email !== '') {
    $headers['Reply-To'] = $email;
}

$subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта РТС') . '?=';
$sent = mail(MAIL_TO, $subject, chunk_split(base64_encode($body)), $headers);

respond($sent ? 200 : 500, $sent);
