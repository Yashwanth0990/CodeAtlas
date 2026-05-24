package com.dbms.CodeAtlas.model;

import jakarta.persistence.*;

@Entity
@Table(name = "user_topic_stats", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"userId", "platform", "topicName"})
})
public class UserTopicStats {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String userId; // Connects to CompetitiveProfile userId

    @Column(nullable = false)
    private String platform; // "CodeForces" or "LeetCode"

    @Column(nullable = false)
    private String topicName; // e.g., "dp", "math", "Dynamic Programming"

    @Column(nullable = false)
    private int problemsSolved;

    public UserTopicStats() {}

    public UserTopicStats(String userId, String platform, String topicName, int problemsSolved) {
        this.userId = userId;
        this.platform = platform;
        this.topicName = topicName;
        this.problemsSolved = problemsSolved;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }

    public String getTopicName() { return topicName; }
    public void setTopicName(String topicName) { this.topicName = topicName; }

    public int getProblemsSolved() { return problemsSolved; }
    public void setProblemsSolved(int problemsSolved) { this.problemsSolved = problemsSolved; }
}
