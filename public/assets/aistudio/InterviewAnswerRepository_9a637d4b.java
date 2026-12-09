
package interview_backend.repository;

import interview_backend.entity.InterviewAnswerEntity;
import interview_backend.entity.InterviewSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InterviewAnswerRepository
        extends JpaRepository<InterviewAnswerEntity, Long> {

    List<InterviewAnswerEntity> findBySessionOrderByQuestionNumberAsc(
            InterviewSessionEntity session
    );
}
