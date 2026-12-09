
package interview_backend.client;

import interview_backend.model.AnswerEvaluationRequest;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

import reactor.core.publisher.Mono;

@Component
public class PythonAiClient {

    private final WebClient webClient;

    public PythonAiClient(WebClient webClient) {
        this.webClient = webClient;
    }

    // ------------------------------------------
    // AI service health check
    // ------------------------------------------

    public Mono<String> healthCheck() {
        return webClient.get()
                .uri("/health")
                .retrieve()
                .bodyToMono(String.class);
    }

    // ------------------------------------------
    // Audio transcription using Whisper
    // ------------------------------------------

    public Mono<String> analyzeChunk(MultipartFile chunk) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("chunk", chunk.getResource())
                .filename(chunk.getOriginalFilename() != null
                        ? chunk.getOriginalFilename()
                        : "chunk.bin");

        return webClient.post()
                .uri("/analyze/chunk")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(String.class);
    }

    // ------------------------------------------
    // Existing answer evaluation
    // ------------------------------------------

    public Mono<Map<String, Object>> evaluateAnswer(
            AnswerEvaluationRequest request) {

        return webClient.post()
                .uri("/analyze/answer")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(
                        new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    // ------------------------------------------
    // Generate first AI interview question
    // ------------------------------------------

    public Mono<Map<String, Object>> startAiInterview(
            String role,
            String difficulty) {

        Map<String, Object> request = Map.of(
                "role", role,
                "difficulty", difficulty
        );

        return webClient.post()
                .uri("/interview/start")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(
                        new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    // ------------------------------------------
    // Submit adaptive interview answer
    // ------------------------------------------

    public Mono<Map<String, Object>> submitAdaptiveAnswer(
            String role,
            String question,
            String answer,
            String difficulty,
            int questionNumber,
            List<String> previousQuestions,
            List<String> previousAnswers) {

        Map<String, Object> request = new LinkedHashMap<>();

        request.put("role", role);
        request.put("question", question);
        request.put("answer", answer);
        request.put("difficulty", difficulty);
        request.put("question_number", questionNumber);
        request.put("previous_questions", previousQuestions);
        request.put("previous_answers", previousAnswers);

        return webClient.post()
        .uri("/interview/submit-answer")
        .contentType(MediaType.APPLICATION_JSON)
        .bodyValue(request)
        .retrieve()
        .onStatus(
                status -> status.isError(),
                response -> response.bodyToMono(String.class)
                        .defaultIfEmpty("No error details")
                        .map(errorBody -> {
                            System.err.println(
                                    "Python AI HTTP Error: "
                                    + response.statusCode()
                                    + " - " + errorBody
                            );
                            return new RuntimeException(errorBody);
                        })
        )
        .bodyToMono(
                new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    // ------------------------------------------
    // Piper Text-to-Speech
    // ------------------------------------------

    public Mono<byte[]> synthesizeSpeech(String text) {

        Map<String, String> request = Map.of("text", text);

        return webClient.post()
                .uri("/synthesize/speech")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(byte[].class);
    }

    // ------------------------------------------
    // MediaPipe Pose + Face Visual Analysis
    // ------------------------------------------

    public Mono<Map<String, Object>> analyzeVisual(MultipartFile frame) {

        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("frame", frame.getResource())
                .filename(frame.getOriginalFilename() != null
                        ? frame.getOriginalFilename()
                        : "camera-frame.jpg");

        return webClient.post()
                .uri("/analyze/visual")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(
                        new ParameterizedTypeReference<Map<String, Object>>() {});
    }
}
