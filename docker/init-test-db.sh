#!/usr/bin/env bash
set -euo pipefail

# Runs once when the postgres container's data volume is first created.
# Gives tests their own database on the same instance so `npm test`
# locally never touches dev's data.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
  CREATE DATABASE ai_workflow_test;
EOSQL
