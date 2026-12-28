package dev.prumo.treino.service;

/** O estado do treino não permite a operação. A mensagem vai para quem pediu. */
public class TreinoRecusadoException extends RuntimeException {

  TreinoRecusadoException(String motivo) {
    super(motivo);
  }
}
