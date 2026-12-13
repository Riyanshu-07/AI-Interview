package interview_backend.model;

/**
 * Candidate configuration controlling experience level, interview type, length, and duration.
 */
public class InterviewConfig {
    private String experienceLevel = "MID";
    private String interviewType = "TECHNICAL";
    private int targetQuestionCount = 5;
    private String programmingLanguage;
    private int durationMinutes = 20;
    private String jobDescription;

    public String getExperienceLevel() {
        return experienceLevel;
    }

    public void setExperienceLevel(String experienceLevel) {
        this.experienceLevel = experienceLevel;
    }

    public String getInterviewType() {
        return interviewType;
    }

    public void setInterviewType(String interviewType) {
        this.interviewType = interviewType;
    }

    public int getTargetQuestionCount() {
        return targetQuestionCount;
    }

    public void setTargetQuestionCount(int targetQuestionCount) {
        this.targetQuestionCount = targetQuestionCount;
    }

    public String getProgrammingLanguage() {
        return programmingLanguage;
    }

    public void setProgrammingLanguage(String programmingLanguage) {
        this.programmingLanguage = programmingLanguage;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(int durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public String getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(String jobDescription) {
        this.jobDescription = jobDescription;
    }
}
