package interview_backend.model;

/**
 * Single interview prompt generated for a specific session turn and difficulty.
 */
public class InterviewQuestion {
    private int questionNumber;
    private String role;
    private String difficulty;
    private String question;

    public InterviewQuestion() {
    }

    public InterviewQuestion(int questionNumber, String role, String difficulty, String question) {
        this.questionNumber = questionNumber;
        this.role = role;
        this.difficulty = difficulty;
        this.question = question;
    }

    public int getQuestionNumber() {
        return questionNumber;
    }

    public void setQuestionNumber(int questionNumber) {
        this.questionNumber = questionNumber;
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

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
    }
}
