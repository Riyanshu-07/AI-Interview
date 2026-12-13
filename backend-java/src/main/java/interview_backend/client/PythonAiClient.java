package interview_backend.client;

import interview_backend.model.InterviewConfig;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Reactive HTTP client bridging the Spring Boot backend with the Python FastAPI AI service.
 * Dispatches JSON evaluation requests as well as multipart audio and camera frame payloads.
 */
@Component
public class PythonAiClient {

    private final WebClient webClient;

    public PythonAiClient(WebClient webClient) {
        this.webClient = webClient;
    }

    public Mono<Map<String, Object>> healthCheck() {
        return webClient.get()
                .uri("/health")
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<>() {});
    }

    public Mono<Map<String, Object>> startAiInterview(
            String role,
            String difficulty,
            InterviewConfig config,
            String resumeSummary
    ) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("role", role);
        request.put("difficulty", difficulty);
        request.put("experience_level", config.getExperienceLevel());
        request.put("interview_type", config.getInterviewType());
        request.put("target_question_count", config.getTargetQuestionCount());
        if (config.getProgrammingLanguage() != null) {
            request.put("programming_language", config.getProgrammingLanguage());
        }
        if (config.getJobDescription() != null) {
            request.put("job_description", config.getJobDescription());
        }
        if (resumeSummary != null) {
            request.put("resume_summary", resumeSummary);
        }

        return webClient.post()
                .uri("/interview/start")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<>() {});
    }

    public Mono<Map<String, Object>> submitAdaptiveAnswer(
            String role,
            String question,
            String answer,
            String difficulty,
            InterviewConfig config,
            String resumeSummary,
            int questionNumber,
            List<String> previousQuestions,
            List<String> previousAnswers
    ) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("role", role);
        request.put("question", question);
        request.put("answer", answer);
        request.put("difficulty", difficulty);
        request.put("experience_level", config.getExperienceLevel());
        request.put("interview_type", config.getInterviewType());
        request.put("target_question_count", config.getTargetQuestionCount());
        if (config.getProgrammingLanguage() != null) {
            request.put("programming_language", config.getProgrammingLanguage());
        }
        if (config.getJobDescription() != null) {
            request.put("job_description", config.getJobDescription());
        }
        if (resumeSummary != null) {
            request.put("resume_summary", resumeSummary);
        }
        request.put("question_number", questionNumber);
        request.put("previous_questions", previousQuestions);
        request.put("previous_answers", previousAnswers);

        return webClient.post()
                .uri("/interview/submit-answer")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<>() {});
    }

    public Mono<Map<String, Object>> analyzeChunk(MultipartFile chunk) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("chunk", chunk.getResource())
                .filename(chunk.getOriginalFilename() != null ? chunk.getOriginalFilename() : "recording.webm");

        return webClient.post()
                .uri("/analyze/chunk")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<>() {});
    }

    public Mono<byte[]> synthesizeSpeech(String text) {
        return webClient.post()
                .uri("/synthesize/speech")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(Map.of("text", text))
                .retrieve()
                .bodyToMono(byte[].class);
    }

    public Mono<Map<String, Object>> analyzeVisual(MultipartFile frame, int width, int height) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("frame", frame.getResource())
                .filename(frame.getOriginalFilename() != null ? frame.getOriginalFilename() : "camera-frame.jpg");
        builder.part("width", String.valueOf(width));
        builder.part("height", String.valueOf(height));

        return webClient.post()
                .uri("/analyze/visual")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<>() {});
    }
}
