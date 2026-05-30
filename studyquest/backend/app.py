"""StudyQuest Flask backend - gamified study tracker."""
import os, sqlite3, random, datetime, hashlib, secrets
from functools import wraps
from flask import Flask, request, jsonify, session, send_from_directory, g
from flask_cors import CORS

BASE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.join(os.path.dirname(BASE), "frontend")
DB_PATH = os.path.join(BASE, "studyquest.db")

app = Flask(__name__, static_folder=FRONTEND, static_url_path="")
app.secret_key = os.environ.get("SECRET_KEY", "studyquest-dev-secret-change-me")
CORS(app, supports_credentials=True)

# ---------- DB ----------
def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db

@app.teardown_appcontext
def close_db(_):
    d = g.pop("db", None)
    if d: d.close()

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.executescript("""
    CREATE TABLE IF NOT EXISTS users(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        xp INTEGER DEFAULT 0,
        level INTEGER DEFAULT 1,
        streak INTEGER DEFAULT 0,
        last_active TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS tasks(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        priority TEXT DEFAULT 'medium',
        done INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS sessions(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        minutes INTEGER NOT NULL,
        type TEXT DEFAULT 'focus',
        date TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS achievements(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        earned_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """)
    conn.commit(); conn.close()

def hash_pw(p): return hashlib.sha256(p.encode()).hexdigest()

def login_required(f):
    @wraps(f)
    def wrap(*a, **kw):
        if "user_id" not in session:
            return jsonify({"error": "unauthorized"}), 401
        return f(*a, **kw)
    return wrap

def level_for_xp(xp): return max(1, int((xp / 100) ** 0.5) + 1)

# ---------- Static ----------
@app.route("/")
def index(): return send_from_directory(FRONTEND, "index.html")

@app.route("/<path:p>")
def static_proxy(p):
    full = os.path.join(FRONTEND, p)
    if os.path.isfile(full): return send_from_directory(FRONTEND, p)
    return send_from_directory(FRONTEND, "index.html")

# ---------- Auth ----------
@app.post("/api/register")
def register():
    d = request.json or {}
    u, e, p = d.get("username","").strip(), d.get("email","").strip(), d.get("password","")
    if not (u and e and len(p) >= 4): return jsonify({"error":"invalid input"}), 400
    try:
        cur = db().execute("INSERT INTO users(username,email,password,last_active) VALUES(?,?,?,?)",
                           (u, e, hash_pw(p), datetime.date.today().isoformat()))
        db().commit()
        session["user_id"] = cur.lastrowid
        return jsonify({"ok": True, "user": {"id": cur.lastrowid, "username": u}})
    except sqlite3.IntegrityError:
        return jsonify({"error":"user exists"}), 409

@app.post("/api/login")
def login():
    d = request.json or {}
    row = db().execute("SELECT * FROM users WHERE username=? AND password=?",
                       (d.get("username",""), hash_pw(d.get("password","")))).fetchone()
    if not row: return jsonify({"error":"bad credentials"}), 401
    session["user_id"] = row["id"]
    update_streak(row["id"])
    return jsonify({"ok": True, "user": {"id": row["id"], "username": row["username"]}})

@app.post("/api/logout")
def logout():
    session.clear(); return jsonify({"ok": True})

@app.get("/api/me")
@login_required
def me():
    r = db().execute("SELECT id,username,email,xp,level,streak FROM users WHERE id=?", (session["user_id"],)).fetchone()
    return jsonify(dict(r))

# ---------- Streak ----------
def update_streak(uid):
    r = db().execute("SELECT streak,last_active FROM users WHERE id=?", (uid,)).fetchone()
    today = datetime.date.today()
    last = datetime.date.fromisoformat(r["last_active"]) if r["last_active"] else None
    streak = r["streak"] or 0
    if last == today: pass
    elif last == today - datetime.timedelta(days=1): streak += 1
    else: streak = 1
    db().execute("UPDATE users SET streak=?, last_active=? WHERE id=?", (streak, today.isoformat(), uid))
    db().commit()
    return streak

# ---------- Tasks ----------
@app.get("/api/tasks")
@login_required
def list_tasks():
    rows = db().execute("SELECT * FROM tasks WHERE user_id=? ORDER BY done, id DESC", (session["user_id"],)).fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/tasks")
@login_required
def add_task():
    d = request.json or {}
    cur = db().execute("INSERT INTO tasks(user_id,title,priority) VALUES(?,?,?)",
                       (session["user_id"], d.get("title","Untitled"), d.get("priority","medium")))
    db().commit()
    return jsonify({"id": cur.lastrowid})

