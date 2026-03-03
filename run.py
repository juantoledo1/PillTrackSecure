import socketserver
import os
from server.database import DatabaseManager
from server.auth import AuthManager
from server.handlers import PillRequestHandler

# Configuration
PORT = 8000
DB_DIR = "data"
DB_PATH = os.path.join(DB_DIR, "pills.db")

def main():
    # Ensure data directory exists for the database
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)

    # Initialize managers (Dependency Injection Pattern)
    db_manager = DatabaseManager(DB_PATH)
    auth_manager = AuthManager()

    # Pass managers to the handler class (Class Attributes as a simple way in http.server)
    PillRequestHandler.db = db_manager
    PillRequestHandler.auth = auth_manager

    # Start Server
    socketserver.TCPServer.allow_reuse_address = True
    print(f"--- PillTrack Pro SECURE ---")
    print(f"Server running at: http://localhost:{PORT}")
    print(f"Database located at: {DB_PATH}")
    
    with socketserver.TCPServer(("", PORT), PillRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")

if __name__ == "__main__":
    main()
