package dev.prumo.conta.config;

import dev.prumo.conta.config.properties.AgendaProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(AgendaProperties.class)
class GoogleAgendaConfig {}
