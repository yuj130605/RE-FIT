pipeline {
  agent any
  options {
    disableConcurrentBuilds()
    timestamps()
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }


    stage('Backend Test (JDK21)') {
      steps {
        sh '''
          docker run --rm \
            -v "$PWD/backend:/workspace" \
            -w /workspace \
            eclipse-temurin:21-jdk \
            bash -lc "./gradlew test"
        '''
      }
    }
  }
}
