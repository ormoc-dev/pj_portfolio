<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$configPath = __DIR__ . '/config.php';
if (!is_file($configPath)) {
    http_response_code(503);
    echo json_encode(['error' => 'PEGIE AI is not configured. Copy pegie-ai/config.example.php to pegie-ai/config.php.']);
    exit;
}

$config = require $configPath;
require_once __DIR__ . '/portfolio-data.php';

$apiKey = trim($config['groq_api_key'] ?? '');
$model = trim($config['groq_model'] ?? 'llama-3.3-70b-versatile');

if ($apiKey === '' || $apiKey === 'your_groq_api_key_here') {
    http_response_code(503);
    echo json_encode(['error' => 'Groq API key is missing. Add it in pegie-ai/config.php.']);
    exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw ?: '', true);

if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid request body']);
    exit;
}

$message = trim((string) ($payload['message'] ?? ''));
$history = $payload['history'] ?? [];
$mode = (string) ($payload['mode'] ?? 'portfolio');

if (!in_array($mode, ['portfolio', 'general'], true)) {
    $mode = 'portfolio';
}

if ($message === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Message is required']);
    exit;
}

if (mb_strlen($message) > 1000) {
    http_response_code(400);
    echo json_encode(['error' => 'Message is too long (max 1000 characters)']);
    exit;
}

session_start();
$now = time();
$window = 60;
$limit = 20;

if (!isset($_SESSION['chat_requests'])) {
    $_SESSION['chat_requests'] = [];
}

$_SESSION['chat_requests'] = array_values(array_filter(
    $_SESSION['chat_requests'],
    static fn (int $ts): bool => ($now - $ts) < $window
));

if (count($_SESSION['chat_requests']) >= $limit) {
    http_response_code(429);
    echo json_encode(['error' => 'Too many requests. Please wait a moment and try again.']);
    exit;
}

$_SESSION['chat_requests'][] = $now;

$messages = [
    ['role' => 'system', 'content' => get_system_prompt($mode)],
];

if (is_array($history)) {
    $pairs = array_slice($history, -10);
    foreach ($pairs as $entry) {
        if (!is_array($entry)) {
            continue;
        }
        $role = $entry['role'] ?? '';
        $content = trim((string) ($entry['content'] ?? ''));
        if ($content === '' || !in_array($role, ['user', 'assistant'], true)) {
            continue;
        }
        $messages[] = ['role' => $role, 'content' => $content];
    }
}

$messages[] = ['role' => 'user', 'content' => $message];

$body = json_encode([
    'model' => $model,
    'messages' => $messages,
    'temperature' => 0.4,
    'max_tokens' => 800,
]);

$ch = curl_init('https://api.groq.com/openai/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $apiKey,
    ],
    CURLOPT_POSTFIELDS => $body,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 45,
]);

$response = curl_exec($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false) {
    http_response_code(502);
    echo json_encode(['error' => 'Could not reach AI service: ' . $curlError]);
    exit;
}

$data = json_decode($response, true);

if ($httpCode >= 400 || !is_array($data)) {
    $err = is_array($data) ? ($data['error']['message'] ?? 'AI request failed') : 'AI request failed';
    http_response_code(502);
    echo json_encode(['error' => $err]);
    exit;
}

$reply = trim((string) ($data['choices'][0]['message']['content'] ?? ''));

if ($reply === '') {
    http_response_code(502);
    echo json_encode(['error' => 'Empty response from AI']);
    exit;
}

echo json_encode(['reply' => $reply]);
