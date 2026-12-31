package dev.prumo.conta.dto;

public record UsuarioAtualResponse(
    String nome, String email, AreasResponse areas, boolean areasEscolhidas) {}
