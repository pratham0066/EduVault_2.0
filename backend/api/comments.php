<?php
require_once __DIR__ . '/connect.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $note_id = isset($_GET['note_id']) ? intval($_GET['note_id']) : 0;
    if ($note_id <= 0) respond_json(['error' => 'note_id is required'], 400);
    $stmt = $conn->prepare("SELECT c.*, u.name AS user_name FROM comments c JOIN users u ON c.user_id = u.id WHERE c.note_id = ? ORDER BY c.created_at ASC");
    $stmt->bind_param('i', $note_id);
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) { $rows[] = $r; }
    respond_json($rows);
}

// Below require auth
require_auth();
$user_id = $_SESSION['user_id'];

if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $note_id = isset($data['note_id']) ? intval($data['note_id']) : 0;
    $content = isset($data['content']) ? trim($data['content']) : '';
    if ($note_id <= 0 || $content === '') respond_json(['error' => 'note_id and content required'], 400);

    // Ensure note exists
    $stmt = $conn->prepare('SELECT id FROM notes WHERE id = ?');
    $stmt->bind_param('i', $note_id);
    $stmt->execute();
    if ($stmt->get_result()->num_rows === 0) respond_json(['error' => 'Note not found'], 404);

    $stmt = $conn->prepare('INSERT INTO comments (note_id, user_id, content) VALUES (?, ?, ?)');
    $stmt->bind_param('iis', $note_id, $user_id, $content);
    if ($stmt->execute()) {
        respond_json(['success' => true, 'id' => $stmt->insert_id]);
    }
    respond_json(['error' => 'Failed to create comment'], 500);
}

if ($method === 'PUT') {
    $data = json_decode(file_get_contents('php://input'), true);
    $id = isset($data['id']) ? intval($data['id']) : 0;
    $content = isset($data['content']) ? trim($data['content']) : '';
    if ($id <= 0 || $content === '') respond_json(['error' => 'id and content required'], 400);

    // Check ownership or admin
    $stmt = $conn->prepare('SELECT user_id FROM comments WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) respond_json(['error' => 'Not found'], 404);
    if (!is_admin() && intval($row['user_id']) !== $user_id) {
        respond_json(['error' => 'Forbidden'], 403);
    }

    $stmt = $conn->prepare('UPDATE comments SET content = ? WHERE id = ?');
    $stmt->bind_param('si', $content, $id);
    if ($stmt->execute()) {
        respond_json(['success' => true]);
    }
    respond_json(['error' => 'Failed to update'], 500);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;
    if ($id <= 0) respond_json(['error' => 'id required'], 400);

    $stmt = $conn->prepare('SELECT user_id FROM comments WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) respond_json(['error' => 'Not found'], 404);
    if (!is_admin() && intval($row['user_id']) !== $user_id) {
        respond_json(['error' => 'Forbidden'], 403);
    }

    $stmt = $conn->prepare('DELETE FROM comments WHERE id = ?');
    $stmt->bind_param('i', $id);
    if ($stmt->execute()) {
        respond_json(['success' => true]);
    }
    respond_json(['error' => 'Failed to delete'], 500);
}

respond_json(['error' => 'Method not allowed'], 405);
