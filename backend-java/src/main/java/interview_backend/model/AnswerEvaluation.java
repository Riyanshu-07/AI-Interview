package interview_backend.model;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Structured multi-category evaluation returned for each candidate response.
 */
public class AnswerEvaluation {
    private int questionNumber;
    private int score;
    private int relevance;
    private int technicalAccuracy;
    private Map<String, Integer> categoryScores = new LinkedHashMap<>();
    private List<String> strengths = new ArrayList<>();
    private List<String> improvements = new ArrayList<>();
    private String feedback;
    private String betterApproach;
    private String suggestedDifficulty;
    private String nextDifficulty;
    private boolean completed;
    private String completionReason;
    private List<String> highlightedKeywords = new ArrayList<>();
    private List<String> missingConcepts = new ArrayList<>();
    private String idealAnswerOutline;

    public int getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(int questionNumber) {
        this.questionNumber = questionNumber;
    }

    public int getScore() {
        return score;
    }

    public void setScore(int score) {
        this.score = score;
    }

    public int getRelevance() {
        return relevance;
    }

    public void setRelevance(int relevance) {
        this.relevance = relevance;
    }

    public int getTechnicalAccuracy() {
        return technicalAccuracy;
    }

    public void setTechnicalAccuracy(int technicalAccuracy) {
        this.technicalAccuracy = technicalAccuracy;
    }

    public Map<String, Integer> getCategoryScores() {
        return categoryScores;
    }

    public void setCategoryScores(Map<String, Integer> categoryScores) {
        this.categoryScores = categoryScores;
    }

    public List<String> getStrengths() {
        return strengths;
    }

    public void setStrengths(List<String> strengths) {
        this.strengths = strengths;
    }

    public List<String> getImprovements() {
        return improvements;
    }

    public void setImprovements(List<String> improvements) {
        this.improvements = improvements;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public String getBetterApproach() {
        return betterApproach;
    }

    public void setBetterApproach(String betterApproach) {
        this.betterApproach = betterApproach;
    }

    public String getSuggestedDifficulty() {
        return suggestedDifficulty;
    }

    public void setSuggestedDifficulty(String suggestedDifficulty) {
        this.suggestedDifficulty = suggestedDifficulty;
    }

    public String getNextDifficulty() {
        return nextDifficulty;
    }

    public void setNextDifficulty(String nextDifficulty) {
        this.nextDifficulty = nextDifficulty;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }

    public String getCompletionReason() {
        return completionReason;
    }

    public void setCompletionReason(String completionReason) {
        this.completionReason = completionReason;
    }

    public List<String> getHighlightedKeywords() {
        return highlightedKeywords;
    }

    public void setHighlightedKeywords(List<String> highlightedKeywords) {
        this.highlightedKeywords = highlightedKeywords;
    }

    public List<String> getMissingConcepts() {
        return missingConcepts;
    }

    public void setMissingConcepts(List<String> missingConcepts) {
        this.missingConcepts = missingConcepts;
    }

    public String getIdealAnswerOutline() {
        return idealAnswerOutline;
    }

    public void setIdealAnswerOutline(String idealAnswerOutline) {
        this.idealAnswerOutline = idealAnswerOutline;
    }
}
