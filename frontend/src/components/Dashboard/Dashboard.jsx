import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { videoAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useVideoSocket } from '../../hooks/useVideoSocket';
import {
  Video, Upload, CheckCircle, AlertTriangle, Clock,
  TrendingUp, Play, ArrowRight, Zap, Shield, Eye
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import styles from './Dashboard.module.css';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className={styles.statCard} style={{ '--card-color': `var(--${color})`, '--card-dim': `var(--${color}-dim)` }}>
    <div className={styles.statIcon}><Icon size={20} /></div>
    <div className={styles.statBody}>
      <p className={styles.statValue}>{value ?? '—'}</p>
      <p className={styles.statLabel}>{label}</p>
      {sub && <p className={styles.statSub}>{sub}</p>}
    </div>
  </div>
);

const ProcessingItem = ({ video }) => {
  const [progress, setProgress] = useState(video.processingProgress || 0);
  const [stage, setStage] = useState(video.processingStage || 'upload');
  const [status, setStatus] = useState(video.processingStatus);

  useVideoSocket(video._id, {
    onProgress: (data) => { setProgress(data.progress); setStage(data.stage); setStatus(data.status); },
    onComplete: (data) => { setProgress(100); setStatus('completed'); setStage('complete'); },
    onError: () => setStatus('failed'),
  });

  const stageLabel = {
    upload: 'Uploading', validation: 'Validating', analysis: 'Analyzing',
    optimization: 'Optimizing', complete: 'Complete', failed: 'Failed',
  }[stage] || stage;

  return (
    <div className={styles.processingItem}>
      <div className={styles.processingMeta}>
        <Video size={16} />
        <span className={styles.processingTitle}>{video.title}</span>
        <span className={`badge badge-${status === 'completed' ? 'completed' : status === 'failed' ? 'failed' : 'processing'}`}>
          {status === 'completed' ? 'Done' : status === 'failed' ? 'Failed' : stageLabel}
        </span>
      </div>
      <div className="progress-track" style={{ marginTop: 8 }}>
        <div className="progress-fill" style={{ width: `${progress}%`, background: status === 'failed' ? 'var(--red)' : undefined }} />
      </div>
      <p className={styles.processingPct}>{progress}%</p>
    </div>
  );
};

const SensitivityBar = ({ safe, flagged, review, total }) => {
  if (!total) return null;
  return (
    <div className={styles.sensitivityBar}>
      <div style={{ width: `${(safe / total) * 100}%`, background: 'var(--green)' }} title={`Safe: ${safe}`} />
      <div style={{ width: `${(review / total) * 100}%`, background: 'var(--yellow)' }} title={`Review: ${review}`} />
      <div style={{ width: `${(flagged / total) * 100}%`, background: 'var(--red)' }} title={`Flagged: ${flagged}`} />
    </div>
  );
};

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentVideos, setRecentVideos] = useState([]);
  const [processingVideos, setProcessingVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, videosRes] = await Promise.all([
        videoAPI.stats(),
        videoAPI.list({ limit: 5, status: 'processing' }),
      ]);
      setStats(statsRes.data.stats);
      setRecentVideos(statsRes.data.recentVideos || []);
      setProcessingVideos(videosRes.data.data || []);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Global socket listener to refresh stats when any video completes
  useVideoSocket(null, {
    onComplete: () => {
      loadData();
      toast.success('Video processing complete!');
    },
  });

  const analyzedTotal = (stats?.safe || 0) + (stats?.flagged || 0) + (stats?.review || 0);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.skeletonGrid}>
          {[...Array(4)].map((_, i) => <div key={i} className={`skeleton ${styles.skeletonStat}`} />)}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},
            <span> {user?.username}</span>
          </h1>
          <p className={styles.subtitle}>Here's what's happening in your vault.</p>
        </div>
        <Link to="/upload" className="btn btn-primary hide-mobile">
          <Upload size={16} /> Upload Video
        </Link>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        <StatCard icon={Video} label="Total Videos" value={stats?.total} color="accent" />
        <StatCard icon={CheckCircle} label="Completed" value={stats?.completed} color="green" sub={`${stats?.processing || 0} processing`} />
        <StatCard icon={Shield} label="Safe Content" value={stats?.safe} color="green" sub={`${stats?.flagged || 0} flagged`} />
        <StatCard icon={AlertTriangle} label="Flagged" value={stats?.flagged} color="red" sub={`${stats?.review || 0} under review`} />
      </div>

      <div className={styles.grid2}>
        {/* Live Processing */}
        <div className="card">
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}><Zap size={16} /> Live Processing</h3>
            <Link to="/library?status=processing" className="btn btn-ghost btn-sm">View all <ArrowRight size={14} /></Link>
          </div>
          {processingVideos.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <Clock size={32} />
              <h3>No active processing</h3>
              <p style={{ fontSize: '0.85rem' }}>Upload a video to get started</p>
            </div>
          ) : (
            <div className={styles.processingList}>
              {processingVideos.map((v) => <ProcessingItem key={v._id} video={v} />)}
            </div>
          )}
        </div>

        {/* Content Analysis Summary */}
        <div className="card">
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}><TrendingUp size={16} /> Content Analysis</h3>
          </div>
          {analyzedTotal === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <Shield size={32} />
              <h3>No analyzed videos yet</h3>
            </div>
          ) : (
            <div className={styles.analysisBody}>
              <SensitivityBar
                safe={stats?.safe || 0}
                review={stats?.review || 0}
                flagged={stats?.flagged || 0}
                total={analyzedTotal}
              />
              <div className={styles.legendRow}>
                {[
                  { color: 'green', label: 'Safe', val: stats?.safe },
                  { color: 'yellow', label: 'Review', val: stats?.review },
                  { color: 'red', label: 'Flagged', val: stats?.flagged },
                ].map(({ color, label, val }) => (
                  <div key={color} className={styles.legendItem}>
                    <span className={styles.legendDot} style={{ background: `var(--${color})` }} />
                    <span>{label}</span>
                    <strong>{val || 0}</strong>
                  </div>
                ))}
              </div>
              <div className={styles.safePercent}>
                <p>{Math.round(((stats?.safe || 0) / analyzedTotal) * 100)}%</p>
                <span>of content is safe</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Videos */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className={styles.cardHeader}>
          <h3 className={styles.cardTitle}><Video size={16} /> Recent Videos</h3>
          <Link to="/library" className="btn btn-ghost btn-sm">View library <ArrowRight size={14} /></Link>
        </div>
        {recentVideos.length === 0 ? (
          <div className="empty-state" style={{ padding: '32px 16px' }}>
            <Video size={32} />
            <h3>No videos yet</h3>
            <Link to="/upload" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
              <Upload size={14} /> Upload your first video
            </Link>
          </div>
        ) : (
          <div className={styles.videoList}>
            {recentVideos.map((v) => (
              <Link to={`/videos/${v._id}`} key={v._id} className={styles.videoRow}>
                <div className={styles.videoThumb}>
                  <Play size={16} />
                </div>
                <div className={styles.videoInfo}>
                  <p className={styles.videoTitle}>{v.title}</p>
                  <p className={styles.videoMeta}>
                    {v.formattedSize} · {formatDistanceToNow(new Date(v.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <span className={`badge badge-${v.sensitivityStatus}`}>
                  {v.sensitivityStatus}
                </span>
                <span className={`badge badge-${v.processingStatus}`} style={{ marginLeft: 6 }}>
                  {v.processingStatus}
                </span>
                <ArrowRight size={16} className={styles.rowArrow} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
