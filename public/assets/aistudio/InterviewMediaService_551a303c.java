
package interview_backend.service;

import interview_backend.client.PythonAiClient;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Mono;

@Service
public class InterviewMediaService {

    private final PythonAiClient pythonAiClient;

    public InterviewMediaService(PythonAiClient pythonAiClient) {
        this.pythonAiClient = pythonAiClient;
    }

    public Mono<String> processChunk(MultipartFile chunk,int sequenceNumber) {

        if (chunk == null || chunk.isEmpty()) {
            return Mono.error(new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                "Chunk must not be empty"));
        }

        if (sequenceNumber < 0) {
            return Mono.error(new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                "Sequence number cannot be negative"));
        }

        return pythonAiClient.analyzeChunk(chunk);
    }
}
