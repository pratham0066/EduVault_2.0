<?php
require_once __DIR__ . '/connect.php';

$note_id = isset($_GET['note_id']) ? intval($_GET['note_id']) : 0;
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 6;
if ($note_id <= 0) respond_json(['error' => 'note_id is required'], 400);

// First try by shared tags
$sql = "
SELECT DISTINCT n.* , u.name AS uploader_name
FROM note_tags nt
JOIN note_tags nt2 ON nt.tag_id = nt2.tag_id AND nt2.note_id = ?
JOIN notes n ON n.id = nt.note_id
LEFT JOIN users u ON u.id = n.user_id
WHERE n.id <> ?
ORDER BY n.uploaded_at DESC
LIMIT ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param('iii', $note_id, $note_id, $limit);
$stmt->execute();
$res = $stmt->get_result();
$rows = [];
while ($r = $res->fetch_assoc()) { $rows[] = $r; }

if (count($rows) < $limit) {
    // Fallback: same subject
    $stmt2 = $conn->prepare('SELECT subject FROM notes WHERE id = ?');
    $stmt2->bind_param('i', $note_id);
    $stmt2->execute();
    $subjectRow = $stmt2->get_result()->fetch_assoc();
    if ($subjectRow) {
        $need = $limit - count($rows);
        $stmt3 = $conn->prepare('SELECT n.*, u.name AS uploader_name FROM notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.id <> ? AND n.subject = ? ORDER BY n.uploaded_at DESC LIMIT ?');
        $stmt3->bind_param('isi', $note_id, $subjectRow['subject'], $need);
        $stmt3->execute();
        $res3 = $stmt3->get_result();
        while ($r = $res3->fetch_assoc()) { $rows[] = $r; }
    }
}

respond_json($rows);
