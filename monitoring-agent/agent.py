
import psutil
import requests
import time
from datetime import datetime

API_URL = "http://backend:8000/api/agent/metrics"

def collect_metrics():
    return {
        "time": datetime.now().strftime("%H:%M:%S"),
        "cpu": psutil.cpu_percent(interval=1),
        "memory": psutil.virtual_memory().percent,
        "disk": psutil.disk_usage("/").percent
    }

def send_metrics(metrics):
    try:
        response = requests.post(API_URL, json=metrics)
        response.raise_for_status()
        print("Metrics sent:", metrics)
    except requests.exceptions.RequestException as error:
        print("Failed to send metrics:", error)

if __name__ == "__main__":
    while True:
        metrics = collect_metrics()
        send_metrics(metrics)
        time.sleep(5)
