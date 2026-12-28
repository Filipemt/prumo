package dev.prumo.conta.service;

/** Por que a agenda não pode ser usada agora. Não carrega a falha original, que pode ter dados. */
public class UsoDaAgendaException extends RuntimeException {

  public enum Motivo {
    DESCONECTADA,
    RECONECTAR,
    GOOGLE_INDISPONIVEL
  }

  private final Motivo motivo;

  public UsoDaAgendaException(Motivo motivo) {
    super(motivo.name());
    this.motivo = motivo;
  }

  public Motivo motivo() {
    return motivo;
  }
}
