param(
  [string]$ManifestPath = 'D:\Bestmaid_Export\New folder\contracts_import.json',
  [string]$ArchivePath = 'D:\Bestmaid_Export\New folder\contracts.zip',
  [string]$BaseUrl = 'https://rinzinagency.com',
  [string]$OutputDirectory = 'artifacts\bestmaid-import',
  [switch]$Apply
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Net.Http

function ConvertTo-ImportHashtable($Value) {
  if ($null -eq $Value) { return $null }
  if ($Value -is [System.Management.Automation.PSCustomObject]) {
    $result = @{}
    foreach ($property in $Value.PSObject.Properties) {
      $result[$property.Name] = ConvertTo-ImportHashtable $property.Value
    }
    return $result
  }
  if ($Value -is [System.Collections.IDictionary]) {
    $result = @{}
    foreach ($key in $Value.Keys) { $result[$key] = ConvertTo-ImportHashtable $Value[$key] }
    return $result
  }
  if ($Value -is [System.Array]) {
    $result = @()
    foreach ($item in $Value) { $result += ,(ConvertTo-ImportHashtable $item) }
    return ,$result
  }
  return $Value
}

function Write-JsonFile([string]$Path, $Value) {
  $temporaryPath = "$Path.tmp"
  $Value | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $temporaryPath -Encoding utf8
  Move-Item -LiteralPath $temporaryPath -Destination $Path -Force
}

function Get-ApiJson([string]$Path, [string]$Token) {
  $headers = @{ Authorization = "Bearer $Token" }
  return Invoke-RestMethod -Method Get -Uri "$script:BaseUrl$Path" -Headers $headers -TimeoutSec 120
}

function Send-ApiJson([string]$Path, $Body, [string]$Token) {
  $headers = @{ Authorization = "Bearer $Token" }
  $json = ConvertTo-Json -InputObject $Body -Depth 100 -Compress
  return Invoke-RestMethod -Method Post -Uri "$script:BaseUrl$Path" -Headers $headers -ContentType 'application/json' -Body $json -TimeoutSec 120
}

function Get-ExistingCaseReferences([string]$Token) {
  $references = @{}
  $page = 1
  do {
    $result = Get-ApiJson "/api/employers/list?page=$page&pageSize=50" $Token
    foreach ($employer in @($result.employers)) {
      $caseReference = [string]$employer.agency.caseReferenceNumber
      $refCode = [string]$employer.refCode
      if (-not [string]::IsNullOrWhiteSpace($caseReference) -and $refCode) { $references[$caseReference.Trim()] = $refCode }
    }
    $reportedTotal = [int]$result.total
    $pageSize = [int]$result.pageSize
    if ($pageSize -lt 1) { $pageSize = 50 }
    $page++
    if ($reportedTotal -gt 0) {
      $hasMore = (($page - 1) * $pageSize) -lt $reportedTotal
    } else {
      $hasMore = @($result.employers).Count -ge $pageSize
    }
  } while ($hasMore)
  return $references
}

function New-ContractPayload($Record) {
  $caseReference = ([string]$Record.reference_code).Trim()
  if ([string]::IsNullOrWhiteSpace($caseReference)) { throw 'A record has no case reference.' }
  if ([string]::IsNullOrWhiteSpace([string]$Record.employer_name)) { throw "Case reference $caseReference has no employer name." }

  $contractDate = ([string]$Record.contract_date).Trim()
  if ($contractDate -eq '-' -or $contractDate -match '^(?:N/A|NA|UNKNOWN)$') { $contractDate = '' }
  if ($contractDate) {
    try {
      $dateFormat = if ($contractDate -match '^\d{2}-\d{2}-\d{4}$') { 'dd-MM-yyyy' }
        elseif ($contractDate -match '^\d{2}/\d{2}/\d{4}$') { 'dd/MM/yyyy' }
        elseif ($contractDate -match '^\d{4}-\d{2}-\d{2}$') { 'yyyy-MM-dd' }
        else { throw 'Date format was not recognized.' }
      $parsedDate = [datetime]::ParseExact($contractDate, $dateFormat, [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::None)
      $contractDate = $parsedDate.ToString('yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)
    } catch {
      [void]$script:DateWarnings.Add("$caseReference -> $contractDate")
      $contractDate = ''
    }
  }

  $maidName = ([string]$Record.maid_name).Trim()
  if ($maidName -match '^(?:to be decided|-|unknown)$') { $maidName = '' }
  $maidReference = ([string]$Record.maid_ref).Trim()
  if ($maidReference -eq '-') { $maidReference = '' }

  return @{
    maid = @{ name = $maidName; referenceCode = $maidReference }
    agency = @{
      caseReferenceNumber = $caseReference
      contractDate = $contractDate
      bestmaidImport = @{ source = 'bestmaid'; sourceId = [string]$Record.source_id }
    }
    employer = @{ name = ([string]$Record.employer_name).Trim() }
    spouse = @{ name = ([string]$Record.spouse_name).Trim() }
    familyMembers = @()
    notificationDate = @{}
  }
}

function Save-State($State) { Write-JsonFile $script:StatePath $State }

function Upload-ZipEntry($Entry, [string]$Token) {
  $multipart = [System.Net.Http.MultipartFormDataContent]::new()
  $stream = $Entry.Open()
  try {
    $multipart.Add([System.Net.Http.StringContent]::new('Imported Contract Documents'), 'category')
    $fileContent = [System.Net.Http.StreamContent]::new($stream, 65536)
    $mimeType = if ([IO.Path]::GetExtension($Entry.FullName).Equals('.xlsx', [StringComparison]::OrdinalIgnoreCase)) {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    } else {
      'application/pdf'
    }
    $fileContent.Headers.ContentType = [System.Net.Http.Headers.MediaTypeHeaderValue]::new($mimeType)
    $multipart.Add($fileContent, 'file', [IO.Path]::GetFileName($Entry.FullName))
    $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, "$script:BaseUrl/api/employer-files")
    $request.Headers.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $Token)
    $request.Content = $multipart
    $response = $script:HttpClient.SendAsync($request, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    $text = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    if (-not $response.IsSuccessStatusCode) { throw "Upload failed for $($Entry.FullName): HTTP $([int]$response.StatusCode) $text" }
    $result = $text | ConvertFrom-Json
    if (-not $result.fileUrl) { throw "Upload response did not contain fileUrl for $($Entry.FullName)." }
    return @{ category = 'Imported Contract Documents'; fileName = [IO.Path]::GetFileName($Entry.FullName); fileUrl = [string]$result.fileUrl }
  } finally {
    $stream.Dispose()
    $multipart.Dispose()
  }
}

if (-not (Test-Path -LiteralPath $ManifestPath -PathType Leaf)) { throw "Manifest not found: $ManifestPath" }
if (-not (Test-Path -LiteralPath $ArchivePath -PathType Leaf)) { throw "ZIP archive not found: $ArchivePath" }
if (-not (Test-Path -LiteralPath $OutputDirectory -PathType Container)) { New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null }

$script:BaseUrl = $BaseUrl.TrimEnd('/')
$archiveFullPath = (Resolve-Path -LiteralPath $ArchivePath).Path
$manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding utf8 | ConvertFrom-Json
if ($manifest.schema -ne 'helped-web.contract-import/v1' -or -not ($manifest.records -is [array])) {
  throw 'The JSON file is not a supported Bestmaid contract import manifest.'
}

$recordsByFolder = @{}
$payloads = @{}
$script:DateWarnings = [System.Collections.Generic.List[string]]::new()
$referenceGroups = @{}
foreach ($record in $manifest.records) {
  $reference = ([string]$record.reference_code).Trim()
  $sourceId = ([string]$record.source_id).Trim()
  if (-not $reference -or -not $sourceId) { throw 'Every record must have a reference_code and source_id.' }
  if (-not $referenceGroups.ContainsKey($reference)) { $referenceGroups[$reference] = [System.Collections.Generic.List[object]]::new() }
  $referenceGroups[$reference].Add($record)
  $folder = "contracts/${reference}_${sourceId}".ToLowerInvariant()
  $recordsByFolder[$folder] = $record
}
$duplicateReferenceGroups = @($referenceGroups.Keys | Where-Object { $referenceGroups[$_].Count -gt 1 })
$duplicateReferences = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
foreach ($reference in $duplicateReferenceGroups) { [void]$duplicateReferences.Add([string]$reference) }
foreach ($reference in $referenceGroups.Keys) {
  if (-not $duplicateReferences.Contains([string]$reference)) { $payloads[$reference] = New-ContractPayload $referenceGroups[$reference][0] }
}

$archive = [IO.Compression.ZipFile]::OpenRead($archiveFullPath)
try {
  $entriesByReference = @{}
  $matchedArchiveFolders = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
  $archiveFileCount = 0
  $archiveBytes = [long]0
  $unmatchedArchiveFiles = 0
  foreach ($entry in $archive.Entries) {
    if ($entry.FullName.EndsWith('/')) { continue }
    $archiveFileCount++
    $archiveBytes += $entry.Length
    if ($entry.Length -gt 52428800) { throw "File exceeds the website's 50 MB per-file limit: $($entry.FullName)" }
    if ([IO.Path]::GetExtension($entry.FullName).ToLowerInvariant() -notin @('.pdf', '.xlsx')) { throw "Unsupported file type in ZIP: $($entry.FullName)" }
    $folder = $entry.FullName.Replace('\\', '/').Substring(0, $entry.FullName.LastIndexOf('/')).ToLowerInvariant()
    $record = $recordsByFolder[$folder]
    if (-not $record) { $unmatchedArchiveFiles++; continue }
    [void]$matchedArchiveFolders.Add($folder)
    $reference = [string]$record.reference_code
    if (-not $entriesByReference.ContainsKey($reference)) { $entriesByReference[$reference] = [System.Collections.Generic.List[object]]::new() }
    $entriesByReference[$reference].Add($entry)
  }

  $foldersWithFiles = $matchedArchiveFolders.Count
  $recordsWithoutFiles = @($manifest.records | Where-Object {
    $folder = ("contracts/$($_.reference_code)_$($_.source_id)").ToLowerInvariant()
    -not $matchedArchiveFolders.Contains($folder)
  }).Count
  $manifestListedPaths = @($manifest.records | ForEach-Object { @($_.documents).Count } | Measure-Object -Sum).Sum
  $summaryPath = Join-Path $OutputDirectory 'bestmaid-import-preflight.json'
  $preflight = @{
    manifestRecords = $manifest.records.Count
    archiveFileCount = $archiveFileCount
    archiveBytes = $archiveBytes
    recordsWithMatchingArchiveFiles = $foldersWithFiles
    recordsWithoutMatchingArchiveFiles = $recordsWithoutFiles
    archiveFilesWithoutMatchingRecord = $unmatchedArchiveFiles
    originalManifestListedPaths = $manifestListedPaths
    duplicateCaseReferenceGroups = $duplicateReferenceGroups.Count
    duplicateCaseReferences = @($duplicateReferenceGroups | Sort-Object)
    invalidOrUnsupportedDates = $script:DateWarnings.Count
    dateWarningExamples = @($script:DateWarnings | Select-Object -First 20)
    note = 'The live duplicate check runs after agency login. This command imports only fields present in the manifest and files present in matching ZIP folders.'
  }
  Write-JsonFile $summaryPath $preflight
  Write-Host "Preflight: $($manifest.records.Count) records, $archiveFileCount PDFs/XLSX files, $foldersWithFiles matching folders, $recordsWithoutFiles records without files."
  Write-Host "Archive payload size: $([math]::Round($archiveBytes / 1GB, 2)) GB. Unmatched archive files: $unmatchedArchiveFiles."
  Write-Host "Preflight report: $summaryPath"

  if (-not $Apply) {
    Write-Host 'Dry run only. No website records or files were changed. Re-run with -Apply to start the import.'
    return
  }

  Write-Host 'This writes imported contract records and PDFs to the production website.'
  $confirmation = Read-Host 'Type IMPORT TO PRODUCTION to continue'
  if ($confirmation -cne 'IMPORT TO PRODUCTION') { Write-Host 'Cancelled; no website records or files were changed.'; return }

  $username = Read-Host 'Agency login username'
  $securePassword = Read-Host 'Agency login password' -AsSecureString
  $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
  try { $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer) }
  $loginJson = @{ username = $username; password = $password } | ConvertTo-Json -Compress
  try {
    $login = Invoke-RestMethod -Method Post -Uri "$script:BaseUrl/api/agency-auth/login" -ContentType 'application/json' -Body $loginJson -TimeoutSec 60
  } catch {
    throw 'Agency login was rejected or unavailable. No contract records or PDFs were written. Verify access at the agency login page, then rerun with the current password.'
  }
  $password = $null
  $loginJson = $null
  $token = [string]$login.token
  if (-not $token) { throw 'Agency login did not return a session token.' }

  $script:HttpClient = [System.Net.Http.HttpClient]::new()
  $script:HttpClient.Timeout = [TimeSpan]::FromMinutes(10)
  $script:StatePath = Join-Path $OutputDirectory 'bestmaid-import-checkpoint.json'
  if (Test-Path -LiteralPath $script:StatePath) {
    $state = ConvertTo-ImportHashtable (Get-Content -LiteralPath $script:StatePath -Raw -Encoding utf8 | ConvertFrom-Json)
  } else {
    $state = @{ imported = @{}; skippedExisting = @{}; errors = @{}; updatedAt = (Get-Date).ToUniversalTime().ToString('o') }
  }

  $existingReferences = Get-ExistingCaseReferences $token
  $createdCount = 0
  $skippedCount = 0
  $attachedFileCount = 0
  $completedCount = 0

  foreach ($record in $manifest.records) {
    $reference = [string]$record.reference_code
    $sourceKey = "$reference|$($record.source_id)"
    if ($duplicateReferences.Contains($reference)) {
      $state.skippedExisting[$sourceKey] = 'Case reference appears more than once in the source export; resolve the source records before importing.'
      Save-State $state
      $skippedCount++
      continue
    }
    if ($state.imported.ContainsKey($sourceKey) -and $state.imported[$sourceKey].completed) {
      $completedCount++
      continue
    }
    if (-not $state.imported.ContainsKey($sourceKey)) {
      if ($existingReferences.ContainsKey($reference)) {
        $existingRefCode = [string]$existingReferences[$reference]
        $existingResult = Get-ApiJson "/api/employers/$([uri]::EscapeDataString($existingRefCode))" $token
        $existingRecord = $existingResult.employer
        $importMarker = $existingRecord.agency.bestmaidImport
        if ($importMarker.source -eq 'bestmaid' -and [string]$importMarker.sourceId -eq [string]$record.source_id) {
          $state.imported[$sourceKey] = @{
            refCode = $existingRefCode
            documents = @($existingRecord.documents)
            completed = $false
          }
          Save-State $state
        } else {
          $state.skippedExisting[$sourceKey] = 'Case reference already exists in this agency; record and files were not changed.'
          Save-State $state
          $skippedCount++
          continue
        }
      }
      if (-not $state.imported.ContainsKey($sourceKey)) {
        try {
          $created = Send-ApiJson '/api/employers' $payloads[$reference] $token
          $refCode = [string]$created.employer.refCode
          if (-not $refCode) { throw 'Record creation response did not include refCode.' }
          $state.imported[$sourceKey] = @{ refCode = $refCode; documents = @(); completed = $false }
          $existingReferences[$reference] = $refCode
          Save-State $state
          $createdCount++
        } catch {
          $state.errors[$sourceKey] = $_.Exception.Message
          Save-State $state
          throw "Stopped at case reference $reference after saving progress. See $($script:StatePath). $($_.Exception.Message)"
        }
      }
    }

    $entryList = @()
    if ($entriesByReference.ContainsKey($reference)) { $entryList = @($entriesByReference[$reference]) }
    $recordState = $state.imported[$sourceKey]
    $uploadedNames = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($document in @($recordState.documents)) { [void]$uploadedNames.Add([string]$document.fileName) }

    foreach ($entry in $entryList) {
      $fileName = [IO.Path]::GetFileName($entry.FullName)
      if ($uploadedNames.Contains($fileName)) { continue }
      try {
        $document = Upload-ZipEntry $entry $token
        $recordState.documents = @($recordState.documents) + @($document)
        [void]$uploadedNames.Add($fileName)
        $state.imported[$sourceKey] = $recordState
        Save-State $state
        $attachedFileCount++
      } catch {
        $state.errors[$sourceKey] = $_.Exception.Message
        Save-State $state
        throw "Stopped while uploading case reference $reference. Progress is checkpointed at $($script:StatePath). $($_.Exception.Message)"
      }
    }

    try {
      $payload = $payloads[$reference]
      $payload.existingRefCode = $recordState.refCode
      $payload.refCode = $recordState.refCode
      $payload.documents = @($recordState.documents)
      [void](Send-ApiJson '/api/employers' $payload $token)
      $recordState.completed = $true
      $recordState.documents = @()
      $state.imported[$sourceKey] = $recordState
      [void]$state.errors.Remove($sourceKey)
      Save-State $state
      $completedCount++
      if (($completedCount % 25) -eq 0) {
        Write-Host "Progress: $completedCount completed; $createdCount created this run; $attachedFileCount files uploaded; $skippedCount existing references skipped."
      }
    } catch {
      $state.errors[$sourceKey] = $_.Exception.Message
      Save-State $state
      throw "Stopped while attaching documents for case reference $reference. Progress is checkpointed at $($script:StatePath). $($_.Exception.Message)"
    }
  }

  $final = @{
    completedRecords = $completedCount
    createdThisRun = $createdCount
    uploadedFilesThisRun = $attachedFileCount
    skippedExisting = $state.skippedExisting.Count
    errors = $state.errors.Count
    checkpoint = $script:StatePath
    preflight = $summaryPath
  }
  $finalPath = Join-Path $OutputDirectory 'bestmaid-import-result.json'
  Write-JsonFile $finalPath $final
  Write-Host "Import finished. Completed records: $completedCount; created this run: $createdCount; files uploaded this run: $attachedFileCount; existing references skipped: $($state.skippedExisting.Count)."
  Write-Host "Result report: $finalPath"
  Write-Host 'Review skipped and missing-file counts before treating the import as complete.'
} finally {
  $archive.Dispose()
  if ($script:HttpClient) { $script:HttpClient.Dispose() }
}
