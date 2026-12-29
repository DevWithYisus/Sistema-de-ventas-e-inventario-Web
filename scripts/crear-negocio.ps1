# Crea un negocio con su administrador en el sistema publicado.
# Ejecutalo en TU ventana de PowerShell: pide las claves ocultas, no las muestra ni las guarda.
#
#   powershell -ExecutionPolicy Bypass -File scripts\crear-negocio.ps1 -Api https://TU-API.up.railway.app
#
# (Sin tildes en este archivo: Windows PowerShell 5.1 las muestra mal si no hay BOM.)
param(
    [Parameter(Mandatory = $true)][string]$Api,
    [string]$Codigo = 'mininos',
    [string]$Nombre = "Minino's Pet Shop",
    [string]$Usuario = 'admin',
    [string]$NombreUsuario = 'Administrador'
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Api = $Api.TrimEnd('/')
if ($Api -notmatch '^https://' -and $Api -notmatch '^http://localhost(:\d+)?$') {
    throw 'La direccion debe empezar por https:// para que la clave viaje cifrada.'
}

function ConvertTo-TextoPlano([securestring]$Segura) {
    $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Segura)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

Write-Host "Negocio: $Nombre ($Codigo)   Usuario: $Usuario   API: $Api"
$plataforma = ConvertTo-TextoPlano (Read-Host 'Clave de plataforma (variable Plataforma__Clave en Railway)' -AsSecureString)
$clave = ConvertTo-TextoPlano (Read-Host "Contrasena nueva para $Usuario" -AsSecureString)
$repetida = ConvertTo-TextoPlano (Read-Host 'Repite la contrasena' -AsSecureString)

if ($clave -cne $repetida) { throw 'Las contrasenas no coinciden.' }
if ($clave.Length -lt 12 -or $clave -notmatch '[A-Za-z]' -or $clave -notmatch '[0-9]') {
    throw 'Usa al menos 12 caracteres, con letras y numeros.'
}

$cuerpo = @{
    codigo = $Codigo; nombre = $Nombre
    adminUsuario = $Usuario; adminNombre = $NombreUsuario; adminPassword = $clave
} | ConvertTo-Json

try {
    Invoke-RestMethod -Method Post -Uri "$Api/api/plataforma/negocios" -ContentType 'application/json; charset=utf-8' `
        -Headers @{ 'X-Plataforma-Key' = $plataforma.Trim() } -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo)) | Out-Null
    Write-Host "Listo: ya puedes entrar con el usuario '$Usuario'." -ForegroundColor Green
}
catch {
    $estado = 0
    if ($_.Exception.Response) { $estado = [int]$_.Exception.Response.StatusCode }
    switch ($estado) {
        401 { Write-Host 'Clave de plataforma incorrecta.' -ForegroundColor Red }
        409 { Write-Host "El negocio '$Codigo' ya existe." -ForegroundColor Red }
        429 { Write-Host 'Demasiados intentos. Espera un minuto.' -ForegroundColor Red }
        default { Write-Host "No se pudo crear (estado $estado). $($_.Exception.Message)" -ForegroundColor Red }
    }
    exit 1
}
finally {
    $clave = $repetida = $plataforma = $cuerpo = $null
}
