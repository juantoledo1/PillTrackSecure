import http.server
import json
import datetime
import os
from urllib.parse import urlparse, parse_qs

class PillRequestHandler(http.server.SimpleHTTPRequestHandler):
    """
    HTTP Request Handler that delegates logic to managers.
    SOLID: Single Responsibility - Routing and HTTP response handling.
    """
    db = None
    auth = None

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        super().end_headers()

    def get_user_from_auth(self):
        auth_header = self.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            return self.auth.validate_session(token)
        return None

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        
        # Public Static Files
        if not parsed.path.startswith('/api/'):
            return self.serve_static(parsed.path)

        # Secure API
        user = self.get_user_from_auth()
        if not user:
            return self.send_json({"error": "Unauthorized"}, 401)

        if parsed.path == '/api/pills':
            params = parse_qs(parsed.query)
            patient = params.get('patient', [None])[0]
            pills = self.db.get_pills(patient)
            for p in pills:
                p['end_date'] = self.calculate_end_date(p['current_stock'], p['dosage_per_day'])
            return self.send_json(pills)
            
        elif parsed.path == '/api/patients':
            return self.send_json(self.db.get_patients())

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        data = json.loads(self.rfile.read(content_length))

        # Public API: Auth
        if self.path == '/api/register':
            if self.db.has_users():
                return self.send_json({"error": "Registration closed. Admin already exists."}, 403)
            
            phash, salt = self.auth.hash_password(data['password'])
            if self.db.register_user(data['username'], phash, salt):
                return self.send_json({"message": "User registered successfully"})
            return self.send_json({"error": "Registration failed"}, 400)

        if self.path == '/api/login':
            user_data = self.db.get_user(data['username'])
            if user_data:
                phash, _ = self.auth.hash_password(data['password'], user_data['salt'])
                if phash == user_data['password_hash']:
                    token = self.auth.create_session(data['username'])
                    return self.send_json({"token": token})
            return self.send_json({"error": "Invalid credentials"}, 401)

        # Secure API
        user = self.get_user_from_auth()
        if not user: return self.send_json({"error": "Unauthorized"}, 401)

        if self.path == '/api/pills':
            self.db.upsert_pill(data)
            return self.send_json({"status": "ok"})

    def do_PATCH(self):
        user = self.get_user_from_auth()
        if not user: return self.send_json({"error": "Unauthorized"}, 401)

        if self.path.startswith('/api/pills/'):
            pill_id = self.path.split('/')[-1]
            content_length = int(self.headers.get('Content-Length', 0))
            data = json.loads(self.rfile.read(content_length))
            self.db.update_stock(pill_id, data['current_stock'])
            return self.send_json({"status": "ok"})

    def do_DELETE(self):
        user = self.get_user_from_auth()
        if not user: return self.send_json({"error": "Unauthorized"}, 401)

        if self.path.startswith('/api/pills/'):
            self.db.delete_pill(self.path.split('/')[-1])
        elif self.path.startswith('/api/patients/'):
            import urllib.parse
            name = urllib.parse.unquote(self.path.split('/')[-1])
            self.db.delete_patient(name)
        return self.send_json({"status": "ok"})

    def serve_static(self, path):
        if path == '/' or path == '': path = '/index.html'
        full_path = os.path.join(os.getcwd(), 'static', path.lstrip('/'))
        if os.path.exists(full_path):
            self.path = '/static' + path
            return super().do_GET()
        else:
            self.send_error(404)

    def calculate_end_date(self, stock, dose):
        if dose <= 0: return None
        days = stock / dose
        return (datetime.datetime.now() + datetime.timedelta(days=days)).isoformat()
