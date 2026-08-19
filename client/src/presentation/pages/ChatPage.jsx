import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, MessageCircle, Send } from 'lucide-react';
import { api } from '../../infrastructure/api.js';
import { formatDateTime } from '../../domain/feedback.js';
import { useAuth } from '../../application/context/AuthContext.jsx';
import AlertBanner from '../components/AlertBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import LoadingState from '../components/LoadingState.jsx';

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function ChatPage({
  title = 'Messages',
  subtitle = 'Chat directly with school staff about your child.',
}) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPartner = searchParams.get('with') || '';

  const [contacts, setContacts] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [partnerId, setPartnerId] = useState(requestedPartner);
  const [thread, setThread] = useState(null);
  const [students, setStudents] = useState([]);
  const [draft, setDraft] = useState('');
  const [relatedStudentId, setRelatedStudentId] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const bottomRef = useRef(null);

  const loadSidebar = useCallback(async () => {
    const [contactData, conversationData] = await Promise.all([
      api.get('/chat/contacts'),
      api.get('/chat/conversations'),
    ]);
    setContacts(contactData.contacts || []);
    setConversations(conversationData.conversations || []);
  }, []);

  useEffect(() => {
    let active = true;
    setError('');
    loadSidebar().catch((err) => {
      if (active) {
        setError(err.message);
        setContacts([]);
      }
    });

    if (user?.role === 'parent') {
      api
        .get('/students/mine')
        .then((data) => {
          if (active) setStudents(data.students || []);
        })
        .catch(() => {
          if (active) setStudents([]);
        });
    }

    return () => {
      active = false;
    };
  }, [loadSidebar, user?.role]);

  useEffect(() => {
    if (!partnerId) {
      setThread(null);
      return;
    }

    let active = true;
    setLoadingThread(true);
    setError('');
    api
      .get(`/chat/conversations/${partnerId}`)
      .then((data) => {
        if (!active) return;
        setThread(data);
        loadSidebar().catch(() => {});
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setThread(null);
        }
      })
      .finally(() => {
        if (active) setLoadingThread(false);
      });

    return () => {
      active = false;
    };
  }, [partnerId, loadSidebar]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread?.messages?.length]);

  const people = useMemo(() => {
    const map = new Map();
    for (const contact of contacts || []) {
      map.set(contact.id, {
        ...contact,
        unreadCount: 0,
        lastMessage: null,
      });
    }
    for (const conversation of conversations) {
      const existing = map.get(conversation.partner.id) || {
        ...conversation.partner,
      };
      map.set(conversation.partner.id, {
        ...existing,
        unreadCount: conversation.unreadCount,
        lastMessage: conversation.lastMessage,
      });
    }
    return [...map.values()].sort((a, b) => {
      const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return a.name.localeCompare(b.name);
    });
  }, [contacts, conversations]);

  function selectPartner(id) {
    setPartnerId(id);
    setSearchParams(id ? { with: id } : {});
  }

  async function handleSend(event) {
    event.preventDefault();
    if (!partnerId || !draft.trim()) return;

    setSending(true);
    setError('');
    try {
      const payload = {
        recipientId: partnerId,
        body: draft.trim(),
      };
      if (user?.role === 'parent' && relatedStudentId) {
        payload.relatedStudentId = relatedStudentId;
      }

      const data = await api.post('/chat/messages', payload);
      setDraft('');
      setThread((prev) =>
        prev
          ? { ...prev, messages: [...(prev.messages || []), data.message] }
          : prev
      );
      await loadSidebar();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (contacts === null && !error) {
    return <LoadingState label="Loading messages…" />;
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <h1 className="pv-page-title">{title}</h1>
        <p className="mt-1 text-sm text-navy-400">{subtitle}</p>
      </div>

      <div className="mt-4">
        <AlertBanner message={error} />
      </div>

      <div className="mt-4 grid min-h-[32rem] overflow-hidden rounded-xl border border-cream-200 bg-white shadow-card lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="border-b border-cream-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-cream-200 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">
              {user?.role === 'parent' ? 'Teachers' : 'Parents'}
            </p>
          </div>
          <div className="max-h-56 overflow-y-auto lg:max-h-[calc(32rem-3rem)]">
            {people.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={MessageCircle}
                  title="No contacts yet"
                  description={
                    user?.role === 'parent'
                      ? 'Active teachers will appear here once the school adds them.'
                      : 'Parents linked to your students will appear here.'
                  }
                />
              </div>
            ) : (
              <ul>
                {people.map((person) => {
                  const active = person.id === partnerId;
                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        onClick={() => selectPartner(person.id)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                          active ? 'bg-navy-50' : 'hover:bg-cream'
                        }`}
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-800 text-xs font-bold text-white">
                          {initials(person.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-navy-900">
                              {person.name}
                            </span>
                            {person.unreadCount > 0 ? (
                              <span className="rounded-full bg-crimson px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {person.unreadCount}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-navy-400">
                            {person.teachingModule ||
                              person.relationshipToStudent ||
                              person.email}
                          </span>
                          {person.lastMessage ? (
                            <span className="mt-1 block truncate text-xs text-navy-500">
                              {person.lastMessage.mine ? 'You: ' : ''}
                              {person.lastMessage.body}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        <section className="flex min-h-[24rem] flex-col">
          {!partnerId ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={MessageCircle}
                title="Select a conversation"
                description="Choose someone from the list to start chatting."
              />
            </div>
          ) : loadingThread ? (
            <div className="flex flex-1 items-center justify-center">
              <LoadingState label="Opening conversation…" />
            </div>
          ) : (
            <>
              <header className="border-b border-cream-200 px-4 py-3">
                <p className="font-semibold text-navy-900">{thread?.partner?.name}</p>
                <p className="text-xs text-navy-400">
                  {thread?.partner?.teachingModule
                    ? `${thread.partner.teachingModule} teacher`
                    : thread?.partner?.email}
                </p>
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto bg-cream/40 px-4 py-4">
                {thread?.messages?.length ? (
                  thread.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                          message.mine
                            ? 'rounded-br-md bg-navy-800 text-white'
                            : 'rounded-bl-md bg-white text-navy-800 shadow-card'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{message.body}</p>
                        {message.relatedStudent ? (
                          <p
                            className={`mt-1 text-[11px] ${
                              message.mine ? 'text-white/70' : 'text-navy-400'
                            }`}
                          >
                            About {message.relatedStudent.fullName}
                          </p>
                        ) : null}
                        <p
                          className={`mt-1 text-[11px] ${
                            message.mine ? 'text-white/60' : 'text-navy-400'
                          }`}
                        >
                          {formatDateTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-sm text-navy-400">
                    No messages yet. Say hello to start the conversation.
                  </p>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="space-y-2 border-t border-cream-200 bg-white p-3 sm:p-4"
              >
                {user?.role === 'parent' && students.length ? (
                  <select
                    className="pv-input"
                    value={relatedStudentId}
                    onChange={(e) => setRelatedStudentId(e.target.value)}
                  >
                    <option value="">About a student (optional)</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.fullName}
                      </option>
                    ))}
                  </select>
                ) : null}
                <div className="flex gap-2">
                  <input
                    className="pv-input flex-1"
                    placeholder="Type your message…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    className="pv-btn-primary shrink-0"
                    disabled={sending || !draft.trim()}
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
