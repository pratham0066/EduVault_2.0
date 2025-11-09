<?php
require_once __DIR__ . '/connect.php';

require_auth();
$user_id = $_SESSION['user_id'];

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // List notes in user's library
    $stmt = $conn->prepare(
        "SELECT n.*, u.name AS uploader_name, ul.added_at,
                (SELECT COUNT(*) FROM saved_notes WHERE note_id = n.id) AS save_count,
                (SELECT COUNT(*) FROM liked_notes WHERE note_id = n.id) AS like_count
         FROM user_library ul
         JOIN notes n ON ul.note_id = n.id
         LEFT JOIN users u ON n.user_id = u.id
         WHERE ul.user_id = ?
         ORDER BY ul.added_at DESC"
    );
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) { $rows[] = $r; }
    respond_json($rows);
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $note_id = isset($data['note_id']) ? intval($data['note_id']) : 0;
    if ($note_id <= 0) respond_json(['error' => 'Note ID is required'], 400);

    // Ensure note exists
    $stmt = $conn->prepare('SELECT id FROM notes WHERE id = ?');
    $stmt->bind_param('i', $note_id);
    $stmt->execute();
    if ($stmt->get_result()->num_rows === 0) {
        respond_json(['error' => 'Note not found'], 404);
    }

    // Upsert into user_library
    $stmt = $conn->prepare('INSERT INTO user_library (user_id, note_id) VALUES (?, ?)');
    if (!$stmt) respond_json(['error' => 'Server error'], 500);
    $stmt->bind_param('ii', $user_id, $note_id);
    if ($stmt->execute()) {
        respond_json(['success' => true, 'message' => 'Added to library']);
    } else {
        if ($conn->errno == 1062) {
            respond_json(['error' => 'Already in library'], 400);
        }
        respond_json(['error' => 'Failed to add to library'], 500);
    }
}

if ($method === 'DELETE') {
    $note_id = isset($_GET['note_id']) ? intval($_GET['note_id']) : 0;
    if ($note_id <= 0) respond_json(['error' => 'Note ID is required'], 400);

    $stmt = $conn->prepare('DELETE FROM user_library WHERE user_id = ? AND note_id = ?');
    $stmt->bind_param('ii', $user_id, $note_id);
    if ($stmt->execute()) {
        respond_json(['success' => true, 'message' => 'Removed from library']);
    } else {
        respond_json(['error' => 'Failed to remove from library'], 500);
    }
}

respond_json(['error' => 'Method not allowed'], 405);
