FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/ .
RUN npm install && npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
COPY --from=web /app/src/main/resources/static src/main/resources/static
RUN mvn -q -DskipTests package

FROM eclipse-temurin:21-jre
COPY --from=build /app/target/*.jar /app.jar
USER 1000
ENTRYPOINT ["java","-jar","/app.jar"]
