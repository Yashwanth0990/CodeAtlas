import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { compareProblems, getProfiles } from '../services/api';
import { ProblemComparisonResult, Profile } from '../types';
import { 
  GitCompare, Search, CheckCircle, ExternalLink, 
  AlertCircle, ChevronRight, Award, Flame, BookOpen 
} from 'lucide-react';

const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const u1 = searchParams.get('u1') || '';
  const u2 = searchParams.get('u2') || '';

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [comparison, setComparison] = useState<ProblemComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Selection states (if u1 and u2 are not yet set)
  const [selectedU1, setSelectedU1] = useState(u1);
  const [selectedU2, setSelectedU2] = useState(u2);
  
  // Tabs and search/filters
  const [activeTab, setActiveTab] = useState<'topics' | 'unique' | 'common'>('topics');
  const [problemSearch, setProblemSearch] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<'All' | 'LeetCode' | 'CodeForces'>('All');

  // Fetch all profiles for dropdown selection
  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setProfilesLoading(true);
        const fetched = await getProfiles();
        setProfiles(fetched);
      } catch (err) {
        console.error('Failed to load profiles:', err);
      } finally {
        setProfilesLoading(false);
      }
    };
    fetchProfiles();
  }, []);

  // Fetch comparison data when u1 and u2 are present in url
  useEffect(() => {
    const fetchComparison = async () => {
      if (!u1 || !u2) {
        setComparison(null);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        const data = await compareProblems([u1, u2]);
        setComparison(data);
        // Sync selectors
        setSelectedU1(u1);
        setSelectedU2(u2);
      } catch (err) {
        console.error('Failed to load comparison data:', err);
        setError('Could not load comparison data. Please make sure the usernames are correct and have active profiles.');
      } finally {
        setLoading(false);
      }
    };

    fetchComparison();
  }, [u1, u2]);

  const handleCompareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedU1 && selectedU2 && selectedU1 !== selectedU2) {
      setSearchParams({ u1: selectedU1, u2: selectedU2 });
    } else if (selectedU1 === selectedU2) {
      setError('Please select two different profiles to compare.');
    }
  };

  // Find profile details for compared users
  const user1Profile = useMemo(() => profiles.find(p => p.userId === u1), [profiles, u1]);
  const user2Profile = useMemo(() => profiles.find(p => p.userId === u2), [profiles, u2]);

  // Topic overlap calculations ordered by significance
  const sortedTopics = useMemo(() => {
    if (!comparison || !comparison.topicOverlap) return [];
    
    return Object.entries(comparison.topicOverlap)
      .map(([tagName, counts]) => ({
        tagName,
        user1Count: counts.user1Count || 0,
        user2Count: counts.user2Count || 0,
        totalSolved: (counts.user1Count || 0) + (counts.user2Count || 0)
      }))
      .filter(item => item.totalSolved > 0)
      .sort((a, b) => b.totalSolved - a.totalSolved);
  }, [comparison]);

  // Extract all unique tags across all problems to offer a filter pillbox
  const allUniqueTags = useMemo(() => {
    if (!comparison) return [];
    const tagsSet = new Set<string>();
    const gatherTags = (problems: any[]) => {
      problems.forEach(p => {
        if (p.tags) {
          p.tags.split(',').forEach((t: string) => {
            const trimmed = t.trim();
            if (trimmed) tagsSet.add(trimmed);
          });
        }
      });
    };

    gatherTags(comparison.solvedByOnlyUser1);
    gatherTags(comparison.solvedByOnlyUser2);
    gatherTags(comparison.solvedByBoth);
    
    return Array.from(tagsSet).sort();
  }, [comparison]);

  // Filters and searches solved problems lists
  const filterProblemsList = (list: any[]) => {
    return list.filter(p => {
      const matchSearch = p.problemTitle.toLowerCase().includes(problemSearch.toLowerCase()) ||
                          p.problemId.toLowerCase().includes(problemSearch.toLowerCase());
      
      const matchPlatform = platformFilter === 'All' || p.platform === platformFilter;
      
      const matchTag = !selectedTagFilter || (p.tags && p.tags.split(',').map((t: string) => t.trim()).includes(selectedTagFilter));
      
      return matchSearch && matchPlatform && matchTag;
    });
  };

  const filteredOnlyUser1 = useMemo(() => comparison ? filterProblemsList(comparison.solvedByOnlyUser1) : [], [comparison, problemSearch, platformFilter, selectedTagFilter]);
  const filteredOnlyUser2 = useMemo(() => comparison ? filterProblemsList(comparison.solvedByOnlyUser2) : [], [comparison, problemSearch, platformFilter, selectedTagFilter]);
  const filteredBoth = useMemo(() => comparison ? filterProblemsList(comparison.solvedByBoth) : [], [comparison, problemSearch, platformFilter, selectedTagFilter]);

  const difficultyStyles = (difficulty: string) => {
    const d = difficulty.toLowerCase();
    if (d === 'easy' || (parseInt(d) >= 800 && parseInt(d) <= 1100)) {
      return 'bg-green-100 text-green-800 border-green-200';
    }
    if (d === 'medium' || (parseInt(d) >= 1200 && parseInt(d) <= 1500)) {
      return 'bg-amber-100 text-amber-800 border-amber-200';
    }
    if (d === 'hard' || parseInt(d) >= 1600) {
      return 'bg-red-100 text-red-800 border-red-200';
    }
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const problemUrl = (platform: string, problemId: string) => {
    if (platform === 'LeetCode') {
      return `https://leetcode.com/problems/${problemId}`;
    }
    // Codeforces (usually formatted as contest + index, e.g. 1900A, which needs separate contest id and index in URL)
    const contestId = problemId.match(/^\d+/)?.[0];
    const index = problemId.match(/[A-Z]\d*$/)?.[0];
    if (contestId && index) {
      return `https://codeforces.com/problemset/problem/${contestId}/${index}`;
    }
    return 'https://codeforces.com/problemset';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-navy-900 mb-3 flex items-center justify-center">
          <GitCompare className="mr-3 text-teal-600" size={36} />
          Problem-Wise Comparison
        </h1>
        <p className="text-gray-600 text-lg max-w-xl mx-auto">
          Compare problem solving records, identify unique problems solved, and uncover topic coverages with your peers
        </p>
      </div>

      {/* Select Coder Form */}
      <div className="bg-white rounded-2xl shadow-soft p-6 mb-8 max-w-3xl mx-auto border border-gray-100">
        <h3 className="text-lg font-bold text-navy-900 mb-4 flex items-center">
          <BookOpen className="text-teal-600 mr-2" size={20} />
          Select Coders to Compare
        </h3>
        <form onSubmit={handleCompareSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Coder 1</label>
            <select
              value={selectedU1}
              onChange={(e) => setSelectedU1(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              disabled={profilesLoading}
            >
              <option value="">Select profile...</option>
              {profiles.map(p => (
                <option key={p.userId} value={p.userId}>{p.userId} ({p.college})</option>
              ))}
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Coder 2</label>
            <select
              value={selectedU2}
              onChange={(e) => setSelectedU2(e.target.value)}
              className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              disabled={profilesLoading}
            >
              <option value="">Select profile...</option>
              {profiles.map(p => (
                <option key={p.userId} value={p.userId} disabled={p.userId === selectedU1}>
                  {p.userId} ({p.college})
                </option>
              ))}
            </select>
          </div>
          
          <button
            type="submit"
            disabled={!selectedU1 || !selectedU2 || selectedU1 === selectedU2 || loading}
            className="w-full bg-teal-600 hover:bg-teal-500 disabled:bg-gray-300 text-white p-3 rounded-lg font-bold transition-all duration-200 shadow-md flex items-center justify-center space-x-2"
          >
            <GitCompare size={20} />
            <span>Compare Now</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl max-w-3xl mx-auto flex items-center space-x-2 mb-8">
          <AlertCircle size={20} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="flex flex-col justify-center items-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-teal-600 mb-4"></div>
          <span className="text-lg text-gray-600 font-medium">Fetching comparison, downloading problem tags and synchronizing database...</span>
        </div>
      )}

      {/* Comparison Dashboard */}
      {comparison && !loading && (
        <div className="space-y-8 animate-fade-in">
          
          {/* Coder Comparison Visual Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            
            {/* User 1 Summary Card */}
            <div className="bg-white rounded-2xl shadow-soft border border-teal-50 p-6 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300">
              <div>
                <span className="bg-teal-50 text-teal-700 font-bold px-3 py-1 rounded-full text-xs">CODER 1</span>
                <h3 className="text-2xl font-extrabold text-navy-900 mt-3">{comparison.user1}</h3>
                <p className="text-gray-500 text-sm mt-1">{user1Profile?.college || 'University Partner'}</p>
                
                <div className="mt-6 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">LeetCode Solved</span>
                    <span className="font-semibold text-navy-900">{user1Profile?.lcTotalSolved || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">Codeforces Rating</span>
                    <span className="font-semibold text-navy-900">{user1Profile?.cfRating ? `${user1Profile.cfRating} (${user1Profile.cfRank})` : 'Unrated'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">Unique Problems Solved</span>
                    <span className="font-semibold text-teal-600">+{comparison.solvedByOnlyUser1.length}</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-gray-500 text-sm">Total Tracked Problems</span>
                <span className="text-2xl font-black text-teal-600">{comparison.user1SolvedCount}</span>
              </div>
            </div>

            {/* VS Divider Card */}
            <div className="bg-gradient-to-tr from-navy-900 to-navy-800 text-white rounded-2xl shadow-soft p-6 flex flex-col justify-between items-center text-center">
              <div className="flex items-center justify-center bg-teal-500 rounded-full h-16 w-16 text-navy-900 font-black text-xl shadow-lg mt-6">
                VS
              </div>
              <div className="my-8">
                <h4 className="text-sm font-bold text-gray-300 uppercase tracking-widest">Shared Accomplishments</h4>
                <p className="text-4xl font-black text-teal-400 mt-2">{comparison.solvedByBoth.length}</p>
                <p className="text-gray-400 text-xs mt-1">problems solved by both coders</p>
              </div>
              <div className="text-sm text-gray-300 flex items-center justify-center space-x-1.5 bg-navy-800 py-2 px-4 rounded-full">
                <Flame size={16} className="text-orange-400" />
                <span>Peer Coding Synergy</span>
              </div>
            </div>

            {/* User 2 Summary Card */}
            <div className="bg-white rounded-2xl shadow-soft border border-purple-50 p-6 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300">
              <div>
                <span className="bg-purple-50 text-purple-700 font-bold px-3 py-1 rounded-full text-xs">CODER 2</span>
                <h3 className="text-2xl font-extrabold text-navy-900 mt-3">{comparison.user2}</h3>
                <p className="text-gray-500 text-sm mt-1">{user2Profile?.college || 'University Partner'}</p>
                
                <div className="mt-6 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">LeetCode Solved</span>
                    <span className="font-semibold text-navy-900">{user2Profile?.lcTotalSolved || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">Codeforces Rating</span>
                    <span className="font-semibold text-navy-900">{user2Profile?.cfRating ? `${user2Profile.cfRating} (${user2Profile.cfRank})` : 'Unrated'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-gray-500">Unique Problems Solved</span>
                    <span className="font-semibold text-purple-600">+{comparison.solvedByOnlyUser2.length}</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-gray-500 text-sm">Total Tracked Problems</span>
                <span className="text-2xl font-black text-purple-600">{comparison.user2SolvedCount}</span>
              </div>
            </div>

          </div>

          {/* Interactive Navigation Tabs */}
          <div className="bg-white rounded-2xl shadow-soft p-4 border border-gray-100">
            <div className="flex flex-wrap space-x-2 border-b border-gray-100 pb-3 mb-6">
              <button
                onClick={() => setActiveTab('topics')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                  activeTab === 'topics'
                    ? 'bg-navy-900 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-navy-900'
                }`}
              >
                Topic Coverage Compare
              </button>
              <button
                onClick={() => setActiveTab('unique')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                  activeTab === 'unique'
                    ? 'bg-navy-900 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-navy-900'
                }`}
              >
                Unique Problems ({comparison.solvedByOnlyUser1.length + comparison.solvedByOnlyUser2.length})
              </button>
              <button
                onClick={() => setActiveTab('common')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
                  activeTab === 'common'
                    ? 'bg-navy-900 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-navy-900'
                }`}
              >
                Common Problems ({comparison.solvedByBoth.length})
              </button>
            </div>

            {/* TAB CONTENT: TOPIC COVERAGE */}
            {activeTab === 'topics' && (
              <div className="space-y-6">
                <div className="mb-4">
                  <h3 className="text-lg font-bold text-navy-900">Platform Topic Coverage Map</h3>
                  <p className="text-sm text-gray-500">Displays the comparative volume of solved problems per specific topic/tag.</p>
                </div>
                
                {sortedTopics.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">No topic overlap data available</div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {sortedTopics.map(topic => {
                      const max = Math.max(topic.user1Count, topic.user2Count);
                      const user1Width = max > 0 ? (topic.user1Count / max) * 100 : 0;
                      const user2Width = max > 0 ? (topic.user2Count / max) * 100 : 0;

                      return (
                        <div key={topic.tagName} className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex flex-col justify-between">
                          <div className="flex justify-between items-center mb-3">
                            <span className="font-bold text-navy-800 bg-teal-50 px-2.5 py-1 rounded-md text-xs border border-teal-100 uppercase tracking-wide">
                              {topic.tagName}
                            </span>
                            <span className="text-xs text-gray-500 font-semibold">Total Solved: {topic.user1Count + topic.user2Count}</span>
                          </div>

                          <div className="space-y-3">
                            {/* User 1 bar */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs font-semibold text-gray-600">
                                <span>{comparison.user1}</span>
                                <span className="text-teal-600">{topic.user1Count} solved</span>
                              </div>
                              <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                                <div 
                                  className="bg-teal-500 h-full rounded-full transition-all duration-500" 
                                  style={{ width: `${user1Width}%` }}
                                ></div>
                              </div>
                            </div>
                            
                            {/* User 2 bar */}
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs font-semibold text-gray-600">
                                <span>{comparison.user2}</span>
                                <span className="text-purple-600">{topic.user2Count} solved</span>
                              </div>
                              <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                                <div 
                                  className="bg-purple-500 h-full rounded-full transition-all duration-500" 
                                  style={{ width: `${user2Width}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: UNIQUE OR COMMON PROBLEMS LIST */}
            {(activeTab === 'unique' || activeTab === 'common') && (
              <div className="space-y-6">
                
                {/* Search & Filters Inside Tab */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex flex-wrap gap-4 items-center justify-between">
                  <div className="relative flex-1 min-w-[240px]">
                    <input
                      type="text"
                      placeholder="Search problems by name or ID..."
                      value={problemSearch}
                      onChange={(e) => setProblemSearch(e.target.value)}
                      className="w-full p-2 pl-9 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    />
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                  </div>

                  <div className="flex space-x-3 items-center">
                    <select
                      value={platformFilter}
                      onChange={(e) => setPlatformFilter(e.target.value as any)}
                      className="p-2 border border-gray-300 bg-white rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="All">All Platforms</option>
                      <option value="LeetCode">LeetCode Only</option>
                      <option value="CodeForces">CodeForces Only</option>
                    </select>

                    <select
                      value={selectedTagFilter || ''}
                      onChange={(e) => setSelectedTagFilter(e.target.value || null)}
                      className="p-2 border border-gray-300 bg-white rounded-lg text-sm max-w-[200px] focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="">All Topics</option>
                      {allUniqueTags.map(tag => (
                        <option key={tag} value={tag}>{tag}</option>
                      ))}
                    </select>

                    {(problemSearch || platformFilter !== 'All' || selectedTagFilter) && (
                      <button
                        onClick={() => {
                          setProblemSearch('');
                          setPlatformFilter('All');
                          setSelectedTagFilter(null);
                        }}
                        className="text-xs text-red-600 font-bold hover:underline"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {/* PROBLEMS PRESENTATION */}
                {activeTab === 'unique' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* User 1 Unique Solved */}
                    <div className="space-y-4">
                      <div className="bg-teal-50 bg-opacity-40 p-4 rounded-xl border border-teal-100">
                        <h4 className="font-extrabold text-teal-800 text-md flex items-center">
                          <CheckCircle className="mr-2 text-teal-600" size={18} />
                          Solved by {comparison.user1} but NOT by {comparison.user2}
                        </h4>
                        <p className="text-xs text-teal-700 mt-1">Recommended target list for {comparison.user2} to catch up!</p>
                      </div>

                      {filteredOnlyUser1.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                          No problems match the current filter
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                          {filteredOnlyUser1.map(p => (
                            <div key={p.problemId} className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between hover:border-teal-300 transition-all">
                              <div className="flex justify-between items-start">
                                <div>
                                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide text-white ${
                                      p.platform === 'LeetCode' ? 'bg-[#F89F1B]' : 'bg-[#1F8ACB]'
                                    }`}>
                                      {p.platform}
                                    </span>
                                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${difficultyStyles(p.difficulty)}`}>
                                      {p.difficulty}
                                    </span>
                                  </div>
                                  <h5 className="font-bold text-navy-900 mt-2 text-sm flex items-center">
                                    {p.problemTitle}
                                    <span className="text-xs text-gray-400 font-medium ml-1.5 font-mono">({p.problemId})</span>
                                  </h5>
                                </div>
                                <a 
                                  href={problemUrl(p.platform, p.problemId)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-gray-400 hover:text-teal-600 transition-colors p-1"
                                  title="Solve on Platform"
                                >
                                  <ExternalLink size={16} />
                                </a>
                              </div>

                              {p.tags && (
                                <div className="flex flex-wrap gap-1 mt-3.5">
                                  {p.tags.split(',').map((tag: string) => (
                                    <span 
                                      key={tag} 
                                      onClick={() => setSelectedTagFilter(tag.trim())}
                                      className="text-[9px] font-bold bg-gray-50 text-gray-500 hover:bg-teal-50 hover:text-teal-700 px-1.5 py-0.5 rounded cursor-pointer border border-gray-100 transition-colors"
                                    >
                                      {tag.trim()}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* User 2 Unique Solved */}
                    <div className="space-y-4">
                      <div className="bg-purple-50 bg-opacity-40 p-4 rounded-xl border border-purple-100">
                        <h4 className="font-extrabold text-purple-800 text-md flex items-center">
                          <CheckCircle className="mr-2 text-purple-600" size={18} />
                          Solved by {comparison.user2} but NOT by {comparison.user1}
                        </h4>
                        <p className="text-xs text-purple-700 mt-1">Recommended target list for {comparison.user1} to catch up!</p>
                      </div>

                      {filteredOnlyUser2.length === 0 ? (
                        <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                          No problems match the current filter
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                          {filteredOnlyUser2.map(p => (
                            <div key={p.problemId} className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between hover:border-purple-300 transition-all">
                              <div className="flex justify-between items-start">
                                <div>
                                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide text-white ${
                                      p.platform === 'LeetCode' ? 'bg-[#F89F1B]' : 'bg-[#1F8ACB]'
                                    }`}>
                                      {p.platform}
                                    </span>
                                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${difficultyStyles(p.difficulty)}`}>
                                      {p.difficulty}
                                    </span>
                                  </div>
                                  <h5 className="font-bold text-navy-900 mt-2 text-sm flex items-center">
                                    {p.problemTitle}
                                    <span className="text-xs text-gray-400 font-medium ml-1.5 font-mono">({p.problemId})</span>
                                  </h5>
                                </div>
                                <a 
                                  href={problemUrl(p.platform, p.problemId)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-gray-400 hover:text-purple-600 transition-colors p-1"
                                  title="Solve on Platform"
                                >
                                  <ExternalLink size={16} />
                                </a>
                              </div>

                              {p.tags && (
                                <div className="flex flex-wrap gap-1 mt-3.5">
                                  {p.tags.split(',').map((tag: string) => (
                                    <span 
                                      key={tag} 
                                      onClick={() => setSelectedTagFilter(tag.trim())}
                                      className="text-[9px] font-bold bg-gray-50 text-gray-500 hover:bg-purple-50 hover:text-purple-700 px-1.5 py-0.5 rounded cursor-pointer border border-gray-100 transition-colors"
                                    >
                                      {tag.trim()}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {activeTab === 'common' && (
                  <div className="space-y-4">
                    <div className="bg-gray-100 p-4 rounded-xl border border-gray-200">
                      <h4 className="font-extrabold text-navy-900 text-md flex items-center">
                        <Award className="mr-2 text-amber-500" size={18} />
                        Common Solved Problems ({filteredBoth.length})
                      </h4>
                      <p className="text-xs text-gray-600 mt-1">Problems successfully solved by both programmers.</p>
                    </div>

                    {filteredBoth.length === 0 ? (
                      <div className="text-center py-12 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                        No shared solved problems match the filters
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-1">
                        {filteredBoth.map(p => (
                          <div key={p.problemId} className="bg-white p-3.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide text-white ${
                                    p.platform === 'LeetCode' ? 'bg-[#F89F1B]' : 'bg-[#1F8ACB]'
                                  }`}>
                                    {p.platform}
                                  </span>
                                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${difficultyStyles(p.difficulty)}`}>
                                    {p.difficulty}
                                  </span>
                                </div>
                                <h5 className="font-bold text-navy-900 mt-2 text-sm flex items-center">
                                  {p.problemTitle}
                                  <span className="text-xs text-gray-400 font-medium ml-1.5 font-mono">({p.problemId})</span>
                                </h5>
                              </div>
                              <a 
                                href={problemUrl(p.platform, p.problemId)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-400 hover:text-navy-900 transition-colors p-1"
                              >
                                <ExternalLink size={16} />
                              </a>
                            </div>

                            {p.tags && (
                              <div className="flex flex-wrap gap-1 mt-3.5">
                                {p.tags.split(',').map((tag: string) => (
                                  <span 
                                    key={tag} 
                                    onClick={() => setSelectedTagFilter(tag.trim())}
                                    className="text-[9px] font-bold bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-navy-900 px-1.5 py-0.5 rounded cursor-pointer border border-gray-100 transition-colors"
                                  >
                                    {tag.trim()}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            )}

          </div>

        </div>
      )}

      {/* Select Coder Call to Action when empty */}
      {!u1 && !u2 && !loading && (
        <div className="text-center py-20 bg-white rounded-2xl shadow-soft border border-gray-100 max-w-3xl mx-auto flex flex-col items-center p-8">
          <div className="bg-teal-50 p-4 rounded-full text-teal-600 mb-4">
            <GitCompare size={48} />
          </div>
          <h3 className="text-2xl font-bold text-navy-900 mb-2">No Coders Selected</h3>
          <p className="text-gray-500 max-w-md mb-6">
            Pick two competitive profiles from the selectors above or visit the <Link to="/leaderboard" className="text-teal-600 font-bold hover:underline">Leaderboard</Link> to check boxes and compare profiles instantly!
          </p>
          <Link
            to="/leaderboard"
            className="bg-navy-900 text-white font-bold px-6 py-2.5 rounded-lg shadow-md hover:bg-navy-800 transition-colors flex items-center space-x-2"
          >
            <span>Go to Leaderboard</span>
            <ChevronRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
};

export default ComparePage;
