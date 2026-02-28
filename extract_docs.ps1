
Add-Type -AssemblyName System.IO.Compression.FileSystem
$docs = Get-ChildItem "d:\AgroGaurd\*.docx"
$outDir = "d:\tmp\agroguard_docs_txt"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }

foreach ($doc in $docs) {
    $temp = Join-Path $outDir ($doc.BaseName + "_temp")
    if (Test-Path $temp) { Remove-Item -Recurse -Force $temp }
    
    try {
        Expand-Archive -Path $doc.FullName -DestinationPath $temp -Force
        $xmlPath = Join-Path $temp "word/document.xml"
        if (Test-Path $xmlPath) {
            $xml = [xml](Get-Content $xmlPath)
            # Simple text extraction, might miss some formatting but good enough for reading
            # Combining all text nodes
            $ns = @{w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
            $nodes = Select-Xml -Xml $xml -XPath "//w:p" -Namespace $ns
            $text = $nodes | ForEach-Object { $_.Node.InnerText }
            $outFile = Join-Path $outDir ($doc.BaseName + ".txt")
            $text | Out-File -FilePath $outFile -Encoding utf8
        }
    } catch {
        Write-Host "Error processing $($doc.Name): $_"
    } finally {
        if (Test-Path $temp) { Remove-Item -Recurse -Force $temp }
    }
}
Write-Host "Extraction complete."
