
package interview_backend.controller;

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

@RestController
@RequestMapping("/api/interview-sessions")
public class InterviewSessionController {

    private final InterviewSessionService sessionService;

    public InterviewSessionController(
            InterviewSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/start")
    public ResponseEntity<InterviewSession> startInterview(
            @RequestBody StartInterviewRequest request) {

        InterviewSession session = sessionService.startInterview(
                request.candidateName(),
                request.role(),
                request.difficulty()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(session);
    }

    // Get all previous interview sessions
    @GetMapping
    public ResponseEntity<List<InterviewSession>> getAllSessions() {

        return ResponseEntity.ok(
                sessionService.getAllSessions()
        );
    }
    
    @GetMapping("/{sessionId}/question")
    public ResponseEntity<InterviewQuestion> getCurrentQuestion(
            @PathVariable Long sessionId) {

        return ResponseEntity.ok(
                sessionService.getCurrentQuestion(sessionId)
        );
    }

    @PostMapping("/{sessionId}/answer")
    public Mono<ResponseEntity<Map<String, Object>>> submitAnswer(
            @PathVariable Long sessionId,
            @RequestBody AnswerRequest request) {

        return sessionService.evaluateAnswer(
                sessionId,
                request.answer()
        ).map(ResponseEntity::ok);
    }

    // Generate audio for the current interview question
    @GetMapping("/{sessionId}/audio")
    public Mono<ResponseEntity<byte[]>> generateQuestionAudio(
            @PathVariable Long sessionId) {

        return sessionService.generateQuestionAudio(sessionId)
                .map(audio -> ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, "audio/wav")
                        .body(audio));
    }

    // Transcribe candidate audio using Whisper
    @PostMapping(
            value = "/{sessionId}/transcribe",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Mono<ResponseEntity<String>> transcribeCandidateAudio(
            @PathVariable Long sessionId,
            @RequestParam("chunk") MultipartFile chunk) {

        return sessionService.transcribeAudio(
                sessionId,
                chunk
        ).map(ResponseEntity::ok);
    }

    // Analyze candidate camera frame using MediaPipe
    @PostMapping(
            value = "/{sessionId}/visual",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Mono<ResponseEntity<Map<String, Object>>> analyzeCandidateVisual(
            @PathVariable Long sessionId,
            @RequestParam("frame") MultipartFile frame) {

        return sessionService.analyzeCandidateVisual(
                sessionId,
                frame
        ).map(ResponseEntity::ok);
    }

    // Get a specific interview session
    @GetMapping("/{sessionId}")
    public ResponseEntity<InterviewSession> getSession(
            @PathVariable Long sessionId) {

        return ResponseEntity.ok(
                sessionService.getSession(sessionId)
        );
    }

    public record StartInterviewRequest(
            String candidateName,
            String role,
            String difficulty) {
    }

    public record AnswerRequest(String answer) {
    }
}
