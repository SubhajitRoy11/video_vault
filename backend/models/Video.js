const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    filePath: {
      type: String,
      required: true,
    },
    thumbnailPath: {
      type: String,
      default: null,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    duration: {
      type: Number, // seconds
      default: null,
    },
    resolution: {
      width: { type: Number, default: null },
      height: { type: Number, default: null },
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    organization: {
      type: String,
      required: true,
      default: 'default',
    },
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    category: {
      type: String,
      trim: true,
      default: 'uncategorized',
    },

    // Processing pipeline status
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    processingProgress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    processingStage: {
      type: String,
      enum: ['upload', 'validation', 'analysis', 'optimization', 'complete', 'failed'],
      default: 'upload',
    },
    processingError: {
      type: String,
      default: null,
    },
    processingStartedAt: Date,
    processingCompletedAt: Date,

    // Sensitivity analysis result
    sensitivityStatus: {
      type: String,
      enum: ['pending', 'safe', 'flagged', 'review'],
      default: 'pending',
    },
    sensitivityScore: {
      type: Number, // 0-100, higher = more sensitive/flagged
      min: 0,
      max: 100,
      default: null,
    },
    sensitivityDetails: {
      violence: { type: Number, default: 0 },
      adult: { type: Number, default: 0 },
      hate: { type: Number, default: 0 },
      spam: { type: Number, default: 0 },
    },
    flagReason: {
      type: String,
      default: null,
    },

    // Streaming
    streamingReady: {
      type: Boolean,
      default: false,
    },

    // Access control
    isPublic: {
      type: Boolean,
      default: false,
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Virtual: formatted file size
videoSchema.virtual('formattedSize').get(function () {
  const bytes = this.size;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
});

// Virtual: formatted duration
videoSchema.virtual('formattedDuration').get(function () {
  if (!this.duration) return null;
  const h = Math.floor(this.duration / 3600);
  const m = Math.floor((this.duration % 3600) / 60);
  const s = Math.floor(this.duration % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
});

// Indexes
videoSchema.index({ uploadedBy: 1, isDeleted: 1 });
videoSchema.index({ organization: 1, isDeleted: 1 });
videoSchema.index({ processingStatus: 1 });
videoSchema.index({ sensitivityStatus: 1 });
videoSchema.index({ createdAt: -1 });
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Video', videoSchema);
