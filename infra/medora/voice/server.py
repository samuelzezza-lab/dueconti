import hashlib
import hmac
import json
import os
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from faster_whisper import WhisperModel

TOKEN = os.environ.get("MEDORA_WHISPER_TOKEN", "")
MODEL_ID = os.environ.get("MEDORA_WHISPER_MODEL", "")
MODEL_REVISION = os.environ.get("MEDORA_WHISPER_REVISION", "")
PORT = int(os.environ.get("PORT", "8090"))
MAX_AUDIO_BYTES = 25 * 1024 * 1024
MAX_DURATION_SECONDS = 300
MAX_TEXT_CHARS = 30_000
ALLOWED_TYPES = {
    "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg",
    "audio/wav", "audio/x-wav", "audio/aac", "audio/flac",
}
if len(TOKEN) < 32 or not MODEL_ID or not MODEL_REVISION:
    raise RuntimeError("Missing private transcription configuration")

Path("/models/cache").mkdir(parents=True, exist_ok=True)
model = WhisperModel(
    MODEL_ID,
    device="cpu",
    compute_type="int8",
    cpu_threads=max(1, min(os.cpu_count() or 2, 8)),
    num_workers=1,
    download_root="/models/cache",
    revision=MODEL_REVISION,
)
slot = threading.BoundedSemaphore(1)


class Handler(BaseHTTPRequestHandler):
    server_version = "Sanita360Voice/1.0"

    def setup(self):
        super().setup()
        self.connection.settimeout(60)

    def log_message(self, _format, *_args):
        return

    def send_json(self, status, value):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/healthz":
            return self.send_json(404, {"error": "not_found"})
        return self.send_json(200, {"ok": True, "engine": "faster-whisper", "model": MODEL_ID})

    def do_POST(self):
        if self.path != "/transcribe":
            return self.send_json(404, {"error": "not_found"})
        if not TOKEN or not hmac.compare_digest(self.headers.get("Authorization", ""), "Bearer " + TOKEN):
            return self.send_json(401, {"error": "unauthorized"})
        media_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
        if media_type not in ALLOWED_TYPES:
            return self.send_json(415, {"error": "unsupported_audio_type"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.send_json(400, {"error": "invalid_length"})
        if length < 1 or length > MAX_AUDIO_BYTES:
            return self.send_json(413, {"error": "audio_size_limit"})
        expected_sha = self.headers.get("X-Content-SHA256", "")
        if len(expected_sha) != 64 or any(ch not in "0123456789abcdef" for ch in expected_sha):
            return self.send_json(400, {"error": "invalid_checksum"})
        if not slot.acquire(blocking=False):
            return self.send_json(503, {"error": "transcriber_busy"})
        try:
            audio = self.rfile.read(length)
            if len(audio) != length:
                return self.send_json(400, {"error": "incomplete_audio"})
            actual_sha = hashlib.sha256(audio).hexdigest()
            if actual_sha != expected_sha:
                return self.send_json(422, {"error": "checksum_mismatch"})
            with tempfile.TemporaryDirectory(prefix="sanita360-voice-") as directory:
                os.chmod(directory, 0o700)
                suffix = {
                    "audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mp4": ".m4a",
                    "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/x-wav": ".wav",
                    "audio/aac": ".aac", "audio/flac": ".flac",
                }[media_type]
                audio_path = Path(directory) / ("recording" + suffix)
                fd = os.open(audio_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
                with os.fdopen(fd, "wb") as stream:
                    stream.write(audio)
                segments, info = model.transcribe(
                    str(audio_path),
                    language=None,
                    beam_size=3,
                    vad_filter=True,
                    condition_on_previous_text=False,
                    word_timestamps=False,
                )
                if float(info.duration) > MAX_DURATION_SECONDS:
                    return self.send_json(413, {"error": "audio_duration_limit"})
                pieces = []
                total_chars = 0
                for segment in segments:
                    if segment.end > MAX_DURATION_SECONDS:
                        return self.send_json(413, {"error": "audio_duration_limit"})
                    if segment.text:
                        piece = segment.text.strip()
                        pieces.append(piece)
                        total_chars += len(piece)
                    if total_chars > MAX_TEXT_CHARS:
                        return self.send_json(413, {"error": "transcript_too_long"})
                transcript = " ".join(piece for piece in pieces if piece).strip()
                if not transcript:
                    return self.send_json(422, {"error": "no_speech_detected"})
                return self.send_json(200, {
                    "status": "transcribed",
                    "engine": "faster-whisper",
                    "language": info.language,
                    "durationSeconds": min(float(info.duration), MAX_DURATION_SECONDS),
                    "sha256": actual_sha,
                    "text": transcript[:MAX_TEXT_CHARS],
                })
        except Exception:
            return self.send_json(503, {"error": "transcription_unavailable"})
        finally:
            slot.release()


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 8


if __name__ == "__main__":
    server = Server(("0.0.0.0", PORT), Handler)
    server.timeout = 10
    server.serve_forever()
