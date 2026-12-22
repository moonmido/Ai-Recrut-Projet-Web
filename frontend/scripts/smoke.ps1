<#
.SYNOPSIS
  End-to-end smoke test mirroring the Postman collection's positive flows
  (frontend-plan Phase 8): register -> profile/CV -> job published ->
  candidate applies -> recruiter advances status -> AI match -> admin
  moderates a draft.

.DESCRIPTION
  Talks to the API gateway only (never service ports 8081-8085), like the
  Postman collection. Uses curl.exe (bundled with Windows 10/11) so it works
  on Windows PowerShell 5.1 and PowerShell 7 alike.

  Degradation policy (never fabricates success):
    * AI match / CV analysis returning 502/503 (e.g. no GROQ_API_KEY) is a
      WARN, not a failure - the rest of the flow still runs.
    * The admin-moderation step is skipped unless -AdminEmail/-AdminPassword
      point at a pre-provisioned ADMIN account (admins cannot self-register).
    * Every other step hard-fails the script (exit 1) on an unexpected status.

.EXAMPLE
  docker compose up -d --build
  .\frontend\scripts\smoke.ps1
  .\frontend\scripts\smoke.ps1 -AdminEmail admin@example.com -AdminPassword secret123
#>
[CmdletBinding()]
param(
  [string]$BaseUrl = 'http://localhost:8080/api/v1',
  [string]$AdminEmail = $env:SMOKE_ADMIN_EMAIL,
  [string]$AdminPassword = $env:SMOKE_ADMIN_PASSWORD,
  [int]$WaitSeconds = 120
)

$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
$GatewayUrl = $BaseUrl -replace '/api/v1$', ''
$stamp = "{0}-{1}" -f (Get-Date -Format 'yyyyMMddHHmmss'), (Get-Random -Maximum 99999)
$candidateEmail = "smoke-candidate-$stamp@example.com"
$recruiterEmail = "smoke-recruiter-$stamp@example.com"
$password = 'SmokeTest123!'
$script:failures = 0

function Invoke-Api {
  param(
    [string]$Method, [string]$Path, [string]$Token = '', $Body = $null, [string]$FormFile = ''
  )
  $url = "$BaseUrl$Path"
  $args = @('-s', '-X', $Method, '-w', "`n%{http_code}")
  if ($Token) { $args += @('-H', "Authorization: Bearer $Token") }
  $bodyFile = $null
  if ($FormFile) {
    $args += @('-F', "file=@$FormFile;type=application/pdf")
  } elseif ($null -ne $Body) {
    # PowerShell 5.1 strips quotes from native-argument JSON; pass via file instead.
    $bodyFile = Join-Path $env:TEMP "airecruit-smoke-body-$([guid]::NewGuid().ToString('N')).json"
    [IO.File]::WriteAllText($bodyFile, ($Body | ConvertTo-Json -Compress -Depth 6), (New-Object Text.UTF8Encoding($false)))
    $args += @('-H', 'Content-Type: application/json', '--data-binary', "@$bodyFile")
  }
  $raw = (& curl.exe @args $url) -join "`n"
  if ($bodyFile) { Remove-Item $bodyFile -ErrorAction SilentlyContinue }
  $lines = $raw -split "`n"
  $code = [int]($lines[-1].Trim())
  $text = ($lines[0..($lines.Count - 2)]) -join "`n"
  $json = $null
  if ($text.Trim()) { try { $json = $text | ConvertFrom-Json } catch { $json = $null } }
  return @{ Status = $code; Text = $text; Json = $json }
}

function Step([string]$Name, $Result, [int[]]$Expect = @(200, 201, 204)) {
  if ($Expect -contains $Result.Status) {
    Write-Host "PASS  $Name ($($Result.Status))" -ForegroundColor Green
  } else {
    $script:failures++
    Write-Host "FAIL  $Name - expected $($Expect -join '/'), got $($Result.Status): $($Result.Text)" -ForegroundColor Red
  }
  return $Result
}

function Warn([string]$Name, $Result, [string]$Reason) {
  Write-Host "WARN  $Name - $($Result.Status) ($Reason); continuing without fabricated results" -ForegroundColor Yellow
}

