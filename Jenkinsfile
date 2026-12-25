pipeline {
    agent any

    options {
        timestamps()
        timeout(time: 20, unit: 'MINUTES')
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Source code checked out from GitHub'
            }
        }

        stage('Deploy to AWS EC2') {
            steps {
                sshagent(credentials: ['cloudops-ec2-ssh']) {
                    sh '''
                        ssh -o StrictHostKeyChecking=yes ubuntu@3.26.189.60 '
                            cd ~/cloudops-monitoring-platform &&
                            git pull --ff-only origin main &&
                            docker compose up -d --build backend frontend agent &&
                            docker compose ps
                        '
                    '''
                }
            }
        }

        stage('Health Check') {
            steps {
                sshagent(credentials: ['cloudops-ec2-ssh']) {
                    sh '''
                        ssh -o StrictHostKeyChecking=yes ubuntu@3.26.189.60 \
                        "curl -fsS http://localhost:8000/health"
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CloudOps deployment successful!'
        }
        failure {
            echo 'CloudOps deployment failed. Check console output.'
        }
    }
}
