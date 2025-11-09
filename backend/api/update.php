<?php
require_once __DIR__ . '/connect.php';

// Require authentication
require_auth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'PUT') {
    respond_json(['error' => 'Invalid request method'], 405);
}


// Support form-data (POST) or JSON (PUT)
$input = $_SERVER['REQUEST_METHOD'] === 'PUT' ? json_decode(file_get_contents('php://input'), true) : $_POST;

$id = isset($input['id']) ? intval($input['id']) : 0;
if ($id <= 0) respond_json(['error' => 'Invalid note id'], 400);

// Check if user can modify this note (ownership or admin)
can_modify_note($conn, $id);

$title = isset($input['title']) ? trim($input['title']) : null;
$description = array_key_exists('description', $input) ? trim((string)$input['description']) : null;
$subject = isset($input['subject']) ? trim($input['subject']) : null;
// Optional
$preview_text = array_key_exists('preview_text', $input) ? trim((string)$input['preview_text']) : null;
$tags_raw = array_key_exists('tags', $input) ? trim((string)$input['tags']) : null;

$stmt = $conn->prepare("SELECT * FROM notes WHERE id = ?");
$stmt->bind_param('i', $id);
$stmt->execute();
$note = $stmt->get_result()->fetch_assoc();
if (!$note) respond_json(['error' => 'Not found'], 404);

$newFilename = $note['filename'];
$newThumbnail = $note['thumbnail'] ?? null;

// If file provided via multipart form-data, replace it
if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
    $uploadsDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads';
    if (!is_dir($uploadsDir)) { mkdir($uploadsDir, 0775, true); }

    $file = $_FILES['file'];
    $originalName = sanitize_filename(pathinfo($file['name'], PATHINFO_FILENAME));
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $allowed = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip', 'rar'];
    if (!in_array($ext, $allowed)) {
        respond_json(['error' => 'Unsupported file type'], 400);
    }
    $storedName = $originalName . '_' . time() . '.' . $ext;
    $destPath = $uploadsDir . DIRECTORY_SEPARATOR . $storedName;
    if (!move_uploaded_file($file['tmp_name'], $destPath)) {
        respond_json(['error' => 'Failed to save file'], 500);
    }
    // delete old file
    $oldPath = $uploadsDir . DIRECTORY_SEPARATOR . $note['filename'];
    if (is_file($oldPath)) { @unlink($oldPath); }
    $newFilename = $storedName;
}

// Optional thumbnail replace
if (isset($_FILES['thumbnail']) && $_FILES['thumbnail']['error'] === UPLOAD_ERR_OK) {
    $uploadsDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads';
    $thumbsDir = $uploadsDir . DIRECTORY_SEPARATOR . 'thumbnails';
    if (!is_dir($thumbsDir)) { mkdir($thumbsDir, 0775, true); }

    $tfile = $_FILES['thumbnail'];
    $tExt = strtolower(pathinfo($tfile['name'], PATHINFO_EXTENSION));
    $allowedImg = ['jpg','jpeg','png','gif','webp','bmp','svg'];
    if (in_array($tExt, $allowedImg)) {
        $base = sanitize_filename(pathinfo($tfile['name'], PATHINFO_FILENAME));
        $tName = $base . '_thumb_' . time() . '.' . $tExt;
        $tDest = $thumbsDir . DIRECTORY_SEPARATOR . $tName;
        if (move_uploaded_file($tfile['tmp_name'], $tDest)) {
            // remove old thumbnail if any
            if (!empty($note['thumbnail'])) {
                $oldThumbPath = $uploadsDir . DIRECTORY_SEPARATOR . $note['thumbnail'];
                if (is_file($oldThumbPath)) { @unlink($oldThumbPath); }
            }
            $newThumbnail = 'thumbnails/' . $tName;
        }
    }
}

