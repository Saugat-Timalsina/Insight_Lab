"""Read-only reachable Git-history review; writes only redacted local evidence."""
import hashlib
import json
import re
import subprocess
from pathlib import Path


def git(*args):
    return subprocess.check_output(["git", *args])


objects = git("rev-list", "--objects", "--all").decode().splitlines()
patterns = {
    "private-key": re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    "github-token-shape": re.compile(rb"(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})"),
    "api-key-shape": re.compile(rb"sk-(?:proj-)?[A-Za-z0-9_-]{24,}"),
    "google-key-shape": re.compile(rb"AIza[A-Za-z0-9_-]{35}"),
    "jwt-shape": re.compile(rb"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}"),
    "url-embedded-credentials": re.compile(rb"https?://[^/\s:@]+:[^/\s@]+@"),
    "aws-key-shape": re.compile(rb"(?:AKIA|ASIA)[A-Z0-9]{16}"),
    "personal-path": re.compile(rb"(?:/Users/[A-Za-z0-9_.-]+|/home/[A-Za-z0-9_.-]+|[A-Z]:\\Users\\[^\\\s]+)"),
}
findings = []
blobs = 0
binary = 0
for entry in objects:
    parts = entry.split(" ", 1)
    oid = parts[0]
    if git("cat-file", "-t", oid).strip() != b"blob":
        continue
    blobs += 1
    raw = git("cat-file", "blob", oid)
    path = parts[1] if len(parts) > 1 else "(unknown)"
    if b"\0" in raw:
        binary += 1
        continue
    for category, pattern in patterns.items():
        matches = list(pattern.finditer(raw))
        if matches:
            findings.append({"blob": oid, "path": path, "category": category,
                             "count": len(matches),
                             "firstLine": raw[:matches[0].start()].count(b"\n") + 1})
metadata = git("log", "--all", "--format=%an%x00%ae%x00%cn%x00%ce").decode().splitlines()
emails = set()
names = set()
for row in metadata:
    author, ae, committer, ce = row.split("\0")
    emails.update([ae, ce])
    names.update([author, committer])
report = {
    "date": "2026-12-10", "head": git("rev-parse", "HEAD").decode().strip(),
    "scope": "All objects reachable from every local Git ref; text blobs and commit identity metadata. No history rewrite.",
    "commits": int(git("rev-list", "--all", "--count")), "blobs": blobs,
    "binaryBlobs": binary, "authorNames": sorted(names),
    "distinctEmailCount": len(emails),
    "emailFingerprints": sorted(hashlib.sha256(e.encode()).hexdigest() for e in emails),
    "findings": findings,
    "limits": "Pattern scan is not exhaustive secret detection or OCR. Synthetic security-test payloads require context review; personal paths/commit identities require owner disclosure approval. Private educational-content review also uses source/document/provenance inspection."
}
current_files = set(git("ls-files", "--cached", "--others", "--exclude-standard", "-z").decode().split("\0")) - {""}
current_matches = []
for name in current_files:
    file = Path(name)
    if not file.is_file():
        continue
    raw = file.read_bytes()
    if b"\0" in raw:
        continue
    for category, pattern in patterns.items():
        if category != "personal-path" and pattern.search(raw):
            current_matches.append({"file": name, "category": category})
report["prospectiveWorkingTreeReview"] = {
    "files": len(current_files), "credentialShapeMatches": current_matches,
    "scope": "Tracked and nonignored new files before final commit; same credential patterns as history. Personal-path/identity/ownership approval remains an owner gate."
}
report["sensitiveHistoryFilenames"] = [entry for entry in objects if " " in entry and
    (Path(entry.split(" ", 1)[1]).name.startswith(".env") and not entry.endswith(".env.example") or
     Path(entry.split(" ", 1)[1]).suffix in {".pem", ".key", ".p12", ".pfx"})]
Path("docs/release/evidence/history-review.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps({"commits": report["commits"], "blobs": blobs, "binaryBlobs": binary,
                  "distinctEmailCount": len(emails),
                  "categories": {k: sum(f["category"] == k for f in findings) for k in patterns}}))
