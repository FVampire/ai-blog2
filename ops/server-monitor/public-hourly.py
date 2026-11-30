"""Attach aggregate hourly counts to the existing private report."""
import json

HOUR = 3600
GROUPS = {"http": 1, "login": 2, "port": 3}


def attach_hourly(report, events, event_group, now):
    end = int(now.timestamp())
    start = end - 24 * HOUR
    first_hour = start // HOUR * HOUR
    rows = [[ts, 0, 0, 0] for ts in range(first_hour, end // HOUR * HOUR + HOUR, HOUR)]
    for event in events:
        ts = int(event.when.timestamp())
        if start <= ts <= end:
            rows[(ts - first_hour) // HOUR][GROUPS[event_group(event.category)]] += 1
    summary = json.dumps({"from": start, "to": end, "rows": rows}, separators=(",", ":"))
    return report.replace("</body>", f'<template id="public-hourly">{summary}</template>\n</body>', 1)
