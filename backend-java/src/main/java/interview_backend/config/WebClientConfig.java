package interview_backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

    @Bean
    public WebClient webClient(@Value("${ai.service.url:http://localhost:8000}") String aiServiceUrl) {
        return WebClient.builder()
                .baseUrl(aiServiceUrl)
                .codecs(configurer ->
                        configurer.defaultCodecs()
                                .maxInMemorySize(10 * 1024 * 1024)
                )
                .build();
    }
}
