param([Parameter(Mandatory=$true)][uri]$Origin)
$ErrorActionPreference = 'Stop'
if ($Origin.Scheme -ne 'https' -or $Origin.UserInfo -or $Origin.PathAndQuery -ne '/' -or $Origin.Fragment) {
    throw 'Provide an HTTPS origin without credentials, path, query or fragment.'
}
$prior = $env:YORU_ORIGIN
try {
    $env:YORU_ORIGIN = $Origin.GetLeftPart([System.UriPartial]::Authority)
    node (Join-Path $PSScriptRoot '../server.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Yoru stopped. Check the owner setup and server output.' }
} finally {
    $env:YORU_ORIGIN = $prior
}
