package interview_backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import interview_backend.client.PythonAiClient;
import interview_backend.entity.InterviewAnswerEntity;
import interview_backend.entity.InterviewQuestionEntity;
import interview_backend.entity.InterviewSessionEntity;
import interview_backend.model.*;
import interview_backend.repository.InterviewAnswerRepository;
import interview_backend.repository.InterviewQuestionRepository;
import interview_backend.repository.InterviewSessionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class InterviewSessionService {

    private static final String META_PREFIX = "__INTERVIEW_META_V1__:";
    private static final List<String> DIFFICULTIES = List.of("BEGINNER", "INTERMEDIATE", "ADVANCED");
    private static final List<String> INTERVIEW_TYPES = List.of("TECHNICAL", "HR", "BEHAVIORAL", "MIXED");
    private static final List<String> EXPERIENCE_LEVELS = List.of("ENTRY", "MID", "SENIOR", "LEAD");

    private final PythonAiClient pythonAiClient;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewAnswerRepository answerRepository;
    private final ObjectMapper objectMapper;

    private final AtomicLong idGenerator = new AtomicLong(1000);
    private final Map<Long, InterviewSession> cache = new ConcurrentHashMap<>();

    public InterviewSessionService(
            PythonAiClient pythonAiClient,
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            InterviewAnswerRepository answerRepository,
            ObjectMapper objectMapper
    ) {
        this.pythonAiClient = pythonAiClient;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.objectMapper = objectMapper;

        InterviewSessionEntity latest = sessionRepository.findTopByOrderBySessionIdDesc();
        if (latest != null && latest.getSessionId() != null) {
            idGenerator.set(Math.max(1000L, latest.getSessionId()));
        }
    }

    public synchronized InterviewSession startInterview(
            String candidateName,
            String role,
            String difficulty,
            InterviewConfig configInput,
            String resumeSummary
    ) {
        if (candidateName == null || candidateName.isBlank() || role == null || role.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Candidate name and role are required");
        }

        String level = normalizeDifficulty(difficulty);
        InterviewConfig config = sanitizeConfig(configInput);
        String cleanResume = resumeSummary != null && !resumeSummary.isBlank() ? resumeSummary.trim() : null;

        Map<String, Object> aiResponse = pythonAiClient
                .startAiInterview(role.trim(), level, config, cleanResume)
                .block();

        if (aiResponse == null || !(aiResponse.get("question") instanceof String qText) || qText.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI could not generate the first question");
        }

        InterviewSession session = new InterviewSession();
        session.setSessionId(idGenerator.incrementAndGet());
        session.setCandidateName(candidateName.trim());
        session.setRole(role.trim());
        session.setDifficulty(level);
        session.setResumeSummary(cleanResume);
        session.setConfig(config);
        session.setCurrentQuestionIndex(0);
        session.setCompleted(false);
        session.setCreatedAt(Instant.now().toString());
        session.setQuestions(new ArrayList<>(List.of(new InterviewQuestion(1, role.trim(), level, qText.trim()))));

        persistSessionEntity(session);
        saveQuestion(session.getSessionId(), session.getQuestions().get(0));
        cache.put(session.getSessionId(), session);
        return session;
    }

    public synchronized List<InterviewSession> getAllSessions() {
        List<InterviewSessionEntity> entities = sessionRepository.findAll();
        entities.sort((a, b) -> b.getSessionId().compareTo(a.getSessionId()));
        List<InterviewSession> result = new ArrayList<>();
        for (InterviewSessionEntity entity : entities) {
            result.add(getSession(entity.getSessionId()));
        }
        return result;
    }

    public synchronized InterviewSession getSession(Long sessionId) {
        if (sessionId == null || sessionId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid session ID");
        }
        InterviewSession cached = cache.get(sessionId);
        if (cached != null) {
            return cached;
        }
        InterviewSessionEntity entity = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview session not found"));
        InterviewSession restored = restoreSession(entity);
        cache.put(sessionId, restored);
        return restored;
    }

    public synchronized void deleteSession(Long sessionId) {
        if (sessionId == null || sessionId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid session ID");
        }
        if (!sessionRepository.existsById(sessionId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Interview session not found");
        }
        sessionRepository.deleteById(sessionId);
        cache.remove(sessionId);
    }

    public synchronized InterviewQuestion getCurrentQuestion(Long sessionId) {
        InterviewSession session = getSession(sessionId);
        if (session.isCompleted()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Interview is already completed");
        }
        return session.getQuestions().get(session.getCurrentQuestionIndex());
    }

    public Mono<Map<String, Object>> evaluateAnswer(Long sessionId, String answer) {
        final InterviewSession session;
        final InterviewQuestion currentQuestion;
        final String submittedAnswer;
        final int questionNumber;

        synchronized (this) {
            session = getSession(sessionId);
            if (session.isCompleted()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Interview is already completed");
            }
            if (answer == null || answer.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Answer cannot be empty");
            }
            currentQuestion = session.getQuestions().get(session.getCurrentQuestionIndex());
            submittedAnswer = answer.trim();
            questionNumber = session.getCurrentQuestionIndex() + 1;
        }

        List<String> prevQuestions = session.getQuestions().stream().map(InterviewQuestion::getQuestion).toList();
        List<String> prevAnswers = new ArrayList<>(session.getAnswers());

        return pythonAiClient.submitAdaptiveAnswer(
                session.getRole(),
                currentQuestion.getQuestion(),
                submittedAnswer,
                session.getDifficulty(),
                session.getConfig(),
                session.getResumeSummary(),
                questionNumber,
                prevQuestions,
                prevAnswers
        ).map(aiEval -> {
            synchronized (this) {
                int score = clampScore(aiEval.get("score"));
                int relevance = clampScore(aiEval.get("relevance"));
                int accuracy = clampScore(aiEval.get("technical_accuracy"));
                String nextDifficulty = normalizeDifficulty(String.valueOf(aiEval.getOrDefault("next_difficulty", session.getDifficulty())));
                String suggestedDifficulty = normalizeDifficulty(String.valueOf(aiEval.getOrDefault("suggested_difficulty", session.getDifficulty())));
                boolean completed = Boolean.TRUE.equals(aiEval.get("completed"));

                AnswerEvaluation evalRecord = new AnswerEvaluation();
                evalRecord.setQuestionNumber(questionNumber);
                evalRecord.setScore(score);
                evalRecord.setRelevance(relevance);
                evalRecord.setTechnicalAccuracy(accuracy);
                evalRecord.setCategoryScores(Map.of(
                        "technicalKnowledge", clampScore(aiEval.getOrDefault("technical_knowledge", accuracy)),
                        "problemSolving", clampScore(aiEval.getOrDefault("problem_solving", score)),
                        "communication", clampScore(aiEval.getOrDefault("communication", relevance)),
                        "relevance", relevance,
                        "conceptualUnderstanding", clampScore(aiEval.getOrDefault("conceptual_understanding", accuracy))
                ));
                evalRecord.setStrengths(toStringList(aiEval.get("strengths")));
                evalRecord.setImprovements(toStringList(aiEval.get("improvements")));
                evalRecord.setFeedback(String.valueOf(aiEval.getOrDefault("feedback", "")));
                Object better = aiEval.get("better_approach");
                if (better instanceof String b && !b.isBlank()) {
                    evalRecord.setBetterApproach(b.trim());
                }
                evalRecord.setSuggestedDifficulty(suggestedDifficulty);
                evalRecord.setNextDifficulty(nextDifficulty);
                evalRecord.setCompleted(completed);
                evalRecord.setCompletionReason(String.valueOf(aiEval.getOrDefault("completion_reason", "")));
                evalRecord.setHighlightedKeywords(toStringList(aiEval.get("highlighted_keywords")));
                evalRecord.setMissingConcepts(toStringList(aiEval.get("missing_concepts")));
                evalRecord.setIdealAnswerOutline(String.valueOf(aiEval.getOrDefault("ideal_answer_outline", "")));

                session.getAnswers().add(submittedAnswer);
                session.getEvaluations().add(evalRecord);
                session.setDifficulty(nextDifficulty);

                InterviewSessionEntity entity = sessionRepository.findById(sessionId)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Database session not found"));
                saveAnswer(entity, submittedAnswer, evalRecord);

                InterviewQuestion nextQObj = null;
                if (completed) {
                    session.setCompleted(true);
                    session.setFinalReport(buildFinalReport(session));
                } else {
                    String nextText = String.valueOf(aiEval.getOrDefault("next_question", "")).trim();
                    if (nextText.isEmpty()) {
                        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI did not generate the next question");
                    }
                    nextQObj = new InterviewQuestion(questionNumber + 1, session.getRole(), nextDifficulty, nextText);
                    session.getQuestions().add(nextQObj);
                    session.setCurrentQuestionIndex(session.getQuestions().size() - 1);
                    saveQuestion(sessionId, nextQObj);
                }

                persistSessionEntity(session);

                Map<String, Object> response = new LinkedHashMap<>(aiEval);
                response.put("score", score);
                response.put("category_scores", evalRecord.getCategoryScores());
                response.put("nextDifficulty", nextDifficulty);
                response.put("completed", completed);
                response.put("nextQuestion", nextQObj);
                response.put("session", session);
                return response;
            }
        });
    }

    public synchronized InterviewSession completeSession(Long sessionId) {
        InterviewSession session = getSession(sessionId);
        session.setCompleted(true);
        session.setFinalReport(buildFinalReport(session));
        persistSessionEntity(session);
        return session;
    }

    public Mono<byte[]> generateQuestionAudio(Long sessionId, Integer questionIndex) {
        final String text;
        synchronized (this) {
            InterviewSession session = getSession(sessionId);
            int idx = questionIndex != null ? questionIndex : session.getCurrentQuestionIndex();
            if (idx < 0 || idx >= session.getQuestions().size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid question index");
            }
            text = session.getQuestions().get(idx).getQuestion();
        }
        return pythonAiClient.synthesizeSpeech(text);
    }

    public Mono<Map<String, Object>> transcribeAudio(Long sessionId, MultipartFile chunk) {
        synchronized (this) {
            getSession(sessionId);
            if (chunk == null || chunk.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Audio recording cannot be empty");
            }
        }
        return pythonAiClient.analyzeChunk(chunk);
    }

    public Mono<Map<String, Object>> analyzeCandidateVisual(Long sessionId, MultipartFile frame, int width, int height) {
        synchronized (this) {
            getSession(sessionId);
            if (frame == null || frame.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Camera frame cannot be empty");
            }
        }
        return pythonAiClient.analyzeVisual(frame, width, height).map(analysis -> {
            synchronized (this) {
                InterviewSession session = getSession(sessionId);
                Map<String, Object> record = new LinkedHashMap<>(analysis);
                record.put("timestamp", Instant.now().toString());
                session.getVisualAnalyses().add(record);
                return record;
            }
        });
    }

    private void persistSessionEntity(InterviewSession session) {
        InterviewSessionEntity entity = sessionRepository.findById(session.getSessionId())
                .orElseGet(InterviewSessionEntity::new);
        entity.setSessionId(session.getSessionId());
        entity.setCandidateName(session.getCandidateName());
        entity.setRole(session.getRole());
        entity.setDifficulty(session.getDifficulty());
        entity.setResumeSummary(encodeMetaEnvelope(session));
        entity.setCurrentQuestionIndex(session.getCurrentQuestionIndex());
        entity.setCompleted(session.isCompleted());
        sessionRepository.save(entity);
    }

    private void saveQuestion(Long sessionId, InterviewQuestion question) {
        InterviewSessionEntity sessionEntity = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session not found"));
        InterviewQuestionEntity qEntity = new InterviewQuestionEntity();
        qEntity.setSession(sessionEntity);
        qEntity.setQuestionNumber(question.getQuestionNumber());
        qEntity.setRole(question.getRole());
        qEntity.setDifficulty(question.getDifficulty());
        qEntity.setQuestion(question.getQuestion());
        questionRepository.save(qEntity);
    }

    private void saveAnswer(InterviewSessionEntity sessionEntity, String answer, AnswerEvaluation eval) {
        InterviewAnswerEntity aEntity = new InterviewAnswerEntity();
        aEntity.setSession(sessionEntity);
        aEntity.setQuestionNumber(eval.getQuestionNumber());
        aEntity.setAnswer(answer);
        aEntity.setScore(eval.getScore());
        aEntity.setRelevance(eval.getRelevance());
        aEntity.setTechnicalAccuracy(eval.getTechnicalAccuracy());
        aEntity.setFeedback(eval.getFeedback());
        aEntity.setSuggestedDifficulty(eval.getSuggestedDifficulty());
        aEntity.setNextDifficulty(eval.getNextDifficulty());
        aEntity.setCompleted(eval.isCompleted());
        aEntity.setCompletionReason(eval.getCompletionReason());
        aEntity.setIdealAnswerOutline(eval.getIdealAnswerOutline());
        answerRepository.save(aEntity);
    }

    private InterviewSession restoreSession(InterviewSessionEntity entity) {
        InterviewSession session = new InterviewSession();
        session.setSessionId(entity.getSessionId());
        session.setCandidateName(entity.getCandidateName());
        session.setRole(entity.getRole());
        session.setDifficulty(entity.getDifficulty());
        session.setCurrentQuestionIndex(entity.getCurrentQuestionIndex());
        session.setCompleted(entity.isCompleted());
        session.setCreatedAt(entity.getCreatedAt() != null ? entity.getCreatedAt().toString() : Instant.now().toString());
        decodeMetaEnvelope(entity.getResumeSummary(), session);

        List<InterviewQuestionEntity> qEntities = questionRepository.findBySessionOrderByQuestionNumberAsc(entity);
        for (InterviewQuestionEntity q : qEntities) {
            session.getQuestions().add(new InterviewQuestion(q.getQuestionNumber(), q.getRole(), q.getDifficulty(), q.getQuestion()));
        }

        List<InterviewAnswerEntity> aEntities = answerRepository.findBySessionOrderByQuestionNumberAsc(entity);
        for (InterviewAnswerEntity a : aEntities) {
            session.getAnswers().add(a.getAnswer());
            if (a.getScore() != null) {
                AnswerEvaluation ev = new AnswerEvaluation();
                ev.setQuestionNumber(a.getQuestionNumber());
                ev.setScore(a.getScore());
                ev.setRelevance(a.getRelevance() != null ? a.getRelevance() : 0);
                ev.setTechnicalAccuracy(a.getTechnicalAccuracy() != null ? a.getTechnicalAccuracy() : 0);
                ev.setFeedback(a.getFeedback() != null ? a.getFeedback() : "");
                ev.setSuggestedDifficulty(a.getSuggestedDifficulty() != null ? a.getSuggestedDifficulty() : session.getDifficulty());
                ev.setNextDifficulty(a.getNextDifficulty() != null ? a.getNextDifficulty() : session.getDifficulty());
                ev.setCompleted(a.isCompleted());
                ev.setCompletionReason(a.getCompletionReason() != null ? a.getCompletionReason() : "");
                ev.setIdealAnswerOutline(a.getIdealAnswerOutline());
                session.getEvaluations().add(ev);
            }
        }
        return session;
    }

    private String encodeMetaEnvelope(InterviewSession session) {
        try {
            Map<String, Object> envelope = new LinkedHashMap<>();
            envelope.put("resume", session.getResumeSummary());
            envelope.put("config", session.getConfig());
            if (session.getFinalReport() != null) {
                envelope.put("finalReport", session.getFinalReport());
            }
            return META_PREFIX + objectMapper.writeValueAsString(envelope);
        } catch (Exception ignored) {
            return session.getResumeSummary();
        }
    }

    private void decodeMetaEnvelope(String raw, InterviewSession session) {
        if (raw == null || raw.isBlank()) return;
        if (!raw.startsWith(META_PREFIX)) {
            session.setResumeSummary(raw);
            return;
        }
        try {
            Map<String, Object> parsed = objectMapper.readValue(
                    raw.substring(META_PREFIX.length()),
                    new TypeReference<>() {}
            );
            if (parsed.get("resume") instanceof String r) {
                session.setResumeSummary(r);
            }
            if (parsed.get("config") != null) {
                session.setConfig(objectMapper.convertValue(parsed.get("config"), InterviewConfig.class));
            }
            if (parsed.get("finalReport") != null) {
                session.setFinalReport(objectMapper.convertValue(parsed.get("finalReport"), SessionFinalReport.class));
            }
        } catch (Exception ignored) {
            session.setResumeSummary(raw);
        }
    }

    private SessionFinalReport buildFinalReport(InterviewSession session) {
        List<AnswerEvaluation> evals = session.getEvaluations();
        SessionFinalReport report = new SessionFinalReport();
        report.setGeneratedAt(Instant.now().toString());
        if (evals.isEmpty()) {
            report.setOverallScore(0);
            report.setCategoryAverages(Map.of(
                    "technicalKnowledge", 0, "problemSolving", 0,
                    "communication", 0, "relevance", 0, "conceptualUnderstanding", 0
            ));
            report.setRecommendations(List.of("Answer at least 3 questions to generate skill diagnostics."));
            return report;
        }

        int count = evals.size();
        int overall = Math.round((float) evals.stream().mapToInt(AnswerEvaluation::getScore).sum() / count);
        int tech = Math.round((float) evals.stream().mapToInt(e -> e.getCategoryScores().getOrDefault("technicalKnowledge", e.getTechnicalAccuracy())).sum() / count);
        int prob = Math.round((float) evals.stream().mapToInt(e -> e.getCategoryScores().getOrDefault("problemSolving", e.getScore())).sum() / count);
        int comm = Math.round((float) evals.stream().mapToInt(e -> e.getCategoryScores().getOrDefault("communication", e.getRelevance())).sum() / count);
        int rel = Math.round((float) evals.stream().mapToInt(AnswerEvaluation::getRelevance).sum() / count);
        int conc = Math.round((float) evals.stream().mapToInt(e -> e.getCategoryScores().getOrDefault("conceptualUnderstanding", e.getTechnicalAccuracy())).sum() / count);

        report.setOverallScore(overall);
        report.setCategoryAverages(Map.of(
                "technicalKnowledge", tech,
                "problemSolving", prob,
                "communication", comm,
                "relevance", rel,
                "conceptualUnderstanding", conc
        ));
        report.setStrengthsSummary(evals.stream().flatMap(e -> e.getStrengths().stream()).distinct().limit(5).toList());
        report.setWeaknessesSummary(evals.stream().flatMap(e -> e.getImprovements().stream()).distinct().limit(5).toList());
        report.setMissingConceptsSummary(evals.stream().flatMap(e -> e.getMissingConcepts().stream()).distinct().limit(6).toList());
        report.setRecommendations(List.of(
                "Review missed concepts from evaluated turns and structure answers around explicit trade-offs.",
                "Practice concise problem-solving explanations aligned to your target experience level."
        ));

        if (!session.getVisualAnalyses().isEmpty()) {
            report.setConfidenceAndClarityNote(
                    "Camera framing recorded " + session.getVisualAnalyses().size()
                            + " posture/gaze snapshot(s) (framing alignment only, not emotional confidence)."
            );
        }
        return report;
    }

    private InterviewConfig sanitizeConfig(InterviewConfig input) {
        InterviewConfig cfg = new InterviewConfig();
        if (input == null) return cfg;
        String exp = input.getExperienceLevel() != null ? input.getExperienceLevel().trim().toUpperCase() : "MID";
        cfg.setExperienceLevel(EXPERIENCE_LEVELS.contains(exp) ? exp : "MID");
        String type = input.getInterviewType() != null ? input.getInterviewType().trim().toUpperCase() : "TECHNICAL";
        cfg.setInterviewType(INTERVIEW_TYPES.contains(type) ? type : "TECHNICAL");
        cfg.setTargetQuestionCount(clampTargetQuestionCount(input.getTargetQuestionCount()));
        cfg.setDurationMinutes(clampDurationMinutes(input.getDurationMinutes()));
        cfg.setProgrammingLanguage(input.getProgrammingLanguage());
        cfg.setJobDescription(input.getJobDescription());
        return cfg;
    }

    private int clampTargetQuestionCount(int count) {
        return Math.max(3, Math.min(10, count));
    }

    private int clampDurationMinutes(int minutes) {
        return Math.max(10, Math.min(45, minutes));
    }

    private String normalizeDifficulty(String raw) {
        String clean = raw == null ? "BEGINNER" : raw.trim().toUpperCase();
        return DIFFICULTIES.contains(clean) ? clean : "BEGINNER";
    }

    private int clampScore(Object value) {
        int n = value instanceof Number num ? num.intValue() : 0;
        return Math.max(0, Math.min(100, n));
    }

    private List<String> toStringList(Object value) {
        if (!(value instanceof List<?> rawList)) return List.of();
        return rawList.stream().filter(String.class::isInstance).map(String.class::cast).toList();
    }
}
