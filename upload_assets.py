from __future__ import annotations

import json
import mimetypes
import secrets
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen


ACCESS_TOKEN = "sk-openclaw-S_ytwYFltySkyq35lbahIRDR3nbT2CHWm78_xjD4"
INSTANCE = "ins-fulofm9lt"
BASE = f"https://openclaw-console.phanthy.com/api/v1/cloud/{INSTANCE}"


def request(method: str, url: str, body: bytes | None = None, headers: dict[str, str] | None = None) -> bytes:
    merged = {"Authorization": f"Bearer {ACCESS_TOKEN}", **(headers or {})}
    req = Request(url, data=body, method=method, headers=merged)
    try:
        with urlopen(req, timeout=120) as resp:
            return resp.read()
    except HTTPError as exc:
        payload = exc.read().decode("utf-8", errors="replace")
        # mkdir on an existing folder may be implementation-dependent; callers verify separately.
        if method == "POST" and url.endswith("/files/mkdir") and exc.code in {400, 409, 500}:
            return payload.encode("utf-8")
        raise RuntimeError(f"{method} {url} failed: HTTP {exc.code} {payload}") from exc


def ensure_dir(path: str) -> None:
    body = json.dumps({"path": path}, ensure_ascii=False).encode("utf-8")
    request("POST", f"{BASE}/files/mkdir", body, {"Content-Type": "application/json"})


def upload_file(local: Path, remote_dir: str) -> None:
    boundary = f"----codex-openclaw-{secrets.token_hex(12)}"
    mime = mimetypes.guess_type(local.name)[0] or "application/octet-stream"
    header = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{local.name}"\r\n'
        f"Content-Type: {mime}\r\n\r\n"
    ).encode("utf-8")
    footer = f"\r\n--{boundary}--\r\n".encode("utf-8")
    body = header + local.read_bytes() + footer
    url = f"{BASE}/files/upload?path={quote(remote_dir, safe='')}"
    request("POST", url, body, {"Content-Type": f"multipart/form-data; boundary={boundary}"})
    print(f"uploaded {remote_dir}/{local.name}")


def upload_tree(local_dir: Path, remote_dir: str, mirror_agent: bool = False) -> None:
    ensure_dir(remote_dir)
    if mirror_agent:
        ensure_dir(remote_dir.replace("/workspace", ".openclaw/workspace", 1))
    for path in sorted(local_dir.iterdir()):
        if path.is_dir():
            child_remote = f"{remote_dir.rstrip('/')}/{path.name}"
            upload_tree(path, child_remote, mirror_agent=mirror_agent)
        elif path.is_file():
            upload_file(path, remote_dir)
            if mirror_agent:
                upload_file(path, remote_dir.replace("/workspace", ".openclaw/workspace", 1))


def main() -> None:
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent / "dist"
    ensure_dir(".openclaw/workspace")
    for file in sorted((root / "agent_workspace").iterdir()):
        if file.is_file():
            upload_file(file, ".openclaw/workspace")
    upload_tree(root / "habi_posts", "/workspace/habi_posts", mirror_agent=True)


if __name__ == "__main__":
    main()
