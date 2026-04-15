import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { videoAPI } from '../../services/api';
import { useVideoSocket } from '../../hooks/useVideoSocket';
import {
  Upload, File, X, CheckCircle, AlertTriangle,
  Play, ChevronRight, Tag, Info
} from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './UploadPage.module.css';

const MAX_BYTES = 500 * 1024 * 1024;
const ALLOWED_EXTS = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.mpeg', '.ogv'];

const formatBytes = (b) => {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
};

const STAGE_STEPS = ['upload', 'validation', 'analysis', 'optimization', 'complete'];

export default function UploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', tags: '', category: 'uncategorized', isPublic: false });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedVideoId, setUploadedVideoId] = useState(null);
  const [processingData, setProcessingData] = useState(null);
  const [phase, setPhase] = useState('idle'); // idle | uploading | processing | done | error
  const [fileError, setFileError] = useState('');

  // Subscribe to processing events once we have a video ID
  useVideoSocket(uploadedVideoId, {
    onProgress: (data) => {
      setProcessingData(data);
      setPhase('processing');
    },
    onComplete: (data) => {
      setProcessingData({ ...data, progress: 100, stage: 'complete' });
      setPhase('done');
      toast.success('Video processed successfully!');
    },
    onError: (data) => {
      setPhase('error');
      toast.error(`Processing failed: ${data.error}`);
    },
  });

  const validateFile = (f) => {
    const ext = f.name.substring(f.name.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) return `Unsupported format. Allowed: ${ALLOWED_EXTS.join(', ')}`;
    if (f.size > MAX_BYTES) return `File too large. Max size: ${formatBytes(MAX_BYTES)}`;
    return '';
  };

  const pickFile = (f) => {
    const err = validateFile(f);
    if (err) { setFileError(err); return; }
    setFileError('');
    setFile(f);
    if (!form.title) setForm((p) => ({ ...p, title: f.name.replace(/\.[^.]+$/, '') }));
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) pickFile(f);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Please select a video file'); return; }

    setPhase('uploading');
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('video', file);
    formData.append('title', form.title || file.name);
    formData.append('description', form.description);
    formData.append('tags', JSON.stringify(form.tags.split(',').map((t) => t.trim()).filter(Boolean)));
    formData.append('category', form.category);
    formData.append('isPublic', form.isPublic);

    try {
      const { data } = await videoAPI.upload(formData, setUploadProgress);
      setUploadedVideoId(data.video._id);
      setPhase('processing');
      setProcessingData({ progress: 0, stage: 'validation', message: 'Starting pipeline...' });
      toast.success('Upload complete! Processing started.');
    } catch (err) {
      setPhase('error');
      toast.error(err.response?.data?.message || 'Upload failed');
    }
  };

  const reset = () => {
    setFile(null); setForm({ title: '', description: '', tags: '', category: 'uncategorized', isPublic: false });
    setUploadProgress(0); setUploadedVideoId(null); setProcessingData(null);
    setPhase('idle'); setFileError('');
  };

  const activeStep = STAGE_STEPS.indexOf(processingData?.stage || 'upload');

  // ── Phase: processing / done / error ──
  if (phase === 'processing' || phase === 'done' || phase === 'error') {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <h1>Processing Pipeline</h1>
          <p className={styles.subtitle}>Real-time content analysis in progress</p>
        </div>

        <div className={styles.processingCard}>
          <div className={styles.fileNameRow}>
            <File size={18} />
            <span>{file?.name}</span>
            <span className={styles.fileSize}>{formatBytes(file?.size || 0)}</span>
          </div>

          {/* Steps */}
          <div className={styles.steps}>
            {STAGE_STEPS.map((step, i) => {
              const done = i < activeStep || phase === 'done';
              const active = i === activeStep && phase !== 'done';
              const failed = phase === 'error' && i === activeStep;
              return (
                <div key={step} className={`${styles.step} ${done ? styles.stepDone : ''} ${active ? styles.stepActive : ''} ${failed ? styles.stepFailed : ''}`}>
                  <div className={styles.stepDot}>
                    {done ? <CheckCircle size={14} /> : failed ? <AlertTriangle size={14} /> : i + 1}
                  </div>
                  <span className={styles.stepLabel}>{step.charAt(0).toUpperCase() + step.slice(1)}</span>
                </div>
              );
            })}
          </div>

          {/* Progress bar */}
          <div style={{ margin: '24px 0 8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {processingData?.message || 'Processing...'}
              </span>
              <span style={{ fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {processingData?.progress || 0}%
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{
                width: `${processingData?.progress || 0}%`,
                background: phase === 'error' ? 'var(--red)' : undefined
              }} />
            </div>
          </div>

          {/* Done state */}
          {phase === 'done' && processingData && (
            <div className={styles.resultBox}>
              <div className={`${styles.resultBadge} ${styles[`result_${processingData.sensitivityStatus}`]}`}>
                {processingData.sensitivityStatus === 'safe' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                <span>{processingData.sensitivityStatus?.toUpperCase()}</span>
              </div>
              {processingData.flagReason && <p className={styles.flagReason}>{processingData.flagReason}</p>}
              <div className={styles.resultActions}>
                <button className="btn btn-primary" onClick={() => navigate(`/videos/${uploadedVideoId}/play`)}>
                  <Play size={16} /> Watch Video
                </button>
                <button className="btn btn-secondary" onClick={() => navigate(`/videos/${uploadedVideoId}`)}>
                  View Details <ChevronRight size={16} />
                </button>
                <button className="btn btn-ghost" onClick={reset}>Upload Another</button>
              </div>
            </div>
          )}

          {phase === 'error' && (
            <div className={styles.errorBox}>
              <AlertTriangle size={20} />
              <p>Processing failed. Please try again.</p>
              <button className="btn btn-secondary btn-sm" onClick={reset}>Try Again</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Phase: uploading ──
  if (phase === 'uploading') {
    return (
      <div className={styles.page}>
        <div className={styles.header}><h1>Uploading...</h1></div>
        <div className={styles.processingCard}>
          <div className={styles.fileNameRow}>
            <File size={18} /><span>{file?.name}</span><span className={styles.fileSize}>{formatBytes(file?.size || 0)}</span>
          </div>
          <div style={{ margin: '24px 0 8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Uploading to server...</span>
              <span style={{ fontSize: '0.85rem', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{uploadProgress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Phase: idle (form) ──
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1>Upload Video</h1>
        <p className={styles.subtitle}>Videos are automatically analyzed for content sensitivity.</p>
      </div>

      <div className={styles.layout}>
        {/* Drop zone */}
        <div className={styles.dropSection}>
          {!file ? (
            <div
              className={`${styles.dropZone} ${dragging ? styles.dragging : ''} ${fileError ? styles.dropError : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input ref={fileInputRef} type="file" accept={ALLOWED_EXTS.join(',')} onChange={(e) => e.target.files[0] && pickFile(e.target.files[0])} hidden />
              <Upload size={36} className={styles.dropIcon} />
              <p className={styles.dropMain}>Drop your video here</p>
              <p className={styles.dropSub}>or click to browse files</p>
              <p className={styles.dropFormats}>{ALLOWED_EXTS.join(' · ')} · Max {formatBytes(MAX_BYTES)}</p>
              {fileError && <p className={styles.dropErrMsg}>{fileError}</p>}
            </div>
          ) : (
            <div className={styles.filePicked}>
              <div className={styles.fileIcon}><File size={28} /></div>
              <div className={styles.fileDetails}>
                <p className={styles.fileName}>{file.name}</p>
                <p className={styles.fileMetaRow}>{formatBytes(file.size)} · {file.type}</p>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setFile(null)}>
                <X size={18} />
              </button>
            </div>
          )}
          {fileError && !file && <p className="form-error" style={{ marginTop: 8 }}>{fileError}</p>}
        </div>

        {/* Metadata form */}
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label className="label">Title *</label>
            <input className="input" placeholder="My awesome video" value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="input" rows={3} placeholder="Optional description..."
              value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="label"><Tag size={12} style={{ display: 'inline', marginRight: 4 }} />Tags</label>
            <input className="input" placeholder="tag1, tag2, tag3" value={form.tags}
              onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))} />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Comma-separated</p>
          </div>
          <div className="form-group">
            <label className="label">Category</label>
            <select className="input" value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
              <option value="uncategorized">Uncategorized</option>
              <option value="education">Education</option>
              <option value="entertainment">Entertainment</option>
              <option value="marketing">Marketing</option>
              <option value="training">Training</option>
              <option value="news">News</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className={styles.toggleRow}>
            <div>
              <p style={{ fontSize: '0.875rem', fontWeight: 500 }}>Public video</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Allow others to view</p>
            </div>
            <label className={styles.toggle}>
              <input type="checkbox" checked={form.isPublic}
                onChange={(e) => setForm((p) => ({ ...p, isPublic: e.target.checked }))} />
              <span className={styles.toggleSlider} />
            </label>
          </div>

          <div className={styles.infoBox}>
            <Info size={14} />
            <p>Videos are automatically analyzed for violence, adult content, hate speech, and spam.</p>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }}
            disabled={!file}>
            <Upload size={18} /> Upload & Analyze
          </button>
        </form>
      </div>
    </div>
  );
}
