# Genera las miniaturas y data/fotos.json a partir de las carpetas de fotos/.
# Uso (desde la carpeta del repo):  powershell -ExecutionPolicy Bypass -File herramientas\generar.ps1
# Cada subcarpeta de fotos\ es un viaje: fotos\2026-12-verano-punta-del-este\IMG_001.jpg ...
Add-Type -AssemblyName System.Drawing

$raiz = Split-Path -Parent $PSScriptRoot
$fotos = Join-Path $raiz 'fotos'
$minis = Join-Path $raiz 'miniaturas'
$ancho = 480
$ext = '.jpg', '.jpeg', '.png', '.webp'
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$calidad = New-Object System.Drawing.Imaging.EncoderParameters 1
$calidad.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 80L

function Nombre-Viaje($slug) {
    $t = ($slug -replace '[-_]+', ' ').Trim()
    if ($t.Length) { $t.Substring(0, 1).ToUpper() + $t.Substring(1) } else { $slug }
}

function Hacer-Mini($origen, $destino) {
    if ((Test-Path $destino) -and (Get-Item $destino).LastWriteTime -ge (Get-Item $origen).LastWriteTime) { return }
    $img = [System.Drawing.Image]::FromFile($origen)
    try {
        # respeta la rotacion guardada por el celular (EXIF)
        if ($img.PropertyIdList -contains 0x0112) {
            switch ($img.GetPropertyItem(0x0112).Value[0]) {
                3 { $img.RotateFlip('Rotate180FlipNone') }
                6 { $img.RotateFlip('Rotate90FlipNone') }
                8 { $img.RotateFlip('Rotate270FlipNone') }
            }
        }
        $w = [Math]::Min($ancho, $img.Width)
        $h = [int]($img.Height * $w / $img.Width)
        $bmp = New-Object System.Drawing.Bitmap $w, $h
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'
        $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose()
        New-Item -ItemType Directory -Force (Split-Path $destino) | Out-Null
        $bmp.Save($destino, $jpeg, $calidad); $bmp.Dispose()
    } finally { $img.Dispose() }
}

$viajes = @()
if (Test-Path $fotos) {
    foreach ($dir in Get-ChildItem $fotos -Directory | Sort-Object Name -Descending) {
        $lista = @()
        foreach ($f in Get-ChildItem $dir.FullName -File | Where-Object { $ext -contains $_.Extension.ToLower() } | Sort-Object Name) {
            $mini = Join-Path $minis "$($dir.Name)\$([IO.Path]::GetFileNameWithoutExtension($f.Name)).jpg"
            Hacer-Mini $f.FullName $mini
            $lista += [ordered]@{
                id = "$($dir.Name)/$($f.Name)"
                m  = "miniaturas/$($dir.Name)/$([IO.Path]::GetFileNameWithoutExtension($f.Name)).jpg"
                f  = "fotos/$($dir.Name)/$($f.Name)"
            }
        }
        if ($lista.Count) { $viajes += [ordered]@{ slug = $dir.Name; nombre = (Nombre-Viaje $dir.Name); fotos = $lista } }
    }
}
$datos = Join-Path $raiz 'data'
New-Item -ItemType Directory -Force $datos | Out-Null
$json = [ordered]@{ viajes = $viajes } | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText((Join-Path $datos 'fotos.json'), $json, (New-Object System.Text.UTF8Encoding $false))
"Listo: $($viajes.Count) viajes, $(($viajes | ForEach-Object { $_.fotos.Count } | Measure-Object -Sum).Sum) fotos."
