package interview_backend.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Full interview session aggregate returned to the frontend workspace.
 */
public class InterviewSession {
    private Long sessionId;
    private String candidateName;
    private String role;
    private String difficulty;
    private String resumeSummary;
    private InterviewConfig config = new InterviewConfig();
    private int currentQuestionIndex;
    private boolean completed;
    private String createdAt;
    private List<InterviewQuestion> questions = new ArrayList<>();
    private List<String> answers = new ArrayList<>();
    private List<AnswerEvaluation> evaluations = new ArrayList<>();
    private List<Map<String, Object>> visualAnalyses = new ArrayList<>();
    private SessionFinalReport finalReport;

    public Long getSessionId() {
        return sessionId;
    }

    public void setSessionId(Long sessionId) {
        this.sessionId = sessionId;
    }

    public String getCandidateName() {
        return candidateName;
    }

    public void setCandidateName(String candidateName) {
        this.candidateName = candidateName;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getResumeSummary() {
        return resumeSummary;
    }

    public void setResumeSummary(String resumeSummary) {
        this.resumeSummary = resumeSummary;
    }

    public InterviewConfig getConfig() {
        return config;
    }

    public void setConfig(InterviewConfig config) {
        this.config = config;
    }

    public int getCurrentQuestionIndex() {
        return currentQuestionIndex;
    }

    public void setCurrentQuestionIndex(int currentQuestionIndex) {
        this.currentQuestionIndex = currentQuestionIndex;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public List<InterviewQuestion> getQuestions() {
        return questions;
    }

    public void setQuestions(List<InterviewQuestion> questions) {
        this.questions = questions;
    }

    public List<String> getAnswers() {
        return answers;
    }

    public void setAnswers(List<String> answers) {
        this.answers = answers;
    }

    public List<AnswerEvaluation> getEvaluations() {
        return evaluations;
    }

    public void setEvaluations(List<AnswerEvaluation> evaluations) {
        this.evaluations = evaluations;
    }

    public List<Map<String, Object>> getVisualAnalyses() {
        return visualAnalyses;
    }

    public void setVisualAnalyses(List<Map<String, Object>> visualAnalyses) {
        this.visualAnalyses = visualAnalyses;
    }

    public SessionFinalReport getFinalReport() {
        return finalReport;
    }

    public void setFinalReport(SessionFinalReport finalReport) {
        this.finalReport = finalReport;
    }
}
