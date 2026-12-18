#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
