---
name: dvo-finops-cloud-cost-reduction
description: >-
  Use when: Cloud infrastructure bills grow faster than revenue or user traffic without clear unit-cost attribution. Audits cloud spend to eliminate idle resources, rightsize compute and databases, leverage Spot/Savings Plans, optimize storage tiers, and cut cross-AZ/NAT egress fees. Produces: Prioritized cost-reduction backlog with estimated monthly dollar savings. | Kích hoạt khi cần: Tối ưu chi phí Cloud FinOps: Rightsizing, Spot và giảm Egress - Kiểm toán chi tiêu cloud để loại bỏ tài nguyên nhàn rỗi, cân chỉnh cấu hình compute/database, tận dụng Spot/Savings Plans, tối ưu tầng lưu trữ và giảm phí egress..
---

# Cloud FinOps Rightsizing, Spot Instances, and Egress Savings (Tối ưu chi phí Cloud FinOps: Rightsizing, Spot và giảm Egress)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-finops-cloud-cost-reduction`
> **VI Summary:** Kiểm toán chi tiêu cloud để loại bỏ tài nguyên nhàn rỗi, cân chỉnh cấu hình compute/database, tận dụng Spot/Savings Plans, tối ưu tầng lưu trữ và giảm phí egress.

## 1. When to Use / Khi nào kích hoạt
- Cloud infrastructure bills grow faster than revenue or user traffic without clear unit-cost attribution.
- Compute clusters run at < 20% average CPU/memory utilization or carry unattached disks and idle load balancers.
- Data transfer (NAT Gateway, cross-AZ traffic, S3 egress) accounts for a disproportionate share of the monthly invoice.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Eliminate waste first (idle/zombie resources, unattached volumes, oversized dev environments), then rightsize, then commit (Savings Plans/CUDs).
- Measure unit economics (cost per 1k requests, cost per active tenant) rather than raw total spend alone.
- Keep production stateful primaries on On-Demand/Reserved capacity while shifting stateless workers, CI runners, and batch jobs to Spot/Preemptible.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Billing & Cost Breakdown** | Top 10 cost drivers by service, account/project, and region over the last 30-90 days. |
| **Utilization Metrics** | 14-30 day P95 CPU, memory, IOPS, and network egress per workload/DB. |
| **Workload Tolerance** | Which services are stateless/interruptible (Spot-safe) vs stateful/latency-critical. |
| **Tagging & Ownership** | Cost allocation tags (team, env, service) and budget alert thresholds. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Eliminate Zombie and Idle Spend
  - Identify and delete unattached EBS/PD volumes, orphaned snapshots, unused Elastic IPs, and idle Load Balancers.
  - Schedule non-production environments (dev/staging) to scale down or stop outside working hours.

### Step 2: Rightsize Compute, Kubernetes Requests, and Databases
  - Downsize instances and RDS/Cloud SQL tiers where 30-day P95 CPU and memory are < 35%.
  - Migrate compatible workloads to ARM64/Graviton instances for 20-30% better price-performance.

### Step 3: Optimize Data Transfer, Storage, and Logs
  - Deploy S3/DynamoDB Gateway VPC Endpoints, route via CDN/Cloudflare R2 to cut egress, and co-locate chatty services in the same AZ when latency/egress dominates.
  - Apply S3 Intelligent-Tiering/Glacier lifecycle rules and shorten verbose CloudWatch/log retention from Never Expire to 14-30 days.

### Step 4: Apply Spot Capacity and Commitment Discounts
  - Move CI runners, batch ETL, and stateless worker pools to Spot/Preemptible with mixed instance types and graceful interruption handling.
  - Purchase 1-year Compute Savings Plans / CUDs only for the post-rightsizing steady-state baseline.

### Step 5: Establish Tagging, Anomaly Alerts, and Tracking
  - Enforce required cost tags (env, team, service) via IaC and SCP/Org policies.
  - Enable daily cost anomaly alerts and track realized monthly savings.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- FinOps sequence: 1) Delete waste -> 2) Rightsize -> 3) Architect egress/storage -> 4) Commit (SP/RI/CUD) on remaining baseline.
- Commitment coverage target: cover 65-75% of steady-state baseline with 1-year commitments; leave 25-35% flexible.
- Never buy 3-year reservations before completing rightsizing and Graviton/ARM evaluation.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Buying 1-year or 3-year Reserved Instances before rightsizing oversized servers, locking in waste.
- [!] Putting single-replica stateful databases or critical ingress controllers on Spot instances without fallback.
- [!] Ignoring log ingestion and retention costs, which often silently rival compute spend.

### Verification Checklist
- [ ] Prioritized cost-reduction backlog with estimated monthly dollar savings
- [ ] Cleanup list of unattached volumes, idle LBs, and non-prod off-hours schedules
- [ ] Rightsizing and Graviton/Spot migration plan with rollback safety
- [ ] Cost allocation tag standard and automated budget/anomaly alerts
