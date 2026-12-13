package interview_backend.model;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Aggregated post-interview summary across all evaluated answers and optional visual checks.
 */
public class SessionFinalReport {
    private int overallScore;
    private Map<String, Integer> categoryAverages = new LinkedHashMap<>();
    private List<String> strengthsSummary = new ArrayList<>();
    private List<String> weaknessesSummary = new ArrayList<>();
    private List<String> missingConceptsSummary = new ArrayList<>();
    private List<String> recommendations = new ArrayList<>();
    private String confidenceAndClarityNote;
    private String generatedAt;

    public int getOverallScore() {
        return overallScore;
    }

    public void setOverallScore(int overallScore) {
        this.overallScore = overallScore;
    }

    public Map<String, Integer> getCategoryAverages() {
        return categoryAverages;
    }

    public void setCategoryAverages(Map<String, Integer> categoryAverages) {
        this.categoryAverages = categoryAverages;
    }

    public List<String> getStrengthsSummary() {
        return strengthsSummary;
    }

    public void setStrengthsSummary(List<String> strengthsSummary) {
        this.strengthsSummary = strengthsSummary;
    }

    public List<String> getWeaknessesSummary() {
        return weaknessesSummary;
    }

    public void setWeaknessesSummary(List<String> weaknessesSummary) {
        this.weaknessesSummary = weaknessesSummary;
    }

    public List<String> getMissingConceptsSummary() {
        return missingConceptsSummary;
    }

    public void setMissingConceptsSummary(List<String> missingConceptsSummary) {
        this.missingConceptsSummary = missingConceptsSummary;
    }

    public List<String> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(List<String> recommendations) {
        this.recommendations = recommendations;
    }

    public String getConfidenceAndClarityNote() {
        return confidenceAndClarityNote;
    }

    public void setConfidenceAndClarityNote(String confidenceAndClarityNote) {
        this.confidenceAndClarityNote = confidenceAndClarityNote;
    }

    public String getGeneratedAt() {
        return generatedAt;
    }

    public void setGeneratedAt(String generatedAt) {
        this.generatedAt = generatedAt;
    }
}
