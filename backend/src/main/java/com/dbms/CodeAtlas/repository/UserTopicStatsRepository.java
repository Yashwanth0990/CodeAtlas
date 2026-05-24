package com.dbms.CodeAtlas.repository;

import com.dbms.CodeAtlas.model.UserTopicStats;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserTopicStatsRepository extends JpaRepository<UserTopicStats, Long> {
    List<UserTopicStats> findAllByUserId(String userId);
    List<UserTopicStats> findAllByUserIdIn(List<String> userIds);
    Optional<UserTopicStats> findByUserIdAndPlatformAndTopicName(String userId, String platform, String topicName);
}
