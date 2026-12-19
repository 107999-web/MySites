param([string]$pptx, [string]$outDir)
$pptx = (Resolve-Path $pptx).Path
New-Item -ItemType Directory -Force $outDir | Out-Null
$outDir = (Resolve-Path $outDir).Path
Get-ChildItem $outDir -Filter *.png | Remove-Item
$app = New-Object -ComObject PowerPoint.Application
$p = $app.Presentations.Open($pptx, $true, $false, $false)
$i = 1
foreach ($s in $p.Slides) { $s.Export((Join-Path $outDir ("s{0:D2}.png" -f $i)), "PNG", 1600, 900); $i++ }
$p.Close(); $app.Quit()
"exported $($i-1)"
