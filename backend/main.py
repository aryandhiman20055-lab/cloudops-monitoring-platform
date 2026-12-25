import os
import time
import psutil
import psycopg2

from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg2.extras import RealDictCursor


# --------------------------------------------------
# DATABASE CONFIGURATION
# --------------------------------------------------

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "database": os.getenv("DB_NAME", "cloudops_db"),
    "user": os.getenv("DB_USER", "cloudops_user"),
    "password": os.getenv("DB_PASSWORD", "cloudops_local_pass"),
    "port": int(os.getenv("DB_PORT", "5432"))
}


# --------------------------------------------------
# APPLICATION CONFIGURATION
# --------------------------------------------------

app = FastAPI(
    title="CloudOps Monitoring API",
    description="CloudOps Server Monitoring and Alert Management",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

ALERT_THRESHOLD = 80

latest_metrics = {
    "time": datetime.now().strftime("%H:%M:%S"),
    "cpu": 0,
    "memory": 0,
    "disk": 0
}

start_time = time.time()
last_health_check = datetime.now(timezone.utc).isoformat()


# --------------------------------------------------
# DATABASE CONNECTION
# --------------------------------------------------

def get_db_connection():
    return psycopg2.connect(**DB_CONFIG)


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

def init_database():

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS alert_history (
            id SERIAL PRIMARY KEY,
            metric VARCHAR(50) NOT NULL,
            value FLOAT NOT NULL,
            threshold FLOAT NOT NULL,
            severity VARCHAR(30) NOT NULL,
            status VARCHAR(30) NOT NULL,
            message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            resolved_at TIMESTAMP
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS active_alerts (
            id SERIAL PRIMARY KEY,
            metric VARCHAR(50) UNIQUE NOT NULL,
            value FLOAT NOT NULL,
            threshold FLOAT NOT NULL,
            severity VARCHAR(30) NOT NULL,
            message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.commit()
    cur.close()
    conn.close()


# --------------------------------------------------
# ALERT MANAGEMENT
# --------------------------------------------------

def check_alerts(metrics):

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    for metric in ["cpu", "memory", "disk"]:

        value = float(metrics.get(metric, 0))

        if value >= ALERT_THRESHOLD:

            severity = "Critical"

            message = (
                f"{metric.upper()} usage is {value}% "
                f"which is above the threshold of {ALERT_THRESHOLD}%"
            )

            cur.execute("""
                SELECT id FROM active_alerts
                WHERE metric = %s
            """, (metric,))

            existing_alert = cur.fetchone()

            if existing_alert:

                cur.execute("""
                    UPDATE active_alerts
                    SET value = %s,
                        severity = %s,
                        message = %s
                    WHERE metric = %s
                """, (value, severity, message, metric))

            else:

                cur.execute("""
                    INSERT INTO active_alerts
                    (metric, value, threshold, severity, message)
                    VALUES (%s, %s, %s, %s, %s)
                """, (
                    metric,
                    value,
                    ALERT_THRESHOLD,
                    severity,
                    message
                ))

                cur.execute("""
                    INSERT INTO alert_history
                    (metric, value, threshold, severity, status, message)
                    VALUES (%s, %s, %s, %s, %s, %s)
                """, (
                    metric,
                    value,
                    ALERT_THRESHOLD,
                    severity,
                    "Critical",
                    message
                ))

        else:

            cur.execute("""
                SELECT id FROM active_alerts
                WHERE metric = %s
            """, (metric,))

            existing_alert = cur.fetchone()

            if existing_alert:

                cur.execute("""
                    UPDATE alert_history
                    SET status = 'Resolved',
                        resolved_at = CURRENT_TIMESTAMP
                    WHERE metric = %s
                    AND status = 'Critical'
                    AND resolved_at IS NULL
                """, (metric,))

                cur.execute("""
                    DELETE FROM active_alerts
                    WHERE metric = %s
                """, (metric,))

    conn.commit()
    cur.close()
    conn.close()


# --------------------------------------------------
# ROOT ROUTE
# --------------------------------------------------

@app.get("/")
def root():

    return {
        "message": "Welcome to CloudOps Monitoring API",
        "status": "running"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health_check():

    global last_health_check

    last_health_check = datetime.now(timezone.utc).isoformat()

    try:

        conn = get_db_connection()
        conn.close()

        return {
            "status": "healthy",
            "service": "CloudOps Monitoring API",
            "database": "connected",
            "timestamp": last_health_check
        }

    except Exception as e:

        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {str(e)}"
        )


# --------------------------------------------------
# MONITORING AGENT - RECEIVE METRICS
# --------------------------------------------------

@app.post("/api/agent/metrics")
def receive_agent_metrics(data: dict):

    global latest_metrics

    try:

        latest_metrics = {
            "time": datetime.now().strftime("%H:%M:%S"),
            "cpu": float(data.get("cpu", 0)),
            "memory": float(data.get("memory", 0)),
            "disk": float(data.get("disk", 0))
        }

        check_alerts(latest_metrics)

        return {
            "status": "success",
            "message": "Agent metrics received successfully",
            "metrics": latest_metrics
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# --------------------------------------------------
# GET MONITORING METRICS
# --------------------------------------------------

@app.get("/api/metrics")
def get_metrics():

    return latest_metrics


# --------------------------------------------------
# GET ACTIVE ALERTS
# --------------------------------------------------

@app.get("/api/alerts")
def get_alerts():

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    cur.execute("""
        SELECT *
        FROM active_alerts
        ORDER BY created_at DESC
    """)

    alerts = cur.fetchall()

    cur.execute("""
        SELECT COUNT(*) AS total
        FROM alert_history
    """)

    total_alerts = cur.fetchone()["total"]

    cur.execute("""
        SELECT COUNT(*) AS total
        FROM alert_history
        WHERE severity = 'Critical'
    """)

    critical_alerts = cur.fetchone()["total"]

    cur.execute("""
        SELECT COUNT(*) AS total
        FROM alert_history
        WHERE status = 'Resolved'
    """)

    resolved_alerts = cur.fetchone()["total"]

    cur.close()
    conn.close()

    return {
        "total_alerts": total_alerts,
        "critical_alerts": critical_alerts,
        "resolved_alerts": resolved_alerts,
        "active_alerts": len(alerts),
        "threshold": ALERT_THRESHOLD,
        "status": "Critical" if alerts else "Normal",
        "alerts": alerts
    }


# --------------------------------------------------
# ALERT HISTORY
# --------------------------------------------------

@app.get("/api/alerts/history")
def get_alert_history():

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    cur.execute("""
        SELECT
            id,
            metric,
            value,
            threshold,
            severity,
            status,
            message,
            created_at,
            resolved_at
        FROM alert_history
        ORDER BY created_at DESC
        LIMIT 50
    """)

    history = cur.fetchall()

    cur.close()
    conn.close()

    return {
        "total": len(history),
        "history": history
    }


# --------------------------------------------------
# SERVER STATUS AND UPTIME
# --------------------------------------------------

@app.get("/api/server/status")
def get_server_status():

    global last_health_check

    cpu = psutil.cpu_percent(interval=0.5)
    memory = psutil.virtual_memory().percent
    disk = psutil.disk_usage("/").percent

    uptime_seconds = int(time.time() - psutil.boot_time())

    days = uptime_seconds // 86400
    hours = (uptime_seconds % 86400) // 3600
    minutes = (uptime_seconds % 3600) // 60
    seconds = uptime_seconds % 60

    uptime = f"{days}d {hours}h {minutes}m {seconds}s"

    last_health_check = datetime.now(timezone.utc).isoformat()

    return {
        "server_status": "Online",
        "cpu": cpu,
        "memory": memory,
        "disk": disk,
        "uptime_seconds": uptime_seconds,
        "uptime": uptime,
        "boot_time": datetime.fromtimestamp(
            psutil.boot_time(),
            timezone.utc
        ).isoformat(),
        "last_health_check": last_health_check
    }


# --------------------------------------------------
# STARTUP EVENT
# --------------------------------------------------

@app.on_event("startup")
def startup_event():

    init_database()

    print("CloudOps Monitoring API Started")
    print("Database Connected Successfully")


# --------------------------------------------------
# SHUTDOWN EVENT
# --------------------------------------------------

@app.on_event("shutdown")
def shutdown_event():

    print("CloudOps Monitoring API Stopped")
