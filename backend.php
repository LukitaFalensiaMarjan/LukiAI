<?php
// Start output buffering to prevent unintended output
ob_start();

// Disable display errors to prevent HTML output
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', 'C:/xampp/htdocs/LukiAI/php_errors.log');

// Set headers for JSON response and CORS
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: http://localhost');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');


// Function to send JSON response and exit
function send_json_response($data) {
    ob_clean(); // Clear any output buffer
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    ob_end_flush();
    exit;
}

// Function to log debug information
function debug_log($message) {
    error_log(date('[Y-m-d H:i:s] ') . $message . PHP_EOL, 3, 'C:/xampp/htdocs/LukiAI/php_errors.log');
}

// Log raw POST data for debugging
debug_log('Received POST data: ' . print_r($_POST, true));

// Handle POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    debug_log('Invalid request method: ' . $_SERVER['REQUEST_METHOD']);
    send_json_response(['success' => false, 'error' => 'Invalid request method']);
}

// Check if messages parameter exists
if (!isset($_POST['messages']) || empty(trim($_POST['messages']))) {
    debug_log('Missing or empty "messages" parameter in POST request');
    send_json_response(['success' => false, 'error' => 'Missing or empty messages parameter']);
}

// Log raw POST messages
debug_log('Raw POST messages: ' . $_POST['messages']);

// Decode and validate messages
$messages = json_decode($_POST['messages'], true);
$max_messages = 10;

if (json_last_error() !== JSON_ERROR_NONE) {
    debug_log('JSON decode error: ' . json_last_error_msg() . ' for input: ' . $_POST['messages']);
    send_json_response(['success' => false, 'error' => 'Invalid JSON format: ' . json_last_error_msg()]);
}

if (!is_array($messages) || empty($messages)) {
    debug_log('Messages is not a valid array or is empty');
    send_json_response(['success' => false, 'error' => 'Messages must be a non-empty array']);
}

if (count($messages) > $max_messages) {
    $messages = array_slice($messages, -$max_messages);
    debug_log('Truncated messages to last ' . $max_messages);
}

// Validate last message
$last_message = end($messages);
if (!is_array($last_message) || !isset($last_message['role']) || !isset($last_message['content']) || empty(trim($last_message['content']))) {
    debug_log('Invalid last message structure: ' . print_r($last_message, true));
    send_json_response(['success' => false, 'error' => 'Invalid or empty message structure']);
}

if ($last_message['role'] !== 'user') {
    debug_log('Last message role is not "user": ' . $last_message['role']);
    send_json_response(['success' => false, 'error' => 'Last message must have role "user"']);
}

// Validate all messages
foreach ($messages as $index => $msg) {
    if (!isset($msg['role']) || !in_array($msg['role'], ['user', 'assistant']) || !isset($msg['content']) || !is_string($msg['content'])) {
        debug_log('Invalid message at index ' . $index . ': ' . print_r($msg, true));
        send_json_response(['success' => false, 'error' => 'Invalid message format at index ' . $index]);
    }
}

// API Key for OpenRouter (replace with your valid key)
$api_key = 'sk-OR-Your-OpenRouter-API-Key-Here';

// Prepare API request to OpenRouter
$api_url = 'https://openrouter.ai/api/v1/chat/completions';
$headers = [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $api_key,
    'HTTP-Referer: http://localhost/LukiAI/index.html',
    'X-Title: Luki AI Text Generator'
];
$body = [
    'model' => '', // Mode AI API Key 
    'messages' => $messages,
    'temperature' => 0.2, 
    'max_tokens' => 1500,
];

// Initialize cURL
$ch = curl_init($api_url);
if ($ch === false) {
    debug_log('Failed to initialize cURL');
    send_json_response(['success' => false, 'error' => 'Failed to initialize cURL']);
}
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_UNICODE));
curl_setopt($ch, CURLOPT_TIMEOUT, 90);

// Execute cURL request
$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

if ($response === false || $error) {
    debug_log('cURL error: ' . $error);
    send_json_response(['success' => false, 'error' => 'Request failed: ' . $error]);
}

// Log raw API response
debug_log('API response: ' . $response);

// Decode API response
$response_data = json_decode($response, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    debug_log('Invalid JSON response from API: ' . $response);
    send_json_response(['success' => false, 'error' => 'Invalid JSON response from API']);
}

if ($http_code !== 200 || !isset($response_data['choices'][0]['message']['content'])) {
    $error_message = isset($response_data['error']['message']) ? $response_data['error']['message'] : 'Invalid API response';
    debug_log('API error: HTTP ' . $http_code . ', Message: ' . $error_message);
    send_json_response(['success' => false, 'error' => 'API error: ' . $error_message]);
}

// Extract and clean AI response
$generated_text = trim($response_data['choices'][0]['message']['content']);
$generated_text = preg_replace('/\n{2,}/', "\n", $generated_text);
$generated_text = preg_replace('/[\#\-]/', '', trim($generated_text));
debug_log('Processed message: ' . $generated_text);

// Send successful response
send_json_response([
    'success' => true,
    'data' => [
        'text' => $generated_text
    ]
]);