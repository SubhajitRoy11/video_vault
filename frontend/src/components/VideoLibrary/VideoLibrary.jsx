import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { videoAPI } from '../../services/api';
import { useVideoSocket } from '../../hooks/useVideoSocket';
import {
  Search, Filter, Video, Play, Trash2, Edit,
  ChevronLeft, ChevronRight, RefreshCw, AlertTriangle,
  CheckCircle, Clock, Upload, SlidersHorizontal
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import styles from './VideoLibrary.module.css';

const SensIcon = ({ s }) => {
  if (s === 'safe') return <CheckCircle size={13} />;
  if (s === 'flagged') return <AlertTriangle size={13} />;
  if (s === 'review') return <Clock size={13} />;
  return null;
};

const VideoCard = ({ video, onDelete, canEdit }) => {
  const [liveVideo, setLiveVideo] = useState(video);

  useVideoSocket(video._id, {
    onProgress: (d) => setLiveVideo((v) => ({ ...v, processingProgress: d.progress, processingStatus: 'processing', processingStage: d.stage })),
    onComplete: (d) => setLiveVideo((v) => ({ ...v, processingStatus: 'completed', sensitivityStatus: d.sensitivityStatus, processingProgress: 100, streamingReady: true })),
    onError: () => setLiveVideo((v) => ({ ...v, processingStatus: 'failed' })),
  });

  const isProcessing = liveVideo.processingStatus === 'processing' || liveVideo.processingStatus === 'pending';

  return (
    <div className={styles.card}>
      <Link to={`/videos/${liveVideo._id}`} className={styles.thumb}>
        {liveVideo.streamingReady
          ? <Play size={22} className={styles.playIcon} />
          : <Clock size={22} className={styles.thumbIcon} />
        }
        <div className={styles.thumbOverlay}>
          {liveVideo.duration && (
            <span className={styles.duration}>{liveVideo.formattedDuration}</span>
          )}
        </div>
      </Link>

      {isProcessing && (
        <div className={styles.processingBar}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${liveVideo.processingProgress || 0}%` }} />
          </div>
          <span>{liveVideo.processingProgress || 0}% · {liveVideo.processingStage}</span>
        </div>
      )}

      <div className={styles.cardBody}>
        <div className={styles.badges}>
          <span className={`badge badge-${liveVideo.sensitivityStatus}`}>
            <SensIcon s={liveVideo.sensitivityStatus} />
            {liveVideo.sensitivityStatus}
          </span>
          <span className={`badge badge-${liveVideo.processingStatus}`}>
            {liveVideo.processingStatus}
          </span>
        </div>
        <Link to={`/videos/${liveVideo._id}`} className={styles.cardTitle}>
          {liveVideo.title}
        </Link>
        <p className={styles.cardMeta}>
          {liveVideo.formattedSize} · {formatDistanceToNow(new Date(liveVideo.createdAt), { addSuffix: true })}
        </p>
        {liveVideo.uploadedBy && (
          <p className={styles.uploader}>by {liveVideo.uploadedBy.username}</p>
        )}
      </div>

      <div className={styles.cardActions}>
        {liveVideo.streamingReady && (
          <Link to={`/videos/${liveVideo._id}/play`} className="btn btn-primary btn-sm">
            <Play size={13} /> Play
          </Link>
        )}
        {canEdit && (
          <>
            <Link to={`/videos/${liveVideo._id}`} className="btn btn-secondary btn-sm">
              <Edit size={13} />
            </Link>
            <button className="btn btn-danger btn-sm" onClick={() => onDelete(liveVideo._id)}>
              <Trash2 size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default function VideoLibrary() {
  const { isEditor, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [videos, setVideos] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    sensitivity: searchParams.get('sensitivity') || '',
    category: searchParams.get('category') || '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 12,
  });

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const { data } = await videoAPI.list(params);
      setVideos(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load videos');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchVideos(); }, [fetchVideos]);

  // Live updates — refresh list when any video completes
  useVideoSocket(null, {
    onComplete: () => fetchVideos(),
  });

  const setFilter = (k, v) => setFilters((f) => ({ ...f, [k]: v, page: 1 }));
  const setPage = (p) => setFilters((f) => ({ ...f, page: p }));

  const handleDelete = async (id) => {
    if (!confirm('Delete this video?')) return;
    try {
      await videoAPI.delete(id);
      toast.success('Video deleted');
      fetchVideos();
    } catch { toast.error('Delete failed'); }
  };

  const filterCount = [filters.status, filters.sensitivity, filters.category].filter(Boolean).length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Video Library</h1>
          <p className={styles.subtitle}>{pagination.total} video{pagination.total !== 1 ? 's' : ''} total</p>
        </div>
        {(isEditor || isAdmin) && (
          <Link to="/upload" className="btn btn-primary hide-mobile">
            <Upload size={16} /> Upload
          </Link>
        )}
      </div>

      {/* Search + Filter bar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input className={`input ${styles.searchInput}`} placeholder="Search videos..."
            value={filters.search} onChange={(e) => setFilter('search', e.target.value)} />
        </div>
        <button className={`btn btn-secondary ${filterCount > 0 ? styles.activeFilter : ''}`}
          onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal size={16} />
          Filters
          {filterCount > 0 && <span className={styles.filterBadge}>{filterCount}</span>}
        </button>
        <button className="btn btn-ghost btn-icon" onClick={fetchVideos} title="Refresh">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className={styles.filterPanel}>
          <div className={styles.filterGrid}>
            <div>
              <label className="label">Status</label>
              <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
            <div>
              <label className="label">Sensitivity</label>
              <select className="input" value={filters.sensitivity} onChange={(e) => setFilter('sensitivity', e.target.value)}>
                <option value="">All</option>
                <option value="safe">Safe</option>
                <option value="review">Review</option>
                <option value="flagged">Flagged</option>
              </select>
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
                <option value="">All</option>
                <option value="education">Education</option>
                <option value="entertainment">Entertainment</option>
                <option value="marketing">Marketing</option>
                <option value="training">Training</option>
                <option value="news">News</option>
                <option value="uncategorized">Uncategorized</option>
              </select>
            </div>
            <div>
              <label className="label">Sort By</label>
              <select className="input" value={`${filters.sortBy}:${filters.sortOrder}`}
                onChange={(e) => {
                  const [k, o] = e.target.value.split(':');
                  setFilters((f) => ({ ...f, sortBy: k, sortOrder: o, page: 1 }));
                }}>
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="title:asc">Title A–Z</option>
                <option value="size:desc">Largest first</option>
                <option value="viewCount:desc">Most viewed</option>
              </select>
            </div>
          </div>
          {filterCount > 0 && (
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}
              onClick={() => setFilters((f) => ({ ...f, status: '', sensitivity: '', category: '', page: 1 }))}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className={styles.grid}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className={styles.skeletonCard}>
              <div className={`skeleton ${styles.skeletonThumb}`} />
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skeleton" style={{ height: 16, width: '80%' }} />
                <div className="skeleton" style={{ height: 12, width: '50%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 48 }}>
          <Video size={48} />
          <h3>No videos found</h3>
          <p>Try adjusting your filters or upload a new video</p>
          {(isEditor || isAdmin) && (
            <Link to="/upload" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
              <Upload size={14} /> Upload Video
            </Link>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {videos.map((v) => (
            <VideoCard key={v._id} video={v} onDelete={handleDelete} canEdit={isEditor || isAdmin} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className={styles.pagination}>
          <button className="btn btn-secondary btn-sm"
            disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)}>
            <ChevronLeft size={16} /> Prev
          </button>
          <span className={styles.pageInfo}>
            Page {pagination.page} of {pagination.pages}
            <span className={styles.pageTotal}> · {pagination.total} total</span>
          </span>
          <button className="btn btn-secondary btn-sm"
            disabled={pagination.page >= pagination.pages} onClick={() => setPage(pagination.page + 1)}>
            Next <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
