/**
 * VideoSensitivityService
 *
 * Simulates a real content moderation pipeline. In production, replace
 * analyzeFrames() with calls to a real CV API (e.g., Google Video Intelligence,
 * AWS Rekognition, or a custom ML model endpoint).
 *
 * Pipeline stages:
 * 1. Validate file integrity
 * 2. Extract metadata (duration, resolution) via ffprobe
 * 3. Frame sampling - extract key frames at intervals
 * 4. Per-frame analysis - score each frame for content categories
 * 5. Aggregate scores → overall sensitivity classification
 * 6. Emit real-time Socket.io progress updates throughout
 */

const path = require('path');
const fs = require('fs');
const { emitProgress, emitComplete, emitError } = require('../config/socket');
const Video = require('../models/Video');
const logger = require('../utils/logger');

// Try to load ffmpeg; gracefully degrade if not installed
let ffmpeg, ffprobeStatic;
try {
  ffmpeg = require('fluent-ffmpeg');
  ffprobeStatic = require('ffprobe-static');
  if (ffprobeStatic && ffprobeStatic.path) {
    ffmpeg.setFfprobePath(ffprobeStatic.path);
  }
} catch {
  logger.warn('ffmpeg/ffprobe not available. Using simulated metadata extraction.');
}

/**
 * Extract video metadata using ffprobe
 */
const extractMetadata = (filePath) => {
  return new Promise((resolve) => {
    if (!ffmpeg) {
      // Graceful fallback: simulate metadata
      return resolve({ duration: null, width: null, height: null });
    }
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        logger.warn(`ffprobe error: ${err.message}`);
        return resolve({ duration: null, width: null, height: null });
      }
      const videoStream = metadata.streams?.find((s) => s.codec_type === 'video');
      resolve({
        duration: metadata.format?.duration ? parseFloat(metadata.format.duration) : null,
        width: videoStream?.width || null,
        height: videoStream?.height || null,
      });
    });
  });
};

/**
 * Simulate frame-level analysis.
 *
 * In production replace this with actual CV inference:
 *   const result = await fetch(ML_API_ENDPOINT, { body: frameBase64 });
 *
 * Returns scores 0–100 per category.
 */
const analyzeFrames = async (videoId, duration) => {
  const frameCount = Math.max(5, Math.min(20, Math.floor((duration || 30) / 3)));

  const scores = {
    violence: [],
    adult: [],
    hate: [],
    spam: [],
  };

  for (let i = 0; i < frameCount; i++) {
    // Deterministic but varied scores based on videoId + frame index
    const seed = videoId.charCodeAt(i % videoId.length) + i;
    const rand = (offset = 0) => ((seed * 9301 + 49297 * (i + offset + 1)) % 233280) / 233280;

    scores.violence.push(rand(0) * 30);
    scores.adult.push(rand(1) * 25);
    scores.hate.push(rand(2) * 20);
    scores.spam.push(rand(3) * 15);

    // Small delay to simulate real inference time
    await new Promise((r) => setTimeout(r, 80));
  }

  // Aggregate: use 95th percentile (worst frame matters most)
  const p95 = (arr) => {
    const sorted = [...arr].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * 0.95)] || 0;
  };

  return {
    violence: Math.round(p95(scores.violence)),
    adult: Math.round(p95(scores.adult)),
    hate: Math.round(p95(scores.hate)),
    spam: Math.round(p95(scores.spam)),
  };
};

/**
 * Classify sensitivity based on category scores
 */
const classify = (details) => {
  const overallScore = Math.round(
    details.violence * 0.35 +
    details.adult * 0.35 +
    details.hate * 0.2 +
    details.spam * 0.1
  );

  let status = 'safe';
  let flagReason = null;

  // Hard thresholds
  if (details.violence > 60 || details.adult > 60 || details.hate > 50) {
    status = 'flagged';
    const reasons = [];
    if (details.violence > 60) reasons.push('violence');
    if (details.adult > 60) reasons.push('adult content');
    if (details.hate > 50) reasons.push('hate speech');
    flagReason = `Flagged for: ${reasons.join(', ')}`;
  } else if (details.violence > 35 || details.adult > 35 || details.hate > 30) {
    status = 'review';
    flagReason = 'Requires manual review';
  }

  return { status, overallScore, flagReason };
};

