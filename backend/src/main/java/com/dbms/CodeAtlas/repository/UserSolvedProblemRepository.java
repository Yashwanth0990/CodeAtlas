package com.dbms.CodeAtlas.repository;

import com.dbms.CodeAtlas.model.UserSolvedProblem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserSolvedProblemRepository extends JpaRepository<UserSolvedProblem, Long> {
    List<UserSolvedProblem> findAllByUserId(String userId);
    List<UserSolvedProblem> findAllByUserIdIn(List<String> userIds);
    List<UserSolvedProblem> findByPlatformAndProblemId(String platform, String problemId);
    Optional<UserSolvedProblem> findByUserIdAndPlatformAndProblemId(String userId, String platform, String problemId);
}
