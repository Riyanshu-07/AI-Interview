
package interview_backend.controller;

import interview_backend.client.PythonAiClient;
import interview_backend.service.InterviewMediaService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/interviews")
public class InterviewMediaController {

    private final InterviewMediaService interviewMediaService;
    private final PythonAiClient pythonAiClient;

    public InterviewMediaController(InterviewMediaService interviewMediaService,PythonAiClient pythonAiClient) {
        this.interviewMediaService = interviewMediaService;
        this.pythonAiClient = pythonAiClient;
    }

    @PostMapping("/{sessionId}/chunks")
    public Mono<ResponseEntity<String>> uploadChunk(@RequestPart("chunk") MultipartFile chunk,@RequestParam("sequenceNumber") int sequenceNumber,@PathVariable Long sessionId) {

        if (chunk.isEmpty()) {
            return Mono.just(ResponseEntity.badRequest().body("Chunk is empty"));
        }

        if (sequenceNumber < 0) {
            return Mono.just(ResponseEntity.badRequest().body("Sequence number cannot be negative"));
        }

        return interviewMediaService.processChunk(chunk, sequenceNumber).map(ResponseEntity::ok);
    }

    @GetMapping("/ai-health")
    public Mono<String> aiHealth() {
        return pythonAiClient.healthCheck();
    }

    @PostMapping("/ai-test")
    public Mono<String> aiTest(
            @RequestPart("chunk") MultipartFile chunk) {

        if (chunk.isEmpty()) {
            return Mono.error(new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Chunk is empty"));
        }

        return pythonAiClient.analyzeChunk(chunk);
    }
}
