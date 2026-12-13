package interview_backend.entity;

import jakarta.persistence.*;

/**
 * JPA entity mapped to the {@code interview_answers} PostgreSQL table.
 */
@Entity
@Table(name = "interview_answers")
public class InterviewAnswerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private InterviewSessionEntity session;

    @Column(name = "question_number", nullable = false)
    private int questionNumber;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String answer;

    private Integer score;
    private Integer relevance;

    @Column(name = "technical_accuracy")
    private Integer technicalAccuracy;

    @Column(columnDefinition = "TEXT")
    private String feedback;

    @Column(name = "suggested_difficulty")
    private String suggestedDifficulty;

    @Column(name = "next_difficulty")
    private String nextDifficulty;

    private boolean completed;

    @Column(name = "completion_reason", columnDefinition = "TEXT")
    private String completionReason;

    @Column(name = "ideal_answer_outline", columnDefinition = "TEXT")
    private String idealAnswerOutline;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public InterviewSessionEntity getSession() {
        return session;
    }

    public void setSession(InterviewSessionEntity session) {
        this.session = session;
    }

    public int getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(int questionNumber) {
        this.questionNumber = questionNumber;
    }

    public String getAnswer() {
        return answer;
    }

    public void setAnswer(String answer) {
        this.answer = answer;
    }

    public Integer getScore() {
        return score;
    }

    public void setScore(Integer score) {
        this.score = score;
    }

    public Integer getRelevance() {
        return relevance;
    }

    public void setRelevance(Integer relevance) {
        this.relevance = relevance;
    }

    public Integer getTechnicalAccuracy() {
        return technicalAccuracy;
    }

    public void setTechnicalAccuracy(Integer technicalAccuracy) {
        this.technicalAccuracy = technicalAccuracy;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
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

    public String getIdealAnswerOutline() {
        return idealAnswerOutline;
    }

    public void setIdealAnswerOutline(String idealAnswerOutline) {
        this.idealAnswerOutline = idealAnswerOutline;
    }
}
