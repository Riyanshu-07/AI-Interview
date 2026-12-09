
package interview_backend.repository;

import interview_backend.entity.InterviewSessionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface InterviewSessionRepository
        extends JpaRepository<InterviewSessionEntity, Long> {

    InterviewSessionEntity findTopByOrderBySessionIdDesc();
}
