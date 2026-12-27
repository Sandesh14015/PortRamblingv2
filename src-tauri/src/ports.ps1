param()
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$session = (Get-Process -Id $PID).SessionId
$ErrorActionPreference = 'Stop'
$listeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue -ErrorVariable scanErrors)
if (!$listeners.Count -and $scanErrors -and $scanErrors[0].CategoryInfo.Category -ne 'ObjectNotFound') { throw $scanErrors[0] }
$processes = @{}
Get-CimInstance Win32_Process | ForEach-Object { $processes[[int]$_.ProcessId] = $_ }
$rows = foreach ($socket in $listeners) {
    $id = [int]$socket.OwningProcess
    $proc = $processes[$id]
    $stamp = if ($proc.CreationDate) { $proc.CreationDate.ToUniversalTime().Ticks.ToString() }
    $entry = $null
    $project = $null
    # Only replay a direct Node invocation with one absolute script argument.
    if ($proc.Name -eq 'node.exe' -and $proc.CommandLine -match '^\s*(?:"[^"]+"|\S+)\s+(?:"([^"]+)"|(\S+))\s*$') {
        $scriptPath = ($Matches[1] + $Matches[2])
        if ($scriptPath -match '^[A-Za-z]:\\.*\.(js|cjs|mjs)$' -and (Test-Path -LiteralPath $scriptPath -PathType Leaf)) {
            $entry = $scriptPath
            $dir = [IO.DirectoryInfo](Split-Path -LiteralPath $entry)
            while ($dir) {
                if (Test-Path -LiteralPath (Join-Path $dir.FullName 'package.json')) { $project = $dir.FullName; break }
                $dir = $dir.Parent
            }
        }
    }
    $allowed = $false
    if ($stamp -and $proc.SessionId -eq $session -and $proc.Name -in @('node.exe','python.exe','deno.exe','bun.exe')) {
        $owner = Invoke-CimMethod -InputObject $proc -MethodName GetOwnerSid -ErrorAction SilentlyContinue
        $allowed = $owner.Sid -eq [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    }
    if ($env:PR_ACTION -ne 'list' -and $id -eq [int]$env:PR_PID -and $socket.LocalPort -eq [int]$env:PR_PORT -and $stamp -eq $env:PR_STAMP -and $allowed) {
        $target = [Diagnostics.Process]::GetProcessById($id)
        $null = $target.Handle
        if ([Math]::Abs($target.StartTime.ToUniversalTime().Ticks - [long]$stamp) -ge 10) { throw 'Process identity changed. Refresh the list.' }
        if ($env:PR_ACTION -eq 'restart' -and !($entry -and $project -and $proc.ExecutablePath)) { throw 'No supported restart command.' }
        $target.Kill()
        if (!$target.WaitForExit(5000)) { throw 'Process did not exit.' }
        if ($env:PR_ACTION -eq 'restart') {
            Start-Process -FilePath $proc.ExecutablePath -ArgumentList ('"' + $entry + '"') -WorkingDirectory $project -WindowStyle Hidden
        }
        return
    }
    if ($env:PR_ACTION -ne 'list') { continue }
    [pscustomobject]@{address=$socket.LocalAddress; port=$socket.LocalPort; pid=$id; name=$proc.Name; stamp=$stamp; project=$project; stop=$allowed; restart=[bool]($allowed -and $entry -and $project -and $proc.ExecutablePath)}
}
if ($env:PR_ACTION -ne 'list') { throw 'Listener changed or process cannot be managed. Refresh the list.' }
ConvertTo-Json -InputObject @($rows | Sort-Object port,address) -Compress
