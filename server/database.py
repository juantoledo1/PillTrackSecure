import sqlite3
import os
import datetime

class DatabaseManager:
    """
    Handles all interactions with the SQLite database.
    Following SOLID: Responsibility is solely database management.
    """
    def __init__(self, db_path):
        self.db_path = db_path
        self._init_db()

    def _init_db(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Pills table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS pills (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_name TEXT,
                name TEXT,
                dosage_per_day REAL,
                current_stock REAL,
                unit TEXT,
                last_updated TEXT,
                UNIQUE(patient_name, name)
            )
        ''')
        
        # Users table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE,
                password_hash TEXT,
                salt TEXT
            )
        ''')
        
        conn.commit()
        conn.close()

    def get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def register_user(self, username, phash, salt):
        conn = self.get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("INSERT INTO users (username, password_hash, salt) VALUES (?, ?, ?)", 
                           (username, phash, salt))
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        finally:
            conn.close()

    def get_user(self, username):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT password_hash, salt FROM users WHERE username = ?", (username,))
        row = cursor.fetchone()
        conn.close()
        return row

    def has_users(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users LIMIT 1")
        row = cursor.fetchone()
        conn.close()
        return row is not None

    def get_pills(self, patient_name=None):
        conn = self.get_connection()
        cursor = conn.cursor()
        if patient_name:
            cursor.execute("SELECT * FROM pills WHERE patient_name = ?", (patient_name,))
        else:
            cursor.execute("SELECT * FROM pills")
        rows = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return rows

    def get_patients(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT DISTINCT patient_name FROM pills")
        patients = [row[0] for row in cursor.fetchall() if row[0]]
        conn.close()
        return patients

    def upsert_pill(self, data):
        conn = self.get_connection()
        cursor = conn.cursor()
        now = datetime.datetime.utcnow().isoformat()
        
        cursor.execute("SELECT id, current_stock FROM pills WHERE name = ? AND patient_name = ?", 
                       (data['name'], data['patient_name']))
        existing = cursor.fetchone()
        
        if existing:
            new_stock = existing['current_stock'] + data['current_stock']
            cursor.execute("""
                UPDATE pills SET current_stock=?, dosage_per_day=?, unit=?, last_updated=? 
                WHERE id=?
            """, (new_stock, data['dosage_per_day'], data['unit'], now, existing['id']))
        else:
            cursor.execute("""
                INSERT INTO pills (patient_name, name, dosage_per_day, current_stock, unit, last_updated)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (data['patient_name'], data['name'], data['dosage_per_day'], data['current_stock'], data['unit'], now))
        
        conn.commit()
        conn.close()

    def update_stock(self, pill_id, amount):
        conn = self.get_connection()
        cursor = conn.cursor()
        now = datetime.datetime.utcnow().isoformat()
        cursor.execute("UPDATE pills SET current_stock = current_stock + ?, last_updated = ? WHERE id = ?", 
                       (amount, now, pill_id))
        conn.commit()
        conn.close()

    def delete_pill(self, pill_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM pills WHERE id = ?", (pill_id,))
        conn.commit()
        conn.close()

    def delete_patient(self, patient_name):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM pills WHERE patient_name = ?", (patient_name,))
        conn.commit()
        conn.close()
