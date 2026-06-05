"""
Async HTTP client with automatic retries and timeout handling.
"""
import asyncio
from typing import Any, Optional
try:
    import aiohttp
    HAS_AIOHTTP = True
except ImportError:
    HAS_AIOHTTP = False

try:
    import httpx
    HAS_HTTPX = True
except ImportError:
    HAS_HTTPX = False

import urllib.request
import urllib.parse
import json as _json


def http_get(url: str, params: Optional[dict] = None, timeout: int = 30) -> dict:
    """Synchronous HTTP GET with retry logic."""
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "ibukun/1.0"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = resp.read()
                return _json.loads(data)
        except Exception as e:
            if attempt == 2:
                raise
            continue
    return {}


def http_post(url: str, data: dict, timeout: int = 30) -> dict:
    """Synchronous HTTP POST with retry logic."""
    body = _json.dumps(data).encode()
    req = urllib.request.Request(
        url, data=body,
        headers={"Content-Type": "application/json", "User-Agent": "ibukun/1.0"}
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return _json.loads(resp.read())
        except Exception as e:
            if attempt == 2:
                raise
            continue
    return {}
