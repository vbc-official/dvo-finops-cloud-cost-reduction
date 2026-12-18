#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="141"
SKILL_SLUG="dvo-finops-cloud-cost-reduction"
REPO_URL="https://github.com/vbc-official/dvo-finops-cloud-cost-reduction.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Billing & Cost Breakdown" "Top 10 cost drivers by service, account/project, and region over the last 30-90 days."
  printf '  - %s: %s\n' "Utilization Metrics" "14-30 day P95 CPU, memory, IOPS, and network egress per workload/DB."
  printf '  - %s: %s\n' "Workload Tolerance" "Which services are stateless/interruptible (Spot-safe) vs stateful/latency-critical."
  printf '  - %s: %s\n' "Tagging & Ownership" "Cost allocation tags (team, env, service) and budget alert thresholds."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Prioritized cost-reduction backlog with estimated monthly dollar savings"
  printf '%s\n' "2. [ ] Cleanup list of unattached volumes, idle LBs, and non-prod off-hours schedules"
  printf '%s\n' "3. [ ] Rightsizing and Graviton/Spot migration plan with rollback safety"
  printf '%s\n' "4. [ ] Cost allocation tag standard and automated budget/anomaly alerts"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
