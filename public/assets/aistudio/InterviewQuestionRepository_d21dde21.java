
package interview_backend.repository;

import interview_backend.entity.InterviewQuestionEntity;
import interview_backend.entity.InterviewSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InterviewQuestionRepository
        extends JpaRepository<InterviewQuestionEntity, Long> {

    List<InterviewQuestionEntity> findBySessionOrderByQuestionNumberAsc(
            InterviewSessionEntity session
    );
}
