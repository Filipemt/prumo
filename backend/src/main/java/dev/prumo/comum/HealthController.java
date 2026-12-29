package dev.prumo.comum;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Só diz que o processo responde. Não consulta o banco, para ele poder hibernar. */
@RestController
class HealthController {

  @GetMapping("/api/health")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void health() {}
}
