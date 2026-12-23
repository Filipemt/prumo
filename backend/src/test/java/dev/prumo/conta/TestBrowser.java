package dev.prumo.conta;

import java.io.IOException;
import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/** Navegador mínimo: guarda cookies (inclusive Secure em http) e não segue redirecionamento. */
public final class TestBrowser {

  public static final String SESSAO = "PRUMO_SESSION";
  static final String CSRF = "XSRF-TOKEN";

  private final HttpClient client = HttpClient.newHttpClient();
  private final String base;
  final Map<String, String> cookies = new LinkedHashMap<>();

  public TestBrowser(int port) {
    this.base = "http://127.0.0.1:" + port;
  }

  public String cookie(String nome) {
    return cookies.get(nome);
  }

  public HttpResponse<String> get(String path, String... headers) {
    return send("GET", path, null, headers);
  }

  /** Escrita como o frontend faz: cabeçalho X-XSRF-TOKEN copiado do cookie. */
  public HttpResponse<String> post(String path, String json) {
    if (!cookies.containsKey(CSRF)) {
      get("/api/auth/me");
    }
    return send("POST", path, json, "X-XSRF-TOKEN", cookies.get(CSRF));
  }

  public HttpResponse<String> send(String method, String path, String json, String... headers) {
    HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(base + path));
    request.method(
        method,
        json == null
            ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(json));
    if (json != null) {
      request.header("Content-Type", "application/json");
    }
    if (!cookies.isEmpty()) {
      request.header(
          "Cookie",
          cookies.entrySet().stream()
              .map(cookie -> cookie.getKey() + "=" + cookie.getValue())
              .collect(Collectors.joining("; ")));
    }
    if (headers.length > 0) {
      request.headers(headers);
    }
    try {
      HttpResponse<String> response =
          client.send(request.build(), HttpResponse.BodyHandlers.ofString());
      response.headers().allValues("Set-Cookie").forEach(this::store);
      return response;
    } catch (IOException e) {
      throw new IllegalStateException(e);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new IllegalStateException(e);
    }
  }

  private void store(String header) {
    HttpCookie cookie = HttpCookie.parse(header).getFirst();
    if (cookie.getMaxAge() == 0 || cookie.getValue().isEmpty()) {
      cookies.remove(cookie.getName());
    } else {
      cookies.put(cookie.getName(), cookie.getValue());
    }
  }
}
