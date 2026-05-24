export interface Profile {
  userId: string;
  cfHandle: string;
  cfRating: number;
  cfMaxRating: number;
  cfRank: string;
  cfMaxRank: string;
  lcHandle: string;
  lcTotalSolved: number;
  lcTotalQuestions: number;
  lcEasySolved: number;
  lcMediumSolved: number;
  lcHardSolved: number;
  lcAcceptanceRate: number;
  lcRanking: number;
  college: string;
}
export interface UserHandle{
  userId: string;
    leetcodeUsername: string;
    codeforcesUsername: string;
    college: string ;
}

export interface UserSolvedProblem {
  id?: number;
  userId: string;
  platform: 'LeetCode' | 'CodeForces';
  problemId: string;
  problemTitle: string;
  difficulty: string;
  tags: string;
  solvedAtTimestamp: number;
}

export interface ProblemComparisonResult {
  user1: string;
  user2: string;
  user1SolvedCount: number;
  user2SolvedCount: number;
  solvedByBoth: UserSolvedProblem[];
  solvedByOnlyUser1: UserSolvedProblem[];
  solvedByOnlyUser2: UserSolvedProblem[];
  topicOverlap: {
    [tagName: string]: {
      user1Count?: number;
      user2Count?: number;
    };
  };
}