import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { videoAPI } from '../../services/api';
import { useVideoSocket } from '../../hooks/useVideoSocket';
import {
  ArrowLeft, Play, Pause, Volume2, VolumeX,
  Maximize, Loader, AlertTriangle, Clock, Eye
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import styles from './PlayerPage.module.css';

export default function PlayerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const controlsTimer = useRef(null);

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        const { data } = await videoAPI.get(id);
        setVideo(data.video);
      } catch (err) {
        toast.error('Video not found');
        navigate('/library');
      } finally {
        setLoading(false);
      }
    };
    fetchVideo();
  }, [id]);

  // Listen for real-time updates if still processing
  useVideoSocket(id, {
    onComplete: ({ video: updatedVideo }) => {
      setVideo(updatedVideo);
      toast.success('Video is now ready to play!');
    },
  });

  const handleMouseMove = () => {
    setShowControls(true);
    clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 2500);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setProgress(v.currentTime);
    setDuration(v.duration || 0);
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = ratio * duration;
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setMuted(val === 0);
    }
  };

  const handleFullscreen = () => {
    const container = document.getElementById('vv-player');
    if (document.fullscreenElement) document.exitFullscreen();
    else container?.requestFullscreen();
  };

  const formatTime = (s) => {
    if (!s || isNaN(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, '0')}`;
  };

  const getSensitivityBadge = (s) => {
    const map = { safe: 'badge-safe', flagged: 'badge-flagged', review: 'badge-review', pending: 'badge-pending' };
    return map[s] || 'badge-pending';
  };

  if (loading) {
    return (
      <div className={styles.centerState}>
        <Loader size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <p>Loading video...</p>
      </div>
    );
  }

  if (!video) return null;

  const notReady = !video.streamingReady;
  const isFlagged = video.sensitivityStatus === 'flagged';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className={styles.headerMeta}>
          <span className={`badge ${getSensitivityBadge(video.sensitivityStatus)}`}>
            {video.sensitivityStatus}
          </span>
        </div>
      </div>

      <div className={styles.layout}>
        {/* ── Player ── */}
        <div className={styles.playerSection}>
          {isFlagged && (
            <div className={styles.flaggedBanner}>
              <AlertTriangle size={18} />
              <span>This video has been flagged for sensitive content. {video.flagReason}</span>
            </div>
          )}

          <div
            id="vv-player"
            className={`${styles.playerWrapper} ${!showControls ? styles.hideControls : ''}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => playing && setShowControls(false)}
          >
            {notReady ? (
              <div className={styles.notReady}>
                <Clock size={40} className="animate-pulse" style={{ color: 'var(--accent)' }} />
                <h3>Still Processing</h3>
                <p>Progress: {video.processingProgress}%</p>
                <div className="progress-track" style={{ width: 220, marginTop: 8 }}>
                  <div className="progress-fill" style={{ width: `${video.processingProgress}%` }} />
                </div>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  className={styles.video}
                  src={videoAPI.streamUrl(id)}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleTimeUpdate}
                  onEnded={() => setPlaying(false)}
                  onClick={togglePlay}
                  preload="metadata"
                />

                {/* Controls overlay */}
                <div className={styles.controls}>
                  {/* Seek bar */}
                  <div className={styles.seekBar} onClick={handleSeek}>
                    <div className={styles.seekFill} style={{ width: duration ? `${(progress / duration) * 100}%` : '0%' }} />
                  </div>

                  <div className={styles.controlRow}>
                    <div className={styles.leftControls}>
                      <button className={styles.ctrlBtn} onClick={togglePlay}>
                        {playing ? <Pause size={20} /> : <Play size={20} />}
                      </button>
                      <button className={styles.ctrlBtn} onClick={toggleMute}>
                        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                      </button>
                      <input
                        type="range" min="0" max="1" step="0.05"
                        value={muted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className={styles.volumeSlider}
                      />
                      <span className={styles.timeDisplay}>
                        {formatTime(progress)} / {formatTime(duration)}
                      </span>
                    </div>
                    <div className={styles.rightControls}>
                      <button className={styles.ctrlBtn} onClick={handleFullscreen}>
                        <Maximize size={18} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Big play button overlay when paused */}
                {!playing && (
                  <div className={styles.playOverlay} onClick={togglePlay}>
                    <div className={styles.bigPlay}><Play size={32} /></div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── Info Panel ── */}
        <div className={styles.infoPanel}>
          <h1 className={styles.videoTitle}>{video.title}</h1>
          <div className={styles.videoMeta}>
            <span><Eye size={13} /> {video.viewCount} views</span>
            <span><Clock size={13} /> {formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}</span>
            {video.formattedDuration && <span>⏱ {video.formattedDuration}</span>}
          </div>

          {video.description && (
            <p className={styles.description}>{video.description}</p>
          )}

          <div className="divider" />

          {/* Sensitivity analysis breakdown */}
          <div className={styles.analysisSection}>
            <h3>Content Analysis</h3>
            <div className={styles.scoreGrid}>
              {[
                { label: 'Violence', val: video.sensitivityDetails?.violence ?? 0 },
                { label: 'Adult', val: video.sensitivityDetails?.adult ?? 0 },
                { label: 'Hate Speech', val: video.sensitivityDetails?.hate ?? 0 },
                { label: 'Spam', val: video.sensitivityDetails?.spam ?? 0 },
              ].map(({ label, val }) => (
                <div key={label} className={styles.scoreRow}>
                  <span className={styles.scoreLabel}>{label}</span>
                  <div className="progress-track" style={{ flex: 1 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${val}%`,
                        background: val > 60 ? 'var(--red)' : val > 35 ? 'var(--yellow)' : 'var(--green)',
                      }}
                    />
                  </div>
                  <span className={styles.scoreVal}>{val}</span>
                </div>
              ))}
            </div>
            {video.sensitivityScore != null && (
              <p className={styles.overallScore}>
                Overall score: <strong>{video.sensitivityScore}/100</strong>
              </p>
            )}
          </div>

          {video.tags?.length > 0 && (
            <>
              <div className="divider" />
              <div className={styles.tags}>
                {video.tags.map((t) => (
                  <span key={t} className={styles.tag}>{t}</span>
                ))}
              </div>
            </>
          )}

          <div className="divider" />
          <div className={styles.fileMeta}>
            <div><span>Format</span><strong>{video.mimeType}</strong></div>
            <div><span>Size</span><strong>{video.formattedSize}</strong></div>
            {video.resolution?.width && (
              <div><span>Resolution</span><strong>{video.resolution.width}×{video.resolution.height}</strong></div>
            )}
            <div><span>Category</span><strong>{video.category}</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}
