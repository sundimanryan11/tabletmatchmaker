import os, http.server, socketserver

PORT = int(os.environ.get('PORT', 8765))
Handler = http.server.SimpleHTTPRequestHandler
Handler.extensions_map.update({'.csv': 'text/csv'})

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"Serving on port {PORT}")
    httpd.serve_forever()
