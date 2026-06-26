require 'webrick'
port = (ENV['PORT'] || 8765).to_i
root = File.expand_path('..', __FILE__)
server = WEBrick::HTTPServer.new(Port: port, DocumentRoot: root)
trap('INT') { server.shutdown }
server.start
