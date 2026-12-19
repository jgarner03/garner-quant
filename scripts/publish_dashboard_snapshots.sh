#!/usr/bin/env bash
# Copy the runtime files that the read-only dashboard API reads into
# runtime_data/dashboard/, which docker-compose.dashboard.yml mounts as directories.
#
# Why: the runtime replaces these files atomically (write then rename). A Docker
# bind mount of a single file keeps pointing at the old, deleted file, so the
# dashboard froze at the data it saw when its container started. Directory
# mounts see each rename, so copies published here stay current.
#
# Each copy is written to a temporary name and renamed into place, so the API
# never reads a half-written file. A source that is missing is removed from the
# published set, so the API reports it unavailable rather than serving old data.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLISH_ROOT="$REPO_ROOT/runtime_data/dashboard"

publish() {
  local source="$REPO_ROOT/$1"
  local target_dir="$PUBLISH_ROOT/$2"
  local target="$target_dir/$(basename "$1")"
  mkdir -p "$target_dir"
  if [ -f "$source" ]; then
    local temp
    temp="$(mktemp "$target_dir/.$(basename "$1").XXXXXX")"
    cp "$source" "$temp"
    chmod 0644 "$temp"
    mv -f "$temp" "$target"
  else
    rm -f "$target"
  fi
}

publish portfolio_v2.csv snapshots
publish holdings_report.csv snapshots
publish signal_report_v2.csv snapshots
publish trade_ledger_v1.csv snapshots
publish paper_30_day_tracker.csv snapshots
publish data/accounting_reconciliation_report.json snapshots
publish data/live_monitor_snapshot.json snapshots
publish data/live_runtime_status.json runtime
publish data/runtime_decision_trace.json runtime

chmod 0755 "$PUBLISH_ROOT" "$PUBLISH_ROOT/snapshots" "$PUBLISH_ROOT/runtime"
