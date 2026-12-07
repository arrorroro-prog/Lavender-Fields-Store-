import { ChangeEvent, useEffect, useState } from 'react';
import { Language, OccasionId } from '../data/capsule';
import {
  BRAND_TAGLINE,
  LAVENDER_STORY_CHAPTERS,
  LavenderStoryChapter,
  VIDEO_OUTRO_SIGNATURE,
} from '../data/brandStories';

interface LavenderStoriesSectionProps {
  lang: Language;
  focusedStoryId?: string | null;
  onExploreOccasion: (occasionId: OccasionId) => void;
  onShareStory: (chapter: LavenderStoryChapter) => void;
}

export function LavenderStoriesSection({
  lang,
  focusedStoryId,
  onExploreOccasion,
  onShareStory,
}: LavenderStoriesSectionProps) {
  const isAr = lang === 'ar';

  const [playingStoryId, setPlayingStoryId] = useState<string | null>(null);
  const [elapsedByStory, setElapsedByStory] = useState<Record<string, number>>(() =>
    LAVENDER_STORY_CHAPTERS.reduce(
      (acc, ch) => {
        acc[ch.id] = 0;
        return acc;
      },
      {} as Record<string, number>
    )
  );
  const [customVideos, setCustomVideos] = useState<Record<string, string>>({});

  useEffect(() => {
    if (focusedStoryId) {
      setPlayingStoryId(focusedStoryId);
      setElapsedByStory((prev) => ({
        ...prev,
        [focusedStoryId]: 0,
      }));
    }
  }, [focusedStoryId]);

  useEffect(() => {
    if (!playingStoryId) return;
    const chapter = LAVENDER_STORY_CHAPTERS.find((c) => c.id === playingStoryId);
    if (!chapter || customVideos[playingStoryId]) return;

    const timer = window.setInterval(() => {
      setElapsedByStory((prev) => {
        const current = prev[playingStoryId] ?? 0;
        const next = current + 0.25;
        if (next >= chapter.durationSec) {
          return {
            ...prev,
            [playingStoryId]: 0,
          };
        }
        return {
          ...prev,
          [playingStoryId]: next,
        };
      });
    }, 250);

    return () => window.clearInterval(timer);
  }, [customVideos, playingStoryId]);

  useEffect(() => {
    return () => {
      Object.values(customVideos).forEach((url) => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [customVideos]);

  const handleVideoUpload = (
    storyId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCustomVideos((prev) => {
      const previousUrl = prev[storyId];
      if (previousUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previousUrl);
      }
      return {
        ...prev,
        [storyId]: objectUrl,
      };
    });
    setPlayingStoryId(storyId);
    e.target.value = '';
  };

  const toggleStoryPlay = (chapterId: string) => {
    setPlayingStoryId((prev) => (prev === chapterId ? null : chapterId));
  };

  const formatTimer = (sec: number): string => {
    const rounded = Math.floor(sec);
    const mm = Math.floor(rounded / 60);
    const ss = rounded % 60;
    return `${mm}:${ss < 10 ? `0${ss}` : ss}`;
  };

  return (
    <section
      id="lavender-stories"
      className="stories-section"
      aria-labelledby="lavender-stories-heading"
    >
      <div className="container">
        <div className="stories-header-bar">
          <div>
            <p className="editorial-kicker">
              {isAr
                ? 'حكايات لافندر المرئية · Lavender Stories'
                : 'Lavender Stories · Chapter Film Showcase'}
            </p>
            <h2 id="lavender-stories-heading" className="section-title">
              {isAr ? BRAND_TAGLINE.ar : BRAND_TAGLINE.en}
            </h2>
          </div>

          <p className="section-sub">
            {isAr
              ? 'فصولٌ مصوّرة ترافق كل محطة من حياتكِ؛ اختاري الحكاية وشغّلي الفيلم القصير أو شاركيه مع من تحبين.'
              : 'Visual chapters accompanying every season of a woman’s journey—press play on any chapter or share its story directly.'}
          </p>
        </div>

        <div className="stories-grid">
          {LAVENDER_STORY_CHAPTERS.map((chapter) => {
            const isPlaying = playingStoryId === chapter.id;
            const elapsed = elapsedByStory[chapter.id] ?? 0;
            const progressPct = Math.min(100, (elapsed / chapter.durationSec) * 100);
            const hasUploadedVideo = Boolean(customVideos[chapter.id]);
            const inIntroStage = isPlaying && elapsed < 2.5;
            const inOutroStage = isPlaying && elapsed >= chapter.durationSec - 2.8;
            const showSecondarySlide =
              isPlaying &&
              elapsed >= chapter.durationSec * 0.45 &&
              elapsed < chapter.durationSec - 2.8;

            return (
              <article
                key={chapter.id}
                id={chapter.id}
                className={`story-video-card${
                  focusedStoryId === chapter.id ? ' is-focused-story' : ''
                }`}
              >
                {/* Top Architectural Frame Crown: Life Chapter Title */}
                <header className="story-frame-crown-top">
                  <span className="story-frame-chapter">
                    {isAr ? chapter.chapterNameAr : chapter.chapterNameEn}
                  </span>
                  <span className="story-frame-duration tabular-nums">
                    {formatTimer(elapsed)} / {formatTimer(chapter.durationSec)}
                  </span>
                </header>

                {/* Central Framed 16:9 Video Viewport */}
                <div className="story-frame-viewport">
                  {hasUploadedVideo ? (
                    <video
                      src={customVideos[chapter.id]}
                      poster={chapter.posterImage}
                      controls
                      playsInline
                      autoPlay={isPlaying}
                      className="story-reel-video"
                    />
                  ) : (
                    <>
                      <img
                        src={
                          showSecondarySlide
                            ? chapter.secondaryImage
                            : chapter.posterImage
                        }
                        alt={isAr ? chapter.posterAltAr : chapter.posterAltEn}
                        className={`story-reel-still${
                          isPlaying ? ' is-animating' : ''
                        }`}
                        referrerPolicy="no-referrer"
                      />
                      <div className="story-reel-scrim" aria-hidden="true" />

                      {/* Intro / Outro Story Cards Inside Motion Reel */}
                      {inIntroStage && (
                        <div className="story-reel-slate">
                          <span className="story-reel-slate-chapter">
                            {isAr
                              ? chapter.chapterNameAr
                              : chapter.chapterNameEn}
                          </span>
                          <p className="story-reel-slate-brand">
                            {isAr ? BRAND_TAGLINE.ar : BRAND_TAGLINE.en}
                          </p>
                        </div>
                      )}

                      {inOutroStage && (
                        <div className="story-reel-slate is-outro">
                          <p className="story-reel-slate-brand">
                            {isAr
                              ? VIDEO_OUTRO_SIGNATURE.ar
                              : VIDEO_OUTRO_SIGNATURE.en}
                          </p>
                          <span className="story-reel-slate-sub">
                            LAVENDER FIELDS · {isAr ? 'لافندر فيلدز' : 'Elegance in Every Detail'}
                          </span>
                        </div>
                      )}

                      {!isPlaying && (
                        <button
                          type="button"
                          className="story-reel-play-center"
                          aria-label={
                            isAr
                              ? `تشغيل فيديو ${chapter.chapterNameAr}`
                              : `Play ${chapter.chapterNameEn} film`
                          }
                          onClick={() => toggleStoryPlay(chapter.id)}
                        >
                          <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M8 5.5v13l10-6.5-10-6.5Z" />
                          </svg>
                        </button>
                      )}

                      <div className="story-reel-controls">
                        <button
                          type="button"
                          className="story-reel-ctrl-btn"
                          onClick={() => toggleStoryPlay(chapter.id)}
                        >
                          {isPlaying
                            ? isAr
                              ? 'إيقاف مؤقت'
                              : 'Pause'
                            : isAr
                              ? 'تشغيل الحكاية'
                              : 'Play Story'}
                        </button>

                        <div
                          className="story-reel-track"
                          role="progressbar"
                          aria-valuenow={Math.round(progressPct)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="story-reel-fill"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>

                        <label className="story-video-upload-btn">
                          <input
                            type="file"
                            accept="video/*"
                            className="sr-only-file"
                            aria-label={
                              isAr
                                ? `رفع ملف فيديو مخصص لـ ${chapter.chapterNameAr}`
                                : `Upload custom video file for ${chapter.chapterNameEn}`
                            }
                            onChange={(e) => handleVideoUpload(chapter.id, e)}
                          />
                          <span>{isAr ? 'رفع فيديو' : 'Upload MP4'}</span>
                        </label>
                      </div>
                    </>
                  )}
                </div>

                {/* Chapter Narrative Summary */}
                <div className="story-card-copy">
                  <h3 className="story-card-title">
                    {isAr ? chapter.titleAr : chapter.titleEn}
                  </h3>
                  <p className="story-card-desc">
                    {isAr ? chapter.narrativeAr : chapter.narrativeEn}
                  </p>
                </div>

                {/* Bottom Architectural Frame Crown: Official Video Outro Signature + Actions */}
                <footer className="story-frame-crown-bottom">
                  <span className="story-frame-signature">
                    {isAr ? VIDEO_OUTRO_SIGNATURE.ar : VIDEO_OUTRO_SIGNATURE.en}
                  </span>

                  <div className="story-frame-actions">
                    <button
                      type="button"
                      className="story-action-share-btn"
                      onClick={() => onShareStory(chapter)}
                      aria-label={
                        isAr
                          ? `مشاركة ${chapter.chapterNameAr}`
                          : `Share ${chapter.chapterNameEn}`
                      }
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="1.8" />
                        <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                        <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="1.8" />
                        <path
                          d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{isAr ? 'مشاركة' : 'Share'}</span>
                    </button>

                    <button
                      type="button"
                      className="story-action-shop-btn"
                      onClick={() => onExploreOccasion(chapter.linkedOccasion)}
                    >
                      {isAr ? 'تسوّقي الفصل' : 'Shop Chapter'}
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
