package interview_backend.controller;

import interview_backend.client.PythonAiClient;
import interview_backend.model.InterviewConfig;
import interview_backend.model.InterviewQuestion;
import interview_backend.model.InterviewSession;
import interview_backend.service.InterviewSessionService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

/**
 * REST controller exposing adaptive interview session, evaluation, speech, and visual framing APIs.
 */
@RestController
@RequestMapping("/api")
public class InterviewSessionController {

    private final InterviewSessionService sessionService;
    private final PythonAiClient pythonAiClient;

    public InterviewSessionController(InterviewSessionService sessionService, PythonAiClient pythonAiClient) {
        this.sessionService = sessionService;
        this.pythonAiClient = pythonAiClient;
    }

    @GetMapping("/interviews/ai-health")
    public Mono<ResponseEntity<Map<String, Object>>> aiHealth() {
        return pythonAiClient.healthCheck()
                .map(health -> ResponseEntity.ok(Map.<String, Object>of(
                        "status", "Java Spring Boot + Python FastAPI running",
                        "storage", "postgresql-jpa",
                        "pythonAi", health
                )))
                .onErrorReturn(ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                        "status", "Python AI service unreachable",
                        "storage", "postgresql-jpa"
                )));
    }

    @PostMapping("/interview-sessions/start")
    public ResponseEntity<InterviewSession> startInterview(@RequestBody StartInterviewRequest request) {
        InterviewConfig config = new InterviewConfig();
        if (request.experienceLevel() != null) config.setExperienceLevel(request.experienceLevel());
        if (request.interviewType() != null) config.setInterviewType(request.interviewType());
        if (request.targetQuestionCount() != null) config.setTargetQuestionCount(request.targetQuestionCount());
        if (request.durationMinutes() != null) config.setDurationMinutes(request.durationMinutes());
        config.setProgrammingLanguage(request.programmingLanguage());
        config.setJobDescription(request.jobDescription());

        InterviewSession session = sessionService.startInterview(
                request.candidateName(),
                request.role(),
                request.difficulty(),
                config,
                request.resumeSummary()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(session);
    }

    @GetMapping("/interview-sessions")
    public ResponseEntity<List<InterviewSession>> getAllSessions() {
        return ResponseEntity.ok(sessionService.getAllSessions());
    }

    @GetMapping("/interview-sessions/{sessionId}")
    public ResponseEntity<InterviewSession> getSession(@PathVariable Long sessionId) {
        return ResponseEntity.ok(sessionService.getSession(sessionId));
    }

    @DeleteMapping("/interview-sessions/{sessionId}")
    public ResponseEntity<Void> deleteSession(@PathVariable Long sessionId) {
        sessionService.deleteSession(sessionId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/interview-sessions/{sessionId}/question")
    public ResponseEntity<InterviewQuestion> getCurrentQuestion(@PathVariable Long sessionId) {
        return ResponseEntity.ok(sessionService.getCurrentQuestion(sessionId));
    }

    @PostMapping("/interview-sessions/{sessionId}/answer")
    public Mono<ResponseEntity<Map<String, Object>>> submitAnswer(
            @PathVariable Long sessionId,
            @RequestBody AnswerRequest request
    ) {
        return sessionService.evaluateAnswer(sessionId, request.answer())
                .map(ResponseEntity::ok);
    }

    @PostMapping("/interview-sessions/{sessionId}/complete")
    public ResponseEntity<Map<String, Object>> completeSession(@PathVariable Long sessionId) {
        InterviewSession completed = sessionService.completeSession(sessionId);
        return ResponseEntity.ok(Map.of("session", completed));
    }

    @GetMapping("/interview-sessions/{sessionId}/audio")
    public Mono<ResponseEntity<byte[]>> generateQuestionAudio(
            @PathVariable Long sessionId,
            @RequestParam(value = "questionIndex", required = false) Integer questionIndex
    ) {
        return sessionService.generateQuestionAudio(sessionId, questionIndex)
                .map(audio -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, "audio/wav")
                        .body(audio));
    }

    @PostMapping(value = "/interview-sessions/{sessionId}/transcribe", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<Map<String, Object>>> transcribeCandidateAudio(
            @PathVariable Long sessionId,
            @RequestParam("chunk") MultipartFile chunk
    ) {
        return sessionService.transcribeAudio(sessionId, chunk)
                .map(ResponseEntity::ok);
    }

    @PostMapping(value = "/interview-sessions/{sessionId}/visual", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<Map<String, Object>>> analyzeCandidateVisual(
            @PathVariable Long sessionId,
            @RequestParam("frame") MultipartFile frame,
            @RequestParam(value = "width", defaultValue = "640") int width,
            @RequestParam(value = "height", defaultValue = "480") int height
    ) {
        return sessionService.analyzeCandidateVisual(sessionId, frame, width, height)
                .map(ResponseEntity::ok);
    }

    public record StartInterviewRequest(
            String candidateName,
            String role,
            String difficulty,
            String experienceLevel,
            String interviewType,
            Integer targetQuestionCount,
            Integer durationMinutes,
            String programmingLanguage,
            String jobDescription,
            String resumeSummary
    ) {
    }

    public record AnswerRequest(String answer) {
    }
}
