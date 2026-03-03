import hashlib
import secrets

class AuthManager:
    """
    Handles authentication, password hashing, and session management.
    """
    def __init__(self):
        self.sessions = {} # token -> username

    def hash_password(self, password, salt=None):
        if not salt:
            salt = secrets.token_hex(8)
        phash = hashlib.sha256((password + salt).encode()).hexdigest()
        return phash, salt

    def create_session(self, username):
        token = secrets.token_hex(16)
        self.sessions[token] = username
        return token

    def validate_session(self, token):
        return self.sessions.get(token)

    def logout(self, token):
        if token in self.sessions:
            del self.sessions[token]
