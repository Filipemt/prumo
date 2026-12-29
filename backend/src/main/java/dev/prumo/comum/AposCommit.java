package dev.prumo.comum;

import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

public final class AposCommit {

  private AposCommit() {}

  public static void executar(Runnable acao) {
    if (!TransactionSynchronizationManager.isSynchronizationActive()) {
      acao.run();
      return;
    }
    TransactionSynchronizationManager.registerSynchronization(
        new TransactionSynchronization() {
          @Override
          public void afterCommit() {
            acao.run();
          }
        });
  }
}