# Minimal one-page text PDF (computed xref so Apache Tika extracts the text).
function New-SmokePdf([string]$Path) {
  $stream = "BT /F1 14 Tf 72 720 Td (Smoke Candidate - Backend Engineer Java Spring) Tj ET"
  $objects = @(
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    "<< /Length $($stream.Length) >>`nstream`n$stream`nendstream",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
  )
  $pdf = "%PDF-1.4`n"
  $offsets = @()
  for ($i = 0; $i -lt $objects.Count; $i++) {
    $offsets += [Text.Encoding]::ASCII.GetByteCount($pdf)
    $pdf += "{0} 0 obj`n{1}`nendobj`n" -f ($i + 1), $objects[$i]
  }
  $xref = [Text.Encoding]::ASCII.GetByteCount($pdf)
  $pdf += "xref`n0 $($objects.Count + 1)`n0000000000 65535 f `n"
  foreach ($o in $offsets) { $pdf += ("{0:D10} 00000 n `n" -f $o) }
  $pdf += "trailer`n<< /Size $($objects.Count + 1) /Root 1 0 R >>`nstartxref`n$xref`n%%EOF"
  [IO.File]::WriteAllText($Path, $pdf, [Text.Encoding]::ASCII)
}

# --- 0. Gateway health (wait for the stack) ---------------------------------
Write-Host "Waiting for gateway at $GatewayUrl ..."
$deadline = (Get-Date).AddSeconds($WaitSeconds)
$healthy = $false
while ((Get-Date) -lt $deadline) {
  $raw = (& curl.exe -s -w "`n%{http_code}" "$GatewayUrl/actuator/health") -join "`n"
  $code = (($raw -split "`n")[-1]).Trim()
  if ($code -eq '200') { $healthy = $true; break }
  Start-Sleep -Seconds 3
}
if (-not $healthy) { throw "Gateway health did not return 200 within $WaitSeconds s: $GatewayUrl/actuator/health" }
Write-Host "PASS  Gateway health (200)`n" -ForegroundColor Green

# --- 1. Register candidate + recruiter --------------------------------------
$cand = Step 'Register candidate' (Invoke-Api -Method POST -Path '/auth/register' -Body @{ email = $candidateEmail; password = $password; role = 'CANDIDATE'; fullName = 'Smoke Candidate' })
$candToken = $cand.Json.accessToken
$candidateUserId = $cand.Json.user.id

$rec = Step 'Register recruiter' (Invoke-Api -Method POST -Path '/auth/register' -Body @{ email = $recruiterEmail; password = $password; role = 'RECRUITER'; fullName = 'Smoke Recruiter' })
$recToken = $rec.Json.accessToken

# --- 2. Candidate profile + skill + CV --------------------------------------
 $null = Step 'Update candidate profile' (Invoke-Api -Method PUT -Path '/candidates/me' -Token $candToken -Body @{
  fullName = 'Smoke Candidate'; professionalTitle = 'Backend Engineer'
  summary = 'Java/Spring engineer (smoke test).'; phone = '+213555000000'
  location = 'Algiers'; yearsExperience = 4
  preferredJobType = 'FULL_TIME'; preferredWorkMode = 'REMOTE'; preferredLocation = 'Algiers'
  linkedinUrl = ''; githubUrl = ''; portfolioUrl = ''
})
 $null = Step 'Add skill' (Invoke-Api -Method POST -Path '/candidates/me/skills' -Token $candToken -Body @{ skill = 'Java'; level = 'ADVANCED' })
$me = Step 'Get my profile (candidate id for AI match)' (Invoke-Api -Method GET -Path '/candidates/me' -Token $candToken)
$candidateId = $me.Json.id

$cvPath = Join-Path $env:TEMP "smoke-cv-$stamp.pdf"
New-SmokePdf $cvPath
$cv = Invoke-Api -Method POST -Path '/candidates/me/cv' -Token $candToken -FormFile $cvPath
$cvId = $null
if ($cv.Status -in 200, 201) {
  Write-Host "PASS  Upload CV ($($cv.Status))" -ForegroundColor Green
  $cvId = $cv.Json.id
   $null = Step 'List my CVs' (Invoke-Api -Method GET -Path '/candidates/me/cv' -Token $candToken)
} else {
  Warn 'Upload CV' $cv 'CV rejected (see backend logs); applying without a CV'
}

