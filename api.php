<?php

require_once 'BoardRepository.php';

const DATA_FILE = 'data.json';

header('Content-Type: application/json');

$cmd = $_GET['cmd'] ?? '';

$repository = new BoardRepository(DATA_FILE);

if ($cmd === 'save-board') {
    $raw = file_get_contents('php://input');

    $postData = json_decode($raw, true);

    if (!$postData) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON data']);
        exit;
    }

    echo json_encode($repository->save($postData));

} else if ($cmd === 'get-boards') {
        echo json_encode($repository->findAll());

} else if ($cmd === 'bid') {
    $pbn = $_GET['pbn'] ?? '';

    if (empty($pbn)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing pbn parameter']);
        exit;
    }

    $pbn = escapeshellarg($pbn);

    $outputLines = [];
    $exitCode = -1;
    exec("docker run --rm bridgit:local bid --deal $pbn 2>&1", $outputLines, $exitCode);

    if ($exitCode !== 0) {
        http_response_code(500);
        echo json_encode([
            'error' => 'bid command failed (exit code ' . $exitCode . ')',
            'details' => implode("\n", $outputLines)
        ]);
        exit;
    }

    $output = implode("\n", $outputLines);
    $lines = explode("\n", trim($output));

    // Find the last header block and extract bidding rows after it
    $biddingRows = [];
    $headerFound = false;
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if (preg_match('/^WEST\s+NORTH\s+EAST\s+SOUTH/', $trimmed)) {
            $headerFound = true;
            $biddingRows = [];
            continue;
        }
        if (!$headerFound) continue;
        if ($trimmed === '') continue;

        // Split on whitespace and shorten Pass -> P
        $bids = preg_split('/\s+/', $trimmed);
        $bids = array_map(function($b) {
            if ($b === 'Pass') return 'P';
            $b = str_replace('Convention', 'Conv', $b);
            $b = str_replace('Double', '', $b);
            $b = str_replace('Announce:', '', $b);
            $b = str_replace('Transferto', 'Trans', $b);
            $b = str_replace('JacobyTransfer', 'Jacoby', $b);
            return $b;
        }, $bids);

        $biddingRows[] = array_values($bids);
    }

    echo json_encode($biddingRows);

} else if ($cmd === 'delete-board') {
    $raw = file_get_contents('php://input');

    $postData = json_decode($raw, true);

    if (!$postData || !isset($postData['id'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing board id']);
        exit;
    }

    try {
        $repository->deleteById(intval($postData['id']));
        echo json_encode(['success' => true]);
    } catch (RuntimeException $e) {
        http_response_code(404);
        echo json_encode(['error' => $e->getMessage()]);
    }

} else {
    http_response_code(400);
    echo json_encode(['error' => 'Unknown command']);
}