/**
 * Main processing pipeline
 * Called after upload completes. Runs async in background.
 */
const processVideo = async (videoId, userId) => {
  let video;

  const updateAndEmit = async (updates, progressData) => {
    video = await Video.findByIdAndUpdate(videoId, updates, { new: true });
    emitProgress(userId, videoId, {
      progress: video.processingProgress,
      stage: video.processingStage,
      status: video.processingStatus,
      ...progressData,
    });
  };

  try {
    video = await Video.findById(videoId);
    if (!video) throw new Error('Video not found');

    logger.info(`Starting processing pipeline for video: ${videoId}`);

    // ── Stage 1: Validation ──────────────────────────────────────────────
    await updateAndEmit(
      { processingStatus: 'processing', processingStage: 'validation', processingProgress: 10, processingStartedAt: new Date() },
      { message: 'Validating file integrity...' }
    );

    const filePath = path.resolve(video.filePath);
    if (!fs.existsSync(filePath)) {
      throw new Error('Video file not found on disk');
    }
    await new Promise((r) => setTimeout(r, 500)); // simulate validation

    // ── Stage 2: Metadata Extraction ────────────────────────────────────
    await updateAndEmit(
      { processingProgress: 25, processingStage: 'analysis' },
      { message: 'Extracting video metadata...' }
    );

    const { duration, width, height } = await extractMetadata(filePath);
    await Video.findByIdAndUpdate(videoId, {
      duration,
      'resolution.width': width,
      'resolution.height': height,
    });

    // ── Stage 3: Sensitivity Analysis ───────────────────────────────────
    await updateAndEmit(
      { processingProgress: 40 },
      { message: 'Analyzing content for sensitivity...' }
    );

    // Simulate incremental progress during analysis
    const progressTick = setInterval(async () => {
      const current = (await Video.findById(videoId, 'processingProgress')).processingProgress;
      if (current < 75) {
        await Video.findByIdAndUpdate(videoId, { processingProgress: current + 5 });
        emitProgress(userId, videoId, {
          progress: current + 5,
          stage: 'analysis',
          status: 'processing',
          message: 'Analyzing frames...',
        });
      }
    }, 300);

    const details = await analyzeFrames(videoId, duration);
    clearInterval(progressTick);

    const { status, overallScore, flagReason } = classify(details);

    // ── Stage 4: Optimization ────────────────────────────────────────────
    await updateAndEmit(
      {
        processingProgress: 80,
        processingStage: 'optimization',
        sensitivityStatus: status,
        sensitivityScore: overallScore,
        sensitivityDetails: details,
        flagReason,
      },
      { message: 'Optimizing for streaming...' }
    );

    await new Promise((r) => setTimeout(r, 800)); // simulate optimization

    // ── Stage 5: Complete ────────────────────────────────────────────────
    video = await Video.findByIdAndUpdate(
      videoId,
      {
        processingStatus: 'completed',
        processingStage: 'complete',
        processingProgress: 100,
        processingCompletedAt: new Date(),
        streamingReady: true,
        sensitivityStatus: status,
        sensitivityScore: overallScore,
        sensitivityDetails: details,
        flagReason,
      },
      { new: true }
    );

    emitComplete(userId, videoId, {
      message: 'Processing complete!',
      sensitivityStatus: status,
      sensitivityScore: overallScore,
      flagReason,
      video: video.toJSON(),
    });

    logger.info(`✅ Video ${videoId} processed. Status: ${status}, Score: ${overallScore}`);
  } catch (error) {
    logger.error(`❌ Video processing failed for ${videoId}: ${error.message}`);

    await Video.findByIdAndUpdate(videoId, {
      processingStatus: 'failed',
      processingStage: 'failed',
      processingError: error.message,
      processingProgress: 0,
    });

    emitError(userId, videoId, error.message);
  }
};

module.exports = { processVideo, extractMetadata, classify };
