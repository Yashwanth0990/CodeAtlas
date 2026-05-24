package com.dbms.CodeAtlas.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "user_solved_problem", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"userId", "platform", "problemId"})
})
public class UserSolvedProblem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userId;

    @Column(nullable = false)
    private String platform; // "CodeForces" or "LeetCode"

    @Column(nullable = false)
    private String problemId; // e.g. "1900A" or "two-sum"

    @Column(nullable = false)
    private String problemTitle; // e.g. "Line Trip" or "Two Sum"

    private String difficulty; // e.g. "Easy", "Medium", "Hard" or rating like "800"

    @Column(length = 1000)
    private String tags; // Comma-separated tags, e.g. "greedy,math" or "Hash Table,Two Pointers"

    private Long solvedAtTimestamp; // Timestamp of when solved (if available)

    public UserSolvedProblem() {}

    public UserSolvedProblem(String userId, String platform, String problemId, String problemTitle, String difficulty, String tags, Long solvedAtTimestamp) {
        this.userId = userId;
        this.platform = platform;
        this.problemId = problemId;
        this.problemTitle = problemTitle;
        this.difficulty = difficulty;
        this.tags = tags;
        this.solvedAtTimestamp = solvedAtTimestamp;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getPlatform() {
        return platform;
    }

    public void setPlatform(String platform) {
        this.platform = platform;
    }

    public String getProblemId() {
        return problemId;
    }

    public void setProblemId(String problemId) {
        this.problemId = problemId;
    }

    public String getProblemTitle() {
        return problemTitle;
    }

    public void setProblemTitle(String problemTitle) {
        this.problemTitle = problemTitle;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(String difficulty) {
        this.difficulty = difficulty;
    }

    public String getTags() {
        return tags;
    }

    public void setTags(String tags) {
        this.tags = tags;
    }

    public Long getSolvedAtTimestamp() {
        return solvedAtTimestamp;
    }

    public void setSolvedAtTimestamp(Long solvedAtTimestamp) {
        this.solvedAtTimestamp = solvedAtTimestamp;
    }

    @Override
    public String toString() {
        return "UserSolvedProblem{" +
                "id=" + id +
                ", userId='" + userId + '\'' +
                ", platform='" + platform + '\'' +
                ", problemId='" + problemId + '\'' +
                ", problemTitle='" + problemTitle + '\'' +
                ", difficulty='" + difficulty + '\'' +
                ", tags='" + tags + '\'' +
                ", solvedAtTimestamp=" + solvedAtTimestamp +
                '}';
    }
}
