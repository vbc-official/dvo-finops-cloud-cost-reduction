<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-finops-cloud-cost-reduction.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-finops-cloud-cost-reduction'
)

$ErrorActionPreference = 'Stop'
$SkillId = '141'
$SkillSlug = 'dvo-finops-cloud-cost-reduction'
$RepoUrl = 'https://github.com/vbc-official/dvo-finops-cloud-cost-reduction.git'

$RequiredInputs = @(
    @{ Field = 'Billing & Cost Breakdown'; Detail = 'Top 10 cost drivers by service, account/project, and region over the last 30-90 days.' },
    @{ Field = 'Utilization Metrics'; Detail = '14-30 day P95 CPU, memory, IOPS, and network egress per workload/DB.' },
    @{ Field = 'Workload Tolerance'; Detail = 'Which services are stateless/interruptible (Spot-safe) vs stateful/latency-critical.' },
    @{ Field = 'Tagging & Ownership'; Detail = 'Cost allocation tags (team, env, service) and budget alert thresholds.' }
)
$Checklist = @(
    'Prioritized cost-reduction backlog with estimated monthly dollar savings',
    'Cleanup list of unattached volumes, idle LBs, and non-prod off-hours schedules',
    'Rightsizing and Graviton/Spot migration plan with rollback safety',
    'Cost allocation tag standard and automated budget/anomaly alerts'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Cloud FinOps Rightsizing, Spot Instances, and Egress Savings'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
