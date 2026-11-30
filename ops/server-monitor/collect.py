#!/usr/bin/env python3
"""Collect Linux host metrics and publish a read-only dashboard snapshot."""
import argparse
import ipaddress
import json
import os
import re
import shutil
import socket
import sqlite3
import tempfile
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from http.client import HTTPConnection, HTTPException
from html.parser import HTMLParser
from pathlib import Path

METRICS = ("cpu", "memory", "disk", "load", "uptime")
WINDOWS = {"1h": 3600, "24h": 86400, "7d": 604800}
LIMITS = {"cpu": (80, 95), "memory": (80, 95), "disk": (80, 90)}
PUBLIC_SECURITY_LABELS = {
    "HTTP 注入 / 扫描": "web",
    "登录失败 / 探测": "login",
    "端口扫描 / 敏感端口": "ports",
}
REPORT_TZ = timezone(timedelta(hours=8))
RECENT_BUCKET = 900


def public_event_kind(category):
    if "端口" in category:
        return "port"
    if "SSH" in category or "登录" in category:
        return "login"
    return "injection" if "注入" in category else "web"


def public_event_result(category, status):
    if "SSH 登录失败" in category:
        return "auth_failed"
    if not re.fullmatch(r"[1-5][0-9]{2}", status):
        return "observed"
    code = int(status)
    if code in (401, 403):
        return "denied"
    if code == 429:
        return "rate_limited"
    if code == 404:
        return "not_found"
    if code >= 500:
        return "server_error"
    if code >= 400:
        return "client_error"
    if code >= 300:
        return "redirected"
    return "responded"


def public_recent(security):
    if security.get("state") != "ok":
        return None
    updated = security["updated"]
    year = datetime.fromtimestamp(updated, REPORT_TZ).year
    grouped = Counter()
    for timestamp, _, category, _, status in security["events"]:
        for event_year in (year, year - 1):
            try:
                parsed = datetime.strptime(f"{event_year}-{timestamp}", "%Y-%m-%d %H:%M:%S")
            except ValueError:
                continue
            epoch = int(parsed.replace(tzinfo=REPORT_TZ).timestamp())
            if updated - 86400 <= epoch <= updated + 60:
                key = (epoch // RECENT_BUCKET * RECENT_BUCKET, public_event_kind(category),
                       public_event_result(category, status))
                grouped[key] += 1
                break
    return [[*key, count] for key, count in sorted(grouped.items(), key=lambda item: (-item[0][0], *item[0][1:]))]


def security_totals(report):
    counts = {}
    for label, key in PUBLIC_SECURITY_LABELS.items():
        pattern = rf'<span class="label">\s*{re.escape(label)}\s*</span>\s*<span class="value">([0-9]+)</span>'
        matches = re.findall(pattern, report)
        if len(matches) != 1:
            return None
        counts[key] = int(matches[0])
    return counts


