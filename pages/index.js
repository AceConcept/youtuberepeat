import { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import styles from '../styles/Home.module.css';

const HISTORY_KEY = 'youtube-looper-history';
const MAX_HISTORY = 20;

function loadHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}

function parseMinSec(minutes, seconds) {
  const m = parseInt(minutes, 10);
  const s = parseFloat(seconds);
  if (isNaN(m) || isNaN(s) || m < 0 || s < 0) return NaN;
  if (s >= 60) return NaN;
  return m * 60 + s;
}

function secondsToMinSec(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round((totalSeconds % 60) * 10) / 10;
  return {
    minutes: String(minutes),
    seconds: seconds % 1 === 0 ? String(Math.floor(seconds)) : seconds.toFixed(1),
  };
}

export default function Home() {
  // Hybrid approach: Refs for instant API access + State for UI updates
  const playerRef = useRef(null);                    // Direct API access (like this.player)
  const timeUpdateInterval = useRef(null);
  
  // Refs for loop values to avoid closure issues
  const loopStartRef = useRef(0);
  const loopEndRef = useRef(10);
  const isLoopingRef = useRef(false);
  
  // State for UI updates and component re-renders
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [videoId, setVideoId] = useState(null);
  const [loopStart, setLoopStart] = useState(0);
  const [loopEnd, setLoopEnd] = useState(10);
  const [isLooping, setIsLooping] = useState(false);
  const [loopCount, setLoopCount] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [notification, setNotification] = useState(null);
  const [history, setHistory] = useState([]);
  const [startMinutes, setStartMinutes] = useState('0');
  const [startSeconds, setStartSeconds] = useState('0');
  const [endMinutes, setEndMinutes] = useState('0');
  const [endSeconds, setEndSeconds] = useState('10');

  // Refs for DOM elements
  const videoUrlRef = useRef(null);
  const endTimeIsDefaultRef = useRef(true);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  // Load YouTube API immediately (like JavaScript version)
  useEffect(() => {
    console.log('Setting up YouTube API...');
    
    // Set up the callback first
    window.onYouTubeIframeAPIReady = () => {
      console.log('YouTube API is ready, creating player...');
      createPlayer();
    };

    // Fallback timeout in case API doesn't load
    const fallbackTimeout = setTimeout(() => {
      console.warn('YouTube API taking too long, enabling button anyway');
      setIsPlayerReady(true);
    }, 5000); // 5 second timeout

    // Load script immediately if not already loaded
    if (!window.YT && !document.querySelector('script[src*="iframe_api"]')) {
      console.log('Loading YouTube API script...');
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onload = () => {
        console.log('YouTube API script loaded');
        clearTimeout(fallbackTimeout);
      };
      script.onerror = () => {
        console.error('Failed to load YouTube API script');
        clearTimeout(fallbackTimeout);
        setIsPlayerReady(true);
      };
      document.head.appendChild(script);
    } else if (window.YT && window.YT.Player) {
      // API already loaded, create player immediately
      console.log('YouTube API already available, creating player...');
      clearTimeout(fallbackTimeout);
      createPlayer();
    } else if (window.YT) {
      console.log('YouTube API loading, waiting for Player...');
      // API is loading but Player not ready yet
      const checkReady = setInterval(() => {
        if (window.YT.Player) {
          console.log('YouTube Player now available');
          clearInterval(checkReady);
          clearTimeout(fallbackTimeout);
          createPlayer();
        }
      }, 100);
    }

    // Cleanup timeout on unmount
    return () => {
      clearTimeout(fallbackTimeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Create YouTube player
  const createPlayer = () => {
    console.log('Creating YouTube player...');
    if (window.YT && window.YT.Player) {
      try {
        const newPlayer = new window.YT.Player('player', {
          height: '400',
          width: '100%',
          videoId: '',
          playerVars: {
            'playsinline': 1,
            'controls': 1,
            'rel': 0,
            'modestbranding': 1
          },
          events: {
            'onReady': onPlayerReady,
            'onStateChange': onPlayerStateChange
          }
        });
        
        // Instant access via ref (like this.player in JavaScript)
        playerRef.current = newPlayer;
        console.log('YouTube player created successfully');
        // Don't set ready here - wait for onPlayerReady callback
      } catch (error) {
        console.error('Error creating YouTube player:', error);
        // If player creation fails, try enabling the button anyway
        setIsPlayerReady(true);
      }
    } else {
      console.error('YouTube API not available for player creation');
    }
  };

  // Player ready event
  const onPlayerReady = (event) => {
    console.log('YouTube player is ready');
    // Update UI state to indicate player is fully ready
    setIsPlayerReady(true);
    updateDuration();
    startTimeUpdate();
  };

  // Player state change event
  const onPlayerStateChange = (event) => {
    if (event.data === window.YT.PlayerState.ENDED) {
      if (isLooping) {
        restartLoop();
      }
    }
  };

  // Extract video ID from YouTube URL
  const extractVideoId = (url) => {
    const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const addToHistory = (url, extractedVideoId) => {
    const entry = { url, videoId: extractedVideoId, loadedAt: Date.now() };
    setHistory((prev) => {
      const updated = [
        entry,
        ...prev.filter((item) => item.videoId !== extractedVideoId),
      ].slice(0, MAX_HISTORY);
      saveHistory(updated);
      return updated;
    });
  };

  const loadFromHistory = (entry) => {
    if (videoUrlRef.current) {
      videoUrlRef.current.value = entry.url;
    }
    loadVideo(entry.url);
  };

  const removeFromHistory = (videoId, e) => {
    e.stopPropagation();
    const updated = history.filter((item) => item.videoId !== videoId);
    setHistory(updated);
    saveHistory(updated);
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
    showSuccess('History cleared');
  };

  // Load video
  const loadVideo = (urlOverride) => {
    const url = (
      typeof urlOverride === 'string' ? urlOverride : videoUrlRef.current?.value ?? ''
    ).trim();
    if (!url) {
      showError('Please enter a YouTube URL');
      return;
    }

    const extractedVideoId = extractVideoId(url);
    if (!extractedVideoId) {
      showError('Invalid YouTube URL. Please enter a valid YouTube video URL.');
      return;
    }

    setVideoId(extractedVideoId);
    // Check if player is fully ready and has the loadVideoById method
    if (playerRef.current && typeof playerRef.current.loadVideoById === 'function') {
      playerRef.current.loadVideoById(extractedVideoId);
      resetCounter();
      addToHistory(url, extractedVideoId);
      showSuccess('Video loaded successfully!');
    } else {
      showError('Player not ready yet. Please wait a moment and try again.');
    }
  };

  // Set loop points
  const setLoopPoints = () => {
    const start = parseMinSec(startMinutes, startSeconds);
    const end = parseMinSec(endMinutes, endSeconds);
    console.log(`🎯 Setting loop points: start=${start}, end=${end}`);

    if (isNaN(start) || isNaN(end)) {
      showError('Please enter valid minutes and seconds (seconds must be 0–59)');
      return;
    }

    if (start >= end) {
      showError('Start time must be less than end time');
      return;
    }

    // Update both state and refs
    setLoopStart(start);
    setLoopEnd(end);
    loopStartRef.current = start;
    loopEndRef.current = end;
    console.log(`✅ Loop points updated in state AND refs: ${start}s to ${end}s`);
    showSuccess(`Loop points set: ${formatTime(start)} - ${formatTime(end)}`);
  };

  // Start looping
  const startLooping = () => {
    console.log(`🚀 Starting loop: ${loopStart}s to ${loopEnd}s`);
    if (loopStart >= loopEnd) {
      showError('Please set valid loop points first');
      return;
    }

    // Update both state and ref
    setIsLooping(true);
    isLoopingRef.current = true;
    console.log(`✅ setIsLooping(true) called AND ref updated`);
    
    // Start the loop - instant access via ref with safety check
    if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
      console.log(`⏩ Seeking to start position: ${loopStart}s`);
      playerRef.current.seekTo(loopStart);
      playerRef.current.playVideo();
    } else {
      console.log('❌ Player seekTo not available');
    }
    
    showSuccess('Looping started!');
  };

  // Stop looping
  const stopLooping = () => {
    // Update both state and ref
    setIsLooping(false);
    isLoopingRef.current = false;
    // Instant access via ref with safety check
    if (playerRef.current && typeof playerRef.current.pauseVideo === 'function') {
      playerRef.current.pauseVideo();
    }
    showSuccess('Looping stopped');
  };

  // Restart loop
  const restartLoop = () => {
    console.log(`🔄 restartLoop called, isLoopingRef=${isLoopingRef.current}`);
    if (isLoopingRef.current) {
      console.log(`📈 Incrementing loop counter from ${loopCount}`);
      setLoopCount(prev => prev + 1);
      // Instant access via ref with safety check
      if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
        console.log(`⏪ Seeking back to start: ${loopStartRef.current}s`);
        playerRef.current.seekTo(loopStartRef.current);
        playerRef.current.playVideo();
        console.log(`✅ Loop restart completed`);
      } else {
        console.log('❌ Player seekTo not available during restart');
      }
    } else {
      console.log('❌ restartLoop called but isLoopingRef is false');
    }
  };

  // Reset counter
  const resetCounter = () => {
    setLoopCount(0);
    showSuccess('Counter reset');
  };

  // Start time update monitoring
  const startTimeUpdate = () => {
    console.log('🕐 Starting time update monitoring');
    if (timeUpdateInterval.current) {
      clearInterval(timeUpdateInterval.current);
    }
    
    timeUpdateInterval.current = setInterval(() => {
      // Use ref for instant access with safety check
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        const current = playerRef.current.getCurrentTime();
        setCurrentTime(current);
        
        // DEBUG: Log every few seconds to avoid spam - NOW USING REFS!
        if (Math.floor(current) % 2 === 0 && current % 1 < 0.1) {
          console.log(`⏱️ Time check: current=${current.toFixed(2)}s, loopEndRef=${loopEndRef.current}s, isLoopingRef=${isLoopingRef.current}`);
        }
        
        // Check if we need to loop - NOW USING REFS!
        if (isLoopingRef.current && current >= loopEndRef.current) {
          console.log(`🔄 LOOP TRIGGERED! current=${current.toFixed(2)}s >= loopEndRef=${loopEndRef.current}s`);
          restartLoop();
        }
      } else {
        console.log('❌ Player or getCurrentTime not available');
      }
    }, 100);
  };

  // Update duration
  const updateDuration = () => {
    // Use ref for instant access with safety check
    if (playerRef.current && typeof playerRef.current.getDuration === 'function') {
      const videoDuration = playerRef.current.getDuration();
      setDuration(videoDuration);
      
      // Set default end time if user hasn't customized it yet
      if (endTimeIsDefaultRef.current) {
        const newEndTime = Math.min(10, videoDuration);
        const { minutes, seconds } = secondsToMinSec(newEndTime);
        setEndMinutes(minutes);
        setEndSeconds(seconds);
        setLoopEnd(newEndTime);
        loopEndRef.current = newEndTime;
      }
    }
  };

  // Format time helper
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Notification functions
  const showSuccess = (message) => {
    showNotification(message, 'success');
  };

  const showError = (message) => {
    showNotification(message, 'error');
  };

  const showNotification = (message, type) => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Space bar to toggle play/pause
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && videoId) {
        e.preventDefault();
        // Use ref for instant access with safety check
        if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
          const state = playerRef.current.getPlayerState();
          if (state === window.YT.PlayerState.PLAYING) {
            playerRef.current.pauseVideo();
          } else {
            playerRef.current.playVideo();
          }
        }
      }
      
      // L key to toggle looping
      if (e.code === 'KeyL' && e.target.tagName !== 'INPUT' && videoId) {
        e.preventDefault();
        if (isLooping) {
          stopLooping();
        } else {
          startLooping();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLooping, videoId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeUpdateInterval.current) {
        clearInterval(timeUpdateInterval.current);
      }
    };
  }, []);

  const hasVideo = Boolean(videoId);

  return (
    <>
      <Head>
        <title>YouTube Video Looper</title>
        <meta name="description" content="Loop any section of a YouTube video with ease" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </Head>

      <div className={styles.container}>
        <header className={styles.header}>
          <h1>🎬 YouTube Video Looper</h1>
          <p>Loop any section of a YouTube video with ease</p>
        </header>

        <div className={styles.mainContent}>
          {/* URL Input Section */}
          <div className={styles.inputSection}>
            <div className={styles.urlInputGroup}>
              <label htmlFor="videoUrl">YouTube Video URL:</label>
              <div className={styles.urlInputContainer}>
                <input 
                  type="url" 
                  id="videoUrl" 
                  ref={videoUrlRef}
                  placeholder="https://www.youtube.com/watch?v=..." 
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      loadVideo();
                    }
                  }}
                />
                <button 
                  onClick={() => loadVideo()}
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  disabled={!isPlayerReady}
                >
                  {isPlayerReady ? 'Load Video' : 'Loading Player...'}
                </button>
              </div>
            </div>

            {history.length > 0 && (
              <div className={styles.historySection}>
                <div className={styles.historyHeader}>
                  <h3>Recent Videos</h3>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className={`${styles.btn} ${styles.btnOutline} ${styles.btnSmall}`}
                  >
                    Clear History
                  </button>
                </div>
                <ul className={styles.historyList}>
                  {history.map((entry) => (
                    <li key={entry.videoId}>
                      <button
                        type="button"
                        className={styles.historyItem}
                        onClick={() => loadFromHistory(entry)}
                        title={entry.url}
                      >
                        <span className={styles.historyVideoId}>{entry.videoId}</span>
                        <span className={styles.historyUrl}>{entry.url}</span>
                      </button>
                      <button
                        type="button"
                        className={styles.historyRemove}
                        onClick={(e) => removeFromHistory(entry.videoId, e)}
                        aria-label="Remove from history"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Video Player Section */}
          <div className={styles.videoSection}>
            <div className={styles.videoContainer}>
              <div id="player"></div>
              {!hasVideo && (
                <div className={styles.playerPlaceholder}>
                  <p>Enter a YouTube link above to load a video</p>
                </div>
              )}
            </div>

            {/* Loop Controls */}
            <div className={`${styles.loopControls} ${!hasVideo ? styles.controlsDisabled : ''}`}>
              <div className={styles.loopSettings}>
                <h3>Loop Settings</h3>
                <div className={styles.timeInputs}>
                  <div className={styles.timeInputGroup}>
                    <label>Start Time</label>
                    <div className={styles.minSecRow}>
                      <div className={styles.minSecField}>
                        <input
                          type="number"
                          id="startMinutes"
                          min="0"
                          step="1"
                          value={startMinutes}
                          disabled={!hasVideo || isLooping}
                          onChange={(e) => setStartMinutes(e.target.value)}
                        />
                        <span>min</span>
                      </div>
                      <div className={styles.minSecField}>
                        <input
                          type="number"
                          id="startSeconds"
                          min="0"
                          max="59.9"
                          step="0.1"
                          value={startSeconds}
                          disabled={!hasVideo || isLooping}
                          onChange={(e) => setStartSeconds(e.target.value)}
                        />
                        <span>sec</span>
                      </div>
                    </div>
                  </div>
                  <div className={styles.timeInputGroup}>
                    <label>End Time</label>
                    <div className={styles.minSecRow}>
                      <div className={styles.minSecField}>
                        <input
                          type="number"
                          id="endMinutes"
                          min="0"
                          step="1"
                          value={endMinutes}
                          disabled={!hasVideo || isLooping}
                          onChange={(e) => {
                            endTimeIsDefaultRef.current = false;
                            setEndMinutes(e.target.value);
                          }}
                        />
                        <span>min</span>
                      </div>
                      <div className={styles.minSecField}>
                        <input
                          type="number"
                          id="endSeconds"
                          min="0"
                          max="59.9"
                          step="0.1"
                          value={endSeconds}
                          disabled={!hasVideo || isLooping}
                          onChange={(e) => {
                            endTimeIsDefaultRef.current = false;
                            setEndSeconds(e.target.value);
                          }}
                        />
                        <span>sec</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={styles.loopActions}>
                  <button 
                    onClick={setLoopPoints}
                    className={`${styles.btn} ${styles.btnSecondary}`}
                    disabled={!hasVideo || isLooping}
                  >
                    Set Loop Points
                  </button>
                  <button 
                    onClick={startLooping}
                    className={`${styles.btn} ${styles.btnSuccess}`}
                    disabled={!hasVideo || isLooping}
                  >
                    Start Looping
                  </button>
                  <button 
                    onClick={stopLooping}
                    className={`${styles.btn} ${styles.btnDanger}`}
                    disabled={!hasVideo || !isLooping}
                  >
                    Stop Looping
                  </button>
                </div>
              </div>

              {/* Loop Counter */}
              <div className={styles.loopCounter}>
                <h3>Loop Counter</h3>
                <div className={styles.counterDisplay}>
                  <span className={styles.loopCount}>{loopCount}</span>
                  <span className={styles.counterLabel}>repetitions</span>
                </div>
                <button 
                  onClick={resetCounter}
                  className={`${styles.btn} ${styles.btnOutline}`}
                  disabled={!hasVideo}
                >
                  Reset Counter
                </button>
              </div>
            </div>

            {/* Video Info */}
            <div className={`${styles.videoInfo} ${!hasVideo ? styles.controlsDisabled : ''}`}>
              <div className={styles.currentTimeDisplay}>
                <span>Current Time: </span>
                <span>{formatTime(currentTime)}</span>
              </div>
              <div className={styles.durationDisplay}>
                <span>Duration: </span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className={styles.instructions}>
            <h3>How to use:</h3>
            <ol>
              <li>Paste a YouTube video URL and click &quot;Load Video&quot; — it&apos;s saved to your recent history</li>
              <li>Set start and end times using minutes and seconds</li>
              <li>Click &quot;Set Loop Points&quot; to confirm your selection</li>
              <li>Click &quot;Start Looping&quot; to begin the repetition</li>
              <li>Watch the counter track how many times the section has repeated</li>
            </ol>
          </div>
        </div>

        {/* Notification */}
        {notification && (
          <div className={`${styles.notification} ${styles[notification.type]}`}>
            {notification.message}
          </div>
        )}
      </div>
    </>
  );
}
