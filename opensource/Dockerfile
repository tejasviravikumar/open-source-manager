FROM node:22-alpine AS web
WORKDIR /app
COPY frontend/ frontend/
COPY opensource/src/ opensource/src/
WORKDIR /app/frontend
RUN npm ci && npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app/opensource
COPY opensource/pom.xml pom.xml
COPY opensource/src src
COPY --from=web /app/opensource/src/main/resources/static src/main/resources/static
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre
COPY --from=build /app/opensource/target/*.jar /app.jar
USER 1000
ENTRYPOINT ["java","-jar","/app.jar"]
