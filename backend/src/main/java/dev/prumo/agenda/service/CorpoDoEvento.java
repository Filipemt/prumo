package dev.prumo.agenda.service;

import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.comum.Calendario;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * O recurso {@code Event} enviado ao Google. No {@code patch}, campo ausente fica como está e campo
 * nulo é apagado. Não se descreve como texto porque em DEBUG o RestClient registra o corpo.
 */
final class CorpoDoEvento extends LinkedHashMap<String, Object> {

  private static final long serialVersionUID = 1L;

  static CorpoDoEvento de(DadosDoEvento dados) {
    var corpo = new CorpoDoEvento();
    corpo.put("summary", dados.titulo());
    corpo.put("location", ouNulo(dados.local()));
    corpo.put("description", ouNulo(dados.descricao()));
    corpo.put("colorId", dados.cor());
    corpo.horario(dados.horario());
    return corpo;
  }

  static CorpoDoEvento repeticao(List<String> regras) {
    var corpo = new CorpoDoEvento();
    corpo.put("recurrence", regras);
    return corpo;
  }

  void horario(Horario horario) {
    switch (horario) {
      // O Google espera o dia seguinte ao último.
      case Horario.DiaInteiro dias -> {
        put("start", dia(dias.primeiro().toString()));
        put("end", dia(dias.ultimo().plusDays(1).toString()));
      }
      case Horario.ComHora horas -> {
        put("start", instante(horas.comeco()));
        put("end", instante(horas.fim()));
      }
    }
  }

  /** Para criar, onde não há o que apagar. */
  CorpoDoEvento semNulos() {
    values().removeIf(valor -> valor == null);
    replaceAll((campo, valor) -> {
      if (valor instanceof Map<?, ?> objeto) {
        var limpo = new LinkedHashMap<>(objeto);
        limpo.values().removeIf(interno -> interno == null);
        return limpo;
      }
      return valor;
    });
    return this;
  }

  private static Map<String, Object> dia(String data) {
    return ponta(data, null, null);
  }

  private static Map<String, Object> instante(ZonedDateTime quando) {
    return ponta(
        null, DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(quando), Calendario.FUSO.getId());
  }

  /** Os três vão sempre, para a troca entre dia inteiro e horário apagar o formato antigo. */
  private static Map<String, Object> ponta(String date, String dateTime, String timeZone) {
    Map<String, Object> ponta = new LinkedHashMap<>();
    ponta.put("date", date);
    ponta.put("dateTime", dateTime);
    ponta.put("timeZone", timeZone);
    return ponta;
  }

  private static String ouNulo(String texto) {
    return texto == null || texto.isEmpty() ? null : texto;
  }

  @Override
  public String toString() {
    return "CorpoDoEvento[omitido]";
  }
}
