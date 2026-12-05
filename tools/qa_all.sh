#!/usr/bin/env bash
# QA tổng · nhanh (mặc định) hoặc day_du. Có thể đặt QA_PYTHON và CHROME.
exec node "$(dirname -- "${BASH_SOURCE[0]}")/qa_summary.js" "$@"
