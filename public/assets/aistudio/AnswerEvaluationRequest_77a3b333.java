package interview_backend.model;

public record AnswerEvaluationRequest(
        String role,
        String question,
        String answer,
        String difficulty) {
}
