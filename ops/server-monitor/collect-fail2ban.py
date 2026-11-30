#!/usr/bin/env python3
"""Export read-only SSH ban status without exposing Fail2ban logs or its socket."""
import argparse
import ipaddress
import json
import re
import sqlite3
import subprocess
import time
from contextlib import closing
from datetime import datetime
from pathlib import Path

from collect import publish

HISTORY_SECONDS = 86400
HISTORY_LIMIT = 50
LOG_TAIL_BYTES = 2 * 1024 * 1024
BAN_LINE = re.compile(
    r"^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d),\d+ "
    r"fail2ban\.actions\s+\[\d+\]:\s+NOTICE\s+\[sshd\] Ban (\S+)\s*$"
)


def active_ips():
    result = subprocess.run(
        ["/usr/bin/fail2ban-client", "get", "sshd", "banip"],
        check=True, capture_output=True, text=True, timeout=5,
    )
    return sorted({str(ipaddress.ip_address(ip)) for ip in result.stdout.split()})


def ban_record(row):
    ip, started, duration, raw_data = row
    ip = str(ipaddress.ip_address(ip))
    try:
        data = json.loads(raw_data or "{}")
    except (TypeError, ValueError):
        data = {}
    matches = data.get("matches") if isinstance(data, dict) else None
    failures = data.get("failures") if isinstance(data, dict) else None
    return {
        "ip": ip,
        "started": started,
        "expires": started + duration if duration >= 0 else None,
        "permanent": duration < 0,
        "reason": "ssh_failure" if isinstance(matches, list) and matches else "unknown",
        "failures": failures if isinstance(failures, int) and failures > 0 and matches else None,
    }


def log_history(log, now):
    records = []
    available = False
    for path in (log.with_name(log.name + ".1"), log):
        try:
            with path.open("rb") as handle:
                start = max(0, handle.seek(0, 2) - LOG_TAIL_BYTES)
                handle.seek(start)
                if start:
                    handle.readline()
                lines = handle.read(LOG_TAIL_BYTES).decode("utf-8", errors="replace").splitlines()
            available = True
        except OSError:
            continue
        for line in lines:
            match = BAN_LINE.match(line)
            if match is None:
                continue
            try:
                started = int(datetime.fromisoformat(match[1]).timestamp())
                ip = str(ipaddress.ip_address(match[2]))
            except ValueError:
                continue
            if now - HISTORY_SECONDS <= started <= now:
                records.append({"ip": ip, "started": started, "reason": "unknown"})
    return records[-HISTORY_LIMIT:] if available else None


def snapshot(database, log, now):
    try:
        ips = active_ips()
    except (OSError, ValueError, subprocess.SubprocessError):
        ips = None
    status = {"updated": now, "active": None, "history": log_history(log, now)}
    if ips is not None:
        status["active"] = [{"ip": ip} for ip in ips]

    try:
        with closing(sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True, timeout=3)) as db:
            db.execute("BEGIN")
            history = db.execute(
                "SELECT ip,timeofban,bantime,data FROM bans WHERE jail='sshd' AND timeofban >= ? "
                "ORDER BY timeofban DESC, rowid DESC LIMIT ?",
                (now - HISTORY_SECONDS, HISTORY_LIMIT),
            )
            stored = [ban_record(row) for row in history]
            if status["history"] is None:
                status["history"] = stored
            else:
                # The action log retains bans that have been manually removed from the DB.
                by_key = {(row["ip"], row["started"]): row for row in status["history"]}
                for ban in stored:
                    key = (ban["ip"], ban["started"])
                    # Journal tickets and action log times can differ slightly.
                    nearby = next((candidate for candidate in by_key if candidate[0] == key[0]
                                   and abs(candidate[1] - key[1]) <= 2), None)
                    if nearby is not None:
                        by_key.pop(nearby)
                    by_key[key] = ban
                status["history"] = sorted(by_key.values(), key=lambda row: row["started"], reverse=True)[:HISTORY_LIMIT]
            if ips is not None:
                for ban in status["active"]:
                    row = db.execute(
                        "SELECT ip,timeofban,bantime,data FROM bips WHERE jail='sshd' AND ip=?",
                        (ban["ip"],),
                    ).fetchone()
                    if row is not None:
                        ban.update(ban_record(row))
    except (OSError, sqlite3.Error, ValueError):
        pass
    return status


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=Path("/var/lib/fail2ban/fail2ban.sqlite3"))
    parser.add_argument("--log", type=Path, default=Path("/var/log/fail2ban.log"))
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    publish(args.output, snapshot(args.database, args.log, int(time.time())))