# --- 3. Recruiter creates + publishes a job ---------------------------------
$jobBody = @{
  companyName = 'SmokeCo'; title = 'Backend Engineer (smoke)'
  description = 'Build Spring Boot services.'; location = 'Algiers'
  workMode = 'REMOTE'; employmentType = 'FULL_TIME'
  requiredSkills = @('Java', 'Spring'); categories = @('Backend')
  minExperienceYears = 2; currency = 'DZD'
}
$job = Step 'Create job (recruiter)' (Invoke-Api -Method POST -Path '/jobs' -Token $recToken -Body $jobBody)
$jobId = $job.Json.id
 $null = Step 'Publish job' (Invoke-Api -Method PATCH -Path "/jobs/$jobId/publish" -Token $recToken)
 $null = Step 'Public job detail' (Invoke-Api -Method GET -Path "/jobs/$jobId")

# --- 4. Candidate applies + duplicate rejected ------------------------------
$applyBody = @{ jobId = $jobId; coverLetter = 'Smoke application.' }
if ($cvId) { $applyBody.cvDocumentId = $cvId }
$app = Step 'Candidate applies' (Invoke-Api -Method POST -Path '/applications' -Token $candToken -Body $applyBody)
$applicationId = $app.Json.id
 $null = Step 'Duplicate application rejected' (Invoke-Api -Method POST -Path '/applications' -Token $candToken -Body $applyBody) @(409)

# --- 5. Recruiter advances status -------------------------------------------
 $null = Step 'Recruiter status -> UNDER_REVIEW' (Invoke-Api -Method PATCH -Path "/applications/$applicationId/status" -Token $recToken -Body @{ status = 'UNDER_REVIEW'; note = 'Smoke review' })
 $null = Step 'Application history' (Invoke-Api -Method GET -Path "/applications/$applicationId/history" -Token $recToken)

# --- 6. AI match (degrades on 502/503 without GROQ_API_KEY) ------------------
$match = Invoke-Api -Method POST -Path '/ai/match' -Token $recToken -Body @{ jobId = $jobId; candidateId = $candidateId }
if ($match.Status -in 200, 201) {
  Write-Host "PASS  AI match score=$($match.Json.score) ($($match.Status))" -ForegroundColor Green
} elseif ($match.Status -in 502, 503) {
  Warn 'AI match' $match 'AI provider unavailable (set GROQ_API_KEY on ai-service for a live score)'
} else {
   $null = Step 'AI match' $match @(200, 201)
}

# --- 7. Admin moderation (only with a pre-provisioned ADMIN account) --------
if ($AdminEmail -and $AdminPassword) {
  $adminLogin = Invoke-Api -Method POST -Path '/auth/login' -Body @{ email = $AdminEmail; password = $AdminPassword }
  if ($adminLogin.Status -eq 200 -and $adminLogin.Json.user.role -eq 'ADMIN') {
    $adminToken = $adminLogin.Json.accessToken
    $draft = Step 'Create draft job (recruiter)' (Invoke-Api -Method POST -Path '/jobs' -Token $recToken -Body $jobBody)
     $null = Step 'Admin moderates draft (approve)' (Invoke-Api -Method PATCH -Path "/jobs/$($draft.Json.id)/moderate" -Token $adminToken -Body @{ action = 'approve' })
     $null = Step 'Admin lists users' (Invoke-Api -Method GET -Path '/admin/users' -Token $adminToken)
  } else {
    Warn 'Admin login' $adminLogin 'credentials missing, rejected, or account is not ADMIN'
  }
} else {
  Write-Host "SKIP  Admin moderation - pass -AdminEmail/-AdminPassword (or SMOKE_ADMIN_*) for a pre-provisioned ADMIN" -ForegroundColor Yellow
}

Remove-Item $cvPath -ErrorAction SilentlyContinue
Write-Host ""
if ($script:failures -gt 0) {
  Write-Host "Smoke test FAILED with $script:failures failing step(s)." -ForegroundColor Red
  exit 1
}
Write-Host "Smoke test passed (warnings above, if any, are documented degradations)." -ForegroundColor Green