// Auto-generate thumbnail if file changed and no new thumbnail was provided
if ($newFilename !== $note['filename'] && empty($newThumbnail)) {
    $uploadsDir = realpath(__DIR__ . '/..') . DIRECTORY_SEPARATOR . 'uploads';
    $thumbsDir = $uploadsDir . DIRECTORY_SEPARATOR . 'thumbnails';
    if (!is_dir($thumbsDir)) { mkdir($thumbsDir, 0775, true); }

    $destPath = $uploadsDir . DIRECTORY_SEPARATOR . $newFilename;
    $extLower = strtolower(pathinfo($newFilename, PATHINFO_EXTENSION));
    $base = sanitize_filename(pathinfo($newFilename, PATHINFO_FILENAME));

    // Try PDF via Imagick
    if ($extLower === 'pdf' && class_exists('Imagick')) {
        try {
            $tName = $base . '_auto_' . time() . '.jpg';
            $tDest = $thumbsDir . DIRECTORY_SEPARATOR . $tName;
            $im = new Imagick();
            $im->setResolution(150, 150);
            $im->readImage($destPath . '[0]');
            $im->setImageFormat('jpg');
            $im->thumbnailImage(600, 0);
            $im->writeImage($tDest);
            $im->clear();
            $im->destroy();
            if (is_file($tDest)) { $newThumbnail = 'thumbnails/' . $tName; }
        } catch (Exception $e) { /* ignore */ }
    }

    // Image via GD fallback
    if (empty($newThumbnail)) {
        $imgExts = ['jpg','jpeg','png','gif','webp','bmp'];
        if (in_array($extLower, $imgExts)) {
            try {
                $tName = $base . '_auto_' . time() . '.jpg';
                $tDest = $thumbsDir . DIRECTORY_SEPARATOR . $tName;
                $src = null;
                switch ($extLower) {
                    case 'jpg': case 'jpeg': $src = @imagecreatefromjpeg($destPath); break;
                    case 'png': $src = @imagecreatefrompng($destPath); break;
                    case 'gif': $src = @imagecreatefromgif($destPath); break;
                    case 'webp': if (function_exists('imagecreatefromwebp')) { $src = @imagecreatefromwebp($destPath); } break;
                    case 'bmp': if (function_exists('imagecreatefrombmp')) { $src = @imagecreatefrombmp($destPath); } break;
                }
                if ($src) {
                    $w = imagesx($src); $h = imagesy($src);
                    $newW = 600; $newH = intval($h * ($newW / max(1,$w)));
                    $dst = imagecreatetruecolor($newW, $newH);
                    imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $w, $h);
                    @imagejpeg($dst, $tDest, 80);
                    imagedestroy($dst); imagedestroy($src);
                    if (is_file($tDest)) { $newThumbnail = 'thumbnails/' . $tName; }
                }
            } catch (Exception $e) { /* ignore */ }
        }
    }
}

// Auto-generate preview text if not provided
if ($preview_text === null && $description !== null) {
    $preview_text = substr($description, 0, 200);
}

// Build dynamic update
$fields = [];
$types = '';
$values = [];

if ($title !== null) { $fields[] = 'title = ?'; $types .= 's'; $values[] = $title; }
if ($description !== null) { $fields[] = 'description = ?'; $types .= 's'; $values[] = $description; }
if ($subject !== null) { $fields[] = 'subject = ?'; $types .= 's'; $values[] = $subject; }
if ($newFilename !== $note['filename']) { $fields[] = 'filename = ?'; $types .= 's'; $values[] = $newFilename; }
if ($preview_text !== null) { $fields[] = 'preview_text = ?'; $types .= 's'; $values[] = $preview_text; }
if ($newThumbnail !== ($note['thumbnail'] ?? null)) { $fields[] = 'thumbnail = ?'; $types .= 's'; $values[] = $newThumbnail; }

if (empty($fields)) {
    respond_json(['message' => 'No changes'], 200);
}

$sql = 'UPDATE notes SET ' . implode(', ', $fields) . ' WHERE id = ?';
$types .= 'i';
$values[] = $id;

$stmt = $conn->prepare($sql);
$stmt->bind_param($types, ...$values);
$stmt->execute();

// Update tags mapping if provided
if ($tags_raw !== null) {
    // Clear existing
    $stmtDel = $conn->prepare('DELETE FROM note_tags WHERE note_id = ?');
    $stmtDel->bind_param('i', $id);
    $stmtDel->execute();

    if ($tags_raw !== '') {
        $parts = preg_split('/[,\s]+/', $tags_raw);
        $unique = [];
        foreach ($parts as $t) {
            $t = trim(mb_strtolower($t));
            if ($t !== '') $unique[$t] = true;
        }
        foreach (array_keys($unique) as $tag) {
            $stmtTag = $conn->prepare('INSERT IGNORE INTO tags (name) VALUES (?)');
            $stmtTag->bind_param('s', $tag);
            $stmtTag->execute();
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
}

respond_json(['message' => 'Updated successfully']);

?>






