# CloudOps Monitoring Platform

A real-time infrastructure monitoring and alert management platform built using React, FastAPI, PostgreSQL, Docker, Jenkins and AWS.

## Project Overview

CloudOps Monitoring Platform helps monitor server infrastructure through a web-based dashboard. It collects system metrics, detects threshold-based issues, maintains alert history and supports automated application deployment through Jenkins CI/CD.

## Key Features

- Real-time CPU, Memory and Disk monitoring.
- Interactive monitoring dashboard.
- Python-based monitoring agent using Psutil.
- REST APIs built with FastAPI.
- PostgreSQL database for alert management and history.
- Automatic alert generation when metrics cross configured thresholds.
- Alert resolution and historical tracking.
- Docker and Docker Compose containerization.
- Jenkins automated CI/CD pipeline.
- AWS EC2 deployment.
- AWS CloudWatch CPU monitoring alarm.
- Amazon SNS email notifications.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| Monitoring | Python, Psutil |
| Containers | Docker, Docker Compose |
| CI/CD | Jenkins, GitHub |
| Cloud | AWS EC2 |
| Monitoring & Alerts | AWS CloudWatch, Amazon SNS |
| Version Control | Git, GitHub |

## System Architecture

```text
             Developer
                 |
                 v
              GitHub
                 |
                 v
              Jenkins
                 |
           CI/CD Pipeline
                 |
                 v
              AWS EC2
                 |
           Docker Compose
                 |
       +---------+---------+
       |         |         |
       v         v         v
   Frontend   Backend   Monitoring
   React      FastAPI     Agent
                 |          |
                 v          |
             PostgreSQL <--+
                 |
                 v
          Alert Management

       AWS CloudWatch
              |
              v
          SNS Email
```

## Monitoring and Alert Management

The Python monitoring agent collects CPU, memory and disk utilization and sends metrics to the FastAPI backend.

The backend processes incoming metrics and checks them against a configured threshold of 80%.

- Critical alerts are generated when a metric reaches or exceeds the threshold.
- Resolved alerts are tracked when metric values return below the threshold.
- PostgreSQL stores alert records and historical information.

## CI/CD Pipeline

The project uses Jenkins to automate deployment to AWS EC2.

Pipeline stages:

1. Checkout source code from GitHub.
2. Connect to AWS EC2 through SSH.
3. Pull the latest application code.
4. Build and deploy Docker containers.
5. Perform backend health checks.

Jenkins also monitors the GitHub repository for source code changes and triggers the deployment pipeline automatically.

## AWS Infrastructure

- Application deployed on AWS EC2.
- CloudWatch monitors EC2 CPU utilization.
- CloudWatch alarm triggers when average CPU utilization reaches 80% over a 5-minute period.
- Amazon SNS sends email notifications through the configured alarm.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/api/metrics` | Retrieve latest system metrics |
| POST | `/api/agent/metrics` | Receive monitoring agent metrics |
| GET | `/api/alerts` | Retrieve alert summary and active alerts |
| GET | `/api/alerts/history` | Retrieve alert history |

## Running the Project

Clone the repository:

```bash
git clone https://github.com/aryandhiman20055-lab/cloudops-monitoring-platform.git
cd cloudops-monitoring-platform
```

Start the application using Docker Compose:

```bash
docker compose up -d --build
```

Check running containers:

```bash
docker compose ps
```

## Project Screenshots

Screenshots of the monitoring dashboard, alert history, Jenkins pipeline and AWS CloudWatch alarm will be added here.

## Learning Outcomes

- Hands-on experience with AWS EC2 deployment.
- Containerization using Docker and Docker Compose.
- CI/CD automation using Jenkins.
- REST API development using FastAPI.
- Database integration using PostgreSQL.
- Infrastructure monitoring and alert management.
- Git and GitHub version control.

## Author

**Aryan Dhiman**

GitHub: [aryandhiman20055-lab](https://github.com/aryandhiman20055-lab)

LinkedIn: [Aryan Dhiman](https://linkedin.com/in/aryan-dhiman-b6b257428/)
