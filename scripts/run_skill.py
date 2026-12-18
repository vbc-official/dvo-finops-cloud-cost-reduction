#!/usr/bin/env python3
"""Python runner and input validator for dvo-finops-cloud-cost-reduction."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "141",
  "slug": "dvo-finops-cloud-cost-reduction",
  "title": "Cloud FinOps Rightsizing, Spot Instances, and Egress Savings",
  "description": "Audits cloud spend to eliminate idle resources, rightsize compute and databases, leverage Spot/Savings Plans, optimize storage tiers, and cut cross-AZ/NAT egress fees.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Billing & Cost Breakdown",
      "detail": "Top 10 cost drivers by service, account/project, and region over the last 30-90 days."
    },
    {
      "field": "Utilization Metrics",
      "detail": "14-30 day P95 CPU, memory, IOPS, and network egress per workload/DB."
    },
    {
      "field": "Workload Tolerance",
      "detail": "Which services are stateless/interruptible (Spot-safe) vs stateful/latency-critical."
    },
    {
      "field": "Tagging & Ownership",
      "detail": "Cost allocation tags (team, env, service) and budget alert thresholds."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Eliminate Zombie and Idle Spend",
      "actions": [
        "Identify and delete unattached EBS/PD volumes, orphaned snapshots, unused Elastic IPs, and idle Load Balancers.",
        "Schedule non-production environments (dev/staging) to scale down or stop outside working hours."
      ]
    },
    {
      "stepTitle": "Rightsize Compute, Kubernetes Requests, and Databases",
      "actions": [
        "Downsize instances and RDS/Cloud SQL tiers where 30-day P95 CPU and memory are < 35%.",
        "Migrate compatible workloads to ARM64/Graviton instances for 20-30% better price-performance."
      ]
    },
    {
      "stepTitle": "Optimize Data Transfer, Storage, and Logs",
      "actions": [
        "Deploy S3/DynamoDB Gateway VPC Endpoints, route via CDN/Cloudflare R2 to cut egress, and co-locate chatty services in the same AZ when latency/egress dominates.",
        "Apply S3 Intelligent-Tiering/Glacier lifecycle rules and shorten verbose CloudWatch/log retention from Never Expire to 14-30 days."
      ]
    },
    {
      "stepTitle": "Apply Spot Capacity and Commitment Discounts",
      "actions": [
        "Move CI runners, batch ETL, and stateless worker pools to Spot/Preemptible with mixed instance types and graceful interruption handling.",
        "Purchase 1-year Compute Savings Plans / CUDs only for the post-rightsizing steady-state baseline."
      ]
    },
    {
      "stepTitle": "Establish Tagging, Anomaly Alerts, and Tracking",
      "actions": [
        "Enforce required cost tags (env, team, service) via IaC and SCP/Org policies.",
        "Enable daily cost anomaly alerts and track realized monthly savings."
      ]
    }
  ],
  "rules": [
    "FinOps sequence: 1) Delete waste -> 2) Rightsize -> 3) Architect egress/storage -> 4) Commit (SP/RI/CUD) on remaining baseline.",
    "Commitment coverage target: cover 65-75% of steady-state baseline with 1-year commitments; leave 25-35% flexible.",
    "Never buy 3-year reservations before completing rightsizing and Graviton/ARM evaluation."
  ],
  "pitfalls": [
    "Buying 1-year or 3-year Reserved Instances before rightsizing oversized servers, locking in waste.",
    "Putting single-replica stateful databases or critical ingress controllers on Spot instances without fallback.",
    "Ignoring log ingestion and retention costs, which often silently rival compute spend."
  ],
  "checklist": [
    "Prioritized cost-reduction backlog with estimated monthly dollar savings",
    "Cleanup list of unattached volumes, idle LBs, and non-prod off-hours schedules",
    "Rightsizing and Graviton/Spot migration plan with rollback safety",
    "Cost allocation tag standard and automated budget/anomaly alerts"
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
