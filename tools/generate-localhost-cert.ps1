param(
  [string]$OutputDir = (Join-Path $PSScriptRoot "..\.certs"),
  [switch]$Force,
  [switch]$Trust
)

$ErrorActionPreference = "Stop"

function Convert-ToPem {
  param(
    [Parameter(Mandatory = $true)][string]$Label,
    [Parameter(Mandatory = $true)][byte[]]$Bytes
  )

  $base64 = [Convert]::ToBase64String($Bytes)
  $lines = for ($i = 0; $i -lt $base64.Length; $i += 64) {
    $length = [Math]::Min(64, $base64.Length - $i)
    $base64.Substring($i, $length)
  }

  return @(
    "-----BEGIN $Label-----"
    $lines
    "-----END $Label-----"
  ) -join [Environment]::NewLine
}

function Export-PrivateKeyBytes {
  param(
    [Parameter(Mandatory = $true)]$Rsa
  )

  if ($Rsa.PSObject.Methods.Name -contains "ExportPkcs8PrivateKey") {
    return $Rsa.ExportPkcs8PrivateKey()
  }

  if (($Rsa -is [System.Security.Cryptography.RSACng]) -and $Rsa.Key) {
    return $Rsa.Key.Export([System.Security.Cryptography.CngKeyBlobFormat]::Pkcs8PrivateBlob)
  }

  throw "This PowerShell/.NET runtime cannot export the private key in PKCS#8 format."
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$certPath = Join-Path $OutputDir "localhost-cert.pem"
$keyPath = Join-Path $OutputDir "localhost-key.pem"

if ((Test-Path $certPath) -and (Test-Path $keyPath) -and -not $Force) {
  Write-Host "Localhost certificate already exists at $OutputDir"
  exit 0
}

$rsa = [System.Security.Cryptography.RSA]::Create(2048)
$hashAlgorithm = [System.Security.Cryptography.HashAlgorithmName]::SHA256
$padding = [System.Security.Cryptography.RSASignaturePadding]::Pkcs1
$request = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new(
  "CN=localhost",
  $rsa,
  $hashAlgorithm,
  $padding
)

$san = [System.Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
$san.AddDnsName("localhost")
$san.AddDnsName("127.0.0.1")
$san.AddIpAddress([System.Net.IPAddress]::Parse("127.0.0.1"))

$request.CertificateExtensions.Add($san.Build())
$request.CertificateExtensions.Add(
  [System.Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false, $false, 0, $false)
)
$request.CertificateExtensions.Add(
  [System.Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new(
    [System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::DigitalSignature -bor
    [System.Security.Cryptography.X509Certificates.X509KeyUsageFlags]::KeyEncipherment,
    $false
  )
)
$request.CertificateExtensions.Add(
  [System.Security.Cryptography.X509Certificates.X509SubjectKeyIdentifierExtension]::new($request.PublicKey, $false)
)

$notBefore = [DateTimeOffset]::UtcNow.AddDays(-1)
$notAfter = [DateTimeOffset]::UtcNow.AddYears(2)
$certificate = $request.CreateSelfSigned($notBefore, $notAfter)
$certificate = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new(
  $certificate.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx)
)

$certPem = Convert-ToPem -Label "CERTIFICATE" -Bytes $certificate.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert)
$keyPem = Convert-ToPem -Label "PRIVATE KEY" -Bytes (Export-PrivateKeyBytes -Rsa $rsa)

Set-Content -Path $certPath -Value $certPem -Encoding ascii
Set-Content -Path $keyPath -Value $keyPem -Encoding ascii

if ($Trust) {
  $store = [System.Security.Cryptography.X509Certificates.X509Store]::new("Root", "CurrentUser")
  $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
  $store.Add($certificate)
  $store.Close()
  Write-Host "Trusted localhost certificate in CurrentUser\\Root."
}

Write-Host "Generated localhost TLS certificate:"
Write-Host "  Certificate: $certPath"
Write-Host "  Private key: $keyPath"
Write-Host "Use -Trust to add it to the CurrentUser trusted root store."
