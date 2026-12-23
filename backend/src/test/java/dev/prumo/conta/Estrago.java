package dev.prumo.conta;

import org.springframework.jdbc.core.simple.JdbcClient;

/** Formas de a sessão gravada deixar de abrir, aplicadas direto no PostgreSQL. */
enum Estrago {
  CLASSE_RENOMEADA(
      """
      replace(encode(attribute_bytes, 'hex'),
          encode(convert_to('UsuarioAutenticado', 'UTF8'), 'hex'),
          encode(convert_to('UsuarioAutenticadX', 'UTF8'), 'hex'))
      """),
  // Os 16 dígitos depois do nome são o serialVersionUID da classe.
  VERSAO_INCOMPATIVEL(
      """
      regexp_replace(encode(attribute_bytes, 'hex'),
          '(' || encode(convert_to('context.SecurityContextImpl', 'UTF8'), 'hex') || ').{16}',
          '\\1ffffffffffffffff')
      """),
  BYTES_CORROMPIDOS("'deadbeef'");

  private final String hex;

  Estrago(String hex) {
    this.hex = hex;
  }

  /** Devolve quantas sessões foram alteradas. */
  int aplicar(JdbcClient jdbc) {
    String novo = "decode(" + hex + ", 'hex')";
    return jdbc.sql(
            "update spring_session_attributes set attribute_bytes = "
                + novo
                + " where attribute_name = 'SPRING_SECURITY_CONTEXT' and attribute_bytes <> "
                + novo)
        .update();
  }
}
