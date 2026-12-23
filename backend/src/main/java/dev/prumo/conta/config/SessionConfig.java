package dev.prumo.conta.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.core.convert.ConversionService;
import org.springframework.core.convert.converter.Converter;
import org.springframework.core.convert.support.GenericConversionService;
import org.springframework.core.io.ResourceLoader;
import org.springframework.core.serializer.support.DeserializingConverter;
import org.springframework.core.serializer.support.SerializationFailedException;
import org.springframework.core.serializer.support.SerializingConverter;

/**
 * Conversão dos atributos da sessão gravada no banco. É a do Spring Session, com uma diferença: o
 * que não pode mais ser lido (classe renomeada, outra versão) vale como ausente, em vez de erro
 * 500.
 *
 * <p>Só trata bytes já lidos: falha do banco acontece antes, na consulta, e segue como erro.
 */
@Configuration(proxyBeanMethods = false)
class SessionConfig {

  private static final Logger LOG = LoggerFactory.getLogger(SessionConfig.class);

  /** O Spring Session procura o bean por este nome. */
  @Bean
  ConversionService springSessionConversionService(ResourceLoader resources) {
    var conversion = new GenericConversionService();
    conversion.addConverter(Object.class, byte[].class, new SerializingConverter());
    conversion.addConverter(
        byte[].class,
        Object.class,
        tolerante(new DeserializingConverter(resources.getClassLoader())));
    return conversion;
  }

  private static Converter<byte[], Object> tolerante(Converter<byte[], Object> leitura) {
    return bytes -> {
      try {
        return leitura.convert(bytes);
      } catch (SerializationFailedException e) {
        // Só o tipo da causa: a mensagem e os bytes podem trazer conteúdo da sessão.
        String causa = NestedExceptionUtils.getMostSpecificCause(e).getClass().getSimpleName();
        LOG.warn("Sessão ilegível ignorada (causa: {})", causa);
        return null;
      }
    };
  }
}
