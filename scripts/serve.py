"""Serve the studio locally without dropping parallel requests for model and UI assets."""
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class StudioHandler(SimpleHTTPRequestHandler):
    """Support seeking to an individual shot in local MP4 and audio files."""

    def do_GET(self):
        try:
            self.serve_asset()
        except (BrokenPipeError, ConnectionResetError):
            # Changing a panel cancels in-flight media requests.
            return

    def serve_asset(self):
        path = Path(self.translate_path(self.path))
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if not match or path.suffix.lower() not in {".mp4", ".m4a"} or not path.is_file():
            return super().do_GET()
        first, last = match.groups()
        size = path.stat().st_size
        if not first and not last:
            return super().do_GET()
        start = int(first) if first else max(size - int(last), 0)
        end = min(int(last), size - 1) if first and last else size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return
        remaining = end - start + 1
        with path.open("rb") as media:
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(str(path)))
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(remaining))
            self.end_headers()
            media.seek(start)
            while remaining:
                chunk = media.read(min(65536, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)


class StudioServer(ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "studio"
    handler = partial(StudioHandler, directory=str(root))
    with StudioServer(("127.0.0.1", 8217), handler) as server:
        print("INKREEL  http://127.0.0.1:8217", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
