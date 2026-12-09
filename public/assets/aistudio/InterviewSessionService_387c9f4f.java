
package interview_backend.service;

import interview_backend.client.PythonAiClient;
import interview_backend.model.InterviewQuestion;
import interview_backend.model.InterviewSession;
import interview_backend.entity.InterviewSessionEntity;
import interview_backend.entity.InterviewQuestionEntity;
import interview_backend.entity.InterviewAnswerEntity;
import interview_backend.repository.InterviewSessionRepository;
import interview_backend.repository.InterviewQuestionRepository;
import interview_backend.repository.InterviewAnswerRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import reactor.core.publisher.Mono;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class InterviewSessionService {

    private static final List<String> LEVELS =
            List.of("BEGINNER", "INTERMEDIATE", "ADVANCED");

    private final PythonAiClient pythonAiClient;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewAnswerRepository answerRepository;

    private final AtomicLong idGenerator = new AtomicLong(1000);

    private final Map<Long, InterviewSession> sessions =
            new LinkedHashMap<>();

    public InterviewSessionService(
            PythonAiClient pythonAiClient,
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            InterviewAnswerRepository answerRepository) {

        this.pythonAiClient = pythonAiClient;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;

        InterviewSessionEntity latest =
                sessionRepository.findTopByOrderBySessionIdDesc();

        if (latest != null && latest.getSessionId() != null) {
            idGenerator.set(
                    Math.max(1000L, latest.getSessionId())
            );
        }
    }

    // Start interview using AI-generated question
    public synchronized InterviewSession startInterview(
            String candidateName,
            String role,
            String difficulty) {

        if (candidateName == null || candidateName.isBlank()
                || role == null || role.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Candidate name and role are required");
        }

        String level = difficulty == null || difficulty.isBlank()
                ? "BEGINNER"
                : difficulty.trim().toUpperCase();

        validateDifficulty(level);

        Map<String, Object> aiResponse =
                pythonAiClient.startAiInterview(role.trim(), level).block();

        if (aiResponse == null
                || !(aiResponse.get("question") instanceof String question)
                || question.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI could not generate the first question");
        }

        InterviewSession session = new InterviewSession();

        session.setSessionId(idGenerator.incrementAndGet());
        session.setCandidateName(candidateName.trim());
        session.setRole(role.trim());
        session.setDifficulty(level);
        session.setCurrentQuestionIndex(0);
        session.setCompleted(false);

        List<InterviewQuestion> questions = new ArrayList<>();

        InterviewQuestion firstQuestion = new InterviewQuestion(
                1,
                role.trim(),
                level,
                question.trim()
        );

        questions.add(firstQuestion);

        session.setQuestions(questions);
        session.setAnswers(new ArrayList<>());

        sessions.put(session.getSessionId(), session);

        // Save session in Supabase
        InterviewSessionEntity sessionEntity =
                new InterviewSessionEntity();

        sessionEntity.setSessionId(session.getSessionId());
        sessionEntity.setCandidateName(session.getCandidateName());
        sessionEntity.setRole(session.getRole());
        sessionEntity.setDifficulty(session.getDifficulty());
        sessionEntity.setCurrentQuestionIndex(0);
        sessionEntity.setCompleted(false);

        sessionEntity = sessionRepository.save(sessionEntity);

        saveQuestion(sessionEntity, firstQuestion);

        return session;
    }

    // Save individual question in Supabase
    private void saveQuestion(
            InterviewSessionEntity sessionEntity,
            InterviewQuestion question) {

        InterviewQuestionEntity questionEntity =
                new InterviewQuestionEntity();

        questionEntity.setSession(sessionEntity);
        questionEntity.setQuestionNumber(
                question.getQuestionNumber()
        );
        questionEntity.setRole(question.getRole());
        questionEntity.setDifficulty(question.getDifficulty());
        questionEntity.setQuestion(question.getQuestion());

        questionRepository.save(questionEntity);
    }

    // Save candidate answer in Supabase
    private void saveAnswer(
            InterviewSessionEntity sessionEntity,
            int questionNumber,
            String answer) {

        InterviewAnswerEntity answerEntity =
                new InterviewAnswerEntity();

        answerEntity.setSession(sessionEntity);
        answerEntity.setQuestionNumber(questionNumber);
        answerEntity.setAnswer(answer);

        answerRepository.save(answerEntity);
    }

    // Get current interview question
    public synchronized InterviewQuestion getCurrentQuestion(
            Long sessionId) {

        InterviewSession session = getSessionOrThrow(sessionId);

        if (session.isCompleted()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Interview is already completed");
        }

        return session.getQuestions().get(
                session.getCurrentQuestionIndex());
    }

    // Get complete interview session
    public synchronized InterviewSession getSession(Long sessionId) {
        return getSessionOrThrow(sessionId);
    }

    // Generate current question audio using Piper
    public Mono<byte[]> generateQuestionAudio(Long sessionId) {

        final String question;

        synchronized (this) {
            InterviewQuestion currentQuestion =
                    getCurrentQuestion(sessionId);

            question = currentQuestion.getQuestion();
        }

        return pythonAiClient.synthesizeSpeech(question);
    }

    // Transcribe candidate audio using Whisper
    public Mono<String> transcribeAudio(
            Long sessionId,
            MultipartFile chunk) {

        synchronized (this) {
            getSessionOrThrow(sessionId);

            if (chunk == null || chunk.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Audio recording cannot be empty");
            }

            if (chunk.getSize() > 10 * 1024 * 1024) {
                throw new ResponseStatusException(
                        HttpStatus.PAYLOAD_TOO_LARGE,
                        "Audio file must not exceed 10 MB");
            }
        }

        return pythonAiClient.analyzeChunk(chunk);
    }

    // Analyze candidate camera frame using MediaPipe
    public Mono<Map<String, Object>> analyzeCandidateVisual(
            Long sessionId,
            MultipartFile frame) {

        synchronized (this) {
            getSessionOrThrow(sessionId);

            if (frame == null || frame.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Camera frame cannot be empty");
            }
        }

        return pythonAiClient.analyzeVisual(frame);
    }

    // Submit answer to AI adaptive interview
    public Mono<Map<String, Object>> evaluateAnswer(
            Long sessionId,
            String answer) {

        final InterviewSession session;
        final InterviewQuestion currentQuestion;
        final String submittedAnswer;
        final String currentDifficulty;
        final int questionNumber;

        synchronized (this) {

            session = getSessionOrThrow(sessionId);

            if (session.isCompleted()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Interview is already completed");
            }

            if (answer == null || answer.isBlank()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Answer cannot be empty");
            }

            currentQuestion = session.getQuestions().get(
                    session.getCurrentQuestionIndex());

            submittedAnswer = answer.trim();
            currentDifficulty = session.getDifficulty();

            questionNumber = session.getCurrentQuestionIndex() + 1;
        }

        List<String> previousQuestions = session.getQuestions()
                .stream()
                .map(InterviewQuestion::getQuestion)
                .toList();

        List<String> previousAnswers = new ArrayList<>(
                session.getAnswers()
        );

        return pythonAiClient.submitAdaptiveAnswer(
                session.getRole(),
                currentQuestion.getQuestion(),
                submittedAnswer,
                currentDifficulty,
                questionNumber,
                previousQuestions,
                previousAnswers
        ).map(evaluation -> {

            synchronized (this) {

                if (session.isCompleted()
                        || session.getQuestions().get(
                        session.getCurrentQuestionIndex())
                        != currentQuestion) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Interview state changed. Please retry");
                }

                InterviewSessionEntity sessionEntity =
                        sessionRepository.findById(sessionId)
                                .orElseThrow(() ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Database session not found"
                                        )
                                );

                saveAnswer(
                        sessionEntity,
                        questionNumber,
                        submittedAnswer
                );

                session.getAnswers().add(submittedAnswer);

                Object scoreValue = evaluation.get("score");

                int score = scoreValue instanceof Number
                        ? ((Number) scoreValue).intValue()
                        : 0;

                Object difficultyValue =
                        evaluation.get("next_difficulty");

                String nextDifficulty =
                        difficultyValue instanceof String
                                ? ((String) difficultyValue).toUpperCase()
                                : currentDifficulty;

                validateDifficulty(nextDifficulty);

                session.setDifficulty(nextDifficulty);

                boolean completed =
                        Boolean.TRUE.equals(evaluation.get("completed"));

                Map<String, Object> result =
                        new LinkedHashMap<>(evaluation);

                result.put("score", score);
                result.put("nextDifficulty", nextDifficulty);
                result.put("completed", completed);

                if (completed) {

                    session.setCompleted(true);
                    result.put("nextQuestion", null);

                } else {

                    Object questionValue =
                            evaluation.get("next_question");

                    if (!(questionValue instanceof String nextQuestionText)
                            || nextQuestionText.isBlank()) {

                        throw new ResponseStatusException(
                                HttpStatus.BAD_GATEWAY,
                                "AI did not generate the next question");
                    }

                    int nextQuestionNumber = questionNumber + 1;

                    InterviewQuestion nextQuestion =
                            new InterviewQuestion(
                                    nextQuestionNumber,
                                    session.getRole(),
                                    nextDifficulty,
                                    nextQuestionText.trim()
                            );

                    session.getQuestions().add(nextQuestion);

                    session.setCurrentQuestionIndex(
                            session.getQuestions().size() - 1
                    );

                    saveQuestion(sessionEntity, nextQuestion);

                    result.put("nextQuestion", nextQuestion);
                }

                sessionEntity.setDifficulty(session.getDifficulty());

                sessionEntity.setCurrentQuestionIndex(
                        session.getCurrentQuestionIndex()
                );

                sessionEntity.setCompleted(session.isCompleted());

                sessionRepository.save(sessionEntity);

                return result;
            }
        });
    }

    // Restore session from Supabase when not present in memory
    private synchronized InterviewSession getSessionOrThrow(
            Long sessionId) {

        if (sessionId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Session ID is required");
        }

        InterviewSession existingSession = sessions.get(sessionId);

        if (existingSession != null) {
            return existingSession;
        }

        InterviewSessionEntity sessionEntity =
                sessionRepository.findById(sessionId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Interview session not found"
                                )
                        );

        InterviewSession restoredSession = new InterviewSession();

        restoredSession.setSessionId(sessionEntity.getSessionId());
        restoredSession.setCandidateName(
                sessionEntity.getCandidateName()
        );
        restoredSession.setRole(sessionEntity.getRole());
        restoredSession.setDifficulty(sessionEntity.getDifficulty());
        restoredSession.setCurrentQuestionIndex(
                sessionEntity.getCurrentQuestionIndex()
        );
        restoredSession.setCompleted(sessionEntity.isCompleted());

        // Restore questions
        List<InterviewQuestionEntity> questionEntities =
                questionRepository.findBySessionOrderByQuestionNumberAsc(
                        sessionEntity
                );

        List<InterviewQuestion> restoredQuestions =
                new ArrayList<>();

        for (InterviewQuestionEntity questionEntity : questionEntities) {

            InterviewQuestion question = new InterviewQuestion(
                    questionEntity.getQuestionNumber(),
                    questionEntity.getRole(),
                    questionEntity.getDifficulty(),
                    questionEntity.getQuestion()
            );

            restoredQuestions.add(question);
        }

        restoredSession.setQuestions(restoredQuestions);

        // Restore answers
        List<InterviewAnswerEntity> answerEntities =
                answerRepository.findBySessionOrderByQuestionNumberAsc(
                        sessionEntity
                );

        List<String> restoredAnswers = new ArrayList<>();

        for (InterviewAnswerEntity answerEntity : answerEntities) {
            restoredAnswers.add(answerEntity.getAnswer());
        }

        restoredSession.setAnswers(restoredAnswers);

        sessions.put(sessionId, restoredSession);

        return restoredSession;
    }

    // Difficulty validation
    private void validateDifficulty(String difficulty) {

        if (!LEVELS.contains(difficulty)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Difficulty must be BEGINNER, INTERMEDIATE, or ADVANCED");
        }
    }

        public synchronized List<InterviewSession> getAllSessions() {

                List<InterviewSessionEntity> entities =
                        sessionRepository.findAll();
        
                List<InterviewSession> result = new ArrayList<>();
        
                entities.stream()
                        .sorted((a, b) ->
                                b.getSessionId().compareTo(a.getSessionId()))
                        .forEach(entity -> {
                        InterviewSession session =
                                getSessionOrThrow(entity.getSessionId());
        
                        result.add(session);
                        });
        
                return result;
        }
    
}
