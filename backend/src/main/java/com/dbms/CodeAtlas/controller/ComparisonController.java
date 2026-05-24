package com.dbms.CodeAtlas.controller;

import com.dbms.CodeAtlas.model.UserTopicStats;
import com.dbms.CodeAtlas.model.UserSolvedProblem;
import com.dbms.CodeAtlas.service.TopicComparisonService;
import com.dbms.CodeAtlas.repository.UserSolvedProblemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@CrossOrigin(origins = "*") // Allows React frontend to call this
@RequestMapping("/api/compare")
public class ComparisonController {

    @Autowired
    private TopicComparisonService topicComparisonService;

    @Autowired
    private UserSolvedProblemRepository userSolvedProblemRepository;

    @PostMapping("/topics")
    public ResponseEntity<List<UserTopicStats>> compareTopics(@RequestBody List<String> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        // This will fetch the latest stats, update the database, and return the combined stats
        List<UserTopicStats> stats = topicComparisonService.updateAndGetTopicStats(userIds);
        return ResponseEntity.ok(stats);
    }

    @PostMapping("/problems")
    public ResponseEntity<?> compareProblems(@RequestBody List<String> userIds) {
        if (userIds == null || userIds.size() < 2) {
            return ResponseEntity.badRequest().body("Please select at least 2 users to compare.");
        }
        
        String user1 = userIds.get(0);
        String user2 = userIds.get(1);
        
        // 1. Trigger updates to pull the latest solved problems
        topicComparisonService.updateAndGetTopicStats(userIds);
        
        // 2. Fetch solved problems from database
        List<UserSolvedProblem> user1Problems = userSolvedProblemRepository.findAllByUserId(user1);
        List<UserSolvedProblem> user2Problems = userSolvedProblemRepository.findAllByUserId(user2);
        
        // 3. Compute lists
        Map<String, UserSolvedProblem> user1Map = new HashMap<>();
        for (UserSolvedProblem p : user1Problems) {
            user1Map.put(p.getPlatform() + ":" + p.getProblemId(), p);
        }
        
        Map<String, UserSolvedProblem> user2Map = new HashMap<>();
        for (UserSolvedProblem p : user2Problems) {
            user2Map.put(p.getPlatform() + ":" + p.getProblemId(), p);
        }
        
        List<UserSolvedProblem> solvedByBoth = new java.util.ArrayList<>();
        List<UserSolvedProblem> solvedByOnlyUser1 = new java.util.ArrayList<>();
        List<UserSolvedProblem> solvedByOnlyUser2 = new java.util.ArrayList<>();
        
        for (UserSolvedProblem p : user1Problems) {
            String key = p.getPlatform() + ":" + p.getProblemId();
            if (user2Map.containsKey(key)) {
                solvedByBoth.add(p);
            } else {
                solvedByOnlyUser1.add(p);
            }
        }
        
        for (UserSolvedProblem p : user2Problems) {
            String key = p.getPlatform() + ":" + p.getProblemId();
            if (!user1Map.containsKey(key)) {
                solvedByOnlyUser2.add(p);
            }
        }
        
        // 4. Compute topic counts comparison
        Map<String, Map<String, Integer>> topicOverlap = new HashMap<>();
        incrementTopicCounts(user1Problems, "user1Count", topicOverlap);
        incrementTopicCounts(user2Problems, "user2Count", topicOverlap);
        
        // 5. Construct response
        Map<String, Object> response = new HashMap<>();
        response.put("user1", user1);
        response.put("user2", user2);
        response.put("user1SolvedCount", user1Problems.size());
        response.put("user2SolvedCount", user2Problems.size());
        response.put("solvedByBoth", solvedByBoth);
        response.put("solvedByOnlyUser1", solvedByOnlyUser1);
        response.put("solvedByOnlyUser2", solvedByOnlyUser2);
        response.put("topicOverlap", topicOverlap);
        
        return ResponseEntity.ok(response);
    }
    
    private void incrementTopicCounts(List<UserSolvedProblem> problems, String userKey, Map<String, Map<String, Integer>> topicOverlap) {
        for (UserSolvedProblem p : problems) {
            if (p.getTags() != null && !p.getTags().trim().isEmpty()) {
                String[] tags = p.getTags().split(",");
                for (String tag : tags) {
                    String cleanTag = tag.trim();
                    if (!cleanTag.isEmpty()) {
                        topicOverlap.putIfAbsent(cleanTag, new HashMap<>());
                        Map<String, Integer> counts = topicOverlap.get(cleanTag);
                        counts.put(userKey, counts.getOrDefault(userKey, 0) + 1);
                    }
                }
            }
        }
    }
}

