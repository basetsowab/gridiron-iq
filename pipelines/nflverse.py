"""Downloads from the public nflverse releases."""

import os
import urllib.request

RELEASES = "https://github.com/nflverse/nflverse-data/releases/download"
API = "https://api.github.com/repos/nflverse/nflverse-data/releases/tags"


def fetch(url: str) -> bytes:
    headers = {"User-Agent": "gridiron-iq"}
    # Only the GitHub API gets the token; it raises the hourly request limit.
    if url.startswith("https://api.github.com/") and os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['GITHUB_TOKEN']}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=120) as response:
        return response.read()
