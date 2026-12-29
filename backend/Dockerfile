FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
# Sem unzip o mvnw baixa outro arquivo, e a soma de verificação do Maven não confere.
RUN apt-get update && apt-get install -y --no-install-recommends unzip && rm -rf /var/lib/apt/lists/*
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline
COPY src src
# Os testes rodam no CI; aqui não há Docker para o Testcontainers.
RUN ./mvnw -B -q package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --no-create-home prumo
COPY --from=build /app/target/prumo-backend-*.jar app.jar
USER prumo
# Ajustes para uma máquina de 512 MB e pouca CPU.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -XX:TieredStopAtLevel=1"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
