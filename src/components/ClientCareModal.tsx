import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Language } from '../data/capsule';
import { isValidSyrianOrIntlPhone, PublicPartnerRole } from '../data/communitySupplyChain';
import {
  ClientCareIdentity,
  ClientCareMessage,
  LF_CLIENT_CARE_SESSION_KEY,
  loadLocalJson,
  saveLocalJson,
} from '../data/collaborationEcosystem';

interface StoredClientCareSession {
  identity: ClientCareIdentity | null;
  messages: ClientCareMessage[];
}

export interface GatewayPartnerRouteRequest {
  roles: PublicPartnerRole[];
  defaultRole: PublicPartnerRole;
  step: 1 | 2;
  fullName: string;
  phone: string;
}

interface ClientCareModalProps {
  open: boolean;
  lang: Language;
  whatsappDisplay: string;
  whatsappE164: string;
  allowPartnerGateways?: boolean;
  remoteMessages: ClientCareMessage[];
  onClose: () => void;
  onSendMessage: (payload: {
    threadId: string;
    customerName: string;
    customerPhone: string;
    messageText: string;
    customerTag?: string;
  }) => Promise<ClientCareMessage>;
  onRouteToPartnerJoin: (route: GatewayPartnerRouteRequest) => void;
}

type GatewayView = 'gate' | 'gateway' | 'chat';

function makeThreadId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `thr-${Date.now().toString(36)}-${rand}`;
}

