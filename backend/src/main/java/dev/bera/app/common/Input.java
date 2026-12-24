package dev.bera.app.common;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.util.*;

public final class Input {

  public static String text(JsonNode j, String k, int max, boolean required) {
    if (j == null || !j.isObject()) throw new ApiException(
      400,
      "JSON nesnesi gerekli."
    );
    JsonNode v = j.get(k);
    if (v != null && !v.isTextual()) throw new ApiException(
      400,
      k + " metin olmalı."
    );
    String s = v == null ? "" : v.asText().trim();
    if ((required && s.isEmpty()) || s.length() > max) throw new ApiException(
      400,
      k + " geçersiz."
    );
    return s;
  }

  public static int number(JsonNode j, String k, int min, int max) {
    if (j == null || !j.isObject()) throw new ApiException(
      400,
      "JSON nesnesi gerekli."
    );
    var v = j.get(k);
    if (
      v == null ||
      !v.isIntegralNumber() ||
      !v.canConvertToInt() ||
      v.asInt() < min ||
      v.asInt() > max
    ) throw new ApiException(400, k + " geçersiz.");
    return v.asInt();
  }

  public static UUID id(JsonNode j, String k) {
    return uuid(text(j, k, 36, true));
  }

  public static UUID uuid(String s) {
    try {
      return UUID.fromString(s);
    } catch (Exception e) {
      throw new ApiException(400, "Geçersiz kimlik.");
    }
  }

  public static LocalDate date(JsonNode j, String k) {
    try {
      return LocalDate.parse(text(j, k, 10, true));
    } catch (Exception e) {
      throw new ApiException(400, "Geçersiz tarih.");
    }
  }

  public static String choice(JsonNode j, String k, String... allowed) {
    var s = text(j, k, 30, true);
    if (!List.of(allowed).contains(s)) throw new ApiException(
      400,
      k + " geçersiz."
    );
    return s;
  }

  public static <T> T found(Optional<T> v) {
    return v.orElseThrow(() -> new ApiException(404, "Kayıt bulunamadı."));
  }
}
