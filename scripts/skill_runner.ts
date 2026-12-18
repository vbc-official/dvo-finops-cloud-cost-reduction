import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
