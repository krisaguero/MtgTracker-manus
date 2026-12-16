#!/usr/bin/env python3
"""Safely update the public precon radar ledger from the Google Doc feed."""
from __future__ import annotations

import argparse
import json
import os
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Any

HEADING = "Section 5: Live JSON Feed (precon-radar-ledger.json)"


class FeedError(ValueError):
    """Raised when the source or existing feed is not safe to process."""


def _timestamp(value: Any, label: str) -> datetime:
    if not isinstance(value, str) or not value.strip():
        raise FeedError(f"{label}.lastUpdated must be a non-empty ISO-8601 string")
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError as exc:
        raise FeedError(f"{label}.lastUpdated is not valid ISO-8601") from exc
    if parsed.tzinfo is None:
        raise FeedError(f"{label}.lastUpdated must include a timezone")
    return parsed


def _object(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise FeedError(f"{label} must be an object")
    return value


def _string(value: Any, label: str, *, nonempty: bool = True) -> None:
    if not isinstance(value, str) or (nonempty and not value.strip()):
        raise FeedError(f"{label} must be a{'' if nonempty else ' non-empty'} string")


def _list(value: Any, label: str) -> list[Any]:
    if not isinstance(value, list):
        raise FeedError(f"{label} must be an array")
    return value


def validate_feed(feed: Any, *, label: str = "feed") -> dict[str, Any]:
    root = _object(feed, label)
    required = {"lastUpdated", "posture", "rulesetVersion", "budgetRules", "mechanicsAndRules", "victories", "trackedCards"}
    missing = sorted(required - root.keys())
    if missing:
        raise FeedError(f"{label} missing required keys: {', '.join(missing)}")
    _timestamp(root["lastUpdated"], label)
    for key in ("posture", "rulesetVersion"):
        _string(root[key], f"{label}.{key}")

    budget = _object(root["budgetRules"], f"{label}.budgetRules")
    for key in ("defaultDailySpend", "maxDeliveredBudget", "pennyWatchCeiling", "budgetUpgradeCeiling"):
        if not isinstance(budget.get(key), (int, float)) or isinstance(budget.get(key), bool):
            raise FeedError(f"{label}.budgetRules.{key} must be a number")
    _string(budget.get("preferredFinish"), f"{label}.budgetRules.preferredFinish")

    mechanics = _list(root["mechanicsAndRules"], f"{label}.mechanicsAndRules")
    for index, item in enumerate(mechanics):
        obj = _object(item, f"{label}.mechanicsAndRules[{index}]")
        for key in ("id", "name", "type", "status", "impactedPrecons"):
            if key == "impactedPrecons":
                values = _list(obj.get(key), f"{label}.mechanicsAndRules[{index}].{key}")
                if any(not isinstance(value, str) for value in values):
                    raise FeedError(f"{label}.mechanicsAndRules[{index}].{key} must contain strings")
            else:
                _string(obj.get(key), f"{label}.mechanicsAndRules[{index}].{key}")

    victories = _list(root["victories"], f"{label}.victories")
    for index, item in enumerate(victories):
        obj = _object(item, f"{label}.victories[{index}]")
        for key in ("date", "type", "title", "description"):
            _string(obj.get(key), f"{label}.victories[{index}].{key}")

    cards = _list(root["trackedCards"], f"{label}.trackedCards")
    for index, item in enumerate(cards):
        obj = _object(item, f"{label}.trackedCards[{index}]")
        prefix = f"{label}.trackedCards[{index}]"
        for key in ("cardName", "collectorNumber", "finish", "firstSeenDate", "status", "notes"):
            _string(obj.get(key), f"{prefix}.{key}")
        targets = _list(obj.get("targetPrecons"), f"{prefix}.targetPrecons")
        if not targets or any(not isinstance(value, str) or not value.strip() for value in targets):
            raise FeedError(f"{prefix}.targetPrecons must contain at least one string")
        if not isinstance(obj.get("reportsMentioned"), int) or isinstance(obj.get("reportsMentioned"), bool) or obj["reportsMentioned"] < 0:
            raise FeedError(f"{prefix}.reportsMentioned must be a non-negative integer")
        for key in ("firstPrice", "latestPrice"):
            if not isinstance(obj.get(key), (int, float)) or isinstance(obj.get(key), bool) or obj[key] < 0:
                raise FeedError(f"{prefix}.{key} must be a non-negative number")
    return root


def _balanced_json_after_heading(text: str) -> str:
    positions = [index for index in range(len(text)) if text.startswith(HEADING, index)]
    if not positions:
        raise FeedError(f"heading not found: {HEADING}")
    decoder = json.JSONDecoder()
    for position in reversed(positions):
        start = text.find("{", position + len(HEADING))
        if start < 0:
            continue
        try:
            value, end = decoder.raw_decode(text[start:])
        except json.JSONDecodeError:
            continue
        if isinstance(value, dict):
            # raw_decode stops at the balanced closing brace, even with trailing document text.
            return text[start : start + end]
    raise FeedError("no valid object follows the requested heading")


def extract_feed(text: str) -> dict[str, Any]:
    if not isinstance(text, str):
        raise FeedError("source must be text")
    try:
        raw = _balanced_json_after_heading(text)
        return validate_feed(json.loads(raw), label="source")
    except json.JSONDecodeError as exc:
        raise FeedError("source JSON is invalid") from exc


def load_feed(path: Path, label: str) -> dict[str, Any]:
    try:
        return validate_feed(json.loads(path.read_text(encoding="utf-8")), label=label)
    except FileNotFoundError:
        raise
    except (OSError, json.JSONDecodeError) as exc:
        raise FeedError(f"{label} is unreadable or invalid JSON") from exc


def update_file(source_text: str, target: Path) -> bool:
    source = extract_feed(source_text)
    if target.exists():
        existing = load_feed(target, "existing feed")
        if _timestamp(source["lastUpdated"], "source") <= _timestamp(existing["lastUpdated"], "existing feed"):
            return False
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(source, indent=2, ensure_ascii=False) + "\n"
    fd, temporary = tempfile.mkstemp(prefix=f".{target.name}.", dir=target.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(payload)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    return True


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-file", type=Path, required=True)
    parser.add_argument("--target", type=Path, required=True)
    args = parser.parse_args()
    try:
        changed = update_file(args.source_file.read_text(encoding="utf-8"), args.target)
    except (OSError, FeedError) as exc:
        print(f"::error::{exc}")
        return 1
    print("updated" if changed else "unchanged")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
