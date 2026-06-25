$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:8000/")

Write-Host "--------------------------------------------------"
Write-Host "SnackZilla Static Server"
Write-Host "Hosting folder: $PSScriptRoot"
Write-Host "Access URL: http://localhost:8000/"
Write-Host "--------------------------------------------------"

try {
    $listener.Start()
    Write-Host "Server successfully started and listening..."
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") { $urlPath = "/index.html" }
        
        # Build local file path
        # Replace forward slashes with backward slashes for Windows path joining
        $cleanUrlPath = $urlPath.Replace("/", "\")
        $filePath = Join-Path $PSScriptRoot $cleanUrlPath
        
        if (Test-Path $filePath -PathType Leaf) {
            try {
                $bytes = [System.IO.File]::ReadAllBytes($filePath)
                
                # Determine Content-Type
                if ($urlPath.EndsWith(".html")) { $response.ContentType = "text/html; charset=utf-8" }
                elseif ($urlPath.EndsWith(".css")) { $response.ContentType = "text/css; charset=utf-8" }
                elseif ($urlPath.EndsWith(".js")) { $response.ContentType = "application/javascript; charset=utf-8" }
                elseif ($urlPath.EndsWith(".jpg") -or $urlPath.EndsWith(".jpeg")) { $response.ContentType = "image/jpeg" }
                elseif ($urlPath.EndsWith(".png")) { $response.ContentType = "image/png" }
                elseif ($urlPath.EndsWith(".ico")) { $response.ContentType = "image/x-icon" }
                
                # Add CORS headers just in case
                $response.Headers.Add("Access-Control-Allow-Origin", "*")
                
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } catch {
                Write-Host "Error reading file $filePath : $_"
                $response.StatusCode = 500
            }
        } else {
            # File not found
            $response.StatusCode = 404
            $errorBytes = [System.Text.Encoding]::UTF8.GetBytes("File Not Found")
            $response.OutputStream.Write($errorBytes, 0, $errorBytes.Length)
        }
        
        $response.Close()
    }
} catch {
    Write-Host "Server exception: $_"
} finally {
    if ($listener -ne $null) {
        $listener.Stop()
        $listener.Close()
    }
    Write-Host "Server stopped."
}
