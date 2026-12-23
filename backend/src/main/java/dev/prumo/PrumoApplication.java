package dev.prumo;

import java.time.Clock;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class PrumoApplication {

  public static void main(String[] args) {
    SpringApplication.run(PrumoApplication.class, args);
  }

  /** O "hoje" das regras sai daqui, para os testes poderem acertar o relógio. */
  @Bean
  Clock clock() {
    return Clock.systemUTC();
  }
}
