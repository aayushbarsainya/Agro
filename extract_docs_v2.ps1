
Add-Type -AssemblyName System.IO.Compression.FileSystem
$docs = Get-ChildItem "d:\AgroGaurd\*.docx"
$outDir = "d:\AgroGaurd\docs_txt"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }

foreach ($doc in $docs) {
    $tempZip = Join-Path $outDir ($doc.BaseName + ".zip")
    $tempExtract = Join-Path $outDir ($doc.BaseName + "_extract")
    
    try {
        Copy-Item $doc.FullName $tempZip -Force
        if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
        
        Expand-Archive -Path $tempZip -DestinationPath $tempExtract -Force
        
        $xmlPath = Join-Path $tempExtract "word/document.xml"
        if (Test-Path $xmlPath) {
            $xml = [xml](Get-Content $xmlPath)
            $ns = @{w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            $nodes = Select-Xml -Xml $xml -XPath "//w:p" -Namespace $ns
            $text = $nodes | ForEach-Object { $_.Node.InnerText }
            $outFile = Join-Path $outDir ($doc.BaseName + ".txt")
            $text | Out-File -FilePath $outFile -Encoding utf8
        }
    } catch {
        Write-Host "Error processing $($doc.Name): $_"
    } finally {
        if (Test-Path $tempZip) { Remove-Item -Force $tempZip }
        if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
    }
}
Write-Host "Extraction complete."
