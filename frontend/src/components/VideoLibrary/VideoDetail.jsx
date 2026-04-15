import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { videoAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useVideoSocket } from '../../hooks/useVideoSocket';
import {
  Play, Edit, Trash2, RefreshCw, ArrowLeft, Shield,
  AlertTriangle, CheckCircle, Clock, Eye, Tag, Info
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import styles from './VideoDetail.module.css';

const ScoreBar = ({ label, value, color }) => (
  <div className={styles.scoreRow}>
    <span className={styles.scoreLabel}>{label}</span>
    <div className={styles.scoreTrack}>
      <div className={styles.scoreFill} style={{ width: `${value}%`, background: `var(--${color})` }} />
    </div>
    <span className={styles.scoreVal}>{value}</span>
  </div>
);

export default function VideoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isEditor, user } = useAuth();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchVideo = async () => {
    try {
      const { data } = await videoAPI.get(id);
      setVideo(data.video);
      setEditForm({
        title: data.video.title,
        description: data.video.description,
        category: data.video.category,
        tags: (data.video.tags || []).join(', '),
        isPublic: data.video.isPublic,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Video not found');
      navigate('/library');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVideo(); }, [id]);

  useVideoSocket(id, {
    onProgress: (d) => setVideo((v) => v ? { ...v, processingProgress: d.progress, processingStage: d.stage, processingStatus: 'processing' } : v),
    onComplete: (d) => { setVideo((v) => v ? { ...v, ...d.video } : v); toast.success('Processing complete!'); },
    onError: (d) => { setVideo((v) => v ? { ...v, processingStatus: 'failed' } : v); toast.error('Processing failed'); },
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...editForm,
        tags: editForm.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      const { data } = await videoAPI.update(id, payload);
      setVideo(data.video);
      setEditing(false);
      toast.success('Video updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this video permanently?')) return;
    try {
      await videoAPI.delete(id);
      toast.success('Video deleted');
      navigate('/library');
    } catch { toast.error('Delete failed'); }
  };

  const handleReprocess = async () => {
    try {
      await videoAPI.reprocess(id);
      toast.success('Reprocessing started');
      fetchVideo();
    } catch { toast.error('Failed to start reprocessing'); }
  };

  const canEdit = isAdmin || (isEditor && video?.uploadedBy?._id === user?._id);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.skeletonHeader} />
        <div className={styles.skeletonBody} />
      </div>
    );
  }

  if (!video) return null;

  const s = video.sensitivityDetails || {};
  const overallScore = video.sensitivityScore;

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/library')}>
          <ArrowLeft size={15} /> Back to Library
        </button>
        <div className={styles.topActions}>
          {video.streamingReady && (
            <Link to={`/videos/${id}/play`} className="btn btn-primary btn-sm">
              <Play size={14} /> Watch
            </Link>
          )}
          {canEdit && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditing(!editing)}>
                <Edit size={14} /> {editing ? 'Cancel' : 'Edit'}
              </button>
              {isAdmin && (
                <button className="btn btn-secondary btn-sm" onClick={handleReprocess}>
                  <RefreshCw size={14} /> Reprocess
                </button>
              )}
              <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className={styles.layout}>
        {/* Left: details */}
        <div className={styles.main}>
          {editing ? (
            <div className="card">
              <h3 style={{ marginBottom: 20 }}>Edit Video</h3>
              <div className="form-group">
                <label className="label">Title</label>
                <input className="input" value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="label">Description</label>
                <textarea className="input" rows={4} value={editForm.description}
                  onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                  style={{ resize: 'vertical' }} />
              </div>
              <div className="form-group">
                <label className="label">Tags</label>
                <input className="input" value={editForm.tags}
                  onChange={(e) => setEditForm((f) => ({ ...f, tags: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="label">Category</label>
                <select className="input" value={editForm.category}
                  onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}>
                  {['uncategorized','education','entertainment','marketing','training','news','other'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="card">
              <h1 className={styles.videoTitle}>{video.title}</h1>
              {video.description && <p className={styles.videoDesc}>{video.description}</p>}
              <div className={styles.metaGrid}>
                <div className={styles.metaItem}><span>Status</span>
                  <span className={`badge badge-${video.processingStatus}`}>{video.processingStatus}</span>
                </div>
                <div className={styles.metaItem}><span>Size</span><strong>{video.formattedSize}</strong></div>
                {video.duration && <div className={styles.metaItem}><span>Duration</span><strong>{video.formattedDuration}</strong></div>}
                {video.resolution?.width && (
                  <div className={styles.metaItem}><span>Resolution</span><strong>{video.resolution.width}×{video.resolution.height}</strong></div>
                )}
                <div className={styles.metaItem}><span>Category</span><strong>{video.category}</strong></div>
                <div className={styles.metaItem}><span>Views</span><strong><Eye size={12} style={{ display: 'inline' }} /> {video.viewCount}</strong></div>
                <div className={styles.metaItem}><span>Uploaded</span><strong>{format(new Date(video.createdAt), 'MMM d, yyyy')}</strong></div>
                <div className={styles.metaItem}><span>By</span><strong>{video.uploadedBy?.username}</strong></div>
              </div>
              {(video.tags || []).length > 0 && (
                <div className={styles.tagsRow}>
                  <Tag size={13} />
                  {video.tags.map((t) => <span key={t} className={styles.tag}>{t}</span>)}
                </div>
              )}
            </div>
          )}

          {/* Processing progress if active */}
          {(video.processingStatus === 'processing' || video.processingStatus === 'pending') && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3 style={{ marginBottom: 16 }}>Processing...</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{video.processingStage}</span>
                <span style={{ fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{video.processingProgress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${video.processingProgress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Right: sensitivity panel */}
        <div className={styles.side}>
          <div className="card">
            <h3 className={styles.panelTitle}><Shield size={16} /> Content Analysis</h3>
            <div className={styles.sensitivityStatus}>
              <div className={`${styles.sensIcon} ${styles[`sens_${video.sensitivityStatus}`]}`}>
                {video.sensitivityStatus === 'safe' && <CheckCircle size={24} />}
                {video.sensitivityStatus === 'flagged' && <AlertTriangle size={24} />}
                {video.sensitivityStatus === 'review' && <Clock size={24} />}
                {video.sensitivityStatus === 'pending' && <Info size={24} />}
              </div>
              <div>
                <p className={styles.sensStatusLabel}>{video.sensitivityStatus?.toUpperCase()}</p>
                {overallScore != null && <p className={styles.sensScore}>Score: {overallScore}/100</p>}
              </div>
            </div>
            {video.flagReason && (
              <div className={styles.flagBox}>
                <AlertTriangle size={14} />
                <p>{video.flagReason}</p>
              </div>
            )}
            {video.sensitivityStatus !== 'pending' && (
              <div className={styles.scoresList}>
                <ScoreBar label="Violence" value={s.violence || 0}
                  color={s.violence > 60 ? 'red' : s.violence > 35 ? 'yellow' : 'green'} />
                <ScoreBar label="Adult" value={s.adult || 0}
                  color={s.adult > 60 ? 'red' : s.adult > 35 ? 'yellow' : 'green'} />
                <ScoreBar label="Hate Speech" value={s.hate || 0}
                  color={s.hate > 50 ? 'red' : s.hate > 30 ? 'yellow' : 'green'} />
                <ScoreBar label="Spam" value={s.spam || 0}
                  color={s.spam > 50 ? 'red' : s.spam > 30 ? 'yellow' : 'green'} />
              </div>
            )}
          </div>

          {video.streamingReady && (
            <Link to={`/videos/${id}/play`} className={`btn btn-primary ${styles.watchBtn}`}>
              <Play size={18} /> Watch Video
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
