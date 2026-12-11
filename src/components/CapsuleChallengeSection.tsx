import React, { useMemo, useState } from 'react';
import { Language } from '../data/capsule';
import {
  ACTIVE_CHALLENGE_CYCLE,
  ChallengeSubmission,
  computeWorkshopSpeedScore,
  WorkshopSpeedRating,
} from '../data/collaborationEcosystem';
import {
  CommunityUserProfile,
  SYRIAN_GOVERNORATES,
} from '../data/communitySupplyChain';

interface CapsuleChallengeSectionProps {
  lang: Language;
  submissions: ChallengeSubmission[];
  votedIds: string[];
  workshopRatings: WorkshopSpeedRating[];
  currentProfile: CommunityUserProfile | null;
  isAdminMode: boolean;
  onVoteSubmission: (submissionId: string) => Promise<void>;
  onSubmitChallengeEntry: (entry: {
    titleAr: string;
    titleEn: string;
    conceptAr: string;
    conceptEn: string;
    fabricSpec: string;
    sketchUrl?: string;
  }) => Promise<boolean>;
  onSaveWorkshopRating: (rating: WorkshopSpeedRating) => Promise<boolean>;
  onOpenCommunityPortal: () => void;
}

export const CapsuleChallengeSection: React.FC<CapsuleChallengeSectionProps> = ({
  lang,
  submissions,
  votedIds,
  workshopRatings,
  currentProfile,
  isAdminMode,
  onVoteSubmission,
  onSubmitChallengeEntry,
  onSaveWorkshopRating,
  onOpenCommunityPortal,
}) => {
  const isAr = lang === 'ar';

  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [conceptAr, setConceptAr] = useState('');
  const [conceptEn, setConceptEn] = useState('');
  const [fabricSpec, setFabricSpec] = useState('');
  const [sketchUrl, setSketchUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  // Admin quick workshop speed rating editor
  const [editingWsId, setEditingWsId] = useState<string | null>(null);
  const [wsNameAr, setWsNameAr] = useState('');
  const [wsNameEn, setWsNameEn] = useState('');
  const [wsGov, setWsGov] = useState('latakia');
  const [wsDays, setWsDays] = useState('4.5');
  const [wsOnTime, setWsOnTime] = useState('96');
  const [wsBatches, setWsBatches] = useState('30');
  const [savingWs, setSavingWs] = useState(false);

  const canSubmitDesign =
    isAdminMode ||
    Boolean(
      currentProfile &&
        currentProfile.verificationStatus === 'verified' &&
        (currentProfile.role === 'designer' || currentProfile.role === 'artisan')
    );

  const rankedSubmissions = useMemo(() => {
    return [...submissions]
      .filter((s) => s.isApproved || isAdminMode)
      .sort((a, b) => b.votesCount - a.votesCount);
  }, [submissions, isAdminMode]);

  const maxVotes = useMemo(() => {
    return Math.max(1, ...rankedSubmissions.map((s) => s.votesCount));
  }, [rankedSubmissions]);

  const rankedWorkshops = useMemo(() => {
    return [...workshopRatings].sort((a, b) => b.speedScore - a.speedScore);
  }, [workshopRatings]);

  const handleVoteClick = async (subId: string) => {
    if (votedIds.includes(subId) || votingId) return;
    setVotingId(subId);
    try {
      await onVoteSubmission(subId);
    } finally {
      setVotingId(null);
    }
  };

  const handleChallengeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() && !titleEn.trim()) return;
    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      const ok = await onSubmitChallengeEntry({
        titleAr: titleAr.trim() || titleEn.trim(),
        titleEn: titleEn.trim() || titleAr.trim(),
        conceptAr: conceptAr.trim() || conceptEn.trim() || 'تصميم كبسولة موسمي جديد',
        conceptEn: conceptEn.trim() || conceptAr.trim() || 'New seasonal capsule prototype',
        fabricSpec: fabricSpec.trim() || 'جوخ / حرير طبيعي · Atelier Textile',
        sketchUrl: sketchUrl.trim() || undefined,
      });
      if (ok) {
        setTitleAr('');
        setTitleEn('');
        setConceptAr('');
        setConceptEn('');
        setFabricSpec('');
        setSketchUrl('');
        setShowSubmitForm(false);
        setFeedbackMsg(
          isAr
            ? 'تم نشر التصميم في تحدي الكبسولة الشهري بنجاح وفتحه لتصويت الجمهور.'
            : 'Design published to the monthly capsule challenge and opened for public voting.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openEditWorkshop = (ws?: WorkshopSpeedRating) => {
    if (ws) {
      setEditingWsId(ws.id);
      setWsNameAr(ws.workshopNameAr);
      setWsNameEn(ws.workshopNameEn);
      setWsGov(ws.governorate);
      setWsDays(String(ws.avgCompletionDays));
      setWsOnTime(String(ws.onTimeRatePct));
      setWsBatches(String(ws.completedBatches));
    } else {
      setEditingWsId('__new__');
      setWsNameAr('');
      setWsNameEn('');
      setWsGov('latakia');
      setWsDays('5.0');
      setWsOnTime('95');
      setWsBatches('20');
    }
  };

  const handleSaveWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsNameAr.trim() && !wsNameEn.trim()) return;
    setSavingWs(true);
    try {
      const days = Math.max(1, Math.min(60, Number(wsDays) || 5));
      const onTime = Math.max(0, Math.min(100, Number(wsOnTime) || 95));
      const batches = Math.max(0, Math.round(Number(wsBatches) || 10));
      const id =
        editingWsId && editingWsId !== '__new__'
          ? editingWsId
          : `ws-rating-${Date.now().toString(36)}`;
      await onSaveWorkshopRating({
        id,
        workshopNameAr: wsNameAr.trim() || wsNameEn.trim(),
        workshopNameEn: wsNameEn.trim() || wsNameAr.trim(),
        governorate: wsGov,
        avgCompletionDays: days,
        onTimeRatePct: onTime,
        completedBatches: batches,
        speedScore: computeWorkshopSpeedScore(days, onTime),
      });
      setEditingWsId(null);
    } finally {
      setSavingWs(false);
    }
  };

  const getGovLabel = (govId: string) => {
    const g = SYRIAN_GOVERNORATES.find((item) => item.id === govId);
    if (!g) return govId;
    return isAr ? g.nameAr : g.nameEn;
  };

  return (
    <section
      id="capsule-challenge"
      className="challenge-section section-shell"
      aria-labelledby="challenge-heading"
    >
      <div className="container">
        <div className="challenge-header">
          <div className="challenge-header-copy">
            <span className="section-eyebrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
              {isAr
                ? 'البيئة التنافسية للمواهب · تصويت الجمهور'
                : 'COMPETITIVE TALENT ARENA · PUBLIC VOTE'}
            </span>
            <h2 id="challenge-heading" className="section-title">
              {isAr
                ? 'تحدي الكبسولة الشهري وتصويت الجمهور'
                : 'Monthly Capsule Challenge & Public Voting'}
            </h2>
            <p className="challenge-cycle-title">
              {isAr ? ACTIVE_CHALLENGE_CYCLE.titleAr : ACTIVE_CHALLENGE_CYCLE.titleEn}
            </p>
            <p className="section-subtitle">
              {isAr ? ACTIVE_CHALLENGE_CYCLE.subtitleAr : ACTIVE_CHALLENGE_CYCLE.subtitleEn}
            </p>
          </div>

          <div className="challenge-header-actions">
            {canSubmitDesign ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowSubmitForm((prev) => !prev)}
              >
                <span>{showSubmitForm ? '✕' : '+'}</span>
                <span>
                  {showSubmitForm
                    ? isAr
                      ? 'إغلاق النموذج'
                      : 'Close Form'
                    : isAr
                      ? 'تقديم تصميم للتحدي'
                      : 'Submit Capsule Design'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenCommunityPortal}
              >
                <span>✦</span>
                <span>
                  {isAr
                    ? 'انضمي كمصممة معتمدة للمشاركة'
                    : 'Verify Designer Profile to Enter'}
                </span>
              </button>
            )}
          </div>
        </div>

        {feedbackMsg && (
          <div className="challenge-feedback-banner" role="status">
            <span>✓</span>
            <span>{feedbackMsg}</span>
          </div>
        )}

        {showSubmitForm && canSubmitDesign && (
          <form className="challenge-submit-panel" onSubmit={handleChallengeSubmit}>
            <div className="challenge-submit-head">
              <h3>
                {isAr
                  ? 'رفع مقترح تصميم للكبسولة الشهرية'
                  : 'Upload Monthly Capsule Design Proposal'}
              </h3>
              <span>
                {isAr
                  ? `الدورة النشطة: ${ACTIVE_CHALLENGE_CYCLE.cycleMonth}`
                  : `Active Cycle: ${ACTIVE_CHALLENGE_CYCLE.cycleMonth}`}
              </span>
            </div>
            <div className="challenge-submit-grid">
              <label className="portal-field">
                <span>{isAr ? 'عنوان التصميم (عربي) *' : 'Design Title (Arabic) *'}</span>
                <input
                  type="text"
                  required
                  value={titleAr}
                  onChange={(e) => setTitleAr(e.target.value)}
                  placeholder="مثال: معطف شال كشميري بلون الخزامى"
                />
              </label>
              <label className="portal-field">
                <span>{isAr ? 'عنوان التصميم (إنجليزي)' : 'Design Title (English)'}</span>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. Lavender Shawl Cashmere Overcoat"
                />
              </label>
              <label className="portal-field">
                <span>{isAr ? 'القماش والمواصفة الفنية *' : 'Fabric Specification *'}</span>
                <input
                  type="text"
                  required
                  value={fabricSpec}
                  onChange={(e) => setFabricSpec(e.target.value)}
                  placeholder="جوخ أسترالي 540 غ / حرير طبيعي"
                />
              </label>
              <label className="portal-field">
                <span>{isAr ? 'رابط الاسكتش أو الصورة (اختياري)' : 'Sketch / Image URL (Optional)'}</span>
                <input
                  type="url"
                  value={sketchUrl}
                  onChange={(e) => setSketchUrl(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                />
              </label>
              <label className="portal-field challenge-field-full">
                <span>{isAr ? 'فكرة التصميم وقصّته *' : 'Design Concept & Silhouette *'}</span>
                <textarea
                  rows={2}
                  required
                  value={conceptAr}
                  onChange={(e) => setConceptAr(e.target.value)}
                  placeholder="اشرحي الإلهام والقصة وطريقة التنفيذ المقترحة في المشغل..."
                />
              </label>
            </div>
            <div className="challenge-submit-actions">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <span>
                  {submitting
                    ? isAr
                      ? 'جاري النشر...'
                      : 'Publishing...'
                    : isAr
                      ? 'نشر التصميم للتصويت ↗'
                      : 'Publish for Public Voting ↗'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Voting Gallery */}
        <div className="challenge-cards-grid">
          {rankedSubmissions.map((item, idx) => {
            const hasVoted = votedIds.includes(item.id);
            const isVotingThis = votingId === item.id;
            return (
              <article key={item.id} className="challenge-design-card">
                <div className="challenge-card-media">
                  {item.sketchUrl ? (
                    <img
                      src={item.sketchUrl}
                      alt={isAr ? item.titleAr : item.titleEn}
                      loading="lazy"
                    />
                  ) : (
                    <div className="challenge-sketch-placeholder">
                      <span style={{ fontSize: 24 }}>✦</span>
                      <span>{item.designerName}</span>
                    </div>
                  )}
                  <span className="challenge-rank-tag">
                    {isAr ? `المركز #${idx + 1}` : `Rank #${idx + 1}`}
                  </span>
                </div>

                <div className="challenge-card-body">
                  <div className="challenge-designer-line">
                    <span>{item.designerName}</span>
                    <span className="tabular-nums">{item.cycleMonth}</span>
                  </div>
                  <h3 className="challenge-card-title">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="challenge-card-concept">
                    {isAr ? item.conceptAr : item.conceptEn}
                  </p>
                  <div className="challenge-fabric-spec">{item.fabricSpec}</div>

                  <div className="challenge-vote-footer">
                    <div className="challenge-votes-metric">
                      <strong className="tabular-nums">{item.votesCount}</strong>
                      <span>{isAr ? 'صوت من الجمهور' : 'public votes'}</span>
                    </div>
                    <button
                      type="button"
                      className={`challenge-vote-btn ${hasVoted ? 'voted' : ''}`}
                      disabled={hasVoted || isVotingThis}
                      onClick={() => handleVoteClick(item.id)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill={hasVoted ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                      </svg>
                      <span>
                        {hasVoted
                          ? isAr
                            ? 'تم التصويت ✓'
                            : 'Voted ✓'
                          : isAr
                            ? 'صوّت للتصميم'
                            : 'Vote Design'}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Dual Honor Leaderboard */}
        <div className="leaderboard-split-grid">
          {/* Top-Voted Designers */}
          <div className="leaderboard-panel">
            <div className="leaderboard-panel-head">
              <div className="leaderboard-title-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="8" r="6" />
                  <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                </svg>
                <div>
                  <h3>
                    {isAr
                      ? 'لوحة شرف المصممين الأعلى تصويتاً'
                      : 'Top-Voted Designers Leaderboard'}
                  </h3>
                  <p>
                    {isAr
                      ? 'الترتيب المباشر حسب تصويت زبائن ومتابعي دار لافندر'
                      : 'Live ranking powered by community & customer votes'}
                  </p>
                </div>
              </div>
            </div>

            <div className="leaderboard-rows">
              {rankedSubmissions.slice(0, 5).map((entry, idx) => {
                const sharePct = Math.max(8, Math.round((entry.votesCount / maxVotes) * 100));
                return (
                  <div key={entry.id} className="leaderboard-row">
                    <div className={`leaderboard-rank rank-${idx + 1}`}>#{idx + 1}</div>
                    <div className="leaderboard-row-main">
                      <div className="leaderboard-row-top">
                        <strong>{entry.designerName}</strong>
                        <span className="tabular-nums">
                          {entry.votesCount} {isAr ? 'صوت' : 'votes'}
                        </span>
                      </div>
                      <div className="leaderboard-row-sub">
                        {isAr ? entry.titleAr : entry.titleEn}
                      </div>
                      <div className="leaderboard-bar-track" aria-hidden="true">
                        <div
                          className="leaderboard-bar-fill"
                          style={{ width: `${sharePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fastest Verified Workshops */}
          <div className="leaderboard-panel">
            <div className="leaderboard-panel-head">
              <div className="leaderboard-title-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <div>
                  <h3>
                    {isAr
                      ? 'لوحة شرف المشاغل الأسرع إنجازاً'
                      : 'Fastest Turnaround Workshops Leaderboard'}
                  </h3>
                  <p>
                    {isAr
                      ? 'تقييم الأداء وفق سرعة التسليم والالتزام بمعايير الجودة'
                      : 'Ranked by batch completion speed and on-time delivery precision'}
                  </p>
                </div>
              </div>
              {isAdminMode && (
                <button
                  type="button"
                  className="btn btn-secondary challenge-admin-add-ws"
                  onClick={() => openEditWorkshop()}
                >
                  <span>+</span>
                  <span>{isAr ? 'تقييم مشغل' : 'Add Rating'}</span>
                </button>
              )}
            </div>

            {isAdminMode && editingWsId && (
              <form className="workshop-rating-editor" onSubmit={handleSaveWorkshop}>
                <div className="workshop-rating-grid">
                  <input
                    type="text"
                    required
                    value={wsNameAr}
                    onChange={(e) => setWsNameAr(e.target.value)}
                    placeholder={isAr ? 'اسم المشغل (عربي)' : 'Workshop Name AR'}
                  />
                  <input
                    type="text"
                    value={wsNameEn}
                    onChange={(e) => setWsNameEn(e.target.value)}
                    placeholder={isAr ? 'اسم المشغل (EN)' : 'Workshop Name EN'}
                  />
                  <select value={wsGov} onChange={(e) => setWsGov(e.target.value)}>
                    {SYRIAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {isAr ? g.nameAr : g.nameEn}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="60"
                    value={wsDays}
                    onChange={(e) => setWsDays(e.target.value)}
                    placeholder={isAr ? 'متوسط الأيام' : 'Avg Days'}
                  />
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    value={wsOnTime}
                    onChange={(e) => setWsOnTime(e.target.value)}
                    placeholder={isAr ? 'الالتزام %' : 'On-Time %'}
                  />
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    value={wsBatches}
                    onChange={(e) => setWsBatches(e.target.value)}
                    placeholder={isAr ? 'الدفعات' : 'Batches'}
                  />
                </div>
                <div className="workshop-rating-actions">
                  <button type="submit" className="btn btn-primary" disabled={savingWs}>
                    <span>{savingWs ? (isAr ? 'حفظ...' : 'Saving...') : isAr ? 'حفظ التقييم' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingWsId(null)}
                  >
                    <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                  </button>
                </div>
              </form>
            )}

            <div className="leaderboard-rows">
              {rankedWorkshops.map((ws, idx) => (
                <div key={ws.id} className="leaderboard-row">
                  <div className={`leaderboard-rank rank-${idx + 1}`}>#{idx + 1}</div>
                  <div className="leaderboard-row-main">
                    <div className="leaderboard-row-top">
                      <strong>{isAr ? ws.workshopNameAr : ws.workshopNameEn}</strong>
                      <span className="tabular-nums workshop-score-text">
                        {ws.speedScore}/100
                      </span>
                    </div>
                    <div className="leaderboard-workshop-metrics tabular-nums">
                      <span>{getGovLabel(ws.governorate)}</span>
                      <span>·</span>
                      <span>
                        {ws.avgCompletionDays} {isAr ? 'يوم إنجاز' : 'days avg'}
                      </span>
                      <span>·</span>
                      <span>
                        {ws.onTimeRatePct}% {isAr ? 'في الموعد' : 'on-time'}
                      </span>
                      <span>·</span>
                      <span>
                        {ws.completedBatches} {isAr ? 'دفعة' : 'batches'}
                      </span>
                      {isAdminMode && (
                        <button
                          type="button"
                          className="ws-inline-edit-link"
                          onClick={() => openEditWorkshop(ws)}
                        >
                          {isAr ? 'تعديل' : 'Edit'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
