<?php
require_once __DIR__ . '/connect.php';

// Require authentication
require_auth();

// Ensure uploads directory exists
$uploadsDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads';
if (!is_dir($uploadsDir)) {
    mkdir($uploadsDir, 0775, true);
}
// Ensure thumbnails folder exists
$thumbsDir = $uploadsDir . DIRECTORY_SEPARATOR . 'thumbnails';
if (!is_dir($thumbsDir)) {
    mkdir($thumbsDir, 0775, true);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond_json(['error' => 'Invalid request method'], 405);
}

$title = isset($_POST['title']) ? trim($_POST['title']) : '';
$description = isset($_POST['description']) ? trim($_POST['description']) : '';
$subject = isset($_POST['subject']) ? trim($_POST['subject']) : '';
// Optional fields
$preview_text = isset($_POST['preview_text']) ? trim($_POST['preview_text']) : '';
$tags_raw = isset($_POST['tags']) ? trim($_POST['tags']) : '';

if ($title === '' || $subject === '') {
    respond_json(['error' => 'Title and subject are required'], 400);
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    respond_json(['error' => 'Valid file is required'], 400);
}

$file = $_FILES['file'];
$originalName = sanitize_filename(pathinfo($file['name'], PATHINFO_FILENAME));
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));

// Allowed file types (adjust as needed)
$allowed = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip', 'rar'];
if (!in_array($ext, $allowed)) {
    respond_json(['error' => 'Unsupported file type'], 400);
}

$storedName = $originalName . '_' . time() . '.' . $ext;
$destPath = $uploadsDir . DIRECTORY_SEPARATOR . $storedName;

if (!move_uploaded_file($file['tmp_name'], $destPath)) {
    respond_json(['error' => 'Failed to save file'], 500);
}

// Handle optional thumbnail upload
$thumbFilename = null;
if (isset($_FILES['thumbnail']) && $_FILES['thumbnail']['error'] === UPLOAD_ERR_OK) {
    $tfile = $_FILES['thumbnail'];
    $tExt = strtolower(pathinfo($tfile['name'], PATHINFO_EXTENSION));
    $allowedImg = ['jpg','jpeg','png','gif','webp','bmp','svg'];
    if (!in_array($tExt, $allowedImg)) {
        // Not a hard error; ignore invalid thumbnail
    } else {
        $tName = $originalName . '_thumb_' . time() . '.' . $tExt;
        $tDest = $thumbsDir . DIRECTORY_SEPARATOR . $tName;
        if (move_uploaded_file($tfile['tmp_name'], $tDest)) {
            $thumbFilename = 'thumbnails/' . $tName; // store relative under uploads
        }
    }
}

try {
    $user_id = $_SESSION['user_id'];
    // If preview_text empty, generate from description
    if ($preview_text === '' && $description !== '') {
        $preview_text = mb_substr($description, 0, 180);
    }

    $stmt = $conn->prepare("INSERT INTO notes (title, description, subject, filename, user_id, preview_text, thumbnail) VALUES (?, ?, ?, ?, ?, ?, ?)");
    // bind_param types: s s s s i s s
    $stmt->bind_param('ssssiss', $title, $description, $subject, $storedName, $user_id, $preview_text, $thumbFilename);
    $stmt->execute();
    $id = $stmt->insert_id;

    // Handle tags if provided (comma or space separated)
    if ($tags_raw !== '') {
        $parts = preg_split('/[,\s]+/', $tags_raw);
        $unique = [];
        foreach ($parts as $t) {
            $t = trim(mb_strtolower($t));
            if ($t !== '') $unique[$t] = true;
        }
        foreach (array_keys($unique) as $tag) {
            // Insert tag if not exists
            $stmtTag = $conn->prepare('INSERT IGNORE INTO tags (name) VALUES (?)');
            $stmtTag->bind_param('s', $tag);
            $stmtTag->execute();
            // Get tag id
            $tagId = $conn->insert_id;
            if ($tagId == 0) {
                $stmtSel = $conn->prepare('SELECT id FROM tags WHERE name = ?');
                $stmtSel->bind_param('s', $tag);
                $stmtSel->execute();
                $tagRow = $stmtSel->get_result()->fetch_assoc();
                $tagId = $tagRow ? intval($tagRow['id']) : 0;
            }
            if ($tagId > 0) {
                $stmtMap = $conn->prepare('INSERT IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)');
                $stmtMap->bind_param('ii', $id, $tagId);
                $stmtMap->execute();
            }
        }
    }

    respond_json(['message' => 'Uploaded successfully', 'id' => $id, 'filename' => $storedName]);
} catch (Exception $e) {
    @unlink($destPath);
    respond_json(['error' => 'Database error', 'details' => $e->getMessage()], 500);
}

?>




