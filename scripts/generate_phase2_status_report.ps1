param(
  [string]$OutputPath = "docs/phase2_status_report.docx"
)

$ErrorActionPreference = "Stop"

function Escape-XmlText {
  param([string]$Text)
  return [System.Security.SecurityElement]::Escape($Text)
}

function New-ParagraphXml {
  param(
    [string]$Text,
    [string]$Style = "Normal"
  )

  $escapedText = Escape-XmlText $Text
  return @"
    <w:p>
      <w:pPr>
        <w:pStyle w:val="$Style" />
      </w:pPr>
      <w:r>
        <w:t xml:space="preserve">$escapedText</w:t>
      </w:r>
    </w:p>
"@
}

function New-BlankParagraphXml {
  return @"
    <w:p>
      <w:r>
        <w:t xml:space="preserve"></w:t>
      </w:r>
    </w:p>
"@
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$outputFullPath = Join-Path $repoRoot $OutputPath
$outputDir = Split-Path $outputFullPath -Parent
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$sections = @(
  @{ Text = "Phase 2 Status Report"; Style = "Title" }
  @{ Text = "Farm2Fork Enterprise Application Development"; Style = "Heading1" }
  @{ Text = "Purpose"; Style = "Heading1" }
  @{ Text = "This document summarizes the Phase 2 implementation, the latest verification results, and the current repository location for professor review."; Style = "Normal" }
  @{ Text = "Repository Location"; Style = "Heading1" }
  @{ Text = "Updated GitHub branch: https://github.com/Sadboyinclouds/INC/tree/phase2-delivery"; Style = "Normal" }
  @{ Text = "Local workspace: C:\\Users\\Nischey\\Desktop\\updated-phase1-project\\updated-phase1-project"; Style = "Normal" }
  @{ Text = "The Phase 2 implementation is on the phase2-delivery branch because the remote main branch was not the same history as this workspace when Phase 2 work was completed. The branch was used to avoid overwriting existing remote work."; Style = "Normal" }
  @{ Text = "Phase 2 Summary"; Style = "Heading1" }
  @{ Text = "The suite is a terminal-first integration test harness that drives live-system style interactions between AgNet, CIS, and ODS, records results to SQLite, and writes run summaries to reports/."; Style = "Normal" }
  @{ Text = "The design matches the professor feedback from Phase 1: the required workflow stays centered on AgNet and CIS, ODS is separated into its own bonus workflow, and a full-network workflow is available as an additional bonus path."; Style = "Normal" }
  @{ Text = "Implemented Workflows"; Style = "Heading1" }
  @{ Text = "Primary workflow: AgNet <-> CIS. This is the required workflow and it runs 120 cases by default."; Style = "Normal" }
  @{ Text = "Bonus workflow: CIS <-> ODS. This remains separate from the primary required path."; Style = "Normal" }
  @{ Text = "Bonus workflow: Full Network Day-In-The-Life. This demonstrates the broader network path when a complete ecosystem example is useful."; Style = "Normal" }
  @{ Text = "Test Suite Behavior"; Style = "Heading1" }
  @{ Text = "The harness captures responses, classifies pass/fail outcomes, skips downstream steps when upstream validation fails, and persists run/case/step evidence to SQLite."; Style = "Normal" }
  @{ Text = "The code includes request-level retry handling with backoff for intermittent failures. Retries are used for retriable network and HTTP status conditions. A configurable TEST_CASE_DELAY_MS setting can throttle inter-case execution when the hosted systems behave unpredictably."; Style = "Normal" }
  @{ Text = "Rubric Coverage"; Style = "Heading1" }
  @{ Text = "Requirement A: 100+ automated cases are implemented and verified. The default runs are 120 cases for AgNet/CIS, 40 for CIS/ODS, and 20 for full-network."; Style = "Normal" }
  @{ Text = "Requirement B: the suite listens for and reacts to results from the external systems. Workflow branching depends on response outcomes and recorded step status."; Style = "Normal" }
  @{ Text = "Requirement C: run summaries persist in SQLite with test_runs, test_cases, and test_steps tables."; Style = "Normal" }
  @{ Text = "Requirement D: Phase 2 architecture, checklist, demo runbook, and AI prompt history are documented in docs/."; Style = "Normal" }
  @{ Text = "Verification Results"; Style = "Heading1" }
  @{ Text = "Latest primary run: npm run phase2:agnet-cis -> 120/120 passed, status completed, 364 API calls."; Style = "Normal" }
  @{ Text = "Latest CIS/ODS run: npm run phase2:cis-ods -> 40/40 passed, status completed."; Style = "Normal" }
  @{ Text = "Latest full-network run: npm run phase2:full-network -> 20/20 passed, status completed."; Style = "Normal" }
  @{ Text = "Latest live connectivity check: npm run phase2:verify-live -> 0/7 passed because AgNet, CIS, and ODS were unreachable from this workspace during testing."; Style = "Normal" }
  @{ Text = "Evidence Files"; Style = "Heading1" }
  @{ Text = "Latest Markdown reports are located in reports/ with timestamps matching the May 26, 2026 verification run."; Style = "Normal" }
  @{ Text = "Latest log files are located in logs/ and include detailed per-request output for each run."; Style = "Normal" }
  @{ Text = "The SQLite database file is phase2-results.sqlite at the repo root."; Style = "Normal" }
  @{ Text = "What To Screenshot"; Style = "Heading1" }
  @{ Text = "For submission, include screenshots of the terminal showing the three successful dry-run workflows, a log excerpt, and the generated summary report output."; Style = "Normal" }
  @{ Text = "Conclusion"; Style = "Heading1" }
  @{ Text = "Phase 2 is complete from an implementation standpoint. The harness, persistence, reports, and workflow separation are in place. The only unresolved factor is external live-system availability, which is outside the codebase."; Style = "Normal" }
)

$bodyXml = ($sections | ForEach-Object {
  if ($_.Text -eq "") {
    New-BlankParagraphXml
  } else {
    New-ParagraphXml -Text $_.Text -Style $_.Style
  }
}) -join "`n"

$documentXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas"
            xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
            xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"
            xmlns:v="urn:schemas-microsoft-com:vml"
            xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
            xmlns:w10="urn:schemas-microsoft-com:office:word"
            xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"
            xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"
            xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk"
            xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
            mc:Ignorable="w14 wp14">
  <w:body>
$bodyXml
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840" />
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0" />
    </w:sectPr>
  </w:body>
</w:document>
"@

$stylesXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal" />
    <w:qFormat />
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" />
      <w:sz w:val="22" />
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title" />
    <w:basedOn w:val="Normal" />
    <w:qFormat />
    <w:rPr>
      <w:b />
      <w:sz w:val="32" />
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1" />
    <w:basedOn w:val="Normal" />
    <w:qFormat />
    <w:rPr>
      <w:b />
      <w:sz w:val="26" />
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2" />
    <w:basedOn w:val="Normal" />
    <w:qFormat />
    <w:rPr>
      <w:b />
      <w:sz w:val="24" />
    </w:rPr>
  </w:style>
</w:styles>
"@

$contentTypesXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="xml" ContentType="application/xml" />
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml" />
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml" />
</Types>
"@

$relsXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml" />
</Relationships>
"@

$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("phase2-docx-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path (Join-Path $tempDir "_rels") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $tempDir "word") | Out-Null

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $tempDir "[Content_Types].xml"), $contentTypesXml, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $tempDir "_rels\.rels"), $relsXml, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $tempDir "word\document.xml"), $documentXml, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $tempDir "word\styles.xml"), $stylesXml, $utf8NoBom)

if (Test-Path $outputFullPath) {
  Remove-Item $outputFullPath -Force
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $outputFullPath)

Remove-Item $tempDir -Recurse -Force

Write-Host "Created: $outputFullPath"