@app.post("/api/tasks/<int:tid>/toggle")
@login_required
def toggle_task(tid):
    row = db().execute("SELECT done FROM tasks WHERE id=? AND user_id=?", (tid, session["user_id"])).fetchone()
    if not row: return jsonify({"error":"not found"}), 404
    new = 0 if row["done"] else 1
    db().execute("UPDATE tasks SET done=? WHERE id=?", (new, tid))
    gained = 0
    if new:
        gained = 15
        add_xp(session["user_id"], gained)
    db().commit()
    return jsonify({"done": new, "xp_gained": gained})

@app.delete("/api/tasks/<int:tid>")
@login_required
def del_task(tid):
    db().execute("DELETE FROM tasks WHERE id=? AND user_id=?", (tid, session["user_id"]))
    db().commit(); return jsonify({"ok": True})

# ---------- XP ----------
def add_xp(uid, amount):
    r = db().execute("SELECT xp FROM users WHERE id=?", (uid,)).fetchone()
    new_xp = (r["xp"] or 0) + amount
    db().execute("UPDATE users SET xp=?, level=? WHERE id=?", (new_xp, level_for_xp(new_xp), uid))
    db().commit()

# ---------- Sessions / Timer ----------
@app.post("/api/sessions")
@login_required
def log_session():
    d = request.json or {}
    mins = int(d.get("minutes", 0))
    stype = d.get("type", "focus")
    db().execute("INSERT INTO sessions(user_id,minutes,type) VALUES(?,?,?)",
                 (session["user_id"], mins, stype))
    gained = 0
    if stype == "focus" and mins > 0:
        gained = mins * 2
        add_xp(session["user_id"], gained)
        update_streak(session["user_id"])
    db().commit()
    return jsonify({"ok": True, "xp_gained": gained})

# ---------- Analytics ----------
@app.get("/api/analytics")
@login_required
def analytics():
    uid = session["user_id"]
    today = datetime.date.today()
    days = [(today - datetime.timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
    out = []
    for d in days:
        r = db().execute("SELECT COALESCE(SUM(minutes),0) m FROM sessions WHERE user_id=? AND type='focus' AND date(date)=?",
                         (uid, d)).fetchone()
        out.append({"date": d, "minutes": r["m"]})
    total = db().execute("SELECT COALESCE(SUM(minutes),0) t FROM sessions WHERE user_id=? AND type='focus'", (uid,)).fetchone()["t"]
    tasks_done = db().execute("SELECT COUNT(*) c FROM tasks WHERE user_id=? AND done=1", (uid,)).fetchone()["c"]
    return jsonify({"week": out, "total_minutes": total, "tasks_done": tasks_done})

# ---------- Motivation ----------
QUOTES = [
    "Discipline is choosing between what you want now and what you want most.",
    "Small steps every day.",
    "The expert in anything was once a beginner.",
    "Focus on progress, not perfection.",
    "Your future self is watching you right now through memories.",
    "Don't stop when you're tired. Stop when you're done.",
]
ROASTS = [
    "Scrolling again? Your goals just unfollowed you.",
    "That timer isn't going to start itself, champion.",
    "Your textbooks are gathering more dust than a haunted attic.",
    "Procrastination called. It misses you.",
    "Even your phone battery has more discipline than you right now.",
    "Your future self is googling 'how to time travel and slap past me'.",
]

@app.get("/api/quote")
def quote(): return jsonify({"text": random.choice(QUOTES)})

@app.get("/api/roast")
def roast(): return jsonify({"text": random.choice(ROASTS)})

# ---------- Achievements ----------
@app.get("/api/achievements")
@login_required
def get_ach():
    uid = session["user_id"]
    user = db().execute("SELECT xp,level,streak FROM users WHERE id=?", (uid,)).fetchone()
    tasks_done = db().execute("SELECT COUNT(*) c FROM tasks WHERE user_id=? AND done=1", (uid,)).fetchone()["c"]
    total_min = db().execute("SELECT COALESCE(SUM(minutes),0) t FROM sessions WHERE user_id=? AND type='focus'", (uid,)).fetchone()["t"]
    all_ach = [
        {"name":"First Steps","desc":"Complete your first task","unlocked": tasks_done >= 1},
        {"name":"Task Master","desc":"Complete 10 tasks","unlocked": tasks_done >= 10},
        {"name":"Centurion","desc":"Complete 100 tasks","unlocked": tasks_done >= 100},
        {"name":"Focused Mind","desc":"Study 60 minutes total","unlocked": total_min >= 60},
        {"name":"Deep Work","desc":"Study 10 hours total","unlocked": total_min >= 600},
        {"name":"On Fire","desc":"3-day streak","unlocked": user["streak"] >= 3},
        {"name":"Unstoppable","desc":"7-day streak","unlocked": user["streak"] >= 7},
        {"name":"Level 5","desc":"Reach level 5","unlocked": user["level"] >= 5},
        {"name":"Level 10","desc":"Reach level 10","unlocked": user["level"] >= 10},
    ]
    return jsonify(all_ach)

if __name__ == "__main__":
    init_db()
    app.run(host="0.0.0.0", port=5000, debug=True)