export function ClientCareModal({
  open,
  lang,
  whatsappDisplay,
  whatsappE164,
  allowPartnerGateways = false,
  remoteMessages,
  onClose,
  onSendMessage,
  onRouteToPartnerJoin,
}: ClientCareModalProps) {
  const isAr = lang === 'ar';
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);

  const initialSession = useMemo(
    () =>
      loadLocalJson<StoredClientCareSession>(LF_CLIENT_CARE_SESSION_KEY, {
        identity: null,
        messages: [],
      }),
    []
  );

  const [identity, setIdentity] = useState<ClientCareIdentity | null>(
    initialSession.identity
  );
  const [localMessages, setLocalMessages] = useState<ClientCareMessage[]>(
    Array.isArray(initialSession.messages) ? initialSession.messages : []
  );
  const [view, setView] = useState<GatewayView>(
    initialSession.identity ? (allowPartnerGateways ? 'gateway' : 'chat') : 'gate'
  );

  const [fullNameInput, setFullNameInput] = useState<string>(
    initialSession.identity?.fullName ?? ''
  );
  const [phoneInput, setPhoneInput] = useState<string>(
    initialSession.identity?.whatsappPhone ?? ''
  );
  const [messageInput, setMessageInput] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);

  // Sync session safely to localStorage
  useEffect(() => {
    saveLocalJson<StoredClientCareSession>(LF_CLIENT_CARE_SESSION_KEY, {
      identity,
      messages: localMessages.slice(-40),
    });
  }, [identity, localMessages]);

  // Center modal on open and enforce mandatory gate if identity missing
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (!identity) {
      setView('gate');
    } else if (!allowPartnerGateways) {
      setView('chat');
    } else if (view === 'gate') {
      setView('gateway');
    }
    const rafId = requestAnimationFrame(() => {
      dialogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    return () => cancelAnimationFrame(rafId);
  }, [open, identity, allowPartnerGateways]);

  // Merge local guest thread + authenticated remote Firestore messages
  const mergedMessages = useMemo(() => {
    const map = new Map<string, ClientCareMessage>();
    localMessages.forEach((m) => {
      if (m && m.id) map.set(m.id, m);
    });
    remoteMessages.forEach((m) => {
      if (
        m &&
        m.id &&
        (!identity ||
          m.threadId === identity.threadId ||
          m.customerPhone === identity.whatsappPhone)
      ) {
        map.set(m.id, m);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [localMessages, remoteMessages, identity]);

  useEffect(() => {
    if (feedRef.current && open && view === 'chat') {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [mergedMessages.length, open, view]);

  if (!open) return null;

  const phoneLooksValid =
    phoneInput.trim().length > 0 ? isValidSyrianOrIntlPhone(phoneInput) : null;

  const handleUnlockGateway = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = fullNameInput.trim();
    const cleanPhone = phoneInput.trim();

    if (cleanName.length < 2) {
      setFormError(
        isAr
          ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل) للدخول.'
          : 'Please enter your full name (at least 2 characters) to continue.'
      );
      return;
    }

    if (!cleanPhone || !isValidSyrianOrIntlPhone(cleanPhone)) {
      setFormError(
        isAr
          ? 'رقم الواتساب حقل إلزامي. يرجى إدخال رقم صحيح (مثال: 09XXXXXXXX أو +9639XXXXXXXX).'
          : 'WhatsApp number is mandatory. Please enter a valid number (e.g. +963 9XX XXX XXX).'
      );
      return;
    }

    const nextIdentity: ClientCareIdentity = {
      fullName: cleanName.slice(0, 120),
      whatsappPhone: cleanPhone.slice(0, 32),
      threadId: identity?.threadId || makeThreadId(),
    };

    setIdentity(nextIdentity);
    setView(allowPartnerGateways ? 'gateway' : 'chat');
    setFormError(null);
  };

  const handleOpenCustomerChat = () => {
    if (!identity) {
      setView('gate');
      return;
    }
    setFormError(null);
    setView('chat');
    window.setTimeout(() => {
      composerInputRef.current?.focus();
    }, 60);
  };

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!identity) {
      setView('gate');
      return;
    }
    const cleanMsg = messageInput.trim().slice(0, 500);
    if (!cleanMsg) {
      setFormError(
        isAr ? 'يرجى كتابة رسالتك قبل الإرسال.' : 'Please type your message before sending.'
      );
      return;
    }

    setIsSending(true);
    setFormError(null);
    try {
      const savedMsg = await onSendMessage({
        threadId: identity.threadId,
        customerName: identity.fullName,
        customerPhone: identity.whatsappPhone,
        messageText: cleanMsg,
        customerTag: '[زبون]',
      });
      setLocalMessages((prev) => [...prev.filter((m) => m.id !== savedMsg.id), savedMsg]);
      setMessageInput('');
    } catch {
      setFormError(
        isAr
          ? 'تعذّر إرسال الرسالة حالياً. يمكنكِ المحاولة مجدداً أو متابعة المحادثة عبر واتساب المتجر مباشرة.'
          : 'Could not send your message right now. Please try again or continue directly on WhatsApp.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const latestCustomerMsg =
    [...mergedMessages].reverse().find((m) => m.senderType === 'customer')?.messageText ?? '';

  const whatsappText = isAr
    ? `مرحباً خدمة عملاء لافندر فيلدز 🌸\n[زبون]\nالاسم: ${identity?.fullName || fullNameInput.trim()}\nرقم الواتساب: ${identity?.whatsappPhone || phoneInput.trim()}${
        latestCustomerMsg ? `\nالاستفسار: ${latestCustomerMsg}` : ''
      }`
    : `Hello Lavender Fields Client Care 🌸\n[Customer]\nName: ${identity?.fullName || fullNameInput.trim()}\nWhatsApp: ${identity?.whatsappPhone || phoneInput.trim()}${
        latestCustomerMsg ? `\nInquiry: ${latestCustomerMsg}` : ''
      }`;

  const cleanWhatsappE164 = whatsappE164.replace(/\D/g, '');
  const hasPublicWhatsapp = cleanWhatsappE164.length >= 6 && Boolean(whatsappDisplay.trim());
  const whatsappHref = hasPublicWhatsapp
    ? `https://wa.me/${cleanWhatsappE164}?text=${encodeURIComponent(whatsappText)}`
    : '';

  const modalWidthClass =
    view === 'gateway' && allowPartnerGateways ? 'is-client-care is-gateway-wide' : 'is-client-care';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-care-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className={`sheets-modal ${modalWidthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheets-modal-header client-care-header">
          <div>
            <span className="eyebrow">
              {view === 'gate'
                ? isAr
                  ? 'دار الأزياء الشتوية الفاخرة'
                  : 'House of Lavender Fields'
                : view === 'gateway'
                  ? isAr
                    ? 'بوابة الاستقبال والتوجيه'
                    : 'Welcome Gateway'
                  : isAr
                    ? 'بوابة الزبائن والأناقة'
                    : 'Client Concierge'}
            </span>
            <h2 id="client-care-modal-title" className="sheets-modal-title">
              {view === 'gate'
                ? isAr
                  ? 'أهلاً بكِ في دار لافندر فيلدز'
                  : 'Welcome to House of Lavender Fields'
                : isAr
                  ? 'خدمة عملاء لافندر فيلدز'
                  : 'Lavender Fields Client Care'}
            </h2>
            <p className="sheets-modal-sub">
              {view === 'gate'
                ? isAr
                  ? 'يرجى تأكيد الاسم الكامل ورقم الواتساب للدخول إلى بوابة الاستقبال واختيار المسار المناسب.'
                  : 'Please enter your full name and mandatory WhatsApp number to enter the Welcome Gateway.'
                : view === 'gateway'
                  ? isAr
                    ? 'اختاري البوابة المناسبة لاحتياجكِ وسيتم توجيهكِ مباشرة.'
                    : 'Choose your dedicated gateway below to be guided directly.'
                  : isAr
                    ? 'دردشة مباشرة مع خدمة العملاء للاستفسار عن المقاسات والأقمشة الفاخرة والطلبات.'
                    : 'Direct conversation with Client Care for sizing, fine fabrics, and order assistance.'}
            </p>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            aria-label={isAr ? 'إغلاق نافذة الاستقبال' : 'Close welcome gateway'}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="sheets-modal-body client-care-body">
          {formError && (
            <div className="rbac-notice is-error" role="alert">
              {formError}
            </div>
          )}

          {/* STEP 1: MANDATORY NAME & WHATSAPP VERIFICATION GATE */}
          {view === 'gate' || !identity ? (
            <form className="client-care-gate-form" onSubmit={handleUnlockGateway} noValidate>
              <div className="client-care-gate-intro">
                <strong>
                  {isAr
                    ? 'أهلاً بكِ في دار لافندر فيلدز'
                    : 'Welcome to House of Lavender Fields'}
                </strong>
                <p>
                  {isAr
                    ? 'لضمان تجربة استقبال مخصصة وحفظ محادثتكِ بدقة، لا يُفتح الدخول إلا بعد كتابة الاسم الكامل ورقم الواتساب.'
                    : 'To ensure a tailored reception experience, access unlocks after entering your full name and mandatory WhatsApp number.'}
                </p>
              </div>

              <div className="client-care-field">
                <label htmlFor="client-care-fullname">
                  {isAr ? 'الاسم الكامل *' : 'Full Name *'}
                </label>
                <input
                  id="client-care-fullname"
                  type="text"
                  required
                  maxLength={120}
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder={isAr ? 'مثال: ريم الحسن' : 'e.g. Reem Al-Hassan'}
                  autoFocus
                />
              </div>

              <div className="client-care-field">
                <label htmlFor="client-care-phone">
                  {isAr ? 'رقم الواتساب (إلزامي) *' : 'WhatsApp Number (Required) *'}
                </label>
                <input
                  id="client-care-phone"
                  type="tel"
                  required
                  maxLength={32}
                  dir="ltr"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={isAr ? '09XXXXXXXX أو +9639XXXXXXXX' : '+963 9XX XXX XXX'}
                />
                {phoneLooksValid === false && (
                  <small className="client-care-field-hint is-invalid">
                    {isAr
                      ? 'الرجاء إدخال رقم واتساب صحيح مكوّن من 8 إلى 15 رقماً.'
                      : 'Enter a valid 8–15 digit WhatsApp number.'}
                  </small>
                )}
              </div>

              <div className="client-care-gate-actions">
                <button type="submit" className="gateway-bronze-btn is-full">
                  {isAr ? 'الدخول إلى خدمة العملاء ←' : 'Enter Client Care →'}
                </button>
              </div>
            </form>
          ) : view === 'gateway' && allowPartnerGateways ? (
            /* STEP 2: 4-CARD WELCOME GATEWAY */
            <div className="welcome-gateway-shell">
              <div className="client-care-identity-bar">
                <div className="client-care-identity-info">
                  <strong>
                    {isAr ? `أهلاً بكِ ${identity.fullName}` : `Welcome ${identity.fullName}`}
                  </strong>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="tabular-nums">
                    {identity.whatsappPhone}
                  </span>
                </div>
                <button
                  type="button"
                  className="client-care-edit-btn"
                  onClick={() => {
                    setFullNameInput(identity.fullName);
                    setPhoneInput(identity.whatsappPhone);
                    setFormError(null);
                    setView('gate');
                  }}
                >
                  {isAr ? 'تعديل البيانات' : 'Edit Contact'}
                </button>
              </div>

              <div className="welcome-gateway-grid">
                {/* 1. Customers & Elegance */}
                <div className="welcome-gateway-card">
                  <div className="welcome-gateway-card-copy">
                    <h3>
                      {isAr
                        ? 'بوابة الزبائن والأناقة 🛍️'
                        : 'Clients & Elegance Gateway 🛍️'}
                    </h3>
                    <p>
                      {isAr
                        ? 'الدردشة المباشرة مع خدمة العملاء لاختيار المقاس والأقمشة الفاخرة ومتابعة طلبكِ.'
                        : 'Open direct concierge chat for sizing guidance, luxury fabrics, and order care.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="gateway-bronze-btn"
                    onClick={handleOpenCustomerChat}
                  >
                    {isAr ? 'فتح الدردشة المباشرة ←' : 'Open Client Chat →'}
                  </button>
                </div>

                {/* 2. Creators & Artisans */}
                <div className="welcome-gateway-card">
                  <div className="welcome-gateway-card-copy">
                    <h3>
                      {isAr
                        ? 'بوابة المبدعين والحرفيين 🎨'
                        : 'Designers & Artisans Gateway 🎨'}
                    </h3>
                    <p>
                      {isAr
                        ? 'مسار انضمام المصممين المبدعين والحرفيين والخياطين المستقلين لدار لافندر.'
                        : 'Direct registration path for fashion design talents and independent master tailors.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="gateway-bronze-btn"
                    onClick={() =>
                      onRouteToPartnerJoin({
                        roles: ['designer', 'artisan'],
                        defaultRole: 'designer',
                        step: 1,
                        fullName: identity.fullName,
                        phone: identity.whatsappPhone,
                      })
                    }
                  >
                    {isAr ? 'انضمام المبدعين والحرفيين ←' : 'Join as Designer / Artisan →'}
                  </button>
                </div>

                {/* 3. Workshops & Fabric Supply */}
                <div className="welcome-gateway-card">
                  <div className="welcome-gateway-card-copy">
                    <h3>
                      {isAr
                        ? 'بوابة المشاغل وتوريد الأقمشة 🏭'
                        : 'Workshops & Fabric Supply Gateway 🏭'}
                    </h3>
                    <p>
                      {isAr
                        ? 'انضمام أصحاب مشاغل الخياطة وتجار الأقمشة والمواد الفاخرة إلى شبكة الدار.'
                        : 'Direct onboarding form for sewing ateliers and luxury textile merchants.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="gateway-bronze-btn"
                    onClick={() =>
                      onRouteToPartnerJoin({
                        roles: ['workshop_manager', 'fabric_merchant'],
                        defaultRole: 'workshop_manager',
                        step: 1,
                        fullName: identity.fullName,
                        phone: identity.whatsappPhone,
                      })
                    }
                  >
                    {isAr ? 'انضمام المشاغل والموردين ←' : 'Join as Workshop / Merchant →'}
                  </button>
                </div>

                {/* 4. Shipping & Delivery */}
                <div className="welcome-gateway-card">
                  <div className="welcome-gateway-card-copy">
                    <h3>
                      {isAr
                        ? 'بوابة الشحن والتوصيل 🚚'
                        : 'Shipping & Delivery Gateway 🚚'}
                    </h3>
                    <p>
                      {isAr
                        ? 'انضمام شركات الشحن ومكاتب التوصيل المعتمدة لتغطية طلبات المحافظات.'
                        : 'Direct application form for shipping carriers and regional delivery partners.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="gateway-bronze-btn"
                    onClick={() =>
                      onRouteToPartnerJoin({
                        roles: ['shipping_partner'],
                        defaultRole: 'shipping_partner',
                        step: 2,
                        fullName: identity.fullName,
                        phone: identity.whatsappPhone,
                      })
                    }
                  >
                    {isAr ? 'انضمام شركات الشحن ←' : 'Join as Shipping Partner →'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 3: CUSTOMER CONCIERGE CHAT WITH AUTOMATED ASSISTANT WELCOME */
            <div className="client-care-chat-shell">
              <div className="client-care-identity-bar">
                <div className="client-care-identity-info">
                  <strong>{identity.fullName}</strong>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="tabular-nums">
                    {identity.whatsappPhone}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="client-care-role-tag">[زبون]</span>
                </div>
                <div className="client-care-bar-actions">
                  {allowPartnerGateways && (
                    <button
                      type="button"
                      className="client-care-edit-btn"
                      onClick={() => {
                        setFormError(null);
                        setView('gateway');
                      }}
                    >
                      {isAr ? '← البوابات' : '← Gateway'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="client-care-edit-btn"
                    onClick={() => {
                      setFullNameInput(identity.fullName);
                      setPhoneInput(identity.whatsappPhone);
                      setFormError(null);
                      setView('gate');
                    }}
                  >
                    {isAr ? 'تعديل البيانات' : 'Edit Contact'}
                  </button>
                </div>
              </div>

              <div className="client-care-feed" ref={feedRef}>
                {/* Automated Formatted Welcome Message from Lavender Fields Assistant */}
                <div className="chat-bubble-row is-admin-reply is-auto-assistant">
                  <div className="chat-bubble-meta">
                    <strong>
                      {isAr ? 'مساعد لافندر فيلدز' : 'Lavender Fields Assistant'}
                    </strong>
                    <span aria-hidden="true">·</span>
                    <span>{isAr ? 'ترحيب فوري' : 'Concierge Welcome'}</span>
                  </div>
                  <div className="chat-bubble-text">
                    {isAr ? (
                      <>
                        أهلاً بكِ <strong>{identity.fullName}</strong> في بوابة الزبائن والأناقة
                        من دار لافندر فيلدز.
                        <br />
                        يسعدني مساعدتكِ في اختيار المقاس المثالي، تفاصيل الأقمشة الشتوية
                        الفاخرة، أو متابعة طلباتكِ. اكتبي استفساركِ أدناه ليتم حفظ محادثتكِ
                        بوسم <strong>[زبون]</strong> مع رقم الواتساب{' '}
                        <span dir="ltr">{identity.whatsappPhone}</span> والرد عليكِ مباشرة.
                      </>
                    ) : (
                      <>
                        Welcome <strong>{identity.fullName}</strong> to Lavender Fields Clients &
                        Elegance Concierge.
                        <br />
                        I am happy to assist with sizing, luxury winter fabrics, or order
                        questions. Write your message below—it will be saved as{' '}
                        <strong>[Customer]</strong> with your WhatsApp{' '}
                        <span dir="ltr">{identity.whatsappPhone}</span> for prompt follow-up.
                      </>
                    )}
                  </div>
                </div>

                {mergedMessages.map((msg) => {
                  const isCustomer = msg.senderType === 'customer';
                  return (
                    <div
                      key={msg.id}
                      className={`chat-bubble-row${isCustomer ? ' is-self' : ' is-admin-reply'}`}
                    >
                      <div className="chat-bubble-meta">
                        <strong>
                          {isCustomer
                            ? msg.customerName
                            : isAr
                              ? 'فريق لافندر فيلدز'
                              : 'Lavender Fields Care'}
                        </strong>
                        {isCustomer && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.customerTag || '[زبون]'}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(msg.createdAtMs || Date.now()).toLocaleTimeString(
                            isAr ? 'ar-SY' : 'en-US',
                            { hour: '2-digit', minute: '2-digit' }
                          )}
                        </span>
                      </div>
                      <div className="chat-bubble-text">{msg.messageText}</div>
                    </div>
                  );
                })}
              </div>

              <form className="client-care-composer" onSubmit={handleSendMessage}>
                <input
                  ref={composerInputRef}
                  type="text"
                  maxLength={500}
                  value={messageInput}
                  disabled={isSending}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اكتبي استفساركِ لخدمة العملاء (بحد أقصى 500 حرف)...'
                      : 'Write your message to Client Care (max 500 chars)...'
                  }
                />
                <button
                  type="submit"
                  className="gateway-bronze-btn"
                  disabled={isSending || !messageInput.trim()}
                >
                  {isSending ? (isAr ? 'جارٍ الإرسال...' : 'Sending...') : isAr ? 'إرسال' : 'Send'}
                </button>
              </form>

              {hasPublicWhatsapp && (
                <div className="client-care-whatsapp-handoff">
                  <span>
                    {isAr
                      ? 'تفضلين المتابعة مباشرة عبر الواتساب؟'
                      : 'Prefer continuing directly on WhatsApp?'}
                  </span>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="client-care-wa-btn"
                  >
                    {isAr
                      ? `نقل المحادثة إلى واتساب المتجر (${whatsappDisplay})`
                      : `Continue on Store WhatsApp (${whatsappDisplay})`}
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
