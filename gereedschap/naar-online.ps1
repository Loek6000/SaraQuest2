# Zet de laatst gecommitte versie ook op de familielink: https://loek6000.github.io/SaraQuest-online/
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$tmp = Join-Path $env:TEMP ('saraquest-online-' + [guid]::NewGuid())
$zip = "$tmp.zip"
git clone --quiet https://github.com/Loek6000/SaraQuest-online.git $tmp
if ($LASTEXITCODE -ne 0) { throw 'Ophalen mislukt.' }
git -C $root archive --format=zip -o $zip HEAD . ':(exclude)gereedschap' ':(exclude)Spelen.cmd' ':(exclude).gitignore'
if ($LASTEXITCODE -ne 0) { throw 'Inpakken mislukt.' }
Get-ChildItem $tmp -Force | Where-Object Name -ne '.git' | Remove-Item -Recurse -Force
Expand-Archive $zip $tmp -Force
if (-not (Test-Path (Join-Path $tmp '.nojekyll'))) { New-Item -ItemType File (Join-Path $tmp '.nojekyll') | Out-Null }
git -C $tmp config user.name 'Loek6000'
git -C $tmp config user.email '136860256+Loek6000@users.noreply.github.com'
git -C $tmp add -A
git -C $tmp diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    git -C $tmp commit --quiet -m 'SaraQuest bijgewerkt'
    git -C $tmp push --quiet origin HEAD:main
    if ($LASTEXITCODE -ne 0) { throw 'Versturen mislukt.' }
    Write-Output 'Online bijgewerkt (na ongeveer een minuut zichtbaar).'
} else { Write-Output 'Online is al bij.' }
Remove-Item $tmp, $zip -Recurse -Force
