#!/bin/sh

results_dir=$(mktemp -d) || exit 1
trap 'rm -rf -- "$results_dir"' EXIT

PLAYWRIGHT_ALLURE_RESULTS_DIR="$results_dir" playwright test "$@"
test_status=$?

# Generate the report even when assertions failed, so their details stay available.
allure generate "$results_dir" --clean
report_status=$?

if [ "$report_status" -ne 0 ]; then
  exit "$report_status"
fi
exit "$test_status"