def security_hourly(report, now):
    match = re.search(r'<template id="public-hourly">([^<]{1,8192})</template>', report)
    if match is None:
        return None
    try:
        summary = json.loads(match[1])
        start, end, rows = summary["from"], summary["to"], summary["rows"]
        if type(start) is not int or type(end) is not int or end - start != 86400 or not -60 <= now - end <= 180:
            return None
        hours = range(start // 3600 * 3600, end // 3600 * 3600 + 3600, 3600)
        if len(rows) != len(hours):
            return None
        for row, hour in zip(rows, hours):
            if not isinstance(row, list) or len(row) != 4 or type(row[0]) is not int or row[0] != hour:
                return None
            if any(type(value) is not int or not 0 <= value <= 10**9 for value in row[1:]):
                return None
        return {"from": start, "to": end, "rows": rows}
    except (KeyError, TypeError, ValueError):
        return None


def cpu_ticks(proc):
    fields = list(map(int, (proc / "stat").read_text().splitlines()[0].split()[1:9]))
    return sum(fields), fields[3] + fields[4]


def cpu_usage(previous, current):
    if previous is None:
        return None
    total = current[0] - previous[0]
    idle = current[1] - previous[1]
    if total <= 0 or not 0 <= idle <= total:
        return None
    return round(100 * (total - idle) / total, 1)


def measure(proc, previous, ticks):
    mem = {}
    for line in (proc / "meminfo").read_text().splitlines():
        key, value = line.split(":", 1)
        if key in ("MemAvailable", "MemTotal"):
            mem[key] = int(value.split()[0])
    disk = shutil.disk_usage("/")
    # Match df: blocks reserved for root are unavailable to ordinary users.
    fs = os.statvfs("/")
    available = fs.f_bavail * fs.f_frsize
    return (
        cpu_usage(previous, ticks),
        round(100 * (1 - mem["MemAvailable"] / mem["MemTotal"]), 1),
        round(100 * disk.used / (disk.used + available), 1),
        float((proc / "loadavg").read_text().split()[0]),
        int(float((proc / "uptime").read_text().split()[0])),
    )


def probe(spec):
    label, port = spec.rsplit(":", 1)
    if not label or not 1 <= int(port) <= 65535:
        raise ValueError("probe must be NAME:PORT")
    start = time.monotonic()
    try:
        with socket.create_connection(("127.0.0.1", int(port)), timeout=1):
            return {"name": label, "up": True, "ms": round((time.monotonic() - start) * 1000, 1)}
    except OSError:
        return {"name": label, "up": False, "ms": None}


def public_status(now):
    connection = HTTPConnection("127.0.0.1", 3000, timeout=3)
    try:
        connection.request("GET", "/", headers={"Host": "www.fvampire.top", "Connection": "close"})
        healthy = connection.getresponse().status == 200
    except (OSError, HTTPException):
        healthy = False
    finally:
        connection.close()
    return {"updated": now, "blog": "available" if healthy else "unavailable"}


def history(db, now, seconds):
    width = seconds // 120
    rows = db.execute(
        """SELECT ts / ? * ?, AVG(cpu), AVG(memory), AVG(disk)
        FROM samples WHERE ts > ? AND ts <= ? GROUP BY ts / ? ORDER BY 1""",
        (width, width, now - seconds, now, width),
    )
    return {"from": now - seconds, "to": now, "bucket": width, "rows": [
        [max(ts, now - seconds), *[round(v, 1) if v is not None else None for v in values]]
        for ts, *values in rows
    ]}


def alerts(db, now):
    rows = db.execute(
        "SELECT ts,cpu,memory,disk FROM samples WHERE ts <= ? ORDER BY ts DESC LIMIT 3",
        (now,),
    ).fetchall()
    if len(rows) != 3 or any(a[0] - b[0] > 90 for a, b in zip(rows, rows[1:])):
        return {}
    result = {}
    for index, (metric, (warn, critical)) in enumerate(LIMITS.items(), 1):
        values = [row[index] for row in rows]
        if all(v is not None for v in values):
            if min(values) >= critical:
                result[metric] = "critical"
            elif min(values) >= warn:
                result[metric] = "warning"
    return result


def publish(path, data):
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent,
                                     prefix=".snapshot-", delete=False) as handle:
        temp = Path(handle.name)
        try:
            json.dump(data, handle, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
            handle.flush()
            os.fchmod(handle.fileno(), 0o644)
            os.replace(temp, path)
        finally:
            temp.unlink(missing_ok=True)


class SecurityReport(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables = []
        self.row = self.cell = None

    def handle_starttag(self, tag, attrs):
        if tag == "table":
            self.tables.append([])
        elif tag == "tr" and self.tables:
            self.row = []
        elif tag in ("th", "td") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join("".join(self.cell).split())[:180])
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.tables[-1].append(self.row)
            self.row = None


def read_security(path, now):
    if path is None:
        return {"state": "not_configured"}
    try:
        with path.open("r", encoding="utf-8") as handle:
            updated = int(os.fstat(handle.fileno()).st_mtime)
            if not -60 <= now - updated <= 180:
                return {"state": "stale", "updated": updated}
            content = handle.read(2_000_001)
        if len(content) > 2_000_000:
            raise ValueError("report exceeds size limit")
        report = SecurityReport()
        report.feed(content)
        source_header = ["来源 IP", "事件数", "分类", "最近出现"]
        event_header = ["时间", "来源 IP", "分类", "脱敏目标", "HTTP 状态"]
        tables = {tuple(table[0]): table[1:] for table in report.tables if table}
        sources = []
        for row in tables[tuple(source_header)]:
            if len(row) != 4 or not row[1].isascii() or not row[1].isdigit():
                continue
            try:
                address = str(ipaddress.ip_address(row[0]))
            except ValueError:
                continue
            sources.append([address, int(row[1]), *row[2:]])
        sources.sort(key=lambda row: row[1], reverse=True)
        events = []
        for row in tables[tuple(event_header)]:
            if len(row) != 5:
                continue
            try:
                row[1] = str(ipaddress.ip_address(row[1]))
            except ValueError:
                continue
            events.append(row)
        return {"state": "ok", "updated": updated, "sources": sources[:100], "events": events[:150],
                "totals": security_totals(content), "hourly": security_hourly(content, now)}
    except (OSError, KeyError, ValueError):
        return {"state": "unavailable"}


def collect(state, checks, proc=Path("/proc"), security_report=None, output=None, public_output=None):
    os.umask(0o077)
    if output is None:
        public = state / "public"
        public.mkdir(mode=0o755, exist_ok=True)
        public.chmod(0o755)
        output = public / "snapshot.json"
    now = int(time.time())
    boot = (proc / "sys/kernel/random/boot_id").read_text().strip()
    ticks = cpu_ticks(proc)
    services = [probe(check) for check in checks]
    with sqlite3.connect(state / "metrics.sqlite3") as db:
        db.execute("CREATE TABLE IF NOT EXISTS samples (ts INTEGER PRIMARY KEY, "
                   "cpu REAL, memory REAL, disk REAL, load REAL, uptime INTEGER)")
        db.execute("CREATE TABLE IF NOT EXISTS counters (id INTEGER PRIMARY KEY, "
                   "boot TEXT, ts INTEGER, total INTEGER, idle INTEGER)")
        previous = db.execute("SELECT ts,total,idle FROM counters WHERE id=1 AND boot=?", (boot,)).fetchone()
        values = measure(proc, previous[1:] if previous and 0 < now - previous[0] <= 90 else None, ticks)
        db.execute("INSERT OR REPLACE INTO samples VALUES (?,?,?,?,?,?)", (now, *values))
        db.execute("INSERT OR REPLACE INTO counters VALUES (1,?,?,?,?)", (boot, now, *ticks))
        db.execute("DELETE FROM samples WHERE ts < ?", (now - WINDOWS["7d"],))
        data = {"updated": now, "current": dict(zip(METRICS, values)), "services": services,
                "alerts": alerts(db, now),
                "security": read_security(security_report, now),
                "history": {name: history(db, now, seconds) for name, seconds in WINDOWS.items()}}
    publish(output, data)
    if public_output is not None:
        overview = public_status(int(time.time()))
        overview["abnormal"] = data["security"].get("totals")
        overview["hourly"] = data["security"].get("hourly")
        overview["recent"] = public_recent(data["security"])
        publish(public_output, overview)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, required=True)
    parser.add_argument("--check", action="append", default=[], metavar="NAME:PORT")
    parser.add_argument("--security-report", type=Path, help="existing local security HTML report")
    parser.add_argument("--output", type=Path, help="absolute snapshot path in a pre-created writable directory")
    parser.add_argument("--public-output", type=Path, help="optional public blog status snapshot")
    args = parser.parse_args()
    collect(args.state, args.check, security_report=args.security_report, output=args.output,
            public_output=args.public_output)
