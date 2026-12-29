from threading import Thread
from websockets.sync.server import serve
from websockets.sync.client import connect

# Server: send three switch events to a connected client.
def publish(socket):
    for event in ("1 OFF", "2 ON", "3 OFF"):
        socket.send(event)

# Client: read until the server closes the connection.
def listen(url):
    with connect(url, open_timeout=5) as socket:
        return list(socket)

if __name__ == "__main__":
    with serve(publish, "127.0.0.1", 0) as server:
        port = server.socket.getsockname()[1]
        Thread(target=server.serve_forever, daemon=True).start()
        print(listen(f"ws://127.0.0.1:{port}"))
